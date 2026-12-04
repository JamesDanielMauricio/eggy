import { useCallback, useSyncExternalStore } from 'react';

// Whether a CSS media query matches right now, e.g. '(min-width: 768px)'.
// It re-renders when the answer changes (a window resize, a tablet turning).
// useSyncExternalStore is React's way to read a value that lives outside
// React: it subscribes to the browser's change event, and it never shows a
// stale answer mid-render the way an effect that copies it into state can.
export function useMediaQuery(query) {
  const subscribe = useCallback((onChange) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
