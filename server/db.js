import { neon } from '@neondatabase/serverless';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { properties as seedProperties } from './properties.js';
import { interiorProjects as seedProjects } from './interiors.js';

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (typeof password !== 'string' || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const expected = Buffer.from(keyHex, 'hex');
  const actual = scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

function safeJsonParse(raw, fallback) {
  if (raw == null) return fallback;
  if (typeof raw !== 'string') return raw;
  try { return JSON.parse(raw); } catch { return fallback; }
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'designer')),
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    expires_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS properties (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    city TEXT NOT NULL,
    type TEXT NOT NULL,
    price DOUBLE PRECISION NOT NULL,
    beds INTEGER NOT NULL,
    baths INTEGER NOT NULL,
    area DOUBLE PRECISION NOT NULL,
    image TEXT NOT NULL,
    tag TEXT NOT NULL,
    furnishing TEXT NOT NULL,
    possession TEXT NOT NULL,
    amenities TEXT NOT NULL,
    description TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    property_id TEXT,
    stage TEXT NOT NULL DEFAULT 'New',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL,
    slot TEXT NOT NULL,
    mode TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Confirmed',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS interior_projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    client TEXT NOT NULL,
    city TEXT NOT NULL,
    style_id TEXT NOT NULL,
    tier TEXT NOT NULL,
    area DOUBLE PRECISION NOT NULL,
    budget DOUBLE PRECISION NOT NULL,
    stage TEXT NOT NULL,
    progress INTEGER NOT NULL,
    designer TEXT NOT NULL,
    due_date TEXT NOT NULL,
    rooms INTEGER NOT NULL,
    last_client_approval TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS consultations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    style_id TEXT NOT NULL,
    tier TEXT NOT NULL,
    area DOUBLE PRECISION NOT NULL DEFAULT 0,
    budget DOUBLE PRECISION NOT NULL DEFAULT 0,
    rooms TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
];

// Row mappers
const mapProperty = r => r ? {
  id: r.id,
  name: r.name,
  location: r.location,
  city: r.city,
  type: r.type,
  price: Number(r.price),
  beds: Number(r.beds),
  baths: Number(r.baths),
  area: Number(r.area),
  image: r.image,
  tag: r.tag,
  furnishing: r.furnishing,
  possession: r.possession,
  amenities: safeJsonParse(r.amenities, []),
  description: r.description,
} : null;

const mapInquiry = r => r ? {
  id: r.id,
  name: r.name,
  email: r.email,
  message: r.message,
  propertyId: r.property_id,
  stage: r.stage,
  createdAt: r.created_at,
} : null;

const mapVisit = r => r ? {
  id: r.id,
  propertyId: r.property_id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  date: r.date,
  slot: r.slot,
  mode: r.mode,
  notes: r.notes,
  status: r.status,
  createdAt: r.created_at,
} : null;

const mapProject = r => r ? {
  id: r.id,
  title: r.title,
  client: r.client,
  city: r.city,
  styleId: r.style_id,
  tier: r.tier,
  area: Number(r.area),
  budget: Number(r.budget),
  stage: r.stage,
  progress: Number(r.progress),
  designer: r.designer,
  dueDate: r.due_date,
  rooms: Number(r.rooms),
  ...(r.last_client_approval ? { lastClientApproval: safeJsonParse(r.last_client_approval, null) } : {}),
} : null;

const mapConsultation = r => r ? {
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  city: r.city,
  styleId: r.style_id,
  tier: r.tier,
  area: Number(r.area),
  budget: Number(r.budget),
  rooms: safeJsonParse(r.rooms, []),
  notes: r.notes,
  createdAt: r.created_at,
} : null;

export class DatabaseConfigError extends Error {
  constructor(message = 'DATABASE_URL environment variable is not configured.') {
    super(message);
    this.name = 'DatabaseConfigError';
    this.statusCode = 503;
  }
}

