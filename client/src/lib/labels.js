// Display strings for periods and dates: Home, the chart, Records' day
// headers and the details sheet all read their wording from here, so a
// period is named the same way everywhere.
//
// Formatters are built once at module level (see format.js for why).
import { formatMonthDay, formatMonthYear, parseDateLocal } from './format.js';
import { addDays, isoWeekValueToMonday, periodRange, periodValueOf } from './periods.js';

const EN_DASH = '–';

const weekdayShortMonthDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const weekdayShortFull = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const weekdayLongMonthDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const weekdayLongFull = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const monthLongDay = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const monthLongYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const monthDayYear = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const weekdayNarrow = new Intl.DateTimeFormat('en-US', { weekday: 'narrow' });
const weekdayShort = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const monthNarrow = new Intl.DateTimeFormat('en-US', { month: 'narrow' });
const monthShort = new Intl.DateTimeFormat('en-US', { month: 'short' });
const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
});

const monthLong = new Intl.DateTimeFormat('en-US', { month: 'long' });

// What the comparison wording in summary.js needs ("October", "December
// 2025"). Shared from here so that file builds no Intl objects.
export const dateFormats = { monthLong, monthLongYear };

// What one period is called: "Previous month", "Profit by month".
export const PERIOD_UNITS = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' };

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

// The period as the stepper names it: "Today", "This week", "Nov 23–29", "December 2026".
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

// Compact name for table rows and the chart popover. It takes no `today`, so
// it never adds a year to days or weeks; a week over New Year reads "Dec 29–Jan 4".
export function periodShortName(g, value) {
  switch (g) {
    case 'daily':
      return weekdayShortMonthDay.format(parseDateLocal(value));
    case 'weekly':
      return weekRange(value);
    case 'monthly':
      return formatMonthYear(parseDateLocal(`${value}-01`));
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

// What the chart's card says before there is anything to draw.
export function emptyChartText(g) {
  return `Your profit shows up here as bars, one for each ${PERIOD_UNITS[g]}, after your first sale or expense.`;
}

// Chart x-axis labels: short, because a bar is narrow. When the chart says
// its columns are `roomy`, days and months take three letters ("Fri", "Dec")
// instead of one: "T" could be Tuesday or Thursday, and "J" three months.
export function tickLabel(g, value, roomy = false) {
  switch (g) {
    case 'daily':
      return (roomy ? weekdayShort : weekdayNarrow).format(parseDateLocal(value));
    case 'weekly':
      return formatMonthDay(parseDateLocal(isoWeekValueToMonday(value)));
    case 'monthly':
      return (roomy ? monthShort : monthNarrow).format(parseDateLocal(`${value}-01`));
    default:
      return value;
  }
}

// Records' day headers: "Today", "Yesterday", "Wednesday, December 2".
export function dayLabel(dateStr, today) {
  if (dateStr === today) return 'Today';
  if (dateStr === addDays(today, -1)) return 'Yesterday';
  const fmt = isSameYearAs(dateStr, today) ? weekdayLongMonthDay : weekdayLongFull;
  return fmt.format(parseDateLocal(dateStr));
}

// The details sheet's Date row: always with the year, since it stands alone.
export function entryDate(dateStr) {
  return weekdayShortFull.format(parseDateLocal(dateStr));
}

// The details sheet's Added row, from an ISO timestamp, in the viewer's local
// time. Node's ICU puts a narrow no-break space (U+202F) before AM/PM; it is
// swapped for a plain space so the text matches what people type and copy.
export function formatDateTime(iso) {
  return dateTime.format(new Date(iso)).replace(/ /g, ' ');
}
