import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityEntries, entryOf } from '../src/lib/activity.js';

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

test('one record can be read as the same row it has in the list', () => {
  const sale = { id: 7, eggSize: 'Large', quantity: 60, date: '2026-12-02', pricePerEgg: 8, totalPrice: 480, status: 'pending', description: null, createdAt: '2026-12-02T01:00:00.000Z' };
  assert.deepEqual(entryOf('sale', sale), activityEntries({ sales: [sale], expenses: [], harvests: [] })[0]);
  const harvest = { id: 3, harvested: 912, rejected: 9, date: '2026-12-02', createdAt: '2026-12-02T01:00:00.000Z' };
  assert.deepEqual(entryOf('harvest', harvest), activityEntries({ sales: [], expenses: [], harvests: [harvest] })[0]);
});
