import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { AccountMenu } from '../components/AccountMenu';
import { Banner } from '../components/Banner';
import { BoardHeader } from '../components/BoardHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Lists } from '../components/Lists';
import { BoardSkeleton } from '../components/Skeleton';
import { Toast } from '../components/Toast';
import { Editor } from '../editor/Editor';
import { useEditor } from '../editor/useEditor';
import { activityEntries, entryOf } from '../lib/activity';
import { errorMessage } from '../lib/api';
import { backStack } from '../lib/backStack';
import { LISTS, allDates, boardFor, boardHasToday, boardLists, boardName, boardResult, boardTone, listOf, moveFailureText, startDate, todayResult } from '../lib/board';
import { isPaid } from '../lib/catalog';
import { draftEntry } from '../lib/drafts';
import { formatCurrency } from '../lib/format';
import { periodName } from '../lib/labels';
import { saleTotal } from '../lib/salePricing';
import { useBackLayer } from '../lib/useBackLayer';
import { useBoardColour } from '../lib/useBoardColour';
import { useLedger } from '../lib/useLedger';
import { useSettle } from '../lib/useSettle';
import { useToast } from '../lib/useToast';
import { useToday } from '../lib/useToday';
import { useWide } from '../lib/useWide';
import { LoadError } from './LoadError';
import { Periods } from './Periods';

const cardOf = (key) => `[data-card="${key}"] .card-face`;
const addButtonOf = (list) => `[data-list="${list}"] .add-card`;

