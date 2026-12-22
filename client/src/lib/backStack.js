import { appHistory } from './appHistory.js';

// What the phone's Back button closes: whatever opened last (a form, search,
// the account menu, the list of periods), one thing for each press.
//
// Each open thing has a history entry of its own, so Back uses that up
// instead of leaving the app. They're counted here, in one place, rather than
// by each thing for itself, so that things closing in any order, or one
// closing as another opens, still leave exactly one entry for each.
export function createBackStack(appHistory, win) {
  // What's open, oldest first.
  const layers = [];
  // How many entries of ours are behind the page we're on.
  let entries = 0;
  // The entry the app started from. After a reload with something open, the
  // page starts on one of our old entries, with nothing open yet.
  let base = win.history.state?.layer ?? 0;

  // Adds or steps off entries until there's one for each open thing. Worked
  // out when appHistory runs it, not when it's asked for, so a close and an
  // open in the same moment settle on the right number.
  function settle() {
    appHistory.run(() => {
      while (entries < layers.length) {
        entries += 1;
        win.history.pushState({ layer: base + entries }, '');
      }
      if (entries > layers.length) {
        entries -= 1;
        appHistory.back();
        settle(); // waits for that step to land
      }
    });
  }

  function remove(layer) {
    const at = layers.indexOf(layer);
    if (at !== -1) layers.splice(at, 1);
  }

  // Whether it closed. It answers true when it has to stay open (a save is
  // still running). Then settle() gives it a new entry if Back used up its
  // own, and nothing under it closes.
  function closeNewest() {
    const layer = layers.at(-1);
    if (!layer || layer.onBack() === true) return false;
    remove(layer);
    return true;
  }

  appHistory.onOwnerNavigation((event) => {
    const depth = (event.state?.layer ?? 0) - base;
    if (depth > entries) {
      // Forward, onto an entry of something that has since closed. There's
      // nothing to show for it, so the app goes back to where it was.
      entries = depth;
      settle();
      return;
    }
    const pressed = Math.min(entries - depth, layers.length);
    entries = Math.max(depth, 0);
    if (depth < 0) base += depth;
    for (let press = 0; press < pressed; press += 1) {
      if (!closeNewest()) break;
    }
    settle();
  });

  return {
    // Call when something opens. Back calls onBack, which closes it, or
    // returns true to stay open. Returns what to call when it has closed,
    // whichever way that happened.
    open(onBack) {
      const layer = { onBack };
      layers.push(layer);
      settle();
      return () => { remove(layer); settle(); };
    },
    // What Escape does: the same as Back, without a history step of its own.
    closeTop() {
      if (closeNewest()) settle();
    },
  };
}

// The one the app uses. (null where there's no window, as in the unit tests.)
export const backStack = appHistory && createBackStack(appHistory, window);
