import test from 'node:test';
import assert from 'node:assert/strict';
import { generateInteriorPlan } from './interiorAi.js';
import { properties } from './properties.js';
import { interiorStyles } from './interiors.js';

test('generates a complete AI interior blueprint from a natural prompt', () => {
  const plan = generateInteriorPlan(
    { prompt: 'Warm minimalist 3 BHK flat with wooden ceiling, pooja niche and indoor plants' },
    properties,
    interiorStyles
  );
  assert.equal(plan.bhk, 3);
  assert.equal(plan.styleId, 'warm-minimal');
  assert.ok(plan.floorplan.length >= 6);
  assert.ok(plan.rooms.length === plan.floorplan.length);
  assert.ok(plan.requestedFeatures.includes('Pooja Niche'));
  assert.ok(plan.requestedFeatures.includes('Biophilic Corners'));
  assert.ok(plan.requestedFeatures.includes('Architectural Ceiling'));
  assert.ok(plan.totalBudget > 1000000);
});

test('adapts floorplan and metadata to a linked Haven flat', () => {
  const plan = generateInteriorPlan(
    { flatId: 'mumbai', prompt: 'Make it airy coastal luxury with study nook', budgetCap: 7000000 },
    properties,
    interiorStyles
  );
  assert.equal(plan.bhk, 4);
  assert.equal(plan.city, 'Mumbai');
  assert.equal(plan.area, 2450);
  assert.equal(plan.styleId, 'coastal-airy');
  assert.ok(plan.budgetFit);
  assert.ok(plan.phasePlan.length === 5);
});
