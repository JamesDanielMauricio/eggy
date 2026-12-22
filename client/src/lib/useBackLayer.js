import { useEffect, useLayoutEffect, useRef } from 'react';
import { backStack } from './backStack';

// While `open`, the phone's Back button calls onBack instead of leaving the
// app (see backStack). onBack closes whatever this is, or returns true to
// keep it open.
export function useBackLayer(open, onBack) {
  // Registered once each time it opens, so it reads the current onBack here.
  const latest = useRef(onBack);
  useLayoutEffect(() => { latest.current = onBack; });
  useEffect(() => {
    if (!open) return;
    return backStack.open(() => latest.current());
  }, [open]);
}
