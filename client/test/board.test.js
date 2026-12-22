import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityEntries } from '../src/lib/activity.js';
import {
  LISTS, allDates, boardFor, boardHasToday, boardLists, boardName, boardResult, boardSpan, boardTone, dayGroups, dueLabel,
  listLine, listOf, listTotals, periodRows, moveFailureText, rangeProblem, startDate, todayResult,
} from '../src/lib/board.js';
import { periodSummary } from '../src/lib/summary.js';
import { TODAY, ledger } from './fixtures.js';

const month = (value) => ({ g: 'monthly', value });
const range = (from, to) => ({ g: 'range', from, to });
const keys = (entries) => entries.map((entry) => entry.key);
const lists = (over, board = month('2026-12'), query = '') => {
  const got = boardLists(activityEntries({ ...ledger, ...over }), board, query);
  return Object.fromEntries(Object.entries(got).map(([key, entries]) => [key, keys(entries)]));
};
const sale = { id: 's4', eggSize: 'Jumbo', quantity: 270, date: '2026-12-02', pricePerEgg: 8.83, totalPrice: 2385, status: 'paid', description: 'Aling Nena', createdAt: '2026-12-02T09:00:00.000Z' };
const old = { ...sale, id: 's5', date: '2025-06-30', status: 'pending', description: null, createdAt: '2025-06-30T09:00:00.000Z' };

test('the four lists, in order, and which one a record belongs in', () => {
  assert.deepEqual(LISTS.map((list) => list.key), ['paid', 'owe', 'expenses', 'harvest']);
  assert.equal(listOf('sale', sale), 'paid');
  assert.equal(listOf('sale', old), 'owe');
  assert.equal(listOf('expense', ledger.expenses[0]), 'expenses');
  assert.equal(listOf('harvest', ledger.harvests[0]), 'harvest');
});

test("a board holds its own period's cards, newest first, the last saved on top within a day", () => {
  assert.deepEqual(lists({ sales: [...ledger.sales, sale] }), {
    paid: ['sale:s4', 'sale:s3'], owe: ['sale:s2'], expenses: [], harvest: ['harvest:h2', 'harvest:h1'],
  });
  assert.deepEqual(lists({}, month('2026-11')), { paid: ['sale:s1'], owe: ['sale:s2'], expenses: ['expense:e1'], harvest: [] });
});

test('every unpaid sale is on every board, whatever its date, the oldest first', () => {
  const sales = [...ledger.sales, old];
  for (const board of [month('2026-12'), month('2026-09'), boardFor(TODAY, 'daily'), range('2026-01-01', '2026-01-02')]) {
    assert.deepEqual(lists({ sales }, board).owe, ['sale:s5', 'sale:s2']);
  }
});

test('a search looks through every date: what, size, note, item, amount and day', () => {
  const over = { sales: [...ledger.sales, sale, old] };
  const found = (query) => Object.values(lists(over, month('2026-09'), query)).flat();
  assert.deepEqual(found('  nena '), ['sale:s4']);
  assert.deepEqual(found('JUMBO'), ['sale:s4', 'sale:s5']);
  assert.deepEqual(found('feeds'), ['expense:e1']);
  assert.deepEqual(found('2385'), ['sale:s4', 'sale:s5']);
  assert.deepEqual(found('₱2,100.00'), ['sale:s1']);
  assert.deepEqual(found('December 2'), ['sale:s4', 'sale:s3']);
  assert.deepEqual(found('nov 10'), ['expense:e1']);
  assert.deepEqual(found('harvested'), ['harvest:h2', 'harvest:h1']);
  assert.deepEqual(found('zebra'), []);
  assert.deepEqual(lists(over, month('2026-09'), '   ').paid, []); // blanks aren't a search
});

