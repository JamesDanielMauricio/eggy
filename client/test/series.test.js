import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WINDOW_SIZE, chartScale, firstPeriodValue, nextWindowEnd, periodSeries, windowCount } from '../src/lib/series.js';
import { expenses, ledger, sales } from './fixtures.js';

test('periodSeries fills empty periods with zeros and leaves pending sales out', () => {
  const series = periodSeries(sales, expenses, 'monthly', '2026-12', 4);
  assert.deepEqual(series.map(({ value, revenue, costs, net }) => [value, revenue, costs, net]), [
    ['2026-09', 0, 300, -300],
    ['2026-10', 0, 0, 0],
    ['2026-11', 2100, 2900, -800],
    ['2026-12', 1050, 0, 1050],
  ]);
  assert.equal(series[3].label, 'Dec 2026');
});

test('periodSeries counts days and steps ISO weeks across the year end', () => {
  const days = periodSeries(sales, expenses, 'daily', '2026-12-04', 7);
  assert.equal(days[0].value, '2026-11-28');
  assert.deepEqual(days.find((p) => p.value === '2026-12-02'), { value: '2026-12-02', label: 'Wed, Dec 2', revenue: 1050, costs: 0, net: 1050 });
  assert.deepEqual(periodSeries([], [], 'weekly', '2027-W01', 3).map((p) => p.value), ['2026-W52', '2026-W53', '2027-W01']);
});

test('the window holds at most WINDOW_SIZE periods and never starts before the first entry', () => {
  assert.deepEqual(WINDOW_SIZE, { daily: 7, weekly: 12, monthly: 12, yearly: 6 });
  assert.equal(windowCount('monthly', '2026-12', '2026-10'), 3);
  assert.equal(windowCount('monthly', '2026-12', '2025-01'), 12);
  assert.equal(windowCount('weekly', '2027-W01', '2026-W52'), 3);
  assert.equal(windowCount('yearly', '2026', '2019'), 6);
  assert.equal(windowCount('monthly', '2026-12', null), 1); // no entries: just the current period
});

test('nextWindowEnd slides the window just far enough to include the selection', () => {
  assert.equal(nextWindowEnd('monthly', '2026-12', '2026-05', '2024-01', '2026-12'), '2026-12'); // inside: unchanged
  assert.equal(nextWindowEnd('monthly', '2026-12', '2025-12', '2024-01', '2026-12'), '2026-11'); // just before: window starts there
  assert.equal(nextWindowEnd('monthly', '2026-06', '2026-07', '2024-01', '2026-12'), '2026-07'); // just after: window ends there
  assert.equal(nextWindowEnd('weekly', '2027-W12', '2026-W53', '2026-W01', '2027-W12'), '2027-W11');
});

test('firstPeriodValue is the earliest entry of any kind, never later than now', () => {
  assert.equal(firstPeriodValue(ledger, 'monthly', '2026-12'), '2026-09');
  assert.equal(firstPeriodValue({ sales: [], expenses: [], harvests: [] }, 'monthly', '2026-12'), null);
  const onlyFuture = { sales: [{ ...sales[0], date: '2027-02-01' }], expenses: [], harvests: [] };
  assert.equal(firstPeriodValue(onlyFuture, 'monthly', '2026-12'), '2026-12');
});

test('chartScale picks at most three round intervals and always includes zero', () => {
  assert.deepEqual(chartScale([-800, 1050, 0]), { ticks: [-1000, 0, 1000, 2000], min: -1000, max: 2000 });
  assert.deepEqual(chartScale([500, 1200, 2600]), { ticks: [0, 1000, 2000, 3000], min: 0, max: 3000 });
  assert.deepEqual(chartScale([-300, -2600]), { ticks: [-3000, -2000, -1000, 0], min: -3000, max: 0 });
  assert.deepEqual(chartScale([-260, 260]), { ticks: [-500, 0, 500], min: -500, max: 500 });
  assert.deepEqual(chartScale([0, 0]), { ticks: [0], min: 0, max: 1 });
});
