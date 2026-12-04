// End-to-end smoke test of the Egg Farm Ledger: drives the app in a headless
// phone-sized browser against the mock API, asserts on the result and
// screenshots each screen. Exit code 0 = every check passed.
//
//   node .claude/skills/run-eggfarm/smoke.mjs [--out DIR] [--dist DIR] [--only a,b]
//
// The checks are grouped into sections that run in ORDER, each starting where
// the previous one left the app. signIn always runs, because every other
// section needs a signed-in app; --only runs signIn plus the sections named.
// signOut runs last and ends with the no-console-errors check.
import os from 'node:os';
import path from 'node:path';
import { launch } from './cdp.mjs';
import { DEFAULT_DIST, startMockApi } from './mock-api.mjs';
import { getTodayLocal } from '../../../client/src/lib/periods.js';

const ORDER = ['signIn', 'shell', 'overview', 'chart', 'addSale', 'addOther', 'activity', 'details', 'signOut'];

const argv = process.argv.slice(2);
const flag = (name, fallback) => { const i = argv.indexOf(`--${name}`); return i === -1 ? fallback : argv[i + 1]; };
const outDir = path.resolve(flag('out', path.join(os.tmpdir(), 'eggfarm-run', 'smoke')));
const dist = flag('dist', DEFAULT_DIST);
const only = flag('only', null)?.split(',').map((name) => name.trim()).filter(Boolean);
const unknown = (only ?? []).filter((name) => !ORDER.includes(name));
if (unknown.length) {
  console.log(`unknown section ${unknown.join(', ')} (sections: ${ORDER.join(', ')})`);
  process.exit(1);
}
const selected = new Set(only ? ['signIn', ...only] : ORDER);