test('boards are named and know their days', () => {
  assert.equal(boardName(boardFor(TODAY, 'daily'), TODAY), 'Today, Dec 4');
  assert.equal(boardName({ g: 'daily', value: '2026-12-03' }, TODAY), 'Yesterday');
  assert.equal(boardName(boardFor(TODAY, 'weekly'), TODAY), 'This week');
  assert.equal(boardName(boardFor(TODAY, 'monthly'), TODAY), 'December 2026');
  assert.equal(boardName(range('2026-11-20', '2026-12-02'), TODAY), 'Nov 20 to Dec 2');
  assert.equal(boardName(range('2025-12-30', '2026-01-02'), TODAY), 'Dec 30, 2025 to Jan 2, 2026');
  assert.equal(boardName(range('2026-12-02', '2026-12-02'), TODAY), 'Wed, Dec 2');
  assert.deepEqual(boardSpan(boardFor(TODAY, 'weekly')), { from: '2026-11-30', to: '2026-12-06' });
  assert.deepEqual(boardSpan(range('2026-11-20', '2026-12-02')), { from: '2026-11-20', to: '2026-12-02' });
  assert.equal(boardHasToday(month('2026-12'), TODAY), true);
  assert.equal(boardHasToday(month('2026-11'), TODAY), false);
});

test('a search still finds what it found when records had other titles', () => {
  const expense = (id, item) => ({ id, item, quantity: 1, date: '2026-12-01', price: 150, description: null, createdAt: '2026-12-01T01:00:00.000Z' });
  const one = { id: 's9', eggSize: 'Large', quantity: 305, date: '2026-12-01', pricePerEgg: 7, totalPrice: 2135, status: 'paid', description: 'Aling Rosa', createdAt: '2026-12-01T01:00:00.000Z' };
  const over = { sales: [one], expenses: [expense('e8', 'Others'), expense('e9', 'Fly Trap')] };
  const found = (query) => Object.values(lists(over, month('2026-09'), query)).flat();
  assert.deepEqual(found('Others'), ['expense:e8']); // its card says "Other expense"
  assert.deepEqual(found('Fly Trap'), ['expense:e9']); // "Bought fly traps"
  assert.deepEqual(found('large 10 trays'), ['sale:s9']);
  assert.deepEqual(found('5 pcs · aling'), ['sale:s9']);
  assert.deepEqual(found('harvest'), ['harvest:h2', 'harvest:h1']);
});

test('a move that failed names the sale, and several are named together', () => {
  const [owes, noName] = activityEntries({
    sales: [
      { ...sale, id: 'f1', description: 'Mang Jose', quantity: 90, totalPrice: 720, status: 'pending', createdAt: '2026-12-02T03:00:00.000Z' },
      { ...sale, id: 'f2', description: null, eggSize: 'Large', quantity: 242, totalPrice: 1815, status: 'pending', createdAt: '2026-12-02T02:00:00.000Z' },
    ], expenses: [], harvests: [],
  });
  assert.equal(moveFailureText([{ entry: owes, paid: true, message: '' }]), 'Could not mark Mang Jose (₱720.00) as paid. Please try again.');
  assert.equal(moveFailureText([{ entry: noName, paid: false, message: '' }]), 'Could not mark 8 trays + 2 pcs of Large (₱1,815.00) as not paid. Please try again.');
  assert.equal(moveFailureText([{ entry: owes, paid: true, message: '' }, { entry: noName, paid: true, message: '' }]), 'Could not mark 2 sales as paid: Mang Jose (₱720.00) and 8 trays + 2 pcs of Large (₱1,815.00). Please try again.');
  assert.equal(moveFailureText([{ entry: owes, paid: true, message: '' }, { entry: noName, paid: false, message: '' }]), 'Could not move 2 sales: Mang Jose (₱720.00) and 8 trays + 2 pcs of Large (₱1,815.00). Please try again.');
  assert.equal(moveFailureText([{ entry: owes, paid: true, message: '' }, { entry: noName, paid: true, message: 'Your session has expired. Please sign in again.' }]), 'Your session has expired. Please sign in again.');
  const many = [owes, noName, owes, owes, owes].map((entry) => ({ entry, paid: true, message: '' }));
  assert.equal(moveFailureText(many.slice(0, 3)), 'Could not mark 3 sales as paid: Mang Jose (₱720.00), 8 trays + 2 pcs of Large (₱1,815.00) and Mang Jose (₱720.00). Please try again.');
  assert.equal(moveFailureText(many), 'Could not mark 5 sales as paid: Mang Jose (₱720.00), 8 trays + 2 pcs of Large (₱1,815.00) and 3 more. Please try again.');
  const long = { ...owes, record: { ...owes.record, description: 'Aling Nena sa kanto ng palengke malapit sa simbahan' } };
  assert.equal(moveFailureText([{ entry: long, paid: true, message: '' }]), 'Could not mark Aling Nena sa kanto ng palengke malapit… (₱720.00) as paid. Please try again.');
});

