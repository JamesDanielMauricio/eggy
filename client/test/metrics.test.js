import assert from 'node:assert/strict';
import { test } from 'node:test';
import { METRICS, METRIC_LABELS, harvestTotals, metricFigure } from '../src/lib/metrics.js';

const summary = { revenue: 2400, costs: 9480, net: -7080, eggsSold: 300, avgPricePerEgg: 8 };
const harvest = { harvested: 1900, rejected: 30, count: 2, average: 950 };
const phrase = 'in December';
const lines = (figure) => figure.lines.map((line) => line.text);

test('the four tabs, in the order the owner reads them', () => {
  assert.deepEqual(METRICS, ['profit', 'sales', 'costs', 'harvest']);
  assert.deepEqual(METRIC_LABELS, { profit: 'Profit', sales: 'Sales', costs: 'Costs', harvest: 'Harvest' });
});

test('harvestTotals adds up a period of harvests', () => {
  assert.deepEqual(harvestTotals([]), { harvested: 0, rejected: 0, count: 0, average: null });
  assert.deepEqual(
    harvestTotals([{ harvested: 1000, rejected: 20 }, { harvested: 900, rejected: 10 }]),
    { harvested: 1900, rejected: 30, count: 2, average: 950 },
  );
});

test('Profit shows the net in pesos; the change pill is drawn apart from the lines', () => {
  const figure = metricFigure('profit', { summary, harvest, topCost: null, change: null, phrase });
  assert.equal(figure.value, -7080);
  assert.equal(figure.format, 'currency');
  assert.equal(figure.label, 'Net profit');
  assert.deepEqual(figure.lines, []);
});

test('Sales shows revenue, eggs sold and the price per egg', () => {
  const figure = metricFigure('sales', { summary, harvest, topCost: null, change: null, phrase });
  assert.equal(figure.value, 2400);
  assert.equal(figure.format, 'currency');
  assert.equal(figure.label, 'Revenue');
  assert.deepEqual(lines(figure), ['300 eggs sold', '₱8.00 per egg']);
});

test('Sales with nothing sold says so for the period', () => {
  const empty = { ...summary, revenue: 0, eggsSold: 0, avgPricePerEgg: null };
  assert.deepEqual(lines(metricFigure('sales', { summary: empty, harvest, topCost: null, change: null, phrase })), ['No paid sales in December']);
});

test('Costs shows the total and where most of it went', () => {
  const figure = metricFigure('costs', { summary, harvest, topCost: { name: 'Feeds', value: 1580 }, change: null, phrase });
  assert.equal(figure.value, 9480);
  assert.equal(figure.format, 'currency');
  assert.equal(figure.label, 'Costs');
  assert.deepEqual(lines(figure), ['Most on Feeds: ₱1,580.00']);
  assert.deepEqual(lines(metricFigure('costs', { summary: { ...summary, costs: 0 }, harvest, topCost: null, change: null, phrase })), ['No costs in December']);
});

test('Harvest is a count of eggs, never pesos', () => {
  const figure = metricFigure('harvest', { summary, harvest, topCost: null, change: null, phrase });
  assert.equal(figure.value, 1900);
  assert.equal(figure.format, 'count');
  assert.equal(figure.label, 'Eggs harvested');
  assert.deepEqual(lines(figure), ['30 rejected', '950 eggs per harvest']);
});

test('Harvest with no harvests shows 0, never NaN', () => {
  const none = harvestTotals([]);
  const figure = metricFigure('harvest', { summary, harvest: none, topCost: null, change: null, phrase });
  assert.equal(figure.value, 0);
  assert.deepEqual(lines(figure), ['No harvests in December']);
});
