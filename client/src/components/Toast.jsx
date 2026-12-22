import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

// A message that goes away by itself: what just happened, sometimes with a
// button to take it back. It waits while it's pointed at or holds the focus, so
// it can't vanish from under a thumb or a slow reader. Something that failed
// never goes here, because it has to stay until it's dealt with (see Banner).
export function Toast({ toast, onHide }) {
  const [held, setHeld] = useState(false);
  // What had the focus before the toast did, to hand it back.
  const before = useRef(null);

  // Its buttons go when it does, without saying they were left.
  if (!toast && held) setHeld(false);

  useEffect(() => {
    if (!toast || held) return;
    const timer = setTimeout(onHide, toast.action ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [toast, held, onHide]);

  function handleFocus(event) {
    setHeld(true);
    if (!event.currentTarget.contains(event.relatedTarget)) before.current = event.relatedTarget;
  }

  function dismiss() {
    onHide();
    if (before.current?.isConnected) before.current.focus({ preventScroll: true });
  }

  return (
    <div
      className="toast"
      data-on={toast ? '' : undefined}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={handleFocus}
      onBlur={() => setHeld(false)}
    >
      <p role="status" className="min-w-0 flex-1 py-2 text-pretty">{toast?.message}</p>
      {toast?.action && (
        <button type="button" className="pill toast-action on-colour shrink-0" onClick={() => { onHide(); toast.action.run(); }}>
          {toast.action.label}
        </button>
      )}
      {toast && (
        <button type="button" className="round on-colour" aria-label="Dismiss" onClick={dismiss}>
          <X size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
