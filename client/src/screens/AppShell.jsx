import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react';
import { appHistory } from '../lib/appHistory';
import { useLedger } from '../lib/useLedger';
import { getPeriodDefaultValue, getTodayLocal } from '../lib/periods';
import { Banner } from '../components/Banner';
import { OverviewSkeleton } from '../components/Skeleton';
import { TAB_BAR_CLEARANCE, TabBar } from '../components/TabBar';
import { ToastProvider } from '../components/Toast';
import { AccountButton, AccountSheet } from '../sheets/AccountSheet';
import { AddSheet } from '../sheets/AddSheet';
import { DetailsSheet } from '../sheets/DetailsSheet';
import { Activity } from './Activity';
import { OVERVIEW_WIDE_WIDTH, Overview } from './Overview';

// The tab lives in the address: #activity is Activity, anything else is
// the Overview. So a reload stays on the same tab, and the phone's Back
// button can move between them.
const tabFromHash = () => (window.location.hash === '#activity' ? 'activity' : 'overview');

// The signed-in app: the ledger, the two tabs, the sheets over them, and
// what to show while the ledger loads or when loading fails.
export function AppShell({ username, onLogout, initialLedger }) {
  const ledger = useLedger(initialLedger);
  const [tab, setTab] = useState(tabFromHash);
  // Each tab's settings live here rather than in the tab, so they survive
  // switching away and back while the app is open.
  const [overview, setOverview] = useState(() => {
    const thisMonth = getPeriodDefaultValue('monthly');
    return { granularity: 'monthly', selected: thisMonth, windowEnd: thisMonth, view: 'chart', metric: 'profit' };
  });
  const [activity, setActivity] = useState({ filter: 'all', query: '', limit: 30 });
  // null, { type: 'add', kind }, { type: 'details', key } or { type: 'account' }.
  // One value, so only one sheet can ever be open.
  const [sheet, setSheet] = useState(null);
  // Worked out on every render rather than once, so an app left open past
  // midnight moves on to the new day.
  const today = getTodayLocal();

  // Back and Forward between the tabs change the hash, so following it is
  // all that's needed. (pushState and replaceState don't fire hashchange;
  // showActivity and showOverview set the tab themselves.)
  useEffect(() => {
    const followHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, []);

  // The tabs share the page's scroll position, so each switch starts the new
  // tab at its top. Switches are instant, so this runs before the browser
  // paints the new tab rather than after.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [tab]);

  // Going to Activity adds a history entry, so Back returns to the Overview.
  // The tab bar calls this with nothing, so the tab shows the filter and search
  // as the owner left them. The shortcuts (Unpaid, See all) pass the filter
  // and search they want, which start a fresh list at its first page.
  function showActivity(next) {
    if (next) setActivity({ filter: next.filter, query: next.query, limit: 30 });
    if (tab === 'activity') return;
    // Through appHistory, so the entry isn't lost if a sheet's step back off
    // its own entry is still on its way.
    appHistory.run(() => history.pushState({ tab: 'activity' }, '', '#activity'));
    setTab('activity');
  }

  // Coming back to the Overview steps back over that entry instead of adding
  // a new one. Adding one would leave Overview → Activity → Overview in the
  // history, and Back would then reopen the tab the owner had just left. If
  // the app was opened straight on #activity there's no entry to step back
  // over (Back would leave the app), so the address is rewritten in place.
  //
  // The step back is appHistory's, so a sheet opened before it lands (+
  // tapped straight after this tab) waits for it instead of losing its entry
  // and taking the step for a Back press. The choice is made when appHistory
  // runs it: while a step is on its way, history.state still describes the
  // entry being left.
  function showOverview() {
    if (tab === 'overview') return;
    appHistory.run(() => {
      if (history.state?.tab === 'activity') {
        appHistory.back(); // the hashchange that follows switches the tab
      } else {
        history.replaceState(null, '', window.location.pathname);
        setTab('overview');
      }
    });
  }

  const closeSheet = () => setSheet(null);

  // Whether a load has ever succeeded. That decides how a failure looks: a
  // full-screen error when there's nothing to show yet, a banner over the
  // last good data when there is. A ref rather than state, because changing
  // it never needs a redraw of its own: the error that makes it matter
  // arrives with a render anyway.
  const loadedOnce = useRef(false);
  // On while a reload runs before anything has loaded: the full-screen Retry,
  // or the reload when the app comes back to the foreground (below). The
  // ledger clears its error the moment a reload starts, so without this the
  // empty tabs would flash up, and count as loaded, before any data had
  // arrived. So "loaded once" only ever follows a load that succeeded.
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (!ledger.loading && !ledger.error && !retrying) loadedOnce.current = true;
  }, [ledger.loading, ledger.error, retrying]);

  function retryFirstLoad() {
    setRetrying(true);
    Promise.resolve(ledger.retry()).finally(() => setRetrying(false));
  }

  // The ledger reloads by itself whenever the app comes back to the
  // foreground (say, after a trip to Settings to turn the signal on). Until a
  // load has succeeded, that reload has to look like a Retry: the skeleton,
  // then the full-screen error again if it fails too. So this listens for the
  // same moment and marks it as retrying. Both listeners run before React
  // draws again (React doesn't treat this event as urgent, so it waits for
  // the event to finish), and retry() joins the request the ledger has just
  // started rather than sending another, so the cleared error and `retrying`
  // reach the screen together. useEffectEvent lets the listener, added once,
  // still call this render's retryFirstLoad.
  const retryOnReturn = useEffectEvent(() => {
    if (document.visibilityState === 'visible' && !loadedOnce.current) retryFirstLoad();
  });
  useEffect(() => {
    const handleVisibility = () => retryOnReturn();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  if (ledger.loading || retrying) return <OverviewSkeleton />;
  if (ledger.error && !loadedOnce.current) return <LoadError message={ledger.error} onRetry={retryFirstLoad} />;

  let notice = null;
  if (ledger.error) {
    notice = (
      <div className="mt-3">
        <Banner actionLabel="Retry" onAction={() => ledger.retry()}>Couldn’t refresh. Showing what was loaded before.</Banner>
      </div>
    );
  } else if (ledger.syncStatus === 'slow') {
    notice = <UpdatingPill />;
  }

  // A centred 640px column from 768px up. From 1100px the Overview widens to
  // 1040px for its two columns; Activity stays narrow, because a list reads
  // best that way. The 1100px is written as 68.75rem (the same width at the
  // default text size) because Tailwind can only order breakpoints that use
  // one unit: a px one came out before md's 48rem, and md's cap won. The wide
  // width comes from Overview.jsx, which shares it with the loading skeleton.
  return (
    <ToastProvider>
      <main
        className={`mx-auto w-full px-4 md:max-w-[640px] ${tab === 'overview' ? OVERVIEW_WIDE_WIDTH : ''}`}
        style={{ paddingBottom: TAB_BAR_CLEARANCE }}
      >
        {tab === 'overview' ? (
          <Overview
            ledger={ledger}
            today={today}
            state={overview}
            onStateChange={setOverview}
            onAdd={(kind) => setSheet({ type: 'add', kind })}
            onOpenEntry={(key) => setSheet({ type: 'details', key })}
            onShowUnpaid={() => showActivity({ filter: 'unpaid', query: '' })}
            onShowActivity={showActivity}
            notice={notice}
            account={<AccountButton username={username} onClick={() => setSheet({ type: 'account' })} />}
          />
        ) : (
          <Activity
            ledger={ledger}
            today={today}
            state={activity}
            onStateChange={setActivity}
            onOpenEntry={(key) => setSheet({ type: 'details', key })}
            notice={notice}
          />
        )}
      </main>
      <TabBar
        tab={tab}
        onOverview={showOverview}
        onActivity={() => showActivity()}
        onAdd={() => setSheet({ type: 'add', kind: 'sale' })}
      />
      <AddSheet
        open={sheet?.type === 'add'}
        initialKind={sheet?.kind}
        ledger={ledger}
        actions={{ addSale: ledger.addSale, addExpense: ledger.addExpense, addHarvest: ledger.addHarvest }}
        today={today}
        onClose={closeSheet}
      />
      <DetailsSheet
        entryKey={sheet?.type === 'details' ? sheet.key : null}
        ledger={ledger}
        actions={{
          updateSale: ledger.updateSale,
          updateSaleStatus: ledger.updateSaleStatus,
          deleteSale: ledger.deleteSale,
          updateExpense: ledger.updateExpense,
          deleteExpense: ledger.deleteExpense,
          deleteHarvest: ledger.deleteHarvest,
        }}
        today={today}
        onClose={closeSheet}
      />
      <AccountSheet open={sheet?.type === 'account'} onClose={closeSheet} username={username} onLogout={onLogout} />
    </ToastProvider>
  );
}

// Appears only when a background refresh drags on (3 seconds or more), so a
// quick refresh never makes the screen flicker. On the surface colour rather
// than the grey fill: grey secondary text on grey is too faint to read
// (4.1:1 in light mode, under the 4.5:1 that text needs).
function UpdatingPill() {
  return (
    <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-subhead text-label-2">
      <LoaderCircle size={17} className="motion-safe:animate-spin" aria-hidden="true" />
      Updating…
    </p>
  );
}

// The words useLedger gives a failed load that brought no reason of its own:
// no connection, or a server error without a message. Under the heading they
// only said the same thing twice, so the screen says instead what happened
// and what to do, in words true of both cases.
const NO_REASON = 'Could not load your records. Please retry.';
const NO_REASON_BODY = 'Your records are kept online and didn’t come through this time. Check your connection, then retry.';

// The first load failed, so there's nothing to show behind a banner. A
// failure that has its own words (the session ran out, or the server said
// what went wrong) still shows them as they are. text-pretty keeps a lone
// word ("retry.") off the message's last line.
function LoadError({ message, onRetry }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
      <div role="alert" className="flex flex-col items-center">
        <CircleAlert size={24} className="text-destructive" aria-hidden="true" />
        <h1 className="mt-3 text-title3">Couldn’t load the ledger</h1>
        <p className="mt-1 max-w-sm text-subhead text-pretty text-label-2">{message === NO_REASON ? NO_REASON_BODY : message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-6 text-headline text-on-accent hover:brightness-110 active:brightness-90"
      >
        <RefreshCw size={17} aria-hidden="true" />
        Retry
      </button>
    </main>
  );
}
