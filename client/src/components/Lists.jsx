import { useEffect, useLayoutEffect, useRef } from 'react';
import { LISTS } from '../lib/board';
import { formatCount } from '../lib/format';
import { useCardDrag } from '../lib/useCardDrag';
import { BoardList } from './BoardList';

const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The four lists. On a phone they're a row to swipe through, one at a time,
// with tabs above that jump to a list and show which one you're on; on a
// computer they sit side by side and the tabs aren't drawn. `draft` is
// { list, entry }, the card a form at the side is filling in, or null.
export function Lists({ lists, today, query, hasSales, tab, onTab, spot, draft, openKey, moving, canDrag, onAdd, onOpen, onPay, onMove }) {
  const boxRef = useRef(null);
  // Tapping a tab says which list it is, even on a tablet, where the last
  // lists can't slide all the way to the left. Only the owner's own swipe
  // makes the tabs follow what's showing.
  const chosen = useRef(tab);
  const stopped = useRef(null);
  useEffect(() => () => clearTimeout(stopped.current), []);

  useCardDrag(boxRef, { canDrag, onMove, onOpen });

  function show(key, behavior = isCalm() ? 'instant' : 'smooth') {
    const box = boxRef.current;
    const list = box.querySelector(`[data-list="${key}"]`);
    chosen.current = key;
    box.scrollTo({ left: list.offsetLeft - box.firstElementChild.offsetLeft, behavior });
  }

  // Coming back from the list of months, the same list shows as before.
  useLayoutEffect(() => show(chosen.current, 'instant'), []);

  useLayoutEffect(() => { if (spot?.jump) show(spot.list); }, [spot]);

  // The list a new card is taking shape in slides out from behind its form.
  const draftList = draft?.list;
  useLayoutEffect(() => { if (draftList) show(draftList); }, [draftList]);

  function handleScroll() {
    // A tab tapped while the lists are still gliding from a swipe loses to that
    // glide. So once they've come to rest, they're put where the tab says.
    clearTimeout(stopped.current);
    stopped.current = setTimeout(() => { if (chosen.current) show(chosen.current, 'instant'); }, 120);
    if (chosen.current) return;
    const box = boxRef.current;
    const columns = [...box.children];
    const atEnd = box.scrollLeft > 2 && box.scrollLeft >= box.scrollWidth - box.clientWidth - 2;
    const distance = (column) => Math.abs(column.offsetLeft - columns[0].offsetLeft - box.scrollLeft);
    const nearest = atEnd ? columns.at(-1) : columns.reduce((a, b) => (distance(b) < distance(a) ? b : a));
    if (nearest.dataset.list !== tab) onTab(nearest.dataset.list);
  }
  const letFollow = () => { chosen.current = null; };
  // Tab can go on into a list that's off the screen, or shows only its edge.
  // For the keyboard only: under a mouse button the lists mustn't move, or the
  // click would miss.
  function handleFocus(event) {
    const key = event.target.closest('[data-list]').dataset.list;
    if (key === (chosen.current ?? tab) || !event.target.matches(':focus-visible')) return;
    onTab(key);
    show(key);
  }

  const looking = Boolean(query);
  return (
    <>
      <div className="tabs" role="group" aria-label="Go to a list" data-searching={looking || undefined}>
        {LISTS.map(({ key, tab: name }) => {
          const count = lists[key].length;
          return (
            <button key={key} type="button" className="on-colour" data-tab={key} aria-current={tab === key || undefined} onClick={() => { onTab(key); show(key); }}>
              {name}{(looking || (key === 'owe' && count > 0)) && <> <span className="count">{formatCount(count)}</span></>}
            </button>
          );
        })}
      </div>
      <div ref={boxRef} className="lists" onScroll={handleScroll} onPointerDown={letFollow} onWheel={letFollow} onFocus={handleFocus}>
        {LISTS.map((list) => (
          <BoardList
            key={list.key}
            list={list}
            entries={lists[list.key]}
            today={today}
            query={query}
            hasSales={hasSales}
            spot={spot?.list === list.key ? spot : null}
            draft={draft?.list === list.key ? draft.entry : null}
            openKey={openKey}
            moving={moving}
            onAdd={onAdd}
            onOpen={onOpen}
            onPay={onPay}
          />
        ))}
      </div>
    </>
  );
}
