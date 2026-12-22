// A double tap opens a card with its first tap, and the second lands on
// whatever the form has just put there: it could turn a paid sale into an
// unpaid one, and Save would keep it. So a press only counts if it began a
// moment after the screen last changed. Pure, with the clock handed in, so it's
// tested without a browser; useSettle.js does the listening.

// The gap between the taps of a double tap is up to 300 ms on a phone. The
// rest is for a slow phone, which shows the change a little after it's made.
export const SETTLE_MS = 450;

export function createSettle(now = () => performance.now()) {
  let changedAt = -Infinity;
  let pressedAt = null;
  return {
    // What's under the finger has just changed.
    start: () => { changedAt = now(); },
    // `at` is when the browser says the press was made. Some have got that wrong,
    // and a time long past would refuse every tap, so it has to be believable.
    press(at) {
      const heardAt = now();
      pressedAt = at <= heardAt && at > heardAt - 5000 ? at : heardAt;
    },
    // The press has had its click, or turned into a scroll.
    finish: () => { pressedAt = null; },
    // `detail` is the click's own count: 0 means it came from the keyboard,
    // which acts on what has the focus and not on a place on the screen. A
    // screen reader can click with no press before it; then the click's own
    // moment decides.
    refuses: (detail) => detail > 0 && (pressedAt ?? now()) < changedAt + SETTLE_MS,
  };
}
