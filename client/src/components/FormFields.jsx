import { useId, useRef, useState } from 'react';
import { Calendar, Minus, Plus } from 'lucide-react';
import { formatAmountInput } from '../lib/format';
import { periodName } from '../lib/labels';

// The pieces the forms are built from. Every field's text is 16px or more,
// because phones zoom the page in when a smaller one gets the focus.
//
// The number fields keep their text as typed or pasted. Dropping what isn't a
// digit turned "2.5" into "25", ten times the eggs and the total, without a
// word; left as it is, a count that isn't a whole number is refused on Save,
// which says so.

// Tapping a number field selects what's in it, so typing replaces it: 9 typed
// into a field that says 0 is 9, not 90. The browser puts the cursor where the
// tap landed after the field gets the focus, which would undo that, so the end
// of that same tap selects again.
function useSelectAll() {
  const justFocused = useRef(false);
  return {
    onFocus(event) {
      justFocused.current = true;
      event.currentTarget.select();
    },
    onMouseUp(event) {
      if (!justFocused.current) return;
      justFocused.current = false;
      event.preventDefault();
      event.currentTarget.select();
    },
  };
}

// One choice out of a few, as a row of pills. Real radio buttons underneath, so
// the arrow keys work and a screen reader says how many there are.
export function Choices({ name, label, labelledBy, options, value, onChange }) {
  return (
    <div className="choices" role="radiogroup" aria-label={label} aria-labelledby={labelledBy}>
      {options.map((option) => (
        <label key={option.value}>
          <input type="radio" className="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
          {option.label}
        </label>
      ))}
    </div>
  );
}

// A count with − and + beside it. `one` is what a press adds ("tray"), for the
// buttons' names, and `spoken` the field's own name when the label alone
// doesn't say which of two it is.
export function Stepper({ label, spoken, one, name, value, onChange, invalid, describedBy }) {
  const id = useId();
  const select = useSelectAll();
  const count = Math.max(0, Number.parseInt(value, 10) || 0);
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="stepper">
        {/* aria-disabled, not disabled: that would drop the keyboard's focus. */}
        <button type="button" className="round" aria-label={`One less ${one}`} aria-disabled={count === 0 || undefined} onClick={() => { if (count > 0) onChange(String(count - 1)); }}>
          <Minus size={20} aria-hidden="true" />
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          name={name}
          placeholder="0"
          className="box"
          aria-label={spoken}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          {...select}
        />
        <button type="button" className="round" aria-label={`One more ${one}`} onClick={() => onChange(String(count + 1))}>
          <Plus size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// An amount in pesos. While it's being typed in it holds the plain digits
// ("1580"); otherwise it reads the way money is written everywhere else
// ("1,580.00"). The form only ever holds the plain digits.
export function MoneyBox({ id, name, value, onChange, invalid, describedBy }) {
  const [editing, setEditing] = useState(false);
  const { onFocus, onMouseUp } = useSelectAll();

  function startEditing(event) {
    // Written into the field here, not a moment later when React draws again,
    // so it's the text that will be edited that gets selected.
    event.currentTarget.value = value;
    setEditing(true);
    onFocus(event);
  }

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      name={name}
      placeholder="0.00"
      className="box"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      value={editing ? value : formatAmountInput(value)}
      onChange={(event) => onChange(event.target.value)}
      onFocus={startEditing}
      onMouseUp={onMouseUp}
      onBlur={() => setEditing(false)}
    />
  );
}

// The day, named the way the rest of the app names days ("Today", "Wed, Dec
// 2"). The real date field is invisible and covers the box, so a tap anywhere
// opens the phone's own calendar. That field is what keyboards and screen
// readers use, so the words are hidden from them, or the day would be read twice.
export function DateField({ label = 'Date', name = 'date', value, today, onChange, invalid, describedBy }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="date">
        <div className="box" aria-hidden="true">
          <span className="date-text">{value ? periodName('daily', value, today) : 'None'}</span>
          <Calendar size={18} className="shrink-0" />
        </div>
        <input
          id={id}
          type="date"
          name={name}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onClick={openPicker}
        />
      </div>
    </div>
  );
}

// Desktop browsers open the calendar only from its small icon, so a click
// anywhere on the field asks for it; phones open theirs on any tap anyway.
// Older browsers lack showPicker, and it throws where a picker isn't allowed.
// Either way the field still works as usual.
function openPicker(event) {
  try {
    event.currentTarget.showPicker?.();
  } catch {
    // Nothing to do: the field opens its picker the usual way.
  }
}

export function NoteField({ label, placeholder, value, onChange }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} type="text" name="note" maxLength={500} autoComplete="off" placeholder={placeholder} className="box" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

// What's wrong with a field, right under it. `id` ties the two together.
export function FieldError({ id, children }) {
  return children ? <p id={id} className="field-error">{children}</p> : null;
}
