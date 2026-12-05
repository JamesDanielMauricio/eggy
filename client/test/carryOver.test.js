import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastExpenseDefaults, lastSaleDefaults } from '../src/lib/carryOver.js';
import { expenses, sales } from './fixtures.js';

test('a new sale starts on the size of the most recently saved sale', () => {
  assert.deepEqual(lastSaleDefaults([]), { eggSize: 'Medium' });
  assert.deepEqual(lastSaleDefaults([sales[0]]), { eggSize: 'Large' });
  const backdated = { ...sales[0], id: 's4', eggSize: 'Jumbo', date: '2026-10-01', createdAt: '2026-12-04T09:00:00.000Z' };
  assert.deepEqual(lastSaleDefaults([...sales, backdated]), { eggSize: 'Jumbo' });
});

test('a new expense starts on the most recent item', () => {
  assert.deepEqual(lastExpenseDefaults(expenses), { item: 'Feeds' });
  assert.deepEqual(lastExpenseDefaults([expenses[1]]), { item: 'Others' });
  assert.deepEqual(lastExpenseDefaults([]), { item: 'Feeds' });
});
