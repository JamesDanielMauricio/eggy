import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { errorMessage } from '../lib/api';

// The save machinery the sale, expense and harvest forms share: checking the
// form, the double-tap guard, the failure banner and telling the sheet about
// unsaved input. It lives in one hook so the three forms can't drift apart,
// each one keeping only what is its own: its fields and its rules.
//
//   dirty            whether the form holds input that would be lost
//   fields           { fieldName: ref } for every field findProblem can name
//   findProblem()    the first rule broken, as { field, message }, or null
//   buildPayload()   what to send, called only once findProblem found nothing
//   onSubmit         the sheet's save: takes the payload, returns a promise
//   failureFallback  the banner's words if the failure carries none of its own
export function useEntryForm({ dirty, onDirtyChange, onSavingChange, fields, findProblem, buildPayload, onSubmit, failureFallback }) {
  // What the last Save found wrong ({ field, message }), or null.
  const [problem, setProblem] = useState(null);
  // Why the last save failed, for the banner.
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  // Set the moment a save starts, before anything waits. Two quick taps on
  // Save can both arrive before React has re-rendered, so both would still
  // read `saving` as false; the ref already says true for the second one.
  const savingRef = useRef(false);
  const errorId = useId();
  const bannerRef = useRef(null);

  // Tell the sheet whenever dirty changes, so leaving asks first. An effect
  // event always calls the latest onDirtyChange, so the effect needn't run
  // again just because the parent passed a new function.
  const reportDirty = useEffectEvent((value) => onDirtyChange?.(value));
  useEffect(() => {
    reportDirty(dirty);
  }, [dirty]);

  // Once the message is on screen, focus goes to the field at fault, so a
  // screen reader reads the field together with the message describing it.
  // Every failed Save sets a new object, so the same mistake twice still
  // moves focus back. (An effect event, because `fields` is a new object on
  // every render and must not re-run this effect.)
  const focusField = useEffectEvent((name) => fields[name]?.current?.focus());
  useEffect(() => {
    if (problem) focusField(problem.field);
  }, [problem]);

  // The banner sits at the top of the form, which can be scrolled out of
  // view on a short screen (the keyboard takes half of it).
  useEffect(() => {
    if (failure) bannerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [failure]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (savingRef.current) return; // a second tap while this save runs
    const found = findProblem();
    setProblem(found);
    if (found) return;
    savingRef.current = true;
    setSaving(true);
    onSavingChange?.(true);
    setFailure('');
    try {
      await onSubmit(buildPayload());
    } catch (err) {
      setFailure(errorMessage(err, failureFallback));
    } finally {
      savingRef.current = false;
      setSaving(false);
      onSavingChange?.(false);
    }
  }

  // Which field and section show the problem, if any.
  const invalid = (field) => problem?.field === field;
  const described = (field) => (invalid(field) ? errorId : undefined);
  const errorFor = (...names) => (names.includes(problem?.field) ? problem.message : null);

  return { saving, failure, bannerRef, errorId, handleSubmit, invalid, described, errorFor };
}
