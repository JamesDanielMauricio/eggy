import { useId } from 'react';
import { Check } from 'lucide-react';
import { Egg } from '../components/Egg';
import { Choices, DateField, FieldError, MoneyBox, NoteField, Stepper } from '../components/FormFields';
import { labelColour } from '../components/labelColours';
import { EGG_SIZES } from '../lib/catalog';
import { priceText, withPrice, withUnit, workedOut } from '../lib/drafts';

const UNITS = [{ value: 'perTray', label: 'Per tray' }, { value: 'perEgg', label: 'Per egg' }, { value: 'total', label: 'Total' }];
const PAID = [{ value: 'yes', label: 'Paid' }, { value: 'no', label: 'Not yet (utang)' }];

export function SaleFields({ draft, onChange, problem, today }) {
  const sizeId = useId();
  const priceId = useId();
  const paidId = useId();
  const errorId = useId();
  const set = (fields) => onChange({ ...draft, ...fields });
  const wrong = (field) => ({ invalid: problem?.field === field, describedBy: problem?.field === field ? errorId : undefined });
  const says = (field) => (problem?.field === field ? problem.message : null);
  return (
    <>
      <div role="radiogroup" aria-labelledby={sizeId}>
        <p id={sizeId} className="field-label">Egg size</p>
        <div className="sizes">
          {EGG_SIZES.map((size) => (
            <label key={size}>
              <input type="radio" className="radio" name="eggSize" value={size} checked={size === draft.eggSize} onChange={() => set({ eggSize: size })} />
              <span className="size-circle" style={{ background: labelColour(size) }}>
                <Egg size={size} />
                <span className="size-check"><Check size={13} strokeWidth={3} aria-hidden="true" /></span>
              </span>
              {size}
            </label>
          ))}
        </div>
      </div>
      <div>
        <div className="two">
          <Stepper label="Trays" one="tray" name="trays" value={draft.trays} onChange={(trays) => set({ trays })} {...wrong('trays')} />
          <Stepper label="Loose eggs" one="loose egg" name="pcs" value={draft.pcs} onChange={(pcs) => set({ pcs })} {...wrong('trays')} />
        </div>
        <FieldError id={errorId}>{says('trays')}</FieldError>
      </div>
      <div>
        <label htmlFor={priceId} className="field-label">Price (₱)</label>
        <div className="price">
          <MoneyBox id={priceId} name="price" value={priceText(draft)} onChange={(text) => onChange(withPrice(draft, text))} {...wrong('price')} />
          <Choices name="unit" label="What the price is for" options={UNITS} value={draft.unit} onChange={(unit) => onChange(withUnit(draft, unit))} />
        </div>
        <FieldError id={errorId}>{says('price')}</FieldError>
        <p className="worked-out">{workedOut(draft)}</p>
      </div>
      <div>
        <p id={paidId} className="field-label">Did they pay?</p>
        <Choices name="paid" labelledBy={paidId} options={PAID} value={draft.paid ? 'yes' : 'no'} onChange={(paid) => set({ paid: paid === 'yes' })} />
      </div>
      <div>
        <div className="two">
          <DateField value={draft.date} today={today} onChange={(date) => set({ date })} {...wrong('date')} />
          <NoteField
            label={draft.paid ? 'Note (optional)' : 'Who owes you?'}
            placeholder={draft.paid ? 'Customer, delivery…' : 'Name'}
            value={draft.note}
            onChange={(note) => set({ note })}
          />
        </div>
        <FieldError id={errorId}>{says('date')}</FieldError>
      </div>
    </>
  );
}
