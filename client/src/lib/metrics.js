import { formatCount, formatCurrency, formatEggs } from './format.js';

// The Overview's tabs over the big number, in the order the owner reads
// them: is the farm making money, what came in, what went out, and what
// the hens laid.
export const METRICS = ['profit', 'sales', 'costs', 'harvest'];
export const METRIC_LABELS = { profit: 'Profit', sales: 'Sales', costs: 'Costs', harvest: 'Harvest' };

// A period's harvests added up. `average` is per harvest logged, and null
// (not 0 or NaN) when nothing was logged, so there's nothing to average.
export function harvestTotals(harvests) {
  let harvested = 0;
  let rejected = 0;
  for (const h of harvests) {
    harvested += h.harvested;
    rejected += h.rejected;
  }
  return { harvested, rejected, count: harvests.length, average: harvests.length ? harvested / harvests.length : null };
}

// What one tab shows for the selected period: the big number, whether it's
// pesos or a count of eggs, what to call it, and the lines under it.
// `summary` is periodSummary(), `harvest` is harvestTotals(), `topCost` the
// largest cost category ({ name, value } or null) and `phrase` the period
// in words ("in December"). The Profit tab's comparison with the period
// before is the change pill, which the card draws itself, so its lines
// stay empty here.
export function metricFigure(metric, { summary, harvest, topCost, phrase }) {
  switch (metric) {
    case 'sales':
      return {
        value: summary.revenue,
        format: 'currency',
        label: 'Revenue',
        lines: summary.eggsSold
          ? [{ text: `${formatEggs(summary.eggsSold)} sold` }, { text: `${formatCurrency(summary.avgPricePerEgg)} per egg` }]
          // Revenue counts paid sales only, so a period of utang sales
          // still has none to show here: "paid" keeps the line true.
          : [{ text: `No paid sales ${phrase}` }],
      };
    case 'costs':
      return {
        value: summary.costs,
        format: 'currency',
        label: 'Costs',
        lines: topCost ? [{ text: `Most on ${topCost.name}: ${formatCurrency(topCost.value)}` }] : [{ text: `No costs ${phrase}` }],
      };
    case 'harvest':
      return {
        value: harvest.harvested,
        format: 'count',
        label: 'Eggs harvested',
        lines: harvest.count
          ? [{ text: `${formatCount(harvest.rejected)} rejected` }, { text: `${formatEggs(harvest.average)} per harvest` }]
          : [{ text: `No harvests ${phrase}` }],
      };
    default:
      return { value: summary.net, format: 'currency', label: 'Net profit', lines: [] };
  }
}
