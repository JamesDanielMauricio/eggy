// Period totals for Home, the sentence they're told in ("You made ₱53,344.67
// profit this month.") and the line under it that compares them with before.
// Pure functions: the screens pass records in and get plain numbers and
// strings back, so none of this needs a browser to test.
import { expenseTotal, isPaid } from './catalog.js';
import { formatCurrency, parseDateLocal } from './format.js';
import { dateFormats } from './labels.js';
import { addDays, isInSelectedPeriod, periodRange, periodValueOf, stepPeriod } from './periods.js';
import { saleTotal } from './salePricing.js';

const sum = (items, pick) => items.reduce((total, item) => total + pick(item), 0);
const mean = (items, pick) => (items.length ? Math.round(sum(items, pick) / items.length) : null);

// Money for a set of records. Only paid sales are revenue: a pending sale
// (utang) is an entry the farmer made, but the money hasn't arrived.
function totals(sales, expenses) {
  const paid = sales.filter(isPaid);
  const revenue = sum(paid, saleTotal);
  const costs = sum(expenses, expenseTotal);
  return { revenue, costs, net: revenue - costs, paid };
}

export function periodEntries({ sales, expenses, harvests }, g, value) {
  const inPeriod = (record) => isInSelectedPeriod(record.date, g, value);
  return { sales: sales.filter(inPeriod), expenses: expenses.filter(inPeriod), harvests: harvests.filter(inPeriod) };
}

export function periodSummary(ledger, g, value) {
  const { sales, expenses, harvests } = periodEntries(ledger, g, value);
  const { revenue, costs, net, paid } = totals(sales, expenses);
  const eggsSold = sum(paid, (s) => s.quantity);
  return {
    revenue,
    costs,
    net,
    eggsSold,
    // No eggs sold means no price to average, so null (shown as a dash) rather than 0 or NaN.
    avgPricePerEgg: eggsSold ? revenue / eggsSold : null,
    avgHarvest: mean(harvests, (h) => h.harvested),
    avgRejected: mean(harvests, (h) => h.rejected),
    harvestCount: harvests.length,
    // Harvests count here because the app's "entries" are sales, expenses and harvests.
    hasEntries: sales.length + expenses.length + harvests.length > 0,
  };
}

// Dates are zero-padded 'YYYY-MM-DD', so plain string comparison orders them.
const within = (dateStr, from, to) => dateStr >= from && dateStr <= to;

// Money between two dates, inclusive. `hasEntries` counts every sale and
// expense (pending ones too) but not harvests: this measures money, and the
// change line says "No sales or expenses" when there was none to compare with.
export function netForRange(sales, expenses, from, to) {
  const inRange = (record) => within(record.date, from, to);
  const rangeSales = sales.filter(inRange);
  const rangeExpenses = expenses.filter(inRange);
  const { revenue, costs, net } = totals(rangeSales, rangeExpenses);
  return { revenue, costs, net, hasEntries: rangeSales.length + rangeExpenses.length > 0 };
}

const yearOf = (dateStr) => Number(dateStr.slice(0, 4));
const daysBetween = (a, b) => {
  const toUtc = (d) => Date.UTC(...d.split('-').map((n, i) => (i === 1 ? n - 1 : Number(n))));
  return Math.round((toUtc(b) - toUtc(a)) / 86400000);
};

// What the selected period is compared with, and the words for it ("at this
// point last month"), which finish a sentence that starts "₱500.00 more than".
//
// The current period is only part-way through, so it is compared like for
// like: Dec 1–4 against Nov 1–4, not against all of November, which would
// make every month start with a loss. A period that is over (or not yet
// started) is compared with the whole period before it.
//
// Year rule: a month is named with its year only when that isn't the selected
// period's year, so "in October" stays short but a January compared with the
// December before it can't be misread.
export function comparisonRange(g, value, today) {
  const selected = periodRange(g, value);
  const previous = periodRange(g, stepPeriod(g, value, -1));
  const isCurrent = value === periodValueOf(today, g);

  // How far into the period we are, then the same distance into the previous one.
  let { to } = previous;
  if (isCurrent) {
    if (g === 'yearly') {
      // Same month and day; 29 February has no twin in a common year, so it
      // falls back to the 28th. (Counting days would overshoot in a leap year.)
      to = `${yearOf(previous.from)}-${today.slice(5) === '02-29' ? '02-28' : today.slice(5)}`;
    } else {
      // Capped at the previous period's last day: 30 March has no 30 February.
      const reached = addDays(previous.from, daysBetween(selected.from, today));
      to = reached < previous.to ? reached : previous.to;
    }
  }
  const { from } = previous;
  return { from, to, phrase: comparisonPhrase(g, { from, isCurrent, whole: to === previous.to, today, selectedYear: yearOf(selected.from) }) };
}

