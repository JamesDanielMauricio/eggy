import { useCallback, useEffect, useRef, useState } from 'react';

// The one message at the edge of the screen: what it says now, and how to
// change it. `action` is an optional button, { label, run }.
export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  // A moment later, not at once: it usually follows a form closing, and while
  // that form is over the page a screen reader ignores what the page says.
  const show = useCallback((message, action) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast({ message, action }), 50);
  }, []);
  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);
  return { toast, show, hide };
}
