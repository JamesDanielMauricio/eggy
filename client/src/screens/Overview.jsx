import { useLayoutEffect, useRef } from 'react';
import { ActivityRow } from '../components/ActivityRow';
import { BalanceCard } from '../components/BalanceCard';
import { BreakdownList } from '../components/BreakdownList';
import { COMPACT_BAR_HEIGHT, LargeTitle } from '../components/LargeTitle';
import { InsetList, ListRow } from '../components/ListGroup';
import { PeriodStepper } from '../components/PeriodStepper';
import { ProfitChart } from '../components/ProfitChart';
import { QuickActions } from '../components/QuickActions';
import { Segmented } from '../components/Segmented';
import { TAB_BAR_CLEARANCE } from '../components/TabBar';
import { activityEntries } from '../lib/activity';
import { EGG_SIZES, expenseTotal, isPaid } from '../lib/catalog';
import { formatCount, formatCurrency, formatEggs, formatTrays } from '../lib/format';
import { periodName, periodPhrase } from '../lib/labels';
import { getPeriodDefaultValue, periodValueOf, stepPeriod } from '../lib/periods';
import { harvestTotals } from '../lib/metrics';
import { breakdown } from '../lib/rows';
import { firstPeriodValue, nextWindowEnd, periodSeries, windowCount } from '../lib/series';
import { allTimeProfit, changeFor, changeText, periodEntries, periodSummary, resultSentence, unpaidSummary } from '../lib/summary';
import { useMediaQuery } from '../lib/useMediaQuery';

const PERIODS = [
  { value: 'daily', label: 'Day' },
  { value: 'weekly', label: 'Week' },
  { value: 'monthly', label: 'Month' },
  { value: 'yearly', label: 'Year' },
];

// The Overview's layout, written once and shared with AppShell (the page
// width) and the loading skeleton (all of it), so the grey blocks sit
// exactly where the real ones will arrive. One column on phones; from
// 1100px (68.75rem: AppShell says why it's rem) the page widens to 1040px
// and splits in two, with the money and the chart on the left and the
// period's detail on the right.
export const OVERVIEW_WIDE_WIDTH = 'min-[68.75rem]:max-w-[1040px]';
export const OVERVIEW_GRID = 'mt-3 grid gap-6 min-[68.75rem]:mt-6 min-[68.75rem]:grid-cols-2';
export const OVERVIEW_COLUMN = 'flex min-w-0 flex-col gap-6';
// The period switch, the stepper and the result, closer together than the
// blocks around them because they're read as one.
export const OVERVIEW_RESULT = 'flex flex-col gap-3';

// From the same 1100px the period control moves up into the title row,
// between the title and the account button; on phones and in the 640px
// column it stays under the title, full width. Up there it no longer takes
// a line of its own, so the columns start higher: on a laptop's 800px-tall
// window the whole chart then ends above the fade over the tab bar. CSS
// could only draw the control up there while it stayed in its old place in
// the page, where the Tab key and a screen reader would still meet it after
// the account button. So JavaScript renders it in the row instead
// (useMediaQuery), and this query must say the same as the breakpoint above.
// In the row the control is at most 24rem wide (384px at the default text
// size): `flex: 0 1 24rem` starts it there, never grows it and lets it give
// way when room runs short. It's in rem so it grows with larger text, and
// its four words still fit.
export const OVERVIEW_WIDE_QUERY = '(min-width: 68.75rem)';
export const OVERVIEW_TITLE_PERIOD = 'flex-[0_1_24rem]';

// On wide screens the left column (the result, the quick actions and the
// chart) stays in view while the longer right column scrolls past it. It's
// sticky: it scrolls with the page until it reaches the place where it
// holds, then stays there. A column that fits on the screen holds 1rem
// under the compact title bar. A taller one (a short window, or large text)
// holds only once its end shows above the tab bar's clearance, so its
// bottom is never out of reach and it never needs a scroll area of its own.
// Whichever of those two `top`s is smaller is the one that applies; the
// column's height comes from useColumnHeight below. self-start keeps the
// column only as tall as its content, which leaves it room to move. Below
// 1100px it isn't sticky, and `top` does nothing.
const STICKY_COLUMN = 'min-[68.75rem]:sticky min-[68.75rem]:self-start';
const STICKY_TOP = `min(calc(env(safe-area-inset-top) + ${COMPACT_BAR_HEIGHT} + 1rem), calc(100dvh - ${TAB_BAR_CLEARANCE} - var(--column-height, 0px)))`;