test('a board takes its colour from its month; December, years and ranges are blue', () => {
  const tones = Array.from({ length: 12 }, (_, i) => boardTone(month(`2026-${String(i + 1).padStart(2, '0')}`)));
  assert.deepEqual(tones, ['teal', 'olive', 'purple', 'blue', 'teal', 'olive', 'purple', 'blue', 'teal', 'olive', 'purple', 'blue']);
  assert.equal(boardTone({ g: 'yearly', value: '2026' }), 'blue');
  assert.equal(boardTone(range('2026-01-01', '2026-01-02')), 'blue');
  assert.equal(boardTone({ g: 'daily', value: '2026-11-03' }), 'purple');
  assert.equal(boardTone(boardFor('2026-12-01', 'weekly')), 'purple'); // its Monday is in November
});

test('the band says the result, and compares it the way the app always has', () => {
  assert.deepEqual(boardResult(ledger, month('2026-12'), TODAY), { made: true, amount: '₱1,050.00', line: '₱1,050.00 less than at this point last month' });
  assert.deepEqual(boardResult(ledger, month('2026-11'), TODAY), { made: false, amount: '₱800.00', line: 'No sales or expenses in October' });
  assert.equal(boardResult(ledger, range('2026-11-01', '2026-11-10'), TODAY).line, '2 records on these dates');
  assert.deepEqual(boardResult(ledger, range('2026-11-01', '2026-11-10'), TODAY).amount, '₱800.00');
  assert.equal(boardResult(ledger, range('2026-01-01', '2026-01-02'), TODAY).line, 'No records on these dates');
  assert.equal(boardResult(ledger, range('2026-11-03', '2026-11-03'), TODAY).line, '1 record on these dates');
  assert.deepEqual(boardResult({ sales: [], expenses: [], harvests: [] }, month('2026-12'), TODAY), { made: true, amount: '₱0.00', line: 'Add your first card to a list below.' });
});

test("the Today button says today's result", () => {
  const today = (over) => todayResult({ sales: [], expenses: [], harvests: [], ...over }, TODAY);
  assert.equal(today({}), 'Nothing yet');
  assert.equal(today({ sales: [{ ...sale, date: TODAY }] }), '+₱2,385.00');
  assert.equal(today({ expenses: [{ ...ledger.expenses[1], date: TODAY }] }), '−₱300.00');
  assert.equal(today({ harvests: [{ ...ledger.harvests[0], date: TODAY }] }), '₱0.00'); // something, but no money
  assert.equal(today({ sales: [{ ...sale, date: TODAY, status: 'pending' }] }), '₱0.00');
});