const LAST = { weekly: 'last week', monthly: 'last month', yearly: 'last year' };

function comparisonPhrase(g, { from, isCurrent, whole, today, selectedYear }) {
  if (g === 'daily') return from === addDays(today, -1) ? 'yesterday' : 'the day before';
  // On a period's last days the stretch has grown to all of the last one, so
  // "at this point" has nothing left to say.
  if (isCurrent) return whole ? LAST[g] : `at this point ${LAST[g]}`;
  if (g === 'weekly') return 'the week before';
  if (g === 'yearly') return `in ${yearOf(from)}`;
  const { monthLong, monthLongYear } = dateFormats;
  return `in ${(yearOf(from) === selectedYear ? monthLong : monthLongYear).format(parseDateLocal(from))}`;
}

// The change line's number: the selected period so far, minus the comparison stretch.
export function changeFor({ sales, expenses }, g, value, today) {
  const comparison = comparisonRange(g, value, today);
  const selected = periodRange(g, value);
  // "So far": stop at today, so a half-finished month isn't padded with days that haven't happened.
  const selectedTo = value === periodValueOf(today, g) ? today : selected.to;
  const now = netForRange(sales, expenses, selected.from, selectedTo);
  const before = netForRange(sales, expenses, comparison.from, comparison.to);
  return { delta: now.net - before.net, phrase: comparison.phrase, hasEntries: before.hasEntries };
}

// Money as it's shown, to the centavo: −₱0.001 reads ₱0.00, so it mustn't be
// called a loss, and a change that small mustn't be called a rise.
const centavos = (amount) => Math.round(amount * 100);

// The result as a sentence in three parts, so the figure can be drawn big in
// the middle of it: "You made" ₱53,344.67 "profit this month.", or "You
// lost" ₱7,080.00 "this month.". The figure never has a minus sign, because
// "lost" already says it. `phrase` is the period in words (periodPhrase).
export function resultSentence(net, phrase) {
  const made = centavos(net) >= 0;
  return {
    made,
    value: Math.abs(centavos(net)) / 100,
    before: made ? 'You made' : 'You lost',
    after: `${made ? 'profit ' : ''}${phrase}.`,
  };
}

// The change line's words, and `direction` ('up', 'down', or null when
// nothing rose or fell) for the arrow beside them. `made` is the sentence's
// own verdict: beside "You lost", "₱2,000 more" would read as losing more, so
// a loss is called better or worse instead. It's passed in rather than worked
// out here because the sentence counts the whole period while this compares
// only as far as today; with an entry dated ahead the two could disagree, and
// the words have to follow what's written above them.
export function changeText({ delta, phrase, hasEntries }, made) {
  // "No sales … at this point last month" would mean on that one day.
  if (!hasEntries) return { text: `No sales or expenses ${phrase.replace(/^at this point/, 'by this point')}`, direction: null };
  if (centavos(delta) === 0) return { text: `Same as ${phrase}`, direction: null };
  const up = delta > 0;
  const word = made ? (up ? 'more' : 'less') : up ? 'better' : 'worse';
  return { text: `${formatCurrency(Math.abs(delta))} ${word} than ${phrase}`, direction: up ? 'up' : 'down' };
}

// Utang is all-time, not per period: money owed stays owed whichever month is selected.
export function unpaidSummary(sales) {
  const pending = sales.filter((s) => !isPaid(s));
  return { total: sum(pending, saleTotal), count: pending.length };
}

export function allTimeProfit(sales, expenses) {
  const { net } = totals(sales, expenses);
  return net;
}
