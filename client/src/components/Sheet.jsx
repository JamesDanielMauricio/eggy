import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useDragControls, useIsPresent, useReducedMotion } from 'motion/react';
import { LoaderCircle } from 'lucide-react';
import { appHistory } from '../lib/appHistory';
import { SPRING } from '../lib/motion';
import { useMediaQuery } from '../lib/useMediaQuery';
import { ConfirmDialog } from './ConfirmDialog';
import { KIND_FILL } from './kinds';
import { DialogToastHost } from './Toast';

// Letting go of a dragged sheet closes it when it has travelled more than
// CLOSE_DISTANCE px down, or is still moving faster than CLOSE_VELOCITY px/s
// (a quick flick that covers little ground). Anything gentler reads as a
// nudge, and the sheet springs back, so a wobbly tap on the top bar never
// throws away the sheet.
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 500;

// The least height, in px, a form needs between the top bar and a footer
// pinned under it. With less (a phone on its side with the keyboard up) the
// field being typed in could be out of sight, so the footer goes to the end of
// the form instead. 197 is what a 360px-high window leaves at the usual text
// size. The room is measured, rather than the window compared with 360,
// because large text makes the top bar and the footer taller too.
const MIN_FORM_ROOM = 197;

const INSTANT = { duration: 0 };

const SheetContext = createContext({ requestClose: () => {} });

// For anything inside a sheet (a Cancel button, a form) that wants to close
// it the same careful way the sheet itself does: never mid-save, and asking
// first when there's unsaved input.
// The hook shares the sheet's private context, so it lives beside Sheet; the
// only cost is a full page reload instead of a hot swap when this file
// changes in development.
// oxlint-disable-next-line react/only-export-components
export function useSheet() {
  return useContext(SheetContext);
}

