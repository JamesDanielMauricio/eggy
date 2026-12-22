// What's on a board. A board is a stretch of time, and its four lists hold
// the records as cards: which cards are in which list, what the band at the
// top says, how each list adds up, and which boards there are to choose from.
// Pure functions, so all of it is tested without a browser (test/board.test.js).
//
// A board is { g, value }, with the granularity and value periods.js uses
// ({ g: 'monthly', value: '2026-12' }), or { g: 'range', from, to } for a
// first and last day the owner picked (or for all of them, see allDates).
import { EGG_SIZES, expenseTotal, isPaid } from './catalog.js';
import { formatCount, formatCurrency, formatDate, formatEggs, formatMonthDay, formatShare, formatSigned, formatTrays, parseDateLocal } from './format.js';
import { periodLongName, periodName } from './labels.js';
import { harvestTotals } from './metrics.js';
import { periodRange, periodValueOf, stepPeriod } from './periods.js';
import { breakdown } from './rows.js';
import { saleTotal } from './salePricing.js';
import { changeFor, changeText, netForRange, periodSummary, resultSentence } from './summary.js';

// Left to right. A sale's list is what says whether it's been paid.
export const LISTS = [
  { key: 'paid', title: 'Paid sales', tab: 'Paid', add: 'Add a sale', kind: 'sale', paid: true },
  { key: 'owe', title: 'Not paid yet (utang)', tab: 'Not paid', add: 'Add an unpaid sale', kind: 'sale', paid: false },
  { key: 'expenses', title: 'Expenses', tab: 'Expenses', add: 'Add an expense', kind: 'expense' },
  { key: 'harvest', title: 'Harvest', tab: 'Harvest', add: 'Add a harvest', kind: 'harvest' },
];

export function listOf(kind, record) {
  if (kind === 'sale') return isPaid(record) ? 'paid' : 'owe';
  return kind === 'expense' ? 'expenses' : 'harvest';
}

// ---- Boards ----

export const boardFor = (dateStr, g) => ({ g, value: periodValueOf(dateStr, g) });

export const boardSpan = (board) => (board.g === 'range' ? { from: board.from, to: board.to } : periodRange(board.g, board.value));

// Dates are zero-padded 'YYYY-MM-DD', so plain string comparison orders them.
const inside = (dateStr, { from, to }) => dateStr >= from && dateStr <= to;

export const boardHasToday = (board, today) => inside(today, boardSpan(board));

// Every record in one place. It ends on today, or on a record dated ahead.
export function allDates(ledger, today) {
  let from = today;
  let to = today;
  for (const { date } of [...ledger.sales, ...ledger.expenses, ...ledger.harvests]) {
    if (date < from) from = date;
    if (date > to) to = date;
  }
  return { g: 'range', from, to, all: true };
}

export function boardName(board, today) {
  if (board.all) return 'All dates';
  if (board.g === 'daily' && board.value === today) return `Today, ${formatMonthDay(parseDateLocal(today))}`;
  if (board.g !== 'range') return periodName(board.g, board.value, today);
  const { from, to } = board;
  if (from === to) return boardName({ g: 'daily', value: from }, today);
  // With a year on either end only when one of them isn't this year's.
  const thisYear = [from, to].every((day) => day.slice(0, 4) === today.slice(0, 4));
  const name = (day) => (thisYear ? formatMonthDay(parseDateLocal(day)) : formatDate(day));
  return `${name(from)} to ${name(to)}`;
}

const TONES = ['teal', 'olive', 'purple', 'blue'];

// A colour for each month, in turn, so one month's board is told from the
// next at a glance. January is teal, and December comes out blue.
export function boardTone(board) {
  if (board.g === 'range' || board.g === 'yearly') return 'blue';
  return TONES[(Number(boardSpan(board).from.slice(5, 7)) - 1) % TONES.length];
}

// The day a new card starts on: today, unless the board being looked at was
// over when it was opened; then it's that board's last day, so a card added to
// yesterday's board is yesterday's. A board left open past midnight was not:
// what's added to it the next morning is the new day's.
export function startDate(board, today, openedOn = today) {
  const { to } = boardSpan(board);
  return to < openedOn ? to : today;
}

export function rangeProblem(from, to) {
  if (!from || !to) return 'Pick both dates.';
  return from > to ? 'The first date must come before the last one.' : null;
}

// ---- Cards in lists ----

// Everything about a card that someone might type to find it. The day is in
// twice, as "December 2" and as "Dec 2", and so is the amount, with and
// without its commas.
const searchText = (entry) => [
  entry.title, entry.keywords, entry.amountText, entry.amount.toFixed(2), periodLongName('daily', entry.date), formatDate(entry.date),
].join(' ').toLowerCase();

