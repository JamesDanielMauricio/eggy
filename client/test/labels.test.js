import assert from 'node:assert/strict';
import { test } from 'node:test';
import { entryDate, formatDateTime, periodLongName, periodName, periodPhrase } from '../src/lib/labels.js';

const TODAY = '2026-12-04'; // a Friday

test('periodName names a board', () => {
  assert.equal(periodName('daily', '2026-12-04', TODAY), 'Today');
  assert.equal(periodName('daily', '2026-12-03', TODAY), 'Yesterday');
  assert.equal(periodName('daily', '2026-12-02', TODAY), 'Wed, Dec 2');
  assert.equal(periodName('daily', '2025-12-02', TODAY), 'Tue, Dec 2, 2025');
  assert.equal(periodName('weekly', '2026-W49', TODAY), 'This week');
  assert.equal(periodName('weekly', '2026-W48', TODAY), 'Nov 23–29');
  assert.equal(periodName('weekly', '2026-W44', TODAY), 'Oct 26–Nov 1');
  assert.equal(periodName('weekly', '2025-W48', TODAY), 'Nov 24–30, 2025');
  assert.equal(periodName('weekly', '2026-W01', TODAY), 'Dec 29, 2025–Jan 4, 2026');
  assert.equal(periodName('monthly', '2026-12', TODAY), 'December 2026');
  assert.equal(periodName('yearly', '2026', TODAY), '2026');
});

test('long names', () => {
  assert.equal(periodLongName('daily', '2026-12-04'), 'Friday, December 4, 2026');
  assert.equal(periodLongName('weekly', '2026-W49'), 'Week of November 30, 2026');
  assert.equal(periodLongName('monthly', '2026-11'), 'November 2026');
  assert.equal(periodLongName('yearly', '2026'), '2026');
});

test('periodPhrase fits after "No sales"', () => {
  assert.equal(periodPhrase('daily', '2026-12-04', TODAY), 'today');
  assert.equal(periodPhrase('daily', '2026-12-03', TODAY), 'yesterday');
  assert.equal(periodPhrase('daily', '2026-12-02', TODAY), 'on Wed, Dec 2');
  assert.equal(periodPhrase('weekly', '2026-W49', TODAY), 'this week');
  assert.equal(periodPhrase('weekly', '2026-W48', TODAY), 'in the week of Nov 23');
  assert.equal(periodPhrase('weekly', '2026-W01', TODAY), 'in the week of Dec 29, 2025');
  assert.equal(periodPhrase('monthly', '2026-12', TODAY), 'this month');
  assert.equal(periodPhrase('monthly', '2026-11', TODAY), 'in November 2026');
  assert.equal(periodPhrase('yearly', '2026', TODAY), 'this year');
  assert.equal(periodPhrase('yearly', '2025', TODAY), 'in 2025');
});

test('entry dates and saved times', () => {
  assert.equal(entryDate('2026-12-03'), 'Thu, Dec 3, 2026');
  assert.equal(formatDateTime(new Date(2026, 11, 3, 18, 42).toISOString()), 'Dec 3, 2026, 6:42 PM');
});
