import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayLabel, emptyChartText, entryDate, formatDateTime, periodLongName, periodName, periodPhrase, periodShortName, tickLabel } from '../src/lib/labels.js';

const TODAY = '2026-12-04'; // a Friday

test('periodName names the period between ‹ and ›', () => {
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

test('short and long names', () => {
  assert.equal(periodShortName('daily', '2026-12-04'), 'Fri, Dec 4');
  assert.equal(periodShortName('weekly', '2026-W49'), 'Nov 30–Dec 6');
  assert.equal(periodShortName('weekly', '2026-W01'), 'Dec 29–Jan 4');
  assert.equal(periodShortName('monthly', '2026-12'), 'Dec 2026');
  assert.equal(periodShortName('yearly', '2026'), '2026');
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

test('chart axis labels', () => {
  assert.equal(tickLabel('daily', '2026-12-04'), 'F');
  assert.equal(tickLabel('weekly', '2026-W49'), 'Nov 30');
  assert.equal(tickLabel('monthly', '2026-12'), 'D');
  assert.equal(tickLabel('yearly', '2026'), '2026');
});

test('chart labels take three letters when there is room', () => {
  assert.equal(tickLabel('daily', '2026-12-04', true), 'Fri');
  assert.equal(tickLabel('monthly', '2026-12', true), 'Dec');
  assert.equal(tickLabel('monthly', '2026-12'), 'D');
  assert.equal(tickLabel('weekly', '2026-W49', true), 'Nov 30');
  assert.equal(tickLabel('yearly', '2026', true), '2026');
});

test('the empty chart says what will show up', () => {
  assert.equal(emptyChartText('monthly'), 'Your profit shows up here as bars, one for each month, after your first sale or expense.');
  assert.match(emptyChartText('daily'), /one for each day,/);
});

test('day headers, entry dates and saved times', () => {
  assert.equal(dayLabel('2026-12-04', TODAY), 'Today');
  assert.equal(dayLabel('2026-12-03', TODAY), 'Yesterday');
  assert.equal(dayLabel('2026-12-02', TODAY), 'Wednesday, December 2');
  assert.equal(dayLabel('2025-12-02', TODAY), 'Tuesday, December 2, 2025');
  assert.equal(entryDate('2026-12-03'), 'Thu, Dec 3, 2026');
  assert.equal(formatDateTime(new Date(2026, 11, 3, 18, 42).toISOString()), 'Dec 3, 2026, 6:42 PM');
});
