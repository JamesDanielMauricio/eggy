import { useRef, useState } from 'react';
import { Banner } from '../components/Banner';
import { DateRow, FormSection, NumberRow, Stepper } from '../components/FormFields';
import { trayPcsToTotal } from '../lib/catalog';
import { formatCount, formatTrays } from '../lib/format';
import { useEntryForm } from './useEntryForm';

// A harvest: the eggs collected and the eggs rejected, each as trays and
// loose eggs, and the date. There's no note, and no edit: the API can't
// change a harvest. The footer shows the good eggs as the numbers are typed.
// Save lives in the sheet's footer and reaches this form through its `id`,
// as in SaleForm; `onSubmit(payload)` returns a promise, and a rejection
// shows a banner with every value kept.
export function HarvestForm({ id, today, onSubmit, onDirtyChange, onSavingChange }) {
  const [harvestedTrays, setHarvestedTrays] = useState('');
  const [harvestedPcs, setHarvestedPcs] = useState('');
  const [rejectedTrays, setRejectedTrays] = useState('');
  const [rejectedPcs, setRejectedPcs] = useState('');
  const [date, setDate] = useState(today);
  const harvestedTraysRef = useRef(null);
  const rejectedTraysRef = useRef(null);
  const dateRef = useRef(null);

  // Blank counts as 0. null means a field holds something that isn't a
  // whole number.
  const harvested = trayPcsToTotal(harvestedTrays, harvestedPcs);
  const rejected = trayPcsToTotal(rejectedTrays, rejectedPcs);
  // Never negative, so the footer doesn't show a minus while the owner is
  // still typing the harvested count (Save refuses that case anyway).
  const good = Math.max(0, (harvested ?? 0) - (rejected ?? 0));

  const dirty = harvestedTrays !== '' || harvestedPcs !== '' || rejectedTrays !== '' || rejectedPcs !== '' || date !== today;

  // The first rule broken, in the order the fields appear.
  function findProblem() {
    if (harvested === null) return { field: 'harvested', message: 'Enter the eggs harvested in whole numbers.' };
    if (rejected === null) return { field: 'rejected', message: 'Enter the eggs rejected in whole numbers.' };
    if (rejected > harvested) return { field: 'rejected', message: 'Rejected eggs can’t be more than the eggs harvested.' };
    if (!date) return { field: 'date', message: 'Choose a date.' };
    return null;
  }

  // The submit machinery is shared with the sale and expense forms.
  const { saving, failure, bannerRef, errorId, handleSubmit, invalid, described, errorFor } = useEntryForm({
    dirty,
    onDirtyChange,
    onSavingChange,
    fields: { harvested: harvestedTraysRef, rejected: rejectedTraysRef, date: dateRef },
    findProblem,
    buildPayload: () => ({ harvested, rejected, date }),
    onSubmit,
    failureFallback: 'Could not save your harvest. Please try again.',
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
        <FormSection title="Harvested" error={errorFor('harvested')} errorId={errorId}>
          <Stepper
            label="Trays"
            spokenLabel="Trays harvested"
            value={harvestedTrays}
            onChange={setHarvestedTrays}
            decreaseLabel="One tray fewer harvested"
            increaseLabel="One tray more harvested"
            inputRef={harvestedTraysRef}
            invalid={invalid('harvested')}
            describedBy={described('harvested')}
          />
          <NumberRow label="Loose eggs" spokenLabel="Loose eggs harvested" value={harvestedPcs} onChange={setHarvestedPcs} />
        </FormSection>
        <FormSection
          title="Rejected"
          footer={<span className="good-eggs">Good eggs: {formatCount(good)} ({formatTrays(good)})</span>}
          error={errorFor('rejected')}
          errorId={errorId}
        >
          <Stepper
            label="Trays"
            spokenLabel="Trays rejected"
            value={rejectedTrays}
            onChange={setRejectedTrays}
            decreaseLabel="One tray fewer rejected"
            increaseLabel="One tray more rejected"
            inputRef={rejectedTraysRef}
            invalid={invalid('rejected')}
            describedBy={described('rejected')}
          />
          <NumberRow label="Loose eggs" spokenLabel="Loose eggs rejected" value={rejectedPcs} onChange={setRejectedPcs} />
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
        </FormSection>
      </fieldset>
    </form>
  );
}
