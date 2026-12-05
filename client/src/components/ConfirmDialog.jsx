import { useId, useLayoutEffect, useRef } from 'react';
import { DialogToastHost } from './Toast';

// A question with two answers ("Discard this sale?" — Keep editing / Discard)
// on its own native <dialog>. showModal() puts it above anything already
// open, a sheet included, and keeps keyboard focus inside it until it's
// answered. Focus starts on the question's title, as a sheet's does (see
// Sheet), so neither answer looks pressed, and the first Tab reaches the
// cancel button, the safe answer. When the dialog closes, the browser hands
// focus back to where it was.
export function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel = 'Cancel', destructive = false, onConfirm, onCancel }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) {
      dialog.showModal();
      titleRef.current.focus({ preventScroll: true });
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Escape answers "cancel". Cancelling the event keeps the browser from
  // closing the dialog itself, so the parent's state stays in charge.
  function handleCancel(event) {
    // When the browser won't let the page keep it open (Escape again with no
    // tap in between), it closes anyway and handleClose reports it.
    if (!event.cancelable) return;
    event.preventDefault();
    onCancel();
  }

  // A close the app didn't ask for counts as cancelling. The browser
  // announces a close (this event) a moment after it happens, so if the
  // dialog has been opened again in between (Keep editing, then Cancel again
  // straight away), the announcement is about the close the app asked for,
  // and the question asked again stays up.
  function handleClose() {
    if (dialogRef.current.open) return;
    if (open) onCancel();
  }

  // Nothing in this dialog clips what's inside it (overflow-visible replaces
  // the browser's own overflow: auto for dialogs), so nothing can cut into a
  // button's keyboard focus ring. These buttons run to the dialog's edges, so
  // their ring is drawn just inside them (index.css), following each
  // button's corners, rather than outside, where it stood square past the
  // dialog's rounded corners. Instead of the dialog trimming the buttons'
  // pressed background to its rounded corners, each button rounds its own
  // outer corner.
  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={message ? messageId : undefined}
      className="confirm m-auto w-[270px] max-w-[calc(100%-2rem)] overflow-visible rounded-[14px] bg-surface-raised p-0 text-label shadow-[0_8px_32px_rgba(0,0,0,0.2)] backdrop:bg-black/20 dark:backdrop:bg-black/40"
      onCancel={handleCancel}
      onClose={handleClose}
    >
      <div className="px-4 pt-5 pb-4 text-center">
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="dialog-title text-headline">{title}</h2>
        {message && <p id={messageId} className="mt-1 text-footnote">{message}</p>}
      </div>
      <div className="grid grid-cols-2 border-t-[0.5px] border-separator">
        <button type="button" onClick={onCancel} className="min-h-11 rounded-bl-[14px] px-2 text-body font-semibold text-tint hover:bg-fill active:bg-fill">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`min-h-11 rounded-br-[14px] border-l-[0.5px] border-separator px-2 text-body hover:bg-fill active:bg-fill ${destructive ? 'text-destructive' : 'text-tint'}`}
        >
          {confirmLabel}
        </button>
      </div>
      {/* Toasts show above this dialog while it's open (see Toast). The host
          is position: fixed, so it sits at the usual spot near the bottom of
          the screen, not inside this small box. */}
      <DialogToastHost active={open} />
    </dialog>
  );
}
