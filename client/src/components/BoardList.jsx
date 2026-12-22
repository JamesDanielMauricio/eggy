import { memo, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { dayGroups, listLine, listTotals } from '../lib/board';
import { DraftCard, RecordCard } from './RecordCard';

const PAGE = 40;

const EMPTY = {
  paid: 'Sales you’ve been paid for go here.',
  owe: 'Sales you’re still waiting to be paid for go here.',
  expenses: 'Feeds, medicine and anything else you buy go here.',
  harvest: 'The eggs you collect go here, day by day.',
};

function emptyText(key, searching, hasSales) {
  if (searching) return 'Nothing here matches.';
  return key === 'owe' && hasSales ? 'Everyone has paid.' : EMPTY[key];
}

// One list on the board: its title and total, its cards, and the button that
// adds one. `spot` is the card to bring into view and mark out, when it's in
// this list. `draft` is the card a form beside the board is filling in, and
// `openKey` the saved card that form is about.
export const BoardList = memo(function BoardList({ list, entries, today, query, hasSales, spot, draft, openKey, moving, onAdd, onOpen, onPay }) {
  const { key, title, add } = list;
  const titleId = useId();
  const cardsRef = useRef(null);
  const [totalsOpen, setTotalsOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  // The card Tab stops at: the one last used, so coming back carries on there.
  const [activeKey, setActiveKey] = useState(null);

  // Other words to look for start again from the top.
  const [lastQuery, setLastQuery] = useState(query);
  if (query !== lastQuery) {
    setLastQuery(query);
    setLimit(PAGE);
  }
  // A card to show may be further down than what's drawn so far.
  const [lastSpot, setLastSpot] = useState(null);
  if (spot !== lastSpot) {
    setLastSpot(spot);
    const at = spot ? entries.findIndex((entry) => entry.key === spot.key) : -1;
    if (at >= limit) setLimit(Math.ceil((at + 1) / PAGE) * PAGE);
  }

  useLayoutEffect(() => { cardsRef.current.scrollTop = 0; }, [query]);

  // Runs after every draw until the card is there: the message about a save
  // and the record it saved can arrive in either order.
  const spotted = useRef(null);
  useLayoutEffect(() => {
    if (!spot || spotted.current === spot) return;
    const cards = cardsRef.current;
    const card = cards.querySelector(`[data-card="${spot.key}"]`);
    if (!card) return;
    spotted.current = spot;
    const [at, view] = [card.getBoundingClientRect(), cards.getBoundingClientRect()];
    if (at.top < view.top || at.bottom > view.bottom) cards.scrollTop += at.top - view.top - 40;
    if (spot.focus) card.querySelector('.card-face').focus({ preventScroll: true });
  });

  // Show more leaves the focus on the first card it added.
  const firstAdded = useRef(null);
  useLayoutEffect(() => {
    if (!firstAdded.current) return;
    cardsRef.current.querySelector(`[data-card="${firstAdded.current}"] .card-face`)?.focus();
    firstAdded.current = null;
  }, [limit]);

  const { groups, hasMore } = dayGroups(entries, key, today, limit);
  const keys = groups.flatMap((group) => group.entries.map((entry) => entry.key));
  const stop = keys.includes(activeKey) ? activeKey : keys[0];
  // A changed card takes shape where it is; a new one, or one moving here from
  // the other list, at the top.
  const draftOnTop = Boolean(draft) && !keys.includes(openKey);
  useLayoutEffect(() => { if (draftOnTop) cardsRef.current.scrollTop = 0; }, [draftOnTop]);

  function handleKeyDown(event) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const card = event.target.closest('[data-card]');
    if (!card) return;
    event.preventDefault();
    const cards = [...cardsRef.current.querySelectorAll('[data-card]')];
    cards[cards.indexOf(card) + (event.key === 'ArrowDown' ? 1 : -1)]?.querySelector('.card-face').focus();
  }

  function handleFocus(event) {
    const card = event.target.closest('[data-card]');
    if (card) setActiveKey(card.dataset.card);
  }

  function toggleTotals() {
    setTotalsOpen(!totalsOpen);
    cardsRef.current.scrollTop = 0;
  }

  const canTotal = key !== 'owe' && entries.length > 0;
  const Chevron = totalsOpen ? ChevronUp : ChevronDown;
  return (
    <section className="list" data-list={key} aria-labelledby={titleId}>
      <div className="list-head">
        <div className="min-w-0">
          <h2 id={titleId} className="font-bold">{title}</h2>
          <p className="list-line text-small text-muted">{listLine(key, entries)}</p>
        </div>
        {canTotal && (
          <button type="button" className="totals-toggle pill" aria-expanded={totalsOpen} onClick={toggleTotals}>
            Totals
            <Chevron size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <div ref={cardsRef} className="list-cards" onKeyDown={handleKeyDown} onFocus={handleFocus}>
        {canTotal && totalsOpen && (
          <div className="totals">
            {listTotals(key, entries).map(({ label, detail, value }) => (
              <div key={label}>
                <span>{label} {detail && <span className="text-tiny text-muted">{detail}</span>}</span>{' '}
                <b className="ml-auto">{value}</b>
              </div>
            ))}
          </div>
        )}
        {draftOnTop && <DraftCard entry={draft} today={today} />}
        {groups.map((group) => (
          <div key={group.date ?? 'all'} className="day">
            {group.label && <h3><span>{group.label}</span> {group.total && <span>{group.total}</span>}</h3>}
            {group.entries.map((entry) => (draft && entry.key === openKey ? (
              <DraftCard key={entry.key} entry={draft} today={today} />
            ) : (
              <RecordCard
                key={entry.key}
                entry={entry}
                today={today}
                tabStop={entry.key === stop}
                saving={Boolean(moving[entry.key])}
                formOpen={entry.key === openKey}
                isNew={entry.key === spot?.key}
                onOpen={onOpen}
                onPay={onPay}
              />
            )))}
          </div>
        ))}
        {entries.length === 0 && !draft && <p className="list-empty">{emptyText(key, Boolean(query), hasSales)}</p>}
        {hasMore && (
          <button type="button" className="show-more pill" onClick={() => { firstAdded.current = entries[limit].key; setLimit(limit + PAGE); }}>
            Show more
          </button>
        )}
      </div>
      <button type="button" className="add-card pill go on-colour" onClick={() => onAdd(key)}>
        <Plus aria-hidden="true" />
        {add}
      </button>
    </section>
  );
});
