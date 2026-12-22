// End-to-end smoke test of the Egg Farm Ledger: drives the app in a headless
// phone-sized browser against the mock API, checks what's on the screen and
// what gets saved, and photographs each screen. Exit code 0 = every check passed.
//
//   node .claude/skills/run-eggfarm/smoke.mjs [--out DIR] [--dist DIR] [--only a,b] [--port N]
//
// The checks are in sections that run in ORDER. Every section starts from the
// signed-in board of this month, on a phone, so any of them can run alone:
// --only runs signIn plus the sections named. signOut ends with the check that
// the console stayed clean.
//
// --port (default 3000) lets several runs, each with its own sections, go side
// by side: a run uses that port and the next one. The built app must then call
// the API on whichever port served it, so build it with VITE_API_URL empty.
import os from 'node:os';
import path from 'node:path';
import { launch } from './cdp.mjs';
import { DEFAULT_DIST, startMockApi } from './mock-api.mjs';
import { activityEntries } from '../../../client/src/lib/activity.js';
import { LISTS, allDates, boardFor, boardHasToday, boardLists, boardName, boardResult, boardSpan, boardTone, dayGroups, dueLabel, listLine, listTotals, periodRows, todayResult } from '../../../client/src/lib/board.js';
import { EGG_SIZES } from '../../../client/src/lib/catalog.js';
import { formatCount, formatCurrency, formatSigned } from '../../../client/src/lib/format.js';
import { formatDateTime, periodName } from '../../../client/src/lib/labels.js';
import { addDays, getTodayLocal, stepPeriod } from '../../../client/src/lib/periods.js';
import { SETTLE_MS } from '../../../client/src/lib/settle.js';
import { allTimeProfit, resultSentence } from '../../../client/src/lib/summary.js';

const ORDER = ['signIn', 'board', 'periods', 'search', 'sale', 'expense', 'harvest', 'cards', 'moves', 'network', 'back', 'fits', 'signOut'];

const argv = process.argv.slice(2);
const flag = (name, fallback) => { const i = argv.indexOf(`--${name}`); return i === -1 ? fallback : argv[i + 1]; };
const outDir = path.resolve(flag('out', path.join(os.tmpdir(), 'eggfarm-run', 'smoke')));
const dist = flag('dist', DEFAULT_DIST);
const port = Number(flag('port', 3000));
const only = flag('only', null)?.split(',').map((name) => name.trim()).filter(Boolean);
const unknown = (only ?? []).filter((name) => !ORDER.includes(name));
if (unknown.length) {
  console.log(`unknown section ${unknown.join(', ')} (sections: ${ORDER.join(', ')})`);
  process.exit(1);
}
const selected = new Set(only ? ['signIn', ...only] : ORDER);

const PHONE = [390, 844];
const COMPUTER = [1280, 800];
const today = getTodayLocal(); // same machine and clock as the browser
const thisMonth = boardFor(today, 'monthly');
const mock = await startMockApi({ staticDir: dist, port });
const page = await launch();
let passed = 0;
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`);
  if (ok) passed += 1; else failures += 1;
};
const shot = (name) => page.screenshot(path.join(outDir, `${name}.png`));

// ---- Reading the page ----

// Text as the owner reads it, with the typographic apostrophe as a plain one.
const norm = (s) => (s ?? '').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const js = (expression) => page.evaluate(expression);
const q = JSON.stringify;
const text = async (selector) => norm(await js(`document.querySelector(${q(selector)})?.innerText`));
const texts = async (selector) => (await js(`[...document.querySelectorAll(${q(selector)})].map((el) => el.innerText)`)).map(norm);
const exists = (selector) => js(`!!document.querySelector(${q(selector)})`);
const count = (selector) => js(`document.querySelectorAll(${q(selector)}).length`);
const valueOf = (name) => js(`document.querySelector('[data-editor] [name="${name}"]')?.value ?? null`);
const chosen = (name) => js(`document.querySelector('[name="${name}"]:checked')?.value ?? null`);
// Waits for a page expression to turn true, for what settles on its own time.
// Returns whether it did, so a check reports the miss and the run goes on.
async function until(expression, timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await js(expression).catch(() => false)) return true;
    await page.sleep(40);
  }
  return false;
}
const says = (selector, words, timeout) => until(`(document.querySelector(${q(selector)})?.innerText ?? '').replace(/’/g, "'").replace(/\\s+/g, ' ').includes(${q(words)})`, timeout);
const gone = (selector, timeout) => until(`!document.querySelector(${q(selector)})`, timeout);
const toastSays = (words) => says('.toast', words);
const focusIsIn = (selector) => until(`!!document.activeElement?.closest(${q(selector)})`, 2000);

// The ledger exactly as the client sees it, mapped like api.js's row mappers.
async function ledger() {
  const raw = await js(`fetch('/api/ledger').then((r) => r.json())`);
  return {
    sales: raw.sales.map((r) => ({ id: r.id, eggSize: r.eggSize, quantity: r.quantity, date: r.saleDate, pricePerEgg: Number(r.pricePerEgg), totalPrice: r.totalPrice == null ? null : Number(r.totalPrice), status: r.status, description: r.description, createdAt: r.createdAt })),
    expenses: raw.expenses.map((r) => ({ id: r.id, item: r.item, quantity: r.quantity, date: r.expenseDate, price: Number(r.price), description: r.description, createdAt: r.createdAt })),
    harvests: raw.harvests.map((r) => ({ id: r.id, harvested: r.harvested, rejected: r.rejected, date: r.harvestDate, createdAt: r.createdAt })),
  };
}
const newest = (rows) => rows.reduce((a, b) => (a && a.createdAt >= b.createdAt ? a : b), null);

// What the board shows, and what it ought to show.
const shown = async () => ({
  name: await text('[data-board] h1'),
  tone: await js('document.documentElement.dataset.tone'),
  lost: await js(`document.documentElement.hasAttribute('data-lost')`),
  said: await text('.result-said'),
  amount: await text('.result-amount'),
  line: await text('.result-line'),
  lines: await texts('[data-list] .list-line'),
});
const cardsIn = (key) => js(`[...document.querySelectorAll('[data-list="${key}"] [data-card]')].map((el) => el.dataset.card)`);
const drawn = (lists, key, limit = 40) => dayGroups(lists[key], key, today, limit).groups.flatMap((group) => group.entries.map((entry) => entry.key));
async function boardIsRight(what, board, { search = '' } = {}) {
  const data = await ledger();
  const lists = boardLists(activityEntries(data), board, search);
  const is = await shown();
  const result = boardResult(data, board, today);
  if (!search) {
    check(`${what}: the band says how it went`, is.said === (result.made ? 'You made' : 'You lost') && is.amount === result.amount && is.line === norm(result.line), JSON.stringify([is, result]));
    check(`${what}: named ${boardName(board, today)}, in its own colour`, is.name === boardName(board, today) && is.tone === boardTone(board) && is.lost === !result.made, JSON.stringify(is));
  }
  check(`${what}: each list adds up`, LISTS.every(({ key }, i) => is.lines[i] === listLine(key, lists[key])), JSON.stringify([is.lines, LISTS.map(({ key }) => listLine(key, lists[key]))]));
  for (const { key } of LISTS) {
    const [have, want] = [await cardsIn(key), drawn(lists, key)];
    check(`${what}: ${key} holds the right cards, in order`, have.join() === want.join(), `${have.length} cards, should be ${want.length}`);
  }
  return { data, lists };
}

// ---- Using the app ----

const EDITOR = '[data-editor]';
const BOARD = '[data-board]';
const loaded = () => page.waitFor(BOARD);

// For a moment after a form, a board or the unpaid cards change, the app
// ignores presses (client/src/lib/settle.js): a person can't have seen what
// they'd be pressing yet. So a click here waits for that moment to pass, the
// way a person looks first. The double taps in `moves` don't wait.
await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
  const look = () => [
    ...['${EDITOR}', 'dialog.confirm', '[data-periods]', '${BOARD}'].map((s) => document.querySelector(s)),
    document.querySelector('h1')?.textContent,
    [...document.querySelectorAll('[data-list="owe"] [data-card]')].map((el) => el.dataset.card).join(),
  ];
  let last = [];
  new MutationObserver(() => {
    const now = look();
    if (now.some((part, i) => part !== last[i])) window.__changed = performance.now();
    last = now;
  }).observe(document, { childList: true, subtree: true, characterData: true });
})()` });
const clickNow = page.click;
page.click = async (...args) => {
  await until(`performance.now() - (window.__changed ?? -1e9) > ${SETTLE_MS + 30}`);
  return clickNow(...args);
};
async function home() {
  await page.setNetwork({});
  await page.blockUrls([]);
  await page.setMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await page.setViewport(...PHONE);
  await page.goto(`${mock.url}/`);
  await loaded();
  await page.sleep(200);
}
const back = async () => { await js('history.back()'); await page.sleep(250); };
const isPhone = () => js('innerWidth < 1000');
async function showList(key) {
  if (!(await isPhone())) return;
  await page.click(`[data-tab="${key}"]`);
  await until(`(() => { const r = document.querySelector('[data-list="${key}"]').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; })()`);
  await page.sleep(80);
}
async function add(key) {
  await showList(key);
  await page.click(`[data-list="${key}"] .add-card`);
  await page.waitFor(EDITOR);
  await page.sleep(300);
}
async function open(key, cardKey) {
  await showList(key);
  await page.click(`[data-card="${cardKey}"] .card-face`);
  await page.waitFor(EDITOR);
  await page.sleep(300);
}
const pick = (name, value) => page.click(`label:has(input[name="${name}"][value="${value}"])`);
const fill = (name, value) => page.type(`[data-editor] [name="${name}"]`, value);
const clear = (name) => js(`(() => { const el = document.querySelector('[data-editor] [name="${name}"]'); el.focus(); el.select(); document.execCommand('delete'); })()`);
// Sets a date field the way a phone's picker does.
const setDate = (name, value) => js(`(() => { const el = document.querySelector('input[name="${name}"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${q(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); })()`);
const SAVE = '[data-editor] button[type="submit"]';
const saveText = () => text(SAVE);
const closeForm = () => page.click('[data-editor] .editor-close');
const refuses = async (words, field) => (await says('[data-editor] .field-error', words)) && (field ? until(`document.activeElement?.name === ${q(field)}`, 1500) : true);
const inView = (selector) => js(`(() => { const r = document.querySelector(${q(selector)})?.getBoundingClientRect(); return !!r && r.top >= -0.5 && r.left >= -0.5 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5; })()`);
const pageFits = () => js('document.documentElement.scrollWidth <= document.documentElement.clientWidth');
// Counts the page's saves, so a double tap that saved twice shows.
const watchWrites = () => js(`(() => { window.__writes = []; if (window.__fetch) return; window.__fetch = window.fetch; window.fetch = (url, options = {}) => { if (options.method && options.method !== 'GET') window.__writes.push([options.method, String(url).replace(/^.*\\/api/, ''), options.body ? JSON.parse(options.body) : null]); return window.__fetch(url, options); }; })()`);
const writes = () => js('window.__writes');