test("each list's line and totals add up its own cards", () => {
  const all = { ...ledger, sales: [...ledger.sales, sale, { ...sale, id: 's6', eggSize: 'Medium', quantity: 30, totalPrice: null, pricePerEgg: 7 }] };
  const got = boardLists(activityEntries(all), month('2026-12'), '');
  assert.equal(listLine('paid', got.paid), '₱3,645.00, 3 sales');
  assert.equal(listLine('owe', got.owe), '₱450.00, not in your profit');
  assert.equal(listLine('harvest', got.harvest), '2,025 eggs, 2 harvests');
  assert.equal(listLine('expenses', []), '₱0.00, 0 expenses');
  // A search adds up what it found, so a name shows what that customer paid and owes.
  const nena = boardLists(activityEntries({ ...all, sales: [...all.sales, old, { ...old, id: 's7', description: 'nena' }] }), month('2026-12'), 'nena');
  assert.deepEqual([listLine('paid', nena.paid), listLine('owe', nena.owe)], ['₱2,595.00, 2 sales', '₱2,385.00, not in your profit']);
  assert.deepEqual(listTotals('paid', got.paid), [
    { label: 'Medium', detail: '180 eggs, 40%', value: '₱1,260.00' },
    { label: 'Jumbo', detail: '270 eggs, 60%', value: '₱2,385.00' },
    { label: 'All sizes', detail: '450 eggs, 15 trays', value: '₱3,645.00' },
    { label: 'Average for one egg', detail: '', value: '₱8.10' },
  ]);
  assert.deepEqual(listTotals('harvest', got.harvest), [
    { label: 'Harvested', detail: '67 trays + 15 pcs', value: '2,025 eggs' },
    { label: 'Rejected', detail: '2 trays + 1 pc', value: '61 eggs' },
    { label: 'Good eggs', detail: '65 trays + 14 pcs', value: '1,964 eggs' },
    { label: 'Usual harvest', detail: '31 rejected', value: '1,013 eggs' },
  ]);
  const november = boardLists(activityEntries(ledger), month('2026-11'), '');
  assert.equal(listLine('expenses', november.expenses), '−₱2,900.00, 1 expense');
  assert.deepEqual(listTotals('expenses', activityEntries({ ...ledger, sales: [], harvests: [] })), [
    { label: 'Feeds', detail: '91%', value: '₱2,900.00' },
    { label: 'Others', detail: '9%', value: '₱300.00' },
    { label: 'All expenses', detail: '', value: '₱3,200.00' },
  ]);
  assert.deepEqual(listTotals('paid', []), []);
  assert.deepEqual(listTotals('harvest', []), []);
});

test('days are headed and added up, also when only some of their cards show', () => {
  const rows = boardLists(activityEntries({ ...ledger, sales: [...ledger.sales, sale] }), month('2026-12'), '');
  const page = dayGroups(rows.paid, 'paid', TODAY, 1);
  assert.deepEqual(page.groups.map((g) => [g.label, g.total, keys(g.entries)]), [['Wed, Dec 2', '₱3,435.00', ['sale:s4']]]);
  assert.equal(page.hasMore, true);
  const harvests = dayGroups(rows.harvest, 'harvest', TODAY, 40);
  assert.deepEqual(harvests.groups.map((g) => [g.label, g.total]), [['Yesterday', null], ['Tue, Dec 1', null]]);
  assert.equal(harvests.hasMore, false);
  const two = [{ ...ledger.expenses[0], id: 'a' }, { ...ledger.expenses[1], id: 'b', date: '2026-11-10' }];
  assert.equal(dayGroups(activityEntries({ sales: [], harvests: [], expenses: two }), 'expenses', TODAY, 40).groups[0].total, '−₱3,200.00');
  assert.deepEqual(dayGroups(rows.owe, 'owe', TODAY, 40).groups.map((g) => [g.label, g.total]), [[null, null]]); // each card has its own date
  assert.deepEqual(dayGroups([], 'owe', TODAY, 40), { groups: [], hasMore: false });
});

test('how long ago an unpaid sale was', () => {
  assert.equal(dueLabel(TODAY, TODAY), 'Today');
  assert.equal(dueLabel('2026-12-03', TODAY), 'Yesterday');
  assert.equal(dueLabel('2026-11-20', TODAY), 'Fri, Nov 20, 14 days ago');
  assert.equal(dueLabel('2025-06-30', TODAY), 'Mon, Jun 30, 2025, 522 days ago');
  assert.equal(dueLabel('2026-12-25', TODAY), 'Fri, Dec 25'); // dated ahead
});