// A panel that rises from the bottom of the phone (a centred dialog on wider
// screens) over a dimmed page. Mount it once and toggle `open`: it animates,
// manages Back, focus and scrolling around that.
//
// It's a native <dialog> opened with showModal(), which gives three things
// for free: it sits above everything else on the page, the page behind can't
// be clicked or tabbed into, and Escape asks it to close.
//
// `fitContent` makes the panel, on phones, only as tall as its content (up
// to the usual height) instead of always that tall, as the account and add
// sheets are. Without it the panel is always that tall, which keeps the top
// bar in one place while what's below it changes.
//
// `footer` is the sheet's main button (see SaveButton). It sits under the
// scrolling part, not over it, so it's always in view and can never cover the
// field that has focus. When that leaves the form too little room
// (MIN_FORM_ROOM), it goes at the end of the scrolling part instead, and
// .sheet-body is marked data-footer-inside for content that has to know.
//
// `onBack` hears the owner's Back press first, for a question the content
// keeps open over the sheet in a dialog of its own (the details sheet's
// "Delete this sale?"). It answers that question and returns true, and the
// sheet stays open; false lets the sheet handle the press as usual.
export function Sheet({ open, onClose, title, leading, trailing, footer, dirty = false, discardTitle, busy = false, fitContent = false, onBack, children }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const titleId = useId();
  const wide = useMediaQuery('(min-width: 768px)');
  const visibleHeight = useVisibleHeight(open);
  const [confirming, setConfirming] = useState(false);
  // Whether the <dialog> itself is open. It opens with `open`, but closes
  // only once the panel's exit animation ends, so this, not `open`, says when
  // toasts belong inside it: a "Saved" toast fired as the sheet closes shows
  // above the leaving panel, where it's seen and heard.
  const [shown, setShown] = useState(false);

  // Whether the history entry this sheet pushed is the current one.
  const entryOnTop = useRef(false);
  // Whatever had focus when the sheet opened, to hand focus back on close.
  const opener = useRef(null);
  const pressInPanel = useRef(false);
  // What had focus when the browser announced a close the sheet can't
  // refuse, so a busy sheet can put focus back when it opens itself again
  // (handleNativeClose).
  const focusBeforeForcedClose = useRef(null);
  // Whether this sheet put sheet-dimmed on <html>, so only it takes it off.
  const dimmed = useRef(false);

  // Every way of closing goes through here, except a Back press while the
  // sheet can close and a close the browser forces (both handled below).
  function requestClose() {
    if (busy) return;
    if (dirty) setConfirming(true);
    else onClose();
  }

  // The Back listener is added once, so it reads the current props from here.
  const latest = useRef(null);
  useLayoutEffect(() => {
    latest.current = { dirty, busy, requestClose, onBack };
  });

  // A layout effect, so the dialog opens before the first frame is painted
  // and the panel's rise starts from the bottom edge.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (open) {
      opener.current = document.activeElement;
      pressInPanel.current = false;
      if (!dialog.open) dialog.showModal();
      // Focus starts on the title, not on a button. showModal() puts it on
      // the first button (Cancel, or Done or Save), and on a phone, where a
      // tap gives the button that opened the sheet no focus of its own, the
      // browser then draws the keyboard ring around that button, as if it
      // had been pressed. The title is also where a screen reader should
      // start, and the first Tab from it reaches the top bar's buttons.
      titleRef.current?.focus({ preventScroll: true });
      setShown(true);
      // sheet-dimmed darkens the strip beside the page that the dim can't
      // cover (see index.css). It comes off as the dim starts to fade, below,
      // while sheet-open stays until the panel has gone.
      document.documentElement.classList.add('sheet-open', 'sheet-dimmed');
      dimmed.current = true;
      // The sheet gets a history entry of its own, so the phone's Back button
      // closes the sheet instead of leaving the screen behind it. Pushed
      // through appHistory, which holds it back while a step back (another
      // sheet's, or the Home tab's) is still on its way: pushed in that
      // moment, the entry would be skipped and lost.
      appHistory.run(() => {
        history.pushState({ sheet: true }, '');
        entryOnTop.current = true;
      });
      return;
    }
    if (dimmed.current) {
      dimmed.current = false;
      document.documentElement.classList.remove('sheet-dimmed');
    }
    // Closed some other way (Cancel, Escape, the backdrop, a swipe) while its
    // entry is still current: step back off it, or the next Back press would
    // land on a dead entry and seem to do nothing. Checked when appHistory
    // runs this, as the entry may itself still be waiting to be pushed.
    appHistory.run(() => {
      if (!entryOnTop.current) return;
      entryOnTop.current = false;
      appHistory.back();
    });
  }, [open]);

  // The owner's Back. appHistory passes on only the owner's own steps, never
  // the app's (a sheet stepping off its entry, the Home tab leaving
  // Records), so each one that reaches here is a real Back press.
  useEffect(() => appHistory.onOwnerNavigation(() => {
    if (!entryOnTop.current) return; // not about this sheet (it isn't open)
    // The owner pressed Back: the browser has already left the sheet's entry.
    entryOnTop.current = false;
    const { dirty, busy, requestClose, onBack } = latest.current;
    const putEntryBack = () => appHistory.run(() => {
      history.pushState({ sheet: true }, '');
      entryOnTop.current = true;
    });
    // A question open over the sheet takes the press first, and answers it
    // the way Android's Back already does (there, Back reaches the top dialog
    // as a cancel). The sheet stays, so its entry goes back.
    if (onBack?.()) {
      putEntryBack();
      return;
    }
    // The sheet can't close yet (there's input to ask about, or a save still
    // running), so put its entry back before anything else: the owner hasn't
    // decided to leave.
    if (dirty || busy) putEntryBack();
    requestClose();
  }), []);

  // If the sheet goes away while open (signing out, say), don't leave the
  // page behind it unable to scroll.
  useEffect(() => () => document.documentElement.classList.remove('sheet-open', 'sheet-dimmed'), []);

  // Escape, and on Android the Back button too, reach an open dialog as a
  // `cancel` event. Cancelling it stops the browser closing the dialog
  // itself, so the sheet's own rules decide (no closing mid-save, ask first
  // if there's unsaved input).
  function handleCancel(event) {
    // React also hands this handler the cancel of a dialog nested inside the
    // sheet, such as a ConfirmDialog in its content.
    if (event.target !== dialogRef.current) return;
    // Browsers stop a page from refusing to close over and over (Escape twice
    // with no tap in between): then the event can't be cancelled, the dialog
    // closes regardless, and handleNativeClose decides what happens next.
    if (!event.cancelable) {
      focusBeforeForcedClose.current = document.activeElement;
      return;
    }
    event.preventDefault();
    requestClose();
  }

  // The dialog closed. Usually that's handleExitComplete below; otherwise the
  // browser forced it, as above.
  function handleNativeClose(event) {
    if (event.target !== dialogRef.current) return;
    // The browser announces a close (this event) a moment after it happens,
    // not at once: on a slow phone, as much as half a second later. If the
    // sheet has opened again in between, as when Record is tapped the instant
    // a sheet finishes leaving, the announcement is about the close before
    // (handleExitComplete's), and the dialog is open again now. Treating it
    // as news would close the sheet the owner has just opened.
    if (dialogRef.current.open) return;
    const focused = focusBeforeForcedClose.current;
    focusBeforeForcedClose.current = null;
    if (open && busy) {
      // A sheet that's saving can't be dismissed, just as a phone's own sheets
      // refuse to go while they save: if the save fails, its error has to
      // appear in this sheet, with everything the owner typed still there. So
      // the dialog opens again straight away and nothing else changes: `open`
      // stays true, the page behind stays locked (sheet-open), and toasts
      // stay in this sheet (`shown`). Closing sent focus out to the button
      // that opened the sheet, and opening again doesn't bring it back to
      // where the owner was, so it's put back on that control, or on the
      // title, where a sheet's focus starts, when that control has gone.
      // (The content keeps its scroll position by itself.)
      const dialog = dialogRef.current;
      dialog.showModal();
      if (focused?.isConnected && dialog.contains(focused)) focused.focus({ preventScroll: true });
      else titleRef.current?.focus({ preventScroll: true });
      return;
    }
    // Otherwise the close stands: tell the parent, so its `open` state
    // matches the screen again.
    setShown(false);
    if (open) onClose();
  }

  // The dialog fills the screen, and the dimmed backdrop is drawn with
  // pointer-events: none, so a tap beside the panel lands on the <dialog>
  // itself and closes the sheet. But a press that starts in the panel and
  // ends beside it (selecting text in a field, a drag) also fires its click
  // on the dialog, the nearest element holding both ends; closing then would
  // throw away the owner's input. So a press that begins in the panel marks
  // the click that follows as not a backdrop tap. A press that begins on the
  // backdrop clears the mark, in case the browser abandoned the last press
  // (a scroll fires no click to clear it).
  function handlePanelPointerDown() {
    pressInPanel.current = true;
  }
  function handleDialogPointerDown(event) {
    if (event.target === event.currentTarget) pressInPanel.current = false;
  }
  function handleDialogClick(event) {
    const startedInPanel = pressInPanel.current;
    pressInPanel.current = false;
    if (event.target === event.currentTarget && !startedInPanel) requestClose();
  }

  function handleDragEnd(_event, info) {
    if (info.offset.y > CLOSE_DISTANCE || info.velocity.y > CLOSE_VELOCITY) requestClose();
  }

  // Runs once the panel has finished leaving. Only now does the dialog really
  // close: closing it first would snap the panel out of sight before its
  // exit animation could play.
  function handleExitComplete() {
    dialogRef.current?.close();
    setShown(false);
    document.documentElement.classList.remove('sheet-open');
    // Keyboard and screen reader users carry on from the button they used.
    // On Records that can have gone meanwhile (an empty list's Record button
    // once there's something in the list, the row of a deleted entry), and
    // then from the Record button in the title row, which is always there.
    const target = opener.current?.isConnected ? opener.current : document.querySelector('.record-entry');
    opener.current = null;
    target?.focus({ preventScroll: true });
  }

  return (
    <SheetContext.Provider value={{ requestClose }}>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="sheet fixed inset-0 m-0 size-full max-h-none max-w-none overflow-clip bg-transparent p-0 text-label backdrop:bg-transparent"
        onCancel={handleCancel}
        onClose={handleNativeClose}
        onPointerDown={handleDialogPointerDown}
        onClick={handleDialogClick}
      >
        <AnimatePresence onExitComplete={handleExitComplete}>
          {open && (
            <SheetLayer
              key="layer"
              wide={wide}
              fitContent={fitContent}
              visibleHeight={visibleHeight}
              titleId={titleId}
              titleRef={titleRef}
              title={title}
              leading={leading}
              trailing={trailing}
              footer={footer}
              onPanelPointerDown={handlePanelPointerDown}
              onDragEnd={handleDragEnd}
            >
              {children}
            </SheetLayer>
          )}
        </AnimatePresence>
        {/* Outside the panel, which turns inert while it leaves, so a toast
            here stays readable through the exit. */}
        <DialogToastHost active={shown} />
      </dialog>
      <ConfirmDialog
        open={confirming}
        title={discardTitle}
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onConfirm={() => { setConfirming(false); onClose(); }}
        onCancel={() => setConfirming(false)}
      />
    </SheetContext.Provider>
  );
}

