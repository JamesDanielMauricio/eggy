import { Search, X } from 'lucide-react';
import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { ActivityRow } from '../components/ActivityRow';
import { LargeTitle } from '../components/LargeTitle';
import { InsetList } from '../components/ListGroup';
import { FILTERS, activityEntries, activityTotals, filterActivity, groupByDay } from '../lib/activity';
import { formatSigned } from '../lib/format';
import { unpaidSummary } from '../lib/summary';

const PAGE_SIZE = 30;

const CHIP_LABELS = { all: 'All', sales: 'Sales', expenses: 'Expenses', harvests: 'Harvests', unpaid: 'Unpaid' };

// What an empty list says when it isn't a search: nothing at all yet, or
// nothing under the chosen filter.
const EMPTY_TEXT = {
  all: 'No entries yet. Tap + to record a sale.',
  sales: 'No sales yet.',
  expenses: 'No expenses yet.',
  harvests: 'No harvests yet.',
  unpaid: 'Nothing unpaid. Every sale is settled.',
};

// Every entry, newest first, in day groups, with a search field and filter
// chips. The filter, the search text and how many rows are showing live in
// AppShell (`state`), not here, because this screen is unmounted whenever the
// owner visits the Overview, and they should find it as they left it.
// `notice` is the shell's refresh/offline status, shown under the title.
export function Activity({ ledger, today, state, onStateChange, onOpenEntry, notice }) {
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
      <LargeTitle title="Activity" below={notice} />
      <div className="relative mt-4">
        <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-label-2" aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search activity"
          placeholder="Search notes, sizes, items"
          value={query}
          onChange={(event) => changeQuery(event.target.value)}
          // The browser draws its own × inside a search field. It's hidden so
          // the only clear control is ours, which is a proper 44px button.
          // The hint is the text colour at 60% rather than the secondary
          // grey other hints use: on this field's grey fill that grey
          // measured 4.1:1 in light mode, under the 4.5:1 text needs; this
          // is 5.3:1 (and 6.8:1 in dark), and still reads as a hint.
          className="h-11 w-full rounded-[10px] bg-fill pl-9 pr-11 text-body text-label placeholder:text-label/60 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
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
          The space after the last chip is a spacer (the ::after, 8px plus the
          8px gap), not padding: some browsers drop a scrolling row's end
          padding, which left "Unpaid" flush with the screen edge. And
          scroll-padding keeps the same 16px when choosing a chip that's half
          off screen scrolls it into view; without it the browser stops the
          chip right at the edge. */}
      <div
        role="radiogroup"
        aria-label="Filter"
        className="-mx-4 mt-3 flex scroll-px-4 gap-2 overflow-x-auto pl-4 [scrollbar-width:none] after:w-2 after:shrink-0 [&::-webkit-scrollbar]:hidden"
      >
        {FILTERS.map((value) => {
          const selected = filter === value;
          // The chosen chip's focus ring is black like its text: a tint
          // ring is mint in dark mode and would vanish on the mint chip.
          return (
            <label
              key={value}
              className={`relative flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-4 text-subhead has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 ${selected ? 'bg-accent font-semibold text-on-accent has-focus-visible:outline-on-accent' : 'bg-fill font-medium text-label has-focus-visible:outline-tint'}`}
            >
              <input
                type="radio"
                name="activity-filter"
                value={value}
                checked={selected}
                onChange={() => changeFilter(value)}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
              {value === 'unpaid' && unpaidCount > 0 ? `Unpaid ${unpaidCount}` : CHIP_LABELS[value]}
            </label>
          );
        })}
      </div>

      {totals && <p className="activity-totals mt-4 px-1 text-subhead text-label-2">{totals}</p>}

      {shown.length === 0 ? (
        <div className="empty-state mt-6 flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="text-body text-label-2">{hasQuery ? `No results for "${query.trim()}"` : EMPTY_TEXT[entries.length === 0 ? 'all' : filter]}</p>
          {hasQuery && (
            <button type="button" onClick={clearSearch} className="min-h-11 px-4 text-body text-tint">
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div ref={listRef}>
          {groups.map((group) => (
            <section key={group.date} className="day-group mt-6">
              {/* The day's net never splits between its sign and the
                  amount; with large text it wraps under the date instead. */}
              <h2 className="day-header flex flex-wrap items-baseline justify-between gap-x-3 px-4 pb-1.5 text-footnote uppercase text-label-2">
                <span>{group.label}</span>
                {showNets && group.net !== null && <span className="day-net ml-auto whitespace-nowrap tabular-nums normal-case">{formatSigned(group.net)}</span>}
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
              className="mt-6 flex min-h-11 w-full items-center justify-center rounded-2xl bg-surface text-body text-tint active:bg-fill"
            >
              Show more
            </button>
          )}
        </div>
      )}
    </>
  );
}
