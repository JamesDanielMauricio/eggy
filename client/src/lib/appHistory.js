// The app's own changes to the browser history (a sheet's entry, the
// Records tab's), made one at a time.
//
// history.back() doesn't happen when it's called: the browser goes back a
// moment later, then fires popstate. Anything the app pushes in that moment
// goes astray. Chromium still goes back from the entry that was current when
// back() was called, so it skips over the new entry and leaves it ahead of
// the page, where Back can't reach it; and the late popstate looks like the
// owner pressing Back. A sheet opened in that moment (a Record button tapped
// just after the Home tab, or just after another sheet closed) took it for one
// and closed again at once.
//
// So every change goes through run(): it happens straight away, unless a
// step back of the app's own is still on its way, in which case it waits
// until that step has landed, and then sees the history as it really is.
// The popstate a step of ours causes is recognised as ours, and only the
// owner's own Back and Forward reach onOwnerNavigation's listeners.
//
// A rule this relies on: back() is only called while an entry the app pushed
// is current, so there's always somewhere to go back to, and its popstate
// always comes.
export function createAppHistory(win) {
  // Steps back of ours whose popstate hasn't come yet.
  let stepsOnTheirWay = 0;
  // Changes waiting for them, oldest first.
  const waiting = [];
  const listeners = new Set();
  let listening = false;

  function runWaiting() {
    // A change that steps back stops the rest until its own step lands.
    while (stepsOnTheirWay === 0 && waiting.length > 0) waiting.shift()();
  }

  // Listening starts on first use rather than on import, so the module can
  // be imported where there's no window (the unit tests).
  function listen() {
    if (listening) return;
    listening = true;
    win.addEventListener('popstate', (event) => {
      if (stepsOnTheirWay > 0) {
        // One of our own steps landing, not the owner.
        stepsOnTheirWay -= 1;
        runWaiting();
        return;
      }
      for (const listener of [...listeners]) listener(event);
    });
    // A step back that crossed into another page (Activity after a reload,
    // stepping back to an entry from before it) never brings its popstate
    // here. If the browser later brings this page back from its back-forward
    // cache, it would come back still waiting, so it stops waiting.
    win.addEventListener('pageshow', (event) => {
      if (!event.persisted) return;
      stepsOnTheirWay = 0;
      runWaiting();
    });
  }

  return {
    // Makes a change to the history (`change` may push, replace or call
    // back()), now or once the app's own steps back have landed.
    run(change) {
      listen();
      waiting.push(change);
      runWaiting();
    },
    // A step back of the app's own. Only from inside run().
    back() {
      listen();
      stepsOnTheirWay += 1;
      win.history.back();
    },
    // The owner's own Back and Forward. Returns a function that stops listening.
    onOwnerNavigation(listener) {
      listen();
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

// The one the app uses. (null where there's no window, as in the unit tests.)
export const appHistory = typeof window === 'undefined' ? null : createAppHistory(window);
