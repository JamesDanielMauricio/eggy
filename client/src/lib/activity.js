// The Records tab's data: one row per ledger entry, the filter chips and
// search, the totals line above a filtered list, and day groups with a net.
// No UI in here, so it can be tested with plain `node --test`.
import { expenseTotal, isPaid } from './catalog.js';
import { formatCount, formatCurrency, formatEggs, formatSigned, formatTrays } from './format.js';
import { dayLabel } from './labels.js';
import { saleTotal } from './salePricing.js';

export const FILTERS = ['all', 'sales', 'expenses', 'harvests', 'unpaid'];

const withNote = (text, note) => (note ? `${text} · ${note}` : text);

// What someone would say they bought. The stored names are a form's choices
// ("Fly Trap", "Others"), and "Bought others" isn't something anyone says.
const EXPENSE_TITLES = { 'Fly Trap': 'Bought fly traps', Others: 'Other expense' };

// Each entry's title says what happened, so a row reads on its own. The
// words people already search by don't all survive in it ("Others", "Fly
// Trap", a size straight before its trays), so `keywords` keeps the line
// they used to be in, only for the search to look through.
function saleEntry(sale) {
  const pending = !isPaid(sale);
  const amount = saleTotal(sale);
  const quantity = formatTrays(sale.quantity);
  return {
    key: `sale:${sale.id}`, kind: 'sale', id: sale.id, date: sale.date, createdAt: sale.createdAt,
    title: `Sold ${quantity} of ${sale.eggSize}`,
    subtitle: sale.description || null, // no note, no second line
    keywords: `${sale.eggSize} ${withNote(quantity, sale.description)}`,
    amount,
    // Utang has no sign: the money has not come in yet.
    amountText: pending ? formatCurrency(amount) : formatSigned(amount),
    tone: pending ? 'pending' : 'positive',
    pending,
    record: sale,
  };
}

function expenseEntry(expense) {
  const amount = expenseTotal(expense);
  const subtitle = withNote(`${formatCount(expense.quantity)} × ${formatCurrency(expense.price)}`, expense.description);
  return {
    key: `expense:${expense.id}`, kind: 'expense', id: expense.id, date: expense.date, createdAt: expense.createdAt,
    title: EXPENSE_TITLES[expense.item] ?? `Bought ${expense.item.toLowerCase()}`,
    subtitle,
    keywords: `${expense.item} ${subtitle}`,
    amount,
    amountText: formatCurrency(-amount),
    tone: 'label',
    pending: false,
    record: expense,
  };
}

const goodEggs = (harvest) => harvest.harvested - harvest.rejected;

function harvestEntry(harvest) {
  const subtitle = `${formatCount(goodEggs(harvest))} good · ${formatCount(harvest.rejected)} rejected`;
  return {
    key: `harvest:${harvest.id}`, kind: 'harvest', id: harvest.id, date: harvest.date, createdAt: harvest.createdAt,
    title: `Harvested ${formatEggs(harvest.harvested)}`,
    subtitle,
    keywords: `Harvest ${subtitle}`,
    amount: harvest.harvested,
    amountText: formatEggs(harvest.harvested),
    tone: 'secondary',
    pending: false,
    record: harvest,
  };
}

const ENTRY = { sale: saleEntry, expense: expenseEntry, harvest: harvestEntry };

// One record as its row.
export const entryOf = (kind, record) => ENTRY[kind](record);

// Newest date first. A backdated entry belongs to its own date, and within a
// day the most recently saved entry goes on top, so createdAt breaks ties.
// createdAt is always UTC ISO, so comparing the strings orders it correctly.
const byNewest = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export function activityEntries({ sales, expenses, harvests }) {
  return [...sales.map(saleEntry), ...expenses.map(expenseEntry), ...harvests.map(harvestEntry)].sort(byNewest);
}

export const KIND_OF_FILTER = { sales: 'sale', expenses: 'expense', harvests: 'harvest' };

export function filterActivity(entries, { filter, query }) {
  const needle = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (filter === 'unpaid' ? !entry.pending : KIND_OF_FILTER[filter] && entry.kind !== KIND_OF_FILTER[filter]) return false;
    if (!needle) return true;
    return `${entry.title} ${entry.keywords}`.toLowerCase().includes(needle);
  });
}

const plural = (n, one, many = `${one}s`) => `${formatCount(n)} ${n === 1 ? one : many}`;
const sum = (entries) => entries.reduce((total, entry) => total + entry.amount, 0);

// The line above a filtered list; its figures cover exactly the rows passed in.
// An empty list gets null so the screen's own empty-state message takes over.
export function activityTotals(entries, filter, hasQuery) {
  if (entries.length === 0) return null;
  if (filter === 'sales') {
    const paid = entries.filter((entry) => !entry.pending);
    const owed = entries.filter((entry) => entry.pending);
    // Paid and unpaid stay apart so the two parts add up to the rows shown.
    const parts = [plural(entries.length, 'sale')];
    if (paid.length) parts.push(`${formatCurrency(sum(paid))} paid`);
    if (owed.length) parts.push(`${formatCurrency(sum(owed))} unpaid`);
    return parts.join(' · ');
  }
  if (filter === 'unpaid') return `${formatCount(entries.length)} unpaid · ${formatCurrency(sum(entries))} owed`;
  if (filter === 'expenses') return `${plural(entries.length, 'expense')} · ${formatCurrency(sum(entries))}`;
  if (filter === 'harvests') {
    const good = entries.reduce((total, entry) => total + goodEggs(entry.record), 0);
    return `${plural(entries.length, 'harvest')} · ${formatCount(good)} good eggs`;
  }
  return hasQuery ? plural(entries.length, 'result') : null;
}

// Money in minus money out for one date. Utang is left out: it is not revenue
// until it is paid, so counting it would disagree with Home's profit.
// A day with neither a paid sale nor an expense has no net (null, not 0).
function dayNets(entries) {
  const nets = new Map();
  for (const entry of entries) {
    if (entry.kind === 'harvest' || entry.pending) continue;
    nets.set(entry.date, (nets.get(entry.date) ?? 0) + (entry.kind === 'sale' ? entry.amount : -entry.amount));
  }
  return nets;
}

export function groupByDay(entries, { today, limit }) {
  // Nets come from every entry before paging, so a day split across pages
  // shows the same net whether or not all its rows are loaded yet.
  const nets = dayNets(entries);
  const shown = entries.slice(0, limit);
  const groups = [];
  for (const entry of shown) {
    let group = groups[groups.length - 1];
    if (!group || group.date !== entry.date) {
      group = { date: entry.date, label: dayLabel(entry.date, today), net: nets.get(entry.date) ?? null, entries: [] };
      groups.push(group);
    }
    group.entries.push(entry);
  }
  return { groups, hasMore: entries.length > shown.length };
}
