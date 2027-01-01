import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { properties } from './properties.js';

test('seed listings have unique IDs and complete property details', () => {
  assert.ok(properties.length > 0);
  assert.equal(new Set(properties.map(p => p.id)).size, properties.length);
  for (const p of properties) {
    for (const key of ['name', 'location', 'city', 'type', 'description']) assert.ok(p[key]);
    for (const key of ['price', 'beds', 'baths', 'area']) assert.ok(p[key] > 0);
    const image = new URL('../public' + p.image, import.meta.url);
    assert.ok(existsSync(fileURLToPath(image)), p.image);
  }
});