// The signed-in app: the ledger, the board that's open and what's open over
// it, and what to show while the ledger loads or when loading fails.
export function AppShell({ username, onLogout, initialLedger }) {
  const ledger = useLedger(initialLedger);
  const { sales, expenses, harvests } = ledger;
  const today = useToday();
  const wide = useWide();
  const { toast, show: say, hide: hush } = useToast();

  // The board that was opened, or null for this month's, which then moves on
  // by itself when the month does. `openedOn` is the day the owner opened it: a
  // board the app went to, to show a card just saved, has none, as it mustn't
  // decide the date the next card starts on.
  const [place, setPlace] = useState(null);
  const [tab, setTab] = useState('paid');
  const [periodsOpen, setPeriodsOpen] = useState(false);
  const [query, setQuery] = useState(null); // null when search is closed
  const [menuOpen, setMenuOpen] = useState(false);
  // A card to go to and mark out for a moment: { list, key, jump, focus }.
  const [spot, setSpot] = useState(null);
  // The sales being marked paid or not paid right now, by card key, and the
  // ones that failed, { paid, message } each.
  const [moving, setMoving] = useState({});
  const [moveFailures, setMoveFailures] = useState({});

  const records = useMemo(() => ({ sales, expenses, harvests }), [sales, expenses, harvests]);
  // All dates is worked out afresh, as records and days are added.
  const board = useMemo(() => {
    if (!place) return boardFor(today, 'monthly');
    return place.board.all ? allDates(records, today) : place.board;
  }, [place, records, today]);
  const boardKey = board.all ? 'all' : [board.g, board.value, board.from, board.to].join();
  const entries = useMemo(() => activityEntries(records), [records]);
  const looking = query?.trim() ?? '';
  const lists = useMemo(() => boardLists(entries, board, looking), [entries, board, looking]);
  const result = useMemo(() => boardResult(records, board, today), [records, board, today]);
  const editor = useEditor(ledger, { onSaved: handleSaved, onDeleted: handleDeleted, onClosed: handleClosed, onGone: handleGone });
  const { form } = editor;
  // One that was put right since, here or on another phone, needs no message.
  const failed = Object.entries(moveFailures)
    .map(([key, failure]) => ({ ...failure, entry: entries.find((one) => one.key === key) }))
    .filter(({ entry, paid }) => entry && isPaid(entry.record) !== paid);
  // A form or a board that opens or closes puts something else under the
  // finger, and so does an unpaid card that goes: the next one moves up, with
  // its own Mark as paid.
  const owed = useMemo(() => lists.owe.map((entry) => entry.key).join(), [lists]);
  useSettle([form?.n, form?.asking, periodsOpen, boardKey, owed].join('|'));
  useBoardColour(periodsOpen ? 'blue' : boardTone(board), !periodsOpen && !result.made);

  // Where the focus goes once the page has been drawn again, as selectors in
  // order of preference: what it was on is often what has just closed.
  const focusNext = useRef(null);
  useLayoutEffect(() => {
    const wanted = focusNext.current;
    if (!wanted) return;
    focusNext.current = null;
    for (const selector of wanted) {
      const element = document.querySelector(selector);
      if (element) {
        element.focus({ preventScroll: true });
        return;
      }
    }
  });

  useEffect(() => {
    if (!spot) return;
    const timer = setTimeout(() => setSpot(null), 1700);
    return () => clearTimeout(timer);
  }, [spot]);

  // ---- What Back and Escape close ----

  function closePeriods() {
    focusNext.current = ['.board-name'];
    setPeriodsOpen(false);
  }
  function closeSearch() {
    focusNext.current = ['[aria-label="Search all records"]'];
    setQuery(null);
  }
  function closeMenu() {
    focusNext.current = ['[aria-label="Account"]'];
    setMenuOpen(false);
  }
  useBackLayer(periodsOpen, closePeriods);
  useBackLayer(query !== null, closeSearch);
  useBackLayer(form !== null, editor.close);
  useBackLayer(menuOpen, closeMenu);

  // Escape does what Back does. A dialog hears its own Escape (see
  // EditorSheet and ConfirmDialog), so with one open this leaves it alone.
  useEffect(() => {
    function handleKey(event) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return;
      backStack.closeTop();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // A message goes once something else is started, but one with a button stays
  // its time: the button is the only way to take back what it says.
  function clearNote() {
    if (!toast?.action) hush();
  }

  // ---- Boards ----

  // Anything that changes the board waits for a form with something typed in
  // it (editor.leave), which can only be open at the same time on a computer.
  function openPeriods() {
    if (!editor.leave()) return;
    clearNote();
    setMenuOpen(false);
    setPeriodsOpen(true);
  }
  function openBoard(next) {
    clearNote();
    const isThisMonth = next.g === 'monthly' && next.value === boardFor(today, 'monthly').value;
    setPlace(isThisMonth ? null : { board: next, openedOn: today });
    closePeriods();
  }
  function openToday() {
    if (editor.leave()) openBoard(boardFor(today, 'daily'));
  }
  function openSearch() {
    clearNote();
    setQuery('');
  }
  function signOut() {
    closeMenu();
    if (editor.leave()) onLogout();
  }

  // ---- Forms ----

  function addTo(list) {
    if (!editor.leave()) return;
    setTab(list);
    const { kind, paid } = LISTS.find(({ key }) => key === list);
    const date = place?.openedOn && !looking ? startDate(board, today, place.openedOn) : today;
    // Someone who closed a form by mistake may well tap Add again, and the new
    // form covers the message offering it back. So the form offers it instead.
    const unsaved = toast?.action?.unsaved ?? form?.kept;
    const kept = unsaved && !unsaved.record && unsaved.kind === kind ? unsaved : null;
    if (kept) hush();
    else clearNote();
    editor.add({ kind, paid, date, from: [addButtonOf(list)], kept });
  }
  function openCard(key) {
    if (moving[key] || (form?.record && key === `${form.kind}:${form.record.id}`) || !editor.leave()) return;
    const entry = entries.find((one) => one.key === key);
    if (!entry) return;
    clearNote();
    const list = listOf(entry.kind, entry.record);
    editor.open(entry, [cardOf(key), addButtonOf(list)]);
  }

  function handleSaved({ kind, record, isNew }) {
    const entry = entryOf(kind, record);
    const list = listOf(kind, record);
    const isShown = (on, words) => boardLists([entry], on, words)[list].length > 0;
    // The board goes to the card: a search that wouldn't show it closes, and a
    // board of other dates gives way to the one it's on.
    if (!looking || !isShown(board, looking)) {
      if (looking) setQuery(null);
      if (!board.all && !isShown(board, '')) setPlace({ board: boardFor(record.date, board.g === 'range' ? 'monthly' : board.g), openedOn: null });
    }
    setTab(list);
    setSpot({ list, key: entry.key, jump: true, focus: true });
    const { title } = LISTS.find(({ key }) => key === list);
    const day = record.date === today ? '' : `, ${periodName('daily', record.date, today).replace('Yesterday', 'yesterday')}`;
    say(isNew ? `Saved in ${title}${day}.` : 'Changes saved.');
  }
  function handleDeleted({ kind, record }) {
    focusNext.current = [addButtonOf(listOf(kind, record))];
    say(`The ${kind} was deleted.`);
  }
  function handleClosed(closed, dirty) {
    focusNext.current = closed.from;
    if (dirty) say(`The ${closed.kind} was not saved.`, { label: 'Keep editing', run: () => latest.current.reopen(closed), unsaved: closed });
  }
  function reopen(closed) {
    if (editor.leave()) editor.reopen(closed);
  }
  function handleGone(kind) {
    focusNext.current = ['.board-name'];
    say(`This ${kind} was deleted on another device.`);
  }

  // ---- Marking a sale paid, or not paid ----

  // The card moves when the server says so, not before: until then it's where
  // it was, saying "Saving…". The board stays where it is, so several debts
  // can be settled in a row, even of another month; the message names the month.
  async function moveSale(key, paid, isUndo = false) {
    const entry = entries.find((one) => one.key === key);
    if (!entry || moving[key]) return;
    // Its own form holds a paid choice too, and saving that would undo this.
    if (form?.record && key === `${form.kind}:${form.record.id}` && !editor.leave()) return;
    const from = lists[listOf('sale', entry.record)];
    setMoveFailures(({ [key]: _, ...others }) => others);
    setMoving((now) => ({ ...now, [key]: true }));
    let saved;
    try {
      saved = await ledger.updateSaleStatus(entry.id, paid ? 'paid' : 'pending');
    } catch (err) {
      if (err.status === 404) {
        ledger.retry();
        handleGone('sale');
      } else {
        setMoveFailures((now) => ({ ...now, [key]: { paid, message: errorMessage(err, '') } }));
      }
      return;
    } finally {
      setMoving(({ [key]: _, ...others }) => others);
    }
    // The keyboard carries on in the list the card has left, at its neighbour.
    const active = document.activeElement;
    if (!isUndo && (active === document.body || active?.closest(`[data-card="${key}"]`))) {
      const at = from.indexOf(entry);
      const next = from[at + 1] ?? from[at - 1];
      focusNext.current = [...(next ? [cardOf(next.key)] : []), addButtonOf(listOf('sale', entry.record))];
    }
    const list = listOf('sale', saved);
    if (isUndo) setTab(list);
    setSpot({ list, key, jump: isUndo, focus: isUndo });
    const month = boardName(boardFor(saved.date, 'monthly'), today);
    const effect = `${formatCurrency(saleTotal(saved))} ${paid ? 'now counts' : 'no longer counts'} as profit in ${month}.`;
    if (isUndo) say(`Undone. ${effect}`);
    else say(`Marked as ${paid ? 'paid' : 'not paid'}. ${effect}`, { label: 'Undo', run: () => latest.current.moveSale(key, !paid, true) });
  }

  // The lists are drawn again only when what they show changes (see
  // RecordCard), so what they're handed has to stay the same function while
  // still doing what this moment's one does. A message's button needs it too:
  // it's pressed seconds after the message was made.
  const latest = useRef(null);
  useLayoutEffect(() => { latest.current = { addTo, openCard, reopen, moveSale, moving, form }; });
  const onAdd = useCallback((list) => latest.current.addTo(list), []);
  const onOpen = useCallback((key) => latest.current.openCard(key), []);
  const onPay = useCallback((key) => latest.current.moveSale(key, true), []);
  const onMove = useCallback((key, paid) => latest.current.moveSale(key, paid), []);
  // Not while it's already moving, nor while its own form is open: that's
  // where its paid choice is being made, and saving would undo the move.
  const canDrag = useCallback((key) => {
    const { moving: busy, form: open } = latest.current;
    return !busy[key] && !(open?.kind === 'sale' && key === `sale:${open.record?.id}`);
  }, []);

  // ---- Loading ----

  // Whether a load has ever succeeded. That decides how a failure looks: a
  // full-screen error when there's nothing to show yet, a banner over the
  // last good data when there is. A ref rather than state, because changing
  // it never needs a redraw of its own: the error that makes it matter
  // arrives with a render anyway.
  const loadedOnce = useRef(false);
  // On while a reload runs before anything has loaded: the full-screen Retry,
  // or the reload when the app comes back to the foreground (below). The
  // ledger clears its error the moment a reload starts, so without this the
  // empty lists would flash up, and count as loaded, before any data had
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

  if (ledger.loading || retrying) return <BoardSkeleton />;
  if (ledger.error && !loadedOnce.current) return <LoadError message={ledger.error} onRetry={retryFirstLoad} />;

  // ---- Drawing ----

  const account = (
    <AccountMenu username={username} open={menuOpen} onOpen={() => setMenuOpen(true)} onClose={closeMenu} onSignOut={signOut} />
  );
  // Beside the board, the card being filled in takes shape in its own list.
  const beside = wide && form !== null;
  const draft = beside ? (form.draft ? draftEntry(form.draft) : entryOf(form.kind, form.record)) : null;

  return (
    <>
      {periodsOpen ? (
        <Periods ledger={records} board={board} today={today} account={account} onChoose={openBoard} onBack={closePeriods} />
      ) : (
        <main className="board" data-board data-editing={beside || undefined}>
          <BoardHeader
            name={boardName(board, today)}
            result={result}
            todayText={board.g === 'daily' && boardHasToday(board, today) ? null : todayResult(records, today)}
            query={query}
            found={LISTS.reduce((count, { key }) => count + lists[key].length, 0)}
            account={account}
            onPeriods={openPeriods}
            onToday={openToday}
            onSearch={openSearch}
            onQuery={setQuery}
            onCloseSearch={closeSearch}
          />
          {failed.length > 0 && (
            <Banner actionLabel="Try again" onAction={() => failed.forEach(({ entry, paid }) => moveSale(entry.key, paid))} onDismiss={() => setMoveFailures({})}>
              {moveFailureText(failed)}
            </Banner>
          )}
          {ledger.error && (
            <Banner actionLabel="Retry" onAction={() => ledger.retry()}>Couldn’t refresh. Showing what was loaded before.</Banner>
          )}
          {/* Only when a refresh drags on (3 seconds or more), so a quick one
              never makes the screen flicker. */}
          {!ledger.error && ledger.syncStatus === 'slow' && (
            <p role="status" className="notice flex items-center gap-1.5 text-white">
              <LoaderCircle size={17} className="motion-safe:animate-spin" aria-hidden="true" />
              Updating…
            </p>
          )}
          <Lists
            key={boardKey}
            lists={lists}
            today={today}
            query={looking}
            hasSales={sales.length > 0}
            tab={tab}
            onTab={setTab}
            spot={spot}
            draft={draft && { list: listOf(draft.kind, draft.record), entry: draft }}
            openKey={beside && form.record ? `${form.kind}:${form.record.id}` : null}
            moving={moving}
            canDrag={canDrag}
            onAdd={onAdd}
            onOpen={onOpen}
            onPay={onPay}
            onMove={onMove}
          />
        </main>
      )}
      <Toast toast={toast} onHide={hush} />
      {form && <Editor key={form.n} editor={editor} wide={wide} today={today} />}
      {form?.asking && (
        <ConfirmDialog
          title={`Delete this ${form.kind}?`}
          message="This can’t be undone."
          confirmLabel="Delete"
          cancelLabel="Keep it"
          onConfirm={editor.remove}
          onCancel={() => editor.ask(false)}
        />
      )}
    </>
  );
}
