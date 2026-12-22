import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TAB_BAR_CLEARANCE } from './TabBar';

const ToastContext = createContext(() => {});
// How an open dialog lends the toast a host inside itself: addHost(host)
// returns a function that takes it back. null outside a ToastProvider.
const HostContext = createContext(null);

// A host is where the toast can appear: centred, 12px above the tab bar. The
// page has one and every dialog has its own, all at the same spot on the
// screen, so a toast moving between them doesn't move on screen.
//
// Each host has two layers in that one spot. `live` is a live region: screen
// readers announce what's added to it, so a new toast goes there. `quiet` is
// hidden from screen readers, for a toast that moved here from another host
// while showing (a sheet opened or closed). It was announced where it first
// appeared; saying it again would only be noise, and it would happen on every
// save, because the sheet closes while its "saved" toast is showing.
//
// Both layers are always in the page, even when empty: screen readers only
// announce changes inside a live region they already know about, so one
// created together with its message would go unheard. The host lets taps
// through to whatever is under it, but the toast itself takes them
// (pointer-events-auto below), so a tap on the toast can't press a control
// hidden underneath it.
function Host({ onReady }) {
  const live = useRef(null);
  const quiet = useRef(null);
  useLayoutEffect(() => onReady({ live: live.current, quiet: quiet.current }), [onReady]);
  return (
    <div
      className="pointer-events-none fixed inset-x-4 z-40 grid"
      // Just above the raised +, 0.75rem clear of it.
      style={{ bottom: `calc(${TAB_BAR_CLEARANCE} - 0.25rem)` }}
    >
      <div ref={live} role="status" aria-live="polite" aria-atomic="true" className="col-start-1 row-start-1 flex justify-center" />
      <div ref={quiet} aria-hidden="true" className="col-start-1 row-start-1 flex justify-center" />
    </div>
  );
}

// Brief confirmations ("Sale saved"), one at a time, just above the tab bar.
// Each hides after 4 seconds. Only good news goes here: an error needs to
// stay until it's dealt with, so errors use a Banner instead.
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [pageHost, setPageHost] = useState(null);
  // The hosts of the dialogs that are open right now, oldest first.
  const [dialogHosts, setDialogHosts] = useState([]);
  // Which toast was last placed in which host, and whether it got there by
  // moving from another one.
  const [placement, setPlacement] = useState({ id: null, host: null, moved: false });
  const nextId = useRef(0);
  const reduce = useReducedMotion();
  // A fresh id per toast, so the same words shown twice still count as new:
  // the 4-second timer restarts and screen readers hear it again.
  const show = useCallback((message) => setToast({ id: ++nextId.current, message }), []);
  const addHost = useCallback((host) => {
    setDialogHosts((hosts) => [...hosts, host]);
    return () => setDialogHosts((hosts) => hosts.filter((other) => other !== host));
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

  // A new toast goes into the current host's live layer. If the host changes
  // while it's showing, it has moved: from then on it only goes into quiet
  // layers, even back in the host it started in, where adding it to the live
  // region again would announce it again. (This sets state while rendering,
  // React's pattern for reacting to a change without waiting for an effect.)
  if (toast && host && (placement.id !== toast.id || placement.host !== host)) {
    setPlacement({ id: toast.id, host, moved: placement.id === toast.id });
  }
  // Still quiet while a moved toast fades out, so it can finish leaving there.
  const quiet = placement.moved && placement.host === host;
  const layer = host && (quiet ? host.quiet : host.live);

  return (
    <ToastContext.Provider value={show}>
      <HostContext.Provider value={addHost}>{children}</HostContext.Provider>
      {/* The page's host, drawn into <body> like the tab bar, so a sliding
          screen can't carry it along (see TabBar). */}
      {createPortal(<Host onReady={setPageHost} />, document.body)}
      {/* The toast itself, drawn into the current layer. Changing layer
          builds this part afresh in the new place. A toast that moved is
          shown just as it was (initial={false}) instead of fading in a second
          time; a new one fades in. mode="wait" makes a new toast wait for the
          old one to leave when both are in the same layer, so two never
          overlap. */}
      {layer && createPortal(
        <AnimatePresence mode="wait" initial={!quiet}>
          {toast && (
            <motion.p
              key={toast.id}
              className="toast pointer-events-auto max-w-[360px] rounded-3xl bg-label px-4 py-2.5 text-center text-subhead font-bold text-on-ink shadow-[0_4px_16px_rgba(0,0,0,0.16)]"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={reduce ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
            >
              {toast.message}
            </motion.p>
          )}
        </AnimatePresence>,
        layer,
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
  // Registered from Host's layout effect, so a toast already on screen moves
  // into the dialog in the same frame the dialog opens, and back out in the
  // frame it closes.
  const register = useCallback((host) => (active && addHost ? addHost(host) : undefined), [active, addHost]);
  return <Host onReady={register} />;
}

// Returns show(message). The hook shares the provider's private context, so
// it lives beside it; the only cost is a full page reload instead of a hot
// swap when this file changes in development.
// oxlint-disable-next-line react/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
