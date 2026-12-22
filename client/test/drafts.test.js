import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  draftAmount, draftEntry, draftOf, draftPayload, draftProblem, isDirty, newDraft, priceText, withPrice, withQuantity, withUnit, workedOut,
} from '../src/lib/drafts.js';
import { TODAY, ledger } from './fixtures.js';

const start = { ledger, date: TODAY };
const newSale = (over) => ({ ...newDraft('sale', { ...start, paid: true }), ...over });
const newExpense = (over) => ({ ...newDraft('expense', start), ...over });
const newHarvest = (over) => ({ ...newDraft('harvest', start), ...over });
const priced = (draft, unit, text) => withPrice(withUnit(draft, unit), text);
const saved = { id: 's9', eggSize: 'Jumbo', quantity: 275, date: '2026-12-02', pricePerEgg: 8.83, totalPrice: 2429.17, status: 'pending', description: 'Aling Nena', createdAt: '2026-12-02T09:00:00.000Z' };
const feeds = { id: 'e9', item: 'Feeds', quantity: 6, date: '2026-12-02', price: 1580, description: 'Cruz Agrivet', createdAt: '2026-12-02T09:00:00.000Z' };

test('a new sale starts on the last size with nothing typed, and its price is never filled in', () => {
  assert.deepEqual(newSale(), {
    kind: 'sale', id: null, eggSize: 'Medium', trays: '', pcs: '', price: { basis: 'perEgg', amount: '' }, unit: 'perTray', paid: true, date: TODAY, note: '',
  });
  for (const unit of ['perTray', 'perEgg', 'total']) assert.equal(priceText(withUnit(newSale({ trays: '3' }), unit)), '');
  assert.equal(newDraft('sale', { ...start, paid: false }).paid, false);
});

test('a new expense starts on the last item, one of it, with no price', () => {
  assert.deepEqual(newExpense(), { kind: 'expense', id: null, item: 'Feeds', quantity: '1', perItem: '', total: '', unit: 'perItem', date: TODAY, note: '' });
});

test('one price is typed and the other two follow, from the unrounded price', () => {
  const two = priced(newSale({ trays: '2' }), 'perTray', '175');
  assert.equal(priceText(two), '175'); // as typed
  assert.equal(priceText(withUnit(two, 'total')), '350.00'); // not 349.80
  assert.equal(priceText(withUnit(two, 'perEgg')), '5.83');
  assert.equal(draftAmount(two), 350);
  const byTotal = priced(newSale({ trays: '9' }), 'total', '2,385'); // pasted with its comma
  assert.equal(priceText(withUnit(byTotal, 'perTray')), '265.00');
});

test("choosing per tray, per egg or total only changes which price the box shows", () => {
  const typed = priced(newSale({ trays: '9' }), 'perTray', '265');
  const looked = withUnit(withUnit(typed, 'total'), 'perEgg');
  assert.deepEqual(draftPayload({ ...looked, trays: '10' }), draftPayload({ ...typed, trays: '10' }));
  assert.equal(draftPayload({ ...withUnit(typed, 'total'), trays: '10' }).totalPrice, 2650); // still ₱265 a tray
  assert.equal(isDirty(withUnit(newSale(), 'total'), newSale()), false);
});

test('a price, typed or saved, never changes with the size', () => {
  const typed = priced(newSale({ trays: '9' }), 'perTray', '265');
  assert.equal(draftPayload({ ...typed, eggSize: 'Small' }).totalPrice, 2385);
  assert.equal(draftPayload({ ...draftOf('sale', saved), eggSize: 'Small' }).totalPrice, 2429.17);
});

test('a saved sale opens as it was saved, and saves the same again', () => {
  const draft = draftOf('sale', saved);
  assert.deepEqual([draft.id, draft.trays, draft.pcs, draft.paid, draft.note, draft.date], ['s9', '9', '5', false, 'Aling Nena', '2026-12-02']);
  assert.deepEqual(draftPayload(draft), { eggSize: 'Jumbo', quantity: 275, date: '2026-12-02', pricePerEgg: 8.83, totalPrice: 2429.17, status: 'pending', description: 'Aling Nena' });
  const early = draftOf('sale', { ...saved, totalPrice: null, quantity: 60, pricePerEgg: 7.5 }); // from before totals were kept
  assert.equal(draftPayload(early).totalPrice, 450);
});

