// When a press on a card is a tap, the start of a scroll, or picking the card
// up. Pure rules, so they're tested without a browser; useCardDrag.js does the
// listening and drawing.

// How long a finger holds still before the card comes up. Short enough not to
// feel stuck, long enough that swiping through a list never picks one up.
export const HOLD_MS = 350;
// How far a press may wander and still count as staying put. A mouse is
// steadier than a finger.
const MOUSE_SLOP = 6;
const TOUCH_SLOP = 10;

const isMouse = (pointerType) => pointerType === 'mouse';

// 'press' (nothing yet), 'drag', or 'scroll' (leave it to the browser).
export function pressBecomes({ pointerType, distance, heldFor }) {
  if (isMouse(pointerType)) return distance >= MOUSE_SLOP ? 'drag' : 'press';
  if (heldFor >= HOLD_MS) return 'drag';
  return distance > TOUCH_SLOP ? 'scroll' : 'press';
}

// Someone who taps slowly lifts the card for a moment without meaning to.
// Let go in the same place, it was a tap: it opens the card.
export const isTap = (pointerType, furthest) => !isMouse(pointerType) && furthest <= TOUCH_SLOP;

const OTHER = { paid: 'owe', owe: 'paid' };

// The list a card from `from` would land in, held over the list `over`.
export const dropList = (from, over) => (over && OTHER[from] === over ? over : null);

// What the card is held over: { key, on: 'tab' | 'list' } or null. A list's
// whole column counts, also the empty space under a short one, since that's
// where a card let go looks as if it would fall. Everything is a rectangle, as
// getBoundingClientRect gives them; a tab that isn't drawn has no size.
export function whereOver({ x, y }, { box, lists, tabs }) {
  const across = (r) => x >= r.left && x < r.right;
  const tab = tabs.find((r) => across(r) && y >= r.top && y < r.bottom);
  if (tab) return { key: tab.key, on: 'tab' };
  if (!across(box) || y < box.top) return null;
  const list = lists.find(across);
  return list ? { key: list.key, on: 'list' } : null;
}

// On a phone the other list is off to the side. Held within this many px of an
// edge, a card moves the board along, by this many px a second at most.
const EDGE = 48;
const TOP_SPEED = 720;

export function edgeSpeed(x, left, right) {
  const nearness = (distance) => Math.min(1, Math.max(0, 1 - distance / EDGE));
  // || 0 turns -0 into 0.
  return Math.round((nearness(right - x) - nearness(x - left)) * TOP_SPEED) || 0;
}

// Where the board has moved to after `ms` at that speed. By time, because a
// phone may draw 60 or 120 times a second. It stops where Not paid lines up at
// `furthest`, the last list a sale can go to.
export function slideTo(at, speed, ms, furthest) {
  const to = at + (speed * ms) / 1000;
  return speed > 0 ? Math.max(at, Math.min(to, furthest)) : Math.max(0, to);
}
