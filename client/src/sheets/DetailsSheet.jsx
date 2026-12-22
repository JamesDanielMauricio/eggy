import { useEffect, useRef, useState } from 'react';
import { CircleCheck, LoaderCircle, Pencil, Trash2 } from 'lucide-react';
import { Banner } from '../components/Banner';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { KindTile } from '../components/KindTile';
import { KIND_LABEL, TONE_CLASS } from '../components/kinds';
import { InsetList, ListRow } from '../components/ListGroup';
import { BarButton, BigButton, DoneButton, SaveButton, Sheet } from '../components/Sheet';
import { useToast } from '../components/Toast';
import { errorMessage } from '../lib/api';
import { activityEntries } from '../lib/activity';
import { expenseTotal } from '../lib/catalog';
import { formatCount, formatCurrency, formatEggs, formatTrays } from '../lib/format';
import { entryDate, formatDateTime } from '../lib/labels';
import { saleTotal, salePrices } from '../lib/salePricing';
import { ExpenseForm } from './ExpenseForm';
import { SaleForm } from './SaleForm';

const COLLECTIONS = { sale: 'sales', expense: 'expenses', harvest: 'harvests' };

// The same row as the Activity rows' entry, built from one record, so the
// amount and its sign and colour can never differ from the list's.
function entryOf(kind, record) {
  const only = { sales: [], expenses: [], harvests: [] };
  only[COLLECTIONS[kind]] = [record];
  return activityEntries(only)[0];
}

// The note is the one value that can be long, so it gets a row of its own:
// the value wraps beside the label (even in the middle of an unbroken run of
// letters) instead of pushing the page wider than the screen. ListRow's
// value only moves under its label when there's no room, and breaks only at
// spaces, which is right for dates and amounts but not for a long note.
function NoteRow({ note }) {
  return (
    <li className="group/row">
      <div className="flex pl-4">
        <span className="flex min-h-11 min-w-0 flex-1 items-start gap-3 border-t-[0.5px] border-separator py-2.5 pr-4 group-first/row:border-t-0">
          <span className="list-row-label shrink-0 text-body">Note</span>
          <span className={`details-note min-w-0 flex-1 text-right text-body [overflow-wrap:anywhere] ${note ? '' : 'text-label-2'}`}>{note || '—'}</span>
        </span>
      </div>
    </li>
  );
}

// One action under the rows: a full-width button, its icon and its words. A
// spinner takes the icon's place, at the same size, while it works, so the
// words don't move. aria-disabled rather than disabled while the server
// works, so keyboard focus isn't dropped. Like the rows above, its hairline
// starts where its content starts (the inner span) rather than at the list's
// edge.
function ActionRow({ icon: Icon, children, onClick, busy = false, disabled = false, destructive = false }) {
  return (
    <li className="group/row">
      <button
        type="button"
        aria-disabled={busy || disabled || undefined}
        onClick={busy || disabled ? undefined : onClick}
        className={`flex w-full pl-4 text-left text-body font-extrabold hover:bg-fill focus-visible:-outline-offset-2 active:bg-fill group-first/row:rounded-t-card group-last/row:rounded-b-card ${destructive ? 'text-destructive' : 'text-tint'} ${disabled && !busy ? 'opacity-50' : ''}`}
      >
        <span className="flex min-h-11 flex-1 items-center gap-3 border-t-[0.5px] border-separator pr-4 group-first/row:border-t-0">
          {busy ? <LoaderCircle size={20} className="motion-safe:animate-spin" aria-hidden="true" /> : <Icon size={20} aria-hidden="true" />}
          {children}
        </span>
      </button>
    </li>
  );
}

function DetailRows({ kind, record }) {
  const added = <ListRow label="Added" value={formatDateTime(record.createdAt)} />;
  if (kind === 'sale') {
    // Worked from the total and quantity, the same way the form fills its
    // price fields, so both show the same figures.
    const prices = salePrices({ basis: 'existing', amount: saleTotal(record).toFixed(2), quantity: record.quantity }, record.quantity);
    return (
      <InsetList>
        <ListRow label="Date" value={entryDate(record.date)} />
        <ListRow label="Size" value={record.eggSize} />
        <ListRow label="Quantity" value={`${formatTrays(record.quantity)} (${formatEggs(record.quantity)})`} />
        <ListRow label="Per tray" value={formatCurrency(Number(prices.perTray))} />
        <ListRow label="Per egg" value={formatCurrency(Number(prices.perEgg))} />
        <ListRow label="Total" value={formatCurrency(saleTotal(record))} />
        <NoteRow note={record.description} />
        {added}
      </InsetList>
    );
  }
  if (kind === 'expense') {
    return (
      <InsetList>
        <ListRow label="Date" value={entryDate(record.date)} />
        <ListRow label="Item" value={record.item} />
        <ListRow label="Quantity" value={formatCount(record.quantity)} />
        <ListRow label="Per item" value={formatCurrency(record.price)} />
        <ListRow label="Total" value={formatCurrency(expenseTotal(record))} />
        <NoteRow note={record.description} />
        {added}
      </InsetList>
    );
  }
  return (
    <InsetList>
      <ListRow label="Date" value={entryDate(record.date)} />
      <ListRow label="Harvested" value={formatEggs(record.harvested)} />
      <ListRow label="Rejected" value={formatEggs(record.rejected)} />
      <ListRow label="Good eggs" value={formatEggs(record.harvested - record.rejected)} />
      {added}
    </InsetList>
  );
}

