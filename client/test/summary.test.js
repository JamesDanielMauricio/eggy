import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allTimeProfit, changeFor, changeText, comparisonRange, netForRange, periodEntries, periodSummary, unpaidSummary } from '../src/lib/summary.js';
import { expenses, ledger, sales } from './fixtures.js';

test('netForRange sums paid sales minus costs between two dates, inclusive', () => {
  assert.deepEqual(netForRange(sales, expenses, '2026-11-01', '2026-11-30'), { revenue: 2100, costs: 2900, net: -800, hasEntries: true });
  assert.deepEqual(netForRange(sales, expenses, '2026-10-01', '2026-10-31'), { revenue: 0, costs: 0, net: 0, hasEntries: false });
  // an unpaid sale is an entry, but never revenue
  assert.deepEqual(netForRange(sales, expenses, '2026-11-15', '2026-11-25'), { revenue: 0, costs: 0, net: 0, hasEntries: true });
});

test('periodEntries and periodSummary cover one period', () => {
  const nov = periodEntries(ledger, 'monthly', '2026-11');
  assert.deepEqual([nov.sales.map((s) => s.id), nov.expenses.map((e) => e.id), nov.harvests.length], [['s1', 's2'], ['e1'], 0]);
  assert.deepEqual(periodSummary(ledger, 'monthly', '2026-12'), {
    revenue: 1050, costs: 0, net: 1050, eggsSold: 150, avgPricePerEgg: 7,
    avgHarvest: 1013, avgRejected: 31, harvestCount: 2, hasEntries: true,
  });
  const s = periodSummary(ledger, 'monthly', '2026-11');
  assert.deepEqual([s.revenue, s.eggsSold, s.net], [2100, 300, -800]); // the pending sale is left out
  assert.deepEqual(periodSummary(ledger, 'monthly', '2026-10'), {
    revenue: 0, costs: 0, net: 0, eggsSold: 0, avgPricePerEgg: null,
    avgHarvest: null, avgRejected: null, harvestCount: 0, hasEntries: false,
  });
});

test('the current month compares with the same days of last month', () => {
  assert.deepEqual(comparisonRange('monthly', '2026-12', '2026-12-04'),
    { from: '2026-11-01', to: '2026-11-04', label: 'Nov 1–4', phrase: 'in Nov 1–4', spoken: 'November 1 to 4' });
  const first = comparisonRange('monthly', '2026-12', '2026-12-01');
  assert.deepEqual([first.from, first.to, first.label, first.phrase, first.spoken], ['2026-11-01', '2026-11-01', 'Nov 1', 'on Nov 1', 'November 1']);
  const capped = comparisonRange('monthly', '2026-03', '2026-03-30');
  assert.deepEqual([capped.from, capped.to, capped.label], ['2026-02-01', '2026-02-28', 'Feb 1–28']);
  assert.equal(comparisonRange('monthly', '2028-03', '2028-03-31').to, '2028-02-29');
});

test('a finished month compares with the whole month before', () => {
  assert.deepEqual(comparisonRange('monthly', '2026-11', '2026-12-04'),
    { from: '2026-10-01', to: '2026-10-31', label: 'Oct', phrase: 'in Oct', spoken: 'October 2026' });
  assert.equal(comparisonRange('monthly', '2026-01', '2026-12-04').label, 'Dec 2025');
});

test('weeks compare the same weekdays, or the whole week once it is over', () => {
  assert.deepEqual(comparisonRange('weekly', '2026-W49', '2026-12-04'),
    { from: '2026-11-23', to: '2026-11-27', label: 'Mon–Fri last week', phrase: 'Mon–Fri last week', spoken: 'Monday to Friday last week' });
  const monday = comparisonRange('weekly', '2026-W49', '2026-11-30');
  assert.deepEqual([monday.from, monday.to, monday.label], ['2026-11-23', '2026-11-23', 'Mon last week']);
  const sunday = comparisonRange('weekly', '2026-W49', '2026-12-06');
  assert.deepEqual([sunday.from, sunday.to, sunday.label], ['2026-11-23', '2026-11-29', 'last week']);
  assert.deepEqual(comparisonRange('weekly', '2026-W48', '2026-12-04'),
    { from: '2026-11-16', to: '2026-11-22', label: 'week of Nov 16', phrase: 'in the week of Nov 16', spoken: 'the week of November 16' });
});