// Runs `fn` against a second, fresh mock, such as an empty ledger. The page
// stays on the main mock's origin and is handed the other one's API, so
// ledger() and the app see the same data.
async function withMock(options, fn) {
  const second = await startMockApi({ staticDir: dist, port: port + 1, ...options });
  try {
    await page.route(`${mock.url}/api/`, `${second.url}/api/`);
    await home();
    await fn(second);
  } finally {
    await page.route(null);
    await second.close();
    await home();
  }
}
const api = (method, route, body) => js(`fetch('/api${route}', { method: '${method}', headers: { 'Content-Type': 'application/json' }, body: ${body ? q(JSON.stringify(body)) : 'undefined'} }).then((r) => (r.status === 204 ? null : r.json()))`);

// Everything on the screen that can be tapped, or reads as text, measured.
const measure = (scope = 'body') => js(`(() => {
  const root = document.querySelector(${q(scope)});
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const name = (el) => (el.getAttribute('aria-label') || el.innerText || el.name || el.tagName).replace(/\\s+/g, ' ').slice(0, 30);
  const tapped = [...root.querySelectorAll('button, a[href], label:has(input[type=radio]), input:not([type=radio])')].filter(seen);
  const small = tapped.map((el) => [name(el), el.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([n, r]) => n + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
  const written = [...root.querySelectorAll('*')].filter((el) => seen(el) && !el.closest('svg') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const tiny = written.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 14).map(name);
  const fields = [...root.querySelectorAll('input:not([type=radio])')].filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).map(name);
  const cut = written.filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline' && getComputedStyle(el).overflowX !== 'visible').map(name);
  return { small, tiny, fields, cut };
})()`);
async function sizesAreRight(what, scope) {
  const { small, tiny, fields, cut } = await measure(scope);
  check(`${what}: everything to tap is at least 44px`, small.length === 0, small.join(', '));
  check(`${what}: no text under 14px, no field under 16px, none cut off`, tiny.length + fields.length + cut.length === 0, q({ tiny, fields, cut }));
}
const corner = (selector) => js(`(() => { const el = document.querySelector(${q(selector)}); if (!el) return null; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return { radius: s.borderTopLeftRadius, all: s.borderRadius, pill: parseFloat(s.borderTopLeftRadius) >= Math.min(r.width, r.height) / 2 - 0.5 || s.borderTopLeftRadius === '50%' }; })()`);

