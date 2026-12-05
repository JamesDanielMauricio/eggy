// Only the size (or the item) carries over to a new entry. Its price never
// does: each sale's and expense's price is typed.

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

export function lastExpenseDefaults(expenses) {
  return { item: latest(expenses)?.item ?? 'Feeds' };
}
