import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastExpenseDefaults, lastPerItem, lastPerTray, lastSaleDefaults } from '../src/lib/carryOver.js';
import { expenses, sales } from './fixtures.js';

test('a new sale starts on the size of the most recently saved sale', () => {
  assert.deepEqual(lastSaleDefaults([]), { eggSize: 'Medium' });
  assert.deepEqual(lastSaleDefaults([sales[0]]), { eggSize: 'Large' });
  const backdated = { ...sales[0], id: 's4', eggSize: 'Jumbo', date: '2026-10-01', createdAt: '2026-12-04T09:00:00.000Z' };
  assert.deepEqual(lastSaleDefaults([...sales, backdated]), { eggSize: 'Jumbo' });
});

test('per tray carries over from the most recent sale of that size', () => {
  const sale = (id, quantity, pricePerEgg, totalPrice, createdAt) => ({ id, eggSize: 'Large', quantity, pricePerEgg, totalPrice, status: 'paid', date: '2026-12-01', createdAt });
  const older = sale('a', 300, 7.5, null, '2026-12-01T08:00:00.000Z');
  const newer = sale('b', 305, 7, 2135, '2026-12-02T08:00:00.000Z');
  assert.equal(lastPerTray([older, newer], 'Large'), '210.00');
  assert.equal(lastPerTray([older], 'Large'), '225.00');
  assert.equal(lastPerTray([older, newer], 'Jumbo'), '');
});

test('a new expense starts on the most recent item and its per-item price', () => {
  assert.deepEqual(lastExpenseDefaults(expenses), { item: 'Feeds' });
  assert.deepEqual(lastExpenseDefaults([expenses[1]]), { item: 'Others' });
  assert.deepEqual(lastExpenseDefaults([]), { item: 'Feeds' });
  assert.equal(lastPerItem(expenses, 'Feeds'), '1450.00');
  assert.equal(lastPerItem(expenses, 'Fly Trap'), '');
});