// This sheet shows either the details or the edit form, one taking the
// other's place in the same scrolling panel, and the panel would keep its
// position. Edit is at the end of the details, so on a small phone the form
// would open partway down, its first field out of sight. As a `ref`, this is
// called when each one appears, and starts it at its top.
function startAtTop(element) {
  if (element) element.closest('.sheet-body').scrollTop = 0;
}

// One entry in full: its figures, and what can be done with it (mark a sale
// paid, edit a sale or expense, delete any entry). It is open while
// `entryKey` ("sale:<id>" and so on, from the Activity rows) is set. The
// record is read from the ledger on every render, so marking it paid updates
// the sheet in place. `actions` holds updateSale, updateSaleStatus,
// deleteSale, updateExpense, deleteExpense and deleteHarvest.
export function DetailsSheet({ entryKey, ledger, actions, today, onClose }) {
  const toast = useToast();
  const kind = entryKey?.split(':')[0];
  const id = entryKey?.slice(kind.length + 1);
  const live = entryKey ? ledger[COLLECTIONS[kind]]?.find((row) => row.id === id) : undefined;

  // The last record shown. Once the entry is closed (or deleted) the panel
  // still slides away for 0.2s; it keeps drawing this record meanwhile
  // instead of going blank mid-exit.
  const [held, setHeld] = useState(null);
  if (live && held?.record !== live) setHeld({ kind, record: live });
  const current = live ? { kind, record: live } : held;

  const [mode, setMode] = useState('view'); // 'view' or 'edit'
  const [editCount, setEditCount] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  // Which action is waiting on the server: 'paying', 'deleting' or null.
  const [working, setWorking] = useState(null);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Set the moment an action starts, before anything waits: two quick taps
  // can both arrive before React redraws, and the ledger refuses a second
  // write to the same collection with a message that isn't for the owner.
  const workingRef = useRef(false);
  const bannerRef = useRef(null);

  // Opening a (different) entry starts from its plain view, with nothing
  // left over from the last one. Closing changes little here, so a sheet
  // that was editing doesn't flip to the view while it slides away; but a
  // question closes with the sheet, or it would stay up over the page (the
  // sheet closes by itself when a refresh finds its entry gone).
  const [shownKey, setShownKey] = useState(null);
  if (entryKey !== shownKey) {
    setShownKey(entryKey);
    setConfirmingDelete(false);
    setConfirmingDiscard(false);
    if (entryKey) {
      setMode('view');
      setEditCount((count) => count + 1);
      setDirty(false);
      setSaving(false);
      setError('');
    }
  }

  // An entry that is gone from the ledger (deleted here, or removed by a
  // refresh) has nothing left to show.
  useEffect(() => {
    if (entryKey && !live) onClose();
  }, [entryKey, live, onClose]);

  // The banner sits at the top, and the action that failed may be at the
  // bottom, so on a short screen the banner may be scrolled out of view.
  useEffect(() => {
    if (error) bannerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  const record = current?.record;
  const entry = current ? entryOf(current.kind, current.record) : null;

  // Runs one of the server actions, showing progress, and keeps the sheet
  // open with a banner if it fails.
  async function run(label, request, failure, onSuccess) {
    if (workingRef.current) return;
    workingRef.current = true;
    setWorking(label);
    setError('');
    try {
      await request();
      onSuccess();
    } catch (err) {
      setError(errorMessage(err, failure));
    } finally {
      workingRef.current = false;
      setWorking(null);
    }
  }

  function markPaid() {
    run(
      'paying',
      () => actions.updateSaleStatus(record.id, 'paid'),
      'Could not mark this sale as paid. Please try again.',
      () => toast('Marked as paid'),
    );
  }

  function deleteEntry() {
    const remove = { sale: actions.deleteSale, expense: actions.deleteExpense, harvest: actions.deleteHarvest }[current.kind];
    const name = current.kind;
    run(
      'deleting',
      () => remove(record.id),
      `Could not delete this ${name}. Please try again.`,
      () => {
        toast(`${KIND_LABEL[name]} deleted`);
        onClose();
      },
    );
  }

  // The edit form's save: waits for the server, then returns to the details
  // (now showing the new figures). A rejection reaches the form, which shows
  // why and keeps what was typed.
  async function saveEdit(payload) {
    const save = current.kind === 'sale' ? actions.updateSale : actions.updateExpense;
    await save(record.id, payload);
    toast('Changes saved');
    setDirty(false);
    setMode('view');
  }

  function cancelEdit() {
    if (saving) return;
    if (dirty) setConfirmingDiscard(true);
    else setMode('view');
  }

  // The owner's Back (a computer's Back button or Alt+←, Safari's swipe)
  // while a question is up gives that question its safe answer, Cancel or
  // Keep editing, rather than closing the sheet out from under it.
  function answerBack() {
    if (confirmingDelete) setConfirmingDelete(false);
    else if (confirmingDiscard) setConfirmingDiscard(false);
    else return false;
    return true;
  }

  const editing = mode === 'edit' && current && current.kind !== 'harvest';
  const title = !current ? '' : editing ? `Edit ${current.kind}` : KIND_LABEL[current.kind];

  return (
    <>
      <Sheet
        open={!!entryKey}
        onClose={onClose}
        title={title}
        leading={editing ? <BarButton onClick={cancelEdit}>Cancel</BarButton> : null}
        trailing={editing ? null : <DoneButton />}
        footer={editing ? <SaveButton form="edit-form" kind={current.kind} busy={saving}>Save changes</SaveButton> : null}
        dirty={editing && dirty}
        discardTitle="Discard your changes?"
        // While anything waits on the server the sheet can't be dismissed, so
        // a failure always has this sheet to show its banner in.
        busy={working !== null || saving}
        onBack={answerBack}
        fitContent
      >
        {current && editing && (
          <div ref={startAtTop}>
            {current.kind === 'sale' ? (
              <SaleForm
                key={`edit-${editCount}`}
                id="edit-form"
                sale={record}
                sales={ledger.sales}
                today={today}
                onSubmit={saveEdit}
                onDirtyChange={setDirty}
                onSavingChange={setSaving}
              />
            ) : (
              <ExpenseForm
                key={`edit-${editCount}`}
                id="edit-form"
                expense={record}
                expenses={ledger.expenses}
                today={today}
                onSubmit={saveEdit}
                onDirtyChange={setDirty}
                onSavingChange={setSaving}
              />
            )}
          </div>
        )}
        {current && !editing && (
          <div ref={startAtTop} className="pt-2">
            {error && (
              <div ref={bannerRef} className="mb-4">
                <Banner raised>{error}</Banner>
              </div>
            )}
            <div className="flex flex-col items-center pb-5 text-center">
              <KindTile kind={current.kind} item={current.kind === 'expense' ? record.item : undefined} size={56} />
              {/* The words of the row that was tapped, so it's plain that this
                  is the same record. */}
              <p className="details-title mt-2.5 text-title3 text-balance">{entry.title}</p>
              <p className={`details-amount text-sheet-amount tabular-nums ${TONE_CLASS[entry.tone]}`}>{entry.amountText}</p>
              {current.kind === 'sale' && (entry.pending ? (
                <p className="unpaid-tag mt-1.5 rounded-full bg-utang px-3 py-1 text-subhead font-extrabold text-on-kind">Unpaid · utang</p>
              ) : (
                <p className="mt-1 inline-flex items-center gap-1.5 text-subhead text-positive">
                  <CircleCheck size={17} aria-hidden="true" />
                  Paid
                </p>
              ))}
            </div>
            {/* For an unpaid sale this is the main thing to do here, so it's a
                big button by the amount, not one more row at the bottom. */}
            {current.kind === 'sale' && entry.pending && (
              <div className="pb-5">
                <BigButton kind="sale" onClick={markPaid} busy={working === 'paying'} disabled={working !== null}>
                  {working === 'paying' ? 'Marking…' : 'Mark as paid'}
                </BigButton>
              </div>
            )}
            {/* InsetList is on the surface colour, which in dark mode is almost
                the sheet's own, so the lists would have no clear edge. Forms
                in sheets use the raised colour for this; the wrapper gives
                these lists the same. */}
            <div className="[&>ul]:bg-surface-raised">
              <DetailRows kind={current.kind} record={record} />
            </div>
            <div className="mt-6 [&>ul]:bg-surface-raised">
              <InsetList>
                {current.kind !== 'harvest' && (
                  <ActionRow icon={Pencil} onClick={() => { setError(''); setMode('edit'); }} disabled={working !== null}>Edit</ActionRow>
                )}
                <ActionRow icon={Trash2} onClick={() => setConfirmingDelete(true)} busy={working === 'deleting'} disabled={working !== null} destructive>
                  {working === 'deleting' ? 'Deleting…' : 'Delete'}
                </ActionRow>
              </InsetList>
            </div>
          </div>
        )}
      </Sheet>
      {/* Outside the sheet, so each question is its own dialog over it. */}
      <ConfirmDialog
        open={confirmingDelete}
        title={`Delete this ${current?.kind ?? 'entry'}?`}
        message="This can’t be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => { setConfirmingDelete(false); deleteEntry(); }}
        onCancel={() => setConfirmingDelete(false)}
      />
      <ConfirmDialog
        open={confirmingDiscard}
        title="Discard your changes?"
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onConfirm={() => { setConfirmingDiscard(false); setDirty(false); setMode('view'); }}
        onCancel={() => setConfirmingDiscard(false)}
      />
    </>
  );
}