export function createDatabase(options = {}) {
  const opts = typeof options === 'string' ? { databaseUrl: options } : (options || {});
  const injectedQuery = typeof opts.queryFn === 'function' ? opts.queryFn : null;
  let cachedUrl = opts.databaseUrl || null;
  let sqlClient = null;
  let initPromise = null;

  function resolveDatabaseUrl() {
    return opts.databaseUrl || process.env.DATABASE_URL || '';
  }

  function getExecutor() {
    if (injectedQuery) return injectedQuery;
    const url = resolveDatabaseUrl();
    if (!url) throw new DatabaseConfigError();
    if (!sqlClient || cachedUrl !== url) {
      cachedUrl = url;
      sqlClient = neon(url);
      initPromise = null;
    }
    return (text, params = []) => sqlClient.query(text, params);
  }

  async function exec(text, params = []) {
    const query = getExecutor();
    return query(text, params);
  }

  async function initialize() {
    for (const statement of SCHEMA_STATEMENTS) {
      await exec(statement);
    }

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@havenestates.com').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'HavenDemo2027';
    const designerEmail = (process.env.DESIGNER_EMAIL || 'designer@havenestates.com').toLowerCase();
    const designerPassword = process.env.DESIGNER_PASSWORD || 'DesignDemo2027';
    const nowIso = new Date().toISOString();

    await exec(
      `INSERT INTO users (id, email, password_hash, role, name, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO NOTHING`,
      ['usr-admin', adminEmail, hashPassword(adminPassword), 'admin', 'Property Admin', nowIso]
    );
    await exec(
      `INSERT INTO users (id, email, password_hash, role, name, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO NOTHING`,
      ['usr-designer', designerEmail, hashPassword(designerPassword), 'designer', 'Lead Interior Designer', nowIso]
    );

    const propCountRows = await exec('SELECT COUNT(*)::int AS c FROM properties');
    if (Number(propCountRows[0]?.c || 0) === 0) {
      for (let idx = 0; idx < seedProperties.length; idx++) {
        const p = seedProperties[idx];
        await exec(
          `INSERT INTO properties
           (id, sort_order, name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
           ON CONFLICT (id) DO NOTHING`,
          [
            p.id, idx, p.name, p.location, p.city, p.type, Number(p.price), Number(p.beds),
            Number(p.baths), Number(p.area), p.image, p.tag || 'Featured',
            p.furnishing || 'Not specified', p.possession || 'Ready to move',
            JSON.stringify(Array.isArray(p.amenities) ? p.amenities : []), p.description,
          ]
        );
      }
    }

    const projCountRows = await exec('SELECT COUNT(*)::int AS c FROM interior_projects');
    if (Number(projCountRows[0]?.c || 0) === 0) {
      for (const p of seedProjects) {
        await exec(
          `INSERT INTO interior_projects
           (id, title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
           ON CONFLICT (id) DO NOTHING`,
          [
            p.id, p.title, p.client, p.city, p.styleId, p.tier, Number(p.area), Number(p.budget),
            p.stage, Number(p.progress), p.designer, p.dueDate, Number(p.rooms || 4),
            p.lastClientApproval ? JSON.stringify(p.lastClientApproval) : null, nowIso,
          ]
        );
      }
    }
  }

  async function ensureReady() {
    getExecutor();
    if (!initPromise) {
      initPromise = initialize().catch(err => {
        initPromise = null;
        throw err;
      });
    }
    await initPromise;
  }

  return {
    isConfigured() {
      return Boolean(injectedQuery || resolveDatabaseUrl());
    },

    async ensureReady() {
      await ensureReady();
    },

    async checkHealth() {
      const configured = this.isConfigured();
      if (!configured) {
        return {
          ok: false,
          configured: false,
          database: 'neon-postgresql',
          error: 'DATABASE_URL environment variable is not configured.',
        };
      }
      try {
        await exec('SELECT 1 AS ok');
        return {
          ok: true,
          configured: true,
          database: 'neon-postgresql',
        };
      } catch (err) {
        return {
          ok: false,
          configured: true,
          database: 'neon-postgresql',
          error: err instanceof Error ? err.message : 'Database connection failed.',
        };
      }
    },

    // Auth & Sessions
    async authenticateUser(email, password) {
      await ensureReady();
      const rows = await exec(
        'SELECT * FROM users WHERE email = $1',
        [String(email || '').trim().toLowerCase()]
      );
      const user = rows[0];
      if (!user || !verifyPassword(password, user.password_hash)) return null;
      return { id: user.id, email: user.email, role: user.role, name: user.name };
    },

    async createSession(user, ttlMs = 8 * 60 * 60 * 1000) {
      await ensureReady();
      const token = randomBytes(24).toString('hex');
      const now = Date.now();
      const expiresAt = now + ttlMs;
      await exec('DELETE FROM sessions WHERE expires_at < $1', [now]);
      await exec(
        'INSERT INTO sessions (token, user_id, email, role, expires_at) VALUES ($1, $2, $3, $4, $5)',
        [token, user.id, user.email, user.role, expiresAt]
      );
      return { token, expiresAt };
    },

    async getSession(token) {
      if (!token) return null;
      await ensureReady();
      const rows = await exec('SELECT * FROM sessions WHERE token = $1', [token]);
      const row = rows[0];
      if (!row) return null;
      const expiresAt = Number(row.expires_at);
      if (expiresAt < Date.now()) {
        await exec('DELETE FROM sessions WHERE token = $1', [token]);
        return null;
      }
      return { token: row.token, userId: row.user_id, email: row.email, role: row.role, expiresAt };
    },

    async deleteSession(token) {
      if (!token) return;
      await ensureReady();
      await exec('DELETE FROM sessions WHERE token = $1', [token]);
    },

    // Properties
    async listProperties() {
      await ensureReady();
      const rows = await exec('SELECT * FROM properties ORDER BY sort_order ASC, id DESC');
      return rows.map(mapProperty);
    },

    async getProperty(id) {
      await ensureReady();
      const rows = await exec('SELECT * FROM properties WHERE id = $1', [id]);
      return mapProperty(rows[0] || null);
    },

    async createProperty(p) {
      await ensureReady();
      const minRows = await exec('SELECT COALESCE(MIN(sort_order), 0)::int AS m FROM properties');
      const nextOrder = Number(minRows[0]?.m || 0) - 1;
      const rows = await exec(
        `INSERT INTO properties
         (id, sort_order, name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         RETURNING *`,
        [
          p.id, nextOrder, p.name, p.location, p.city, p.type, Number(p.price), Number(p.beds),
          Number(p.baths), Number(p.area), p.image, p.tag || 'New listing', p.furnishing,
          p.possession, JSON.stringify(p.amenities || []), p.description,
        ]
      );
      return mapProperty(rows[0] || null);
    },

    async updateProperty(id, p) {
      await ensureReady();
      const rows = await exec(
        `UPDATE properties
         SET name=$1, location=$2, city=$3, type=$4, price=$5, beds=$6, baths=$7, area=$8,
             image=$9, tag=$10, furnishing=$11, possession=$12, amenities=$13, description=$14
         WHERE id=$15
         RETURNING *`,
        [
          p.name, p.location, p.city, p.type, Number(p.price), Number(p.beds), Number(p.baths),
          Number(p.area), p.image, p.tag || 'New listing', p.furnishing, p.possession,
          JSON.stringify(p.amenities || []), p.description, id,
        ]
      );
      return mapProperty(rows[0] || null);
    },

    async deleteProperty(id) {
      await ensureReady();
      const rows = await exec('DELETE FROM properties WHERE id = $1 RETURNING id', [id]);
      return rows.length > 0;
    },

    // Inquiries & Kanban leads
    async listInquiries() {
      await ensureReady();
      const rows = await exec('SELECT * FROM inquiries ORDER BY created_at DESC');
      return rows.map(mapInquiry);
    },

    async createInquiry(entry) {
      await ensureReady();
      const rows = await exec(
        `INSERT INTO inquiries (id, name, email, message, property_id, stage, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [entry.id, entry.name, entry.email, entry.message, entry.propertyId || null, entry.stage || 'New', entry.createdAt]
      );
      return mapInquiry(rows[0] || null);
    },

    async updateInquiryStage(id, stage) {
      await ensureReady();
      const rows = await exec(
        'UPDATE inquiries SET stage = $1 WHERE id = $2 RETURNING *',
        [stage, id]
      );
      return mapInquiry(rows[0] || null);
    },

    // Visits
    async listVisits() {
      await ensureReady();
      const rows = await exec('SELECT * FROM visits ORDER BY created_at DESC');
      return rows.map(mapVisit);
    },

    async createVisit(v) {
      await ensureReady();
      const rows = await exec(
        `INSERT INTO visits (id, property_id, name, email, phone, date, slot, mode, notes, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [v.id, v.propertyId, v.name, v.email, v.phone || '', v.date, v.slot, v.mode, v.notes || '', v.status || 'Confirmed', v.createdAt]
      );
      return mapVisit(rows[0] || null);
    },

    async updateVisitStatus(id, status) {
      await ensureReady();
      const rows = await exec(
        'UPDATE visits SET status = $1 WHERE id = $2 RETURNING *',
        [status, id]
      );
      return mapVisit(rows[0] || null);
    },

    // Interior Projects & Consultations
    async listProjects() {
      await ensureReady();
      const rows = await exec('SELECT * FROM interior_projects ORDER BY created_at DESC, id DESC');
      return rows.map(mapProject);
    },

    async getProject(id) {
      await ensureReady();
      const rows = await exec('SELECT * FROM interior_projects WHERE id = $1', [id]);
      return mapProject(rows[0] || null);
    },

    async createProject(p) {
      await ensureReady();
      const rows = await exec(
        `INSERT INTO interior_projects
         (id, title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         RETURNING *`,
        [
          p.id, p.title, p.client, p.city, p.styleId, p.tier, Number(p.area), Number(p.budget),
          p.stage, Number(p.progress), p.designer, p.dueDate, Number(p.rooms),
          null, new Date().toISOString(),
        ]
      );
      return mapProject(rows[0] || null);
    },

    async updateProject(id, p) {
      await ensureReady();
      const rows = await exec(
        `UPDATE interior_projects
         SET title=$1, client=$2, city=$3, style_id=$4, tier=$5, area=$6, budget=$7,
             stage=$8, progress=$9, designer=$10, due_date=$11, rooms=$12, last_client_approval=$13
         WHERE id=$14
         RETURNING *`,
        [
          p.title, p.client, p.city, p.styleId, p.tier, Number(p.area), Number(p.budget),
          p.stage, Number(p.progress), p.designer, p.dueDate, Number(p.rooms),
          p.lastClientApproval ? JSON.stringify(p.lastClientApproval) : null, id,
        ]
      );
      return mapProject(rows[0] || null);
    },

    async deleteProject(id) {
      await ensureReady();
      const rows = await exec('DELETE FROM interior_projects WHERE id = $1 RETURNING id', [id]);
      return rows.length > 0;
    },

    async listConsultations() {
      await ensureReady();
      const rows = await exec('SELECT * FROM consultations ORDER BY created_at DESC');
      return rows.map(mapConsultation);
    },

    async createConsultation(c) {
      await ensureReady();
      const rows = await exec(
        `INSERT INTO consultations (id, name, email, phone, city, style_id, tier, area, budget, rooms, notes, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING *`,
        [
          c.id, c.name, c.email, c.phone || '', c.city || '', c.styleId, c.tier,
          Number(c.area || 0), Number(c.budget || 0), JSON.stringify(c.rooms || []),
          c.notes || '', c.createdAt,
        ]
      );
      return mapConsultation(rows[0] || null);
    },
  };
}
