import { Plus, Search, X } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { ActivityRow } from '../components/ActivityRow';
import { LargeTitle } from '../components/LargeTitle';
import { ChoiceLabel } from '../components/Segmented';
import { InsetList } from '../components/ListGroup';
import { RecordButtons } from '../components/RecordButtons';
import { FILTERS, KIND_OF_FILTER, activityEntries, activityTotals, filterActivity, groupByDay } from '../lib/activity';
import { formatSigned } from '../lib/format';
import { unpaidSummary } from '../lib/summary';

const PAGE_SIZE = 30;

const CHIP_LABELS = { all: 'All', sales: 'Sales', expenses: 'Expenses', harvests: 'Harvests', unpaid: 'Unpaid' };

// What a filter with nothing under it says. All four of the others can only be
// empty while something else has been recorded; an empty ledger has words of
// its own (EmptyLedger, below).
const EMPTY_TEXT = {
  sales: 'No sales yet. Record one and it shows up here.',
  expenses: 'No expenses yet. Record one and it shows up here.',
  harvests: 'No harvests yet. Record one and it shows up here.',
  unpaid: 'Nothing unpaid. Every sale is settled.',
};

// The Records tab: every entry, newest first, in day groups, with a search
// field and filter chips. The filter, the search text and how many rows are
// showing live in AppShell (`state`), not here, because this screen is
// unmounted whenever the owner visits Home, and they should find it as they
// left it. `notice` is the shell's refresh/offline status, shown under the
// title. `onRecord(kind)` opens the sheet for a new sale, expense or harvest.
export function Activity({ ledger, today, state, onStateChange, onRecord, onOpenEntry, notice }) {
  const { filter, query, limit } = state;
  const searchRef = useRef(null);
  const hasQuery = query.trim() !== '';

  const entries = activityEntries(ledger);
  const shown = filterActivity(entries, { filter, query });
  const totals = activityTotals(shown, filter, hasQuery);
  const { groups, hasMore } = groupByDay(shown, { today, limit });
  const unpaidCount = unpaidSummary(ledger.sales).count;
  // A day's net only makes sense for the whole day, so it's hidden as soon as
  // a filter or search narrows the list.
  const showNets = filter === 'all' && !hasQuery;

  // A new filter or search is a new list, so it starts at its first page
  // again. Otherwise one "Show more" earlier would make a later search draw
  // hundreds of rows at once.
  const changeFilter = (next) => onStateChange({ ...state, filter: next, limit: PAGE_SIZE });
  const changeQuery = (next) => onStateChange({ ...state, query: next, limit: PAGE_SIZE });
  // Both clear buttons go away with the search they clear, so focus moves to
  // the field rather than falling to the page.
  const clearSearch = () => {
    changeQuery('');
    searchRef.current?.focus();
  };

  // The filters scroll sideways on a phone, and the screen can open on one
  // that's out of sight: Home's unpaid row opens it on Unpaid, the last of
  // them. So it starts with the chosen one in the middle, or as near as the
  // row goes. Only the row moves: scrollIntoView() could move the page too.
  // Choosing one here needs none of this; the browser brings it into view.
  const filtersRef = useRef(null);
  useLayoutEffect(() => {
    const row = filtersRef.current;
    const rowBox = row.getBoundingClientRect();
    const chip = row.querySelector('input:checked').parentElement.getBoundingClientRect();
    row.scrollLeft += chip.left + chip.width / 2 - (rowBox.left + rowBox.width / 2);
  }, []);

  // Show more hands focus to the first row it brings in, where the owner was
  // heading. The new rows are drawn at once (flushSync) so there's a row to
  // focus; and on the last page the button itself goes, which would have
  // dropped focus to the page.
  const listRef = useRef(null);
  function showMore() {
    flushSync(() => onStateChange({ ...state, limit: limit + PAGE_SIZE }));
    listRef.current?.querySelectorAll('.activity-row')[limit]?.focus();
  }

  return (
    <>
      <LargeTitle
        title="Records"
        trailing={
          // Opens on Sale, the thing recorded most; the sheet switches to the
          // other two. So recording never needs a trip back to Home.
          <button
            type="button"
            onClick={() => onRecord('sale')}
            className="record-entry flex min-h-11 items-center gap-1.5 rounded-full bg-label pl-3 pr-4 text-[1rem] leading-[1.3125rem] font-black text-on-ink hover:opacity-90 active:opacity-80"
          >
            <Plus size={20} strokeWidth={2.5} aria-hidden="true" />
            Record
          </button>
        }
        below={notice}
      />
      <div className="relative mt-4">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-label-2" aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search records"
          placeholder="Search notes, sizes, items"
          value={query}
          onChange={(event) => changeQuery(event.target.value)}
          // The browser draws its own × inside a search field. It's hidden so
          // the only clear control is ours, which is a proper 44px button.
          className="h-11 w-full rounded-full bg-surface pl-10 pr-11 text-body text-ellipsis text-label placeholder:text-label-2 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        />
        {query !== '' && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clearSearch}
            className="absolute right-0 top-0 grid size-11 place-items-center text-label-2"
          >
            <X size={17} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Native radios, as in the period control, so the arrow keys and screen
          readers work without extra code. The row scrolls sideways when the
          five chips don't fit, and bleeds to the screen edges.
          The space after the last chip is a spacer (the ::after, 12px plus the
          8px gap), not padding: some browsers drop a scrolling row's end
          padding, which left "Unpaid" flush with the screen edge. And
          scroll-padding keeps the same 20px when choosing a chip that's half
          off screen scrolls it into view; without it the browser stops the
          chip right at the edge. */}
      <div
        ref={filtersRef}
        role="radiogroup"
        aria-label="Filter"
        className="-mx-5 mt-3 flex scroll-px-5 gap-2 overflow-x-auto pl-5 [scrollbar-width:none] after:w-3 after:shrink-0 [&::-webkit-scrollbar]:hidden"
      >
        {FILTERS.map((value) => {
          const selected = filter === value;
          const text = value === 'unpaid' && unpaidCount > 0 ? `Unpaid ${unpaidCount}` : CHIP_LABELS[value];
          // The chosen chip is filled with ink, so its focus ring takes the
          // colour of its text.
          return (
            <label
              key={value}
              className={`relative flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3.5 text-subhead has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 ${selected ? 'bg-label text-on-ink has-focus-visible:outline-on-ink' : 'bg-surface has-focus-visible:outline-tint'}`}
            >
              <input
                type="radio"
                name="activity-filter"
                value={value}
                checked={selected}
                onChange={() => changeFilter(value)}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
              <ChoiceLabel text={text} selected={selected} />
            </label>
          );
        })}
      </div>

      {totals && <p className="activity-totals mt-4 px-1 text-subhead text-label-2">{totals}</p>}

      {shown.length === 0 ? (
        // These sentences can wrap, so they get more room between their lines
        // (leading-6) than body text has in a one-line row.
        <div className="empty-state mt-6 flex flex-col items-center gap-3 px-4 py-10 text-center">
          {hasQuery ? (
            <>
              <p className="text-body leading-6 text-pretty text-label-2">{`No results for "${query.trim()}"`}</p>
              <button type="button" onClick={clearSearch} className="min-h-11 px-4 text-body font-extrabold text-tint">
                Clear search
              </button>
            </>
          ) : entries.length === 0 ? (
            <EmptyLedger onRecord={onRecord} />
          ) : (
            <>
              <p className="text-body leading-6 text-pretty text-label-2">{EMPTY_TEXT[filter]}</p>
              {KIND_OF_FILTER[filter] && (
                <div className="mt-1 w-full max-w-sm">
                  <RecordButtons kinds={[KIND_OF_FILTER[filter]]} onRecord={onRecord} />
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div ref={listRef}>
          {groups.map((group) => (
            <section key={group.date} className="day-group mt-6">
              {/* The day's net never splits between its sign and the
                  amount; with large text it wraps under the date instead. */}
              <h2 className="day-header flex flex-wrap items-baseline justify-between gap-x-3 px-1 pb-1.5 text-record font-black">
                <span>{group.label}</span>
                {showNets && group.net !== null && (
                  <span className={`day-net ml-auto whitespace-nowrap text-subhead font-extrabold tabular-nums ${group.net > 0 ? 'text-positive' : ''}`}>{formatSigned(group.net)}</span>
                )}
              </h2>
              <InsetList>
                {group.entries.map((entry) => (
                  <ActivityRow key={entry.key} entry={entry} onOpen={onOpenEntry} />
                ))}
              </InsetList>
            </section>
          ))}
          {hasMore && (
            <button
              type="button"
              onClick={showMore}
              className="mt-6 flex min-h-11 w-full items-center justify-center rounded-card bg-surface text-body font-extrabold text-tint active:bg-fill"
            >
              Show more
            </button>
          )}
        </div>
      )}
    </>
  );
}

// Records before anything has been recorded: what will show up here, and the
// same three buttons as Home to start with.
function EmptyLedger({ onRecord }) {
  return (
    <>
      <h2 className="text-title3">No records yet.</h2>
      <p className="max-w-xs text-body leading-6 text-pretty text-label-2">Sales, expenses and harvests you record show up here, newest first.</p>
      <div className="mt-2 w-full max-w-sm">
        <RecordButtons onRecord={onRecord} />
      </div>
    </>
  );
}
