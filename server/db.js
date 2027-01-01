import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { randomBytes, scryptSync, timingSafeEqual, randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { properties as seedProperties } from './properties.js';
import { interiorProjects as seedProjects } from './interiors.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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

function readJsonSafe(filePath) {
  if (!existsSync(filePath)) return null;
  try { return JSON.parse(readFileSync(filePath, 'utf8')); } catch { return null; }
}

function readJsonlSafe(filePath) {
  if (!existsSync(filePath)) return [];
  try {
    return readFileSync(filePath, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map(line => JSON.parse(line));
  } catch { return []; }
}

export function createDatabase(dbFilePath) {
  const target = dbFilePath || process.env.DATABASE_PATH || path.join(root, 'data', 'haven.db');
  if (target !== ':memory:') {
    mkdirSync(path.dirname(target), { recursive: true });
  }
  const db = new DatabaseSync(target);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'designer')),
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      city TEXT NOT NULL,
      type TEXT NOT NULL,
      price REAL NOT NULL,
      beds INTEGER NOT NULL,
      baths INTEGER NOT NULL,
      area REAL NOT NULL,
      image TEXT NOT NULL,
      tag TEXT NOT NULL,
      furnishing TEXT NOT NULL,
      possession TEXT NOT NULL,
      amenities TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      property_id TEXT,
      stage TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visits (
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
    );

    CREATE TABLE IF NOT EXISTS interior_projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      client TEXT NOT NULL,
      city TEXT NOT NULL,
      style_id TEXT NOT NULL,
      tier TEXT NOT NULL,
      area REAL NOT NULL,
      budget REAL NOT NULL,
      stage TEXT NOT NULL,
      progress INTEGER NOT NULL,
      designer TEXT NOT NULL,
      due_date TEXT NOT NULL,
      rooms INTEGER NOT NULL,
      last_client_approval TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS consultations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      style_id TEXT NOT NULL,
      tier TEXT NOT NULL,
      area REAL NOT NULL DEFAULT 0,
      budget REAL NOT NULL DEFAULT 0,
      rooms TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  const upsertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, role, name, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING
  `);

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@havenestates.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'HavenDemo2027';
  const designerEmail = (process.env.DESIGNER_EMAIL || 'designer@havenestates.com').toLowerCase();
  const designerPassword = process.env.DESIGNER_PASSWORD || 'DesignDemo2027';
  const nowIso = new Date().toISOString();

  upsertUser.run('usr-admin', adminEmail, hashPassword(adminPassword), 'admin', 'Property Admin', nowIso);
  upsertUser.run('usr-designer', designerEmail, hashPassword(designerPassword), 'designer', 'Lead Interior Designer', nowIso);

  // Seed properties (migrate legacy data/properties.json if present)
  const propCount = db.prepare('SELECT COUNT(*) AS c FROM properties').get().c;
  if (propCount === 0) {
    const legacyProps = readJsonSafe(path.join(root, 'data', 'properties.json'));
    const list = Array.isArray(legacyProps) && legacyProps.length ? legacyProps : seedProperties;
    const insProp = db.prepare(`
      INSERT OR IGNORE INTO properties
      (id, sort_order, name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    list.forEach((p, idx) => {
      insProp.run(
        p.id, idx, p.name, p.location, p.city, p.type, Number(p.price), Number(p.beds),
        Number(p.baths), Number(p.area), p.image, p.tag || 'Featured',
        p.furnishing || 'Not specified', p.possession || 'Ready to move',
        JSON.stringify(Array.isArray(p.amenities) ? p.amenities : []), p.description
      );
    });
  }

  // Seed interior projects (migrate legacy json if present)
  const projCount = db.prepare('SELECT COUNT(*) AS c FROM interior_projects').get().c;
  if (projCount === 0) {
    const legacyProjs = readJsonSafe(path.join(root, 'data', 'interior-projects.json'));
    const list = Array.isArray(legacyProjs) && legacyProjs.length ? legacyProjs : seedProjects;
    const insProj = db.prepare(`
      INSERT OR IGNORE INTO interior_projects
      (id, title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    list.forEach(p => {
      insProj.run(
        p.id, p.title, p.client, p.city, p.styleId, p.tier, Number(p.area), Number(p.budget),
        p.stage, Number(p.progress), p.designer, p.dueDate, Number(p.rooms || 4),
        p.lastClientApproval ? JSON.stringify(p.lastClientApproval) : null, nowIso
      );
    });
  }

  // Migrate legacy inquiries/visits/consultations once if empty
  if (db.prepare('SELECT COUNT(*) AS c FROM inquiries').get().c === 0) {
    const legacyInq = readJsonSafe(path.join(root, 'data', 'inquiries.json')) || readJsonlSafe(path.join(root, 'data', 'inquiries.jsonl'));
    const insInq = db.prepare(`
      INSERT OR IGNORE INTO inquiries (id, name, email, message, property_id, stage, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    legacyInq.forEach(i => {
      insInq.run(
        i.id || 'inq-' + randomUUID().slice(0, 8), i.name, i.email, i.message,
        i.propertyId || null, i.stage || 'New', i.createdAt || nowIso
      );
    });
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM visits').get().c === 0) {
    const legacyVisits = readJsonSafe(path.join(root, 'data', 'visits.json')) || [];
    const insVisit = db.prepare(`
      INSERT OR IGNORE INTO visits (id, property_id, name, email, phone, date, slot, mode, notes, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    legacyVisits.forEach(v => {
      insVisit.run(v.id, v.propertyId, v.name, v.email, v.phone || '', v.date, v.slot, v.mode || 'In-Person', v.notes || '', v.status || 'Confirmed', v.createdAt || nowIso);
    });
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM consultations').get().c === 0) {
    const legacyConsults = readJsonlSafe(path.join(root, 'data', 'interiors.jsonl'));
    const insConsult = db.prepare(`
      INSERT OR IGNORE INTO consultations (id, name, email, phone, city, style_id, tier, area, budget, rooms, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    legacyConsults.forEach(c => {
      insConsult.run(
        c.id || randomUUID(), c.name, c.email, c.phone || '', c.city || '', c.styleId || 'warm-minimal',
        c.tier || 'signature', Number(c.area || 0), Number(c.budget || 0),
        JSON.stringify(Array.isArray(c.rooms) ? c.rooms : []), c.notes || '', c.createdAt || nowIso
      );
    });
  }

  // Row mappers
  const mapProperty = r => r ? {
    id: r.id, name: r.name, location: r.location, city: r.city, type: r.type,
    price: r.price, beds: r.beds, baths: r.baths, area: r.area, image: r.image,
    tag: r.tag, furnishing: r.furnishing, possession: r.possession,
    amenities: JSON.parse(r.amenities || '[]'), description: r.description,
  } : null;

  const mapInquiry = r => r ? {
    id: r.id, name: r.name, email: r.email, message: r.message,
    propertyId: r.property_id, stage: r.stage, createdAt: r.created_at,
  } : null;

  const mapVisit = r => r ? {
    id: r.id, propertyId: r.property_id, name: r.name, email: r.email,
    phone: r.phone, date: r.date, slot: r.slot, mode: r.mode,
    notes: r.notes, status: r.status, createdAt: r.created_at,
  } : null;

  const mapProject = r => r ? {
    id: r.id, title: r.title, client: r.client, city: r.city,
    styleId: r.style_id, tier: r.tier, area: r.area, budget: r.budget,
    stage: r.stage, progress: r.progress, designer: r.designer,
    dueDate: r.due_date, rooms: r.rooms,
    ...(r.last_client_approval ? { lastClientApproval: JSON.parse(r.last_client_approval) } : {}),
  } : null;

  const mapConsultation = r => r ? {
    id: r.id, name: r.name, email: r.email, phone: r.phone, city: r.city,
    styleId: r.style_id, tier: r.tier, area: r.area, budget: r.budget,
    rooms: JSON.parse(r.rooms || '[]'), notes: r.notes, createdAt: r.created_at,
  } : null;

  return {
    db,
    // Auth & Sessions
    authenticateUser(email, password) {
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase());
      if (!user || !verifyPassword(password, user.password_hash)) return null;
      return { id: user.id, email: user.email, role: user.role, name: user.name };
    },
    createSession(user, ttlMs = 8 * 60 * 60 * 1000) {
      const token = randomBytes(24).toString('hex');
      const expiresAt = Date.now() + ttlMs;
      db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
      db.prepare('INSERT INTO sessions (token, user_id, email, role, expires_at) VALUES (?, ?, ?, ?, ?)')
        .run(token, user.id, user.email, user.role, expiresAt);
      return { token, expiresAt };
    },
    getSession(token) {
      if (!token) return null;
      const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);
      if (!row || row.expires_at < Date.now()) {
        if (row) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
        return null;
      }
      return { token: row.token, userId: row.user_id, email: row.email, role: row.role, expiresAt: row.expires_at };
    },
    deleteSession(token) {
      if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    },

    // Properties
    listProperties() {
      return db.prepare('SELECT * FROM properties ORDER BY sort_order ASC, rowid DESC').all().map(mapProperty);
    },
    getProperty(id) {
      return mapProperty(db.prepare('SELECT * FROM properties WHERE id = ?').get(id));
    },
    createProperty(p) {
      const minOrder = db.prepare('SELECT COALESCE(MIN(sort_order), 0) AS m FROM properties').get().m;
      db.prepare(`
        INSERT INTO properties
        (id, sort_order, name, location, city, type, price, beds, baths, area, image, tag, furnishing, possession, amenities, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        p.id, minOrder - 1, p.name, p.location, p.city, p.type, p.price, p.beds, p.baths,
        p.area, p.image, p.tag || 'New listing', p.furnishing, p.possession,
        JSON.stringify(p.amenities || []), p.description
      );
      return this.getProperty(p.id);
    },
    updateProperty(id, p) {
      const res = db.prepare(`
        UPDATE properties SET name=?, location=?, city=?, type=?, price=?, beds=?, baths=?, area=?,
        image=?, tag=?, furnishing=?, possession=?, amenities=?, description=? WHERE id=?
      `).run(
        p.name, p.location, p.city, p.type, p.price, p.beds, p.baths, p.area,
        p.image, p.tag || 'New listing', p.furnishing, p.possession,
        JSON.stringify(p.amenities || []), p.description, id
      );
      return res.changes ? this.getProperty(id) : null;
    },
    deleteProperty(id) {
      return db.prepare('DELETE FROM properties WHERE id = ?').run(id).changes > 0;
    },

    // Inquiries & Kanban leads
    listInquiries() {
      return db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all().map(mapInquiry);
    },
    createInquiry(entry) {
      db.prepare('INSERT INTO inquiries (id, name, email, message, property_id, stage, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(entry.id, entry.name, entry.email, entry.message, entry.propertyId || null, entry.stage || 'New', entry.createdAt);
      return mapInquiry(db.prepare('SELECT * FROM inquiries WHERE id = ?').get(entry.id));
    },
    updateInquiryStage(id, stage) {
      const res = db.prepare('UPDATE inquiries SET stage = ? WHERE id = ?').run(stage, id);
      return res.changes ? mapInquiry(db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id)) : null;
    },

    // Visits
    listVisits() {
      return db.prepare('SELECT * FROM visits ORDER BY created_at DESC').all().map(mapVisit);
    },
    createVisit(v) {
      db.prepare(`
        INSERT INTO visits (id, property_id, name, email, phone, date, slot, mode, notes, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(v.id, v.propertyId, v.name, v.email, v.phone || '', v.date, v.slot, v.mode, v.notes || '', v.status || 'Confirmed', v.createdAt);
      return mapVisit(db.prepare('SELECT * FROM visits WHERE id = ?').get(v.id));
    },
    updateVisitStatus(id, status) {
      const res = db.prepare('UPDATE visits SET status = ? WHERE id = ?').run(status, id);
      return res.changes ? mapVisit(db.prepare('SELECT * FROM visits WHERE id = ?').get(id)) : null;
    },

    // Interior Projects & Consultations
    listProjects() {
      return db.prepare('SELECT * FROM interior_projects ORDER BY created_at DESC, rowid DESC').all().map(mapProject);
    },
    getProject(id) {
      return mapProject(db.prepare('SELECT * FROM interior_projects WHERE id = ?').get(id));
    },
    createProject(p) {
      db.prepare(`
        INSERT INTO interior_projects
        (id, title, client, city, style_id, tier, area, budget, stage, progress, designer, due_date, rooms, last_client_approval, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        p.id, p.title, p.client, p.city, p.styleId, p.tier, p.area, p.budget,
        p.stage, p.progress, p.designer, p.dueDate, p.rooms, null, new Date().toISOString()
      );
      return this.getProject(p.id);
    },
    updateProject(id, p) {
      const res = db.prepare(`
        UPDATE interior_projects SET title=?, client=?, city=?, style_id=?, tier=?, area=?, budget=?,
        stage=?, progress=?, designer=?, due_date=?, rooms=?, last_client_approval=? WHERE id=?
      `).run(
        p.title, p.client, p.city, p.styleId, p.tier, p.area, p.budget,
        p.stage, p.progress, p.designer, p.dueDate, p.rooms,
        p.lastClientApproval ? JSON.stringify(p.lastClientApproval) : null, id
      );
      return res.changes ? this.getProject(id) : null;
    },
    deleteProject(id) {
      return db.prepare('DELETE FROM interior_projects WHERE id = ?').run(id).changes > 0;
    },
    listConsultations() {
      return db.prepare('SELECT * FROM consultations ORDER BY created_at DESC').all().map(mapConsultation);
    },
    createConsultation(c) {
      db.prepare(`
        INSERT INTO consultations (id, name, email, phone, city, style_id, tier, area, budget, rooms, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        c.id, c.name, c.email, c.phone || '', c.city || '', c.styleId, c.tier,
        c.area || 0, c.budget || 0, JSON.stringify(c.rooms || []), c.notes || '', c.createdAt
      );
      return mapConsultation(db.prepare('SELECT * FROM consultations WHERE id = ?').get(c.id));
    },
  };
}
