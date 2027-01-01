import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateVastu, getSunState, getZoneQuadrant } from '../src/utils/sunVastu.js';
import { generateInteriorPlan } from './interiorAi.js';
import { properties } from './properties.js';
import { interiorStyles } from './interiors.js';

test('getSunState computes realistic morning, noon, golden hour, and evening phases', () => {
  const dawn = getSunState(6.5);
  assert.equal(dawn.isEvening, false);
  assert.equal(dawn.mood, 'golden');

  const noon = getSunState(12);
  assert.equal(noon.mood, 'day');
  assert.ok(noon.elevation > 0.9);

  const evening = getSunState(19);
  assert.equal(evening.isEvening, true);
  assert.equal(evening.mood, 'evening');
  assert.equal(evening.elevation, 0);
});

test('evaluateVastu scores rooms and updates dynamically when rotating orientation', () => {
  const plan = generateInteriorPlan({ bhk: 3, prompt: 'Warm minimalist' }, properties, interiorStyles);
  const north = evaluateVastu(plan.floorplan, 0);
  const south = evaluateVastu(plan.floorplan, 180);

  assert.ok(north.overallScore >= 50 && north.overallScore <= 100);
  assert.equal(north.rooms.length, plan.floorplan.length);
  assert.notEqual(north.facing, south.facing);

  const q0 = getZoneQuadrant({ x: 76, y: 5, w: 20, h: 20 }, 0);
  assert.equal(q0, 'NE');
  const q180 = getZoneQuadrant({ x: 76, y: 5, w: 20, h: 20 }, 180);
  assert.equal(q180, 'SW');
});
