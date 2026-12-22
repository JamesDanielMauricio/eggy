import { useId, useLayoutEffect, useRef } from 'react';
import { useBackLayer } from '../lib/useBackLayer';

// A question with two answers, over everything else. It's in the page only
// while it's being asked. showModal() puts it above whatever is open, a form
// included, and keeps the keyboard inside it until it's answered. Focus starts
// on the question, so neither answer looks pressed, and the first Tab reaches
// the safe one. Back and Escape both mean "no".
export function ConfirmDialog({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    titleRef.current.focus({ preventScroll: true });
    // Closing it, rather than only removing it, hands the focus back.
    return () => dialog.close();
  }, []);

  useBackLayer(true, onCancel);

  function handleCancel(event) {
    // Escape twice in a row can't be refused; handleClose hears about that one.
    if (!event.cancelable) return;
    event.preventDefault();
    onCancel();
  }

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      className="confirm"
      onCancel={handleCancel}
      onClose={() => { if (!dialogRef.current.open) onCancel(); }}
    >
      <h2 id={titleId} ref={titleRef} tabIndex={-1} className="title-focus text-name font-bold">{title}</h2>
      <p id={messageId} className="mt-1">{message}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="confirm-no pill flex-1 bg-soft hover:bg-softer" onClick={onCancel}>{cancelLabel}</button>
        <button type="button" className="confirm-yes pill delete flex-1" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}