// Keyboard focus moving back up into the left column while it's held could
// stop under the compact title bar. A column taller than the window (large
// text) holds once its end shows above the tab bar, and when the browser
// scrolls a newly focused control into view, it moves the page as if the
// column moved with it, but a held column stays put until the page has
// scrolled back past where it holds. So once the browser has scrolled, this
// scrolls the rest of the way: to where the control would be if the column
// weren't held (the column then starts at the top of its grid, since it's
// the first thing in it), with its top on the page's scroll padding, 1rem
// under the compact bar, as anywhere else. Keyboard focus only, so a tap
// never moves the page; and below 1100px the column isn't sticky at all.
function finishFocusScroll(event) {
  const control = event.target;
  const column = event.currentTarget;
  if (!control.matches(':focus-visible') || getComputedStyle(column).position !== 'sticky') return;
  requestAnimationFrame(() => {
    const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const top = control.getBoundingClientRect().top;
    if (top >= clear - 0.5) return;
    const unheld = column.parentElement.getBoundingClientRect().top + (top - column.getBoundingClientRect().top);
    window.scrollBy({ top: unheld - clear, behavior: 'instant' });
  });
}

// Writes the element's height into its --column-height, and keeps it up to
// date as its content changes (a longer pill, larger text). It goes straight
// onto the element rather than through state: only the sticky `top` reads
// it, so the Overview never has to re-render for it. A layout effect, so the
// height is there before the first paint.
function useColumnHeight(ref) {
  useLayoutEffect(() => {
    const column = ref.current;
    const observer = new ResizeObserver(([entry]) => {
      column.style.setProperty('--column-height', `${entry.contentRect.height}px`);
    });
    observer.observe(column);
    return () => observer.disconnect();
  }, [ref]);
}

