import { createPortal } from 'react-dom';
import { useMediaQuery } from '../lib/useMediaQuery';
import { OVERVIEW_COLUMN, OVERVIEW_GRID, OVERVIEW_TITLE_PERIOD, OVERVIEW_WIDE_QUERY, OVERVIEW_WIDE_WIDTH } from '../screens/Overview';
import { ScrollEdgeFade, TAB_BAR_BOTTOM, TAB_BAR_CLEARANCE, TAB_BAR_HEIGHT } from './TabBar';

const BLOCK = 'bg-fill motion-safe:animate-pulse';

// The Overview's shape in grey blocks, shown while the ledger loads (and
// while the app checks the sign-in), so the real screen arrives in the same
// places instead of jumping into them. The layout classes come from the
// Overview itself, so the two can't drift apart: one column on phones, two
// side by side within 1040px from 1100px. The pulse is what says
// "loading", so reduced motion keeps the blocks still.
export function OverviewSkeleton() {
  // The period control's block goes where the Overview puts the control: in
  // the title row from 1100px, under it below that (OVERVIEW_WIDE_QUERY).
  const wide = useMediaQuery(OVERVIEW_WIDE_QUERY);
  const title = <div className={`skeleton-title ${BLOCK} h-[2.5625rem] w-40 rounded-lg`} />;
  const account = <div className={`skeleton-account ${BLOCK} mr-1 size-9 rounded-full`} />;
  const period = `skeleton-period ${BLOCK} h-9 rounded-lg`;
  return (
    <div aria-busy="true">
      <p className="sr-only">Loading…</p>
      <div className={`mx-auto w-full px-4 md:max-w-[640px] ${OVERVIEW_WIDE_WIDTH}`} style={{ paddingBottom: TAB_BAR_CLEARANCE }}>
        {/* The skeleton-title, -period and -account classes are for the
            smoke test, which checks where the period block sits. On wide
            screens the row is built like LargeTitle's with an accessory:
            the title's and the button's sides share the room the block
            leaves, so the block sits centred, just where the control will
            arrive, and with large text the row wraps the same way. */}
        {wide ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-[calc(env(safe-area-inset-top)+1rem)]">
            <div className="flex-1">{title}</div>
            <div className={`${period} ${OVERVIEW_TITLE_PERIOD}`} />
            <div className="flex flex-1 justify-end">{account}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between pt-[calc(env(safe-area-inset-top)+1rem)]">
              {title}
              {account}
            </div>
            <div className={`${period} mt-4`} />
          </>
        )}
        {/* skeleton-card and skeleton-rows are for the smoke test, which
            checks that the columns sit side by side on wide screens. */}
        <div className={OVERVIEW_GRID}>
          {/* The card, the four quick actions and the chart. */}
          <div className={OVERVIEW_COLUMN}>
            <div className={`skeleton-card ${BLOCK} h-48 rounded-[20px]`} />
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <div className={`${BLOCK} size-14 rounded-full`} />
                  <div className={`${BLOCK} h-3 w-12 rounded`} />
                </div>
              ))}
            </div>
            <div className={`${BLOCK} h-64 rounded-xl`} />
          </div>
          {/* Some list rows: a heading and its list, twice, where the details
              and the first breakdown will be. Beside the card on wide screens
              and under the chart on phones. A 2px gap between the rows lets
              the page show through, as the hairlines do in the real list. */}
          <div className={`skeleton-rows ${OVERVIEW_COLUMN}`}>
            {[5, 4].map((rows, group) => (
              <div key={group}>
                <div className={`${BLOCK} h-[1.5625rem] w-28 rounded-md`} />
                <div className="mt-2 flex flex-col gap-0.5 overflow-hidden rounded-xl">
                  {Array.from({ length: rows }, (_, i) => (
                    <div key={i} className={`${BLOCK} h-[3.25rem]`} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* The tab bar's outline as a plain div, not a nav: the test driver
          waits for the real nav, which only appears once data has loaded.
          It's drawn into <body> like the real bar (see TabBar), so the two
          sit in exactly the same place and the swap can't be seen. Outside
          the busy region now, so it's hidden from screen readers itself. The
          smoke test finds it by its class. The fade under it is the real
          bar's too, so nothing changes at the bottom of the screen when the
          Overview arrives. */}
      {createPortal(
        <>
          <ScrollEdgeFade />
          <div
            aria-hidden="true"
            className="tab-bar-outline fixed inset-x-4 z-30 mx-auto grid grid-cols-3 items-center justify-items-center rounded-full border-[0.5px] border-separator bg-surface/80 px-2 md:max-w-[400px]"
            style={{ bottom: TAB_BAR_BOTTOM, minHeight: TAB_BAR_HEIGHT }}
          >
            <div className={`${BLOCK} size-6 rounded-md`} />
            <div className={`${BLOCK} size-14 rounded-full`} />
            <div className={`${BLOCK} size-6 rounded-md`} />
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
