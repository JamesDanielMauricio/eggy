// Display strings for periods and dates: boards, cards, forms and messages all
// read their wording from here, so a period is named the same way everywhere.
//
// Formatters are built once at module level (see format.js for why).
import { formatMonthDay, parseDateLocal } from './format.js';
import { addDays, isoWeekValueToMonday, periodRange, periodValueOf } from './periods.js';

const EN_DASH = '–';

const weekdayShortMonthDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const weekdayShortFull = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const weekdayLongFull = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const monthLongDay = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const monthLongYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const monthDayYear = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
});

const monthLong = new Intl.DateTimeFormat('en-US', { month: 'long' });

// What the comparison wording in summary.js needs ("October", "December
// 2025"). Shared from here so that file builds no Intl objects.
export const dateFormats = { monthLong, monthLongYear };

const yearOf = (dateStr) => Number(dateStr.slice(0, 4));
const isSameYearAs = (dateStr, today) => yearOf(dateStr) === yearOf(today);

// Weekly ranges are written by hand rather than with Intl's formatRange,
// which separates the dates with thin spaces ("Nov 23 – 29"). Building them
// from pieces gives the tight "Nov 23–29" the design calls for.
// Year rule: with a `today`, a range across New Year shows both years to be
// unambiguous; without one (short names) no year is ever shown, so it reads
// "Dec 29–Jan 4". Otherwise the year is only shown when it differs from
// today's.
function weekRange(value, today) {
  const { from, to } = periodRange('weekly', value);
  const start = parseDateLocal(from);
  const end = parseDateLocal(to);
  if (today && start.getFullYear() !== end.getFullYear()) {
    return `${monthDayYear.format(start)}${EN_DASH}${monthDayYear.format(end)}`;
  }
  const sameMonth = start.getMonth() === end.getMonth();
  const endText = sameMonth ? String(end.getDate()) : formatMonthDay(end);
  const suffix = today && !isSameYearAs(from, today) ? `, ${start.getFullYear()}` : '';
  return `${formatMonthDay(start)}${EN_DASH}${endText}${suffix}`;
}

// A day with its weekday ("Wed, Dec 2"), plus the year when it isn't this year.
function shortDay(dateStr, today) {
  const fmt = isSameYearAs(dateStr, today) ? weekdayShortMonthDay : weekdayShortFull;
  return fmt.format(parseDateLocal(dateStr));
}

// The period as its board is named: "Today", "This week", "Nov 23–29", "December 2026".
export function periodName(g, value, today) {
  switch (g) {
    case 'daily':
      if (value === today) return 'Today';
      if (value === addDays(today, -1)) return 'Yesterday';
      return shortDay(value, today);
    case 'weekly':
      return value === periodValueOf(today, 'weekly') ? 'This week' : weekRange(value, today);
    case 'monthly':
      return monthLongYear.format(parseDateLocal(`${value}-01`));
    default:
      return value;
  }
}

// Fully spelled-out name, always with the year, for screen readers.
export function periodLongName(g, value) {
  switch (g) {
    case 'daily':
      return weekdayLongFull.format(parseDateLocal(value));
    case 'weekly':
      return `Week of ${monthLongDay.format(parseDateLocal(isoWeekValueToMonday(value)))}`;
    case 'monthly':
      return monthLongYear.format(parseDateLocal(`${value}-01`));
    default:
      return value;
  }
}

// The period in words, to finish a sentence: "You made ₱500.00 profit this
// month.", "No expenses in the week of Nov 23".
// The weekly phrase names the week's Monday and adds the year only when that
// Monday falls outside this year.
export function periodPhrase(g, value, today) {
  switch (g) {
    case 'daily':
      if (value === today) return 'today';
      if (value === addDays(today, -1)) return 'yesterday';
      return `on ${shortDay(value, today)}`;
    case 'weekly': {
      if (value === periodValueOf(today, 'weekly')) return 'this week';
      const monday = isoWeekValueToMonday(value);
      const date = parseDateLocal(monday);
      return `in the week of ${isSameYearAs(monday, today) ? formatMonthDay(date) : monthDayYear.format(date)}`;
    }
    case 'monthly':
      if (value === periodValueOf(today, 'monthly')) return 'this month';
      return `in ${monthLongYear.format(parseDateLocal(`${value}-01`))}`;
    default:
      return value === periodValueOf(today, 'yearly') ? 'this year' : `in ${value}`;
  }
}

// The date of an opened record: always with the year, since it stands alone.
export function entryDate(dateStr) {
  return weekdayShortFull.format(parseDateLocal(dateStr));
}

// When an opened record was added, from an ISO timestamp, in the viewer's local
// time. Node's ICU puts a narrow no-break space (U+202F) before AM/PM; it is
// swapped for a plain space so the text matches what people type and copy.
export function formatDateTime(iso) {
  return dateTime.format(new Date(iso)).replace(/ /g, ' ');
}