const today = getTodayLocal(); // same machine and clock as the browser
const mock = await startMockApi({ staticDir: dist });
const page = await launch();
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures++;
};
const shot = (name) => page.screenshot(path.join(outDir, `${name}.png`));
// Text as the owner reads it. Copy may use the typographic apostrophe (’),
// so it's compared as a plain one.
const norm = (s) => (s ?? '').replace(/’/g, "'").trim();
const text = async (selector) => norm(await page.evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent`));
const exists = (selector) => page.evaluate(`!!document.querySelector(${JSON.stringify(selector)})`);
// The phone's Back button. Wherever a later task's checks say `back`, they mean this helper.
const back = async () => { await page.evaluate('history.back()'); await page.sleep(300); };
// Waits for a page expression to turn true, for UI that settles on its own
// time (a closing sheet, a tab switch). Returns whether it did, so a check can
// report the miss instead of the run stopping.
async function until(expression, timeout = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression).catch(() => false)) return true;
    await page.sleep(50);
  }
  return false;
}
// The ledger exactly as the client sees it, mapped like api.js's row mappers.
async function ledger() {
  const raw = await page.evaluate(`fetch('/api/ledger').then((r) => r.json())`);
  return {
    sales: raw.sales.map((r) => ({ id: r.id, eggSize: r.eggSize, quantity: r.quantity, date: r.saleDate, pricePerEgg: Number(r.pricePerEgg), totalPrice: r.totalPrice == null ? null : Number(r.totalPrice), status: r.status, description: r.description, createdAt: r.createdAt })),
    expenses: raw.expenses.map((r) => ({ id: r.id, item: r.item, quantity: r.quantity, date: r.expenseDate, price: Number(r.price), description: r.description, createdAt: r.createdAt })),
    harvests: raw.harvests.map((r) => ({ id: r.id, harvested: r.harvested, rejected: r.rejected, date: r.harvestDate, createdAt: r.createdAt })),
  };
}
// Runs `fn` against a second, fresh mock, such as an empty ledger. The sign-in
// cookie is shared because cookies ignore the port. The built app calls its
// API at port 3000 whichever port served the page (client/.env's
// VITE_API_URL is baked in), so loading the page from the second mock isn't
// enough: page.route() hands it the API calls instead, and the page stays on
// the main mock's origin, where ledger() and the app see the same data.
async function withMock(options, fn) {
  const second = await startMockApi({ staticDir: dist, ...options });
  try {
    await page.route(`${mock.url}/api/`, `${second.url}/api/`);
    await page.goto(`${mock.url}/`);
    await page.waitFor('nav[aria-label="Tabs"]');
    await fn(second);
  } finally {
    await page.route(null);
    await second.close();
    await page.goto(`${mock.url}/`);
    await page.waitFor('nav[aria-label="Tabs"]');
  }
}

const TABS = 'nav[aria-label="Tabs"]';
const SHEET = 'dialog.sheet[open]';
const heading = (title) => `document.querySelector('h1')?.textContent === ${JSON.stringify(title)}`;
const noDialogOpen = `!document.querySelector('dialog[open]')`;
// Visible and on top: nothing (such as a sheet that never closed) sits over
// the middle of the bar.
const tabBarUsable = () => page.evaluate(`(() => {
  const nav = document.querySelector(${JSON.stringify(TABS)});
  if (!nav) return false;
  const r = nav.getBoundingClientRect();
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return r.height > 0 && r.bottom <= innerHeight && !!hit && nav.contains(hit);
})()`);
// Records where the tab bar is drawn on every frame, from just before signing
// in until a second after the real bar first appears (the screen's slide-in
// takes 0.36s). The loading skeleton's stand-in (.tab-bar-outline) counts as
// the bar too, because that's what the owner sees in its place. Watched
// because the sliding screen once carried the fixed bar along with it: it was
// drawn near the top of the screen for a third of a second, then snapped down.
const watchTabBar = () => page.evaluate(`(() => {
  window.__bar = { frames: [], done: false };
  const start = performance.now();
  let seen = null;
  const tick = () => {
    const now = performance.now();
    for (const el of document.querySelectorAll(${JSON.stringify(`${TABS}, .tab-bar-outline`)})) {
      const r = el.getBoundingClientRect();
      window.__bar.frames.push([r.left, r.top, r.right, r.bottom]);
    }
    if (seen === null && document.querySelector(${JSON.stringify(TABS)})) seen = now;
    if ((seen !== null && now - seen > 1000) || now - start > 8000) window.__bar.done = true;
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})()`);
// The furthest any recorded frame was from where the bar settled (the last
// frame), comparing all four edges.
async function tabBarDrift() {
  await until('window.__bar.done', 9000);
  const frames = await page.evaluate('window.__bar.frames');
  if (!frames.length) return { worst: Infinity, detail: 'the bar was never drawn' };
  const settled = frames[frames.length - 1];
  const worst = Math.max(...frames.map((frame) => Math.max(...frame.map((edge, i) => Math.abs(edge - settled[i])))));
  return { worst, detail: `${frames.length} frames, ${Math.round(worst * 10) / 10}px from where it settled at worst` };
}
async function openAccountSheet() {
  await page.click('button[aria-label="Account"]');
  await page.waitFor(SHEET);
  await page.sleep(400); // let the panel finish rising before aiming at it
}

const sections = {
  // Wrong password first, then the right one.
  async signIn() {
    await page.goto(`${mock.url}/`);
    await page.waitFor({ text: 'Sign in' });
    await shot('01-login');
    await page.type('input[autocomplete="username"]', 'demo');
    await page.type('input[autocomplete="current-password"]', 'wrong');
    await page.click('button[aria-label="Show password"]');
    check('show-password reveals the password', (await page.evaluate('document.querySelector("input[autocomplete=current-password]").type')) === 'text');
    await page.click('button[type="submit"]');
    await page.waitFor({ text: 'Wrong username or password' });
    check('a wrong password is rejected', true);
    await page.type('input[autocomplete="current-password"]', 'demo');
    await watchTabBar();
    await page.click('button[type="submit"]');
    await page.waitFor(TABS);
    check('signing in opens the app', true);
    const bar = await tabBarDrift();
    check('the tab bar stays put from its first frame through the sign-in slide', bar.worst <= 1, bar.detail);
    await page.mouseAway();
    await shot('02-overview');
  },

  // Tabs and Back, then every way out of a sheet.
  async shell() {
    const current = `${TABS} a[aria-current="page"]`;
    check('Overview is the current tab', (await text(current)) === 'Overview', await text(current));
    check('the title reads Overview', (await text('h1')) === 'Overview', await text('h1'));

    await page.click(`${TABS} a[href="#activity"]`);
    await until(heading('Activity'));
    check('the Activity tab opens #activity', (await page.evaluate('location.hash')) === '#activity');
    check('the title reads Activity', (await text('h1')) === 'Activity', await text('h1'));
    check('Activity is the current tab', (await text(current)) === 'Activity', await text(current));
    await shot('03-activity');

    await back();
    await until(heading('Overview'));
    check('Back from Activity returns to the Overview', (await page.evaluate('location.hash')) === '' && (await text('h1')) === 'Overview', `hash "${await page.evaluate('location.hash')}", title ${await text('h1')}`);

    await page.click(`${TABS} a[href="#activity"]`);
    await until(heading('Activity'));
    await page.click(`${TABS} a[href="/"]`);
    await until(heading('Overview'));
    check('the Overview tab returns from Activity', (await page.evaluate('location.hash')) === '' && (await text('h1')) === 'Overview', `hash "${await page.evaluate('location.hash')}", title ${await text('h1')}`);

    await openAccountSheet();
    check('the Account button opens the account sheet', norm(await page.evaluate(`document.querySelector(${JSON.stringify(SHEET)})?.textContent`)).includes('Signed in as demo'));
    await shot('04-account-sheet');
    await back();
    check('Back closes the sheet', await until(noDialogOpen));
    check('closing it with Back stays on the Overview', (await page.evaluate('location.hash')) === '' && (await text('h1')) === 'Overview');
    check('the tab bar is visible and uncovered again', await tabBarUsable());

    await openAccountSheet();
    await page.press('Escape');
    check('Escape closes the sheet', await until(noDialogOpen));
    check('closing gives focus back to the Account button', await page.evaluate(`document.activeElement?.getAttribute('aria-label') === 'Account'`));

    await openAccountSheet();
    await page.evaluate(`document.querySelector(${JSON.stringify(SHEET)}).dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    check('a click on the backdrop closes the sheet', await until(noDialogOpen));

    await openAccountSheet();
    await page.drag(`${SHEET} .sheet-body`, 0, 200);
    await page.sleep(500);
    check('dragging the sheet\'s content leaves it open', await exists(SHEET));
    await page.drag(`${SHEET} .sheet-grabber`, 0, 200);
    check('dragging the grabber down closes the sheet', await until(noDialogOpen));
    check('the tab bar is usable after the sheets', await tabBarUsable());

    check('the toast region is ready', await exists('[role="status"]'));
  },

  // Log out and back in. Watches every frame for the page growing wider than
  // the screen: the login ↔ app slide-in used to stick out 14px, which zooms
  // phones out.
  async signOut() {
    if ((await text('h1')) !== 'Overview') {
      await page.click(`${TABS} a[href="/"]`);
      await until(heading('Overview'));
    }
    await openAccountSheet();
    await page.evaluate(`(() => {
      window.__overflow = 0;
      const end = performance.now() + 4000;
      const tick = () => {
        const root = document.documentElement;
        window.__overflow = Math.max(window.__overflow, root.scrollWidth - root.clientWidth);
        if (performance.now() < end) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    })()`);
    await page.click({ text: 'Log out' });
    await page.waitFor({ text: 'Sign in' });
    check('logging out returns to sign-in', true);
    await page.type('input[autocomplete="username"]', 'demo');
    await page.type('input[autocomplete="current-password"]', 'demo');
    await page.click('button[type="submit"]');
    await page.waitFor(TABS);
    await page.sleep(600); // let the app's slide-in finish inside the sampling window
    const overflow = await page.evaluate('window.__overflow');
    check('logging out and in never makes the page wider than the screen', overflow === 0, `${overflow}px too wide at worst`);
    check('no console errors', page.consoleErrors.length === 0, page.consoleErrors.join(' | '));
  },
};

try {
  for (const name of ORDER) {
    if (!selected.has(name) || !sections[name]) continue;
    console.log(`\n# ${name}`);
    await sections[name]();
  }
} catch (err) {
  failures++;
  console.log(`FAIL  ${err.message}`);
  await shot('zz-failure').catch(() => {});
} finally {
  await page.close();
  await mock.close();
}
console.log(`\n${failures ? `${failures} check(s) failed` : 'all checks passed'} · screenshots in ${outDir}`);
process.exitCode = failures ? 1 : 0;
