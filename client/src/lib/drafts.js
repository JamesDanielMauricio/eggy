// What a form holds while it's being filled in. A draft is plain data (the
// text in each field, as typed) and everything that decides something about it
// is a pure function here: how the prices are linked, what's wrong with it,
// what's sent to the server, and the card it's going to be. The form only
// draws it, and the board draws its card, from the same draft.
import { activityEntries } from './activity.js';
import { lastExpenseDefaults, lastSaleDefaults } from './carryOver.js';
import { trayPcsToTotal } from './catalog.js';
import { formatCount, formatCurrency, formatEggs, formatTrays } from './format.js';
import { TRAY_SIZE, salePrices, saleTotal } from './salePricing.js';

// A new sale starts on the last sale's size and a new expense on the last
// item, but their prices start empty: each one's price is typed.
export function newDraft(kind, { ledger, date, paid = true }) {
  if (kind === 'sale') {
    const { eggSize } = lastSaleDefaults(ledger.sales);
    return { kind, id: null, eggSize, trays: '', pcs: '', price: { basis: 'perEgg', amount: '' }, unit: 'perTray', paid, date, note: '' };
  }
  if (kind === 'expense') {
    const { item } = lastExpenseDefaults(ledger.expenses);
    return { kind, id: null, item, quantity: '1', perItem: '', total: '', unit: 'perItem', date, note: '' };
  }
  return { kind, id: null, harvestedTrays: '', harvestedPcs: '', rejectedTrays: '', rejectedPcs: '', date };
}

// A saved sale or expense, ready to change. (A harvest can't be changed.) The
// sale's own total is the price the others are worked out from, until one is
// typed, so opening and saving it changes nothing.
export function draftOf(kind, record) {
  const { id, date } = record;
  const note = record.description ?? '';
  if (kind === 'sale') {
    return {
      kind, id, eggSize: record.eggSize,
      trays: String(Math.floor(record.quantity / TRAY_SIZE)), pcs: String(record.quantity % TRAY_SIZE),
      price: { basis: 'existing', amount: saleTotal(record).toFixed(2), quantity: record.quantity },
      unit: 'perTray', paid: record.status !== 'pending', date, note,
    };
  }
  const perItem = record.price.toFixed(2);
  return { kind, id, item: record.item, quantity: String(record.quantity), perItem, total: (Number(perItem) * record.quantity).toFixed(2), unit: 'perItem', date, note };
}

// ---- The figures ----

// The sale's eggs, or null when a field holds something that isn't a whole
// number. Blank counts as 0, so "3 trays" needs no "0 loose eggs".
const eggsIn = (draft) => trayPcsToTotal(draft.trays, draft.pcs);
const saleFigures = (draft) => salePrices(draft.price, eggsIn(draft) ?? 0);

// A money field's number, or null when it holds nothing usable.
const amountOf = (text) => {
  const value = Number(text);
  return text !== '' && Number.isFinite(value) && value >= 0 ? value : null;
};
// The price of each thing bought as it will be kept, to the centavo, so that
// what's shown is what's saved. Null when there isn't one.
const eachOf = (draft) => {
  const price = amountOf(draft.perItem);
  return price === null ? null : Math.round(price * 100) / 100;
};
// A whole number above 0, else 0.
const countOf = (text) => (Number.isSafeInteger(Number(text)) && Number(text) > 0 ? Number(text) : 0);

// The text in the price box, for whichever price it's showing.
export const priceText = (draft) => (draft.kind === 'sale' ? saleFigures(draft) : draft)[draft.unit];

// Changing which price the box shows changes nothing else. The price typed
// last stays the one the others are worked out from.
export const withUnit = (draft, unit) => ({ ...draft, unit });

