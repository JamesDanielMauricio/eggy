import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAppHistory } from '../src/lib/appHistory.js';

// A stand-in for the browser's window and history that behaves the way
// Chromium was seen to: history.back() only happens later (landOne), and it
// goes back from the entry that was current when back() was called, even if
// something has been pushed since.
function fakeBrowser() {
  const entries = [{ state: null }];
  let index = 0;
  const owed = []; // where each back() asked for is going, oldest first
  const handlers = { popstate: new Set(), pageshow: new Set() };
  const fire = (type, event) => { for (const handler of [...handlers[type]]) handler(event); };
  const win = {
    history: {
      get state() { return entries[index].state; },
      pushState(state) { entries.splice(index + 1, Infinity, { state }); index += 1; },
      replaceState(state) { entries[index] = { state }; },
      back() { owed.push(index - 1); },
    },
    addEventListener(type, handler) { handlers[type].add(handler); },
    removeEventListener(type, handler) { handlers[type].delete(handler); },
  };
  return {
    win,
    // The browser gets round to the oldest step back it owes.
    landOne() { index = owed.shift(); fire('popstate', { state: entries[index].state }); },
    // The owner presses the phone's Back button.
    ownerBack() { index -= 1; fire('popstate', { state: entries[index].state }); },
    restoredFromCache() { fire('pageshow', { persisted: true }); },
    get index() { return index; },
    get current() { return entries[index].state; },
    get states() { return entries.map((entry) => entry.state); },
    get owed() { return owed.length; },
  };
}

test('the stand-in loses a push made while a step back is on its way, as Chromium does', () => {
  const browser = fakeBrowser();
  const { history } = browser.win;
  history.pushState({ sheet: 'A' });
  history.back();
  history.pushState({ sheet: 'B' });
  browser.landOne();
  // Back past A's entry and B's: B's entry is left ahead, unreachable by Back.
  assert.equal(browser.index, 0);
  assert.deepEqual(browser.states, [null, { sheet: 'A' }, { sheet: 'B' }]);
});

test('a push asked for while our step back is on its way waits for it, then lands on top', () => {
  const browser = fakeBrowser();
  const app = createAppHistory(browser.win);
  const { history } = browser.win;
  app.run(() => history.pushState({ sheet: 'A' }));
  app.run(() => app.back()); // A closes
  app.run(() => history.pushState({ sheet: 'B' })); // B opens before the step lands
  assert.deepEqual(browser.current, { sheet: 'A' }, 'B waits');
  browser.landOne();
  assert.equal(browser.index, 1);
  assert.deepEqual(browser.current, { sheet: 'B' });
});

test("our own step back isn't passed on as the owner's Back; the owner's is", () => {
  const browser = fakeBrowser();
  const app = createAppHistory(browser.win);
  const heard = [];
  const stop = app.onOwnerNavigation((event) => heard.push(event.state));
  app.run(() => browser.win.history.pushState({ sheet: 'A' }));
  app.run(() => app.back());
  browser.landOne();
  assert.deepEqual(heard, []);
  app.run(() => browser.win.history.pushState({ sheet: 'B' }));
  browser.ownerBack();
  assert.deepEqual(heard, [null]);
  stop();
  app.run(() => browser.win.history.pushState({ sheet: 'C' }));
  browser.ownerBack();
  assert.deepEqual(heard, [null], 'nothing after unsubscribing');
});

test('waiting work runs in order, and a step back inside it holds the rest until it lands', () => {
  const browser = fakeBrowser();
  const app = createAppHistory(browser.win);
  const { history } = browser.win;
  app.run(() => history.pushState({ tab: 'activity' }));
  app.run(() => history.pushState({ sheet: 'A' }));
  app.run(() => app.back()); // A closes over Activity
  // Before that lands: the Overview tab (which reads where it is first),
  // then + opens another sheet.
  app.run(() => { if (history.state?.tab === 'activity') app.back(); });
  app.run(() => history.pushState({ sheet: 'B' }));
  browser.landOne(); // back on Activity: the Overview tab's step starts
  assert.equal(browser.owed, 1);
  assert.deepEqual(browser.current, { tab: 'activity' }, 'B still waits');
  browser.landOne(); // on the Overview: B goes on top of it
  assert.equal(browser.index, 1);
  assert.deepEqual(browser.current, { sheet: 'B' });
});

test('a sheet that opens and closes again before our step lands leaves nothing behind', () => {
  const browser = fakeBrowser();
  const app = createAppHistory(browser.win);
  const { history } = browser.win;
  let bOnTop = false;
  app.run(() => history.pushState({ sheet: 'A' }));
  app.run(() => app.back());
  app.run(() => { history.pushState({ sheet: 'B' }); bOnTop = true; });
  app.run(() => { if (bOnTop) { bOnTop = false; app.back(); } });
  browser.landOne();
  browser.landOne();
  assert.equal(browser.index, 0);
  assert.equal(browser.owed, 0);
});

test('a page restored from the back-forward cache stops waiting for a step that landed elsewhere', () => {
  const browser = fakeBrowser();
  const app = createAppHistory(browser.win);
  app.run(() => browser.win.history.pushState({ tab: 'activity' }));
  app.run(() => app.back()); // say this one left the page instead of landing in it
  let ran = false;
  app.run(() => { ran = true; });
  assert.equal(ran, false);
  browser.restoredFromCache();
  assert.equal(ran, true);
});
