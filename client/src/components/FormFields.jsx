import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { CURRENCY, formatAmountInput } from '../lib/format';
import { periodName } from '../lib/labels';

// The building blocks of the entry forms, laid out like an iPhone settings
// screen: sections of rows on a raised surface, each row a label on the
// left and its field on the right, under a title in the page's own words.
//
// Every field's text is 17px, because phones zoom the page in when a field
// under 16px gets focus. Every row is at least 44px tall, the smallest
// comfortable tap, and a row holding one field is that field's <label>, so
// a tap anywhere on the row lands in the field.

// Shared by the text fields. Each is shorter than its row, so the keyboard
// focus ring drawn around it (see index.css) stays inside the row.
// Placeholders use the secondary grey, not a fainter one: placeholder text
// needs the same 4.5:1 contrast as any other text.
const FIELD = 'min-w-0 rounded-md bg-transparent py-1 text-body text-label placeholder:text-label-2';

// The count fields (the stepper's and NumberRow's) keep their text as typed
// or pasted. Dropping what isn't a digit turned "2.5" into "25", ten times
// the eggs and the total, without a word; left as it is, a count that isn't
// a whole number fails the form's check on Save, which names the field.

// A titled group of rows: its title, an optional `hint` on how the rows work,
// the rows on their raised surface, then an optional footer, and the error
// Save found in this section, if any. `errorId` lets the field at fault point
// at that error (aria-describedby), so a screen reader reads the two together.
// `bare` leaves out the surface, for a control that brings its own, such as
// a segmented control. text-pretty keeps a lone word off a note's last line.
export function FormSection({ title, hint, footer, error, errorId, bare = false, children }) {
  const titleId = useId();
  const hintId = useId();
  // A titled list is a group named by its header, so moving into its
  // fields announces "How many, group" first, and its hint with it.
  const grouped = Boolean(title) && !bare;
  return (
    <div className="mt-4" role={grouped ? 'group' : undefined} aria-labelledby={grouped ? titleId : undefined} aria-describedby={grouped && hint ? hintId : undefined}>
      {title && <h3 id={titleId} className={`${hint ? '' : 'mb-1.5'} px-1 text-record font-black`}>{title}</h3>}
      {hint && <p id={hintId} className="mb-1.5 px-1 text-footnote text-pretty text-label-2">{hint}</p>}
      {bare ? children : <div className="rounded-card bg-surface-raised">{children}</div>}
      {footer && <p className="mt-1.5 px-1 text-footnote text-pretty text-label-2">{footer}</p>}
      {error && <p id={errorId} className="field-error mt-1.5 px-1 text-footnote text-pretty text-destructive">{error}</p>}
    </div>
  );
}

// One row. The hairline between rows starts where the text starts, as on
// iPhone, and the first row has none above it. A row is a <label> unless
// it holds more than one control (the stepper's buttons and field).
//
// When the label and its control don't fit side by side (large text), the
// control wraps onto a line of its own under the label, kept at the right
// (each control has ml-auto), rather than spilling past the sheet's edge.
// That's why every row's label is flex-auto: it asks for its full width,
// so the control is the one that moves. And its 6px above and below, which
// don't show on a 44px row, keep it off the row's edge when it's on its own.
const ROW_LABEL = 'min-w-0 flex-auto py-1.5 text-body';
function Row({ as: Tag = 'label', children }) {
  return (
    <Tag className="group/row block pl-4">
      <span className="flex min-h-11 flex-wrap items-center gap-x-3 border-t-[0.5px] border-separator pr-4 group-first/row:border-t-0">
        {children}
      </span>
    </Tag>
  );
}