// `entries` are activityEntries' rows, newest first. Unpaid sales are on every
// board, oldest first: money owed stays owed whichever month is showing. A
// search looks through every date, so there the board doesn't matter either.
export function boardLists(entries, board, query = '') {
  const needle = query.trim().toLowerCase();
  const span = boardSpan(board);
  const lists = { paid: [], owe: [], expenses: [], harvest: [] };
  for (const entry of entries) {
    const key = listOf(entry.kind, entry.record);
    if (needle ? searchText(entry).includes(needle) : key === 'owe' || inside(entry.date, span)) lists[key].push(entry);
  }
  lists.owe.reverse();
  return lists;
}

const sumOf = (entries) => entries.reduce((total, entry) => total + entry.amount, 0);
const plural = (n, one) => `${formatCount(n)} ${n === 1 ? one : `${one}s`}`;

// The line under a list's title.
export function listLine(key, entries) {
  if (key === 'paid') return `${formatCurrency(sumOf(entries))}, ${plural(entries.length, 'sale')}`;
  if (key === 'owe') return `${formatCurrency(sumOf(entries))}, not in your profit`;
  if (key === 'expenses') return `${formatCurrency(-sumOf(entries))}, ${plural(entries.length, 'expense')}`;
  return `${formatEggs(sumOf(entries))}, ${plural(entries.length, 'harvest')}`;
}

// What a list's Totals button unfolds. Sizes keep their natural order,
// smallest first; expenses go largest first, so the first row is where most of
// the money went. An empty list has nothing to add up.
export function listTotals(key, entries) {
  if (entries.length === 0) return [];
  const records = entries.map((entry) => entry.record);
  if (key === 'harvest') {
    const { harvested, rejected, count, average } = harvestTotals(records);
    const good = harvested - rejected;
    return [
      { label: 'Harvested', detail: formatTrays(harvested), value: formatEggs(harvested) },
      { label: 'Rejected', detail: formatTrays(rejected), value: formatEggs(rejected) },
      { label: 'Good eggs', detail: formatTrays(good), value: formatEggs(good) },
      { label: 'Usual harvest', detail: `${formatCount(rejected / count)} rejected`, value: formatEggs(average) },
    ];
  }
  if (key === 'expenses') {
    const items = breakdown(records, (expense) => expense.item, expenseTotal);
    return [
      ...items.map(({ name, value, share }) => ({ label: name, detail: formatShare(share), value: formatCurrency(value) })),
      { label: 'All expenses', detail: '', value: formatCurrency(sumOf(entries)) },
    ];
  }
  const eggs = breakdown(records, (sale) => sale.eggSize, (sale) => sale.quantity, EGG_SIZES);
  const money = breakdown(records, (sale) => sale.eggSize, saleTotal, EGG_SIZES);
  const total = sumOf(entries);
  const eggsSold = eggs.reduce((sum, row) => sum + row.value, 0);
  return [
    ...eggs.map(({ name, value, share }, i) => ({ label: name, detail: `${formatEggs(value)}, ${formatShare(share)}`, value: formatCurrency(money[i].value) })),
    { label: 'All sizes', detail: `${formatEggs(eggsSold)}, ${formatTrays(eggsSold)}`, value: formatCurrency(total) },
    ...(eggsSold ? [{ label: 'Average for one egg', detail: '', value: formatCurrency(total / eggsSold) }] : []),
  ];
}

// A list's cards under a heading for each day, as many as `limit`. A day's
// total covers all of its cards, also those past the limit, so it doesn't
// change as more are shown; one card needs none, being its own total. Unpaid
// sales have no headings: each of those cards says its own day.
export function dayGroups(entries, key, today, limit) {
  const shown = entries.slice(0, limit);
  const hasMore = entries.length > shown.length;
  if (key === 'owe') return { groups: shown.length ? [{ date: null, label: null, total: null, entries: shown }] : [], hasMore };
  const days = new Map();
  for (const entry of entries) {
    const day = days.get(entry.date) ?? { count: 0, sum: 0 };
    day.count += 1;
    day.sum += entry.amount;
    days.set(entry.date, day);
  }
  const groups = [];
  for (const entry of shown) {
    if (groups.at(-1)?.date !== entry.date) {
      const { count, sum } = days.get(entry.date);
      const total = count > 1 && key !== 'harvest' ? formatCurrency(key === 'expenses' ? -sum : sum) : null;
      groups.push({ date: entry.date, label: periodName('daily', entry.date, today), total, entries: [] });
    }
    groups.at(-1).entries.push(entry);
  }
  return { groups, hasMore };
}

const DAY_MS = 86_400_000;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);

