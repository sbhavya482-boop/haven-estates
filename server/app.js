import express from 'express';
import { randomUUID } from 'node:crypto';
import { createDatabase, DatabaseConfigError } from './db.js';
import { chatConcierge } from './concierge.js';
import { interiorStyles, PROJECT_STAGES } from './interiors.js';
import { generateInteriorPlan } from './interiorAi.js';

const LEAD_STAGES = ['New', 'Contacted', 'Site Visit', 'Negotiation', 'Won'];
const VISIT_STATUSES = ['Confirmed', 'Completed', 'Rescheduled', 'Cancelled'];
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export function getAiCapabilities() {
  return {
    llm: Boolean(process.env.OPENAI_API_KEY),
    imageGen: Boolean(process.env.OPENAI_API_KEY && process.env.ENABLE_AI_IMAGES === 'true'),
  };
}

export async function getHealthPayload(storeInstance) {
  const db = await storeInstance.checkHealth();
  return {
    status: db.ok ? 'ok' : 'degraded',
    database: db.database,
    connected: db.ok,
    configured: db.configured,
    ...(db.error ? { error: db.error } : {}),
    aiCapabilities: getAiCapabilities(),
  };
}

export function createApp(options = {}) {
  const app = express();
  const store = options.store || createDatabase(options.dbOptions);
  const isSecureCookie = () => process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  const parseCookieToken = req =>
    (req.headers.cookie || '')
      .split(';')
      .map(v => v.trim())
      .find(v => v.startsWith('haven_session='))
      ?.slice(14);

  const getSession = req => store.getSession(parseCookieToken(req));

  const requireRole = (...roles) => async (req, res, next) => {
    const session = await getSession(req);
    if (!session) return res.status(401).json({ error: 'Please sign in.' });
    if (!roles.includes(session.role)) {
      return res.status(403).json({ error: 'You do not have permission to access this workspace.' });
    }
    req.user = session;
    next();
  };

  const requireAdmin = requireRole('admin');
  const requireStudio = requireRole('designer', 'admin');

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use(express.json({ limit: '5mb' }));

  // Health & AI capabilities status
  app.get('/api/health', async (_req, res) => {
    const payload = await getHealthPayload(store);
    res.status(payload.connected ? 200 : 503).json(payload);
  });

  app.get('/api/me', async (req, res) => {
    let session = null;
    try {
      session = await getSession(req);
    } catch (err) {
      if (!(err instanceof DatabaseConfigError)) throw err;
    }
    res.json({
      user: session ? { email: session.email, role: session.role } : null,
      aiCapabilities: getAiCapabilities(),
    });
  });

  // Auth endpoints (scrypt hashed + Neon PostgreSQL persisted sessions)
  app.post('/api/login', async (req, res) => {
    const user = await store.authenticateUser(req.body?.email, req.body?.password);
    if (!user) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const { token } = await store.createSession(user, SESSION_TTL_MS);
    res.cookie('haven_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: SESSION_TTL_MS,
      secure: isSecureCookie(),
    });
    res.json({ email: user.email, role: user.role, name: user.name });
  });

  app.post('/api/logout', async (req, res) => {
    const token = parseCookieToken(req);
    if (token) {
      try {
        await store.deleteSession(token);
      } catch (err) {
        if (!(err instanceof DatabaseConfigError)) throw err;
      }
    }
    res.clearCookie('haven_session', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecureCookie(),
    });
    res.json({ ok: true });
  });

  // Public Properties
  app.get('/api/properties', async (req, res) => {
    const { location, type, maxPrice } = req.query;
    let list = (await store.listProperties()).filter(p =>
      (!location || p.location.toLowerCase().includes(String(location).toLowerCase())) &&
      (!type || p.type.toLowerCase() === String(type).toLowerCase()) &&
      (!maxPrice || p.price <= Number(maxPrice))
    );
    if (req.query.sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (req.query.sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    res.json({ properties: list });
  });

  app.get('/api/properties/:id', async (req, res) => {
    const property = await store.getProperty(req.params.id);
    return property ? res.json(property) : res.status(404).json({ error: 'Property not found' });
  });

  async function resolveConciergeReply(message, history) {
    const properties = await store.listProperties();
    const local = chatConcierge(message, properties, history, interiorStyles);
    if (!process.env.OPENAI_API_KEY) return local;
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(12000),
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: 'You are a warm, human-like Haven Estates India real estate and interior design concierge. Chat naturally (handle casual greetings like hii/kaise ho without dumping properties). Return JSON with message (string) and ids (array of matching property ids from inventory only, empty for greetings/smalltalk). Inventory: ' + JSON.stringify(properties),
            },
            ...history.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string').map(m => ({ role: m.role, content: m.text.slice(0, 500) })),
            { role: 'user', content: message },
          ],
        }),
      });
      if (!response.ok) throw new Error('Provider unavailable');
      const data = await response.json();
      const result = JSON.parse(data.choices[0].message.content);
      if (typeof result.message !== 'string' || !Array.isArray(result.ids)) throw new Error('Invalid response');
      const ids = result.ids.filter(id => properties.some(p => p.id === id));
      return {
        ...local,
        message: result.message.slice(0, 1000),
        ids,
        mode: 'ai',
      };
    } catch {
      return local;
    }
  }

  app.post('/api/concierge', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1000) : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    if (!message) return res.status(400).json({ error: 'Please enter your preferences.' });
    const reply = await resolveConciergeReply(message, history);
    return res.json(reply);
  });

  // Live SSE Streaming Chat Concierge endpoint
  app.post('/api/concierge/stream', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1000) : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    if (!message) return res.status(400).json({ error: 'Please enter your message.' });

    const reply = await resolveConciergeReply(message, history);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const words = reply.message.split(/(\s+)/);
    let closed = false;
    req.on('close', () => { closed = true; });

    for (let i = 0; i < words.length; i += 2) {
      if (closed) return;
      const chunk = words.slice(i, i + 2).join('');
      res.write(`data: ${JSON.stringify({ type: 'delta', text: chunk })}\n\n`);
      await new Promise(r => setTimeout(r, 28));
    }
    if (!closed) {
      res.write(`data: ${JSON.stringify({ type: 'done', payload: reply })}\n\n`);
      res.end();
    }
  });

  // Inquiries & Site Visits (public submission)
  app.post('/api/inquiries', async (req, res) => {
    const { name, email, message, propertyId } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Name, valid email and message are required.' });
    }
    if (propertyId && !(await store.getProperty(propertyId))) {
      return res.status(400).json({ error: 'Unknown property.' });
    }
    const inquiry = await store.createInquiry({
      id: 'inq-' + randomUUID().slice(0, 8),
      name: name.trim().slice(0, 120),
      email: email.trim().slice(0, 254),
      message: message.trim().slice(0, 3000),
      propertyId: propertyId || null,
      stage: 'New',
      createdAt: new Date().toISOString(),
    });
    return res.status(201).json({ ok: true, inquiry });
  });

  app.post('/api/visits', async (req, res) => {
    const { propertyId, name, email, phone = '', date, slot, mode = 'In-Person', notes = '' } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide your name and a valid email address.' });
    }
    const linked = await store.getProperty(propertyId);
    if (!linked) return res.status(400).json({ error: 'Please select a valid property.' });
    if (typeof date !== 'string' || !date.trim() || typeof slot !== 'string' || !slot.trim()) {
      return res.status(400).json({ error: 'Please select a preferred visit date and time slot.' });
    }
    const createdAt = new Date().toISOString();
    const visit = await store.createVisit({
      id: 'VST-' + randomUUID().slice(0, 6).toUpperCase(),
      propertyId,
      name: name.trim().slice(0, 120),
      email: email.trim().slice(0, 254),
      phone: String(phone || '').trim().slice(0, 30),
      date: date.trim().slice(0, 20),
      slot: slot.trim().slice(0, 30),
      mode: mode === 'Video Tour' ? 'Video Tour' : 'In-Person',
      notes: String(notes || '').trim().slice(0, 1000),
      status: 'Confirmed',
      createdAt,
    });
    await store.createInquiry({
      id: 'inq-' + randomUUID().slice(0, 8),
      name: visit.name,
      email: visit.email,
      propertyId,
      message: `Booked ${visit.mode} on ${visit.date} at ${visit.slot} (${visit.id}) for ${linked.name}.${visit.notes ? ' Note: ' + visit.notes : ''}`,
      stage: 'Site Visit',
      createdAt,
    });
    return res.status(201).json({ ok: true, visit });
  });

  // Interior Design Public Studio & AI Architect
  app.get('/api/interiors', async (_req, res) => {
    res.json({
      styles: interiorStyles,
      projects: await store.listProjects(),
      aiCapabilities: getAiCapabilities(),
    });
  });

  app.post('/api/interiors/consultations', async (req, res) => {
    const { name, email, phone = '', city = '', styleId = '', tier = 'signature', area = 0, budget = 0, rooms = [], notes = '' } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter your name and a valid email address.' });
    }
    const consultation = await store.createConsultation({
      id: 'con-' + randomUUID().slice(0, 8),
      name: name.trim().slice(0, 120),
      email: email.trim().slice(0, 254),
      phone: String(phone || '').trim().slice(0, 30),
      city: String(city || '').trim().slice(0, 80),
      styleId: interiorStyles.some(s => s.id === styleId) ? styleId : interiorStyles[0].id,
      tier: ['essential', 'signature', 'bespoke'].includes(tier) ? tier : 'signature',
      area: Math.max(0, Number(area) || 0),
      budget: Math.max(0, Number(budget) || 0),
      rooms: Array.isArray(rooms) ? rooms.map(r => String(r).slice(0, 40)).slice(0, 12) : [],
      notes: String(notes || '').trim().slice(0, 2000),
      createdAt: new Date().toISOString(),
    });
    return res.status(201).json({ ok: true, consultation });
  });

  app.post('/api/interiors/ai-design', async (req, res) => {
    const properties = await store.listProperties();
    const localPlan = generateInteriorPlan(req.body || {}, properties, interiorStyles);
    const aiCapabilities = getAiCapabilities();
    if (!process.env.OPENAI_API_KEY) {
      return res.json({ ...localPlan, aiCapabilities });
    }
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(14000),
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: 'You are a senior Indian residential interior architect. Given the user flat idea, return concise JSON with conceptName (string, max 60 chars) and visionSummary (string, 2 evocative sentences tailored to India).' },
            { role: 'user', content: JSON.stringify({ prompt: req.body?.prompt, bhk: localPlan.bhk, area: localPlan.area, style: localPlan.styleName, features: localPlan.requestedFeatures }).slice(0, 1200) },
          ],
        }),
      });
      let enriched = { ...localPlan, aiCapabilities };
      if (response.ok) {
        const data = await response.json();
        const ai = JSON.parse(data.choices[0].message.content);
        enriched = {
          ...enriched,
          conceptName: typeof ai.conceptName === 'string' ? ai.conceptName.slice(0, 80) : localPlan.conceptName,
          visionSummary: typeof ai.visionSummary === 'string' ? ai.visionSummary.slice(0, 450) : localPlan.visionSummary,
          mode: 'openai',
        };
      }
      // Optional real AI image redesign when ENABLE_AI_IMAGES=true
      if (aiCapabilities.imageGen) {
        try {
          const imgRes = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            signal: AbortSignal.timeout(25000),
            headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'gpt-image-1',
              size: '1024x1024',
              prompt: `Photorealistic luxury Indian ${localPlan.bhk} BHK interior design, ${localPlan.styleName} style: ${String(req.body?.prompt || '').slice(0, 260)}. Architectural digest photography, natural daylight.`,
            }),
          });
          if (imgRes.ok) {
            const imgData = await imgRes.json();
            const b64 = imgData.data?.[0]?.b64_json;
            if (b64) enriched.transformedImageUrl = `data:image/png;base64,${b64}`;
          }
        } catch { /* fallback to styled filter */ }
      }
      return res.json(enriched);
    } catch {
      return res.json({ ...localPlan, aiCapabilities });
    }
  });

  // Shareable read-only Client Progress Portal & Client Stage Approval
  app.get('/api/interiors/projects/:id', async (req, res) => {
    const project = await store.getProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const style = interiorStyles.find(s => s.id === project.styleId) || interiorStyles[0];
    res.json({ project, style });
  });

  app.post('/api/interiors/projects/:id/approve', async (req, res) => {
    const project = await store.getProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const note = String(req.body?.note || '').trim().slice(0, 600);
    const idx = PROJECT_STAGES.indexOf(project.stage);
    const prevStage = project.stage;
    if (idx >= 0 && idx < PROJECT_STAGES.length - 1) {
      project.stage = PROJECT_STAGES[idx + 1];
      project.progress = Math.max(project.progress || 0, [25, 50, 78, 100][idx + 1]);
    } else {
      project.progress = 100;
    }
    project.lastClientApproval = { approvedStage: prevStage, note, at: new Date().toISOString() };
    const updated = await store.updateProject(project.id, project);
    res.json({ ok: true, project: updated });
  });

  // Protected Interior Design Dashboard (requires designer OR admin role)
  app.get('/api/interiors/dashboard', requireStudio, async (_req, res) => {
    const [projects, consultations] = await Promise.all([
      store.listProjects(),
      store.listConsultations(),
    ]);
    res.json({
      styles: interiorStyles,
      projects,
      consultations,
    });
  });

  function interiorProjectValues(body) {
    const { title, client, city, styleId, tier, stage, designer, dueDate } = body;
    const area = Number(body.area), budget = Number(body.budget), progress = Number(body.progress ?? 15), rooms = Number(body.rooms ?? 4);
    if (![title, client, city, designer].every(v => typeof v === 'string' && v.trim()) ||
        !Number.isFinite(area) || area <= 0 || !Number.isFinite(budget) || budget <= 0) return null;
    return {
      title: title.trim().slice(0, 100),
      client: client.trim().slice(0, 100),
      city: city.trim().slice(0, 80),
      styleId: interiorStyles.some(s => s.id === styleId) ? styleId : interiorStyles[0].id,
      tier: ['essential', 'signature', 'bespoke'].includes(tier) ? tier : 'signature',
      area,
      budget,
      stage: PROJECT_STAGES.includes(stage) ? stage : 'Concept',
      progress: Math.max(0, Math.min(100, Math.round(Number.isFinite(progress) ? progress : 15))),
      designer: designer.trim().slice(0, 80),
      dueDate: typeof dueDate === 'string' && dueDate.trim() ? dueDate.trim().slice(0, 20) : '2027-04-30',
      rooms: Math.max(1, Math.min(20, Math.round(Number.isFinite(rooms) ? rooms : 4))),
    };
  }

  app.post('/api/interiors/projects', requireStudio, async (req, res) => {
    const values = interiorProjectValues(req.body || {});
    if (!values) return res.status(400).json({ error: 'Complete all project fields with valid values.' });
    const created = await store.createProject({ id: 'proj-' + randomUUID().slice(0, 8), ...values });
    res.status(201).json(created);
  });

  app.put('/api/interiors/projects/:id', requireStudio, async (req, res) => {
    const existing = await store.getProject(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Project not found.' });
    const values = interiorProjectValues({ ...existing, ...req.body });
    if (!values) return res.status(400).json({ error: 'Complete all project fields with valid values.' });
    const updated = await store.updateProject(existing.id, { ...existing, ...values });
    res.json(updated);
  });

  app.delete('/api/interiors/projects/:id', requireStudio, async (req, res) => {
    if (!(await store.deleteProject(req.params.id))) return res.status(404).json({ error: 'Project not found.' });
    res.json({ ok: true });
  });

  // Protected Property Admin Dashboard (requires admin role)
  app.get('/api/admin', requireAdmin, async (_req, res) => {
    const [properties, inquiries, visits, consultations] = await Promise.all([
      store.listProperties(),
      store.listInquiries(),
      store.listVisits(),
      store.listConsultations(),
    ]);
    res.json({ properties, inquiries, visits, consultations });
  });

  app.put('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
    const stage = LEAD_STAGES.includes(req.body?.stage) ? req.body.stage : null;
    if (!stage) return res.status(400).json({ error: 'Invalid lead stage.' });
    const updated = await store.updateInquiryStage(req.params.id, stage);
    return updated ? res.json(updated) : res.status(404).json({ error: 'Lead not found.' });
  });

  app.put('/api/admin/visits/:id', requireAdmin, async (req, res) => {
    const status = VISIT_STATUSES.includes(req.body?.status) ? req.body.status : null;
    if (!status) return res.status(400).json({ error: 'Invalid visit status.' });
    const updated = await store.updateVisitStatus(req.params.id, status);
    return updated ? res.json(updated) : res.status(404).json({ error: 'Visit booking not found.' });
  });

  function listingValues(body) {
    const { name, location, type, description, image } = body;
    const price = Number(body.price), beds = Number(body.beds), baths = Number(body.baths), area = Number(body.area);
    if (![name, location, type, description].every(v => typeof v === 'string' && v.trim()) ||
        ![price, beds, baths, area].every(v => Number.isFinite(v) && v > 0) ||
        !['Villa', 'House', 'Apartment'].includes(type)) return null;
    const city = typeof body.city === 'string' && body.city.trim() ? body.city.trim() : location.split(',')[0].trim();
    const amenities = Array.isArray(body.amenities) ? body.amenities.filter(a => typeof a === 'string').map(a => a.trim().slice(0, 50)).filter(Boolean).slice(0, 15) : [];
    return {
      name: name.trim().slice(0, 100), location: location.trim().slice(0, 100), city: city.slice(0, 80),
      type, description: description.trim().slice(0, 1000), price, beds, baths, area,
      furnishing: ['Fully furnished', 'Semi furnished', 'Unfurnished'].includes(body.furnishing) ? body.furnishing : 'Not specified',
      possession: ['Ready to move', 'Under construction'].includes(body.possession) ? body.possession : 'Not specified',
      amenities,
      image: typeof image === 'string' && (image.startsWith('/images/') || image.startsWith('https://')) ? image : '/images/estate.jpg',
      tag: 'New listing',
    };
  }

  app.post('/api/admin/properties', requireAdmin, async (req, res) => {
    const values = listingValues(req.body || {});
    if (!values) return res.status(400).json({ error: 'Complete all listing fields with valid values.' });
    const created = await store.createProperty({ id: randomUUID(), ...values });
    res.status(201).json(created);
  });

  app.put('/api/admin/properties/:id', requireAdmin, async (req, res) => {
    const values = listingValues(req.body || {});
    if (!values) return res.status(400).json({ error: 'Complete all listing fields with valid values.' });
    const updated = await store.updateProperty(req.params.id, values);
    return updated ? res.json(updated) : res.status(404).json({ error: 'Listing not found.' });
  });

  app.delete('/api/admin/properties/:id', requireAdmin, async (req, res) => {
    if (!(await store.deleteProperty(req.params.id))) return res.status(404).json({ error: 'Listing not found.' });
    res.json({ ok: true });
  });

  app.post('/api/admin/draft', requireAdmin, async (req, res) => {
    const { name = '', location = '', type = 'Home', beds = '' } = req.body || {};
    const fallback = `${String(name).slice(0, 100) || 'This residence'} is a ${String(beds).slice(0, 3)}-bedroom ${String(type).toLowerCase()} in ${String(location).slice(0, 100) || 'a desirable location'}, offering a refined setting for everyday living.`;
    if (!process.env.OPENAI_API_KEY) return res.json({ description: fallback, mode: 'template' });
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', signal: AbortSignal.timeout(12000),
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages: [
          { role: 'system', content: 'Write a concise real estate listing description using only the supplied facts. Return plain text.' },
          { role: 'user', content: JSON.stringify({ name, location, type, beds }).slice(0, 1000) }
        ] })
      });
      if (!response.ok) throw new Error('Provider unavailable');
      const data = await response.json();
      return res.json({ description: data.choices[0].message.content.slice(0, 1000), mode: 'ai' });
    } catch { return res.json({ description: fallback, mode: 'template' }); }
  });

  // Always return JSON for unmatched /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Always return JSON for API errors (never HTML)
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON payload.' });
    }
    if (err instanceof DatabaseConfigError) {
      return res.status(503).json({ error: err.message });
    }
    if (req.path.startsWith('/api')) {
      console.error('API Error:', err);
      return res.status(err.statusCode || err.status || 500).json({
        error: err.statusCode && err.statusCode < 500 ? err.message : 'Unable to process request right now.',
      });
    }
    return next(err);
  });

  app.locals.store = store;
  return app;
}

export const defaultStore = createDatabase();
export const app = createApp({ store: defaultStore });
