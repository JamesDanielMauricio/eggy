import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAppHistory } from '../src/lib/appHistory.js';
import { createBackStack } from '../src/lib/backStack.js';
import { fakeBrowser } from './fakeBrowser.js';

function setup(before = () => {}) {
  const browser = fakeBrowser();
  before(browser.win.history);
  const start = browser.index;
  const stack = createBackStack(createAppHistory(browser.win), browser.win);
  const closed = [];
  return {
    browser,
    closed,
    open: (name, stays = () => false) => stack.open(() => { closed.push(name); return stays(); }),
    closeTop: () => stack.closeTop(),
    // Lands every step back the app has asked for.
    settle() { while (browser.owed) browser.landOne(); },
    // How many entries deep the app is, from where it started.
    get depth() { return browser.index - start; },
  };
}

test('one Back closes only the newest thing open', () => {
  const app = setup();
  app.open('search');
  app.open('form');
  assert.equal(app.depth, 2);
  app.browser.ownerBack();
  assert.deepEqual(app.closed, ['form']);
  app.browser.ownerBack();
  assert.deepEqual(app.closed, ['form', 'search']);
  assert.equal(app.depth, 0);
});

test('something that has to stay open gets its entry back, and hears the next Back too', () => {
  const app = setup();
  let saving = true;
  app.open('form', () => saving);
  app.browser.ownerBack();
  assert.equal(app.depth, 1, 'Back again would still not leave the app');
  saving = false;
  app.browser.ownerBack();
  assert.deepEqual(app.closed, ['form', 'form']);
  assert.equal(app.depth, 0);
});

test('closing by itself steps off its entry, once, without hearing a Back', () => {
  const app = setup();
  const close = app.open('form');
  close();
  close();
  app.settle();
  assert.equal(app.depth, 0);
  assert.deepEqual(app.closed, []);
});

test('closing after a Back closed it steps nowhere', () => {
  const app = setup();
  app.open('search');
  const close = app.open('form');
  app.browser.ownerBack();
  close();
  app.settle();
  assert.equal(app.depth, 1, "search's entry is still there");
});

test('closing one thing and opening another in the same moment leaves one entry', () => {
  const app = setup();
  const close = app.open('menu');
  close();
  app.open('periods');
  app.settle();
  assert.equal(app.depth, 1);
  app.browser.ownerBack();
  assert.deepEqual(app.closed, ['periods']);
});

test('closing the older of two leaves the newer one to Back', () => {
  const app = setup();
  const closeSearch = app.open('search');
  app.open('form');
  closeSearch();
  app.settle();
  assert.equal(app.depth, 1);
  app.browser.ownerBack();
  assert.deepEqual(app.closed, ['form']);
  assert.equal(app.depth, 0);
});

test('closing two at once steps off both', () => {
  const app = setup();
  const closeSearch = app.open('search');
  const closeForm = app.open('form');
  closeForm();
  closeSearch();
  app.settle();
  assert.equal(app.depth, 0);
  assert.deepEqual(app.closed, []);
});

test('Back with nothing open is left alone', () => {
  const app = setup((history) => history.pushState({ page: 'before' }));
  app.open('form')();
  app.settle();
  app.browser.ownerBack();
  assert.deepEqual(app.closed, []);
  assert.equal(app.browser.owed, 0);
  assert.equal(app.depth, -1);
});

test("Forward can't bring back something closed, so it goes nowhere", () => {
  const app = setup();
  app.open('form');
  app.browser.ownerBack();
  app.browser.ownerForward();
  app.settle();
  assert.equal(app.depth, 0);
  app.open('search');
  app.browser.ownerBack();
  assert.deepEqual(app.closed, ['form', 'search']);
});

test('a page reloaded with something open starts over from there', () => {
  const app = setup((history) => history.pushState({ layer: 1 }));
  app.open('form');
  assert.equal(app.depth, 1);
  app.browser.ownerBack();
  assert.deepEqual(app.closed, ['form']);
  assert.equal(app.depth, 0);
});

test('Escape closes the newest thing the same way Back does, and steps off its entry', () => {
  const app = setup();
  let saving = true;
  app.open('search');
  app.open('form', () => saving);
  app.closeTop();
  app.settle();
  assert.equal(app.depth, 2, 'it stays while it saves');
  saving = false;
  app.closeTop();
  app.settle();
  assert.deepEqual(app.closed, ['form', 'form']);
  assert.equal(app.depth, 1);
  app.closeTop();
  app.settle();
  app.closeTop();
  assert.deepEqual(app.closed, ['form', 'form', 'search']);
  assert.equal(app.depth, 0);
  assert.equal(app.browser.owed, 0);
});
