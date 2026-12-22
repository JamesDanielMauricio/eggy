import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { errorMessage } from '../lib/api';
import { draftOf, draftPayload, draftProblem, isDirty, newDraft } from '../lib/drafts';

const ROWS = { sale: 'sales', expense: 'expenses', harvest: 'harvests' };

// The one form that can be open: what it holds, whether it's saving, and what
// went wrong. It's kept here rather than in the form itself, so that turning a
// tablet, which swaps the full-screen form for the one at the side, loses
// nothing, and so that a form closed by mistake can be brought back.
//
// `form.draft` is what's typed and `form.start` how it opened. A saved harvest
// can't be changed, so its form has no draft, only the record.
export function useEditor(ledger, { onSaved, onDeleted, onClosed, onGone }) {
  const [form, setForm] = useState(null);
  // A ref besides form.busy: two taps in one moment both see the old state.
  const busy = useRef(false);
  const opened = useRef(0);
  // A save can finish long after it began, so what it calls is read then.
  const latest = useRef(null);
  useLayoutEffect(() => { latest.current = { onSaved, onDeleted, onClosed, onGone }; });

  const dirty = Boolean(form?.draft) && isDirty(form.draft, form.start);
  const patch = (fields) => setForm((now) => now && { ...now, ...fields });

  function openForm(fields) {
    opened.current += 1; // a number of its own, so each form starts afresh
    setForm({ record: null, draft: null, start: null, kept: null, problem: null, failure: '', busy: null, asking: false, ...fields, n: opened.current });
  }

  // `from` is where the focus goes back to if nothing is saved. `kept` is a form
  // closed unsaved just before, for this one to offer back.
  function add({ kind, date, paid, from, kept }) {
    const draft = newDraft(kind, { ledger, date, paid });
    openForm({ kind, draft, start: draft, from, kept });
  }

  function open(entry, from) {
    const { kind, record } = entry;
    const draft = kind === 'harvest' ? null : draftOf(kind, record);
    openForm({ kind, record, draft, start: draft, from });
  }

  // Back, Escape and ✕. Answers true when it has to stay open: a failed save
  // must have a form to say so in, with everything typed still there.
  function close() {
    if (busy.current) return true;
    if (form) {
      setForm(null);
      latest.current.onClosed(form, dirty);
    }
    return false;
  }

  // Before showing something else where the form is. False means it stays.
  function leave() {
    if (!form) return true;
    if (busy.current) return false;
    if (dirty) {
      patch({ failure: `Save this ${form.kind} or close it first.` });
      return false;
    }
    setForm(null);
    return true;
  }

  // Runs one request with the form showing that it's busy, then closes the form
  // and calls `then`. If it fails, the form says so and stays.
  async function run(what, request, fallback, then) {
    busy.current = true;
    patch({ busy: what, problem: null, failure: '', asking: false });
    let done;
    try {
      done = await request();
    } catch (err) {
      busy.current = false;
      patch({ busy: null, failure: errorMessage(err, fallback) });
      return;
    }
    // Still busy until the form is closed, or a card the owner deleted here
    // would be taken for one deleted on another phone (below).
    setForm(null);
    busy.current = false;
    then(done);
  }

  function save() {
    if (busy.current || !form?.draft) return;
    const { kind, draft, record } = form;
    const problem = draftProblem(draft);
    if (problem) {
      patch({ problem, failure: '' });
      return;
    }
    if (record && !dirty) { // nothing was changed, so there's nothing to send
      close();
      return;
    }
    const send = record
      ? { sale: ledger.updateSale, expense: ledger.updateExpense }[kind]
      : { sale: ledger.addSale, expense: ledger.addExpense, harvest: ledger.addHarvest }[kind];
    const payload = draftPayload(draft);
    run(
      'saving',
      () => (record ? send(record.id, payload) : send(payload)),
      record ? `Could not update this ${kind}. Please try again.` : `Could not save your ${kind}. Please try again.`,
      (saved) => latest.current.onSaved({ kind, record: saved, isNew: !record }),
    );
  }

  function remove() {
    if (busy.current) return;
    const { kind, record } = form;
    const send = { sale: ledger.deleteSale, expense: ledger.deleteExpense, harvest: ledger.deleteHarvest }[kind];
    run('deleting', () => send(record.id), `Could not delete this ${kind}. Please try again.`, () => latest.current.onDeleted({ kind, record }));
  }

  // The open card was changed or deleted on another phone. A change shows in
  // the form unless something has been typed, which is kept.
  const followRecord = useEffectEvent((rows) => {
    if (!rows || busy.current) return;
    const record = rows.find((row) => row.id === form.record.id);
    if (record === form.record) return;
    if (!record) {
      setForm(null);
      latest.current.onGone(form.kind);
    } else if (dirty || !form.draft) {
      patch({ record });
    } else {
      const draft = { ...draftOf(form.kind, record), unit: form.draft.unit };
      patch({ record, draft, start: draft });
    }
  });
  const rows = form?.record ? ledger[ROWS[form.kind]] : null;
  useEffect(() => followRecord(rows), [rows]);

  return {
    form, dirty, add, open, close, leave, save, remove,
    reopen: (closed) => openForm({ ...closed, kept: null, problem: null, failure: '', busy: null, asking: false }),
    change: (draft) => { if (!busy.current) patch({ draft, problem: null, failure: '' }); },
    ask: (asking) => patch({ asking }),
  };
}