// The first tab: the title, the period switch and stepper that scope
// everything under them, the result, the quick actions, the profit chart, the
// period's details and its two breakdowns. On wide screens (1100px and up) the period
// control moves up beside the title, and the rest splits into two columns,
// the left one staying in view while the right one scrolls. `onOpenEntry`,
// `onShowUnpaid` and `onShowActivity` are the shell's: opening an entry's
// details, and going to Activity (on Unpaid, or as it stands). `notice` is the "Updating…" pill or the refresh banner,
// which AppShell decides on because they're about the whole ledger.
export function Overview({ ledger, today, state, onStateChange, onAdd, onOpenEntry, onShowUnpaid, onShowActivity, account, notice }) {
  const leftColumn = useRef(null);
  useColumnHeight(leftColumn);
  const wide = useMediaQuery(OVERVIEW_WIDE_QUERY);
  const { granularity, selected, windowEnd, view } = state;
  const summary = periodSummary(ledger, granularity, selected);
  const emptyLedger = ledger.sales.length + ledger.expenses.length + ledger.harvests.length === 0;
  const unpaid = unpaidSummary(ledger.sales);
  const latest = activityEntries(ledger).slice(0, 3);

  // The chart's window: up to a full window of periods ending at windowEnd,
  // but never reaching back before the first period with entries. The
  // selected period counts as a first too, so it's always drawn (it can sit
  // before the first entry once entries are deleted).
  const current = periodValueOf(today, granularity);
  const firstWithEntries = firstPeriodValue(ledger, granularity, current);
  const firstValue = firstWithEntries === null || selected < firstWithEntries ? selected : firstWithEntries;
  const series = periodSeries(ledger.sales, ledger.expenses, granularity, windowEnd, windowCount(granularity, windowEnd, firstValue));

  // Picking a period always lands on the current one (today, this week...),
  // never on whichever one was selected before.
  function changeGranularity(next) {
    const now = getPeriodDefaultValue(next);
    onStateChange({ ...state, granularity: next, selected: now, windowEnd: now });
  }

  // Selecting a period anywhere (a bar, ‹ ›, the keys) slides the window
  // only as far as it takes to bring that period into view.
  function select(value) {
    onStateChange({ ...state, selected: value, windowEnd: nextWindowEnd(granularity, windowEnd, value, firstValue, current) });
  }

  // One step either way, for the stepper's arrows and the chart's arrow keys.
  const canPrev = !emptyLedger && selected > firstValue;
  const canNext = selected < current;
  const selectPrev = () => select(stepPeriod(granularity, selected, -1));
  const selectNext = () => select(stepPeriod(granularity, selected, 1));

  const entries = periodEntries(ledger, granularity, selected);
  const phrase = periodPhrase(granularity, selected, today);
  const harvest = harvestTotals(entries.harvests);
  const sentence = resultSentence(summary.net, phrase);
  const change = changeText(changeFor(ledger, granularity, selected, today), sentence.made);
  // Only categories with something in them get a row. Sizes keep their
  // natural order (smallest first); expenses go largest first, so the first
  // row is where most of the money went.
  const sizeRows = breakdown(entries.sales.filter(isPaid), (sale) => sale.eggSize, (sale) => sale.quantity, EGG_SIZES)
    .filter((row) => row.value > 0)
    .map((row) => ({ name: row.name, valueText: formatEggs(row.value), share: row.share }));
  const costRows = breakdown(entries.expenses, (expense) => expense.item, expenseTotal)
    .filter((row) => row.value > 0)
    .map((row) => ({ name: row.name, valueText: formatCurrency(row.value), share: row.share, item: row.name }));
  // One period control, rendered in one place or the other (see
  // OVERVIEW_WIDE_QUERY): in the title row on wide screens, and on narrower
  // ones under the title, above everything it scopes.
  const periodControl = <Segmented name="granularity" label="Period" options={PERIODS} value={granularity} onChange={changeGranularity} />;

  return (
    <>
      <LargeTitle
        title="Home"
        accessory={wide ? <div className={OVERVIEW_TITLE_PERIOD}>{periodControl}</div> : null}
        trailing={account}
        below={notice}
      />
      <div className={OVERVIEW_GRID}>
        <div ref={leftColumn} className={`overview-left ${OVERVIEW_COLUMN} ${STICKY_COLUMN}`} style={{ top: STICKY_TOP }} onFocus={finishFocusScroll}>
          <div className={OVERVIEW_RESULT}>
            {!wide && periodControl}
            <PeriodStepper
              granularity={granularity}
              name={periodName(granularity, selected, today)}
              canPrev={canPrev}
              canNext={canNext}
              onPrev={selectPrev}
              onNext={selectNext}
            />
            <BalanceCard sentence={sentence} change={change} emptyLedger={emptyLedger} paidSales={summary.revenue} expenses={summary.costs} />
          </div>
          <QuickActions unpaidCount={unpaid.count} onAdd={onAdd} onUnpaid={onShowUnpaid} onShowActivity={onShowActivity} />
          <ProfitChart
            granularity={granularity}
            series={series}
            selected={selected}
            onSelect={select}
            canPrev={canPrev}
            canNext={canNext}
            onPrev={selectPrev}
            onNext={selectNext}
            onFirst={() => select(firstValue)}
            onLast={() => select(current)}
            view={view}
            onToggleView={() => onStateChange({ ...state, view: view === 'chart' ? 'table' : 'chart' })}
            empty={emptyLedger}
          />
        </div>
        <div className={OVERVIEW_COLUMN}>
          <section className="details">
            <h2 className="text-title3">Details</h2>
            <div className="mt-2">
              <InsetList>
                <ListRow label="Eggs harvested" value={harvest.count ? formatEggs(harvest.harvested) : null} sub={`${formatCount(harvest.rejected)} rejected`} />
                <ListRow
                  label="Average harvest"
                  value={summary.avgHarvest === null ? null : formatEggs(summary.avgHarvest)}
                  sub={`${formatCount(summary.avgRejected)} rejected`}
                />
                <ListRow label="Eggs sold" value={summary.eggsSold ? formatEggs(summary.eggsSold) : null} sub={formatTrays(summary.eggsSold)} />
                <ListRow label="Average price per egg" value={summary.avgPricePerEgg === null ? null : formatCurrency(summary.avgPricePerEgg)} />
                {/* All-time, not this period's: utang is owed until it's
                    paid. Orange, the colour unpaid amounts wear everywhere.
                    Always a button (so always a function, even before the
                    shell hands it somewhere to go). */}
                <ListRow
                  label="Unpaid (utang)"
                  value={unpaid.count ? <span className="text-pending">{formatCurrency(unpaid.total)}</span> : null}
                  sub={`${unpaid.count} ${unpaid.count === 1 ? 'sale' : 'sales'}`}
                  onClick={() => onShowUnpaid?.()}
                />
                <ListRow label="All-time profit" value={emptyLedger ? null : formatCurrency(allTimeProfit(ledger.sales, ledger.expenses))} />
              </InsetList>
            </div>
          </section>
          <BreakdownList title="Sales by size" rows={sizeRows} tone="profit" emptyText={`No paid sales ${phrase}`} />
          <BreakdownList title="Expenses by type" rows={costRows} tone="costs" emptyText={`No expenses ${phrase}`} />
          {/* The newest three entries, whatever the period: it's the quick
              way back to what was just recorded. With none, one line. */}
          <section className="latest">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title3">Latest</h2>
              {latest.length > 0 && (
                <button type="button" onClick={() => onShowActivity?.({ filter: 'all', query: '' })} className="-mr-2 min-h-11 px-2 text-body text-tint">
                  See all
                </button>
              )}
            </div>
            <div className="mt-2">
              <InsetList>
                {latest.length === 0 ? (
                  <li className="flex min-h-11 items-center px-4 py-2.5 text-body text-label-2">No entries yet. Tap + to record a sale.</li>
                ) : (
                  latest.map((entry) => <ActivityRow key={entry.key} entry={entry} onOpen={onOpenEntry} />)
                )}
              </InsetList>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
