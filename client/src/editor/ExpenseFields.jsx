import { useId } from 'react';
import { Check } from 'lucide-react';
import { Choices, DateField, FieldError, MoneyBox, NoteField, Stepper } from '../components/FormFields';
import { labelColour } from '../components/labelColours';
import { EXPENSE_ITEMS } from '../lib/catalog';
import { priceText, withPrice, withQuantity, withUnit, workedOut } from '../lib/drafts';

const UNITS = [{ value: 'perItem', label: 'For each' }, { value: 'total', label: 'Total' }];

export function ExpenseFields({ draft, onChange, problem, today }) {
  const itemId = useId();
  const priceId = useId();
  const errorId = useId();
  const set = (fields) => onChange({ ...draft, ...fields });
  const wrong = (field) => ({ invalid: problem?.field === field, describedBy: problem?.field === field ? errorId : undefined });
  const says = (field) => (problem?.field === field ? problem.message : null);
  return (
    <>
      <div role="radiogroup" aria-labelledby={itemId}>
        <p id={itemId} className="field-label">What did you buy?</p>
        <div className="items">
          {EXPENSE_ITEMS.map((item) => (
            <label key={item} style={{ background: labelColour(item) }}>
              <input type="radio" className="radio" name="item" value={item} checked={item === draft.item} onChange={() => set({ item })} />
              {item === draft.item && <Check size={17} aria-hidden="true" />}
              {item}
            </label>
          ))}
        </div>
      </div>
      <div>
        <div className="two">
          <Stepper label="How many" one="item" name="quantity" value={draft.quantity} onChange={(quantity) => onChange(withQuantity(draft, quantity))} {...wrong('quantity')} />
        </div>
        <FieldError id={errorId}>{says('quantity')}</FieldError>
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
        <div className="two">
          <DateField value={draft.date} today={today} onChange={(date) => set({ date })} {...wrong('date')} />
          <NoteField label="Note (optional)" placeholder="Store, details…" value={draft.note} onChange={(note) => set({ note })} />
        </div>
        <FieldError id={errorId}>{says('date')}</FieldError>
      </div>
    </>
  );
}
