import { useState } from 'react';
import { BarButton, SaveButton, Sheet, useSheet } from '../components/Sheet';
import { Segmented } from '../components/Segmented';
import { KINDS, KIND_LABEL, RECORD_LABEL } from '../components/kinds';
import { useToast } from '../components/Toast';
import { expenseTotal } from '../lib/catalog';
import { formatCount, formatCurrency, formatShortDate } from '../lib/format';
import { saleTotal } from '../lib/salePricing';
import { ExpenseForm } from './ExpenseForm';
import { HarvestForm } from './HarvestForm';
import { SaleForm } from './SaleForm';

const KIND_OPTIONS = KINDS.map((kind) => ({ value: kind, label: KIND_LABEL[kind], kind }));
const NOTHING_DIRTY = { sale: false, expense: false, harvest: false };

// Every form sits in the same grid cell; the ones not showing are invisible.
// They take no height while Save is at the end of the form (see Sheet's
// `footer`), or it would come after the tallest form, not the one showing.
const stackedClass = (hidden) => `[grid-area:1/1] ${hidden ? 'invisible group-data-footer-inside/sheet:h-0 group-data-footer-inside/sheet:overflow-hidden' : ''}`;

// Cancel, in the sheet's top bar. It's a component of its own because
// useSheet() only reaches the sheet from inside it: called in AddSheet's
// own body, which sits outside the sheet, it would get a stand-in that
// does nothing, and Cancel would be dead.
function CancelButton() {
  const { requestClose } = useSheet();
  return <BarButton onClick={requestClose}>Cancel</BarButton>;
}

// Recording a new entry: the Record buttons open it on whichever kind they
// name, and Record on the Records screen on Sale. The type control switches
// between the three forms; the Save button at the bottom submits the one
// showing.
// After a save the sheet closes and a toast confirms it. Mount it once and
// toggle `open`, like any Sheet. `actions` holds addSale, addExpense and
// addHarvest, which resolve with the saved entry.
export function AddSheet({ open, initialKind, ledger, actions, today, onClose }) {
  const toast = useToast();
  const [kind, setKind] = useState(initialKind ?? 'sale');
  // How many times the sheet has opened. The forms are keyed on it, so
  // every opening builds them afresh: empty fields, and starting values (the
  // last size or item) worked out from the ledger as it is now. Without
  // it, a sheet reopened before its closing slide finished would come back
  // holding the old input.
  const [openCount, setOpenCount] = useState(0);
  const [dirty, setDirty] = useState(NOTHING_DIRTY);
  const [saving, setSaving] = useState(false);

  // Each opening starts on the kind asked for, with nothing dirty. This sets
  // state while rendering, React's pattern for following a prop change
  // without an extra pass through an effect.
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setKind(initialKind ?? 'sale');
      setOpenCount((count) => count + 1);
      setDirty(NOTHING_DIRTY);
      setSaving(false);
    }
  }

  // Each form reports when it gains or loses unsaved input. Keeping the same
  // object when nothing changed saves a needless re-render.
  const markDirty = (form) => (isDirty) => setDirty((all) => (all[form] === isDirty ? all : { ...all, [form]: isDirty }));
  const dirtyForms = KINDS.filter((form) => dirty[form]);
  const discardTitle = dirtyForms.length > 1 ? 'Discard these entries?' : `Discard this ${dirtyForms[0] ?? kind}?`;

  // A back-dated entry's toast says which day it went to, so it doesn't seem
  // lost. Shared by all three kinds of entry.
  const forDay = (date) => (date === today ? '' : ` · for ${formatShortDate(date)}`);

  // Waits for the server: nothing appears in the ledger until it confirms.
  // If it fails, the rejection reaches the form, which shows why.
  async function saveSale(payload) {
    const saved = await actions.addSale(payload);
    toast(`Sale saved · ${formatCurrency(saleTotal(saved))}${forDay(saved.date)}`);
    onClose();
  }

  async function saveExpense(payload) {
    const saved = await actions.addExpense(payload);
    toast(`Expense saved · ${formatCurrency(expenseTotal(saved))}${forDay(saved.date)}`);
    onClose();
  }

  async function saveHarvest(payload) {
    const saved = await actions.addHarvest(payload);
    toast(`Harvest saved · ${formatCount(saved.harvested - saved.rejected)} good eggs${forDay(saved.date)}`);
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={RECORD_LABEL[kind]}
      leading={<CancelButton />}
      footer={<SaveButton form={`${kind}-form`} kind={kind} busy={saving}>{`Save ${kind}`}</SaveButton>}
      dirty={dirtyForms.length > 0}
      discardTitle={discardTitle}
      busy={saving}
      // As tall as the form, up to the usual height, rather than always that
      // tall, so a tall phone shows no empty band under the last row.
      fitContent
    >
      <div className="pt-2">
        {/* Locked while a save runs, like the form itself, so the form
            being saved can't be swapped out of sight. */}
        <fieldset disabled={saving} className="min-w-0">
          <Segmented raised name="entry-type" label="Entry type" options={KIND_OPTIONS} value={kind} onChange={setKind} />
        </fieldset>
        {/* All three forms stay mounted while the sheet is open, so switching
            type and back loses nothing. They share one grid cell, so the
            sheet is as tall as the tallest form and doesn't jump (taking
            the type control with it) when the type changes. A form not
            showing is invisible but still takes its space (except on a
            short screen, see stackedClass); `inert` keeps
            it out of the tab order and away from screen readers, which
            `hidden` would have done by removing its space too.
            The column is minmax(0, 1fr), not the default auto: an auto
            column grows to fit the widest form's longest unbreakable row,
            which with large text pushed every form past the sheet's edge. */}
        <div className="grid grid-cols-[minmax(0,1fr)]">
          <div className={stackedClass(kind !== 'sale')} inert={kind !== 'sale'}>
            <SaleForm
              key={`sale-${openCount}`}
              id="sale-form"
              sales={ledger.sales}
              today={today}
              onSubmit={saveSale}
              onDirtyChange={markDirty('sale')}
              onSavingChange={setSaving}
            />
          </div>
          <div className={stackedClass(kind !== 'expense')} inert={kind !== 'expense'}>
            <ExpenseForm
              key={`expense-${openCount}`}
              id="expense-form"
              expenses={ledger.expenses}
              today={today}
              onSubmit={saveExpense}
              onDirtyChange={markDirty('expense')}
              onSavingChange={setSaving}
            />
          </div>
          <div className={stackedClass(kind !== 'harvest')} inert={kind !== 'harvest'}>
            <HarvestForm
              key={`harvest-${openCount}`}
              id="harvest-form"
              today={today}
              onSubmit={saveHarvest}
              onDirtyChange={markDirty('harvest')}
              onSavingChange={setSaving}
            />
          </div>
        </div>
      </div>
    </Sheet>
  );
}