test("a new record leaves an empty note out; an edit sends null, so the old note goes", () => {
  const sale = priced(newSale({ trays: '1' }), 'total', '200');
  assert.equal('description' in JSON.parse(JSON.stringify(draftPayload(sale))), false);
  assert.equal(draftPayload({ ...sale, note: '  Nena ' }).description, 'Nena');
  assert.equal(draftPayload({ ...draftOf('sale', saved), note: '  ' }).description, null);
  assert.equal(draftPayload({ ...draftOf('expense', feeds), note: '' }).description, null);
});

test('a sale says the first thing wrong with it, by field', () => {
  const eggs = { field: 'trays', message: 'Enter the trays or loose eggs you sold, in whole numbers.' };
  const price = { field: 'price', message: 'Enter a price: per tray, per egg or the total.' };
  const total = { field: 'price', message: 'Enter the total as a number, like 2385.' };
  assert.deepEqual(draftProblem(newSale()), eggs);
  assert.deepEqual(draftProblem(newSale({ trays: '0', pcs: '0' })), eggs);
  assert.deepEqual(draftProblem(newSale({ trays: '2.5' })), eggs); // never quietly 25
  assert.deepEqual(draftProblem(newSale({ trays: '-1' })), eggs);
  assert.deepEqual(draftProblem(newSale({ pcs: 'ten' })), eggs);
  assert.deepEqual(draftProblem(newSale({ trays: '1' })), price);
  assert.deepEqual(draftProblem(priced(newSale({ trays: '1' }), 'perTray', 'abc')), price);
  assert.deepEqual(draftProblem(priced(newSale({ trays: '1' }), 'perTray', '-5')), price);
  assert.deepEqual(draftProblem(priced(newSale({ trays: '1' }), 'total', '1000000000000000000')), total);
  const good = priced(newSale({ trays: '1' }), 'perTray', '0'); // given away
  assert.equal(draftProblem(good), null);
  assert.deepEqual(draftProblem({ ...good, date: '' }), { field: 'date', message: 'Choose a date.' });
});

test("an expense's price and total are linked, and its saved total is what's shown", () => {
  const two = priced(newExpense({ quantity: '2' }), 'perItem', '150');
  assert.equal(priceText(withUnit(two, 'total')), '300.00');
  assert.equal(priceText(withUnit(priced(two, 'total', '500'), 'perItem')), '250.00');
  assert.equal(withQuantity(two, '4').total, '600.00');
  assert.equal(withQuantity(two, '').total, '300.00'); // while the number is being retyped
  assert.deepEqual([priced(two, 'total', '').perItem, priced(two, 'perItem', '').total], ['', '']);
  assert.equal(draftAmount(priced(newExpense({ quantity: '3' }), 'total', '1000')), 999.99); // 333.33 is what's kept, three times
  // A third decimal isn't kept, so it isn't counted either.
  const fine = priced(newExpense({ quantity: '3' }), 'perItem', '10.555');
  assert.deepEqual([draftAmount(fine), draftPayload(fine).price, draftEntry(fine).record.price], [31.68, 10.56, 10.56]);
  assert.deepEqual(draftPayload({ ...two, note: 'Cruz' }), { item: 'Feeds', quantity: 2, date: TODAY, price: 150, description: 'Cruz' });
  assert.deepEqual(draftPayload(draftOf('expense', feeds)), { item: 'Feeds', quantity: 6, date: '2026-12-02', price: 1580, description: 'Cruz Agrivet' });
});

test('an expense says the first thing wrong with it', () => {
  assert.deepEqual(draftProblem(newExpense({ quantity: '0' })), { field: 'quantity', message: 'Enter how many you bought, in whole numbers.' });
  assert.deepEqual(draftProblem(newExpense({ quantity: '1.5' })), { field: 'quantity', message: 'Enter how many you bought, in whole numbers.' });
  assert.deepEqual(draftProblem(newExpense()), { field: 'price', message: 'Enter a price: for each or the total.' });
  assert.deepEqual(draftProblem(priced(newExpense({ date: '' }), 'perItem', '0')), { field: 'date', message: 'Choose a date.' });
  assert.equal(draftProblem(priced(newExpense(), 'total', '895')), null);
});