// A count with − and + either side of it, for trays. + on an empty field
// gives 1, and − stops at 0. Typing the number works too. `spokenLabel` is
// for a form with two fields called "Trays": seen, the title above says which
// is which, but someone moving between fields hears only the field's name.
export function Stepper({ label, spokenLabel = label, value, onChange, decreaseLabel, increaseLabel, inputRef, invalid, describedBy }) {
  const fieldId = useId();
  const parsed = Number.parseInt(value, 10);
  const count = Number.isNaN(parsed) ? 0 : parsed;
  return (
    <Row as="div">
      <label htmlFor={fieldId} className={ROW_LABEL}>{label}</label>
      {/* Pulled 6px right, so the + circle (not its wider tap area) lines
          up with the other rows' values. */}
      <span className="-mr-[6px] ml-auto flex shrink-0 items-center">
        <StepButton label={decreaseLabel} disabled={count <= 0} onClick={() => onChange(String(count - 1))}>
          <Minus size={17} aria-hidden="true" />
        </StepButton>
        <input
          id={fieldId}
          ref={inputRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={spokenLabel}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          placeholder="0"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD} w-12 text-center tabular-nums`}
        />
        <StepButton label={increaseLabel} onClick={() => onChange(String(count + 1))}>
          <Plus size={17} aria-hidden="true" />
        </StepButton>
      </span>
    </Row>
  );
}

// A 44px tap target around a 32px drawn circle. At 0 the − is
// aria-disabled rather than disabled: a disabled button drops keyboard
// focus (it lands on the page), so instead the press is ignored here.
// Sized in px, not rem: it holds only a 17px icon, so large text has
// nothing in it to make room for, and growing it with the text would push
// the stepper past the edge of a phone.
function StepButton({ label, disabled = false, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
      className="flex size-[44px] shrink-0 items-center justify-center rounded-full text-tint aria-disabled:opacity-40 not-aria-disabled:hover:opacity-70 not-aria-disabled:active:opacity-50"
    >
      <span className="flex size-[32px] items-center justify-center rounded-full bg-fill">{children}</span>
    </button>
  );
}

// A whole number, right-aligned, such as loose eggs. `spokenLabel` as above.
export function NumberRow({ label, spokenLabel = label, value, onChange, inputRef, invalid, describedBy }) {
  return (
    <Row>
      <span className={ROW_LABEL}>{label}</span>
      <FitInput
        inputRef={inputRef}
        label={spokenLabel}
        inputMode="numeric"
        placeholder="0"
        value={value}
        onChange={onChange}
        invalid={invalid}
        describedBy={describedBy}
      />
    </Row>
  );
}

// An amount in pesos, right-aligned, with the ₱ in front of it. The phone
// shows its number pad with a decimal point (inputMode="decimal"). Away from
// the field, the amount reads the way the app writes money everywhere else,
// grouped in thousands ("1,580.00"); while it has focus, it shows the plain
// digits being typed ("1580.00"). The form only ever holds the plain digits:
// commas typed or pasted in ("1,580.00") are dropped as they arrive, so the
// linked prices and the checks on Save read the number as they always have.
export function MoneyRow({ label, value, onChange, inputRef, invalid, describedBy }) {
  return (
    <Row>
      <span className={ROW_LABEL}>{label}</span>
      <FitInput
        inputRef={inputRef}
        label={label}
        inputMode="decimal"
        prefix={CURRENCY}
        placeholder="0.00"
        value={value}
        restingValue={formatAmountInput(value)}
        onChange={(text) => onChange(text.replaceAll(',', ''))}
        invalid={invalid}
        describedBy={describedBy}
      />
    </Row>
  );
}

// A field as wide as its text (or its placeholder), so an amount's ₱ sits
// right against it, the way amounts are written. Fields don't size to their
// content by themselves, so an invisible copy of the text (₱ included) sits
// in the field's place and sets its size, and the field is laid over it.
// The ₱ is drawn in the room the copy leaves at the field's left, so it's
// inside the field's box, and the focus ring goes around the whole amount.
// A count has no ₱ to keep beside it, so it's at least 48px wide (as wide
// as the trays field), and its focus ring isn't a sliver around one digit.
// Past the cap, the copy is cut off and the field scrolls its text.
// The -mr-1 lines the text (not the field's padding) up with other rows.
//
// `restingValue` is what the field shows while it doesn't have focus (a
// money field's grouped amount); with focus it shows `value`, the text
// being typed. Fields without one show `value` either way.
function FitInput({ inputRef, label, inputMode, prefix = '', placeholder, value, restingValue = value, onChange, invalid, describedBy }) {
  const [editing, setEditing] = useState(false);
  const shown = editing ? value : restingValue;

  // Focus switches the field to the plain text at once: it's written into
  // the field here, not a moment later when React draws again, so whatever
  // comes next (a tap placing the cursor, a select-all) happens on the text
  // that will be edited. React then draws that same text, so it has nothing
  // to change. If the whole amount was already selected (Tab selects it),
  // the plain text is selected in its place.
  function startEditing(event) {
    const field = event.currentTarget;
    if (field.value !== value) {
      const wholeSelected = field.selectionStart === 0 && field.selectionEnd === field.value.length;
      field.value = value;
      if (wholeSelected) field.select();
    }
    setEditing(true);
  }

  return (
    <span className="relative -mr-1 ml-auto block max-w-40 min-w-0">
      <span
        aria-hidden="true"
        className={`invisible block overflow-hidden px-1 py-1 text-body whitespace-pre tabular-nums ${prefix ? '' : 'min-w-12'}`}
      >
        {prefix}{shown || placeholder}
      </span>
      {prefix && (
        // Grey with the placeholder, so an empty field reads "₱0.00" as one hint.
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-1 flex items-center text-body ${value === '' ? 'text-label-2' : 'text-label'}`}
        >
          {prefix}
        </span>
      )}
      <input
        ref={inputRef}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder={placeholder}
        value={shown}
        onFocus={startEditing}
        onBlur={() => setEditing(false)}
        onChange={(event) => onChange(event.target.value)}
        className={`${FIELD} absolute inset-0 size-full px-1 text-right tabular-nums`}
      />
    </span>
  );
}

