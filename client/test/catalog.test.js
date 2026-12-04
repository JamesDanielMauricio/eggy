import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EGG_SIZES, EXPENSE_ITEMS, ITEM_SHORT, SIZE_SHORT, expenseTotal, isPaid, trayPcsToTotal } from '../src/lib/catalog.js';

test('sizes run small to large and each has a short label', () => {
  assert.deepEqual(EGG_SIZES, ['Extra Small', 'Small', 'Medium', 'Large', 'Extra Large', 'Jumbo', 'Reject']);
  assert.deepEqual(EGG_SIZES.map((s) => SIZE_SHORT[s]), ['XS', 'S', 'M', 'L', 'XL', 'Jumbo', 'Reject']);
});

test('expense items keep their stored names and get short labels', () => {
  assert.deepEqual(EXPENSE_ITEMS, ['Feeds', 'Fly Trap', 'Medicines/Vitamins', 'Others']);
  assert.deepEqual(EXPENSE_ITEMS.map((i) => ITEM_SHORT[i]), ['Feeds', 'Fly trap', 'Meds', 'Others']);
});

test('trays and loose pcs add up to eggs; blanks count as zero', () => {
  assert.equal(trayPcsToTotal('10', '5'), 305);
  assert.equal(trayPcsToTotal('', '12'), 12);
  assert.equal(trayPcsToTotal('', ''), 0);
  assert.equal(trayPcsToTotal('1.5', ''), null);
  assert.equal(trayPcsToTotal('-1', ''), null);
  assert.equal(trayPcsToTotal('abc', ''), null);
});

test('an expense costs quantity × price; only pending sales are unpaid', () => {
  assert.equal(expenseTotal({ quantity: 3, price: 1450 }), 4350);
  assert.equal(isPaid({ status: 'paid' }), true);
  assert.equal(isPaid({ status: 'pending' }), false);
});