test('a day compares with the whole day before', () => {
  assert.deepEqual(comparisonRange('daily', '2026-12-04', '2026-12-04'),
    { from: '2026-12-03', to: '2026-12-03', label: 'yesterday', phrase: 'yesterday', spoken: 'yesterday' });
  assert.deepEqual(comparisonRange('daily', '2026-12-02', '2026-12-04'),
    { from: '2026-12-01', to: '2026-12-01', label: 'Tue, Dec 1', phrase: 'on Tue, Dec 1', spoken: 'Tuesday, December 1' });
});

test('years compare the same dates last year, capping 29 February', () => {
  assert.deepEqual(comparisonRange('yearly', '2026', '2026-12-04'),
    { from: '2025-01-01', to: '2025-12-04', label: 'Jan 1–Dec 4, 2025', phrase: 'in Jan 1–Dec 4, 2025', spoken: 'January 1 to December 4, 2025' });
  const leap = comparisonRange('yearly', '2028', '2028-02-29');
  assert.deepEqual([leap.from, leap.to, leap.label], ['2027-01-01', '2027-02-28', 'Jan 1–Feb 28, 2027']);
  const newYear = comparisonRange('yearly', '2026', '2026-01-01');
  assert.deepEqual([newYear.from, newYear.to, newYear.label], ['2025-01-01', '2025-01-01', 'Jan 1, 2025']);
  assert.deepEqual(comparisonRange('yearly', '2025', '2026-12-04'),
    { from: '2024-01-01', to: '2024-12-31', label: '2024', phrase: 'in 2024', spoken: '2024' });
});

test('changeFor measures the current period so far against its comparison', () => {
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-12', '2026-12-04'),
    { delta: -1050, label: 'Nov 1–4', phrase: 'in Nov 1–4', spoken: 'November 1 to 4', hasEntries: true });
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-11', '2026-12-04'),
    { delta: -800, label: 'Oct', phrase: 'in Oct', spoken: 'October 2026', hasEntries: false });
});

test('changeText words the pill; the arrow icon and the spoken words carry the direction', () => {
  assert.deepEqual(changeText({ delta: 5120, label: 'Nov', phrase: 'in Nov', spoken: 'November 2026', hasEntries: true }),
    { text: '₱5,120.00 vs Nov', spoken: 'Up ₱5,120.00 compared with November 2026', direction: 'up' });
  assert.deepEqual(changeText({ delta: -1050, label: 'Nov 1–4', phrase: 'in Nov 1–4', spoken: 'November 1 to 4', hasEntries: true }),
    { text: '₱1,050.00 vs Nov 1–4', spoken: 'Down ₱1,050.00 compared with November 1 to 4', direction: 'down' });
  assert.deepEqual(changeText({ delta: 0.001, label: 'Nov', phrase: 'in Nov', spoken: 'November 2026', hasEntries: true }),
    { text: 'Same as Nov', spoken: 'Same as November 2026', direction: null });
  assert.deepEqual(changeText({ delta: 300, label: 'yesterday', phrase: 'yesterday', spoken: 'yesterday', hasEntries: false }),
    { text: 'No entries yesterday', spoken: 'No entries yesterday', direction: null });
});

test('unpaid is all-time; all-time profit leaves utang out', () => {
  assert.deepEqual(unpaidSummary(sales), { total: 450, count: 1 });
  assert.equal(allTimeProfit(sales, expenses), -50);
});

// Ruling: the year is added only when the compared stretch starts in a
// different calendar year from the selected period's start.
test('comparison labels add the year only across a year boundary', () => {
  const w = comparisonRange('weekly', '2027-W01', '2027-01-20');
  assert.deepEqual([w.from, w.label, w.phrase, w.spoken], ['2026-12-28', 'week of Dec 28, 2026', 'in the week of Dec 28, 2026', 'the week of December 28, 2026']);
  assert.equal(comparisonRange('weekly', '2026-W02', '2026-12-04').label, 'week of Dec 29, 2025');
  assert.equal(comparisonRange('weekly', '2026-W01', '2026-12-04').label, 'week of Dec 22');
  assert.equal(comparisonRange('daily', '2027-01-01', '2027-01-20').label, 'Thu, Dec 31, 2026');
  assert.equal(comparisonRange('monthly', '2026-01', '2026-01-10').label, 'Dec 1–10, 2025');
});

test('changeText reads a same-as and a no-entries stretch with the right preposition', () => {
  assert.deepEqual(changeText({ delta: 0, label: 'last week', phrase: 'last week', spoken: 'last week', hasEntries: true }),
    { text: 'Same as last week', spoken: 'Same as last week', direction: null });
  assert.deepEqual(changeText({ delta: 1, label: 'Oct', phrase: 'in Oct', spoken: 'October 2026', hasEntries: false }),
    { text: 'No entries in Oct', spoken: 'No entries in October 2026', direction: null });
});
