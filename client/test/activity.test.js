import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityEntries, entryOf, activityTotals, filterActivity, groupByDay } from '../src/lib/activity.js';
import { periodSummary } from '../src/lib/summary.js';
import { TODAY, ledger } from './fixtures.js';

const sale = { id: 's1', eggSize: 'Large', quantity: 305, date: '2026-12-04', pricePerEgg: 7, totalPrice: 2135, status: 'paid', description: 'Aling Nena', createdAt: '2026-12-04T10:00:00.000Z' };
const unpaid = { ...sale, id: 's2', status: 'pending', description: 'Sari-sari store', createdAt: '2026-12-04T07:00:00.000Z' };
const expense = { id: 'e1', item: 'Medicines/Vitamins', quantity: 1, date: '2026-12-04', price: 895, description: null, createdAt: '2026-12-04T09:00:00.000Z' };
const harvest = { id: 'h1', harvested: 1050, rejected: 30, date: '2026-12-04', createdAt: '2026-12-04T08:00:00.000Z' };
const day = { sales: [sale, unpaid], expenses: [expense], harvests: [harvest] };
const row = ({ key, kind, title, subtitle, amount, amountText, tone, pending }) => ({ key, kind, title, subtitle, amount, amountText, tone, pending });

test('each kind of entry becomes one row', () => {
  const [s, e, h, u] = activityEntries(day);
  assert.deepEqual(row(s), { key: 'sale:s1', kind: 'sale', title: 'Sold 10 trays + 5 pcs of Large', subtitle: 'Aling Nena', amount: 2135, amountText: '+₱2,135.00', tone: 'positive', pending: false });
  assert.deepEqual(row(e), { key: 'expense:e1', kind: 'expense', title: 'Bought medicines/vitamins', subtitle: '1 × ₱895.00', amount: 895, amountText: '−₱895.00', tone: 'label', pending: false });
  assert.deepEqual(row(h), { key: 'harvest:h1', kind: 'harvest', title: 'Harvested 1,050 eggs', subtitle: '1,020 good · 30 rejected', amount: 1050, amountText: '1,050 eggs', tone: 'secondary', pending: false });
  assert.deepEqual(row(u), { key: 'sale:s2', kind: 'sale', title: 'Sold 10 trays + 5 pcs of Large', subtitle: 'Sari-sari store', amount: 2135, amountText: '₱2,135.00', tone: 'pending', pending: true });
  assert.equal(s.record, sale);
});

test('titles say what happened, and a sale with no note has no second line', () => {
  const titleOf = (over) => activityEntries({ sales: [], expenses: [{ ...expense, ...over }], harvests: [] })[0].title;
  assert.equal(titleOf({ item: 'Feeds' }), 'Bought feeds');
  assert.equal(titleOf({ item: 'Fly Trap' }), 'Bought fly traps');
  assert.equal(titleOf({ item: 'Others' }), 'Other expense');
  const plain = activityEntries({ sales: [{ ...sale, quantity: 30, description: null }], expenses: [], harvests: [] })[0];
  assert.deepEqual([plain.title, plain.subtitle], ['Sold 1 tray of Large', null]);
});

test('an expense note is appended to its subtitle', () => {
  const [e] = activityEntries({ sales: [], expenses: [{ ...expense, quantity: 3, price: 1450, description: 'note' }], harvests: [] });
  assert.equal(e.subtitle, '3 × ₱1,450.00 · note');
});

test('rows run newest date first, then most recently saved within a day', () => {
  const backdated = { ...sale, id: 's0', date: '2026-12-03', createdAt: '2026-12-04T11:00:00.000Z' };
  assert.deepEqual(activityEntries({ ...day, sales: [backdated, sale, unpaid] }).map((r) => r.key),
    ['sale:s1', 'expense:e1', 'harvest:h1', 'sale:s2', 'sale:s0']);
});

test('filters pick one kind, Sales includes unpaid sales, and search ignores case and outer spaces', () => {
  const all = activityEntries(day);
  const keys = (filter, query = '') => filterActivity(all, { filter, query }).map((r) => r.key);
  assert.deepEqual(keys('sales'), ['sale:s1', 'sale:s2']);
  assert.deepEqual(keys('unpaid'), ['sale:s2']);
  assert.deepEqual(keys('expenses'), ['expense:e1']);
  assert.deepEqual(keys('harvests'), ['harvest:h1']);
  assert.deepEqual(keys('all', '  nena '), ['sale:s1']);
  assert.deepEqual(keys('all', 'MEDICINES'), ['expense:e1']);
  assert.deepEqual(keys('unpaid', 'nena'), []);
});

