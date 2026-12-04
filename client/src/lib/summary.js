// Period totals for the balance card and the "change pill" ("▲ ₱5,120.00 vs
// Nov"). Pure functions: the screens pass records in and get plain numbers
// and strings back, so none of this needs a browser to test.
import { expenseTotal, isPaid } from './catalog.js';
import { formatCurrency, formatMonthDay, formatMonthYear, parseDateLocal } from './format.js';
import { dateFormats } from './labels.js';
import { addDays, isInSelectedPeriod, periodRange, periodValueOf, stepPeriod } from './periods.js';
import { saleTotal } from './salePricing.js';

const EN_DASH = '–';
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
// pill says "No entries" when there was none to compare with.
export function netForRange(sales, expenses, from, to) {
  const inRange = (record) => within(record.date, from, to);
  const rangeSales = sales.filter(inRange);
  const rangeExpenses = expenses.filter(inRange);
  const { revenue, costs, net } = totals(rangeSales, rangeExpenses);
  return { revenue, costs, net, hasEntries: rangeSales.length + rangeExpenses.length > 0 };
}

const yearOf = (dateStr) => Number(dateStr.slice(0, 4));
const dayOfMonth = (dateStr) => Number(dateStr.slice(8));
const sameMonth = (a, b) => a.slice(0, 7) === b.slice(0, 7);
const daysBetween = (a, b) => {
  const toUtc = (d) => Date.UTC(...d.split('-').map((n, i) => (i === 1 ? n - 1 : Number(n))));
  return Math.round((toUtc(b) - toUtc(a)) / 86400000);
};

// "Nov 1–4" / "Jan 1–Dec 4, 2025", or a single date. `suffix` is ", YYYY" or "".
function shortRange(from, to, suffix) {
  if (from === to) return `${formatMonthDay(parseDateLocal(from))}${suffix}`;
  const end = sameMonth(from, to) ? String(dayOfMonth(to)) : formatMonthDay(parseDateLocal(to));
  return `${formatMonthDay(parseDateLocal(from))}${EN_DASH}${end}${suffix}`;
}

// "November 1 to 4" / "January 1 to December 4, 2025", or a single date.
function spokenRange(from, to, suffix) {
  const { monthLongDayOnly } = dateFormats;
  if (from === to) return `${monthLongDayOnly.format(parseDateLocal(from))}${suffix}`;
  const end = sameMonth(from, to) ? String(dayOfMonth(to)) : monthLongDayOnly.format(parseDateLocal(to));
  return `${monthLongDayOnly.format(parseDateLocal(from))} to ${end}${suffix}`;
}

