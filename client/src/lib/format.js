// Display formatting shared by the board, its cards and the forms.
//
// Every formatter is built once and reused. `n.toLocaleString('en-US', opts)`
// quietly constructs a brand-new Intl.NumberFormat on every call — measured
// at ~21µs per call versus ~0.5µs for a cached one (toLocaleDateString: ~43µs
// vs ~1.3µs). A board writes several values per card and a search looks
// through every card, so on a phone the difference is easy to feel.
import { TRAY_SIZE } from './salePricing.js';

const CURRENCY = '₱';
const MINUS = '−';

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const monthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const monthDayYear = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const monthYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

export function formatCurrency(amount) {
  // Round to cents before picking the sign, so a sum that lands on -0.004
  // reads ₱0.00, not −₱0.00.
  // The sign is the true minus (U+2212), which lines up with the + sign
  // and is as wide as it, unlike the narrower hyphen.
  const cents = Math.round((amount || 0) * 100);
  return `${cents < 0 ? MINUS : ''}${CURRENCY}${money.format(Math.abs(cents) / 100)}`;
}

// A money field's text as it reads while the field isn't being typed in:
// grouped in thousands with two decimals, the way formatCurrency writes
// money ("1580" reads "1,580.00"), minus the ₱, which the field draws
// itself. Only a plain amount is rewritten (digits, at most one point and at
// most two decimals). Anything else, such as "12.345" or a stray letter,
// comes back exactly as typed, so the field never shows a different number
// from the one Save will check and send. The pesos are grouped from the
// digits themselves (as a BigInt, never a float), so no digit of a long
// amount can change on the way.
export function formatAmountInput(text) {
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(text);
  if (!match || !/\d/.test(text)) return text;
  return `${whole.format(BigInt(match[1] || '0'))}.${(match[2] ?? '').padEnd(2, '0')}`;
}

// Money in a ledger row: income reads +, costs read −, and an amount that
// rounds to nothing carries neither.
export function formatSigned(amount) {
  const text = formatCurrency(amount);
  return Math.round((amount || 0) * 100) > 0 ? `+${text}` : text;
}

export function formatEggs(n) {
  return `${formatCount(n)} ${Math.round(n || 0) === 1 ? 'egg' : 'eggs'}`;
}

export function formatCount(value) {
  // `+ 0` turns -0 into 0; Intl prints negative zero as "-0".
  return whole.format(Math.round(value || 0) + 0);
}

// "10 trays", "11 trays + 1 pc", "12 pcs" — how the farm actually counts.
export function formatTrays(eggs) {
  const trays = Math.floor(eggs / TRAY_SIZE);
  const pcs = eggs % TRAY_SIZE;
  const trayPart = trays ? `${whole.format(trays)} tray${trays === 1 ? '' : 's'}` : '';
  const pcsPart = pcs ? `${pcs} pc${pcs === 1 ? '' : 's'}` : '';
  if (trayPart && pcsPart) return `${trayPart} + ${pcsPart}`;
  return trayPart || pcsPart || '0 pcs';
}

// 'YYYY-MM-DD' (the API's date shape) as a local-midnight Date. `new
// Date('2026-11-19')` would parse as UTC midnight instead, which lands on
// the previous day anywhere west of Greenwich.
export function parseDateLocal(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(dateStr) {
  return monthDayYear.format(parseDateLocal(dateStr));
}

export const formatMonthDay = (date) => monthDay.format(date);
export const formatMonthYear = (date) => monthYear.format(date);

// A part's share of a whole as a whole percentage. A category that exists
// but rounds to nothing reads "<1%", so it isn't mistaken for "none".
export function formatShare(share) {
  if (share > 0 && share < 0.005) return '<1%';
  return `${Math.round(share * 100)}%`;
}