test('search still finds everything it found before the titles changed', () => {
  const others = { ...expense, id: 'e2', item: 'Others' };
  const trap = { ...expense, id: 'e3', item: 'Fly Trap' };
  const all = activityEntries({ sales: [sale], expenses: [expense, others, trap], harvests: [harvest] });
  const found = (query) => filterActivity(all, { filter: 'all', query }).map((r) => r.key);
  assert.deepEqual(found('large 10 trays'), ['sale:s1']); // across the old title and subtitle
  assert.deepEqual(found('5 pcs · aling'), ['sale:s1']);
  assert.deepEqual(found('Others'), ['expense:e2']);
  assert.deepEqual(found('Fly Trap'), ['expense:e3']);
  assert.deepEqual(found('harvest'), ['harvest:h1']);
  assert.deepEqual(found('sold'), ['sale:s1']); // and the new words work too
});

test('the totals line sums exactly the rows shown', () => {
  const all = activityEntries(day);
  const by = (filter) => filterActivity(all, { filter, query: '' });
  assert.equal(activityTotals(all, 'all', false), null);
  assert.equal(activityTotals(by('sales'), 'sales', false), '2 sales · ₱2,135.00 paid · ₱2,135.00 unpaid');
  assert.equal(activityTotals(by('sales').slice(0, 1), 'sales', false), '1 sale · ₱2,135.00 paid');
  assert.equal(activityTotals(by('sales').slice(1), 'sales', false), '1 sale · ₱2,135.00 unpaid');
  assert.equal(activityTotals(by('unpaid'), 'unpaid', false), '1 unpaid · ₱2,135.00 owed');
  assert.equal(activityTotals(by('expenses'), 'expenses', false), '1 expense · ₱895.00');
  assert.equal(activityTotals(by('harvests'), 'harvests', false), '1 harvest · 1,020 good eggs');
  assert.equal(activityTotals(all, 'all', true), '4 results');
  assert.equal(activityTotals(all.slice(0, 1), 'all', true), '1 result');
  assert.equal(activityTotals([], 'sales', false), null);
  assert.equal(activityTotals([], 'all', true), null);
});

test("day groups carry the whole day's net and leave utang out", () => {
  const yesterday = { ...expense, id: 'e2', date: '2026-12-03', quantity: 2, price: 150, createdAt: '2026-12-03T08:00:00.000Z' };
  const onlyUtang = { ...unpaid, id: 's3', date: '2026-12-02', createdAt: '2026-12-02T08:00:00.000Z' };
  const entries = activityEntries({ sales: [sale, unpaid, onlyUtang], expenses: [expense, yesterday], harvests: [harvest] });
  const page = groupByDay(entries, { today: TODAY, limit: 30 });
  assert.deepEqual(page.groups.map((g) => [g.date, g.label, g.net, g.entries.length]), [
    ['2026-12-04', 'Today', 1240, 4],
    ['2026-12-03', 'Yesterday', -300, 1],
    ['2026-12-02', 'Wednesday, December 2', null, 1],
  ]);
  assert.equal(page.hasMore, false);
  const first = groupByDay(entries, { today: TODAY, limit: 1 });
  assert.deepEqual(first.groups.map((g) => [g.date, g.net, g.entries.length]), [['2026-12-04', 1240, 1]]); // hidden rows still count
  assert.equal(first.hasMore, true);
});

test('day nets add up to the net Overview shows for the period', () => {
  const { groups } = groupByDay(activityEntries(ledger), { today: TODAY, limit: Infinity });
  const november = groups.filter((g) => g.date.startsWith('2026-11')).reduce((sum, g) => sum + (g.net ?? 0), 0);
  assert.equal(november, periodSummary(ledger, 'monthly', '2026-11').net);
});

test('one record can be read as the same row it has in the list', () => {
  const sale = { id: 7, eggSize: 'Large', quantity: 60, date: '2026-12-02', pricePerEgg: 8, totalPrice: 480, status: 'pending', description: null, createdAt: '2026-12-02T01:00:00.000Z' };
  assert.deepEqual(entryOf('sale', sale), activityEntries({ sales: [sale], expenses: [], harvests: [] })[0]);
  const harvest = { id: 3, harvested: 912, rejected: 9, date: '2026-12-02', createdAt: '2026-12-02T01:00:00.000Z' };
  assert.deepEqual(entryOf('harvest', harvest), activityEntries({ sales: [], expenses: [], harvests: [harvest] })[0]);
});
