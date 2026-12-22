import { useId, useLayoutEffect, useRef } from 'react';
import { Trash2, X } from 'lucide-react';
import { CardFace } from '../components/RecordCard';
import { entryOf } from '../lib/activity';
import { LISTS, listOf } from '../lib/board';
import { draftAmount, draftEntry } from '../lib/drafts';
import { formatCurrency } from '../lib/format';
import { formatDateTime } from '../lib/labels';
import { EditorSheet } from './EditorSheet';
import { ExpenseFields } from './ExpenseFields';
import { HarvestFields, HarvestFigures } from './HarvestFields';
import { SaleFields } from './SaleFields';

const FIELDS = { sale: SaleFields, expense: ExpenseFields, harvest: HarvestFields };
const TITLES = { sale: 'Sale', expense: 'Expense', harvest: 'Harvest' };
// The box to go to when something is wrong with a group of them.
const FIRST_BOX = { harvested: 'harvestedTrays', rejected: 'rejectedTrays' };

function saveLabel({ kind, record, draft, busy }) {
  if (busy === 'saving') return 'Saving…';
  if (record) return 'Save changes';
  const amount = draftAmount(draft);
  return amount === null ? `Save ${kind}` : `Save ${kind}: ${formatCurrency(amount)}`;
}

// The form for one card: over the whole screen on a phone, at the side of the
// board on a computer. The strip under its title shows the list it goes in and
// the card taking shape; at the side, the card does that in the list itself.
export function Editor({ editor, wide, today }) {
  const { form } = editor;
  const { kind, record, draft, kept, problem, failure, busy } = form;
  const formRef = useRef(null);
  const titleRef = useRef(null);
  const titleId = useId();
  const Fields = FIELDS[kind];
  const entry = draft ? draftEntry(draft) : entryOf(kind, record);
  const { title: listTitle } = LISTS.find(({ key }) => key === listOf(entry.kind, entry.record));

  // Runs again when the form moves between the sheet and the side.
  useLayoutEffect(() => { titleRef.current.focus({ preventScroll: true }); }, [wide]);

  // Goes to what Save found wrong; each press of Save makes a new `problem`.
  useLayoutEffect(() => {
    if (problem) formRef.current.elements[FIRST_BOX[problem.field] ?? problem.field].focus();
  }, [problem]);

  const content = (
    <form ref={formRef} className="editor" noValidate onSubmit={(event) => { event.preventDefault(); editor.save(); }}>
      <div className="editor-head">
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="title-focus text-name font-bold">{record ? TITLES[kind] : `New ${kind}`}</h2>
        <button type="button" className="editor-close round quiet" aria-label="Close" onClick={editor.close}>
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      <div className="editor-body">
        <div className="preview">
          <p className="goes-in">{record ? 'In' : 'Goes in'} <b>{listTitle}</b></p>
          <div className="card"><div className="card-face"><CardFace entry={entry} today={today} dated /></div></div>
        </div>
        <div className="fields">
          {/* Gone once there's something typed here for it to replace. */}
          {kept && !editor.dirty && (
            <div className="kept">
              <p>Your last {kind} wasn’t saved.</p>
              <button type="button" className="pill bg-card" onClick={() => editor.reopen(kept)}>Bring it back</button>
            </div>
          )}
          {draft ? <Fields draft={draft} onChange={editor.change} problem={problem} today={today} /> : <HarvestFigures record={record} />}
          {record && <p className="text-small text-muted">Added {formatDateTime(record.createdAt)}</p>}
        </div>
      </div>
      <div className="editor-foot">
        {failure && <p role="alert" className="field-error mt-0 mb-2">{failure}</p>}
        {/* Busy, the buttons say so rather than going grey: a disabled button
            would drop the keyboard's focus. Presses are ignored meanwhile. */}
        <div className="editor-buttons">
          {record && (
            <button type="button" className="delete pill" aria-disabled={Boolean(busy) || undefined} onClick={() => { if (!busy) editor.ask(true); }}>
              <Trash2 size={20} aria-hidden="true" />
              {busy === 'deleting' ? 'Deleting…' : 'Delete'}
            </button>
          )}
          {draft && <button type="submit" className="pill go main-button on-colour" aria-disabled={Boolean(busy) || undefined}>{saveLabel(form)}</button>}
        </div>
      </div>
    </form>
  );

  if (wide) return <aside className="editor-panel" data-editor aria-labelledby={titleId}>{content}</aside>;
  return <EditorSheet titleId={titleId} onClose={editor.close}>{content}</EditorSheet>;
}
