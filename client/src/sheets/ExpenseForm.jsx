import { useRef, useState } from 'react';
import { Banner } from '../components/Banner';
import { DateRow, FormSection, MoneyRow, NoteRow, Stepper } from '../components/FormFields';
import { Segmented } from '../components/Segmented';
import { lastExpenseDefaults, lastPerItem } from '../lib/carryOver';
import { EXPENSE_ITEMS, ITEM_SHORT } from '../lib/catalog';
import { useEntryForm } from './useEntryForm';

// Short labels fit all four items on one row; each is read out in full.
const ITEM_OPTIONS = EXPENSE_ITEMS.map((item) => ({ value: item, label: ITEM_SHORT[item], ariaLabel: item }));

// A money field's number, or null when it holds nothing usable.
const amount = (text) => {
  const value = Number(text);
  return text !== '' && Number.isFinite(value) && value >= 0 ? value : null;
};

// An expense: the item, how many, the price per item and the total (linked:
// type either and the other follows), the date and a note. New, or (given
// `expense`) an edit of that expense. A new expense starts from the last one
// saved: its item, and that item's last price. `onSubmit(payload)` returns a
// promise; if it rejects, a banner shows and every value stays. Save lives in
// the sheet's top bar and reaches this form through its `id`, as in SaleForm.
export function ExpenseForm({ id, expense, expenses, today, onSubmit, onDirtyChange, onSavingChange }) {
  // The values the form opened with, worked out once: they fill the fields,
  // and "dirty" (is there input to lose?) compares against them.
  const [start] = useState(() => {
    const item = expense?.item ?? lastExpenseDefaults(expenses).item;
    const perItem = expense ? expense.price.toFixed(2) : lastPerItem(expenses, item);
    const quantity = expense ? expense.quantity : 1;
    return {
      item,
      quantity: String(quantity),
      perItem,
      total: perItem === '' ? '' : (Number(perItem) * quantity).toFixed(2),
      date: expense?.date ?? today,
      note: expense?.description ?? '',
    };
  });
  const [item, setItem] = useState(start.item);
  const [quantity, setQuantity] = useState(start.quantity);
  const [perItem, setPerItem] = useState(start.perItem);
  const [total, setTotal] = useState(start.total);
  const [date, setDate] = useState(start.date);
  const [note, setNote] = useState(start.note);
  // Whether the owner has typed a price. Until they have, a new expense's
  // price follows the item (see changeItem).
  const [priceTouched, setPriceTouched] = useState(false);
  const quantityRef = useRef(null);
  const perItemRef = useRef(null);
  const dateRef = useRef(null);

  // A quantity usable for the linking: a whole number above 0, else 0.
  const count = (text) => (Number.isSafeInteger(Number(text)) && Number(text) > 0 ? Number(text) : 0);
  const q = count(quantity);

  // The two prices are linked the way the old form linked them. Each rule
  // only fires when the typed amount is usable and the quantity is above 0,
  // and emptying one field empties the other, so they never disagree.
  function changePerItem(text) {
    setPriceTouched(true);
    setPerItem(text);
    if (text === '') setTotal('');
    else if (amount(text) !== null && q > 0) setTotal((amount(text) * q).toFixed(2));
  }

  function changeTotal(text) {
    setPriceTouched(true);
    setTotal(text);
    if (text === '') setPerItem('');
    else if (amount(text) !== null && q > 0) setPerItem((amount(text) / q).toFixed(2));
  }

  // A new quantity re-prices the total from the per-item price.
  function changeQuantity(text) {
    setQuantity(text);
    if (amount(perItem) !== null && count(text) > 0) setTotal((amount(perItem) * count(text)).toFixed(2));
  }

  // A new expense whose price the owner hasn't typed follows the item: that
  // item's last price, or empty fields when it has never been bought.
  function changeItem(next) {
    setItem(next);
    if (expense || priceTouched) return;
    const carried = lastPerItem(expenses, next);
    setPerItem(carried);
    setTotal(carried === '' || q === 0 ? '' : (Number(carried) * q).toFixed(2));
  }

  const dirty = item !== start.item || quantity !== start.quantity || perItem !== start.perItem
    || total !== start.total || date !== start.date || note !== start.note;

  // The first rule broken, in the order the fields appear.
  function findProblem() {
    if (q === 0) return { field: 'quantity', message: 'Enter a whole-number quantity greater than 0.' };
    if (amount(perItem) === null) return { field: 'perItem', message: 'Enter a valid price of 0 or more.' };
    if (!date) return { field: 'date', message: 'Select a date.' };
    return null;
  }

  // The submit machinery is shared with the sale and harvest forms.
  const { saving, failure, bannerRef, errorId, handleSubmit, invalid, described, errorFor } = useEntryForm({
    dirty,
    onDirtyChange,
    onSavingChange,
    fields: { quantity: quantityRef, perItem: perItemRef, date: dateRef },
    findProblem,
    buildPayload: () => ({
      item,
      quantity: q,
      date,
      price: Number(perItem),
      // A new expense leaves an empty note out; an edit sends null, so a note
      // that was there is cleared.
      description: note.trim() || (expense ? null : undefined),
    }),
    onSubmit,
    failureFallback: expense ? 'Could not update this expense. Please try again.' : 'Could not save your expense. Please try again.',
  });

  return (
    // noValidate: the browser's own checks would stop Save before these
    // rules, with messages in its own words and look.
    <form id={id} noValidate onSubmit={handleSubmit}>
      {/* While a save runs, nothing can be changed. min-w-0 lets the
          fieldset shrink with the sheet. */}
      <fieldset disabled={saving} className="min-w-0">
        {failure && (
          <div ref={bannerRef} className="mt-5">
            <Banner raised>{failure}</Banner>
          </div>
        )}
        <FormSection title="Item" bare>
          <Segmented name="expense-item" label="Item" options={ITEM_OPTIONS} value={item} onChange={changeItem} />
        </FormSection>
        <FormSection title="Quantity" error={errorFor('quantity')} errorId={errorId}>
          <Stepper
            label="Quantity"
            value={quantity}
            onChange={changeQuantity}
            decreaseLabel="One fewer"
            increaseLabel="One more"
            inputRef={quantityRef}
            invalid={invalid('quantity')}
            describedBy={described('quantity')}
          />
        </FormSection>
        <FormSection title="Price" error={errorFor('perItem')} errorId={errorId}>
          <MoneyRow
            label="Per item"
            value={perItem}
            onChange={changePerItem}
            inputRef={perItemRef}
            invalid={invalid('perItem')}
            describedBy={described('perItem')}
          />
          <MoneyRow label="Total" value={total} onChange={changeTotal} />
        </FormSection>
        <FormSection error={errorFor('date')} errorId={errorId}>
          <DateRow
            value={date}
            onChange={setDate}
            today={today}
            inputRef={dateRef}
            invalid={invalid('date')}
            describedBy={described('date')}
          />
          <NoteRow value={note} onChange={setNote} placeholder="Supplier or note" />
        </FormSection>
      </fieldset>
    </form>
  );
}
