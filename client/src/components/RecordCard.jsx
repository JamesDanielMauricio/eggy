import { memo } from 'react';
import { AlignLeft, Calendar, Check, Clock } from 'lucide-react';
import { dueLabel } from '../lib/board';
import { formatCount, formatCurrency, formatEggs, formatTrays } from '../lib/format';
import { periodName } from '../lib/labels';
import { Egg } from './Egg';
import { labelColour } from './labelColours';

const WHAT = {
  sale: (sale) => formatTrays(sale.quantity),
  expense: (expense) => `${formatCount(expense.quantity)} × ${formatCurrency(expense.price)}`,
  harvest: (harvest) => formatEggs(harvest.harvested),
};

// What's written on a card. An unpaid one leads with its note, because that's
// who owes. `dated` adds the day, for a card that isn't under a day's heading.
// Spans throughout, as it's drawn inside a button.
export function CardFace({ entry, today, dated = false, saving = false }) {
  const { kind, record, pending, date } = entry;
  const note = record.description;
  const label = kind === 'sale' ? record.eggSize : record.item;
  const money = kind === 'expense' ? 'text-money-out' : pending ? '' : 'text-money-in';
  return (
    <>
      {pending && <span className={`mb-1 block ${note ? 'font-bold' : 'text-muted'}`}>{note || 'No name added'}</span>}
      {label && (
        <span className="size-tag" style={{ background: labelColour(label) }}>
          {kind === 'sale' && <Egg size={label} scale={0.58} />}
          {label}
        </span>
      )}
      <span className="card-main">
        <b>{WHAT[kind](record)}</b>
        {kind === 'harvest'
          ? <span className="text-muted">{formatCount(record.rejected)} rejected</span>
          : <b className={`ml-auto ${money}`}>{entry.amountText}</b>}
      </span>
      {(pending || dated || note || saving) && (
        <span className="card-more">
          {pending && <span className="due"><Clock size={15} aria-hidden="true" />{date ? dueLabel(date, today) : 'No date'}</span>}
          {dated && !pending && <span><Calendar size={15} aria-hidden="true" />{date ? periodName('daily', date, today) : 'No date'}</span>}
          {note && !pending && <span><AlignLeft size={15} aria-hidden="true" /><span className="min-w-0">{note}</span></span>}
          {saving && !pending && <span>Saving…</span>}
        </span>
      )}
    </>
  );
}

// A record on the board. Memoised, because a year's board has hundreds and
// typing in a form beside them mustn't draw them all again. `tabStop` marks
// the one card of its list that Tab stops at.
export const RecordCard = memo(function RecordCard({ entry, today, tabStop, saving, formOpen, isNew, onOpen, onPay }) {
  return (
    <div className="card" data-card={entry.key} data-saving={saving || undefined} data-form-open={formOpen || undefined} data-new={isNew || undefined}>
      <button type="button" className="card-face" tabIndex={tabStop ? 0 : -1} onClick={() => onOpen(entry.key)}>
        <CardFace entry={entry} today={today} saving={saving} />
      </button>
      {entry.pending && !formOpen && (
        // Kept while it saves, so the keyboard's focus stays on it.
        <button type="button" className="mark-paid pill" tabIndex={tabStop ? 0 : -1} aria-disabled={saving || undefined} onClick={() => onPay(entry.key)}>
          {!saving && <Check size={18} aria-hidden="true" />}
          {saving ? 'Saving…' : 'Mark as paid'}
        </button>
      )}
    </div>
  );
});

// The card a form is filling in, in the list it will go to.
export function DraftCard({ entry, today }) {
  return (
    <div className="card card-draft" data-draft>
      <div className="card-face"><CardFace entry={entry} today={today} dated /></div>
    </div>
  );
}