// The dimmed backdrop and the panel. A component of its own so it can ask
// whether it's on its way out (useIsPresent): a leaving panel is made inert,
// so a second tap during its exit can't press anything in it.
function SheetLayer({ wide, fitContent, visibleHeight, titleId, titleRef, title, leading, trailing, footer, onPanelPointerDown, onDragEnd, children }) {
  const present = useIsPresent();
  const reduce = useReducedMotion();
  const dragControls = useDragControls();
  const leave = reduce ? INSTANT : { duration: 0.2, ease: 'easeIn' };

  // The panel is never taller than the part of the screen that's visible
  // (8px short of it). With an iPhone keyboard up that part shrinks, and the
  // sheet shrinks with it, so its top bar stays on screen above the keyboard.
  const height = visibleHeight ? `min(92dvh, ${visibleHeight - 8}px)` : '92dvh';

  // Whether the footer can stay under the form, worked out again whenever the
  // visible height changes. A layout effect, so it's settled before the frame
  // is painted and the button is never seen moving.
  const topBarRef = useRef(null);
  const footerRef = useRef(null);
  const [roomForFooter, setRoomForFooter] = useState(true);
  const hasFooter = !!footer;
  useLayoutEffect(() => {
    if (!hasFooter || visibleHeight === null) return;
    // The same height as the CSS above.
    const panelHeight = Math.min(0.92 * window.innerHeight, visibleHeight - 8);
    // The button, which is measured wherever it is now, and the padding it
    // has when pinned: 0.625rem above and 1rem below.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const footerHeight = footerRef.current.offsetHeight + 1.625 * rem;
    setRoomForFooter(panelHeight - topBarRef.current.offsetHeight - footerHeight >= MIN_FORM_ROOM);
  }, [hasFooter, visibleHeight, wide]);
  const pinned = hasFooter && roomForFooter;

  const panel = wide
    ? {
        className: 'absolute inset-0 m-auto h-fit w-[480px] max-w-[calc(100%-2rem)] rounded-sheet shadow-[0_8px_32px_rgba(0,0,0,0.2)]',
        style: { maxHeight: height },
        initial: { opacity: 0, scale: 0.96 },
        animate: { opacity: 1, scale: 1, transition: reduce ? INSTANT : { opacity: { duration: 0.2, ease: 'easeOut' }, scale: SPRING } },
        exit: { opacity: 0, scale: 0.96, transition: leave },
      }
    : {
        className: 'absolute inset-x-0 bottom-0 rounded-t-sheet',
        // That height is a ceiling for a fitContent sheet, and exact for the
        // rest. (Wide screens, above, always fit their content.)
        style: fitContent ? { maxHeight: height } : { height },
        initial: { y: '100%' },
        animate: { y: 0, transition: reduce ? INSTANT : SPRING },
        exit: { y: '100%', transition: leave },
      };

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black/40 dark:bg-black/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: reduce ? INSTANT : { duration: 0.25, ease: 'easeOut' } }}
        exit={{ opacity: 0, transition: leave }}
      />
      <motion.div
        className={`flex flex-col bg-sheet ${panel.className}`}
        style={panel.style}
        initial={panel.initial}
        animate={panel.animate}
        exit={panel.exit}
        inert={!present}
        onPointerDown={onPanelPointerDown}
        // Only the grabber and the top bar start a drag (dragListener off,
        // dragControls started from the handle below), so scrolling the
        // sheet's content never drags it away. The constraints pin the panel
        // in place; the elastic lets it follow a finger downwards only, and
        // pulls it back unless onDragEnd closes it.
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={onDragEnd}
      >
        {/* touch-action: none, or the browser would treat a finger moving
            here as a page scroll and cancel the drag.
            It's also a container query: when the panel is under 18rem wide
            (never at normal text size, as 18rem is then 288px; at 200% text
            it's 576px), the buttons and the title can't share one line, so
            the buttons take the first line and the title gets the second to
            itself, instead of being cut down to "New…". */}
        <div ref={topBarRef} className="@container touch-none" onPointerDown={(event) => dragControls.start(event)}>
          <div className="sheet-grabber mx-auto mt-[5px] h-[5px] w-9 rounded-full bg-label-2" aria-hidden="true" />
          <div className="grid min-h-11 grid-cols-[minmax(max-content,1fr)_minmax(0,max-content)_minmax(max-content,1fr)] items-center gap-2 px-4 @max-[18rem]:grid-cols-2">
            <div className="justify-self-start">{leading}</div>
            <h2 id={titleId} ref={titleRef} tabIndex={-1} className="dialog-title truncate text-center text-headline @max-[18rem]:col-span-2 @max-[18rem]:row-start-2">{title}</h2>
            <div className="justify-self-end @max-[18rem]:col-start-2 @max-[18rem]:row-start-1">{trailing}</div>
          </div>
        </div>
        {/* Whichever part is lowest pads for the iPhone's home indicator. */}
        <div
          data-footer-inside={hasFooter && !pinned ? '' : undefined}
          className={`sheet-body group/sheet min-h-0 flex-auto overflow-y-auto overscroll-contain px-4 ${pinned ? 'pb-4' : 'pb-[max(env(safe-area-inset-bottom),1rem)]'}`}
        >
          {children}
          {hasFooter && !pinned && <div ref={footerRef} className="mt-6">{footer}</div>}
        </div>
        {pinned && (
          <div className="sheet-footer shrink-0 border-t-[0.5px] border-separator px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),1rem)]">
            <div ref={footerRef}>{footer}</div>
          </div>
        )}
      </motion.div>
    </>
  );
}