// Commas typed or pasted in ("1,580.00") are dropped as they arrive.
export function withPrice(draft, typed) {
  const text = typed.replaceAll(',', '');
  if (draft.kind === 'sale') return { ...draft, price: { basis: draft.unit, amount: text } };
  // An expense's two prices follow each other once there's something to work
  // with, and emptying one empties the other, so they never disagree.
  const other = draft.unit === 'perItem' ? 'total' : 'perItem';
  const next = { ...draft, [draft.unit]: text };
  const count = countOf(draft.quantity);
  if (text === '') next[other] = '';
  else if (amountOf(text) !== null && count > 0) next[other] = (other === 'total' ? amountOf(text) * count : amountOf(text) / count).toFixed(2);
  return next;
}

// A new quantity re-prices an expense's total from the price of each.
export function withQuantity(draft, quantity) {
  const count = countOf(quantity);
  const price = amountOf(draft.perItem);
  return { ...draft, quantity, total: price !== null && count > 0 ? (price * count).toFixed(2) : draft.total };
}

// The money that will be saved, or null while there isn't an amount yet. For
// an expense that's the price of each times how many, because that's what's
// kept: ₱1,000 for 3 is kept as 3 × ₱333.33.
export function draftAmount(draft) {
  if (draft.kind === 'sale') return amountOf(saleFigures(draft).total);
  if (draft.kind === 'expense') return eachOf(draft) === null ? null : Number((eachOf(draft) * countOf(draft.quantity)).toFixed(2));
  return null;
}

const UNIT_WORDS = { perTray: 'per tray', perEgg: 'per egg', total: 'in total', perItem: 'each' };

// The line that does the arithmetic: the prices not in the box, after the
// egg count, or a harvest's good eggs. Until there's a price, it says how
// the box works.
export function workedOut(draft) {
  const say = (unit, value) => `${formatCurrency(value)} ${UNIT_WORDS[unit]}`;
  if (draft.kind === 'harvest') {
    // Never negative, so there's no minus while the harvested count is still
    // being typed (Save refuses that case anyway).
    const good = Math.max(0, (trayPcsToTotal(draft.harvestedTrays, draft.harvestedPcs) ?? 0) - (trayPcsToTotal(draft.rejectedTrays, draft.rejectedPcs) ?? 0));
    return `Good eggs: ${formatCount(good)} (${formatTrays(good)})`;
  }
  if (draft.kind === 'expense') {
    const price = eachOf(draft);
    if (price === null) return 'Type one price and the other is worked out.';
    const total = draftAmount(draft);
    if (draft.unit === 'perItem') return say('total', total);
    return total === amountOf(draft.total) ? say('perItem', price) : `${say('perItem', price)}, ${say('total', total)}`;
  }
  const eggs = eggsIn(draft) ? formatEggs(eggsIn(draft)) : '';
  const figures = saleFigures(draft);
  if (amountOf(figures[draft.unit]) === null) return `${eggs ? `${eggs}. ` : ''}Type one price and the others are worked out.`;
  const others = ['perTray', 'perEgg', 'total'].filter((unit) => unit !== draft.unit && figures[unit] !== '');
  if (others.length === 0) return 'Add the trays or loose eggs to work out the others.';
  return `${eggs ? `${eggs}: ` : ''}${others.map((unit) => say(unit, Number(figures[unit]))).join(', ')}`;
}

// ---- Saving ----

// The first thing wrong, in the order the fields appear, as { field, message },
// or null when it can be saved.
export function draftProblem(draft) {
  const problem = { sale: saleProblem, expense: expenseProblem, harvest: harvestProblem }[draft.kind](draft);
  return problem ?? (draft.date ? null : { field: 'date', message: 'Choose a date.' });
}

function saleProblem(draft) {
  if (!(eggsIn(draft) > 0)) return { field: 'trays', message: 'Enter the trays or loose eggs you sold, in whole numbers.' };
  const { perEgg, total } = saleFigures(draft);
  if (amountOf(perEgg) === null) return { field: 'price', message: 'Enter a price: per tray, per egg or the total.' };
  // The server's own limit on a total.
  if (amountOf(total) === null || Number(total) >= 1e18) return { field: 'price', message: 'Enter the total as a number, like 2385.' };
  return null;
}

