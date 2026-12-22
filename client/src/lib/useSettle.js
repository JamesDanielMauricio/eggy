import { useEffect, useLayoutEffect, useState } from 'react';
import { createSettle } from './settle';

// Ignores a tap that began before the screen had settled (why: settle.js).
// `what` is anything that changes when something else comes to lie under the
// finger. Listening on the window, on the way down, comes before every button.
export function useSettle(what) {
  const [settle] = useState(() => createSettle());

  useLayoutEffect(() => { settle.start(); }, [settle, what]);

  useEffect(() => {
    // The event's own time, not now: on a phone busy drawing the form, the
    // second tap waits in line and is heard later than it was made.
    const handlePress = (event) => { if (event.isPrimary) settle.press(event.timeStamp); };
    const refuse = (event) => {
      if (!settle.refuses(event.detail)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const handleClick = (event) => {
      refuse(event);
      settle.finish();
    };
    window.addEventListener('pointerdown', handlePress, true);
    window.addEventListener('pointercancel', settle.finish, true);
    // This one gives the focus away, which on a phone brings up the keyboard.
    window.addEventListener('mousedown', refuse, true);
    window.addEventListener('click', handleClick, true);
    return () => {
      window.removeEventListener('pointerdown', handlePress, true);
      window.removeEventListener('pointercancel', settle.finish, true);
      window.removeEventListener('mousedown', refuse, true);
      window.removeEventListener('click', handleClick, true);
    };
  }, [settle]);
}
