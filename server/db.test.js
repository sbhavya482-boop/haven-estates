import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase, hashPassword, verifyPassword } from './db.js';

test('scrypt password hashing verifies correct passwords and rejects wrong ones', () => {
  const hashed = hashPassword('SecretPass123!');
  assert.ok(hashed.includes(':'));
  assert.equal(verifyPassword('SecretPass123!', hashed), true);
  assert.equal(verifyPassword('WrongPass', hashed), false);
});

test('SQLite database seeds roles, properties, projects and persists CRUD', () => {
  const store = createDatabase(':memory:');
  const admin = store.authenticateUser('admin@havenestates.com', 'HavenDemo2027');
  const designer = store.authenticateUser('designer@havenestates.com', 'DesignDemo2027');
  assert.equal(admin?.role, 'admin');
  assert.equal(designer?.role, 'designer');
  assert.equal(store.authenticateUser('admin@havenestates.com', 'wrong'), null);

  const session = store.createSession(designer);
  assert.equal(store.getSession(session.token)?.role, 'designer');
  store.deleteSession(session.token);
  assert.equal(store.getSession(session.token), null);

  const props = store.listProperties();
  assert.ok(props.length >= 8);
  const created = store.createInquiry({
    id: 'inq-test-1',
    name: 'Test Buyer',
    email: 'buyer@example.com',
    message: 'Interested in Worli flat',
    propertyId: 'mumbai',
    stage: 'New',
    createdAt: new Date().toISOString(),
  });
  assert.equal(created.stage, 'New');
  const updated = store.updateInquiryStage('inq-test-1', 'Negotiation');
  assert.equal(updated.stage, 'Negotiation');
});
