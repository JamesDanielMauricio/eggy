import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TAB_BAR_BOTTOM, TAB_BAR_HEIGHT } from './TabBar';

const ToastContext = createContext(() => {});
// How an open dialog lends the toast a place inside itself: addHost(element)
// returns a function that takes it back. null outside a ToastProvider.
const HostContext = createContext(null);

// A host is an empty live region where the toast can appear, centred 12px
// above the tab bar. The page has one and every dialog has its own, all at the
// same spot on the screen, so a toast moving between them doesn't move on
// screen. A host lets taps through to whatever is under it, but the toast
// itself takes them (pointer-events-auto below), so a tap on the toast can't
// press a control hidden underneath it.
const HOST = {
  role: 'status',
  'aria-live': 'polite',
  'aria-atomic': 'true',
  className: 'pointer-events-none fixed inset-x-4 z-40 flex justify-center',
  style: { bottom: `calc(${TAB_BAR_BOTTOM} + ${TAB_BAR_HEIGHT} + 0.75rem)` },
};

// Brief confirmations ("Sale saved"), one at a time, just above the tab bar.
// Each hides after 4 seconds. Only good news goes here: an error needs to
// stay until it's dealt with, so errors use a Banner instead.
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [pageHost, setPageHost] = useState(null);
  // The hosts of the dialogs that are open right now, oldest first.
  const [dialogHosts, setDialogHosts] = useState([]);
  const nextId = useRef(0);
  const reduce = useReducedMotion();
  // A fresh id per toast, so the same words shown twice still count as new:
  // the 4-second timer restarts and screen readers hear it again.
  const show = useCallback((message) => setToast({ id: ++nextId.current, message }), []);
  const addHost = useCallback((element) => {
    setDialogHosts((hosts) => [...hosts, element]);
    return () => setDialogHosts((hosts) => hosts.filter((host) => host !== element));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // An open modal dialog makes the rest of the page inert: the page's host
  // would sit underneath the dialog, and screen readers would skip it. So
  // while a dialog is open, the toast goes into that dialog's host instead.
  // The newest open dialog is the one on top (a confirmation over its sheet).
  const host = dialogHosts.length > 0 ? dialogHosts[dialogHosts.length - 1] : pageHost;

  return (
    <ToastContext.Provider value={show}>
      <HostContext.Provider value={addHost}>{children}</HostContext.Provider>
      {/* The page's host is always in the page, even when empty: screen
          readers only announce changes inside a live region they already
          know, so one created together with its message would go unheard.
          It's drawn into <body>, like the tab bar, so a sliding screen can't
          carry it along (see TabBar). */}
      {createPortal(<div ref={setPageHost} {...HOST} />, document.body)}
      {/* The toast itself, drawn into the current host. Moving to another
          host (a sheet opening or closing) builds this part afresh in the
          new place, and initial={false} shows a toast that was already on
          screen just as it was, instead of fading it in a second time. A new
          toast still fades in, and mode="wait" makes it wait for the old one
          to leave, so two never overlap. */}
      {host && createPortal(
        <AnimatePresence mode="wait" initial={false}>
          {toast && (
            <motion.p
              key={toast.id}
              className="toast pointer-events-auto max-w-[360px] rounded-3xl bg-label px-4 py-2.5 text-center text-subhead font-medium text-bg shadow-[0_4px_16px_rgba(0,0,0,0.16)]"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={reduce ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
            >
              {toast.message}
            </motion.p>
          )}
        </AnimatePresence>,
        host,
      )}
    </ToastContext.Provider>
  );
}

// A host for toasts inside a <dialog>; every sheet and confirmation renders
// one. While `active` (its dialog is open), toasts appear here instead of on
// the page. It stays in the dialog while the dialog is closed too, so its live
// region already exists by the time a message arrives.
export function DialogToastHost({ active }) {
  const addHost = useContext(HostContext);
  const ref = useRef(null);
  // A layout effect, so a toast already on screen moves into the dialog in the
  // same frame the dialog opens, and back out in the frame it closes.
  useLayoutEffect(() => {
    if (active && addHost) return addHost(ref.current);
  }, [active, addHost]);
  return <div ref={ref} {...HOST} />;
}

// Returns show(message). The hook shares the provider's private context, so
// it lives beside it; the only cost is a full page reload instead of a hot
// swap when this file changes in development.
// oxlint-disable-next-line react/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
