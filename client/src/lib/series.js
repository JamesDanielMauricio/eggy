// The profit chart's data: per-period revenue / costs / net, the sliding window
// of periods it shows, and the y-axis scale. Pure functions, no UI.
import { isPaid, expenseTotal } from './catalog.js';
import { periodShortName } from './labels.js';
import { periodValueOf, stepPeriod } from './periods.js';
import { saleTotal } from './salePricing.js';

// How many periods the chart shows at once, per granularity.
export const WINDOW_SIZE = { daily: 7, weekly: 12, monthly: 12, yearly: 6 };

// The `count` periods ending at `endValue`, oldest first. Records are bucketed
// in a single pass (one Map lookup each) instead of filtering every record once
// per period, so the cost grows with the ledger, not ledger x window.
export function periodSeries(sales, expenses, g, endValue, count) {
  const buckets = new Map();
  for (let i = count - 1; i >= 0; i--) {
    const value = stepPeriod(g, endValue, -i);
    buckets.set(value, { value, label: periodShortName(g, value), revenue: 0, costs: 0, net: 0 });
  }
  for (const sale of sales) {
    // Pending (utang) sales are money not yet received, so they are not revenue.
    if (!isPaid(sale)) continue;
    const bucket = buckets.get(periodValueOf(sale.date, g));
    if (bucket) bucket.revenue += saleTotal(sale);
  }
  for (const expense of expenses) {
    const bucket = buckets.get(periodValueOf(expense.date, g));
    if (bucket) bucket.costs += expenseTotal(expense);
  }
  const series = [...buckets.values()];
  for (const p of series) p.net = p.revenue - p.costs;
  return series;
}

// How many periods the window holds: a full WINDOW_SIZE, shortened so it never
// reaches back before the first entry (empty history would only add blank
// bars). Never less than 1: with no entries, or a first entry later than the
// window end, the window is just its end period.
export function windowCount(g, windowEnd, firstValue) {
  const size = WINDOW_SIZE[g];
  if (firstValue == null || firstValue > windowEnd) return 1;
  let count = 1;
  let value = windowEnd;
  // Period values are zero-padded, so `>=` compares them chronologically.
  while (count < size) {
    value = stepPeriod(g, value, -1);
    if (value < firstValue) break;
    count++;
  }
  return count;
}

// Where the window should end after the user selects `selected`: move it only
// as far as needed to bring the selection into view.
export function nextWindowEnd(g, windowEnd, selected, firstValue, currentValue) {
  const span = WINDOW_SIZE[g] - 1;
  const fullStart = stepPeriod(g, windowEnd, -span);
  const start = firstValue != null && firstValue > fullStart ? firstValue : fullStart;
  if (selected > windowEnd) return selected; // after: window ends on it
  if (selected >= start) return windowEnd; // inside: nothing to do
  // Before: the window starts on the selection, but must not run past "now".
  const end = stepPeriod(g, selected, span);
  return end < currentValue ? end : currentValue;
}

// The earliest period holding any sale, expense or harvest, or null for an
// empty ledger. Capped at the current period so a future-dated entry cannot
// push the window start beyond the end.
export function firstPeriodValue(ledger, g, currentValue) {
  let earliest = null;
  for (const list of [ledger.sales, ledger.expenses, ledger.harvests]) {
    for (const record of list) {
      // 'YYYY-MM-DD' strings sort chronologically, so compare days before converting.
      if (earliest === null || record.date < earliest) earliest = record.date;
    }
  }
  if (earliest === null) return null;
  const value = periodValueOf(earliest, g);
  return value < currentValue ? value : currentValue;
}

// Y-axis scale: zero is always included, and the step comes from the 1 / 2 /
// 2.5 / 5 x 10^n ladder (the round numbers people read easily). We take the
// smallest step that fits the data in at most three intervals.
export function chartScale(nets) {
  const hi = Math.max(0, ...nets);
  const lo = Math.min(0, ...nets);
  if (hi === 0 && lo === 0) return { ticks: [0], min: 0, max: 1 }; // nothing to scale
  // Start the ladder at the power of ten just under the ideal step, so the
  // first rung that fits is the tightest one.
  let power = 10 ** Math.floor(Math.log10((hi - lo) / 3));
  let step;
  search: for (;;) {
    for (const mantissa of [1, 2, 2.5, 5]) {
      step = mantissa * power;
      if (Math.ceil(hi / step) - Math.floor(lo / step) <= 3) break search;
    }
    power *= 10;
  }
  const first = Math.floor(lo / step);
  const last = Math.ceil(hi / step);
  const ticks = [];
  // `+ 0` turns -0 into 0 (deepEqual and string formatting both tell them
  // apart); toFixed trims float noise such as 0.1 * 3 = 0.30000000000000004.
  for (let i = first; i <= last; i++) ticks.push(Number((i * step).toFixed(10)) + 0);
  return { ticks, min: ticks[0], max: ticks[ticks.length - 1] };
}