test('a harvest counts trays and loose eggs, and must be filled in', () => {
  const harvest = newHarvest({ harvestedTrays: '34', harvestedPcs: '12', rejectedPcs: '24' });
  assert.equal(draftProblem(harvest), null);
  assert.deepEqual(draftPayload(harvest), { harvested: 1032, rejected: 24, date: TODAY });
  const problem = (over) => draftProblem(newHarvest(over));
  assert.deepEqual(problem({}), { field: 'harvested', message: 'Enter how many eggs you harvested.' });
  assert.deepEqual(problem({ rejectedPcs: '3' }), { field: 'harvested', message: 'Enter how many eggs you harvested.' });
  assert.equal(problem({ harvestedTrays: '0' }), null); // a day with no eggs, said out loud
  assert.deepEqual(problem({ harvestedPcs: '1.5' }), { field: 'harvested', message: 'Enter the eggs harvested in whole numbers.' });
  assert.deepEqual(problem({ harvestedTrays: '1', rejectedPcs: '1.5' }), { field: 'rejected', message: 'Enter the eggs rejected in whole numbers.' });
  assert.deepEqual(problem({ harvestedTrays: '1', rejectedTrays: '2' }), { field: 'rejected', message: 'Rejected eggs can’t be more than the eggs harvested.' });
  assert.deepEqual(problem({ harvestedTrays: '1', date: '' }), { field: 'date', message: 'Choose a date.' });
});

test('the line under the price does the arithmetic', () => {
  assert.equal(workedOut(newSale()), 'Type one price and the others are worked out.');
  assert.equal(workedOut(newSale({ trays: '9' })), '270 eggs. Type one price and the others are worked out.');
  const nine = priced(newSale({ trays: '9' }), 'perTray', '265');
  assert.equal(workedOut(nine), '270 eggs: ₱8.83 per egg, ₱2,385.00 in total');
  assert.equal(workedOut(withUnit(nine, 'total')), '270 eggs: ₱265.00 per tray, ₱8.83 per egg');
  assert.equal(workedOut(priced(newSale(), 'perTray', '265')), '₱8.83 per egg');
  assert.equal(workedOut(priced(newSale(), 'total', '500')), 'Add the trays or loose eggs to work out the others.');
  assert.equal(workedOut(newExpense()), 'Type one price and the other is worked out.');
  assert.equal(workedOut(priced(newExpense({ quantity: '6' }), 'perItem', '1580')), '₱9,480.00 in total');
  assert.equal(workedOut(priced(newExpense({ quantity: '2' }), 'total', '500')), '₱250.00 each');
  assert.equal(workedOut(priced(newExpense({ quantity: '3' }), 'total', '1000')), '₱333.33 each, ₱999.99 in total');
  assert.equal(workedOut(newHarvest({ harvestedTrays: '34', harvestedPcs: '12', rejectedPcs: '24' })), 'Good eggs: 1,008 (33 trays + 18 pcs)');
  assert.equal(workedOut(newHarvest({ rejectedPcs: '24' })), 'Good eggs: 0 (0 pcs)'); // never a minus while typing
});

test('typing something makes a form worth keeping; putting it back does not', () => {
  assert.equal(isDirty(newSale(), newSale()), false);
  assert.equal(isDirty(newSale({ trays: '1' }), newSale()), true);
  assert.equal(isDirty(newSale({ paid: false }), newSale()), true);
  const open = draftOf('sale', saved);
  assert.equal(isDirty(priced(open, 'total', '2429.17'), open), false);
  assert.equal(isDirty(priced(open, 'total', '2430'), open), true);
  assert.equal(isDirty(priced(open, 'total', ''), open), true);
  const expense = draftOf('expense', feeds);
  assert.equal(isDirty(priced(expense, 'perItem', '1,580'), expense), false);
  assert.equal(isDirty({ ...expense, note: '' }, expense), true);
  assert.equal(isDirty(newHarvest({ date: '2026-12-01' }), newHarvest()), true);
});

test('the card taking shape reads like a saved one', () => {
  const entry = draftEntry(priced(newSale({ trays: '9', pcs: '10', note: ' Nena ', paid: false }), 'total', '2473'));
  assert.deepEqual([entry.key, entry.kind, entry.pending, entry.amountText, entry.date], ['sale:draft', 'sale', true, '₱2,473.00', TODAY]);
  assert.deepEqual([entry.record.eggSize, entry.record.quantity, entry.record.description], ['Medium', 280, 'Nena']);
  assert.equal(draftEntry(newSale({ trays: '2.5' })).record.quantity, 0);
  assert.equal(draftEntry(draftOf('sale', saved)).key, 'sale:s9');
  assert.equal(draftEntry(priced(newExpense({ quantity: '2' }), 'perItem', '150')).amountText, '−₱300.00');
  assert.equal(draftEntry(newExpense()).amountText, '₱0.00');
  assert.equal(draftEntry(newHarvest({ harvestedTrays: '1', rejectedPcs: '2' })).record.rejected, 2);
});
