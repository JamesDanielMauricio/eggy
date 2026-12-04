import { salePrices, saleTotal } from './salePricing.js';

// "Latest" means the most recently SAVED entry (createdAt), not the latest entry
// date. A backdated entry (recording last week's sale today) is still what the
// owner was just doing, so it should shape the next form's defaults. createdAt is
// always a UTC ISO string, so plain string comparison orders it correctly.
function latest(records) {
  return records.reduce((best, record) => (!best || record.createdAt > best.createdAt ? record : best), null);
}

export function lastSaleDefaults(sales) {
  return { eggSize: latest(sales)?.eggSize ?? 'Medium' };
}

// Per tray is derived through salePrices (the same path the Edit form uses), so a
// carried-over price rounds exactly like the one shown when that sale is edited.
// toFixed(2) turns the total into the string form salePrices expects.
export function lastPerTray(sales, size) {
  const sale = latest(sales.filter((s) => s.eggSize === size));
  if (!sale) return '';
  return salePrices({ basis: 'existing', amount: saleTotal(sale).toFixed(2), quantity: sale.quantity }, sale.quantity).perTray;
}

export function lastExpenseDefaults(expenses) {
  return { item: latest(expenses)?.item ?? 'Feeds' };
}

// An expense's price is already stored per item, so no derivation is needed.
export function lastPerItem(expenses, item) {
  const expense = latest(expenses.filter((e) => e.item === item));
  return expense ? Number(expense.price).toFixed(2) : '';
}
