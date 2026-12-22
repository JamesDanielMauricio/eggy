import { useRef, useState } from 'react';
import { Banner } from '../components/Banner';
import { DateRow, FormSection, MoneyRow, NoteRow, NumberRow, Stepper, SwitchRow } from '../components/FormFields';
import { Segmented } from '../components/Segmented';
import { lastSaleDefaults } from '../lib/carryOver';
import { EGG_SIZES, trayPcsToTotal } from '../lib/catalog';
import { formatEggs } from '../lib/format';
import { TRAY_SIZE } from '../lib/salePricing';
import { useSalePricing } from '../lib/useSalePricing';
import { useEntryForm } from './useEntryForm';

const SIZE_OPTIONS = EGG_SIZES.map((size) => ({ value: size, label: size }));

// Under the Paid switch, whichever way it's set: what the other way is for,
// and what this one does.
const PAID_NOTE = 'Turn this off if they’ll pay later (utang).';
const UTANG_NOTE = 'Saved as utang. It’s added to your profit once you mark it paid.';

// A sale: size, trays and loose eggs, the three linked prices, paid or
// utang, the date and a note. New, or (given `sale`) an edit of that sale.
// A new sale starts on the last sale's size, with the price fields empty:
// each sale's price is typed.
//
// Its Save button lives in the sheet's footer, outside this <form>, and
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
    };
  });
  const [eggSize, setEggSize] = useState(start.eggSize);
  const [trays, setTrays] = useState(start.trays);
  const [pcs, setPcs] = useState(start.pcs);
  const [paid, setPaid] = useState(start.paid);
  const [date, setDate] = useState(start.date);
  const [note, setNote] = useState(start.note);
  const traysRef = useRef(null);
  const perTrayRef = useRef(null);
  const totalRef = useRef(null);
  const dateRef = useRef(null);

  // Blank counts as 0, so "3 trays" needs no "0 loose eggs". null means a field
  // holds something that isn't a whole number.
  const quantity = trayPcsToTotal(trays, pcs);
  const pricing = useSalePricing(quantity ?? 0, sale);
  // The prices as the form opened, for the dirty check.
  const [startPrices] = useState(() => ({ perEgg: pricing.perEgg, perTray: pricing.perTray, total: pricing.total }));

  const dirty = eggSize !== start.eggSize || trays !== start.trays || pcs !== start.pcs || paid !== start.paid
    || date !== start.date || note !== start.note || pricing.perEgg !== startPrices.perEgg
    || pricing.perTray !== startPrices.perTray || pricing.total !== startPrices.total;

  // The first rule broken, in the order the fields appear.
  function findProblem() {
    if (quantity === null || quantity <= 0) {
      return { field: 'trays', message: 'Enter the trays or loose eggs you sold, in whole numbers.' };
    }
    const perEgg = Number(pricing.perEgg);
    if (pricing.perEgg === '' || !Number.isFinite(perEgg) || perEgg < 0) {
      return { field: 'perTray', message: 'Enter a price: per tray, per egg or the total.' };
    }
    const total = Number(pricing.total);
    if (pricing.total === '' || !Number.isFinite(total) || total < 0 || total >= 1e18) {
      return { field: 'total', message: 'Enter the total as a number, like 2385.' };
    }
    if (!date) return { field: 'date', message: 'Choose a date.' };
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
        <FormSection title="Egg size" bare>
          <Segmented raised variant="pills" name="egg-size" label="Egg size" options={SIZE_OPTIONS} value={eggSize} onChange={setEggSize} />
        </FormSection>
        <FormSection
          title="How many"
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
          <NumberRow label="Loose eggs" value={pcs} onChange={setPcs} />
        </FormSection>
        <FormSection
          title="Price"
          hint="Fill in any one. The other two are worked out."
          error={errorFor('perTray', 'total')}
          errorId={errorId}
        >
          <MoneyRow
            label="Per tray"
            value={pricing.perTray}
            onChange={pricing.changePerTray}
            inputRef={perTrayRef}
            invalid={invalid('perTray')}
            describedBy={described('perTray')}
          />
          <MoneyRow label="Per egg" value={pricing.perEgg} onChange={pricing.changePerEgg} />
          <MoneyRow
            label="Total"
            value={pricing.total}
            onChange={pricing.changeTotal}
            inputRef={totalRef}
            invalid={invalid('total')}
            describedBy={described('total')}
          />
        </FormSection>
        <FormSection footer={paid ? PAID_NOTE : UTANG_NOTE}>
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
