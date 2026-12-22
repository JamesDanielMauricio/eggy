import { useLayoutEffect, useRef } from 'react';

// The form over the whole screen, on a phone. A native <dialog> opened with
// showModal(), which keeps the keyboard and screen readers in it and sends
// Escape, and on Android the Back button, here as a `cancel`. It's in the page
// only while it's open. `onClose` answers true when the form has to stay (a
// save is running).
export function EditorSheet({ titleId, onClose, children }) {
  const ref = useRef(null);
  const focusBefore = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    // Closing it, rather than only removing it, hands the focus back.
    return () => dialog.close();
  }, []);

  // An iPhone's keyboard lies over the page instead of making it smaller, and
  // would cover Save and the field being typed in. So the form is as tall as
  // the part of the screen that can be seen. (Android makes the page itself
  // smaller, and then this changes nothing.)
  useLayoutEffect(() => {
    const seen = window.visualViewport;
    if (!seen) return;
    const dialog = ref.current;
    function fit() {
      if (seen.scale > 1.01) return; // zoomed in with two fingers: leave it be
      dialog.style.top = `${seen.offsetTop}px`;
      dialog.style.height = `${seen.height}px`;
    }
    function fitAndFollow() {
      fit();
      if (dialog.contains(document.activeElement) && document.activeElement.matches('input')) document.activeElement.scrollIntoView({ block: 'nearest' });
    }
    fit();
    seen.addEventListener('resize', fitAndFollow);
    seen.addEventListener('scroll', fit);
    return () => {
      seen.removeEventListener('resize', fitAndFollow);
      seen.removeEventListener('scroll', fit);
    };
  }, []);

  function handleCancel(event) {
    if (event.target !== ref.current) return;
    // Browsers stop a page from refusing over and over (Escape twice with no
    // tap in between): then it closes regardless and handleClose decides.
    if (!event.cancelable) {
      focusBefore.current = document.activeElement;
      return;
    }
    event.preventDefault();
    onClose();
  }

  function handleClose(event) {
    const dialog = ref.current;
    if (event.target !== dialog || dialog.open) return;
    if (onClose() !== true) return;
    // It mustn't close yet, so it opens again, with the focus where it was.
    dialog.showModal();
    (focusBefore.current?.isConnected ? focusBefore.current : dialog.querySelector('h2')).focus({ preventScroll: true });
  }

  return (
    <dialog ref={ref} className="editor-sheet" data-editor aria-labelledby={titleId} onCancel={handleCancel} onClose={handleClose}>
      {children}
    </dialog>
  );
}
