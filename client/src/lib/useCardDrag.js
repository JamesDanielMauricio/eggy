import { useEffect, useRef } from 'react';
import { HOLD_MS, dropList, edgeSpeed, isTap, pressBecomes } from './hold';

// Lets a sale's card be dragged to the other list: at once with a mouse, after
// holding still for a moment with a finger. `boxRef` is the row of lists. What
// counts as a drag, a scroll or a tap is decided in hold.js; this listens,
// draws the card under the finger and marks where it would land.
//
// A drag is drawn straight into the page rather than through React: it changes
// on every movement, and drawing the lists again each time would make a long
// board stutter.
export function useCardDrag(boxRef, { canDrag, onMove, onOpen }) {
  const latest = useRef(null);
  useEffect(() => { latest.current = { canDrag, onMove, onOpen }; });

  useEffect(() => {
    const box = boxRef.current;
    // The press being followed, or null. `ghost` is there once it's a drag.
    let press = null;
    let ignoreClick = false;

    const place = () => {
      const { ghost, x, y, dx, dy, tilt } = press;
      ghost.style.transform = `translate(${x - dx}px, ${y - dy}px) ${tilt}`;
    };

    // Outlines the list, or the tab, the card would land in right now.
    function findTarget() {
      const under = document.elementFromPoint(press.x, press.y)?.closest('[data-list], [data-tab]');
      const to = under ? dropList(press.from, under.dataset.list ?? under.dataset.tab) : null;
      const target = to ? under : null;
      if (target === press.target) return;
      press.target?.removeAttribute('data-drop');
      target?.setAttribute('data-drop', '');
      press.target = target;
      press.to = to;
    }

    // On a phone the other list is off to the side: near an edge the board
    // slides along under the card.
    function slide() {
      if (!press?.ghost) return;
      const { left, right } = box.getBoundingClientRect();
      const speed = edgeSpeed(press.x, left, right);
      if (speed) {
        box.scrollLeft += speed;
        findTarget();
      }
      press.frame = requestAnimationFrame(slide);
    }

    function lift() {
      const { card } = press;
      const { left, top, width } = card.getBoundingClientRect();
      const ghost = card.cloneNode(true);
      ghost.removeAttribute('data-card');
      ghost.classList.add('card-ghost');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      ghost.style.width = `${width}px`;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      Object.assign(press, { ghost, dx: press.startX - left, dy: press.startY - top, tilt: calm ? '' : 'rotate(2deg)' });
      document.body.append(ghost);
      card.classList.add('card-lifted');
      document.documentElement.setAttribute('data-dragging', '');
      if (press.pointerType !== 'mouse') navigator.vibrate?.(10);
      place();
      findTarget();
      press.frame = requestAnimationFrame(slide);
    }

    function letGo() {
      const ended = press;
      press = null;
      if (!ended) return null;
      clearTimeout(ended.timer);
      if (ended.ghost) {
        cancelAnimationFrame(ended.frame);
        ended.ghost.remove();
        ended.card.classList.remove('card-lifted');
        ended.target?.removeAttribute('data-drop');
        document.documentElement.removeAttribute('data-dragging');
      }
      return ended;
    }

    function handleDown(event) {
      if (press || !event.isPrimary || event.button !== 0 || event.ctrlKey) return;
      const card = event.target.closest('[data-card^="sale:"]');
      if (!card || event.target.closest('.mark-paid') || !latest.current.canDrag(card.dataset.card)) return;
      const { pointerId, pointerType, clientX: x, clientY: y } = event;
      press = { card, key: card.dataset.card, from: card.closest('[data-list]').dataset.list, pointerId, pointerType, x, y, startX: x, startY: y, since: performance.now(), furthest: 0, target: null, to: null };
      if (pointerType !== 'mouse') press.timer = setTimeout(() => { if (press && !press.ghost) lift(); }, HOLD_MS);
    }

    function handleMove(event) {
      if (event.pointerId !== press?.pointerId) return;
      press.x = event.clientX;
      press.y = event.clientY;
      const distance = Math.hypot(press.x - press.startX, press.y - press.startY);
      press.furthest = Math.max(press.furthest, distance);
      if (!press.ghost) {
        const is = pressBecomes({ pointerType: press.pointerType, distance, heldFor: performance.now() - press.since });
        if (is === 'press') return;
        if (is === 'scroll') { letGo(); return; }
        lift();
      }
      place();
      findTarget();
    }

    function handleUp(event) {
      if (event.pointerId !== press?.pointerId) return;
      const { ghost, key, to, pointerType, furthest } = letGo();
      if (!ghost) return; // an ordinary tap: the click that follows opens the card
      // Letting go of a drag also clicks whatever is underneath.
      ignoreClick = true;
      setTimeout(() => { ignoreClick = false; });
      if (to) latest.current.onMove(key, to === 'paid');
      else if (isTap(pointerType, furthest)) latest.current.onOpen(key);
    }

    const handleCancel = (event) => { if (event.pointerId === press?.pointerId) letGo(); };
    // While a card is held, the finger moves the card and not the page. This
    // can only be refused by a listener that says it might (passive: false).
    const holdPage = (event) => { if (press?.ghost && event.cancelable) event.preventDefault(); };
    // Holding a finger down also asks for the phone's own menu.
    const holdMenu = (event) => { if (press && press.pointerType !== 'mouse') event.preventDefault(); };
    function handleClick(event) {
      if (!ignoreClick) return;
      event.preventDefault();
      event.stopPropagation();
    }
    // Escape puts the card back, and does nothing else.
    function handleKey(event) {
      if (event.key !== 'Escape' || !press?.ghost) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      letGo();
      ignoreClick = true;
      window.addEventListener('pointerup', () => setTimeout(() => { ignoreClick = false; }), { once: true });
    }

    box.addEventListener('pointerdown', handleDown);
    box.addEventListener('touchmove', holdPage, { passive: false });
    box.addEventListener('touchend', holdPage, { passive: false });
    box.addEventListener('contextmenu', holdMenu);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('click', handleClick, true);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      letGo();
      box.removeEventListener('pointerdown', handleDown);
      box.removeEventListener('touchmove', holdPage);
      box.removeEventListener('touchend', holdPage);
      box.removeEventListener('contextmenu', holdMenu);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [boxRef]);
}
