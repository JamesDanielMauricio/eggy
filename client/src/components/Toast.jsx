import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TAB_BAR_BOTTOM, TAB_BAR_HEIGHT } from './TabBar';

const ToastContext = createContext(() => {});

// Brief confirmations ("Sale saved"), one at a time, just above the tab bar.
// Each hides after 4 seconds. Only good news goes here: an error needs to
// stay until it's dealt with, so errors use a Banner instead.
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const nextId = useRef(0);
  const reduce = useReducedMotion();
  // A fresh id per toast, so the same words shown twice still count as new:
  // the 4-second timer restarts and screen readers hear it again.
  const show = useCallback((message) => setToast({ id: ++nextId.current, message }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* The live region is always in the page, even when empty: screen
          readers only announce changes inside a region they already know,
          so one created together with its message would go unheard. */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-4 z-40 flex justify-center"
        style={{ bottom: `calc(${TAB_BAR_BOTTOM} + ${TAB_BAR_HEIGHT} + 0.75rem)` }}
      >
        {/* mode="wait": a new toast waits for the old one to leave, so two
            never overlap. */}
        <AnimatePresence mode="wait">
          {toast && (
            <motion.p
              key={toast.id}
              className="toast max-w-[360px] rounded-3xl bg-label px-4 py-2.5 text-center text-subhead font-medium text-bg shadow-[0_4px_16px_rgba(0,0,0,0.16)]"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={reduce ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
            >
              {toast.message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

// Returns show(message). The hook shares the provider's private context, so
// it lives beside it; the only cost is a full page reload instead of a hot
// swap when this file changes in development.
// oxlint-disable-next-line react/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
