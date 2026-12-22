// One row per ledger entry: its title, its figures and the words it can be
// found by. The cards on a board and in the search are drawn from these.
// No UI in here, so it can be tested with plain `node --test`.
import { expenseTotal, isPaid } from './catalog.js';
import { formatCount, formatCurrency, formatEggs, formatSigned, formatTrays } from './format.js';
import { saleTotal } from './salePricing.js';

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