// What the selected period is compared with, and the words for it.
//
// The current period is only part-way through, so it is compared like for
// like: Dec 1–4 against Nov 1–4, not against all of November, which would
// make every month start with a loss. A period that is over (or not yet
// started) is compared with the whole period before it.
//
// Year rule: a label gains ", YYYY" only when the compared stretch starts in
// a different calendar year from the selected period, so "week of Dec 22"
// stays short but a comparison that crosses New Year can't be misread.
export function comparisonRange(g, value, today) {
  const selected = periodRange(g, value);
  const previous = periodRange(g, stepPeriod(g, value, -1));
  const isCurrent = value === periodValueOf(today, g);
  const selectedYear = yearOf(selected.from);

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
  const suffix = yearOf(from) === selectedYear ? '' : `, ${yearOf(from)}`;
  const range = { from, to };
  const words = (label, phrase, spoken) => ({ ...range, label, phrase, spoken });

  switch (g) {
    case 'daily': {
      if (from === addDays(today, -1)) return words('yesterday', 'yesterday', 'yesterday');
      const same = !suffix;
      const label = (same ? dateFormats.weekdayShortMonthDay : dateFormats.weekdayShortFull).format(parseDateLocal(from));
      const spoken = (same ? dateFormats.weekdayLongMonthDay : dateFormats.weekdayLongFull).format(parseDateLocal(from));
      return words(label, `on ${label}`, spoken);
    }
    case 'weekly': {
      if (!isCurrent) {
        const monday = `${formatMonthDay(parseDateLocal(from))}${suffix}`;
        const spokenMonday = `${dateFormats.monthLongDayOnly.format(parseDateLocal(from))}${suffix}`;
        return words(`week of ${monday}`, `in the week of ${monday}`, `the week of ${spokenMonday}`);
      }
      // On the week's last day the stretch is the whole of last week, which
      // reads better as "last week" than "Mon–Sun last week".
      if (to === previous.to) return words('last week', 'last week', 'last week');
      const { weekdayShort, weekdayLong } = dateFormats;
      const start = parseDateLocal(from);
      const end = parseDateLocal(to);
      const label = from === to
        ? `${weekdayShort.format(start)} last week`
        : `${weekdayShort.format(start)}${EN_DASH}${weekdayShort.format(end)} last week`;
      const spoken = from === to
        ? `${weekdayLong.format(start)} last week`
        : `${weekdayLong.format(start)} to ${weekdayLong.format(end)} last week`;
      return words(label, label, spoken);
    }
    case 'monthly': {
      if (isCurrent) {
        const label = shortRange(from, to, suffix);
        return words(label, `${from === to ? 'on' : 'in'} ${label}`, spokenRange(from, to, suffix));
      }
      const date = parseDateLocal(from);
      // Without a year the month stands alone ("Oct"); with one it reads "Dec 2025".
      const label = suffix ? formatMonthYear(date) : dateFormats.monthShort.format(date);
      return words(label, `in ${label}`, dateFormats.monthLongYear.format(date));
    }
    default: {
      if (!isCurrent) return words(String(yearOf(from)), `in ${yearOf(from)}`, String(yearOf(from)));
      // A year is always a different year from the one selected, so the suffix is always present.
      const label = shortRange(from, to, suffix);
      return words(label, `${from === to ? 'on' : 'in'} ${label}`, spokenRange(from, to, suffix));
    }
  }
}

// The pill's number: the selected period so far, minus the comparison stretch.
export function changeFor({ sales, expenses }, g, value, today) {
  const comparison = comparisonRange(g, value, today);
  const selected = periodRange(g, value);
  // "So far": stop at today, so a half-finished month isn't padded with days that haven't happened.
  const selectedTo = value === periodValueOf(today, g) ? today : selected.to;
  const now = netForRange(sales, expenses, selected.from, selectedTo);
  const before = netForRange(sales, expenses, comparison.from, comparison.to);
  return {
    delta: now.net - before.net,
    label: comparison.label,
    phrase: comparison.phrase,
    spoken: comparison.spoken,
    hasEntries: before.hasEntries,
  };
}

// The pill's wording: `text` is what the pill shows, `spoken` what a screen
// reader hears instead, and `direction` ('up', 'down', or null when there is
// no rise or fall to show) picks the arrow icon the card draws beside the
// text. The arrow and the spoken words both carry the direction, so it never
// depends on colour alone. The arrow isn't part of `text`: a typed ▲ drew as
// a solid font triangle, out of place beside the app's line icons.
export function changeText({ delta, label, phrase, spoken, hasEntries }) {
  if (!hasEntries) {
    // `spoken` has no preposition ("October 2026"), so borrow the one from `phrase`.
    const preposition = /^(on|in) /.exec(phrase)?.[1];
    return { text: `No entries ${phrase}`, spoken: `No entries ${preposition ? `${preposition} ` : ''}${spoken}`, direction: null };
  }
  // Judged after rounding to centavos: a delta that would display as ₱0.00 must not
  // show an up arrow beside "₱0.00", which would claim a rise the number itself denies.
  if (Math.round(delta * 100) === 0) return { text: `Same as ${label}`, spoken: `Same as ${spoken}`, direction: null };
  const amount = formatCurrency(Math.abs(delta));
  return delta > 0
    ? { text: `${amount} vs ${label}`, spoken: `Up ${amount} compared with ${spoken}`, direction: 'up' }
    : { text: `${amount} vs ${label}`, spoken: `Down ${amount} compared with ${spoken}`, direction: 'down' };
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
