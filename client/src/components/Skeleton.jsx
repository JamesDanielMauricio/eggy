import { createPortal } from 'react-dom';
import { useMediaQuery } from '../lib/useMediaQuery';
import { OVERVIEW_COLUMN, OVERVIEW_GRID, OVERVIEW_RESULT, OVERVIEW_TITLE_PERIOD, OVERVIEW_WIDE_QUERY, OVERVIEW_WIDE_WIDTH } from '../screens/Overview';
import { KINDS } from './kinds';
import { ScrollEdgeFade, TAB_BAR_BOTTOM, TAB_BAR_CLEARANCE, TAB_BAR_HEIGHT, TAB_BAR_OVERHANG } from './TabBar';

const BLOCK = 'bg-fill motion-safe:animate-pulse';

// The Overview's shape in grey blocks, shown while the ledger loads (and
// while the app checks the sign-in), so the real screen arrives in the same
// places instead of jumping into them. The layout classes come from the
// Overview itself, so the two can't drift apart: one column on phones, two
// side by side within 1040px from 1100px. The pulse is what says
// "loading", so reduced motion keeps the blocks still.
export function OverviewSkeleton() {
  // The period switch's block goes where the Overview puts the switch: in the
  // title row from 1100px, under it below that (OVERVIEW_WIDE_QUERY).
  const wide = useMediaQuery(OVERVIEW_WIDE_QUERY);
  const title = <div className={`skeleton-title ${BLOCK} h-9 w-36 rounded-lg`} />;
  const account = <div className={`skeleton-account ${BLOCK} mr-1 size-9 rounded-full`} />;
  const period = `skeleton-period ${BLOCK} h-11 rounded-full`;
  return (
    <div aria-busy="true">
      <p className="sr-only">Loading…</p>
      <div className={`mx-auto w-full px-5 md:max-w-[640px] ${OVERVIEW_WIDE_WIDTH}`} style={{ paddingBottom: TAB_BAR_CLEARANCE }}>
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
          </>
        )}
        {/* skeleton-card and skeleton-rows are for the smoke test, which
            checks that the columns sit side by side on wide screens. */}
        <div className={OVERVIEW_GRID}>
          {/* The period switch (on phones) and stepper, the sentence with the
              big figure, the two boxes, the Record buttons and the chart. */}
          <div className={OVERVIEW_COLUMN}>
            <div className={OVERVIEW_RESULT}>
              {!wide && <div className={period} />}
              <div className={`${BLOCK} h-11 rounded-full`} />
              <div className="skeleton-card flex flex-col gap-3">
                <div className={`${BLOCK} h-[7.0875rem] w-3/4 rounded-box`} />
                <div className={`${BLOCK} h-8 w-full rounded-box`} />
                <div className={`${BLOCK} h-15 rounded-box`} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {KINDS.map((kind) => <div key={kind} className={`${BLOCK} h-[6.5rem] rounded-record`} />)}
              </div>
            </div>
            <div className={`${BLOCK} h-64 rounded-card`} />
          </div>
          {/* Some list rows: a heading and its list, twice, where the details
              and the first breakdown will be. Beside the card on wide screens
              and under the chart on phones. A 2px gap between the rows lets
              the page show through, as the hairlines do in the real list. */}
          <div className={`skeleton-rows ${OVERVIEW_COLUMN}`}>
            {[5, 4].map((rows, group) => (
              <div key={group}>
                <div className={`${BLOCK} h-[1.625rem] w-28 rounded-md`} />
                <div className="mt-2 flex flex-col gap-0.5 overflow-hidden rounded-card">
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
            className="tab-bar-outline fixed inset-x-0 z-30 border-t-[0.5px] border-separator bg-bg"
            style={{ bottom: TAB_BAR_BOTTOM, paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="mx-auto grid max-w-[400px] grid-cols-3 items-center justify-items-center px-2" style={{ minHeight: TAB_BAR_HEIGHT }}>
              <div className={`${BLOCK} size-6 rounded-md`} />
              <div className={`${BLOCK} size-14 self-start rounded-full`} style={{ marginTop: `calc(-1 * ${TAB_BAR_OVERHANG})` }} />
              <div className={`${BLOCK} size-6 rounded-md`} />
            </div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