function expenseProblem(draft) {
  if (countOf(draft.quantity) === 0) return { field: 'quantity', message: 'Enter how many you bought, in whole numbers.' };
  if (amountOf(draft.perItem) === null) return { field: 'price', message: 'Enter a price: for each or the total.' };
  return null;
}

function harvestProblem(draft) {
  // Two empty boxes are a harvest not typed yet, not a harvest of none. A
  // day without eggs can still be saved, by typing 0.
  if (draft.harvestedTrays === '' && draft.harvestedPcs === '') return { field: 'harvested', message: 'Enter how many eggs you harvested.' };
  const harvested = trayPcsToTotal(draft.harvestedTrays, draft.harvestedPcs);
  const rejected = trayPcsToTotal(draft.rejectedTrays, draft.rejectedPcs);
  if (harvested === null) return { field: 'harvested', message: 'Enter the eggs harvested in whole numbers.' };
  if (rejected === null) return { field: 'rejected', message: 'Enter the eggs rejected in whole numbers.' };
  if (rejected > harvested) return { field: 'rejected', message: 'Rejected eggs can’t be more than the eggs harvested.' };
  return null;
}

// What's sent, once draftProblem has found nothing. A new record leaves an
// empty note out; a change sends null, so a note that was there is cleared.
export function draftPayload(draft) {
  const { date } = draft;
  if (draft.kind === 'harvest') {
    return {
      harvested: trayPcsToTotal(draft.harvestedTrays, draft.harvestedPcs),
      rejected: trayPcsToTotal(draft.rejectedTrays, draft.rejectedPcs),
      date,
    };
  }
  const description = draft.note.trim() || (draft.id ? null : undefined);
  if (draft.kind === 'expense') return { item: draft.item, quantity: countOf(draft.quantity), date, price: eachOf(draft), description };
  const { perEgg, total } = saleFigures(draft);
  return { eggSize: draft.eggSize, quantity: eggsIn(draft), date, pricePerEgg: Number(perEgg), totalPrice: Number(total), status: draft.paid ? 'paid' : 'pending', description };
}

// Two texts for the same figure: 265 and 265.00 save the same.
const sameText = (a, b) => a === b || (a !== '' && b !== '' && Number(a) === Number(b));

// Whether there's input that closing would lose, next to how the form opened.
export function isDirty(draft, start) {
  if (draft.kind === 'sale') {
    const [now, then] = [saleFigures(draft), saleFigures(start)];
    if (['perEgg', 'perTray', 'total'].some((unit) => !sameText(now[unit], then[unit]))) return true;
  }
  return Object.keys(start).some((key) => {
    if (key === 'unit' || key === 'price') return false;
    if (key === 'perItem' || key === 'total') return !sameText(draft[key], start[key]);
    return draft[key] !== start[key];
  });
}

// The card it's going to be, as a row like the saved ones, with 0 for what
// isn't typed yet.
export function draftEntry(draft) {
  const base = { id: draft.id ?? 'draft', date: draft.date, createdAt: '' };
  const only = { sales: [], expenses: [], harvests: [] };
  if (draft.kind === 'harvest') {
    only.harvests = [{
      ...base,
      harvested: trayPcsToTotal(draft.harvestedTrays, draft.harvestedPcs) ?? 0,
      rejected: trayPcsToTotal(draft.rejectedTrays, draft.rejectedPcs) ?? 0,
    }];
  } else {
    base.description = draft.note.trim() || null;
    if (draft.kind === 'expense') only.expenses = [{ ...base, item: draft.item, quantity: countOf(draft.quantity), price: eachOf(draft) ?? 0 }];
    else only.sales = [{ ...base, eggSize: draft.eggSize, quantity: eggsIn(draft) ?? 0, totalPrice: draftAmount(draft) ?? 0, status: draft.paid ? 'paid' : 'pending' }];
  }
  return activityEntries(only)[0];
}
