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
import { getPeriodDefaultValue, getTodayLocal } from '../../../client/src/lib/periods.js';
import { formatCurrency } from '../../../client/src/lib/format.js';
import { periodName } from '../../../client/src/lib/labels.js';
import { changeFor, changeText, periodSummary, unpaidSummary } from '../../../client/src/lib/summary.js';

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
// Compared like norm(), so "Couldn't load the ledger" matches the page's "Couldn’t".
const heading = (title) => `(document.querySelector('h1')?.textContent ?? '').replace(/’/g, "'").trim() === ${JSON.stringify(title)}`;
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
    check('the sign-in title reads Egg Farm Ledger', (await text('h1')) === 'Egg Farm Ledger', await text('h1'));
    check("the sign-in screen says Sign in to the farm's ledger", norm(await page.evaluate('document.body.innerText')).includes("Sign in to the farm's ledger"));
    const fields = await page.evaluate(`(() => {
      const toggle = document.querySelector('button[aria-label="Show password"]')?.getBoundingClientRect();
      const input = document.querySelector('input[autocomplete="username"]');
      return { w: toggle?.width ?? 0, h: toggle?.height ?? 0, font: input ? parseFloat(getComputedStyle(input).fontSize) : 0 };
    })()`);
    check('the show-password button is at least 44x44', fields.w >= 44 && fields.h >= 44, `${fields.w}x${fields.h}`);
    check('the username input text is at least 16px', fields.font >= 16, `${fields.font}px`);
    await page.type('input[autocomplete="username"]', 'demo');
    await page.type('input[autocomplete="current-password"]', 'wrong');
    await page.click('button[aria-label="Show password"]');
    check('show-password reveals the password', (await page.evaluate('document.querySelector("input[autocomplete=current-password]").type')) === 'text');
    await page.click('button[type="submit"]');
    await page.waitFor({ text: 'Wrong username or password' });
    check('a wrong password is rejected', true);
    check('the error says Wrong username or password.', (await text('[role="alert"]')).includes('Wrong username or password.'), await text('[role="alert"]'));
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

  // Tabs and Back, every way out of a sheet, then a first load that fails.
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
    // The account sheet holds three things (the initial, who's signed in and
    // Log out), so its panel is only as tall as they are, instead of filling
    // 92% of the screen with blank space. All three must still be in view.
    const fit = await page.evaluate(`(() => {
      const body = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)});
      const panel = body.parentElement.getBoundingClientRect();
      const items = [
        body.querySelector('span[aria-hidden="true"]'),
        [...body.querySelectorAll('p')].find((el) => el.textContent.includes('Signed in as')),
        [...body.querySelectorAll('button')].find((el) => el.textContent.includes('Log out')),
      ];
      const inView = items.filter((el) => {
        const r = el?.getBoundingClientRect();
        return !!r && r.height > 0 && r.top >= panel.top - 0.5 && r.bottom <= panel.bottom + 0.5;
      }).length;
      return { height: Math.round(panel.height), viewport: innerHeight, inView, scrolls: body.scrollHeight > body.clientHeight + 1 };
    })()`);
    check(
      'the account sheet is only as tall as its content',
      fit.height < fit.viewport / 2 && fit.inView === 3 && !fit.scrolls,
      `${fit.height}px of a ${fit.viewport}px screen, ${fit.inView} of 3 items in view${fit.scrolls ? ', content scrolls' : ''}`,
    );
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

    // The first load fails (no signal), and the owner switches away and comes
    // back. The app reloads the ledger on its return. Until a load has really
    // succeeded, that reload must show the loading skeleton and then the
    // error again. The empty tabs would count as loaded, and when the reload
    // failed too, "Couldn't refresh" would sit over a ledger that never loaded.
    // The failure takes a second, as on a real phone: one that came back at
    // once used to hide the problem.
    const loadError = "Couldn't load the ledger";
    await page.failRequests(`${mock.url}/api/ledger`, { after: 1000 });
    await page.goto(`${mock.url}/`);
    check('a first load that fails shows the full-screen error', await until(heading(loadError), 8000), await text('h1'));
    // Every frame from the return to the app until well after the reload has
    // failed (2.5s), recording what the owner sees.
    await page.evaluate(`(() => {
      window.__resume = { frames: [], done: false, visible: document.visibilityState };
      const start = performance.now();
      const tick = () => {
        window.__resume.frames.push({
          h1: (document.querySelector('h1')?.textContent ?? '').replace(/’/g, "'").trim(),
          tabs: !!document.querySelector(${JSON.stringify(TABS)}),
          banner: document.body.innerText.replace(/’/g, "'").includes("Couldn't refresh"),
        });
        if (performance.now() - start < 2500) requestAnimationFrame(tick);
        else window.__resume.done = true;
      };
      requestAnimationFrame(tick);
      document.dispatchEvent(new Event('visibilitychange'));
    })()`);
    await until('window.__resume.done', 6000);
    const resume = await page.evaluate('window.__resume');
    const showingTabs = resume.frames.filter((frame) => frame.tabs || frame.h1 === 'Overview').length;
    const reloaded = resume.frames.some((frame) => frame.h1 !== loadError);
    check(
      'coming back after a failed first load never shows the empty tabs',
      resume.visible === 'visible' && reloaded && showingTabs === 0,
      `${resume.frames.length} frames, ${showingTabs} showing the tabs${reloaded ? '' : ', but the reload never started'}${resume.visible === 'visible' ? '' : `, page ${resume.visible}`}`,
    );
    const last = resume.frames[resume.frames.length - 1];
    const banner = resume.frames.some((frame) => frame.banner);
    check(
      'when that reload fails too, the full-screen error is back, with no refresh banner',
      last?.h1 === loadError && !banner,
      `ended on "${last?.h1}"${banner ? ', with the banner' : ''}`,
    );
    await page.failRequests(null);
    await page.click({ text: 'Retry' });
    check('Retry once the signal is back loads the Overview', await until(`!!document.querySelector(${JSON.stringify(TABS)}) && ${heading('Overview')}`, 5000), await text('h1'));
  },

  // The top of the Overview: period control, balance card, quick actions,
  // then the states around them. Expected figures come from the same lib
  // functions the client uses, applied to the ledger as the client maps it.
  async overview() {
    const L = await ledger();
    const month = today.slice(0, 7);
    const s = periodSummary(L, 'monthly', month);
    const hero = '.hero-amount';
    const fontOf = (selector) => page.evaluate(`parseFloat(getComputedStyle(document.querySelector(${JSON.stringify(selector)})).fontSize)`);

    check('Month is selected on every launch', await exists('input[name="granularity"][value="monthly"]:checked'));
    check('the balance card names the month', (await text('.balance-period')) === periodName('monthly', month, today), await text('.balance-period'));
    check("the hero shows the month's net profit", (await text(hero)).includes(formatCurrency(s.net)), `${await text(hero)} vs ${formatCurrency(s.net)}`);
    check('the hero is 48px on a 390px screen', (await fontOf(hero)) === 48, `${await fontOf(hero)}px`);
    check('Revenue shows the paid sales', (await text('.balance-revenue')) === formatCurrency(s.revenue), await text('.balance-revenue'));
    check('Costs shows the expenses', (await text('.balance-costs')) === formatCurrency(s.costs), await text('.balance-costs'));
    const change = changeText(changeFor(L, 'monthly', month, today));
    check('the change pill says how the month compares', (await text('.change-pill')).includes(change.text), `${await text('.change-pill')} vs ${change.text}`);
    check('the pill is read out in words, not symbols', (await text('.change-pill .sr-only')) === change.spoken, await text('.change-pill .sr-only'));
    await shot('05-overview-top');

    // Week: the card follows the period control.
    await page.click({ text: 'Week' });
    await page.sleep(400);
    const week = periodSummary(L, 'weekly', getPeriodDefaultValue('weekly'));
    check('Week names the period This week', (await text('.balance-period')) === 'This week', await text('.balance-period'));
    check("Week shows the week's net profit", (await text(hero)).includes(formatCurrency(week.net)), `${await text(hero)} vs ${formatCurrency(week.net)}`);

    // Quick actions.
    const unpaid = unpaidSummary(L.sales).count;
    const expectedLabel = unpaid > 0 ? `Unpaid sales, ${unpaid}` : 'Unpaid sales';
    const unpaidLabel = await page.evaluate(`document.querySelector('button[aria-label^="Unpaid sales"]')?.getAttribute('aria-label')`);
    check('the Unpaid action is named with its count', unpaidLabel === expectedLabel, `${unpaidLabel} vs ${expectedLabel}`);
    const circles = await page.evaluate(`[...document.querySelectorAll('.quick-action')].map((el) => { const r = el.querySelector('.quick-action-circle').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })`);
    check('there are four quick actions with 56px circles', circles.length === 4 && circles.every((c) => c === '56x56'), circles.join(' '));
    const bar = await page.evaluate(`(() => { const r = document.querySelector('input[name="granularity"]').closest('label').getBoundingClientRect(); return Math.round(r.height); })()`);
    check('the period control is 36px tall', bar === 36, `${bar}px`);

    // Review Focus 1: the figure never clips, down to the smallest phone.
    await page.setViewport(320, 640);
    await page.sleep(200);
    const fits = () => page.evaluate(`(() => {
      const el = document.querySelector('.hero-amount');
      const root = document.documentElement;
      return { hero: el.scrollWidth <= el.clientWidth, page: root.scrollWidth <= root.clientWidth, size: parseFloat(getComputedStyle(el).fontSize) };
    })()`);
    for (const name of ['Day', 'Week', 'Month', 'Year']) {
      await page.click({ text: name });
      await page.sleep(400);
      const fit = await fits();
      check(`at 320px the ${name} figure fits, and so does the page`, fit.hero && fit.page, `${fit.size}px`);
    }
    await shot('06-overview-320');
    await withMock({ port: 3001, days: 0 }, async () => {
      const res = await page.evaluate(`fetch(${JSON.stringify(`${mock.url}/api/sales`)}, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eggSize: 'Large', quantity: 3000000000, pricePerEgg: 33.333, totalPrice: 99999000000, date: ${JSON.stringify(today)}, status: 'paid' }) }).then((r) => r.status)`);
      check('the huge test sale was saved', res === 201, String(res));
      await page.goto(`${mock.url}/`);
      await page.waitFor(TABS);
      await page.click({ text: 'Year' });
      await page.sleep(400);
      const fit = await fits();
      check('a ₱99,999,000,000.00 profit shows in full', (await text(hero)).includes('₱99,999,000,000.00'), await text(hero));
      check('and it fits by shrinking below 34px', fit.hero && fit.page && fit.size < 34, `${fit.size}px`);
      await shot('07-overview-huge');
    });
    await page.setViewport(390, 844);

    // The ledger can't load at all: the whole screen is the error.
    await page.blockUrls(['*/api/ledger*']);
    await page.goto(`${mock.url}/`);
    check('a ledger that cannot load shows the full-screen error', await until(heading("Couldn't load the ledger"), 8000), await text('h1'));
    await page.blockUrls([]);
    await page.click({ text: 'Retry' });
    check('Retry once it can load shows the Overview', await until(`!!document.querySelector('.hero-amount')`, 5000));

    // A refresh fails after a good load: the figures stay, with a banner.
    const jump = `(() => { const real = Date.now.bind(Date); const skew = (window.__skew || 0) + 60000; window.__skew = skew; if (!window.__realNow) window.__realNow = real; Date.now = () => window.__realNow() + window.__skew; })()`;
    const comeBack = `document.dispatchEvent(new Event('visibilitychange'))`;
    const heroBefore = await text(hero);
    await page.evaluate(jump);
    await page.blockUrls(['*/api/ledger*']);
    await page.evaluate(comeBack);
    check('a refresh that fails shows the banner', await until(`document.body.innerText.replace(/’/g, "'").includes("Couldn't refresh. Showing what was loaded before.")`, 5000));
    check('the figure stays on screen beside the banner', (await text(hero)) === heroBefore && heroBefore !== '', await text(hero));
    await shot('08-overview-refresh-failed');
    await page.blockUrls([]);
    await page.click({ text: 'Retry' });
    check('Retry takes the banner away', await until(`!document.body.innerText.includes('Showing what was loaded before')`, 5000));

    // A refresh that drags on shows "Updating…" until it lands. First let the
    // Retry's own request land: a refresh already under way would absorb the
    // next one, and slowing the network now would slow nothing.
    await page.sleep(500);
    await page.setNetwork({ latency: 4000 });
    await page.evaluate(jump);
    await page.evaluate(comeBack);
    check('a slow refresh shows Updating…', await until(`document.body.innerText.includes('Updating…')`, 6000));
    await page.setNetwork({});
    check('and the pill goes once it lands', await until(`!document.body.innerText.includes('Updating…')`, 8000));
    await page.mouseAway();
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
