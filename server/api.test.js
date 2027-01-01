import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createDatabase } from './db.js';
import { createApp } from './app.js';
import { createMockPgQuery } from './db.test.js';
import healthHandler from '../api/health.js';

function startServer(app) {
  return new Promise(resolve => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('api/health.js returns JSON 503 when DATABASE_URL is missing', async () => {
  const prev = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    let statusCode = null;
    let body = null;
    const headers = {};
    const res = {
      setHeader(k, v) { headers[k.toLowerCase()] = v; },
      status(code) { statusCode = code; return this; },
      json(payload) { body = payload; return this; },
      end(str) { body = JSON.parse(str); },
    };
    await healthHandler({}, res);
    assert.equal(statusCode, 503);
    assert.equal(body.database, 'neon-postgresql');
    assert.equal(body.connected, false);
    assert.equal(body.configured, false);
    assert.ok(body.error);
  } finally {
    if (prev !== undefined) process.env.DATABASE_URL = prev;
  }
});

test('Express app serves JSON for /api/health, CRUD, auth, concierge, interiors, and 404s', async () => {
  const mock = createMockPgQuery();
  const store = createDatabase({ queryFn: mock.query });
  const app = createApp({ store });
  const { server, baseUrl } = await startServer(app);

  try {
    // 1. Health endpoint returns JSON 200
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.match(healthRes.headers.get('content-type') || '', /application\/json/);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.database, 'neon-postgresql');
    assert.equal(health.connected, true);

    // 2. Public properties & single property
    const propsRes = await fetch(`${baseUrl}/api/properties?sort=price-asc`);
    assert.equal(propsRes.status, 200);
    const { properties } = await propsRes.json();
    assert.ok(properties.length >= 8);
    assert.ok(properties[0].price <= properties[properties.length - 1].price);

    const onePropRes = await fetch(`${baseUrl}/api/properties/${properties[0].id}`);
    assert.equal(onePropRes.status, 200);

    // 3. Concierge
    const chatRes = await fetch(`${baseUrl}/api/concierge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'hii' }),
    });
    assert.equal(chatRes.status, 200);
    const chat = await chatRes.json();
    assert.equal(typeof chat.message, 'string');

    // 4. Inquiry & visit booking
    const inqRes = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Priya', email: 'priya@example.com', message: 'Call me back', propertyId: 'mumbai' }),
    });
    assert.equal(inqRes.status, 201);

    const visitRes = await fetch(`${baseUrl}/api/visits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ propertyId: 'mumbai', name: 'Priya', email: 'priya@example.com', date: '2027-02-20', slot: '10:30 AM', mode: 'Video Tour' }),
    });
    assert.equal(visitRes.status, 201);

    // 5. Protected route rejects unauthenticated
    const unauthAdmin = await fetch(`${baseUrl}/api/admin`);
    assert.equal(unauthAdmin.status, 401);

    // 6. Login as admin and access /api/admin
    const loginRes = await fetch(`${baseUrl}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@havenestates.com', password: 'HavenDemo2027' }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie?.startsWith('haven_session='));

    const adminRes = await fetch(`${baseUrl}/api/admin`, {
      headers: { Cookie: cookie },
    });
    assert.equal(adminRes.status, 200);
    const adminData = await adminRes.json();
    assert.equal(adminData.inquiries.length, 2);
    assert.equal(adminData.visits.length, 1);

    // 7. Unknown /api route returns JSON 404 (not HTML)
    const missingRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(missingRes.status, 404);
    assert.match(missingRes.headers.get('content-type') || '', /application\/json/);
    const missingBody = await missingRes.json();
    assert.equal(missingBody.error, 'Endpoint not found');

    // 8. Logout clears session
    const logoutRes = await fetch(`${baseUrl}/api/logout`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    assert.equal(logoutRes.status, 200);
    const afterLogout = await fetch(`${baseUrl}/api/admin`, {
      headers: { Cookie: cookie },
    });
    assert.equal(afterLogout.status, 401);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
