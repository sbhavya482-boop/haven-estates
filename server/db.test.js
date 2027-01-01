import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase, DatabaseConfigError, hashPassword, verifyPassword } from './db.js';

/**
 * Lightweight PostgreSQL query simulator that models the exact row shapes and
 * parameter placeholders ($1, $2, ...) used by server/db.js with @neondatabase/serverless.
 */
export function createMockPgQuery() {
  const tables = {
    users: new Map(),
    sessions: new Map(),
    properties: new Map(),
    inquiries: new Map(),
    visits: new Map(),
    interior_projects: new Map(),
    consultations: new Map(),
  };
  const executedSql = [];

  async function query(rawSql, params = []) {
    const sql = rawSql.replace(/\s+/g, ' ').trim();
    executedSql.push({ sql, params });

    if (sql === 'SELECT 1 AS ok') return [{ ok: 1 }];
    if (sql.startsWith('CREATE TABLE IF NOT EXISTS')) {
      assert.ok(!sql.includes(';'), `DDL statement must be single-statement: ${sql}`);
      return [];
    }

    // USERS
    if (sql.startsWith('INSERT INTO users')) {
      const [id, email, password_hash, role, name, created_at] = params;
      if (![...tables.users.values()].some(u => u.email === email)) {
        tables.users.set(id, { id, email, password_hash, role, name, created_at });
      }
      return [];
    }
    if (sql.startsWith('SELECT * FROM users WHERE email = $1')) {
      const row = [...tables.users.values()].find(u => u.email === params[0]);
      return row ? [{ ...row }] : [];
    }

    // SESSIONS
    if (sql.startsWith('DELETE FROM sessions WHERE expires_at < $1')) {
      for (const [k, v] of tables.sessions.entries()) {
        if (Number(v.expires_at) < Number(params[0])) tables.sessions.delete(k);
      }
      return [];
    }
    if (sql.startsWith('INSERT INTO sessions')) {
      const [token, user_id, email, role, expires_at] = params;
      // Model Postgres BIGINT returned as string on SELECT
      tables.sessions.set(token, { token, user_id, email, role, expires_at: String(expires_at) });
      return [];
    }
    if (sql.startsWith('SELECT * FROM sessions WHERE token = $1')) {
      const row = tables.sessions.get(params[0]);
      return row ? [{ ...row }] : [];
    }
    if (sql.startsWith('DELETE FROM sessions WHERE token = $1')) {
      tables.sessions.delete(params[0]);
      return [];
    }

    // PROPERTIES
    if (sql.startsWith('SELECT COUNT(*)::int AS c FROM properties')) {
      return [{ c: tables.properties.size }];
    }
    if (sql.startsWith('SELECT COALESCE(MIN(sort_order), 0)::int AS m FROM properties')) {
      const vals = [...tables.properties.values()].map(p => p.sort_order);
      return [{ m: vals.length ? Math.min(...vals) : 0 }];
    }
    if (sql.startsWith('INSERT INTO properties')) {
      const [id, sort_order, name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description] = params;
      if (sql.includes('ON CONFLICT (id) DO NOTHING') && tables.properties.has(id)) return [];
      const row = { id, sort_order, name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description };
      tables.properties.set(id, row);
      return sql.includes('RETURNING *') ? [{ ...row }] : [];
    }
    if (sql.startsWith('SELECT * FROM properties ORDER BY sort_order ASC, id DESC')) {
      return [...tables.properties.values()]
        .sort((a, b) => a.sort_order - b.sort_order || b.id.localeCompare(a.id))
        .map(r => ({ ...r }));
    }
    if (sql.startsWith('SELECT * FROM properties WHERE id = $1')) {
      const row = tables.properties.get(params[0]);
      return row ? [{ ...row }] : [];
    }
    if (sql.startsWith('UPDATE properties SET')) {
      const [name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description, id] = params;
      const existing = tables.properties.get(id);
      if (!existing) return [];
      const updated = { ...existing, name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description };
      tables.properties.set(id, updated);
      return [{ ...updated }];
    }
    if (sql.startsWith('DELETE FROM properties WHERE id = $1 RETURNING id')) {
      return tables.properties.delete(params[0]) ? [{ id: params[0] }] : [];
    }

    // INQUIRIES
    if (sql.startsWith('SELECT * FROM inquiries ORDER BY created_at DESC')) {
      return [...tables.inquiries.values()]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(r => ({ ...r }));
    }
    if (sql.startsWith('INSERT INTO inquiries')) {
      const [id, name, email, message, property_id, stage, created_at] = params;
      const row = { id, name, email, message, property_id, stage, created_at };
      tables.inquiries.set(id, row);
      return [{ ...row }];
    }
    if (sql.startsWith('UPDATE inquiries SET stage = $1 WHERE id = $2 RETURNING *')) {
      const existing = tables.inquiries.get(params[1]);
      if (!existing) return [];
      const updated = { ...existing, stage: params[0] };
      tables.inquiries.set(params[1], updated);
      return [{ ...updated }];
    }

    // VISITS
    if (sql.startsWith('SELECT * FROM visits ORDER BY created_at DESC')) {
      return [...tables.visits.values()]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(r => ({ ...r }));
    }
    if (sql.startsWith('INSERT INTO visits')) {
      const [id, property_id, name, email, phone, date, slot, mode, notes, status, created_at] = params;
      const row = { id, property_id, name, email, phone, date, slot, mode, notes, status, created_at };
      tables.visits.set(id, row);
      return [{ ...row }];
    }
    if (sql.startsWith('UPDATE visits SET status = $1 WHERE id = $2 RETURNING *')) {
      const existing = tables.visits.get(params[1]);
      if (!existing) return [];
      const updated = { ...existing, status: params[0] };
      tables.visits.set(params[1], updated);
      return [{ ...updated }];
    }

    // INTERIOR PROJECTS
    if (sql.startsWith('SELECT COUNT(*)::int AS c FROM interior_projects')) {
      return [{ c: tables.interior_projects.size }];
    }
    if (sql.startsWith('INSERT INTO interior_projects')) {
      const [id, title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval, created_at] = params;
      if (sql.includes('ON CONFLICT (id) DO NOTHING') && tables.interior_projects.has(id)) return [];
      const row = { id, title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval, created_at };
      tables.interior_projects.set(id, row);
      return sql.includes('RETURNING *') ? [{ ...row }] : [];
    }
    if (sql.startsWith('SELECT * FROM interior_projects ORDER BY created_at DESC, id DESC')) {
      return [...tables.interior_projects.values()]
        .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
        .map(r => ({ ...r }));
    }
    if (sql.startsWith('SELECT * FROM interior_projects WHERE id = $1')) {
      const row = tables.interior_projects.get(params[0]);
      return row ? [{ ...row }] : [];
    }
    if (sql.startsWith('UPDATE interior_projects SET')) {
      const [title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval, id] = params;
      const existing = tables.interior_projects.get(id);
      if (!existing) return [];
      const updated = { ...existing, title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval };
      tables.interior_projects.set(id, updated);
      return [{ ...updated }];
    }
    if (sql.startsWith('DELETE FROM interior_projects WHERE id = $1 RETURNING id')) {
      return tables.interior_projects.delete(params[0]) ? [{ id: params[0] }] : [];
    }

    // CONSULTATIONS
    if (sql.startsWith('SELECT * FROM consultations ORDER BY created_at DESC')) {
      return [...tables.consultations.values()]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(r => ({ ...r }));
    }
    if (sql.startsWith('INSERT INTO consultations')) {
      const [id, name, email, phone, city, style_id, tier, area, budget, rooms, notes, created_at] = params;
      const row = { id, name, email, phone, city, style_id, tier, area, budget, rooms, notes, created_at };
      tables.consultations.set(id, row);
      return [{ ...row }];
    }

    throw new Error(`Unhandled SQL in mock PG runner: ${sql}`);
  }

  return { query, tables, executedSql };
}

