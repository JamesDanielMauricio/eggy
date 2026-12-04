// The farm's fixed vocabulary — egg sizes and expense items — plus the small
// rules about them that more than one screen needs. Kept in one place so a
// new size or item is a one-line change rather than a hunt through the UI.
import { TRAY_SIZE } from './salePricing.js';

// Smallest to largest; Reject (cracked or unsellable) goes last.
export const EGG_SIZES = ['Extra Small', 'Small', 'Medium', 'Large', 'Extra Large', 'Jumbo', 'Reject'];
export const SIZE_SHORT = {
  'Extra Small': 'XS', Small: 'S', Medium: 'M', Large: 'L', 'Extra Large': 'XL', Jumbo: 'Jumbo', Reject: 'Reject',
};

// The full names are what the database stores; the short ones are display only.
export const EXPENSE_ITEMS = ['Feeds', 'Fly Trap', 'Medicines/Vitamins', 'Others'];
export const ITEM_SHORT = {
  Feeds: 'Feeds', 'Fly Trap': 'Fly trap', 'Medicines/Vitamins': 'Meds', Others: 'Others',
};

export const expenseTotal = (expense) => expense.quantity * expense.price;

// Blank fields default to 0 (a partial "3 trays, no loose pcs" entry is
// normal), but a genuinely invalid number (negative, non-integer) returns
// null so the caller can reject it instead of silently treating it as 0.
export function trayPcsToTotal(trays, pcs) {
  const t = trays === '' ? 0 : Number(trays);
  const p = pcs === '' ? 0 : Number(pcs);
  if (!Number.isInteger(t) || t < 0 || !Number.isInteger(p) || p < 0) return null;
  return t * TRAY_SIZE + p;
}

// Only a pending sale is unpaid (utang); everything else counts as paid.
export const isPaid = (sale) => sale.status !== 'pending';
