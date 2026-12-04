import { useRef, useState } from 'react';
import { Banner } from '../components/Banner';
import { DateRow, FormSection, MoneyRow, NoteRow, NumberRow, Stepper, SwitchRow } from '../components/FormFields';
import { Segmented } from '../components/Segmented';
import { lastPerTray, lastSaleDefaults } from '../lib/carryOver';
import { EGG_SIZES, SIZE_SHORT, trayPcsToTotal } from '../lib/catalog';
import { formatEggs } from '../lib/format';
import { TRAY_SIZE } from '../lib/salePricing';
import { useSalePricing } from '../lib/useSalePricing';
import { useEntryForm } from './useEntryForm';

// Short labels fit all seven sizes on one row (each segment sized to its
// label, so "Jumbo" and "Reject" fit beside "S"); each is read out in full.
const SIZE_OPTIONS = EGG_SIZES.map((size) => ({ value: size, label: SIZE_SHORT[size], ariaLabel: size }));

const UTANG_NOTE = 'Saved as utang. It counts as revenue once you mark it paid.';

// A sale: size, trays and loose pcs, the three linked prices, paid or
// utang, the date and a note. New, or (given `sale`) an edit of that sale.
// A new sale starts from the last one saved: its size, and that size's last
// per-tray price, so a typical sale is the quantity and Save.
//
// Its Save button lives in the sheet's top bar, outside this <form>, and
// reaches it through the form's `id`. `onSubmit(payload)` returns a
// promise; if it rejects, an error banner shows and every value stays.
export function SaleForm({ id, sale, sales, today, onSubmit, onDirtyChange, onSavingChange }) {
  // The values the form opened with, worked out once: they fill the fields,
  // and "dirty" (is there input to lose?) compares against them.
  const [start] = useState(() => {
    const eggSize = sale?.eggSize ?? lastSaleDefaults(sales).eggSize;
    return {
      eggSize,
      trays: sale ? String(Math.floor(sale.quantity / TRAY_SIZE)) : '',
      pcs: sale ? String(sale.quantity % TRAY_SIZE) : '',
      paid: sale ? sale.status !== 'pending' : true,
      date: sale?.date ?? today,
      note: sale?.description ?? '',
      price: sale ? undefined : { basis: 'perTray', amount: lastPerTray(sales, eggSize) },
    };
  });
  const [eggSize, setEggSize] = useState(start.eggSize);
  const [trays, setTrays] = useState(start.trays);
  const [pcs, setPcs] = useState(start.pcs);
  const [paid, setPaid] = useState(start.paid);
  const [date, setDate] = useState(start.date);
  const [note, setNote] = useState(start.note);
  // Whether the owner has typed a price. Until they have, a new sale's price
  // follows the size (see changeSize).
  const [priceTouched, setPriceTouched] = useState(false);
  const traysRef = useRef(null);
  const perTrayRef = useRef(null);
  const totalRef = useRef(null);
  const dateRef = useRef(null);

  // Blank counts as 0, so "3 trays" needs no "0 pcs". null means a field
  // holds something that isn't a whole number.
  const quantity = trayPcsToTotal(trays, pcs);
  const pricing = useSalePricing(quantity ?? 0, sale, start.price);
  // The prices as the form opened, for the dirty check.
  const [startPrices] = useState(() => ({ perEgg: pricing.perEgg, perTray: pricing.perTray, total: pricing.total }));

  const dirty = eggSize !== start.eggSize || trays !== start.trays || pcs !== start.pcs || paid !== start.paid
    || date !== start.date || note !== start.note || pricing.perEgg !== startPrices.perEgg
    || pricing.perTray !== startPrices.perTray || pricing.total !== startPrices.total;

  // A new sale whose price the owner hasn't typed follows the size: that
  // size's last per-tray price, or empty fields when it has never sold.
  function changeSize(next) {
    setEggSize(next);
    if (sale || priceTouched) return;
    const carried = lastPerTray(sales, next);
    if (carried) pricing.changePerTray(carried);
    else pricing.reset();
  }

  const typePrice = (change) => (amount) => {
    setPriceTouched(true);
    change(amount);
  };

  // The first rule broken, in the order the fields appear.
  function findProblem() {
    if (quantity === null || quantity <= 0) {
      return { field: 'trays', message: 'Enter a quantity greater than 0 (trays and/or pcs).' };
    }
    const perEgg = Number(pricing.perEgg);
    if (pricing.perEgg === '' || !Number.isFinite(perEgg) || perEgg < 0) {
      return { field: 'perTray', message: 'Enter a valid price of 0 or more.' };
    }
    const total = Number(pricing.total);
    if (pricing.total === '' || !Number.isFinite(total) || total < 0 || total >= 1e18) {
      return { field: 'total', message: 'Enter a valid sale total.' };
    }
    if (!date) return { field: 'date', message: 'Select a date.' };
    return null;
  }

  // The submit machinery is shared with the expense and harvest forms.
  const { saving, failure, bannerRef, errorId, handleSubmit, invalid, described, errorFor } = useEntryForm({
    dirty,
    onDirtyChange,
    onSavingChange,
    fields: { trays: traysRef, perTray: perTrayRef, total: totalRef, date: dateRef },
    findProblem,
    buildPayload: () => ({
      eggSize,
      quantity,
      date,
      pricePerEgg: Number(pricing.perEgg),
      totalPrice: Number(pricing.total),
      status: paid ? 'paid' : 'pending',
      // A new sale leaves an empty note out; an edit sends null, so a note
      // that was there is cleared.
      description: note.trim() || (sale ? null : undefined),
    }),
    onSubmit,
    failureFallback: sale ? 'Could not update this sale. Please try again.' : 'Could not save your sale. Please try again.',
  });

  return (
    // noValidate: the browser's own checks would stop Save before these
    // rules, with messages in its own words and look.
    <form id={id} noValidate onSubmit={handleSubmit}>
      {/* While a save runs, nothing can be changed. min-w-0 lets the
          fieldset shrink with the sheet; by default it won't go narrower
          than its content. */}
      <fieldset disabled={saving} className="min-w-0">
        {failure && (
          <div ref={bannerRef} className="mt-5">
            <Banner raised>{failure}</Banner>
          </div>
        )}
        <FormSection title="Size" bare>
          <Segmented name="egg-size" label="Size" options={SIZE_OPTIONS} value={eggSize} onChange={changeSize} proportional />
        </FormSection>
        <FormSection
          title="Quantity"
          footer={<span className="qty-total">= {formatEggs(quantity ?? 0)}</span>}
          error={errorFor('trays')}
          errorId={errorId}
        >
          <Stepper
            label="Trays"
            value={trays}
            onChange={setTrays}
            decreaseLabel="One tray fewer"
            increaseLabel="One tray more"
            inputRef={traysRef}
            invalid={invalid('trays')}
            describedBy={described('trays')}
          />
          <NumberRow label="Loose pcs" value={pcs} onChange={setPcs} />
        </FormSection>
        <FormSection title="Price" error={errorFor('perTray', 'total')} errorId={errorId}>
          <MoneyRow
            label="Per tray"
            value={pricing.perTray}
            onChange={typePrice(pricing.changePerTray)}
            inputRef={perTrayRef}
            invalid={invalid('perTray')}
            describedBy={described('perTray')}
          />
          <MoneyRow label="Per egg" value={pricing.perEgg} onChange={typePrice(pricing.changePerEgg)} />
          <MoneyRow
            label="Total"
            value={pricing.total}
            onChange={typePrice(pricing.changeTotal)}
            inputRef={totalRef}
            invalid={invalid('total')}
            describedBy={described('total')}
          />
        </FormSection>
        <FormSection footer={paid ? null : UTANG_NOTE}>
          <SwitchRow label="Paid" checked={paid} onChange={setPaid} />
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
          <NoteRow value={note} onChange={setNote} />
        </FormSection>
      </fieldset>
    </form>
  );
}