// An unpaid card's tag: "Tue, Dec 15, 8 days ago". Today and Yesterday already
// say how long, and a sale dated ahead isn't late.
export function dueLabel(dateStr, today) {
  const days = daysBetween(dateStr, today);
  const name = periodName('daily', dateStr, today);
  return days > 1 ? `${name}, ${formatCount(days)} days ago` : name;
}

// What the message says about the sales that couldn't be marked paid, or not
// paid: [{ entry, paid, message }]. It names them, because by then the card may
// be off the screen. `message` is the server's own reason, or empty.
export function moveFailureText(failed) {
  const reason = failed.find(({ message }) => message)?.message;
  if (reason) return reason;
  const names = failed.map(({ entry: { record, amount } }) => {
    const note = record.description ?? '';
    const who = note.length > 40 ? `${note.slice(0, 40).trimEnd()}…` : note;
    return `${who || `${formatTrays(record.quantity)} of ${record.eggSize}`} (${formatCurrency(amount)})`;
  });
  const as = failed[0].paid ? 'paid' : 'not paid';
  if (names.length === 1) return `Could not mark ${names[0]} as ${as}. Please try again.`;
  const rest = names.length > 3 ? `${formatCount(names.length - 2)} more` : names.at(-1);
  const all = `${names.slice(0, names.length > 3 ? 2 : -1).join(', ')} and ${rest}`;
  const same = failed.every(({ paid }) => paid === failed[0].paid);
  return same
    ? `Could not mark ${names.length} sales as ${as}: ${all}. Please try again.`
    : `Could not move ${names.length} sales: ${all}. Please try again.`;
}

// ---- The band at the top ----

const countIn = (ledger, span) => [ledger.sales, ledger.expenses, ledger.harvests]
  .reduce((count, rows) => count + rows.filter((row) => inside(row.date, span)).length, 0);

export function boardResult(ledger, board, today) {
  const net = board.g === 'range'
    ? netForRange(ledger.sales, ledger.expenses, board.from, board.to).net
    : periodSummary(ledger, board.g, board.value).net;
  const { made, value } = resultSentence(net, '');
  let line;
  if (ledger.sales.length + ledger.expenses.length + ledger.harvests.length === 0) {
    line = 'Add your first card to a list below.';
  } else if (board.g === 'range') {
    // There's nothing fair to compare any two dates with, so it says how much is there.
    const count = countIn(ledger, board);
    line = `${count ? plural(count, 'record') : 'No records'} on these dates`;
  } else {
    line = changeText(changeFor(ledger, board.g, board.value, today), made).text;
  }
  return { made, amount: formatCurrency(value), line };
}

export function todayResult(ledger, today) {
  const { net, hasEntries } = periodSummary(ledger, 'daily', today);
  return hasEntries ? formatSigned(net) : 'Nothing yet';
}

// ---- The list of boards ----

// The most periods filled in with nothing in them. A record saved with a
// mistyped year (1026 for 2026) would otherwise ask for a thousand years of
// weeks. Past this only the periods that hold something are listed.
const MOST_FILLED = 600;

// One row for each day, week, month or year, newest first, from the first
// record to today, or to a record dated ahead, so that can be reached too. Days
// are listed only when they hold something, plus today. Every record is
// visited once, so this stays quick however long the ledger gets.
export function periodRows(ledger, g, today) {
  const now = periodValueOf(today, g);
  const rows = new Map();
  const rowAt = (value) => {
    if (!rows.has(value)) rows.set(value, { revenue: 0, costs: 0, eggs: 0, unpaid: 0 });
    return rows.get(value);
  };
  rowAt(now);
  for (const sale of ledger.sales) {
    const row = rowAt(periodValueOf(sale.date, g));
    if (isPaid(sale)) row.revenue += saleTotal(sale);
    else row.unpaid += 1;
  }
  for (const expense of ledger.expenses) rowAt(periodValueOf(expense.date, g)).costs += expenseTotal(expense);
  for (const harvest of ledger.harvests) rowAt(periodValueOf(harvest.date, g)).eggs += harvest.harvested;
  if (g !== 'daily') {
    const values = [...rows.keys()].sort();
    let value = values.at(-1);
    for (let i = 0; i < MOST_FILLED && value > values[0]; i++) {
      rowAt(value);
      value = stepPeriod(g, value, -1);
    }
  }
  return [...rows].sort(([a], [b]) => (a < b ? 1 : -1)).map(([value, { revenue, costs, eggs, unpaid }]) => {
    const board = { g, value };
    // Subtracted once, at the end, as periodSummary does, so the two agree to the centavo.
    return { board, name: boardName(board, today), revenue, costs, net: revenue - costs, eggs, unpaid, current: value === now };
  });
}

