import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatAmountInput, formatCount, formatCurrency, formatEggs, formatShare, formatShortDate, formatSigned, formatTick,
  formatTrays, splitCurrency,
} from '../src/lib/format.js';

test('currency has the peso sign, thousands separators and two decimals', () => {
  assert.equal(formatCurrency(1234.5), '₱1,234.50');
  assert.equal(formatCurrency(0), '₱0.00');
});

test('negative amounts put the minus before the peso sign', () => {
  assert.equal(formatCurrency(-76720), '−₱76,720.00');
});

test('missing amounts render as zero', () => {
  assert.equal(formatCurrency(undefined), '₱0.00');
  assert.equal(formatCurrency(null), '₱0.00');
});

test('amounts that round to zero never show a minus sign', () => {
  // An animated counter passes through values like -0.004 on its way up.
  assert.equal(formatCurrency(-0.004), '₱0.00');
});

test('counts are rounded whole numbers with separators', () => {
  assert.equal(formatCount(28700.6), '28,701');
});

test('egg counts read as trays plus loose pieces', () => {
  assert.equal(formatTrays(300), '10 trays');
  assert.equal(formatTrays(30), '1 tray');
  assert.equal(formatTrays(331), '11 trays + 1 pc');
  assert.equal(formatTrays(45), '1 tray + 15 pcs');
  assert.equal(formatTrays(12), '12 pcs');
});

test('short dates drop the year only within the current year', () => {
  assert.equal(formatShortDate('2026-11-19', 2026), 'Nov 19');
  assert.equal(formatShortDate('2025-12-31', 2026), 'Dec 31, 2025');
});

test('shares are whole percentages, and a real but tiny share is never shown as 0%', () => {
  assert.equal(formatShare(0.257), '26%');
  assert.equal(formatShare(0.003), '<1%');
  assert.equal(formatShare(0), '0%');
});

test('splitCurrency separates sign, pesos and cents for the hero figure', () => {
  assert.deepEqual(splitCurrency(48230.5), { sign: '', pesos: '₱48,230', cents: '.50' });
  assert.deepEqual(splitCurrency(-1230.5), { sign: '−', pesos: '₱1,230', cents: '.50' });
  assert.deepEqual(splitCurrency(-0.004), { sign: '', pesos: '₱0', cents: '.00' });
});

test('formatSigned marks income with + and costs with −', () => {
  assert.equal(formatSigned(1240), '+₱1,240.00');
  assert.equal(formatSigned(-895), '−₱895.00');
  assert.equal(formatSigned(0.004), '₱0.00');
});

test('formatEggs counts eggs', () => {
  assert.equal(formatEggs(1230), '1,230 eggs');
  assert.equal(formatEggs(1), '1 egg');
  assert.equal(formatEggs(0), '0 eggs');
});

test('chart ticks are short pesos', () => {
  assert.equal(formatTick(20000), '₱20k');
  assert.equal(formatTick(-5000), '−₱5k');
  assert.equal(formatTick(2500), '₱2.5k');
  assert.equal(formatTick(500), '₱500');
  assert.equal(formatTick(0), '₱0');
  assert.equal(formatTick(1500000), '₱1.5M');
});

test('a money field at rest reads like formatCurrency, without the peso sign', () => {
  assert.equal(formatAmountInput('1580.00'), '1,580.00');
  assert.equal(formatAmountInput('1580'), '1,580.00');
  assert.equal(formatAmountInput('1580.5'), '1,580.50');
  assert.equal(formatAmountInput('1234567.89'), '1,234,567.89');
  assert.equal(formatAmountInput('.5'), '0.50');
  assert.equal(formatAmountInput('5.'), '5.00');
  assert.equal(formatAmountInput('0'), '0.00');
  assert.equal(formatAmountInput('007'), '7.00');
  // Grouped from the digits, so a long amount keeps every one of them.
  assert.equal(formatAmountInput('12345678901234567890.12'), '12,345,678,901,234,567,890.12');
});

test('a money field at rest leaves anything but a plain amount as typed', () => {
  assert.equal(formatAmountInput(''), '');
  assert.equal(formatAmountInput('.'), '.');
  assert.equal(formatAmountInput('12.345'), '12.345');
  assert.equal(formatAmountInput('12a'), '12a');
  assert.equal(formatAmountInput('-5'), '-5');
  assert.equal(formatAmountInput('1.2.3'), '1.2.3');
});
