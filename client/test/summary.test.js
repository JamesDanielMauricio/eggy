import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allTimeProfit, changeFor, changeText, comparisonRange, netForRange, periodEntries, periodSummary, resultSentence, unpaidSummary } from '../src/lib/summary.js';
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

test('the result reads as a sentence, judged in centavos', () => {
  assert.deepEqual(resultSentence(53344.67, 'this month'), { made: true, value: 53344.67, before: 'You made', after: 'profit this month.' });
  assert.deepEqual(resultSentence(-7080, 'in November 2026'), { made: false, value: 7080, before: 'You lost', after: 'in November 2026.' });
  assert.deepEqual(resultSentence(0, 'today'), { made: true, value: 0, before: 'You made', after: 'profit today.' });
  assert.deepEqual(resultSentence(-0.001, 'today'), { made: true, value: 0, before: 'You made', after: 'profit today.' });
});

test('each period is compared with the same stretch as before, in plain words', () => {
  const cases = [
    ['daily', '2026-12-04', '2026-12-04', '2026-12-03', '2026-12-03', 'yesterday'],
    ['daily', '2026-12-02', '2026-12-04', '2026-12-01', '2026-12-01', 'the day before'],
    ['weekly', '2026-W49', '2026-12-04', '2026-11-23', '2026-11-27', 'at this point last week'],
    ['weekly', '2026-W49', '2026-12-06', '2026-11-23', '2026-11-29', 'last week'],
    ['weekly', '2026-W48', '2026-12-04', '2026-11-16', '2026-11-22', 'the week before'],
    ['monthly', '2026-12', '2026-12-04', '2026-11-01', '2026-11-04', 'at this point last month'],
    ['monthly', '2026-12', '2026-12-30', '2026-11-01', '2026-11-30', 'last month'],
    ['monthly', '2026-03', '2026-03-30', '2026-02-01', '2026-02-28', 'last month'],
    ['monthly', '2028-03', '2028-03-31', '2028-02-01', '2028-02-29', 'last month'],
    ['monthly', '2026-11', '2026-12-04', '2026-10-01', '2026-10-31', 'in October'],
    ['monthly', '2026-01', '2026-12-04', '2025-12-01', '2025-12-31', 'in December 2025'],
    ['yearly', '2026', '2026-12-04', '2025-01-01', '2025-12-04', 'at this point last year'],
    ['yearly', '2028', '2028-02-29', '2027-01-01', '2027-02-28', 'at this point last year'],
    ['yearly', '2026', '2026-12-31', '2025-01-01', '2025-12-31', 'last year'],
    ['yearly', '2025', '2026-12-04', '2024-01-01', '2024-12-31', 'in 2024'],
  ];
  for (const [g, value, today, from, to, phrase] of cases) {
    assert.deepEqual(comparisonRange(g, value, today), { from, to, phrase }, `${g} ${value} on ${today}`);
  }
});

test('changeFor measures the period so far against that stretch', () => {
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-12', '2026-12-04'), { delta: -1050, phrase: 'at this point last month', hasEntries: true });
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-11', '2026-12-04'), { delta: -800, phrase: 'in October', hasEntries: false });
});

test('the change line says more or less beside a profit, better or worse beside a loss', () => {
  const change = (delta, phrase = 'at this point last month', hasEntries = true) => ({ delta, phrase, hasEntries });
  assert.deepEqual(changeText(change(4611.85), true), { text: '₱4,611.85 more than at this point last month', direction: 'up' });
  assert.deepEqual(changeText(change(-4611.85), true), { text: '₱4,611.85 less than at this point last month', direction: 'down' });
  assert.deepEqual(changeText(change(2000), false), { text: '₱2,000.00 better than at this point last month', direction: 'up' });
  assert.deepEqual(changeText(change(-11712.18), false), { text: '₱11,712.18 worse than at this point last month', direction: 'down' });
  assert.deepEqual(changeText(change(0.001, 'yesterday'), true), { text: 'Same as yesterday', direction: null });
  assert.deepEqual(changeText(change(300, 'in October', false), true), { text: 'No sales or expenses in October', direction: null });
  assert.deepEqual(changeText(change(300, 'at this point last month', false), true), { text: 'No sales or expenses by this point last month', direction: null });
});

test('the change line follows the sentence, even with an entry dated ahead', () => {
  // ₱1,050 dated 20 December counts in December's sentence, but the
  // comparison stops at today, when the month still stood at a loss.
  const ahead = {
    sales: [{ ...sales[2], date: '2026-12-20' }],
    expenses: [{ ...expenses[1], date: '2026-12-02' }, { ...expenses[1], id: 'e3', date: '2026-11-02', price: 500 }],
    harvests: [],
  };
  const { made } = resultSentence(periodSummary(ahead, 'monthly', '2026-12').net, 'this month');
  assert.equal(made, true);
  assert.equal(changeText(changeFor(ahead, 'monthly', '2026-12', '2026-12-04'), made).text, '₱200.00 more than at this point last month');
});

test('unpaid is all-time; all-time profit leaves utang out', () => {
  assert.deepEqual(unpaidSummary(sales), { total: 450, count: 1 });
  assert.equal(allTimeProfit(sales, expenses), -50);
});