// An on/off switch like iPhone's, drawn over a real checkbox with
// role="switch", so it's read out as "on" or "off". The checkbox is
// invisible but covers the switch, and the row is its label, so a tap
// anywhere on the row flips it. The track stands out from the row at 3:1
// or more either way (WCAG 1.4.11; off, the knob barely shows on the row, so
// the track is the switch's only outline): the money-in green when on, and
// label-2 grey when off, both 5.5:1 or more on the row in either theme. The
// knob is white, and dark in dark mode, where both tracks are light: its side
// says on or off, so it needs the same 3:1 from the track.
export function SwitchRow({ label, checked, onChange }) {
  return (
    <Row>
      <span className={ROW_LABEL}>{label}</span>
      <span className="relative ml-auto flex h-[31px] w-[51px] shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none opacity-0"
        />
        {/* The checkbox is invisible, so the focus ring goes on the track. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-label-2 peer-checked:bg-positive peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tint motion-safe:transition-colors motion-safe:duration-200"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 left-0.5 size-[27px] rounded-full bg-on-ink shadow-[0_3px_8px_rgba(0,0,0,0.15),0_1px_1px_rgba(0,0,0,0.16)] peer-checked:translate-x-5 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
        />
      </span>
    </Row>
  );
}

// The day, named the way the rest of the app names days ("Today",
// "Yesterday", "Wed, Dec 2"), in a grey pill like iPhone's date button. The
// real date field is invisible and covers the whole row, so a tap anywhere
// opens the phone's own date picker. That field is what keyboards and
// screen readers use, so the visible text is hidden from screen readers,
// which would otherwise read the date twice. A cleared date reads "None" in
// the same colour as a date.
export function DateRow({ value, onChange, today, inputRef, invalid, describedBy }) {
  return (
    <div className="group/row relative pl-4 first:rounded-t-card last:rounded-b-card has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-tint">
      {/* Wraps like Row (above) when large text leaves no room beside the label. */}
      <span aria-hidden="true" className="flex min-h-11 flex-wrap items-center gap-x-3 border-t-[0.5px] border-separator pr-4 group-first/row:border-t-0">
        <span className={ROW_LABEL}>Date</span>
        <span className="date-value ml-auto shrink-0 rounded-lg bg-fill px-3 py-1.5 text-body">
          {value ? periodName('daily', value, today) : 'None'}
        </span>
      </span>
      {/* 17px like the other fields: the phone zooms in on a smaller one, even an invisible one. */}
      <input
        ref={inputRef}
        type="date"
        aria-label="Date"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onClick={openPicker}
        className="absolute inset-0 size-full cursor-pointer appearance-none text-body opacity-0"
      />
    </div>
  );
}

// Desktop browsers open the calendar only from its small icon, so a click
// anywhere on the field asks for it; phones open their picker on any tap
// anyway. Older browsers lack showPicker, and it throws where a picker
// isn't allowed. Either way the field still works as usual.
function openPicker(event) {
  try {
    event.currentTarget.showPicker?.();
  } catch {
    // Nothing to do: the field opens its picker the usual way.
  }
}

// An optional free-text note, such as who bought the eggs. Its hint names
// what usually goes in it for this kind of entry: the customer for a sale
// (the default), the supplier for an expense. The field takes the rest of
// the row, but asks for at least 8rem: with large text that isn't there
// beside "Note", so it wraps under the label at full width, rather than
// squeezing its hint down to "Custo".
export function NoteRow({ value, onChange, placeholder = 'Customer or note' }) {
  return (
    <Row>
      <span className="shrink-0 py-1.5 text-body">Note</span>
      <input
        type="text"
        aria-label="Note"
        maxLength={500}
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${FIELD} -mr-1 flex-[1_1_8rem] px-1 text-right text-ellipsis`}
      />
    </Row>
  );
}
