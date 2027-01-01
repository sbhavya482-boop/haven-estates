import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateWealth, calculateEMI } from '../src/utils/wealthCalc.js';

test('calculateEMI produces realistic Indian home loan EMI', () => {
  const emi = calculateEMI(10000000, 8.6, 20);
  assert.ok(emi > 85000 && emi < 90000, `Unexpected EMI: ${emi}`);
});

test('simulateWealth models 15-year projection and AI interior ROI uplift', () => {
  const bare = simulateWealth({ price: 28500000, area: 3600, city: 'Bengaluru', horizonYears: 10, includeInterior: false });
  const upgraded = simulateWealth({ price: 28500000, area: 3600, city: 'Bengaluru', horizonYears: 10, includeInterior: true, interiorTier: 'signature' });

  assert.equal(bare.timeline.length, 16);
  assert.ok(upgraded.active.projectedValue > bare.active.projectedValue);
  assert.ok(upgraded.startingMonthlyRent > bare.startingMonthlyRent);
  assert.ok(upgraded.interiorCost > 0);
  assert.ok(upgraded.active.loanRemaining < upgraded.loanPrincipal);
});