test('scrypt password hashing verifies correct passwords and rejects wrong ones', () => {
  const hashed = hashPassword('SecretPass123!');
  assert.ok(hashed.includes(':'));
  assert.equal(verifyPassword('SecretPass123!', hashed), true);
  assert.equal(verifyPassword('WrongPass', hashed), false);
});

test('missing DATABASE_URL reports unhealthy without crashing at module init', async () => {
  const prev = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const store = createDatabase();
    assert.equal(store.isConfigured(), false);
    const health = await store.checkHealth();
    assert.equal(health.ok, false);
    assert.equal(health.configured, false);
    assert.equal(health.database, 'neon-postgresql');
    await assert.rejects(() => store.listProperties(), DatabaseConfigError);
  } finally {
    if (prev !== undefined) process.env.DATABASE_URL = prev;
  }
});

test('Neon PostgreSQL adapter seeds roles, properties, projects and persists CRUD', async () => {
  const mock = createMockPgQuery();
  const store = createDatabase({ queryFn: mock.query });

  const health = await store.checkHealth();
  assert.deepEqual(health, { ok: true, configured: true, database: 'neon-postgresql' });

  const admin = await store.authenticateUser('admin@havenestates.com', 'HavenDemo2027');
  const designer = await store.authenticateUser('designer@havenestates.com', 'DesignDemo2027');
  assert.equal(admin?.role, 'admin');
  assert.equal(designer?.role, 'designer');
  assert.equal(await store.authenticateUser('admin@havenestates.com', 'wrong'), null);

  // Verify all 7 tables were created with single-statement DDL
  const ddlCount = mock.executedSql.filter(q => q.sql.startsWith('CREATE TABLE IF NOT EXISTS')).length;
  assert.equal(ddlCount, 7);

  // Sessions (with BIGINT returned as string)
  const session = await store.createSession(designer);
  const fetched = await store.getSession(session.token);
  assert.equal(fetched?.role, 'designer');
  assert.equal(typeof fetched?.expiresAt, 'number');
  await store.deleteSession(session.token);
  assert.equal(await store.getSession(session.token), null);

  // Properties CRUD
  const props = await store.listProperties();
  assert.ok(props.length >= 8);
  const newProp = await store.createProperty({
    id: 'prop-test-1',
    name: 'Test Penthouse',
    location: 'Bandra, Mumbai',
    city: 'Mumbai',
    type: 'Apartment',
    price: 55000000,
    beds: 4,
    baths: 4,
    area: 3100,
    image: '/images/hero.jpg',
    tag: 'New listing',
    furnishing: 'Fully furnished',
    possession: 'Ready to move',
    amenities: ['Sea view', 'Terrace'],
    description: 'Penthouse for testing.',
  });
  assert.equal(newProp.price, 55000000);
  const ordered = await store.listProperties();
  assert.equal(ordered[0].id, 'prop-test-1');
  const updatedProp = await store.updateProperty('prop-test-1', { ...newProp, price: 56000000 });
  assert.equal(updatedProp.price, 56000000);
  assert.equal(await store.deleteProperty('prop-test-1'), true);
  assert.equal(await store.getProperty('prop-test-1'), null);

  // Inquiries & Visits
  const created = await store.createInquiry({
    id: 'inq-test-1',
    name: 'Test Buyer',
    email: 'buyer@example.com',
    message: 'Interested in Worli flat',
    propertyId: 'mumbai',
    stage: 'New',
    createdAt: new Date().toISOString(),
  });
  assert.equal(created.stage, 'New');
  const updated = await store.updateInquiryStage('inq-test-1', 'Negotiation');
  assert.equal(updated.stage, 'Negotiation');

  const visit = await store.createVisit({
    id: 'VST-TEST01',
    propertyId: 'mumbai',
    name: 'Test Buyer',
    email: 'buyer@example.com',
    phone: '+91 9876543210',
    date: '2027-02-15',
    slot: '11:00 AM',
    mode: 'In-Person',
    notes: 'Parking check',
    status: 'Confirmed',
    createdAt: new Date().toISOString(),
  });
  assert.equal(visit.status, 'Confirmed');
  const completedVisit = await store.updateVisitStatus('VST-TEST01', 'Completed');
  assert.equal(completedVisit.status, 'Completed');

  // Interior projects & Consultations
  const projects = await store.listProjects();
  assert.ok(projects.length >= 1);
  const proj = await store.createProject({
    id: 'proj-test-1',
    title: 'Test Loft',
    client: 'Asha',
    city: 'Mumbai',
    styleId: 'warm-minimal',
    tier: 'signature',
    area: 1800,
    budget: 4500000,
    stage: 'Concept',
    progress: 20,
    designer: 'Maya',
    dueDate: '2027-06-30',
    rooms: 4,
  });
  const approvedProj = await store.updateProject(proj.id, {
    ...proj,
    stage: '3D Design',
    progress: 50,
    lastClientApproval: { approvedStage: 'Concept', note: 'Looks great', at: new Date().toISOString() },
  });
  assert.equal(approvedProj.lastClientApproval.approvedStage, 'Concept');
  assert.equal(await store.deleteProject(proj.id), true);

  const consult = await store.createConsultation({
    id: 'con-test-1',
    name: 'Rohan',
    email: 'rohan@example.com',
    phone: '',
    city: 'Pune',
    styleId: 'warm-minimal',
    tier: 'essential',
    area: 1400,
    budget: 2600000,
    rooms: ['Living', 'Kitchen'],
    notes: 'Minimalist look',
    createdAt: new Date().toISOString(),
  });
  assert.equal(consult.city, 'Pune');
  assert.equal((await store.listConsultations()).length, 1);
});
