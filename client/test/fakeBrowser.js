// A stand-in for the browser's window and history that behaves the way
// Chromium was seen to: history.back() only happens later (landOne), and it
// goes back from the entry that was current when back() was called, even if
// something has been pushed since.
export function fakeBrowser() {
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
    // ...or, on a computer, Forward.
    ownerForward() { index += 1; fire('popstate', { state: entries[index].state }); },
    restoredFromCache() { fire('pageshow', { persisted: true }); },
    get index() { return index; },
    get current() { return entries[index].state; },
    get states() { return entries.map((entry) => entry.state); },
    get owed() { return owed.length; },
  };
}