test("a new card starts on today, or on a past board's last day", () => {
  assert.equal(startDate(month('2026-12'), TODAY), TODAY);
  assert.equal(startDate({ g: 'daily', value: '2026-12-03' }, TODAY), '2026-12-03');
  assert.equal(startDate(month('2026-11'), TODAY), '2026-11-30');
  assert.equal(startDate(month('2027-01'), TODAY), TODAY);
  assert.equal(startDate(range('2026-11-20', '2026-12-02'), TODAY), '2026-12-02');
  // Only a board that was already over when it was opened. One left open
  // past midnight, or past the end of its month, starts on the new day.
  const month12 = month('2026-12');
  assert.equal(startDate(month12, '2027-01-08', '2026-12-20'), '2027-01-08');
  assert.equal(startDate({ g: 'daily', value: '2026-12-04' }, '2026-12-05', '2026-12-04'), '2026-12-05');
  assert.equal(startDate(month12, '2027-01-08', '2027-01-07'), '2026-12-31', 'opened in January, to add to December');
});

test('the list of months runs from the first record to today, empty months included', () => {
  const rows = periodRows(ledger, 'monthly', TODAY);
  assert.deepEqual(rows.map((r) => [r.name, r.net, r.eggs, r.unpaid, r.current]), [
    ['December 2026', 1050, 2025, 0, true],
    ['November 2026', -800, 0, 1, false],
    ['October 2026', 0, 0, 0, false],
    ['September 2026', -300, 0, 0, false],
  ]);
  for (const row of rows) {
    const { net, revenue, costs } = periodSummary(ledger, 'monthly', row.board.value);
    assert.deepEqual([row.net, row.revenue, row.costs], [net, revenue, costs]);
  }
});

test('a record dated ahead can be reached, and days without records are left out', () => {
  const ahead = { ...ledger, sales: [...ledger.sales, { ...sale, id: 's9', date: '2027-02-01' }] };
  assert.deepEqual(periodRows(ahead, 'monthly', TODAY).slice(0, 3).map((r) => [r.name, r.net]), [['February 2027', 2385], ['January 2027', 0], ['December 2026', 1050]]);
  assert.deepEqual(periodRows(ahead, 'daily', TODAY).slice(0, 3).map((r) => r.name), ['Mon, Feb 1, 2027', 'Today, Dec 4', 'Yesterday']);
  assert.deepEqual(periodRows({ sales: [], expenses: [], harvests: [] }, 'daily', TODAY).map((r) => r.name), ['Today, Dec 4']);
  assert.deepEqual(periodRows({ sales: [], expenses: [], harvests: [] }, 'yearly', TODAY).map((r) => r.name), ['2026']);
});

test('a record with a mistyped year is listed without filling every week back to it', () => {
  const typo = { ...ledger, sales: [...ledger.sales, { ...sale, id: 's9', date: '1026-12-02' }] };
  for (const g of ['daily', 'weekly', 'monthly', 'yearly']) {
    const rows = periodRows(typo, g, TODAY);
    assert.ok(rows.length < 1000, `${rows.length} ${g} rows`);
    assert.equal(rows.at(-1).net, 2385);
  }
});

test('all dates is one board, from the first record to the last one or today', () => {
  const board = allDates(ledger, TODAY);
  assert.equal(boardName(board, TODAY), 'All dates');
  assert.deepEqual(boardSpan(board), { from: '2026-09-15', to: TODAY });
  assert.deepEqual(lists({}, board), { paid: ['sale:s3', 'sale:s1'], owe: ['sale:s2'], expenses: ['expense:e1', 'expense:e2'], harvest: ['harvest:h2', 'harvest:h1'] });
  assert.equal(boardResult(ledger, board, TODAY).line, '7 records on these dates');
  assert.equal(boardSpan(allDates({ ...ledger, sales: [{ ...sale, date: '2027-02-01' }] }, TODAY)).to, '2027-02-01');
  assert.deepEqual(boardSpan(allDates({ sales: [], expenses: [], harvests: [] }, TODAY)), { from: TODAY, to: TODAY });
});

test('a range of dates needs both, in order', () => {
  assert.equal(rangeProblem('', '2026-12-02'), 'Pick both dates.');
  assert.equal(rangeProblem('2026-12-02', ''), 'Pick both dates.');
  assert.equal(rangeProblem('2026-12-03', '2026-12-02'), 'The first date must come before the last one.');
  assert.equal(rangeProblem('2026-12-02', '2026-12-02'), null);
});
