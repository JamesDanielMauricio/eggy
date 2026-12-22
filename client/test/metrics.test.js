import assert from 'node:assert/strict';
import { test } from 'node:test';
import { harvestTotals } from '../src/lib/metrics.js';

test('harvestTotals adds up a period of harvests', () => {
  assert.deepEqual(harvestTotals([]), { harvested: 0, rejected: 0, count: 0, average: null });
  assert.deepEqual(
    harvestTotals([{ harvested: 1000, rejected: 20 }, { harvested: 900, rejected: 10 }]),
    { harvested: 1900, rejected: 30, count: 2, average: 950 },
  );
});