// A text button for the sheet's top bar, like Cancel or Done.
export function BarButton({ children, onClick, emphasis = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center text-body text-tint hover:opacity-70 active:opacity-50 ${emphasis ? 'font-black' : 'font-extrabold'}`}
    >
      {children}
    </button>
  );
}

// The one big button of a sheet, as wide as the sheet, in the colour of the
// kind of record it's about. `busy` shows it working, with a spinner beside
// its words. Busy or `disabled`, it's aria-disabled rather than disabled,
// because a disabled button drops keyboard focus (it lands on the page body)
// and screen readers stop announcing it; the press is ignored here instead,
// and with it the form submission it would have made.
export function BigButton({ kind, busy = false, disabled = false, onClick, children, ...button }) {
  const blocked = busy || disabled;
  return (
    <button
      type="button"
      {...button}
      aria-disabled={blocked || undefined}
      onClick={(event) => { if (blocked) event.preventDefault(); else onClick?.(event); }}
      className={`flex min-h-[3.375rem] w-full items-center justify-center gap-2 rounded-button px-4 text-headline text-on-kind ${KIND_FILL[kind]} ${blocked ? '' : 'hover:brightness-95 active:brightness-90'} ${disabled && !busy ? 'opacity-50' : ''}`}
    >
      {busy && <LoaderCircle size={20} className="motion-safe:animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

// The button that saves a form. It sits in the sheet's footer, outside the
// <form>, and submits it through the form's id.
export function SaveButton({ form, kind, busy = false, children }) {
  return <BigButton type="submit" form={form} kind={kind} busy={busy}>{busy ? 'Saving…' : children}</BigButton>;
}

// Done, for a sheet's top bar: closes the sheet the same careful way its
// other ways of closing do. A component of its own because useSheet() only
// reaches the sheet from inside it (see AddSheet's CancelButton).
export function DoneButton() {
  const { requestClose } = useSheet();
  return <BarButton onClick={requestClose} emphasis>Done</BarButton>;
}

// The height of the part of the screen the owner can see, kept current while
// the sheet is open. On iPhone the keyboard covers the page instead of
// shrinking it, so CSS viewport units still count the hidden part;
// visualViewport doesn't.
function useVisibleHeight(active) {
  const [height, setHeight] = useState(null);
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) return;
    const update = () => setHeight(viewport.height);
    update();
    viewport.addEventListener('resize', update);
    return () => viewport.removeEventListener('resize', update);
  }, [active]);
  return height;
}