const sections = {
  async signIn() {
    await page.goto(`${mock.url}/`);
    await page.waitFor('input[autocomplete="username"]');
    check('sign-in: the name of the app, large', (await text('h1')) === 'Egg Farm Ledger' && (await js(`parseFloat(getComputedStyle(document.querySelector('h1')).fontSize)`)) >= 44);
    check('sign-in: six eggs, smallest to largest, standing on the form', await js(`(() => {
      const eggs = [...document.querySelectorAll('.egg-row svg')].map((el) => el.getBoundingClientRect());
      const form = document.querySelector('form').getBoundingClientRect();
      return eggs.length === 6 && eggs.every((r, i) => (i === 0 || r.height > eggs[i - 1].height) && Math.abs(r.bottom - form.top) <= 5);
    })()`));
    check('sign-in: labelled boxes', (await texts('form label')).filter((t) => ['Username', 'Password'].includes(t)).length === 2);
    check("sign-in: a phone won't capitalise the username, and password managers know the fields", await js(`(() => { const u = document.querySelector('[autocomplete=username]'); return u.autocapitalize === 'none' && u.getAttribute('autocorrect') === 'off' && !!document.querySelector('[autocomplete=current-password]'); })()`));
    await sizesAreRight('sign-in');
    check('sign-in: fits a small phone without scrolling', await (async () => { await page.setViewport(360, 640); const ok = await js('document.documentElement.scrollHeight <= innerHeight'); await shot('sign-in-small'); await page.setViewport(...PHONE); return ok; })());
    await shot('sign-in');
    const box = await corner('form input');
    const button = await corner('form button[type=submit]');
    check('sign-in: boxes to type in, a rounded button', box.radius === '4px' && button.pill, q({ box, button }));

    await page.type('[autocomplete=username]', 'demo');
    await page.type('[autocomplete=current-password]', 'nope');
    await page.click('button[aria-label="Show password"]');
    check('sign-in: the eye shows the password', (await js(`document.querySelector('[autocomplete=current-password]').type`)) === 'text' && (await exists('button[aria-label="Hide password"]')));
    await page.click('button[aria-label="Hide password"]');
    await page.click('button[type=submit]');
    check('sign-in: a wrong password says so, under the password', (await says('[role=alert]', 'Wrong username or password.')) && (await js(`(() => { const [p, e, b] = ['[autocomplete=current-password]', '[role=alert]', 'button[type=submit]'].map((s) => document.querySelector(s).getBoundingClientRect()); return p.bottom <= e.top && e.bottom <= b.top; })()`)));
    check('sign-in: what was typed is still there', (await js(`document.querySelector('[autocomplete=username]').value`)) === 'demo');
    await shot('sign-in-wrong');
    await page.setNetwork({ offline: true });
    await page.click('button[type=submit]');
    check('sign-in: with no internet it says to try again', await says('[role=alert]', 'Could not log in. Please try again.'));
    await page.setNetwork({});
    await page.type('[autocomplete=current-password]', 'demo');
    await page.click('button[type=submit]');
    await loaded();
    check('sign-in: opens the board', await exists(BOARD));
    await page.sleep(500);
  },

  async board() {
    await home();
    const { data, lists } = await boardIsRight("this month's board", thisMonth);
    check('board: four lists, by name', (await texts('[data-list] h2')).join() === LISTS.map((l) => l.title).join());
    check("board: the Today button shows today's result", (await text('[data-today]')) === `Today ${todayResult(data, today)}`, await text('[data-today]'));
    check('board: tabs, with how many are not paid', (await texts('[data-tab]')).join() === ['Paid', `Not paid ${lists.owe.length}`, 'Expenses', 'Harvest'].join(), (await texts('[data-tab]')).join());
    const heads = dayGroups(lists.paid, 'paid', today, 40).groups;
    check('board: a heading for each day, with its total', (await texts('[data-list="paid"] h3')).join('|') === heads.map((g) => norm(`${g.label} ${g.total ?? ''}`)).join('|'));

    const sale = lists.paid[0];
    const face = await text(`[data-card="${sale.key}"]`);
    check('board: a card says the size, how many, the money and the note', [sale.record.eggSize, sale.title.replace(/^Sold (.*) of .*$/, '$1'), formatSigned(sale.amount), sale.record.description ?? ''].every((part) => face.includes(part)), face);
    if (lists.owe.length) {
      const owed = lists.owe[0];
      const card = await text(`[data-card="${owed.key}"]`);
      check('board: an unpaid card leads with who owes, has its day, and a button', card.startsWith(owed.record.description ?? 'No name added') && card.includes(dueLabel(owed.date, today)) && card.includes(formatCurrency(owed.amount)) && !card.includes('+₱') && card.endsWith('Mark as paid'), card);
    }
    const spent = lists.expenses[0];
    check('board: an expense card reads as money out', !spent || (await text(`[data-card="${spent.key}"]`)).includes(formatCurrency(-spent.amount)));

    check('board: on a phone, one list and the edge of the next', await js(`(() => { const [a, b] = [...document.querySelectorAll('[data-list]')].map((el) => el.getBoundingClientRect()); return a.left >= 0 && a.right < innerWidth && b.left < innerWidth && b.right > innerWidth; })()`));
    check('board: the page itself stays put; the list scrolls', await js(`(() => { const s = document.querySelector('[data-list="paid"] .list-cards'); return document.documentElement.scrollHeight <= innerHeight && s.scrollHeight > s.clientHeight; })()`));
    await shot('board');
    await sizesAreRight('board');
    for (const { key, add: words } of LISTS) {
      await showList(key);
      check(`board: the ${key} tab goes to its list`, (await inView(`[data-list="${key}"] .add-card`)) && (await until(`document.querySelector('[data-tab="${key}"]').getAttribute('aria-current') === 'true'`)) && (await count('[data-tab][aria-current=true]')) === 1);
      check(`board: "${words}"`, (await text(`[data-list="${key}"] .add-card`)) === words);
    }
    await shot('board-harvest');
    await page.finger('[data-list="harvest"] h2', 300, 0, { steps: 6 });
    check('board: swiping changes list, and the tabs follow', await until(`document.querySelector('[data-tab="harvest"]').getAttribute('aria-current') !== 'true'`));

    for (const { key } of LISTS) {
      const has = await exists(`[data-list="${key}"] .totals-toggle`);
      if (key === 'owe') { check('board: nothing to total for unpaid', !has); continue; }
      await showList(key);
      await page.click(`[data-list="${key}"] .totals-toggle`);
      const want = listTotals(key, lists[key]).map((row) => norm(`${row.label} ${row.detail} ${row.value}`));
      check(`board: ${key} totals`, (await until(`!!document.querySelector('[data-list="${key}"] .totals')`)) && (await texts(`[data-list="${key}"] .totals > div`)).join('|') === want.join('|'), (await texts(`[data-list="${key}"] .totals > div`)).join('|'));
      if (key === 'paid') { await shot('board-totals'); await sizesAreRight('totals'); }
      await page.click(`[data-list="${key}"] .totals-toggle`);
      check(`board: ${key} totals fold away`, await gone(`[data-list="${key}"] .totals`));
    }

    const [list, card, pill, label, tab, account, now] = await Promise.all(['[data-list]', '[data-card]', '.add-card', '[data-card] .size-tag', '[data-tab]', 'button[aria-label="Account"] span', '[data-today]'].map(corner));
    check('board: boxes have a 4px corner and cards 11px', list.all === '4px' && label.all === '4px' && card.all === '11px', q({ list, label, card }));
    check('board: what you tap is rounded', pill.pill && tab.pill && now.all === '16px' && account.all.includes('/'), q({ pill, tab, now, account }));

    // Each list is one Tab stop, and the arrows walk its cards.
    await js(`document.querySelector('[data-list="paid"] .totals-toggle').focus()`);
    await page.press('Tab');
    const at = () => js(`document.activeElement.closest('[data-card]')?.dataset.card ?? document.activeElement.className`);
    const first = await at();
    await page.press('ArrowDown');
    const second = await at();
    await page.press('ArrowUp');
    check('board: ↓ and ↑ walk the cards', first === lists.paid[0].key && second === lists.paid[1].key && (await at()) === first, `${first} ${second}`);
    await page.press('Tab');
    check('board: one Tab leaves the list for its Add button', (await at()).includes('add-card'));
    await page.press('Tab');
    await page.sleep(600);
    check('board: another Tab goes on to the next list, which stays in view', (await focusIsIn('[data-list="owe"]')) && (await js(`(() => { const r = document.activeElement.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })()`)) && (await js(`document.querySelector('[data-tab="owe"]').getAttribute('aria-current') === 'true'`)), await at());

    // On a computer.
    await page.setViewport(...COMPUTER);
    await page.sleep(300);
    check('board: on a computer all four lists show, with no tabs', (await js(`[...document.querySelectorAll('[data-list]')].every((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })`)) && !(await js(`document.querySelector('[data-tab]')?.checkVisibility() ?? false`)));
    check('board: and fits the window', (await pageFits()) && (await js('document.documentElement.scrollHeight <= innerHeight')));
    await sizesAreRight('board on a computer');
    await page.mouseAway();
    await shot('board-computer');
    await page.setMedia({ colorScheme: 'dark' });
    await page.sleep(300);
    await shot('board-computer-dark');
  },

  async periods() {
    await home();
    const data = await ledger();
    const openPeriods = async () => { await page.click('.board-name'); await page.waitFor('[data-periods]'); await page.sleep(150); };
    await openPeriods();
    check('periods: "Your months"', (await text('h1')) === 'Your months');
    check('periods: focus moves there', await focusIsIn('[data-periods]'));
    const net = allTimeProfit(data.sales, data.expenses);
    const all = resultSentence(net, '');
    check('periods: all time', (await text('.all-time')).startsWith(`All time, you ${all.made ? 'made' : 'lost'} ${formatCurrency(all.value)}`), await text('.all-time'));
    for (const [g, title] of [['monthly', 'months'], ['weekly', 'weeks'], ['daily', 'days'], ['yearly', 'years']]) {
      await pick('span', g);
      await until(`(document.querySelector('h1')?.textContent ?? '') === 'Your ${title}'`);
      const rows = periodRows(data, g, today).slice(0, 60);
      const have = await texts('[data-period]');
      check(`periods: one row for each of your ${title}, newest first`, have.length === rows.length && rows.every((row, i) => have[i].startsWith(row.name) && have[i].includes(`${row.net < 0 ? '−' : ''}${formatCurrency(Math.abs(row.net))}`) && have[i].includes(`${formatCount(row.eggs)} egg`) && have[i].includes(`Paid sales ${formatCurrency(row.revenue)}`) && (!row.unpaid || have[i].includes(`${formatCount(row.unpaid)} not paid`))), have.slice(0, 2).join(' | '));
      if (g !== 'daily') check(`periods: this ${g.replace('ly', '')} says so far`, have[0].includes('So far') || rows[0].current === false, have[0]);
    }
    await pick('span', 'monthly');
    await until(`(document.querySelector('h1')?.textContent ?? '') === 'Your months'`);
    await sizesAreRight('periods');
    await shot('periods');
    const last = { g: 'monthly', value: stepPeriod('monthly', thisMonth.value, -1) };
    await page.click(`[data-period="${last.value}"]`);
    await loaded();
    await boardIsRight("last month's board", last);
    check('periods: focus is back on the board', await focusIsIn('.board-name'));
    await shot('board-last-month');
    await add('paid');
    check("periods: a card added to last month's board starts on its last day", (await valueOf('date')) === boardSpan(last).to);
    await closeForm();
    await gone(EDITOR);

    await page.click('[data-today]');
    const todays = boardFor(today, 'daily');
    await says('[data-board] h1', 'Today');
    await boardIsRight("today's board", todays);
    check("periods: no Today button on today's board", !(await exists('[data-today]')));
    await openPeriods();
    check('periods: it opens on the kind of board you were on', (await chosen('span')) === 'daily');

    await pick('span', 'range');
    await until(`!!document.querySelector('input[name="from"]')`);
    await setDate('from', '');
    await page.click('[data-periods] button[type=submit]');
    check('periods: dates asks for both', await says('[data-periods] [role=alert]', 'Pick both dates.'));
    await setDate('from', today);
    await setDate('to', addDays(today, -3));
    await page.click('[data-periods] button[type=submit]');
    check('periods: dates have to be in order', await says('[data-periods] [role=alert]', 'The first date must come before the last one.'));
    await shot('periods-dates');
    await setDate('from', addDays(today, -9));
    await page.click('[data-periods] button[type=submit]');
    await loaded();
    await boardIsRight('a board of any dates', { g: 'range', from: addDays(today, -9), to: addDays(today, -3) });
    await openPeriods();
    await page.click('.all-time');
    await loaded();
    await boardIsRight('all dates', allDates(data, today));
    const everything = boardLists(activityEntries(data), allDates(data, today)).paid;
    check('periods: 40 cards, then Show more', everything.length > 40 && (await cardsIn('paid')).length === 40);
    await page.click('[data-list="paid"] .show-more');
    check('periods: Show more shows the next 40', (await until(`document.querySelectorAll('[data-list="paid"] [data-card]').length === ${Math.min(80, everything.length)}`)) && (await focusIsIn('[data-list="paid"] [data-card]')));
    await openPeriods();
    await back();
    check('periods: Back goes back to the board', (await exists(BOARD)) && !(await exists('[data-periods]')));
    await openPeriods();
    await page.press('Escape');
    check('periods: so does Escape', (await until(`!!document.querySelector('${BOARD}')`)) && !(await exists('[data-periods]')));

    // Left open past midnight, and past the end of the month.
    const { identifier } = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
      const Real = Date;
      window.__ahead = 0;
      window.Date = class extends Real {
        constructor(...args) { if (args.length) super(...args); else super(Real.now() + window.__ahead); }
        static now() { return Real.now() + window.__ahead; }
      };
    })()` });
    const pass = async (days) => { await js(`(() => { window.__ahead += ${days} * 86400000; document.dispatchEvent(new Event('visibilitychange')); })()`); await page.sleep(300); };
    await home();
    await page.click('[data-today]');
    await says('[data-board] h1', 'Today');
    await pass(1);
    await add('paid');
    check("midnight: a card added to a board opened yesterday is today's", (await valueOf('date')) === addDays(today, 1), await valueOf('date'));
    await closeForm();
    await gone(EDITOR);
    await home();
    await openPeriods();
    await pick('span', 'monthly');
    await page.click(`[data-period="${thisMonth.value}"]`);
    await loaded();
    await pass(32);
    const later = addDays(today, 32);
    check("midnight: this month's board moves on with the month", await says('[data-board] h1', boardName(boardFor(later, 'monthly'), later)), await text('h1'));
    await home();
    await openPeriods();
    await page.click('.all-time');
    await loaded();
    await pass(1);
    await add('paid');
    check("midnight: a card added to All dates is today's", (await valueOf('date')) === addDays(today, 1), await valueOf('date'));
    await fill('trays', '1');
    await fill('price', '200');
    await page.click(SAVE);
    await gone(EDITOR);
    const late = newest((await ledger()).sales);
    check('midnight: and shows there', (await text('[data-board] h1')) === 'All dates' && (await cardsIn('paid')).includes(`sale:${late.id}`), await text('[data-board] h1'));
    await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await api('DELETE', `/sales/${late.id}`);
    await home();
  },

  async search() {
    await home();
    const data = await ledger();
    await page.click('button[aria-label="Search all records"]');
    check('search: opens ready to type', await until(`document.activeElement?.name === 'search'`));
    const lookFor = async (words) => { await page.type('input[name=search]', words); await page.sleep(250); };
    for (const words of ['nena', 'jumbo', 'feed', 'zzz']) {
      await lookFor(words);
      const { lists } = await boardIsRight(`search "${words}"`, thisMonth, { search: words });
      const found = LISTS.map(({ key }) => lists[key].length);
      const total = found.reduce((a, b) => a + b);
      check(`search "${words}": the band says how many, from all dates`, (await text('.result')) === `${total === 0 ? 'No records match' : `${formatCount(total)} ${total === 1 ? 'record matches' : 'records match'}`}, from all dates`, await text('.result'));
      check(`search "${words}": each tab says how many`, (await texts('[data-tab]')).join() === ['Paid', 'Not paid', 'Expenses', 'Harvest'].map((name, i) => `${name} ${found[i]}`).join(), (await texts('[data-tab]')).join());
      if (words === 'zzz') check('search: nothing found says so', (await text('[data-list="paid"] .list-empty')) === 'Nothing here matches.');
      if (words === 'nena') { await shot('search'); await sizesAreRight('search'); }
    }
    const [sample] = [...data.sales].sort((a, b) => a.date.localeCompare(b.date));
    await lookFor(formatCurrency(sample.totalPrice));
    check('search: an amount from an old month is found', (await cardsIn(sample.status === 'pending' ? 'owe' : 'paid')).includes(`sale:${sample.id}`));
    await page.click({ text: 'Cancel' });
    check('search: Cancel puts the board back', (await says('.result-said', 'You')) && !(await exists('input[name=search]')) && (await focusIsIn('button[aria-label="Search all records"]')));
    await page.click('button[aria-label="Search all records"]');
    await lookFor('jumbo');
    await page.press('Escape');
    check('search: Escape closes it', await gone('input[name=search]'));
    await page.click('button[aria-label="Search all records"]');
    await page.sleep(100);
    await back();
    check('search: Back closes it and stays in the app', (await gone('input[name=search]')) && (await exists(BOARD)));
  },

  async sale() {
    await home();
    const before = await ledger();
    const lastSize = newest(before.sales).eggSize;
    await add('paid');
    check('sale: titled, with focus on the title', (await text(`${EDITOR} h2`)) === 'New sale' && (await until(`document.activeElement === document.querySelector('${EDITOR} h2')`)));
    check('sale: seven sizes, on the last one sold', (await count('input[name="eggSize"]')) === 7 && (await chosen('eggSize')) === lastSize);
    check('sale: starts empty, paid, today, priced per tray', (await valueOf('trays')) === '' && (await valueOf('pcs')) === '' && (await valueOf('price')) === '' && (await chosen('paid')) === 'yes' && (await valueOf('date')) === today && (await chosen('unit')) === 'perTray');
    check('sale: the date reads Today', (await text(`${EDITOR} .date-text`)) === 'Today');
    check('sale: says which list it goes in', (await text(`${EDITOR} .goes-in`)) === 'Goes in Paid sales');
    check('sale: Save has no amount yet', (await saveText()) === 'Save sale');
    await shot('sale-empty');
    await sizesAreRight('sale form', EDITOR);
    await watchWrites();
    await page.click(SAVE);
    check('sale: asks for the trays', await refuses('Enter the trays or loose eggs you sold, in whole numbers.', 'trays'));
    await fill('trays', '2.5');
    await page.click(SAVE);
    check("sale: 2.5 trays isn't taken for 25", (await refuses('in whole numbers.', 'trays')) && (await valueOf('trays')) === '2.5');
    await fill('trays', '9');
    await page.click(SAVE);
    check('sale: asks for a price', await refuses('Enter a price: per tray, per egg or the total.', 'price'));
    await shot('sale-refused');

    await pick('eggSize', 'Jumbo');
    await fill('price', '265');
    check('sale: works out the other prices', (await says(`${EDITOR} .worked-out`, '270 eggs: ₱8.83 per egg, ₱2,385.00 in total')), await text(`${EDITOR} .worked-out`));
    check('sale: Save says how much', (await saveText()) === 'Save sale: ₱2,385.00');
    check('sale: the card takes shape', await (async () => { const card = await text(`${EDITOR} .preview`); return ['Jumbo', '9 trays', '+₱2,385.00', 'Today'].every((part) => card.includes(part)); })(), await text(`${EDITOR} .preview`));
    await pick('unit', 'perEgg');
    check('sale: Per egg shows the same sale per egg', (await valueOf('price')) === '8.83' && (await saveText()) === 'Save sale: ₱2,385.00');
    await pick('unit', 'total');
    check('sale: and Total its total', ['2385.00', '2,385.00'].includes(await valueOf('price')) && (await saveText()) === 'Save sale: ₱2,385.00');
    await pick('unit', 'perTray');
    await pick('eggSize', 'Small');
    check("sale: another size doesn't change the price", (await saveText()) === 'Save sale: ₱2,385.00');
    await pick('eggSize', 'Jumbo');
    await page.click('button[aria-label="One more tray"]');
    check('sale: + adds a tray', (await valueOf('trays')) === '10');
    await page.click('button[aria-label="One less tray"]');
    await page.click('button[aria-label="One more loose egg"]');
    check('sale: − takes one off, and loose eggs count', (await valueOf('trays')) === '9' && (await valueOf('pcs')) === '1' && (await says(`${EDITOR} .worked-out`, '271 eggs')));
    await page.click('button[aria-label="One less loose egg"]');
    await fill('note', 'Aling Smoke');
    await js(`document.activeElement.blur()`);
    await shot('sale-filled');
    check('sale: a round choice, a boxed field', (await corner('label:has(input[name="eggSize"]) .size-circle')).pill && (await corner(`${EDITOR} [name="price"]`)).all === '4px');

    const profit = await text('.result-amount');
    await page.setNetwork({ latency: 500 });
    // Two quick taps: only the first may save.
    await js(`(() => { const b = document.querySelector('${SAVE}'); b.click(); b.click(); })()`);
    check('sale: Save says it is working', await says(SAVE, 'Saving…'));
    check('sale: closes and says where it went', (await gone(EDITOR, 6000)) && (await toastSays('Saved in Paid sales.')));
    await page.setNetwork({});
    const sent = (await writes()).filter(([method]) => method === 'POST');
    check('sale: saved once, with the right figures', sent.length === 1 && q(sent[0]) === q(['POST', '/sales', { eggSize: 'Jumbo', quantity: 270, pricePerEgg: 8.83, totalPrice: 2385, date: today, status: 'paid', description: 'Aling Smoke' }]), q(sent));
    const saved = newest((await ledger()).sales);
    check('sale: its card is on top, marked out, with focus', (await cardsIn('paid'))[0] === `sale:${saved.id}` && (await focusIsIn(`[data-card="sale:${saved.id}"]`)));
    check('sale: the profit went up', (await text('.result-amount')) !== profit);
    await boardIsRight('after a sale', thisMonth);
    await shot('sale-saved');

    await add('owe');
    check('sale: from Not paid yet it starts unpaid', (await chosen('paid')) === 'no' && (await text(`${EDITOR} .goes-in`)) === 'Goes in Not paid yet (utang)' && (await texts(`${EDITOR} label`)).includes('Who owes you?'));
    await fill('trays', '3');
    await pick('unit', 'total');
    await fill('price', '1,000');
    check('sale: a typed comma is dropped', (await saveText()) === 'Save sale: ₱1,000.00');
    await fill('note', 'Mang Utang');
    await setDate('date', addDays(today, -40));
    check('sale: the preview names the day', (await text(`${EDITOR} .date-text`)) === periodName('daily', addDays(today, -40), today));
    await shot('sale-unpaid');
    const money = await text('.result-amount');
    await page.click(SAVE);
    check('sale: an unpaid one goes to Not paid yet', (await gone(EDITOR)) && (await toastSays(`Saved in Not paid yet (utang), ${periodName('daily', addDays(today, -40), today)}.`)), await text('.toast'));
    const owed = newest((await ledger()).sales);
    check('sale: old, so first in line, and the board stays', (await cardsIn('owe')).includes(`sale:${owed.id}`) && (await text('[data-board] h1')) === boardName(thisMonth, today) && owed.status === 'pending' && owed.totalPrice === 1000);
    check("sale: unpaid money isn't profit", (await text('.result-amount')) === money);

    // A paid sale from another month takes the board there; the next one starts on today again.
    await add('paid');
    await fill('trays', '1');
    await fill('price', '200');
    await setDate('date', '');
    const border = (name) => js(`getComputedStyle(document.querySelector('${EDITOR} [name="${name}"]')?.closest('.date, label, div').querySelector('.box')).borderTopColor`);
    check('sale: a cleared date reads None', (await text(`${EDITOR} .date-text`)) === 'None');
    const plain = await border('date');
    await page.click(SAVE);
    check('sale: and is asked for, its box marked', (await refuses('Choose a date.', 'date')) && (await border('date')) !== plain, await border('date'));
    const old = addDays(today, -40);
    await setDate('date', old);
    await page.click(SAVE);
    await gone(EDITOR);
    check('sale: the board goes where the card went', (await says('[data-board] h1', boardName(boardFor(old, 'monthly'), today))) && (await toastSays(`Saved in Paid sales, ${periodName('daily', old, today)}.`)), await text('.toast'));
    await add('paid');
    check('sale: the next card still starts on today', (await valueOf('date')) === today);
    await closeForm();
    check('sale: closing an untouched form says nothing', (await gone(EDITOR)) && !(await exists('.toast[data-on]:has(button)')) || !(await text('.toast')).includes('not saved'));
  },

  async expense() {
    await home();
    await add('expenses');
    check('expense: titled, on the last item bought, one of it', (await text(`${EDITOR} h2`)) === 'New expense' && (await chosen('item')) === newest((await ledger()).expenses).item && (await valueOf('quantity')) === '1' && (await valueOf('price')) === '');
    await sizesAreRight('expense form', EDITOR);
    await page.click(SAVE);
    check('expense: asks for a price', await refuses('Enter a price: for each or the total.', 'price'));
    await pick('item', 'Feeds');
    await fill('quantity', '3');
    await pick('unit', 'total');
    await fill('price', '1000');
    check('expense: shows the money that will be kept', (await says(`${EDITOR} .worked-out`, '₱333.33 each, ₱999.99 in total')) && (await saveText()) === 'Save expense: ₱999.99');
    await pick('unit', 'perItem');
    await fill('price', '1580');
    await fill('note', 'Smoke Agrivet');
    check('expense: the total follows', (await says(`${EDITOR} .worked-out`, '₱4,740.00 in total')) && (await saveText()) === 'Save expense: ₱4,740.00');
    await shot('expense');
    await watchWrites();
    await page.click(SAVE);
    check('expense: saved', (await gone(EDITOR)) && (await toastSays('Saved in Expenses.')) && q(await writes()) === q([['POST', '/expenses', { item: 'Feeds', quantity: 3, price: 1580, date: today, description: 'Smoke Agrivet' }]]), q(await writes()));
    await boardIsRight('after an expense', thisMonth);
    check('expense: its list is showing', await inView('[data-list="expenses"] .add-card'));
  },

  async harvest() {
    await home();
    await add('harvest');
    check('harvest: titled and empty', (await text(`${EDITOR} h2`)) === 'New harvest' && (await valueOf('harvestedTrays')) === '');
    await sizesAreRight('harvest form', EDITOR);
    await page.click(SAVE);
    check('harvest: asks how many', await refuses('Enter how many eggs you harvested.', 'harvestedTrays'));
    await fill('harvestedTrays', '30');
    await fill('harvestedPcs', '12');
    await fill('rejectedTrays', '40');
    await page.click(SAVE);
    check("harvest: can't reject more than there were", await refuses("Rejected eggs can't be more than the eggs harvested.", 'rejectedTrays'));
    await fill('rejectedTrays', '0');
    await fill('rejectedPcs', '9');
    check('harvest: works out the good eggs', await says(`${EDITOR} .worked-out`, 'Good eggs: 903 (30 trays + 3 pcs)'));
    await shot('harvest');
    await watchWrites();
    await page.click(SAVE);
    check('harvest: saved', (await gone(EDITOR)) && (await toastSays('Saved in Harvest.')) && q(await writes()) === q([['POST', '/harvests', { harvested: 912, rejected: 9, date: today }]]), q(await writes()));
    await boardIsRight('after a harvest', thisMonth);

    const { id, createdAt } = newest((await ledger()).harvests);
    await open('harvest', `harvest:${id}`);
    const all = await text(EDITOR);
    check("harvest: opens to read, and says it can't be changed", ['912 eggs', '9 eggs', '903 eggs', "A harvest can't be changed. If it's wrong, delete it and add it again.", `Added ${formatDateTime(createdAt)}`].every((part) => all.includes(part)) && !(await exists(SAVE)) && !(await exists(`${EDITOR} input`)), all);
    await shot('harvest-open');
    await sizesAreRight('a saved harvest', EDITOR);
    await page.click(`${EDITOR} .delete`);
    check('harvest: Delete asks', (await says('dialog.confirm[open]', 'Delete this harvest?')) && (await says('dialog.confirm[open]', "This can't be undone.")));
    await page.click('dialog.confirm[open] .confirm-yes');
    check('harvest: deleted', (await gone(EDITOR)) && (await toastSays('The harvest was deleted.')) && !(await ledger()).harvests.some((h) => h.id === id));
  },

  async cards() {
    await home();
    const { lists } = await boardIsRight('before changing cards', thisMonth);
    const [sale] = lists.paid;
    const { record } = sale;
    await open('paid', sale.key);
    check('cards: a sale opens filled in', (await text(`${EDITOR} h2`)) === 'Sale' && (await chosen('eggSize')) === record.eggSize && (await valueOf('trays')) === String(Math.floor(record.quantity / 30)) && (await valueOf('pcs')) === String(record.quantity % 30) && (await valueOf('note')) === (record.description ?? '') && (await valueOf('date')) === record.date);
    check('cards: says when it was added, and Save changes', (await text(EDITOR)).includes(`Added ${formatDateTime(record.createdAt)}`) && (await saveText()) === 'Save changes');
    await sizesAreRight('a saved sale', EDITOR);
    await shot('card-open');
    const other = EGG_SIZES.find((size) => size !== record.eggSize);
    await pick('eggSize', other);
    check("cards: the size doesn't change a saved price", await until(`document.querySelector('.preview').innerText.includes(${q(formatCurrency(sale.amount))})`));
    await clear('note');
    await watchWrites();
    await page.click(SAVE);
    check('cards: changes saved', (await gone(EDITOR)) && (await toastSays('Changes saved.')));
    const after = (await ledger()).sales.find((s) => s.id === record.id);
    check('cards: only what was changed is different', after.eggSize === other && after.quantity === record.quantity && after.totalPrice === record.totalPrice && after.pricePerEgg === record.pricePerEgg && after.description === null && after.date === record.date, q([record, after]));
    await boardIsRight('after a change', thisMonth);

    const [spent] = lists.expenses;
    await open('expenses', spent.key);
    check('cards: an expense opens filled in', (await chosen('item')) === spent.record.item && (await valueOf('quantity')) === String(spent.record.quantity));
    await fill('quantity', String(spent.record.quantity + 1));
    await page.click(SAVE);
    await gone(EDITOR);
    check('cards: an expense can be changed', (await ledger()).expenses.find((e) => e.id === spent.id).quantity === spent.record.quantity + 1);

    await open('paid', sale.key);
    await page.click(`${EDITOR} .delete`);
    check('cards: Delete asks first', await says('dialog.confirm[open]', 'Delete this sale?'));
    await page.sleep(150);
    await shot('delete-asks');
    await sizesAreRight('the question', 'dialog.confirm');
    await page.press('Escape');
    check('cards: Escape keeps it, and the form', (await gone('dialog.confirm[open]')) && (await exists(EDITOR)));
    await page.click(`${EDITOR} .delete`);
    await page.click('dialog.confirm[open] .confirm-no');
    check('cards: so does Keep it', (await gone('dialog.confirm[open]')) && (await exists(EDITOR)));
    await page.click(`${EDITOR} .delete`);
    await page.click('dialog.confirm[open] .confirm-yes');
    check('cards: deleted', (await gone(EDITOR)) && (await toastSays('The sale was deleted.')) && !(await ledger()).sales.some((s) => s.id === record.id));
    await boardIsRight('after deleting', thisMonth);

    // Deleted on another phone while it's open here.
    const next = (await cardsIn('paid'))[0];
    await open('paid', next);
    await api('DELETE', `/sales/${next.slice(5)}`);
    await js(`Date.now = ((now) => () => now() + 60000)(Date.now)`);
    await js(`document.dispatchEvent(new Event('visibilitychange'))`);
    check('cards: a card deleted elsewhere closes, and says so', (await gone(EDITOR, 6000)) && (await toastSays('This sale was deleted on another device.')), await text('.toast'));

    // On a computer the form is beside the board, and the card is in its list.
    await home();
    await page.setViewport(...COMPUTER);
    await page.sleep(250);
    await page.click('[data-list="paid"] .add-card');
    await page.waitFor(EDITOR);
    check('cards: on a computer the form is at the side, and nothing covers the lists', (await js(`(() => { const p = document.querySelector('${EDITOR}').getBoundingClientRect(); const l = document.querySelector('[data-list="paid"]').getBoundingClientRect(); return l.right < p.left && p.right <= innerWidth && p.width >= 380; })()`)) && !(await exists('dialog[open]')));
    await fill('trays', '4');
    await fill('price', '250');
    check('cards: the new card takes shape in its list', await says('[data-list="paid"] [data-draft]', '+₱1,000.00'));
    await page.click('label:has(input[name="paid"][value="no"])');
    check('cards: and moves to Not paid yet when it is', (await says('[data-list="owe"] [data-draft]', '₱1,000.00')) && !(await exists('[data-list="paid"] [data-draft]')));
    await page.mouseAway();
    await shot('computer-adding');
    await sizesAreRight('the form at the side', EDITOR);
    await page.click('[data-list="paid"] .card-face');
    check('cards: another card waits for this one', (await says(`${EDITOR} [role=alert]`, 'Save this sale or close it first.')) && (await valueOf('trays')) === '4');
    await page.press('Escape');
    check('cards: Escape closes the form and offers it back', (await gone(EDITOR)) && (await toastSays('The sale was not saved.')));
    await page.click('.toast-action');
    check('cards: Keep editing brings it all back', (await until(`!!document.querySelector('${EDITOR}')`)) && (await valueOf('trays')) === '4' && (await chosen('paid')) === 'no');
    await page.setViewport(...PHONE);
    check('cards: turning a tablet keeps what was typed', (await until(`!!document.querySelector('dialog${EDITOR}[open]')`)) && (await valueOf('trays')) === '4');
    await page.press('Escape');
    await gone(EDITOR);
    await page.sleep(200);
  },

  async moves() {
    await home();
    // Tapping twice, or slowly, where the form will have a button. On a phone
    // the form comes up under the finger.
    const tap = async ({ x, y }, hold = 40) => { await page.touch('touchStart', x, y); await page.sleep(hold); await page.touch('touchEnd'); };
    await add('paid');
    const notYet = await page.centre('label:has(input[name="paid"][value="no"])');
    await closeForm();
    await gone(EDITOR);
    await page.sleep(SETTLE_MS);
    const under = await js(`(() => {
      const box = document.querySelector('[data-list="paid"] .list-cards');
      const face = [...box.querySelectorAll('.card-face')].find((el) => el.getBoundingClientRect().top > ${notYet.y});
      const r = face.getBoundingClientRect();
      box.scrollTop += r.top + r.height / 2 - ${notYet.y};
      return document.elementFromPoint(${notYet.x}, ${notYet.y})?.closest('[data-card]')?.dataset.card ?? null;
    })()`);
    const opened = async () => (await until(`!!document.querySelector('${EDITOR}')`)) && (await page.sleep(500), (await text(`${EDITOR} .goes-in`)) === 'In Paid sales' && (await chosen('paid')) === 'yes');
    for (const gap of [80, 160, 280]) {
      await tap(notYet);
      await page.sleep(gap);
      await tap(notYet);
      check(`moves: a double tap, ${gap} ms apart, opens the card and changes nothing`, (await opened()) && under !== null, `${under} ${await text(`${EDITOR} .goes-in`)}`);
      await page.press('Escape');
      await gone(EDITOR);
      await page.sleep(SETTLE_MS + 50);
    }
    await tap(notYet, 440);
    check('moves: so does a slow tap', (await opened()) && under !== null, await text(`${EDITOR} .goes-in`));
    await page.press('Escape');
    await gone(EDITOR);
    const day = addDays(today, -2);
    const make = (fields) => api('POST', '/sales', { eggSize: 'Large', quantity: 90, pricePerEgg: 8, totalPrice: 720, date: day, status: 'pending', description: 'Aling Move', ...fields });
    // The oldest debts are at the top, one above the other.
    const debts = [];
    for (const n of [1, 2, 3]) debts.push(await make({ date: addDays(today, n - 900), description: `Debt ${n}` }));
    await page.goto(`${mock.url}/`);
    await loaded();
    await showList('owe');
    await page.sleep(SETTLE_MS);
    const pay = await page.centre(`[data-card="sale:${debts[0].id}"] .mark-paid`);
    await tap(pay);
    await page.sleep(160);
    await tap(pay);
    await page.sleep(500);
    const paidOf = async (rows) => { const { sales } = await ledger(); return rows.map(({ id }) => sales.find((s) => s.id === id)?.status).join(); };
    check('moves: a double tap on Mark as paid marks one', (await paidOf(debts)) === 'paid,pending,pending', await paidOf(debts));

    // Two that fail are both named, and Try again is for both.
    for (const { id } of debts) await api('PATCH', `/sales/${id}/status`, { status: 'pending' });
    await page.goto(`${mock.url}/`);
    await loaded();
    await showList('owe');
    await page.setNetwork({ offline: true });
    for (const { id } of debts.slice(0, 2)) await page.click(`[data-card="sale:${id}"] .mark-paid`);
    check('moves: two that failed are both named', await says('[data-board] [role=alert]', 'Could not mark 2 sales as paid: Debt 1 (₱720.00) and Debt 2 (₱720.00). Please try again.'), await text('[data-board] [role=alert]'));
    await shot('two-failed');
    await page.setNetwork({});
    await page.click(`[data-card="sale:${debts[2].id}"] .mark-paid`);
    await until(`!document.querySelector('[data-list="owe"] [data-card="sale:${debts[2].id}"]')`);
    check('moves: and stay named when another one works', (await text('[data-board] [role=alert]')).includes('Debt 1 (₱720.00) and Debt 2'), await text('[data-board] [role=alert]'));
    await page.click({ text: 'Try again' });
    check('moves: Try again does them both', (await gone('[data-board] [role=alert]')) && (await paidOf(debts)) === 'paid,paid,paid', await paidOf(debts));

    // Deleted on another phone since this one last looked.
    const goner = await make({ date: addDays(today, -899), description: 'Goner' });
    await page.goto(`${mock.url}/`);
    await loaded();
    await showList('owe');
    for (const { id } of [goner, ...debts]) await api('DELETE', `/sales/${id}`);
    await page.click(`[data-card="sale:${goner.id}"] .mark-paid`);
    check('moves: a sale deleted elsewhere goes, and says so', (await toastSays('This sale was deleted on another device.')) && (await gone(`[data-card="sale:${goner.id}"]`)) && !(await exists('[data-board] [role=alert]')), await text('[data-board] [role=alert]'));
    const a = await make({});
    const b = await make({ description: 'Mang Move' });
    await page.goto(`${mock.url}/`);
    await loaded();
    const status = async (id) => (await ledger()).sales.find((s) => s.id === id)?.status;
    const cardIn = (key, id) => `[data-list="${key}"] [data-card="sale:${id}"]`;
    const monthOf = (date) => boardName(boardFor(date, 'monthly'), today);
    const profit = await text('.result-amount');
    await showList('owe');
    await page.setNetwork({ latency: 600 });
    await page.click(`${cardIn('owe', a.id)} .mark-paid`);
    check("moves: the card waits where it is, and says it's saving", (await says(cardIn('owe', a.id), 'Saving…')) && (await text('.result-amount')) === profit);
    check('moves: Mark as paid', (await gone(cardIn('owe', a.id), 6000)) && (await toastSays(`Marked as paid. ₱720.00 now counts as profit in ${monthOf(day)}.`)) && (await status(a.id)) === 'paid', await text('.toast'));
    await page.setNetwork({});
    check('moves: focus stays in the list', await focusIsIn('[data-list="owe"]'));
    await shot('marked-paid');
    await page.click('.toast-action');
    check('moves: Undo puts it back', (await until(`!!document.querySelector(${q(cardIn('owe', a.id))})`)) && (await status(a.id)) === 'pending' && (await toastSays('Undone.')));

    // It fails: nothing moved, and it can be tried again.
    await page.setNetwork({ offline: true });
    await page.click(`${cardIn('owe', a.id)} .mark-paid`);
    check('moves: a failure says so and leaves the card', (await says('[data-board] [role=alert]', 'Could not mark Aling Move (₱720.00) as paid. Please try again.')) && (await exists(cardIn('owe', a.id))));
    await shot('move-failed');
    await page.setNetwork({});
    await page.click({ text: 'Try again' });
    check('moves: Try again works', (await gone(cardIn('owe', a.id))) && (await gone('[data-board] [role=alert]')) && (await status(a.id)) === 'paid');

    // A finger: a tap opens, a swipe scrolls, and only a held card moves.
    await home();
    await showList('owe');
    const FACE = `${cardIn('owe', b.id)} .card-face`;
    const from = await page.centre(FACE);
    const tab = await page.centre('[data-tab="paid"]');
    await page.finger(FACE, 0, -60);
    await page.sleep(200);
    check("moves: a finger that slides at once doesn't pick up the card", !(await exists('.card-lifted')) && !(await exists(EDITOR)) && (await status(b.id)) === 'pending');
    await page.finger('[data-list="owe"] .card-face', 250, 0, { steps: 6 });
    check('moves: a swipe that starts on a card still changes list', await until(`document.querySelector('[data-tab="paid"]').getAttribute('aria-current') === 'true'`));
    await showList('owe');
    const start = await page.centre(FACE);
    await page.touch('touchStart', start.x, start.y);
    await page.sleep(450);
    check('moves: held for a moment, the card lifts', await until(`!!document.querySelector('.card-ghost')`));
    for (let i = 1; i <= 12; i++) { await page.touch('touchMove', start.x + ((tab.x - start.x) * i) / 12, start.y + ((tab.y - start.y) * i) / 12); await page.sleep(16); }
    check('moves: where it would land is marked', await until(`!!document.querySelector('[data-tab="paid"][data-drop]')`));
    await shot('dragging-phone');
    await page.touch('touchEnd');
    check('moves: dropped on Paid, it is paid', (await toastSays('Marked as paid.')) && (await status(b.id)) === 'paid' && !(await exists('.card-ghost')) && !(await exists(EDITOR)), await text('.toast'));
    await page.click('.toast-action');
    await until(`!!document.querySelector(${q(cardIn('owe', b.id))})`);
    await showList('owe');
    await page.finger(FACE, 0, 0, { hold: 600, steps: 1 });
    check('moves: a slow tap still opens the card', (await until(`!!document.querySelector('${EDITOR}')`)) && (await page.sleep(500), (await chosen('paid')) === 'no' && (await valueOf('note')) === 'Mang Move'));
    await page.press('Escape');
    await gone(EDITOR);
    check('moves: and it stayed unpaid', (await status(b.id)) === 'pending' && from.x > 0);

    // A mouse, on a computer, both ways.
    await page.setViewport(...COMPUTER);
    await page.sleep(300);
    const drag = async (selector, to, { drop = true } = {}) => {
      const s = await page.centre(selector);
      const t = await js(`(() => { const r = document.querySelector(${q(to)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + 60 }; })()`);
      await page.mouse('mousePressed', s.x, s.y);
      for (let i = 1; i <= 12; i++) { await page.mouse('mouseMoved', s.x + ((t.x - s.x) * i) / 12, s.y + ((t.y - s.y) * i) / 12); await page.sleep(12); }
      if (drop) await page.mouse('mouseReleased', t.x, t.y);
      return t;
    };
    const at = await drag(FACE, '[data-list="paid"]', { drop: false });
    check('moves: the list it would land in is outlined', await until(`!!document.querySelector('[data-list="paid"][data-drop]')`));
    await shot('dragging-computer');
    await page.press('Escape');
    check('moves: Escape puts it back', await gone('.card-ghost'));
    await page.mouse('mouseReleased', at.x, at.y);
    await page.sleep(200);
    check('moves: and nothing changed or opened', (await status(b.id)) === 'pending' && !(await exists(EDITOR)));
    await drag(FACE, '[data-list="expenses"]');
    await page.sleep(200);
    check("moves: Expenses won't take a sale", (await status(b.id)) === 'pending' && !(await exists(EDITOR)));
    await drag(FACE, '[data-list="paid"]');
    check('moves: dragged to Paid sales', (await toastSays('Marked as paid.')) && (await until(`!!document.querySelector(${q(cardIn('paid', b.id))})`)) && (await status(b.id)) === 'paid');
    check('moves: letting go never opens it', !(await exists(EDITOR)));
    await drag(`${cardIn('paid', b.id)} .card-face`, '[data-list="owe"]');
    check('moves: and back to Not paid yet', (await toastSays(`Marked as not paid. ₱720.00 no longer counts as profit in ${monthOf(day)}.`)) && (await status(b.id)) === 'pending', await text('.toast'));
    await boardIsRight('after moving cards', thisMonth);
    // Under a list with few cards is still its column.
    await page.setViewport(1280, 1500);
    await page.sleep(300);
    const low = await js(`(() => { const r = document.querySelector('[data-list="owe"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: innerHeight - 60, bottom: r.bottom }; })()`);
    const [first] = await cardsIn('paid');
    const face = await page.centre(`[data-card="${first}"] .card-face`);
    await page.mouse('mousePressed', face.x, face.y);
    for (let i = 1; i <= 12; i++) { await page.mouse('mouseMoved', face.x + ((low.x - face.x) * i) / 12, face.y + ((low.y - face.y) * i) / 12); await page.sleep(12); }
    await page.mouse('mouseReleased', low.x, low.y);
    check('moves: dropped in the empty space under a short list, it lands there', low.bottom < low.y && (await toastSays('Marked as not paid.')) && (await until(`!!document.querySelector('[data-list="owe"] [data-card="${first}"]')`)), `${low.bottom} ${low.y} ${await text('.toast')}`);
    await page.setViewport(...COMPUTER);
    await page.sleep(300);
    // Its own form is open: the choice is being made there.
    await page.click(FACE);
    await page.waitFor(EDITOR);
    check("moves: a card with its form open can't be moved", !(await exists(`${cardIn('owe', b.id)} .mark-paid`)));
    await page.press('Escape');
    await gone(EDITOR);
    // Nor by trying again, while there's something typed in it.
    await page.setNetwork({ offline: true });
    await page.click(`${cardIn('owe', b.id)} .mark-paid`);
    await says('[data-board] [role=alert]', 'Mang Move');
    await page.setNetwork({});
    await page.click(FACE);
    await page.waitFor(EDITOR);
    await fill('note', 'Mang Move, cash');
    check('moves: a message is beside the form, not under it', await js(`document.querySelector('[data-board] [role=alert]').getBoundingClientRect().right <= document.querySelector('${EDITOR}').getBoundingClientRect().left`));
    await shot('failed-beside-form');
    await js(`[...document.querySelectorAll('button')].find((el) => el.innerText.trim() === 'Try again').click()`);
    check('moves: Try again waits for the form it would change', (await says(`${EDITOR} [role=alert]`, 'Save this sale or close it first.')) && (await status(b.id)) === 'pending' && (await valueOf('note')) === 'Mang Move, cash');
    await page.press('Escape');
    await gone(EDITOR);
  },

  async network() {
    await home();
    // Loading: the board's shape, then the board in the same places.
    await page.setNetwork({ latency: 900 });
    await page.send('Page.navigate', { url: `${mock.url}/` });
    check('network: a skeleton while it loads, in this month’s colour', (await until(`!!document.querySelector('[data-skeleton]')`, 6000)) && (await js('document.documentElement.dataset.tone')) === boardTone(thisMonth));
    const boxes = () => js(`[...document.querySelectorAll('[data-list], .skeleton-list')].slice(0, 1).map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round); })`);
    const before = await boxes();
    await shot('loading');
    await page.waitFor(BOARD);
    await page.setNetwork({});
    await page.sleep(300);
    const after = await boxes();
    check('network: the lists arrive where the skeleton was', before.length === 1 && before[0].every((n, i) => Math.abs(n - after[0][i]) <= 4), q([before, after]));

    // The first load fails.
    await page.blockUrls(['*/api/ledger*']);
    await page.goto(`${mock.url}/`);
    check("network: the first load fails with what to do", (await says('h1', "Couldn't load the ledger", 8000)) && (await exists('button')) && !(await exists(BOARD)));
    await shot('load-failed');
    await sizesAreRight('load failed');
    await page.blockUrls([]);
    await page.click({ text: 'Retry' });
    await loaded();
    check('network: Retry loads it', await exists(BOARD));

    // A refresh fails, and a slow one says so.
    const refresh = () => js(`(() => { Date.now = ((now) => () => now() + 60000)(Date.now); document.dispatchEvent(new Event('visibilitychange')); })()`);
    await page.blockUrls(['*/api/ledger*']);
    await refresh();
    check('network: a failed refresh keeps the board and says so', (await says('[data-board] [role=alert]', "Couldn't refresh. Showing what was loaded before.")) && (await cardsIn('paid')).length > 0);
    await shot('refresh-failed');
    await page.blockUrls([]);
    await page.click({ text: 'Retry' });
    check('network: Retry clears it', await gone('[data-board] [role=alert]'));
    await page.setNetwork({ latency: 4500 });
    await refresh();
    check('network: a slow refresh says Updating…', await says(BOARD, 'Updating…', 4400));
    await shot('updating');
    await page.setNetwork({});
    check('network: and stops when it lands', await until(`!document.querySelector('${BOARD}').innerText.includes('Updating…')`, 8000));

    // Saving with no internet: nothing typed is lost.
    await add('paid');
    await fill('trays', '5');
    await fill('price', '240');
    await fill('note', 'Offline');
    await page.setNetwork({ offline: true });
    await page.click(SAVE);
    check('network: a failed save says why, in the form', await says(`${EDITOR} [role=alert]`, 'Could not save your sale. Please try again.'));
    check('network: with everything still typed', (await valueOf('trays')) === '5' && (await valueOf('note')) === 'Offline' && (await saveText()) === 'Save sale: ₱1,200.00' && (await inView(SAVE)));
    await shot('save-failed');
    await page.setNetwork({});
    await page.click(SAVE);
    check('network: saving again works', (await gone(EDITOR)) && (await toastSays('Saved in Paid sales.')));
    const saved = newest((await ledger()).sales);
    await open('paid', `sale:${saved.id}`);
    await page.setNetwork({ offline: true });
    await page.click(`${EDITOR} .delete`);
    await page.click('dialog.confirm[open] .confirm-yes');
    check('network: a failed delete says so and keeps the card', (await says(`${EDITOR} [role=alert]`, 'Could not delete this sale. Please try again.')) && (await exists(EDITOR)));
    await page.setNetwork({});
    await page.press('Escape');
    await gone(EDITOR);
  },

  async back() {
    await home();
    await add('paid');
    await back();
    check('back: closes the form', (await gone(EDITOR)) && (await exists(BOARD)));
    await add('paid');
    await fill('trays', '7');
    await fill('price', '230');
    await back();
    check('back: a form with something in it closes and offers it back', (await gone(EDITOR)) && (await toastSays('The sale was not saved.')) && (await text('.toast-action')) === 'Keep editing');
    await shot('not-saved');
    await page.click('.toast-action');
    check('back: Keep editing brings it back', (await until(`!!document.querySelector('${EDITOR}')`)) && (await valueOf('trays')) === '7' && (await saveText()) === 'Save sale: ₱1,610.00');
    await back();
    await gone(EDITOR);
    await page.click('[data-today]');
    await page.sleep(200);
    check('back: looking at another board leaves the offer', (await text('.toast-action')) === 'Keep editing');
    await add('paid');
    check('back: Add gives an empty form, and offers the other one in it', (await valueOf('trays')) === '' && (await says(`${EDITOR} .kept`, "Your last sale wasn't saved.")), await text(EDITOR));
    await shot('bring-back');
    await sizesAreRight('a form with an offer in it', EDITOR);
    await page.click(`${EDITOR} .kept button`);
    check('back: Bring it back does', (await until(`document.querySelector('${EDITOR} [name="trays"]')?.value === '7'`)) && (await saveText()) === 'Save sale: ₱1,610.00' && !(await exists(`${EDITOR} .kept`)));
    await page.setNetwork({ latency: 1200 });
    await page.click(SAVE);
    await says(SAVE, 'Saving…');
    await back();
    await page.press('Escape');
    await page.press('Escape');
    await closeForm().catch(() => {});
    check('back: nothing closes while a save runs', (await exists(EDITOR)) && (await saveText()) === 'Saving…');
    check('back: and the save still lands', (await gone(EDITOR, 8000)) && (await toastSays('Saved in Paid sales.')));
    await page.setNetwork({});

    // One thing at a time: search, then a form over it.
    await page.click('button[aria-label="Search all records"]');
    await page.type('input[name=search]', 'jumbo');
    await page.sleep(200);
    await page.click('[data-list="paid"] .card-face');
    await page.waitFor(EDITOR);
    await page.sleep(300);
    await back();
    check('back: the form first, then search', (await gone(EDITOR)) && (await exists('input[name=search]')));
    await back();
    check('back: then search', (await gone('input[name=search]')) && (await exists(BOARD)));
    await page.click('button[aria-label="Account"]');
    await until(`!!document.querySelector('.account-menu')`);
    await back();
    check('back: the account menu', (await gone('.account-menu')) && (await exists(BOARD)));
    const depth = await js('history.length');
    for (let i = 0; i < 3; i++) { await add('paid'); await closeForm(); await gone(EDITOR); await page.sleep(120); }
    check('back: opening and closing leaves nothing behind', (await js('history.length')) <= depth + 1 && !(await js('history.state?.layer')), `${depth} → ${await js('history.length')}`);
    const [first] = await cardsIn('paid');
    await open('paid', first);
    await page.click(`${EDITOR} .delete`);
    await page.waitFor('dialog.confirm[open]');
    await back();
    check('back: answers a question before closing the form', (await gone('dialog.confirm[open]')) && (await exists(EDITOR)));
    await back();
    check('back: then the form', await gone(EDITOR));
    await open('paid', first);
    await page.press('Escape');
    check('back: focus goes back to the card', (await gone(EDITOR)) && (await focusIsIn(`[data-card="${first}"]`)));
  },

  async fits() {
    await home();
    const noScroll = () => js(`(() => { const b = document.querySelector('.editor-body'); return b.scrollHeight <= b.clientHeight + 1; })()`);
    for (const [w, h] of [[390, 664], [360, 640]]) {
      await page.setViewport(w, h);
      await page.sleep(200);
      await add('paid');
      await fill('trays', '9');
      await fill('price', '265');
      check(`fits: the whole sale form at ${w}×${h}`, (await noScroll()) && (await inView(SAVE)), await js(`(() => { const b = document.querySelector('.editor-body'); return b.scrollHeight + ' in ' + b.clientHeight; })()`));
      await pick('paid', 'no');
      check(`fits: and an unpaid one`, (await noScroll()) && (await inView(SAVE)));
      await shot(`sale-${w}x${h}`);
      await page.press('Escape');
      await gone(EDITOR);
      check(`fits: the board at ${w}×${h}`, (await pageFits()) && (await inView('[data-list="paid"] .add-card')));
    }
    const long = await api('POST', '/sales', { eggSize: 'Extra Large', quantity: 29999, pricePerEgg: 8.17, totalPrice: 12345678.9, date: today, status: 'pending', description: `Mang ${'Napakahabangpangalan'.repeat(6)} ${'at iba pang detalye '.repeat(8)}` });
    await page.goto(`${mock.url}/`);
    await loaded();
    for (const [w, h] of [[320, 568], [340, 700], [360, 740], [414, 896], [768, 1024], [999, 700], [1000, 700], [1440, 900], [844, 390]]) {
      await page.setViewport(w, h);
      await page.sleep(200);
      check(`fits: nothing wider than ${w}px`, await pageFits());
      const cut = await js(`[...document.querySelectorAll('[data-list]')].filter((l) => [...l.querySelectorAll('[data-card], .list-line, h3')].some((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > l.getBoundingClientRect().right + 0.5)).map((l) => l.dataset.list)`);
      check(`fits: every card inside its list at ${w}px`, cut.length === 0, cut.join());
      check(`fits: a list keeps its height at ${w}×${h}`, await js(`[...document.querySelectorAll('[data-list="paid"]')].every((l) => l.getBoundingClientRect().height >= 200)`));
      await showList('paid');
      await shot(`board-${w}x${h}`);
    }
    await page.setViewport(320, 568);
    await page.sleep(200);
    await sizesAreRight('board at 320px');
    await add('owe');
    check('fits: the form at 320px', (await pageFits()) && (await js(`(() => { const b = document.querySelector('.editor-body'); return b.scrollWidth <= b.clientWidth; })()`)));
    await sizesAreRight('form at 320px', EDITOR);
    await shot('sale-320');
    await page.press('Escape');
    await gone(EDITOR);
    await page.setViewport(844, 390);
    await page.sleep(200);
    await add('paid');
    check('fits: a phone on its side can reach Save', await js(`(() => { const s = document.querySelector('${SAVE}'); s.scrollIntoView({ block: 'nearest' }); const r = s.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; })()`));
    await shot('sale-landscape');
    await page.press('Escape');
    await gone(EDITOR);

    // Text at twice the size.
    await page.setViewport(...PHONE);
    await js(`document.documentElement.style.fontSize = '200%'`);
    await page.sleep(300);
    check('fits: at 200% text the board is no wider than the phone', await pageFits());
    check('fits: at 200% text the Add button can be reached', await js(`(() => { const b = document.querySelector('[data-list="paid"] .add-card'); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1; })()`));
    await shot('board-200');
    await add('paid');
    const { cut } = await measure(EDITOR);
    check('fits: at 200% text the form is all there', (await pageFits()) && cut.length === 0 && (await js(`(() => { const s = document.querySelector('${SAVE}'); s.scrollIntoView({ block: 'nearest' }); const r = s.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth; })()`)), cut.join());
    await shot('sale-200');
    await page.press('Escape');
    await gone(EDITOR);
    await js(`document.documentElement.style.fontSize = ''`);
    await api('DELETE', `/sales/${long.id}`);

    await page.setMedia({ colorScheme: 'dark' });
    await page.goto(`${mock.url}/`);
    await loaded();
    await page.sleep(300);
    await shot('board-dark');
    await add('owe');
    await fill('trays', '9');
    await shot('sale-dark');
    await page.press('Escape');
    await gone(EDITOR);

    await withMock({ days: 0 }, async () => {
      check('empty: says where to start', (await text('.result-line')) === 'Add your first card to a list below.' && (await text('.result-amount')) === '₱0.00');
      check('empty: each list says what goes in it', (await texts('.list-empty')).join('|') === ["Sales you've been paid for go here.", "Sales you're still waiting to be paid for go here.", 'Feeds, medicine and anything else you buy go here.', 'The eggs you collect go here, day by day.'].join('|'), (await texts('.list-empty')).join('|'));
      check('empty: nothing to total', !(await exists('.totals-toggle')));
      await shot('empty');
      await add('expenses');
      await fill('price', '500');
      await page.click(SAVE);
      await gone(EDITOR);
      await until(`document.documentElement.hasAttribute('data-lost')`);
      check('losing: says You lost, without a minus, in red', (await text('.result-said')) === 'You lost' && (await text('.result-amount')) === '₱500.00' && (await js(`getComputedStyle(document.querySelector('.band')).backgroundColor`)) === 'rgb(142, 42, 26)');
      check("losing: the phone's own bar turns red too", (await js(`document.querySelector('meta[name=theme-color]').content.toLowerCase()`)) === 'rgb(142, 42, 26)' || (await js(`document.querySelector('meta[name=theme-color]').content.toLowerCase()`)) === '#8e2a1a');
      await shot('losing');
      await add('paid');
      await fill('trays', '1');
      await fill('price', '100');
      await page.click(SAVE);
      await gone(EDITOR);
      await showList('owe');
      check('empty: with sales and no debts, everyone has paid', (await text('[data-list="owe"] .list-empty')) === 'Everyone has paid.');
    });

    // A record dated ahead has to be reachable.
    const ahead = `${Number(today.slice(0, 4)) + 1}-03-05`;
    const future = await api('POST', '/expenses', { item: 'Others', quantity: 1, price: 77, date: ahead });
    await page.goto(`${mock.url}/`);
    await loaded();
    await page.click('.board-name');
    await page.waitFor('[data-periods]');
    await page.click(`[data-period="${ahead.slice(0, 7)}"]`);
    await loaded();
    check('a record dated ahead is on its own board', (await cardsIn('expenses')).join() === `expense:${future.id}`);
    await api('DELETE', `/expenses/${future.id}`);
  },

  async signOut() {
    await home();
    const manifest = await js(`fetch('/manifest.webmanifest').then((r) => r.json())`);
    check('the installed app opens in the board’s blue', manifest.theme_color.toLowerCase() === '#17487f' && manifest.background_color.toLowerCase() === '#2468b2' && manifest.icons.length === 3);
    await page.click('button[aria-label="Account"]');
    check('sign out: says who is signed in', await says('.account-menu', 'Signed in as demo'));
    await sizesAreRight('account menu', '.account-menu');
    await shot('account');
    await js(`document.querySelector('.account-menu b').textContent = 'x'.repeat(60)`);
    check('sign out: a long username stays inside the menu', await js(`(() => { const m = document.querySelector('.account-menu'); return m.scrollWidth <= m.clientWidth && m.getBoundingClientRect().left >= 0; })()`));
    await page.click('[data-list="paid"] h2');
    check('sign out: tapping elsewhere closes the menu', await gone('.account-menu'));
    await page.click('button[aria-label="Account"]');
    await page.press('Escape');
    check('sign out: so does Escape, back to the button', (await gone('.account-menu')) && (await focusIsIn('button[aria-label="Account"]')));
    await page.click('button[aria-label="Account"]');
    await page.click({ text: 'Sign out' });
    await page.waitFor('input[autocomplete="username"]');
    await page.goto(`${mock.url}/`);
    await page.waitFor('input[autocomplete="username"]');
    check('sign out: stays signed out after a reload', !(await exists(BOARD)));
  },
};

let stopped = null;
for (const name of ORDER) {
  if (!selected.has(name)) continue;
  try {
    await sections[name]();
  } catch (error) {
    failures += 1;
    console.log(`FAIL  ${name} stopped: ${error.message.split('\n')[0]}`);
    await shot(`stopped-${name}`).catch(() => {});
    if (name === 'signIn') { stopped = name; break; }
  }
}
// Offline sections make the browser itself log failed requests; those aren't
// the app's, and don't come through the console API this listens to.
check('no errors in the console', page.consoleErrors.length === 0, page.consoleErrors.slice(0, 3).join(' | '));
await page.close();
await mock.close();
console.log(`\n${passed} passed, ${failures} failed${stopped ? ` (stopped at ${stopped})` : ''}. Pictures in ${outDir}`);
process.exit(failures ? 1 : 0);
