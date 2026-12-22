// End-to-end smoke test of the Egg Farm Ledger: drives the app in a headless
// phone-sized browser against the mock API, asserts on the result and
// screenshots each screen. Exit code 0 = every check passed.
//
//   node .claude/skills/run-eggfarm/smoke.mjs [--out DIR] [--dist DIR] [--only a,b] [--port N]
//
// The checks are grouped into sections that run in ORDER, each starting where
// the previous one left the app. signIn always runs, because every other
// section needs a signed-in app; --only runs signIn plus the sections named.
// signOut runs last and ends with the no-console-errors check.
//
// --port (default 3000) lets several runs, each with its own sections, go side
// by side: a run uses that port and the next one. The built app must then call
// the API on whichever port served it, so build it with VITE_API_URL empty.
import os from 'node:os';
import path from 'node:path';
import { launch } from './cdp.mjs';
import { DEFAULT_DIST, startMockApi } from './mock-api.mjs';
import { addDays, getPeriodDefaultValue, getTodayLocal, stepPeriod } from '../../../client/src/lib/periods.js';
import { formatAmountInput, formatCount, formatCurrency, formatEggs, formatShortDate, formatSigned, formatTrays } from '../../../client/src/lib/format.js';
import { lastExpenseDefaults, lastSaleDefaults } from '../../../client/src/lib/carryOver.js';
import { salePrices } from '../../../client/src/lib/salePricing.js';
import { emptyChartText, periodLongName, periodName, periodPhrase, periodShortName } from '../../../client/src/lib/labels.js';
import { allTimeProfit, changeFor, changeText, periodEntries, periodSummary, resultSentence, unpaidSummary } from '../../../client/src/lib/summary.js';
import { firstPeriodValue, periodSeries, windowCount } from '../../../client/src/lib/series.js';
import { EGG_SIZES, expenseTotal, isPaid } from '../../../client/src/lib/catalog.js';
import { breakdown } from '../../../client/src/lib/rows.js';
import { harvestTotals } from '../../../client/src/lib/metrics.js';
import { activityEntries, activityTotals, filterActivity, groupByDay } from '../../../client/src/lib/activity.js';

const ORDER = ['signIn', 'shell', 'overview', 'chart', 'addSale', 'addOther', 'activity', 'details', 'fits', 'signOut'];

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

const today = getTodayLocal(); // same machine and clock as the browser
const mock = await startMockApi({ staticDir: dist, port });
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
// How heavy a button's words are drawn. Text to tap is the same ink as text to
// read, so its weight is part of what tells the two apart.
const weightOf = (label) => page.evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === ${JSON.stringify(label)} && el.getClientRects().length); return b ? Number(getComputedStyle(b).fontWeight) : 0; })()`);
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
  const second = await startMockApi({ staticDir: dist, port: port + 1, ...options });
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
// What has focus: its tag, its text, and the outline drawn around it.
const FOCUSED = `(() => { const el = document.activeElement; return { tag: el?.tagName ?? null, text: el?.textContent.trim() ?? null, ring: el ? getComputedStyle(el).outlineStyle : null }; })()`;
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
// The title of the open sheet, or null. A sheet on its way out doesn't count
// (its panel turns inert as it starts to leave).
const SHEET_TITLE = `([...document.querySelectorAll(${JSON.stringify(`${SHEET} h2`)})].find((h) => !h.closest('[inert]'))?.textContent ?? null)`;
// Waits for the sheet the next steps need: open with this title (any title
// when null), risen, and still open after that. One that never opens, or that
// opens and then closes by itself, stops the run here with a FAIL that says
// so, instead of a puzzling one from the next step's missing field. It never
// opens the sheet again itself: a sheet the app dropped is a fault to report.
async function sheetReady(title, what, settle = 400) {
  const isOpen = title === null ? `${SHEET_TITLE} !== null` : `${SHEET_TITLE} === ${JSON.stringify(title)}`;
  const opened = await until(isOpen, 5000);
  await page.sleep(settle); // let the panel finish rising before aiming at it
  if (opened && (await page.evaluate(isOpen))) return true;
  const shown = await page.evaluate(SHEET_TITLE);
  throw new Error(`${what} should open ${title ?? 'a sheet'} and leave it open, but ${opened ? 'it closed again by itself' : `it never opened (open sheet: ${JSON.stringify(shown)})`}`);
}
// The open sheet's Save button: its words and colours, and where it sits.
// `within` is whether the whole button shows inside the window.
const KIND_COLOURS = { sale: 'rgb(54, 217, 138)', expense: 'rgb(255, 122, 92)', harvest: 'rgb(255, 201, 61)', utang: 'rgb(255, 179, 208)' };
const readSave = () => page.evaluate(`(() => {
  const panel = document.querySelector('${SHEET} .sheet-body').parentElement;
  const all = panel.querySelectorAll('button[type="submit"]');
  const button = all[0];
  if (!button) return null;
  const style = getComputedStyle(button);
  const box = button.getBoundingClientRect();
  return {
    count: all.length, text: button.textContent.trim(), fill: style.backgroundColor, ink: style.color,
    top: Math.round(box.top), height: Math.round(box.height), wide: Math.round(panel.getBoundingClientRect().width - box.width),
    within: box.top >= 0 && box.bottom <= innerHeight, pinned: !!button.closest('.sheet-footer'), inBody: !!button.closest('.sheet-body'),
    barButtons: [...panel.querySelector('h2').parentElement.querySelectorAll('button')].map((b) => b.textContent.trim()).join(' '),
  };
})()`);
// One full-width Save under the form, in the kind's colour with dark words,
// and nothing but Cancel left in the top bar.
const saveIs = (save, words, kind) => save?.count === 1 && save.text === words && save.fill === KIND_COLOURS[kind] && save.ink === 'rgb(25, 25, 25)'
  && save.pinned && !save.inBody && save.within && save.height >= 52 && save.wide === 32 && save.barButtons === 'Cancel';
// Whether a form shows this message under one of its sections (apostrophes
// compared like norm()).
const refusedWith = (form, words) => until(`(document.querySelector(${JSON.stringify(`${form} .field-error`)})?.textContent ?? '').replace(/’/g, "'") === ${JSON.stringify(words)}`);
// A form's section titles, how they're drawn, and the lines of small text in
// each section (a hint above its rows, a note under them).
const formSections = (form) => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${form} h3`)})].map((h3) => {
  const style = getComputedStyle(h3);
  return { title: h3.textContent, plain: style.textTransform === 'none' && style.color === getComputedStyle(document.body).color, lines: [...h3.parentElement.querySelectorAll('p')].map((p) => p.textContent.replace(/’/g, "'")) };
})`);
async function openAccountSheet() {
  await page.click('button[aria-label="Account"]');
  await sheetReady('Account', 'the Account button');
}
// Walks the keyboard focus from the element `start` (a page expression) with
// Tab, or back with Shift+Tab (`back`), and measures where each stop's focus
// ring lands against the bars drawn over the page: the scroll-edge fade over
// the tab bar at the bottom, and the compact title bar at the top while it
// shows (once the large title has slid under it). The browser scrolls each
// newly focused control into view against the window and can't see those
// fixed bars, which is what index.css's scroll padding is for. A ring
// reaches its outline's offset plus width past the box of whatever draws it:
// the focused control, or the label around a segment's or chip's hidden
// radio. The walk ends at the tab bar, whose own links are drawn above the
// fade, or, going back, at `start` again; `end` says which.
async function focusWalk(start, { back = false, limit = 60 } = {}) {
  if (!back) await page.evaluate(`${start}.focus()`);
  const stops = [];
  for (let i = 0; i < limit; i++) {
    await page.press('Tab', { shift: back });
    const stop = await page.evaluate(`new Promise((resolve) => requestAnimationFrame(() => {
      const active = document.activeElement;
      if (document.querySelector(${JSON.stringify(TABS)})?.contains(active)) return resolve({ end: 'tab bar' });
      let ring = active;
      let reach = 4;
      for (let el = active; el && el !== document.body; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (style.outlineStyle !== 'none') { ring = el; reach = Math.max(0, parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)); break; }
      }
      const box = ring.getBoundingClientRect();
      const top = box.top - reach;
      const bottom = box.bottom + reach;
      const fade = document.querySelector('.scroll-edge-fade').getBoundingClientRect();
      const bar = document.querySelector('.compact-bar').getBoundingClientRect();
      const barShown = document.querySelector('h1').getBoundingClientRect().bottom <= bar.bottom;
      resolve({
        name: (active.getAttribute('aria-label') || active.innerText || active.value || active.tagName).replace(/\\s+/g, ' ').trim().slice(0, 32),
        isStart: active === ${start},
        top: Math.round(top),
        bottom: Math.round(bottom),
        fadeTop: Math.round(fade.top),
        barBottom: barShown ? Math.round(bar.bottom) : null,
        hidden: bottom > fade.top + 0.5 || (barShown && top < bar.bottom - 0.5),
      });
    }))`);
    if (stop.end) return { stops, end: stop.end };
    stops.push(stop);
    if (back && stop.isStart) return { stops, end: 'start' };
  }
  return { stops, end: null };
}
// A segmented control, by its radios' name: each segment's box, the weight
// of its label, and how much ink that weight really puts down, in order.
// The chosen label reads in the heaviest weight and the others in bold, so
// the choice shows in the label itself as well as in the fill behind it. The
// weight alone proves nothing: a browser can draw two weights with one face
// (the fallback font does), so the same words are drawn on a canvas in each
// label's own font, and the chosen label must lay down at least 10% more ink
// than any other. Every label is laid out at its heavy width, chosen or not,
// so a new choice must leave every box where it was.
const segmentsOf = (name, scope = '') => page.evaluate(`(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 120;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const ink = (style) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    ctx.fillText('Month Jumbo Sale', 4, 80);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let sum = 0;
    for (let i = 3; i < data.length; i += 4) sum += data[i];
    return sum;
  };
  return [...document.querySelectorAll(${JSON.stringify(`${scope} input[name="${name}"]`)})].map((input) => {
    const label = input.closest('label');
    const box = label.getBoundingClientRect();
    const style = getComputedStyle(label.lastElementChild);
    return { value: input.value, chosen: input.checked, weight: Number(style.fontWeight), ink: ink(style), box: [box.left, box.top, box.width, box.height].map((n) => Math.round(n * 10) / 10).join(' ') };
  });
})()`);
const choiceShows = (segments, value) => {
  const chosen = segments.find((s) => s.value === value);
  const others = segments.filter((s) => s !== chosen);
  return segments.length > 1 && !!chosen?.chosen && chosen.weight >= 900 && others.every((s) => !s.chosen && s.weight <= 700 && chosen.ink >= s.ink * 1.1);
};
const unmoved = (before, after) => before.length === after.length && before.every((s, i) => s.box === after[i].box);
const segmentsDetail = (segments) => segments.map((s) => `${s.value}${s.chosen ? ' (chosen)' : ''} ${s.weight} ink ${Math.round(s.ink / 1000)}k [${s.box}]`).join(' | ');
// How far a scrollbar's thumb stands out from what it's drawn on, in light
// and then dark mode (the page goes back to light after). The app colours
// the thumb itself, so WCAG's exception for the browser's own controls no
// longer covers it, and it needs 3:1 like any other part of a control. The
// thumb's colour comes from the scroller's computed scrollbar-color, and the
// ground is the scroller's own background laid over each one beneath it,
// down to the first solid one. `scroller` is a page expression.
async function thumbContrast(scroller) {
  const result = {};
  for (const colorScheme of ['light', 'dark']) {
    await page.setMedia({ colorScheme });
    // <html>'s background takes 0.2s to change colour (index.css), so the
    // page ground is read once that has finished.
    await page.sleep(400);
    result[colorScheme] = await page.evaluate(`(() => {
      const el = ${scroller};
      if (!el) return null;
      const parse = (css) => { const [r, g, b, a = 1] = css.match(/[0-9.]+/g).map(Number); return { r, g, b, a }; };
      const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
      const lum = ({ r, g, b }) => {
        const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const colours = getComputedStyle(el).scrollbarColor.match(/rgba?\\([^)]*\\)/g);
      if (!colours) return { thumb: getComputedStyle(el).scrollbarColor, ratio: 0 };
      const layers = [];
      for (let node = el; node; node = node.parentElement) {
        const bg = parse(getComputedStyle(node).backgroundColor);
        if (bg.a > 0) layers.push(bg);
        if (bg.a === 1) break;
      }
      const ground = layers.reverse().reduce((under, top) => over(top, under), { r: 255, g: 255, b: 255, a: 1 });
      const thumb = over(parse(colours[0]), ground);
      const [light, dark] = [lum(thumb), lum(ground)].sort((x, y) => y - x);
      const rgb = ({ r, g, b }) => 'rgb(' + [r, g, b].map(Math.round).join(', ') + ')';
      return { thumb: colours[0], ground: rgb(ground), ratio: Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100 };
    })()`);
  }
  await page.setMedia({ colorScheme: 'light' });
  await page.sleep(400);
  return result;
}
const thumbClear = (result) => ['light', 'dark'].every((theme) => result[theme]?.ratio >= 3);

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
    // With large text the fields used to shrink to nothing beside their
    // labels, so nobody could see what they typed. Edge also drew an eye of
    // its own in the password field, next to ours.
    await page.evaluate(`document.documentElement.style.fontSize = '200%'`);
    await page.sleep(200);
    const largeFields = await page.evaluate(`[...document.querySelectorAll('input')].map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.width), r.left >= 0 && r.right <= innerWidth]; })`);
    check('at 200% text both sign-in fields still have room to type, 160px or more, on the screen', largeFields.length === 2 && largeFields.every(([width, inside]) => width >= 160 && inside), JSON.stringify(largeFields));
    // The ring is 2px, drawn round the outside of the field.
    const ringRoom = await page.evaluate(`(() => { const field = document.querySelector('input[type="password"]').getBoundingClientRect(); const card = document.querySelector('form .rounded-card').getBoundingClientRect(); return Math.round(card.bottom - field.bottom); })()`);
    check('and the password field keeps its focus ring inside the card', ringRoom >= 4, `${ringRoom}px below the field`);
    await page.evaluate(`document.documentElement.style.fontSize = ''`);
    // getComputedStyle can't read that eye, so this looks for the rule that
    // hides it, on this field. Browsers that don't draw one drop the rule.
    const ownEye = await page.evaluate(`(() => {
      if (!CSS.supports('selector(::-ms-reveal)')) return 'not drawn here';
      const field = document.querySelector('input[type="password"]');
      const rules = (list) => [...list].flatMap((rule) => [rule, ...(rule.cssRules ? rules(rule.cssRules) : [])]);
      const hides = [...document.styleSheets].flatMap((sheet) => rules(sheet.cssRules)).some((rule) => rule.selectorText?.endsWith('::-ms-reveal') && rule.style.display === 'none' && field.matches(rule.selectorText.replace('::-ms-reveal', '')));
      return hides ? 'hidden' : 'drawn';
    })()`);
    check("the password field has one eye, the app's own", ownEye !== 'drawn', ownEye);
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
    check('Home is the current tab', (await text(current)) === 'Home', await text(current));
    // Phones paint their own flash over whatever is tapped (Android's is a
    // see-through blue), on top of the app's pressed states. Tailwind's base
    // styles switch it off on <html>, and every element inherits that; this
    // pins it, as nothing in index.css says so.
    const tapFlash = await page.evaluate(`(() => {
      const picks = ['button[aria-label="Account"]', 'label:has(input[name="granularity"])', 'button.record-button', ${JSON.stringify(`${TABS} a`)}];
      return picks.map((selector) => { const el = document.querySelector(selector); return el ? getComputedStyle(el).webkitTapHighlightColor : 'missing: ' + selector; });
    })()`);
    check('tapping draws no grey flash: the tap highlight is transparent on buttons, segments and tabs', tapFlash.every((colour) => colour === 'rgba(0, 0, 0, 0)'), [...new Set(tapFlash)].join(' | '));
    check('the title reads Home', (await text('h1')) === 'Home', await text('h1'));

    await page.click(`${TABS} a[href="#activity"]`);
    await until(heading('Records'));
    check('the Records tab opens #activity', (await page.evaluate('location.hash')) === '#activity');
    check('the title reads Records', (await text('h1')) === 'Records', await text('h1'));
    check('Records is the current tab', (await text(current)) === 'Records', await text(current));
    await shot('03-activity');

    await back();
    await until(heading('Home'));
    check('Back from Records returns to Home', (await page.evaluate('location.hash')) === '' && (await text('h1')) === 'Home', `hash "${await page.evaluate('location.hash')}", title ${await text('h1')}`);

    await page.click(`${TABS} a[href="#activity"]`);
    await until(heading('Records'));
    await page.click(`${TABS} a[href="/"]`);
    await until(heading('Home'));
    check('Home tab returns from Records', (await page.evaluate('location.hash')) === '' && (await text('h1')) === 'Home', `hash "${await page.evaluate('location.hash')}", title ${await text('h1')}`);

    await openAccountSheet();
    check('the Account button opens the account sheet', norm(await page.evaluate(`document.querySelector(${JSON.stringify(SHEET)})?.textContent`)).includes('Signed in as demo'));
    // A sheet opens with focus on its title, not on a button. On a phone a
    // tap gives the button that opened the sheet no focus, so a button
    // focused as the sheet opened drew the keyboard ring and looked pressed.
    // The title is also what a screen reader should read first.
    const accountFocus = await page.evaluate(FOCUSED);
    check('the account sheet opens with focus on its title, Account, not on a button', accountFocus.tag === 'H2' && accountFocus.text === 'Account' && accountFocus.ring === 'none', JSON.stringify(accountFocus));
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
    // Green means a sale, so selecting text doesn't use it.
    const selection = await page.evaluate(`getComputedStyle(document.body, '::selection').backgroundColor`);
    const [selR, selG, selB] = selection.match(/[0-9.]+/g).map(Number);
    check('selected text is marked in ink, not in the green of a sale', Math.max(selR, selG, selB) - Math.min(selR, selG, selB) < 0.05, selection);
    check('Log out is drawn as something to tap: weight 800', (await weightOf('Log out')) >= 800, String(await weightOf('Log out')));
    // From the title, the first Tab reaches Done, never Log out.
    await page.press('Tab');
    const firstTab = await page.evaluate(FOCUSED);
    check('the first Tab from the title reaches Done, not Log out', firstTab.tag === 'BUTTON' && firstTab.text === 'Done', JSON.stringify(firstTab));
    await back();
    check('Back closes the sheet', await until(noDialogOpen));
    check('closing it with Back stays on Home', (await page.evaluate('location.hash')) === '' && (await text('h1')) === 'Home');
    check('the tab bar is visible and uncovered again', await tabBarUsable());

    await openAccountSheet();
    await page.press('Escape');
    check('Escape closes the sheet', await until(noDialogOpen));
    check('closing gives focus back to the Account button', await page.evaluate(`document.activeElement?.getAttribute('aria-label') === 'Account'`));

    await openAccountSheet();
    await page.evaluate(`document.querySelector(${JSON.stringify(SHEET)}).dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    check('a click on the backdrop closes the sheet', await until(noDialogOpen));

    await openAccountSheet();
    const accountDone = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${SHEET} button`)})].some((b) => b.textContent.trim() === 'Done')`);
    if (accountDone) await page.click({ text: 'Done' });
    else await page.press('Escape'); // a failed run still closes it
    check('Done closes the account sheet, and focus goes back to the Account button', accountDone && (await until(noDialogOpen)) && (await page.evaluate(`document.activeElement?.getAttribute('aria-label') === 'Account'`)));
    await until(noDialogOpen);

    await openAccountSheet();
    await page.drag(`${SHEET} .sheet-body`, 0, 200);
    await page.sleep(500);
    check('dragging the sheet\'s content leaves it open', await exists(SHEET));
    await page.drag(`${SHEET} .sheet-grabber`, 0, 200);
    check('dragging the grabber down closes the sheet', await until(noDialogOpen));
    check('the tab bar is usable after the sheets', await tabBarUsable());

    // One sheet closing and the next opening straight after, on a slow phone
    // (the CPU slowed 6x). Two races, both once in the app:
    // - The same sheet opened again the instant it finished closing. The
    //   browser announces a close (the close event) a moment after it, and
    //   the sheet took that late announcement for a close of the new opening.
    // - Record tapped while Home tab's step back off Records was still on
    //   its way. The new sheet took that step's popstate for the owner's Back.
    // Each time the new sheet must stay open, one Back must close it, and the
    // history behind it must be just as it was: nothing dead or doubled.
    const historyIndex = async () => (await page.send('Page.getNavigationHistory')).currentIndex;
    const where = () => page.evaluate(`JSON.stringify({ hash: location.hash, state: history.state, title: document.querySelector('h1')?.textContent })`);
    await page.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    try {
      // The same sheet, over Records: Record taps again the moment the dialog
      // closes, before the browser has announced that close.
      const overviewIndex = await historyIndex();
      await page.click(`${TABS} a[href="#activity"]`);
      await until(heading('Records'), 5000);
      await page.click('button.record-entry');
      await sheetReady('Record a sale', 'the Record button');
      await page.evaluate(`(() => {
        window.__reopened = false;
        const dialog = document.querySelector(${JSON.stringify(SHEET)});
        const watch = new MutationObserver(() => {
          if (dialog.open) return;
          watch.disconnect();
          document.querySelector('button.record-entry').click();
          window.__reopened = true;
        });
        watch.observe(dialog, { attributes: true, attributeFilter: ['open'] });
        [...dialog.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancel').click();
      })()`);
      await until('window.__reopened', 5000);
      await page.sleep(1200);
      const reopened = await page.evaluate(SHEET_TITLE);
      check('a sheet opened again the instant it closed stays open', reopened === 'Record a sale', `open sheet: ${JSON.stringify(reopened)}, ${await where()}`);
      // Back only from the sheet's own entry: from anywhere else it could
      // leave the app and end the run.
      if (reopened && (await page.evaluate('history.state?.sheet === true'))) {
        await back();
        const closed = await until(noDialogOpen, 5000);
        check('one Back closes it, still on Records', closed && (await page.evaluate('location.hash')) === '#activity' && (await historyIndex()) === overviewIndex + 1, await where());
        await back();
        await until(heading('Home'), 5000);
        check('the next Back returns to Home', (await page.evaluate('location.hash')) === '' && (await historyIndex()) === overviewIndex, await where());
      } else if (reopened) check('the reopened sheet has its own history entry', false, await where());
      if ((await page.evaluate('location.hash')) === '#activity') {
        await page.click(`${TABS} a[href="/"]`);
        await until(heading('Home'), 5000);
      }
      await until(noDialogOpen, 5000);

      // From Records, Home tab and Record in the same instant, like two
      // quick taps landing before the screen has redrawn.
      await page.click(`${TABS} a[href="#activity"]`);
      await until(heading('Records'), 5000);
      await page.evaluate(`(() => {
        document.querySelector(${JSON.stringify(`${TABS} a[href="/"]`)}).click();
        document.querySelector('button.record-entry').click();
      })()`);
      await page.sleep(1500);
      const opened = await page.evaluate(SHEET_TITLE);
      check('Record tapped just after Home tab opens the sheet, and it stays open', opened === 'Record a sale', `open sheet: ${JSON.stringify(opened)}, ${await where()}`);
      if (opened && (await page.evaluate('history.state?.sheet === true'))) {
        await back();
        const closed = await until(noDialogOpen, 5000);
        await until(heading('Home'), 5000);
        // The entry Records was opened from, so a second Back would leave
        // the app just as it would have before Records was opened.
        check('one Back closes it, on Home, at the entry Records was opened from', closed && (await page.evaluate('location.hash')) === '' && (await historyIndex()) === overviewIndex, await where());
      } else if (opened) check('that sheet has its own history entry', false, await where());
      if ((await page.evaluate('location.hash')) === '#activity') {
        await page.click(`${TABS} a[href="/"]`);
        await until(heading('Home'), 5000);
      }
      for (let i = 0; i < 3 && !(await page.evaluate(noDialogOpen)); i++) {
        await page.press('Escape');
        await until(noDialogOpen, 3000);
      }
    } finally {
      await page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    }
    check('the tab bar is usable after the races', await tabBarUsable());

    check('the toast region is ready', await exists('[role="status"]'));

    // The bottom bar: flat and full width on the screen's bottom edge, in
    // the page colour, with two links and nothing else. A zero-height marker
    // (.scroll-edge-fade) sits on its top edge, where the bar covers the
    // page. It never takes a tap.
    const barShape = await page.evaluate(`(() => {
      const nav = document.querySelector(${JSON.stringify(TABS)});
      const marker = document.querySelector('.scroll-edge-fade');
      if (!nav || !marker) return null;
      const n = nav.getBoundingClientRect();
      const m = marker.getBoundingClientRect();
      const links = [...nav.querySelectorAll('a')];
      return {
        bottom: Math.round(innerHeight - n.bottom),
        fullWidth: Math.round(n.width) === document.documentElement.clientWidth,
        ground: getComputedStyle(nav).backgroundColor === getComputedStyle(document.body).backgroundColor,
        links: links.map((link) => link.textContent.trim()).join(' '),
        small: links.filter((link) => { const box = link.getBoundingClientRect(); return box.width < 44 || box.height < 44 || box.top < n.top; }).length,
        weights: links.map((link) => getComputedStyle(link.querySelector('span')).fontWeight).join(' '),
        buttons: nav.querySelectorAll('button').length,
        markerAtBar: Math.abs(m.top - n.top) <= 1,
        markerTaps: getComputedStyle(marker).pointerEvents,
        markerHeight: m.height,
      };
    })()`);
    check(
      'a flat full-width bar sits on the bottom edge in the page colour, with just Home and Records in it and the clearance line on its top edge',
      !!barShape && barShape.bottom === 0 && barShape.fullWidth && barShape.ground && barShape.links === 'Home Records' && barShape.small === 0 && barShape.buttons === 0 && barShape.markerAtBar && barShape.markerTaps === 'none' && barShape.markerHeight === 0,
      JSON.stringify(barShape),
    );
    check('and the tab you\'re on is in the heavy weight', barShape?.weights === '900 700', barShape?.weights);

    // The page's scrollbar is coloured from the palette, so its thumb must
    // stand out 3:1 from the page in both themes. (A sheet's and the chart
    // table's are checked where those are open.)
    const pageThumb = await thumbContrast('document.documentElement');
    check('the page\'s scrollbar thumb stands out 3:1 or more from the page, in light and dark mode', thumbClear(pageThumb), JSON.stringify(pageThumb));

    // Keyboard focus never lands under those bars. Tab scrolls each newly
    // focused control into view against the window, and the browser can't
    // see the fixed bars over the page: near the end of Records' list the
    // next row stopped in the strip under the fade and the tab bar, its ring
    // hidden, and on the way back up with Shift+Tab rows stopped under the
    // compact title bar. Walked down and back up Records (to Show more) and
    // Home, in a desktop window and on a phone, and Home
    // again with 200% text, where its left column is taller than the window
    // and held in place: going back up into it, the browser's own scroll
    // left a Record button under the compact bar, because it scrolls as if
    // the column moved with the page.
    const SEARCH_FIELD = `document.querySelector('input[type="search"]')`;
    // Home's first stop in page order. A radio is a stop only when
    // it's the chosen one.
    const FIRST_STOP = `[...document.querySelectorAll('main button, main a[href], main input')].find((el) => (el.type !== 'radio' || el.checked) && el.getClientRects().length > 0)`;
    const hiddenStops = (walk) => walk.stops.filter((stop) => stop.hidden);
    const walkDetail = (walk) => `${walk.stops.length} stops, ended at ${walk.end ?? 'the step limit'}${hiddenStops(walk).length ? `; ${hiddenStops(walk).length} hidden, first ${JSON.stringify(hiddenStops(walk).slice(0, 2))}` : ''}`;
    const toTop = () => page.evaluate(`window.scrollTo({ top: 0, behavior: 'instant' })`);
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      const size = `${width}×${height}`;
      await page.setViewport(width, height);
      await page.click(`${TABS} a[href="#activity"]`);
      await until(`${heading('Records')} && document.querySelectorAll('.activity-row').length >= 30`);
      await toTop();
      const down = await focusWalk(SEARCH_FIELD);
      check(
        `at ${size}, Tab down Records to Show more keeps every focus ring clear of the fade and the tab bar`,
        down.end === 'tab bar' && down.stops.at(-1)?.name === 'Show more' && hiddenStops(down).length === 0,
        walkDetail(down),
      );
      const up = await focusWalk(SEARCH_FIELD, { back: true });
      check('and Shift+Tab back up to the search field keeps every ring clear of the compact title bar too', up.end === 'start' && hiddenStops(up).length === 0, walkDetail(up));
      await page.click(`${TABS} a[href="/"]`);
      await until(`${heading('Home')} && !!document.querySelector('.hero-amount')`);
      await toTop();
      const overviewDown = await focusWalk(FIRST_STOP);
      check(`at ${size}, Tab down Home keeps every ring clear of the fade and the tab bar`, overviewDown.end === 'tab bar' && hiddenStops(overviewDown).length === 0, walkDetail(overviewDown));
      const overviewUp = await focusWalk(FIRST_STOP, { back: true });
      check('and Shift+Tab back up keeps every ring clear of the compact title bar too', overviewUp.end === 'start' && hiddenStops(overviewUp).length === 0, walkDetail(overviewUp));
      if (width === 1280) {
        await page.evaluate(`document.documentElement.style.fontSize = '200%'`);
        await page.sleep(300);
        await toTop();
        const large = await focusWalk(FIRST_STOP);
        check('with 200% text too, Tab down Home keeps every ring clear of the fade and the tab bar', large.end === 'tab bar' && hiddenStops(large).length === 0, walkDetail(large));
        const largeUp = await focusWalk(FIRST_STOP, { back: true });
        check('and Shift+Tab back up, into the held left column, keeps every ring clear of the compact title bar too', largeUp.end === 'start' && hiddenStops(largeUp).length === 0, walkDetail(largeUp));
        await page.evaluate(`document.documentElement.style.fontSize = ''`);
        await page.sleep(300);
      }
    }
    await page.evaluate(`document.activeElement?.blur()`);
    await toTop();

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
    const showingTabs = resume.frames.filter((frame) => frame.tabs || frame.h1 === 'Home').length;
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
    check('Retry once the signal is back loads Home', await until(`!!document.querySelector(${JSON.stringify(TABS)}) && ${heading('Home')}`, 5000), await text('h1'));

    // The installed-app files. The manifest's colours match the new light
    // theme, it offers a maskable icon (so Android doesn't crop the egg), and
    // every icon file it names, plus the iOS one, is really served as a PNG.
    const manifest = await page.evaluate(`fetch('/manifest.webmanifest').then((r) => r.json())`);
    check('the manifest theme_color is #FFFFFF', manifest.theme_color === '#FFFFFF', manifest.theme_color);
    check('the manifest background_color is #FFFFFF', manifest.background_color === '#FFFFFF', manifest.background_color);
    check('the manifest has a maskable icon', manifest.icons.some((icon) => icon.purpose === 'maskable'));
    for (const url of [...manifest.icons.map((icon) => icon.src), '/apple-touch-icon.png']) {
      const res = await page.evaluate(`fetch(${JSON.stringify(url)}).then((r) => ({ status: r.status, type: r.headers.get('content-type') }))`);
      check(`${url} is served as a PNG`, res.status === 200 && res.type === 'image/png', `${res.status} ${res.type}`);
    }
  },

  // The top of Home: period switch and stepper, the result, the Record buttons,
  // then the states around them. Expected figures come from the same lib
  // functions the client uses, applied to the ledger as the client maps it.
  async overview() {
    const L = await ledger();
    const month = today.slice(0, 7);
    const s = periodSummary(L, 'monthly', month);
    const hero = '.hero-amount';
    const fontOf = (selector) => page.evaluate(`parseFloat(getComputedStyle(document.querySelector(${JSON.stringify(selector)})).fontSize)`);

    // A paragraph as a screen reader hears it: without its hidden pieces.
    const spoken = (selector) => page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}).cloneNode(true); el.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove()); return el.textContent.replace(/\\s+/g, ' ').trim(); })()`);
    const sentenceFor = (summary, phrase) => { const s = resultSentence(summary.net, phrase); return `${s.before} ${formatCurrency(s.value)} ${s.after}`; };

    check('Month is selected on every launch', await exists('input[name="granularity"][value="monthly"]:checked'));
    const periodsOnMonth = await segmentsOf('granularity');
    check('the chosen period, Month, is the one label drawn heavy; the others are lighter', choiceShows(periodsOnMonth, 'monthly'), segmentsDetail(periodsOnMonth));
    check('the stepper names the month', (await text('.balance-period')) === periodName('monthly', month, today), await text('.balance-period'));
    check("the result reads as one sentence with the month's profit in it", (await spoken('.result-sentence')) === sentenceFor(s, 'this month'), `${await spoken('.result-sentence')} vs ${sentenceFor(s, 'this month')}`);
    check('the hero is 54px on a 390px screen', (await fontOf(hero)) === 54, `${await fontOf(hero)}px`);
    // The hero is really drawn in Nunito, its ₱ too (₱ lives in the second
    // font file). Asked of the browser itself, not of the CSS.
    await page.send('DOM.enable');
    await page.send('CSS.enable');
    const { root } = await page.send('DOM.getDocument');
    const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector: hero });
    const { fonts } = await page.send('CSS.getPlatformFontsForNode', { nodeId });
    check('the hero is drawn in Nunito alone, ₱ included', fonts.length > 0 && fonts.every((f) => f.isCustomFont && f.familyName.startsWith('Nunito')), JSON.stringify(fonts));
    // Extra letter-spacing stands in for a font that arrives late: the text
    // gets wider while its box stays the same, which a ResizeObserver misses.
    // (The size is what's compared: the spacing itself doesn't shrink.)
    await page.setViewport(320, 640);
    await page.sleep(300);
    const refit = await page.evaluate(`(async () => {
      const el = document.querySelector('.hero-amount');
      const now = () => ({ size: parseFloat(getComputedStyle(el).fontSize), over: el.scrollWidth - el.clientWidth });
      const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      el.style.letterSpacing = '12px';
      await frames();
      const before = now();
      document.fonts.dispatchEvent(new Event('loadingdone'));
      await frames();
      const after = now();
      el.style.letterSpacing = '';
      document.fonts.dispatchEvent(new Event('loadingdone'));
      await frames();
      return { before, after };
    })()`);
    check('the hero is sized again when a font finishes loading', refit.before.over > 0 && refit.after.size < refit.before.size, JSON.stringify(refit));
    await page.setViewport(390, 844);
    await page.sleep(300);
    // Proportional figures on screen and in the hidden copies its size is
    // judged on, whose every digit is the font's widest: the widest of the
    // hidden row of ten digits after them.
    const figures = await page.evaluate(`(() => {
      const el = document.querySelector('.hero-amount');
      const [shown, final, start, digits] = el.querySelectorAll(':scope > span[aria-hidden="true"]');
      const widths = [...digits.children].map((d) => d.getBoundingClientRect().width);
      return {
        variants: [shown, final, start, digits].map((s) => getComputedStyle(s).fontVariantNumeric),
        row: digits.textContent,
        widest: digits.children[widths.indexOf(Math.max(...widths))].textContent,
        copies: [final, start].map((c) => [...new Set(c.textContent.replace(/\\D/g, ''))].join('')),
      };
    })()`);
    check(
      'the hero uses proportional figures, judged on copies whose every digit is the widest',
      figures.variants.every((v) => v === 'proportional-nums') && figures.row === '0123456789' && figures.copies.every((d) => d === figures.widest),
      JSON.stringify(figures),
    );
    // Samples the hero on every frame while `action` runs and its roll
    // settles: its size, how far it reaches past its box, and its text.
    // Sampling starts only once the figure is at rest (it reads the same as
    // the screen-reader text): on a busy machine the previous step's roll
    // can still be running, and its frames, at that figure's size, aren't
    // part of this roll. It ends once the figure is at rest again.
    const atRest = `(() => {
      const el = document.querySelector('.hero-amount');
      return el.querySelector(':scope > span[aria-hidden="true"]').textContent === el.querySelector('.sr-only').textContent;
    })()`;
    async function sampleRoll(action) {
      await until(atRest);
      await page.evaluate(`(() => {
        const el = document.querySelector('.hero-amount');
        const shown = el.querySelector(':scope > span[aria-hidden="true"]');
        window.__roll = [];
        window.__rolling = true;
        const tick = () => {
          window.__roll.push({ size: getComputedStyle(el).fontSize, over: el.scrollWidth - el.clientWidth, text: shown.textContent });
          if (window.__rolling) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      })()`);
      await action();
      await page.sleep(600);
      await until(atRest);
      const frames = await page.evaluate('(window.__rolling = false, window.__roll)');
      const moved = frames.findIndex((f) => f.text !== frames[0].text);
      const rolling = moved === -1 ? [] : frames.slice(moved);
      return {
        from: frames[0]?.text,
        frames: frames.length,
        changed: new Set(rolling.map((f) => f.text)).size,
        sizes: [...new Set(rolling.map((f) => f.size))],
        worst: Math.max(...frames.map((f) => f.over)),
      };
    }
    // What the old tabs showed, each at its new home: sales and expenses in
    // two boxes under the result, the harvest in the details.
    const boxes = await page.evaluate(`[...document.querySelectorAll('.balance-card .stat-box')].map((el) => [el.querySelector('dt').textContent.trim(), el.querySelector('dd').textContent.trim()])`);
    const boxesWanted = [['Paid sales', formatCurrency(s.revenue)], ['Expenses', formatCurrency(s.costs)]];
    check('two boxes show the paid sales and the expenses', JSON.stringify(boxes) === JSON.stringify(boxesWanted), `${JSON.stringify(boxes)} vs ${JSON.stringify(boxesWanted)}`);
    const { harvested, rejected } = harvestTotals(periodEntries(L, 'monthly', month).harvests);
    const harvestRow = await page.evaluate(`(() => {
      const row = [...document.querySelectorAll('section.details li')].find((li) => li.querySelector('.list-row-label')?.textContent.trim() === 'Eggs harvested');
      return row ? row.textContent.replace(/\\s+/g, ' ').trim() : null;
    })()`);
    check('the details show the eggs harvested, with the rejected under it', harvestRow === `Eggs harvested${formatEggs(harvested)}${formatCount(rejected)} rejected`, String(harvestRow));
    const change = changeText(changeFor(L, 'monthly', month, today), resultSentence(s.net, '').made);
    check('the line under it says how the month compares', (await text('.change-pill')) === change.text, `${await text('.change-pill')} vs ${change.text}`);
    check('in words plain enough to be read out as they are, with no hidden copy', !(await exists('.change-pill .sr-only')));
    // The arrow is a hidden line icon (lucide's arrow-up or arrow-down), not a
    // typed ▲ or ▼, and it points the way the period moved.
    const arrow = await page.evaluate(`[...document.querySelectorAll('.change-pill svg')].map((el) => ({ name: el.getAttribute('class'), hidden: el.getAttribute('aria-hidden') }))`);
    check(
      'the pill\'s arrow is a hidden line icon pointing the way the month moved',
      (change.direction ? arrow.length === 1 && arrow[0].name.includes(`lucide-arrow-${change.direction}`) && arrow[0].hidden === 'true' : arrow.length === 0) && !/[▲▼]/.test(await text('.change-pill')),
      `${change.direction}: ${JSON.stringify(arrow)}`,
    );
    await shot('05-overview-top');

    // Week: the card follows the period control.
    await page.click({ text: 'Week' });
    await page.sleep(400);
    const periodsOnWeek = await segmentsOf('granularity');
    check(
      'choosing Week moves the heavy weight to Week, and no segment moves or changes size',
      choiceShows(periodsOnWeek, 'weekly') && unmoved(periodsOnMonth, periodsOnWeek),
      `${segmentsDetail(periodsOnMonth)} → ${segmentsDetail(periodsOnWeek)}`,
    );
    const week = periodSummary(L, 'weekly', getPeriodDefaultValue('weekly'));
    check('Week names the period This week', (await text('.balance-period')) === 'This week', await text('.balance-period'));
    check("and the sentence says how the week went", (await spoken('.result-sentence')) === sentenceFor(week, 'this week'), `${await spoken('.result-sentence')} vs ${sentenceFor(week, 'this week')}`);

    // A losing day: the words change, there's no minus sign, and the figure
    // never rolls across from a profit. The mock buys feed every week, so one
    // of the last 14 days is a loss; the day after the latest one never is.
    await page.click({ text: 'Day' });
    await page.sleep(400);
    const dayNet = (d) => periodSummary(L, 'daily', d).net;
    const losing = Array.from({ length: 14 }, (_, i) => addDays(today, -1 - i)).find((d) => dayNet(d) < 0);
    let roll = null;
    for (let d = today; losing && d > losing; d = addDays(d, -1)) roll = await sampleRoll(() => page.click('button[aria-label="Previous day"]'));
    const lossText = await spoken('.result-sentence');
    check('a losing day reads You lost, with no minus sign', !!losing && lossText.startsWith('You lost ₱') && lossText === sentenceFor(periodSummary(L, 'daily', losing), periodPhrase('daily', losing, today)), lossText);
    check('the figure never rolls between a profit and a loss', roll?.changed === 1, JSON.stringify(roll));
    await page.click({ text: 'Month' });
    await page.sleep(400);

    // Review Focus 3: the longest period name, on the smallest phone and
    // with large text, wraps between the arrows.
    const stepperHolds = () => page.evaluate(`(() => {
      const name = document.querySelector('.balance-period');
      const was = name.textContent;
      name.textContent = 'Dec 29, 2025–Jan 4, 2026';
      const [prev, next] = [...document.querySelectorAll('button[aria-label^="Previous "], button[aria-label^="Next "]')].map((b) => b.getBoundingClientRect());
      const box = name.getBoundingClientRect();
      const ok = prev.left >= 0 && next.right <= document.documentElement.clientWidth && box.left >= prev.right - 0.5 && box.right <= next.left + 0.5 && name.scrollWidth <= name.clientWidth;
      name.textContent = was;
      return ok;
    })()`);

    // The three Record buttons: exact words, a big target each, side by side
    // down to the smallest phone, and none of them cut off or overlapping.
    const recordButtons = () => page.evaluate(`[...document.querySelectorAll('button.record-button')].map((el) => { const r = el.getBoundingClientRect(); return { kind: el.dataset.kind, label: el.textContent.trim(), left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), cut: el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight }; })`);
    const labels = 'Record a sale | Record an expense | Record a harvest';
    for (const width of [390, 360, 320]) {
      await page.setViewport(width, 844);
      await page.sleep(250);
      const buttons = await recordButtons();
      check(
        `at ${width}px the three Record buttons sit side by side, each at least 100px tall`,
        buttons.map((b) => b.label).join(' | ') === labels && buttons.every((b, i) => b.bottom - b.top >= 100 && b.top === buttons[0].top && !b.cut && (i === 0 || b.left >= buttons[i - 1].right)),
        JSON.stringify(buttons),
      );
    }
    await page.setViewport(390, 844);
    await page.sleep(250);
    // The unpaid row says how many sales are owed and how much, all-time.
    const owed = unpaidSummary(L.sales);
    const unpaidWords = `${owed.count} ${owed.count === 1 ? 'sale' : 'sales'} not paid yet (utang)`;
    const unpaidRow = await page.evaluate(`document.querySelector('.unpaid-row')?.innerText.replace(/\\s+/g, ' ').trim() ?? null`);
    check('the unpaid row says how many sales are owed, and the total', owed.count > 0 && unpaidRow === `${unpaidWords} ${formatCurrency(owed.total)}`, `${unpaidRow} vs ${unpaidWords} ${formatCurrency(owed.total)}`);
    // Review Focus 5: a big total wraps, and never gets cut off.
    const bigUnpaid = () => page.evaluate(`(() => {
      const row = document.querySelector('.unpaid-row');
      const amount = row.querySelector('.unpaid-amount');
      const was = amount.textContent;
      amount.textContent = '₱12,345,678.90';
      const root = document.documentElement;
      const box = amount.getBoundingClientRect();
      const inside = row.getBoundingClientRect();
      const result = { row: row.scrollWidth - row.clientWidth, page: root.scrollWidth - root.clientWidth, inside: box.left >= inside.left && box.right <= inside.right };
      amount.textContent = was;
      return result;
    })()`);
    const holds = (m) => m.row <= 0 && m.page <= 0 && m.inside;
    // Final review: a keyboard user's Tab stop in a radio group is the chosen
    // radio, so the chosen (ink) chip's focus ring must stand out from the
    // ink, 3:1 or more, in light and dark mode. Lands on that radio by
    // keyboard (one stop back with Shift+Tab, then Tab into the group) and
    // measures the ring against what's under it. It never Tabs past the end
    // of the page: focus leaving the page there stops later keys reaching it.
    const chosenChipRing = async (radioName) => {
      const result = {};
      for (const colorScheme of ['light', 'dark']) {
        await page.setMedia({ colorScheme });
        await page.sleep(200);
        await page.evaluate(`document.querySelector('input[name=${JSON.stringify(radioName)}]:checked').focus()`);
        await page.press('Tab', { shift: true });
        await page.press('Tab');
        const found = await page.evaluate(`document.activeElement?.name === ${JSON.stringify(radioName)} && document.activeElement.checked`);
        result[colorScheme] = found ? await page.evaluate(`(() => {
          const radio = document.activeElement;
          const chip = radio.closest('label');
          const thumb = chip.querySelector('[data-thumb]');
          const parse = (c) => c.match(/[0-9.]+/g).slice(0, 3).map(Number);
          const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
          const ring = getComputedStyle(chip).outlineColor;
          const ground = getComputedStyle(thumb || chip).backgroundColor;
          const [hi, lo] = [lum(parse(ring)), lum(parse(ground))].sort((x, y) => y - x);
          return { focusVisible: radio.matches(':focus-visible'), ring, ground, ratio: Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 };
        })()`) : null;
      }
      await page.setMedia({ colorScheme: 'light' });
      await page.sleep(200);
      return result;
    };
    const ringClear = (result) => ['light', 'dark'].every((theme) => result[theme]?.focusVisible && result[theme].ratio >= 3);
    const periodRing = await chosenChipRing('granularity');
    check('the chosen period shows its keyboard focus ring 3:1 or more against its fill, in light and dark mode', ringClear(periodRing), JSON.stringify(periodRing));
    // Where the old list icons led: the filters at the top of Records.
    await page.click(`${TABS} a[href="#activity"]`);
    await until(heading('Records'));
    const all = activityEntries(L);
    for (const filter of ['sales', 'expenses', 'harvests', 'all']) {
      await page.click(`label:has(input[name="activity-filter"][value="${filter}"])`);
      const wanted = Math.min(30, filterActivity(all, { filter, query: '' }).length);
      check(`from Home, Records' ${filter} filter shows its first page (${wanted} rows)`, wanted > 0 && (await until(`document.querySelectorAll('.activity-row').length === ${wanted}`)), String(await page.evaluate(`document.querySelectorAll('.activity-row').length`)));
      if (filter === 'sales') {
        const filterRing = await chosenChipRing('activity-filter');
        check('the chosen Records filter chip shows its keyboard focus ring 3:1 or more against its fill, in light and dark mode', ringClear(filterRing), JSON.stringify(filterRing));
      }
    }
    await page.click(`${TABS} a[href="/"]`);
    await until(heading('Home'));
    // With large text three buttons no longer fit across, so they stack.
    await page.evaluate(`document.documentElement.style.fontSize = '200%'`);
    await page.sleep(300);
    const stacked = await recordButtons();
    const tooWide = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
    check('at 200% text on a phone the Record buttons stack full width, and the page stays as wide as the screen', stacked.length === 3 && stacked.every((b, i) => !b.cut && b.left === stacked[0].left && b.right === stacked[0].right && (i === 0 || b.top >= stacked[i - 1].bottom)) && tooWide <= 0, JSON.stringify({ tooWide, stacked }));
    const bigUnpaidLarge = await bigUnpaid();
    check('at 200% text a ₱12,345,678.90 unpaid total is never cut off', holds(bigUnpaidLarge), JSON.stringify(bigUnpaidLarge));
    // Finish review: at 200% text the account button stays beside the title
    // (it's a fixed 44px tap, so it fits), rather than wrapping onto a line of
    // its own and leaving an empty band above the tabs.
    const titleRow = await page.evaluate(`(() => { const h = document.querySelector('h1').getBoundingClientRect(); const b = document.querySelector('button[aria-label="Account"]').getBoundingClientRect(); return { h1: [Math.round(h.top), Math.round(h.bottom)], button: [Math.round(b.top), Math.round(b.bottom)] }; })()`);
    check('at 200% text on a phone the account button stays on the title row', titleRow.button[0] < titleRow.h1[1] && titleRow.button[1] > titleRow.h1[0], JSON.stringify(titleRow));
    // The change line keeps its 1rem corners when it wraps, and the arrow
    // sits by the first line rather than floating between lines.
    const pill = await page.evaluate(`(() => {
      const el = document.querySelector('.change-pill');
      if (!el) return null;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const first = document.createRange();
      first.selectNodeContents(walker.nextNode());
      const lines = [...first.getClientRects()];
      const line = lines[0];
      const svg = el.querySelector('svg');
      const arrow = svg ? svg.getBoundingClientRect() : null;
      return {
        lines: lines.length,
        radius: parseFloat(getComputedStyle(el).borderTopLeftRadius),
        card: parseFloat(getComputedStyle(document.documentElement).fontSize),
        arrowOff: arrow ? Math.round(Math.abs((arrow.top + arrow.bottom) / 2 - (line.top + line.bottom) / 2)) : 0,
      };
    })()`);
    check('at 200% text the period\'s name stays between its arrows', await stepperHolds());
    const boxRects = await page.evaluate(`[...document.querySelectorAll('.stat-box')].map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, cut: el.scrollWidth > el.clientWidth }; })`);
    check('at 200% text the two boxes stack rather than overlap, and cut nothing off', boxRects.length === 2 && boxRects[1].top >= boxRects[0].bottom && boxRects.every((b) => !b.cut), JSON.stringify(boxRects));
    check('at 200% text the change line wraps with 1rem corners and the arrow by its first line', pill?.lines > 1 && pill.radius === pill.card && pill.arrowOff <= 4, JSON.stringify(pill));
    await page.evaluate(`document.documentElement.style.fontSize = ''`);
    await page.sleep(300);
    const bar = await page.evaluate(`(() => { const r = document.querySelector('input[name="granularity"]').closest('label').getBoundingClientRect(); return Math.round(r.height); })()`);
    check('the period switch is at least 44px tall', bar >= 44, `${bar}px`);
    // The chosen period is ink with white text, and on a phone the switch
    // and the stepper sit above the sentence they scope.
    const chip = await page.evaluate(`(() => {
      const label = document.querySelector('input[name="granularity"]:checked').closest('label');
      const thumb = label.querySelector('[data-thumb]');
      return {
        fill: thumb && getComputedStyle(thumb).backgroundColor,
        text: getComputedStyle(label.lastElementChild).color,
        above: label.getBoundingClientRect().bottom <= document.querySelector('.balance-period').getBoundingClientRect().top && document.querySelector('.balance-period').getBoundingClientRect().bottom <= document.querySelector('.result-sentence').getBoundingClientRect().top,
      };
    })()`);
    check('the chosen period is an ink pill with white text', chip.fill === 'rgb(25, 25, 25)' && chip.text === 'rgb(255, 255, 255)', JSON.stringify(chip));
    check('on a phone the period switch, then the stepper, sit above the sentence', chip.above, JSON.stringify(chip));

    // Review Focus 1: the figure never clips, down to the smallest phone.
    await page.setViewport(320, 640);
    await page.sleep(200);
    const fits = () => page.evaluate(`(() => {
      const el = document.querySelector('.hero-amount');
      const root = document.documentElement;
      return { hero: el.scrollWidth <= el.clientWidth, page: root.scrollWidth <= root.clientWidth, size: parseFloat(getComputedStyle(el).fontSize) };
    })()`);
    check('at 320px the longest period name wraps between its arrows', await stepperHolds());
    const bigUnpaidSmall = await bigUnpaid();
    check('at 320px a ₱12,345,678.90 unpaid total is never cut off', holds(bigUnpaidSmall), JSON.stringify(bigUnpaidSmall));
    for (const name of ['Day', 'Week', 'Month', 'Year']) {
      // Every frame of the roll stays inside the card, at one size: the one
      // the new figure gets, so nothing changes size when the roll ends.
      const roll = await sampleRoll(() => page.click({ text: name }));
      check(`at 320px the roll to ${name} stays inside the card, at one size`, roll.worst <= 0 && roll.sizes.length <= 1, JSON.stringify(roll));
      const fit = await fits();
      check(`at 320px the ${name} figure fits, and so does the page`, fit.hero && fit.page, `${fit.size}px`);
    }
    await shot('06-overview-320');
    await withMock({ days: 0 }, async () => {
      const res = await page.evaluate(`fetch(${JSON.stringify(`${mock.url}/api/sales`)}, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eggSize: 'Large', quantity: 3000000000, pricePerEgg: 33.333, totalPrice: 99999000000, date: ${JSON.stringify(today)}, status: 'paid' }) }).then((r) => r.status)`);
      check('the huge test sale was saved', res === 201, String(res));
      await page.goto(`${mock.url}/`);
      await page.waitFor(TABS);
      await page.click({ text: 'Year' });
      await page.sleep(400);
      const fit = await fits();
      check('a ₱99,999,000,000.00 profit shows in full', (await text(hero)).includes('₱99,999,000,000.00'), await text(hero));
      check('and it fits by shrinking below 36px', fit.hero && fit.page && fit.size < 36, `${fit.size}px`);
      await shot('07-overview-huge');
      // A second huge sale, 8 days ago: in the year but never today, so the
      // year has a digit more than the day. Rolling down from it, the first
      // frames would be too wide for the size the day's figure gets, so the
      // day's figure has to arrive without them; rolling back up fits.
      const res2 = await page.evaluate(`fetch(${JSON.stringify(`${mock.url}/api/sales`)}, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eggSize: 'Large', quantity: 3000000000, pricePerEgg: 33.333, totalPrice: 99999000000, date: ${JSON.stringify(addDays(today, -8))}, status: 'paid' }) }).then((r) => r.status)`);
      check('a second huge sale, 8 days ago, was saved', res2 === 201, String(res2));
      await page.goto(`${mock.url}/`);
      await page.waitFor(TABS);
      await page.click({ text: 'Year' });
      await page.sleep(400);
      const down = await sampleRoll(() => page.click({ text: 'Day' }));
      check('from the huge year down to the day, no frame reaches past the card', down.worst <= 0 && down.sizes.length <= 1, JSON.stringify(down));
      const up = await sampleRoll(() => page.click({ text: 'Year' }));
      check('nor back up to the year', up.worst <= 0 && up.sizes.length <= 1, JSON.stringify(up));
    });
    // A figure of 4s, the widest digit in some fonts: Segoe UI's is a pixel
    // wider at 48px than its tabular digits. Shrunk to fit, it still fits at
    // rest, and so does every frame of the roll up to it from the day.
    await withMock({ days: 0 }, async () => {
      const sale = (totalPrice, date) => page.evaluate(`fetch(${JSON.stringify(`${mock.url}/api/sales`)}, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eggSize: 'Large', quantity: 1000000000, pricePerEgg: 4.44, totalPrice: ${totalPrice}, date: ${JSON.stringify(date)}, status: 'paid' }) }).then((r) => r.status)`);
      const saved = [await sale(4444444444.44, today), await sale(40000000000, addDays(today, -8))];
      check('two test sales making a year of 4s were saved', saved.every((status) => status === 201), saved.join(' '));
      await page.goto(`${mock.url}/`);
      await page.waitFor(TABS);
      await page.click({ text: 'Day' });
      await page.sleep(400);
      const day = await fits();
      check('a day of 4s (₱4,444,444,444.44) fits at rest', day.hero && day.page && (await text(hero)).includes('₱4,444,444,444.44'), `${day.size}px ${await text(hero)}`);
      const up = await sampleRoll(() => page.click({ text: 'Year' }));
      check('the roll up to a year of 4s stays inside the card, at one size', up.worst <= 0 && up.sizes.length <= 1 && up.changed > 1, JSON.stringify(up));
      const year = await fits();
      check('and the year of 4s (₱44,444,444,444.44) fits at rest', year.hero && year.page && (await text(hero)).includes('₱44,444,444,444.44'), `${year.size}px ${await text(hero)}`);
    });
    await page.setViewport(390, 844);

    // The ledger can't load at all: the whole screen is the error.
    await page.blockUrls(['*/api/ledger*']);
    await page.goto(`${mock.url}/`);
    check('a ledger that cannot load shows the full-screen error', await until(heading("Couldn't load the ledger"), 8000), await text('h1'));
    // Under the heading, the cause and the way out, not the heading again.
    const errorBody = await text('[role="alert"] p');
    check('its message says why and what to do', errorBody === "Your records are kept online and didn't come through this time. Check your connection, then retry.", errorBody);
    await page.blockUrls([]);
    await page.click({ text: 'Retry' });
    check('Retry once it can load shows Home', await until(`!!document.querySelector('.hero-amount')`, 5000));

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

  // The rest of Home: the profit chart (bars, selecting, keys, the
  // table, the mouse popover), the details list, the two breakdowns, the
  // empty ledger and the two-column layout. Expected figures come from the
  // lib functions the client uses, as in `overview`. Starts on Month with
  // the current month selected, which is where `overview` leaves the app.
  async chart() {
    const L = await ledger();
    const month = today.slice(0, 7);
    const first = firstPeriodValue(L, 'monthly', month);
    const count = windowCount('monthly', month, first);
    const BARS = 'button[data-period]';
    const PRESSED = `${BARS}[aria-pressed="true"]`;
    const bar = (period) => `${BARS}[data-period="${period}"]`;
    const bars = () => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(BARS)})].map((el) => el.dataset.period)`);
    const pressed = () => page.evaluate(`document.querySelector(${JSON.stringify(PRESSED)})?.dataset.period ?? null`);
    const focused = () => page.evaluate(`document.activeElement?.dataset?.period ?? null`);
    const focusPressed = () => page.evaluate(`document.querySelector(${JSON.stringify(PRESSED)})?.focus()`);
    // How a bar is read out: "November 2026: profit ₱12,300.00", or "loss"
    // below zero. The sign is judged in centavos, as formatCurrency rounds.
    const barName = (g, p) => `${periodLongName(g, p.value)}: ${Math.round(p.net * 100) < 0 ? `loss ${formatCurrency(-p.net)}` : `profit ${formatCurrency(p.net)}`}`;
    const hero = '.hero-amount';

    check('the profit chart is drawn', await exists('svg.profit-chart'));
    // Three months of sample data leave each column wide enough for both.
    const band = await page.evaluate(`(() => { const svg = document.querySelector('svg.profit-chart'); const paths = svg.querySelectorAll('path'); return { band: Math.round(svg.querySelector('rect').getBBox().width), bar: Math.round(paths[paths.length - 1].getBBox().width) }; })()`);
    check("the chosen month's band shows 12px either side of its bar", band.band - band.bar >= 24, JSON.stringify(band));
    const shown = await bars();
    check(`the chart has one bar per month in its window (${count})`, shown.length === count, `${shown.length} bars: ${shown.join(' ')}`);
    const series = periodSeries(L.sales, L.expenses, 'monthly', month, count);
    const pressedName = await page.evaluate(`document.querySelector(${JSON.stringify(PRESSED)})?.getAttribute('aria-label') ?? null`);
    check('the pressed bar is the current month', (await pressed()) === month, String(await pressed()));
    check('the pressed bar is named with its profit or loss', pressedName === barName('monthly', series[series.length - 1]), `${pressedName} vs ${barName('monthly', series[series.length - 1])}`);
    const tabStops = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(BARS)})].filter((el) => el.tabIndex === 0).map((el) => el.dataset.period)`);
    check('only the pressed bar is a tab stop', tabStops.length === 1 && tabStops[0] === month, tabStops.join(' '));
    await page.mouseAway();
    await page.evaluate(`document.querySelector('article.profit-card')?.scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await page.sleep(300); // the compact title bar fades in as the page scrolls
    await shot('09-chart');

    // Tapping a bar selects its period, and the card above follows.
    const firstBar = shown[0];
    await page.click(bar(firstBar));
    await page.sleep(400);
    check('tapping the first bar names its month in the stepper', (await text('.balance-period')) === periodName('monthly', firstBar, today), await text('.balance-period'));
    const firstNet = formatCurrency(Math.abs(periodSummary(L, 'monthly', firstBar).net));
    check("and the hero shows that month's net", (await text(hero)).includes(firstNet), `${await text(hero)} vs ${firstNet}`);
    const prevDisabled = await page.evaluate(`document.querySelector('button[aria-label="Previous month"]')?.getAttribute('aria-disabled') === 'true'`);
    check(`Previous month is ${firstBar === first ? 'unavailable (aria-disabled) at the first month with entries' : 'available before it'}`, prevDisabled === (firstBar === first), String(prevDisabled));

    // The keys move the selection, and focus goes with it.
    await focusPressed();
    await page.press('ArrowRight');
    await page.sleep(300);
    const next = stepPeriod('monthly', firstBar, 1);
    check('ArrowRight presses the next month', (await pressed()) === next, String(await pressed()));
    check('and focus follows it', (await focused()) === next, String(await focused()));
    await page.press('End');
    await page.sleep(300);
    check('End presses the current month again', (await pressed()) === month, String(await pressed()));
    check('and focus follows it there', (await focused()) === month, String(await focused()));

    // › pressed from the keyboard onto the current month, the end: it stays
    // focused and says it's unavailable, and a further press does nothing.
    // A disabled button drops focus to the page, so the next Tab started
    // again from the top.
    const NEXT = 'button[aria-label="Next month"]';
    await page.click('button[aria-label="Previous month"]');
    await page.sleep(300);
    await page.evaluate(`document.querySelector(${JSON.stringify(NEXT)}).focus()`);
    await page.press('Enter');
    await page.sleep(300);
    const atEnd = await page.evaluate(`(() => {
      const button = document.querySelector(${JSON.stringify(NEXT)});
      return { focused: document.activeElement === button ? 'Next month' : document.activeElement === document.body ? 'the page' : document.activeElement?.tagName, unavailable: button.getAttribute('aria-disabled'), opacity: getComputedStyle(button).opacity };
    })()`);
    check('› pressed onto the current month keeps focus, and says it\'s unavailable, drawn at 30%', (await pressed()) === month && atEnd.focused === 'Next month' && atEnd.unavailable === 'true' && atEnd.opacity === '0.3', JSON.stringify(atEnd));
    await page.press('Enter');
    await page.sleep(300);
    check('and pressing it again there changes nothing', (await pressed()) === month && (await text('.balance-period')) === periodName('monthly', month, today), String(await pressed()));

    // Day: a week of bars; Home jumps to the first day with entries.
    await page.click({ text: 'Day' });
    await page.sleep(400);
    const days = await bars();
    check('Day shows 7 bars', days.length === 7, `${days.length} bars`);
    check('and the arrows are named for days', (await exists('button[aria-label="Previous day"]')) && (await exists('button[aria-label="Next day"]')));
    const firstDay = firstPeriodValue(L, 'daily', today);
    await focusPressed();
    await page.press('Home');
    await page.sleep(400);
    check('Home presses the first day with entries', (await pressed()) === firstDay, `${await pressed()} vs ${firstDay}`);
    check('and focus follows it', (await focused()) === firstDay, String(await focused()));

    // The table holds the same periods, newest first.
    const inWindow = await bars();
    const selectedDay = await pressed();
    await page.click({ text: 'Table' });
    await page.sleep(300);
    // No-break spaces read as plain ones: the table holds each day number
    // to its month with one, so a long week only wraps at its dash.
    const rows = await page.evaluate(`[...document.querySelectorAll('table.profit-table tbody tr')].map((tr) => tr.querySelector('th').textContent.replace(/’/g, "'").replace(/\\u00a0/g, ' ').trim())`);
    const periods = rows.map((row) => row.replace(/\s*\(selected\)$/, ''));
    const expectedRows = [...inWindow].reverse().map((value) => periodShortName('daily', value));
    check('Table shows a row per bar, newest first', JSON.stringify(periods) === JSON.stringify(expectedRows), `${periods.join(' | ')} vs ${expectedRows.join(' | ')}`);
    const marked = rows.filter((row) => row.endsWith('(selected)'));
    check('the selected row says so', marked.length === 1 && marked[0].startsWith(periodShortName('daily', selectedDay)), marked.join(' | '));
    const headings = await page.evaluate(`[...document.querySelectorAll('table.profit-table thead th')].map((th) => th.textContent).join(' | ')`);
    check('its columns are Paid sales, Expenses and Profit', headings === 'Period | Paid sales | Expenses | Profit', headings);
    check('the chart is gone while the table shows', !(await exists('svg.profit-chart')));
    // Huge amounts would scroll the table sideways inside its card, with
    // the scrollbar drawn on the card.
    const tableThumb = await thumbContrast(`document.querySelector('table.profit-table')?.parentElement`);
    check('the table\'s sideways scrollbar thumb stands out 3:1 or more from the card, in light and dark mode', thumbClear(tableThumb), JSON.stringify(tableThumb));
    await shot('10-chart-table');
    await page.click({ text: 'Chart' });
    await page.sleep(300);
    check('Chart brings the bars back', await exists('svg.profit-chart'));

    // A mouse resting on a bar opens its popover; leaving closes it.
    const hovered = inWindow[inWindow.length - 1];
    await page.hover(bar(hovered));
    check('hovering a bar with the mouse opens its popover', await until(`!!document.querySelector('.chart-popover')`, 2000));
    check('the popover names the period', (await text('.chart-popover')).includes(periodShortName('daily', hovered)), `${await text('.chart-popover')} vs ${periodShortName('daily', hovered)}`);
    const popoverNames = await page.evaluate(`[...document.querySelectorAll('.chart-popover .text-label-2')].map((el) => el.textContent).join(' | ')`);
    check('and calls its figures Profit, Paid sales and Expenses', popoverNames === 'Profit | Paid sales | Expenses', popoverNames);
    // A moment to paint: captured straight after the check, the image can
    // still show the frame from before the popover opened.
    await page.sleep(200);
    await shot('11-chart-popover');
    await page.mouseAway();
    check('and it closes when the mouse leaves', await until(`!document.querySelector('.chart-popover')`, 2000));

    // Details, for the current month.
    await page.click({ text: 'Month' });
    await page.sleep(400);
    const s = periodSummary(L, 'monthly', month);
    const detail = (label) => page.evaluate(`(() => {
      const row = [...document.querySelectorAll('section.details li')].find((li) => li.querySelector('.list-row-label')?.textContent.trim() === ${JSON.stringify(label)});
      if (!row) return null;
      return { value: row.querySelector('.list-row-value')?.textContent.trim() ?? null, sub: row.querySelector('.list-row-sub')?.textContent.trim() ?? null };
    })()`);
    const eggs = await detail('Eggs sold');
    const eggsValue = s.eggsSold ? formatEggs(s.eggsSold) : '—';
    const eggsSub = s.eggsSold ? formatTrays(s.eggsSold) : null;
    check('Eggs sold shows the month\'s eggs, with trays under it', eggs?.value === eggsValue && eggs?.sub === eggsSub, `${JSON.stringify(eggs)} vs ${eggsValue} / ${eggsSub}`);
    const allTime = await detail('All-time profit');
    const allTimeValue = formatCurrency(allTimeProfit(L.sales, L.expenses));
    check('All-time profit shows the whole ledger\'s profit', allTime?.value === allTimeValue, `${JSON.stringify(allTime)} vs ${allTimeValue}`);

    // The breakdowns, for last month: a whole month always sits inside the
    // mock's 60 days, so both lists have several rows to put in order.
    const lastMonth = stepPeriod('monthly', month, -1);
    await page.click(bar(lastMonth));
    await page.sleep(400);
    const inLast = periodEntries(L, 'monthly', lastMonth);
    // Only categories with something in them get a row.
    const sizes = breakdown(inLast.sales.filter(isPaid), (sale) => sale.eggSize, (sale) => sale.quantity, EGG_SIZES).filter((row) => row.value > 0);
    const costs = breakdown(inLast.expenses, (expense) => expense.item, expenseTotal).filter((row) => row.value > 0);
    const listRows = (title) => page.evaluate(`(() => {
      const section = [...document.querySelectorAll('section')].find((el) => el.querySelector('h2')?.textContent.trim() === ${JSON.stringify(title)});
      if (!section) return null;
      return [...section.querySelectorAll('li')].map((li) => ({ name: li.querySelector('.breakdown-name')?.textContent.trim() ?? null, value: li.querySelector('.breakdown-value')?.textContent.trim() ?? null }));
    })()`);
    const sizeRows = (await listRows('Sales by size')) ?? [];
    const sizeOrder = sizeRows.map((row) => EGG_SIZES.indexOf(row.name));
    check(
      `the ${sizes.length} size rows follow the size order`,
      JSON.stringify(sizeRows) === JSON.stringify(sizes.map((row) => ({ name: row.name, value: formatEggs(row.value) }))) && sizeOrder.every((n, i) => n >= 0 && (i === 0 || n > sizeOrder[i - 1])),
      sizeRows.map((row) => `${row.name} ${row.value}`).join(' | '),
    );
    const costRows = (await listRows('Expenses by type')) ?? [];
    const amounts = costRows.map((row) => Number((row.value ?? '').replace(/[^\d.]/g, '')));
    check(
      `the ${costs.length} cost rows run largest first`,
      JSON.stringify(costRows) === JSON.stringify(costs.map((row) => ({ name: row.name, value: formatCurrency(row.value) }))) && amounts.every((n, i) => i === 0 || n <= amounts[i - 1]),
      costRows.map((row) => `${row.name} ${row.value}`).join(' | '),
    );
    // Every tile draws its glyph at 20px, the small 28px cost tile included.
    const glyph = await page.evaluate(`(() => {
      const section = [...document.querySelectorAll('section')].find((el) => el.querySelector('h2')?.textContent.trim() === 'Expenses by type');
      const svg = section?.querySelector('li > span[aria-hidden="true"] > svg');
      if (!svg) return null;
      const box = svg.getBoundingClientRect();
      return { tile: Math.round(svg.parentElement.getBoundingClientRect().width), glyph: [Math.round(box.width), Math.round(box.height)] };
    })()`);
    check('the 28px cost tile draws its glyph at 20×20', glyph?.tile === 28 && glyph.glyph[0] === 20 && glyph.glyph[1] === 20, JSON.stringify(glyph));
    // Every list says it's one: WebKit drops the role of a list whose
    // bullets are styled away, and VoiceOver then never says "list, 4 items".
    const overviewLists = await page.evaluate(`[...document.querySelectorAll('ul')].map((ul) => ul.getAttribute('role'))`);
    check('Home\'s lists (its details, both breakdowns, Latest) each say role="list"', overviewLists.length >= 4 && overviewLists.every((role) => role === 'list'), `${overviewLists.length} lists: ${overviewLists.join(', ')}`);
    await page.mouseAway();
    await page.evaluate(`document.querySelector('section.details')?.scrollIntoView({ block: 'start', behavior: 'instant' })`);
    await page.sleep(300);
    await shot('12-details-breakdowns');

    // An empty ledger: zero, where to start, and a chart card that says what
    // it will show instead of drawing a blank plot.
    await withMock({ days: 0 }, async () => {
      const zero = await page.evaluate(`(() => { const el = document.querySelector('.result-sentence').cloneNode(true); el.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove()); return el.textContent.replace(/\\s+/g, ' ').trim(); })()`);
      check('an empty ledger reads You made ₱0.00 profit this month.', zero === 'You made ₱0.00 profit this month.', zero);
      check('and says where to start', (await text('.change-pill')) === 'Nothing recorded yet. Start with a button below.', await text('.balance-card'));
      const card = await text('.balance-card');
      check('nothing on the empty card reads NaN or undefined', !/NaN|undefined/.test(card), card);
      const chartCard = await text('article.profit-card');
      check('the chart says what will show up in it', chartCard === `Profit by month${emptyChartText('monthly')}`, chartCard);
      check('with no bars, no blank plot and no Table button', (await bars()).length === 0 && !(await exists('article.profit-card svg')) && !(await exists('article.profit-card button')));
      const kinds = await page.evaluate(`[...document.querySelectorAll('.record-button')].map((el) => el.dataset.kind).join(' ')`);
      check('the three Record buttons are there, and no unpaid row', kinds === 'sale expense harvest' && !(await exists('.unpaid-row')), kinds);
      await page.mouseAway();
      await shot('13-overview-empty');
    });

    // More than a year of entries fills all twelve months, the most columns a
    // phone ever draws: one letter each there, three on Day's seven. The
    // words must never run into each other, or into the bars beside them.
    await page.setViewport(390, 844);
    await withMock({ days: 400 }, async () => {
      const axis = () => page.evaluate(`(() => {
        const all = [...document.querySelectorAll('svg.profit-chart text')].map((el) => ({ text: el.textContent, end: el.getAttribute('text-anchor') === 'end', size: getComputedStyle(el).fontSize, box: el.getBoundingClientRect() }));
        const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const overlaps = all.flatMap((a, i) => all.slice(i + 1).filter((b) => meet(a.box, b.box)).map((b) => a.text + ' × ' + b.text));
        const columns = [...document.querySelectorAll('button[data-period]')].map((el) => el.getBoundingClientRect());
        const amounts = all.filter((label) => label.end);
        return {
          periods: all.filter((label) => !label.end).map((label) => label.text),
          overlaps,
          sizes: [...new Set(all.map((label) => label.size))].join(' '),
          clear: Math.round((Math.min(...amounts.map((label) => label.box.left)) - Math.max(...columns.map((box) => box.right))) * 10) / 10,
        };
      })()`);
      const months = await axis();
      check('twelve months on a phone take one letter each', months.periods.length === 12 && months.periods.every((label) => label.length === 1), months.periods.join(' '));
      const seen = { Month: months };
      for (const unit of ['Day', 'Week', 'Year']) {
        await page.click({ text: unit });
        await page.sleep(400);
        seen[unit] = await axis();
      }
      check('seven days have room for three', seen.Day.periods.length === 7 && seen.Day.periods.every((label) => /^[A-Z][a-z]{2}$/.test(label)), seen.Day.periods.join(' '));
      for (const [unit, labels] of Object.entries(seen)) {
        check(`on ${unit}, the chart's words are 13px and none touch each other or the bars`, labels.sizes === '13px' && labels.overlaps.length === 0 && labels.clear >= 0, JSON.stringify(labels));
      }
    });

    // Where the period control sits. Under 1100px it spans the column under
    // the title; from 1100px it moves up into the title row, between the
    // title and the account button, and the columns split. JavaScript moves
    // the control and CSS splits the columns, so both sides of 1100px are
    // checked: the two must agree on the same width. The title is measured
    // by its words, not its box, so words spilling out of it would show.
    const periodPlace = () => page.evaluate(`(() => {
      const round = (r) => r && { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) };
      const box = (selector) => round(document.querySelector(selector)?.getBoundingClientRect());
      const h1 = document.querySelector('h1');
      const words = h1 ? document.createRange() : null;
      words?.selectNodeContents(h1);
      const title = round(words?.getBoundingClientRect());
      const period = box('[role="radiogroup"][aria-label="Period"]');
      const account = box('button[aria-label="Account"]');
      const mainEl = document.querySelector('main');
      const main = box('main');
      const inner = Math.round(mainEl.getBoundingClientRect().width - 2 * parseFloat(getComputedStyle(mainEl).paddingLeft));
      const details = box('section.details');
      const card = box('.balance-card');
      const all = !!(title && period && account);
      const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const within = (a) => a.left >= main.left && a.right <= main.right;
      return {
        title, period, account, inner,
        inRow: all && period.left >= title.right && account.left >= period.right && period.top < title.bottom && period.bottom > title.top,
        under: all && period.top >= Math.max(title.bottom, account.bottom) && period.width === inner,
        overlap: all && (meets(title, period) || meets(period, account) || meets(title, account)),
        inside: all && within(title) && within(period) && within(account),
        twoColumns: !!(details && card) && details.left >= card.right,
        tooWide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    })()`);
    const narrow = await periodPlace();
    check('at 390px the period control stays under the title, full width', narrow.under && !narrow.twoColumns, JSON.stringify(narrow));
    await page.setViewport(1099, 800);
    await page.sleep(300);
    const justUnder = await periodPlace();
    check('at 1099px it is still under the title, with one column', justUnder.under && !justUnder.twoColumns, JSON.stringify(justUnder));
    await page.setViewport(1100, 800);
    await page.sleep(300);
    const justOver = await periodPlace();
    check('at 1100px it moves into the title row as the columns split', justOver.inRow && justOver.twoColumns, JSON.stringify(justOver));

    // Wide screens: two columns, with the details beside the card.
    await page.setViewport(1280, 800);
    await page.sleep(300);
    const wide = await page.evaluate(`(() => {
      const details = document.querySelector('section.details')?.getBoundingClientRect();
      const card = document.querySelector('.balance-card')?.getBoundingClientRect();
      const main = document.querySelector('main')?.getBoundingClientRect();
      return details && card && main ? { detailsLeft: Math.round(details.left), cardRight: Math.round(card.right), mainWidth: Math.round(main.width) } : null;
    })()`);
    check('at 1280px the details sit beside the result', !!wide && wide.detailsLeft >= wide.cardRight, JSON.stringify(wide));
    // The columns split even inside the phone-width column, so the width
    // is checked too: a breakpoint-order slip once kept it at 640px.
    check('and Home widens to 1040px for them', wide?.mainWidth === 1040, JSON.stringify(wide));
    await page.mouseAway();
    await shot('14-overview-wide');

    // The title row: the title, the period control (24rem at most, so
    // 384px at this text size), then the account button. The page's order
    // and the Tab key's follow what's seen.
    const titleRow = await periodPlace();
    check('at 1280px the period control sits in the title row, between the title and the account button', titleRow.inRow && !titleRow.overlap, JSON.stringify(titleRow));
    check('capped at 360–400px wide', titleRow.period?.width >= 360 && titleRow.period?.width <= 400, JSON.stringify(titleRow.period));
    const titleOrder = await page.evaluate(`(() => {
      const follows = (a, b) => !!(a && b) && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      const title = document.querySelector('h1');
      const period = document.querySelector('[role="radiogroup"][aria-label="Period"]');
      const account = document.querySelector('button[aria-label="Account"]');
      return follows(title, period) && follows(period, account);
    })()`);
    check('in the page the title comes first, then the period control, then the account button', titleOrder);
    await page.evaluate(`document.querySelector('input[name="granularity"]:checked').focus()`);
    await page.press('Tab');
    const afterPeriod = await page.evaluate(`document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName`);
    check('and Tab goes from the period control to the account button', afterPeriod === 'Account', afterPeriod);
    await page.evaluate(`document.activeElement?.blur()`);

    // The left column (card, actions, chart) stays in view beside the right
    // one as the page scrolls: sticky, never a scroll area of its own. At
    // 1280×800 it fits under the compact title bar, so once scrolled it holds
    // 1rem below that bar, with the chart's bottom clear of the tab bar. In
    // a window too short for it (or with large text) it scrolls on until the
    // chart's end shows above the tab bar's clearance, then holds there.
    // chartEnd counts the chart's month labels as well as its card, and
    // fadeTop is where the fade over the tab bar begins.
    const column = (y) => page.evaluate(`(async () => {
      window.scrollTo({ top: ${y}, behavior: 'instant' });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const col = document.querySelector('.overview-left');
      const style = getComputedStyle(col);
      const chart = [...document.querySelectorAll('article.profit-card, article.profit-card svg text')].map((el) => el.getBoundingClientRect().bottom);
      return {
        y: Math.round(scrollY),
        position: style.position,
        overflow: style.overflowY,
        top: Math.round(col.getBoundingClientRect().top),
        chartBottom: Math.round(document.querySelector('article.profit-card').getBoundingClientRect().bottom),
        chartEnd: Math.round(Math.max(...chart)),
        fadeTop: Math.round(document.querySelector('.scroll-edge-fade').getBoundingClientRect().top),
        barBottom: Math.round(document.querySelector('.compact-bar').getBoundingClientRect().bottom),
        tabsTop: Math.round(document.querySelector(${JSON.stringify(TABS)}).getBoundingClientRect().top),
        // Where page content stops above the bar: the page's scroll
        // padding, which is the bar's clearance.
        clearLine: Math.round(innerHeight - parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)),
      };
    })()`);
    const clearOfTabs = (m) => Math.abs(m.chartBottom - m.clearLine) <= 1;
    const rest = await column(0);
    const held = await column(200);
    const pageEnd = await column(100000);
    // At rest the top of the chart card shows above the bar, the same rule
    // as a phone's first viewport. (The whole chart
    // doesn't fit above the bar before any scrolling; the sticky checks
    // below make sure its end is always reachable.)
    const chartTop = await page.evaluate(`Math.round(document.querySelector('article.profit-card').getBoundingClientRect().top)`);
    check('at 1280×800 at rest the top of the chart card shows above the bar', chartTop < rest.fadeTop, JSON.stringify({ chartTop, fadeTop: rest.fadeTop }));
    check('the left column is sticky, never a scroll area of its own', rest.position === 'sticky' && rest.overflow === 'visible', JSON.stringify(rest));
    // Scrolled, it holds at whichever place applies: 1rem under the compact
    // bar when the column fits the window, or where the chart's end shows
    // just above the tab bar's clearance when it's taller than that.
    const underBar = Math.abs(held.top - (held.barBottom + 16)) <= 1 && held.chartBottom <= held.clearLine;
    check('scrolled, it holds 1rem under the compact bar, or, when taller than the window, with the end of the chart just clear of the tab bar', underBar || clearOfTabs(held), JSON.stringify(held));
    check('and it stays there to the end of the page', pageEnd.y > held.y && pageEnd.top === held.top, JSON.stringify(pageEnd));
    await page.setViewport(1100, 700);
    await page.sleep(300);
    const shortWindow = await column(100000);
    check('in a short window it holds once the chart\'s end shows above the tab bar', shortWindow.position === 'sticky' && clearOfTabs(shortWindow), JSON.stringify(shortWindow));
    await page.setViewport(1280, 800);
    await page.evaluate(`document.documentElement.style.fontSize = '200%'`);
    await page.sleep(300);
    const largeText = await column(100000);
    check('with 200% text it still holds once the chart\'s end shows above the tab bar', largeText.position === 'sticky' && clearOfTabs(largeText), JSON.stringify(largeText));
    // The title row may wrap with large text (the control drops under the
    // title), but nothing in it may overlap or stick out of the page.
    await column(0);
    const largeRow = await periodPlace();
    check('with 200% text the title row wraps rather than overflowing', !largeRow.overlap && largeRow.inside && largeRow.tooWide <= 0, JSON.stringify(largeRow));
    // A new choice in that wrapped row moves nothing: not the segments, and
    // not the title or the account button beside them.
    const largePeriods = await segmentsOf('granularity');
    await page.click('label:has(input[name="granularity"][value="daily"])');
    await page.sleep(400);
    const largePeriodsAfter = await segmentsOf('granularity');
    const largeRowAfter = await periodPlace();
    const rowBoxes = (row) => JSON.stringify([row.title, row.period, row.account]);
    check(
      'and choosing Day there moves the heavy weight to Day, with nothing in the row moving',
      choiceShows(largePeriodsAfter, 'daily') && unmoved(largePeriods, largePeriodsAfter) && rowBoxes(largeRow) === rowBoxes(largeRowAfter),
      `${segmentsDetail(largePeriods)} → ${segmentsDetail(largePeriodsAfter)}; row ${rowBoxes(largeRow)} → ${rowBoxes(largeRowAfter)}`,
    );
    await page.click('label:has(input[name="granularity"][value="monthly"])');
    await page.sleep(400);
    await page.evaluate(`document.documentElement.style.fontSize = ''`);
    await page.sleep(300);
    await column(0);

    // The first-load skeleton takes the same two columns within the same
    // 1040px, so nothing jumps when the ledger arrives, and its period
    // block sits in its title row, where the real control will arrive. The
    // ledger request is held to keep the skeleton up while it's measured
    // (it would fail after 10s; the reload below comes long before that).
    await page.failRequests(`${mock.url}/api/ledger`, { after: 10000 });
    await page.goto(`${mock.url}/`);
    const skeleton = (await until(`!!document.querySelector('[aria-busy="true"]')`, 5000)) ? await page.evaluate(`(() => {
      const box = (selector) => document.querySelector(selector)?.getBoundingClientRect() ?? null;
      const wrap = box('[aria-busy="true"] > div');
      const card = box('.skeleton-card');
      const rows = box('.skeleton-rows');
      const title = box('.skeleton-title');
      const period = box('.skeleton-period');
      const account = box('.skeleton-account');
      const inRow = !!(title && period && account) && period.left >= title.right && account.left >= period.right && period.top < title.bottom && period.bottom > title.top;
      return {
        width: wrap && Math.round(wrap.width), cardRight: card && Math.round(card.right), rowsLeft: rows && Math.round(rows.left),
        periodLeft: period && Math.round(period.left), periodRight: period && Math.round(period.right), inRow,
      };
    })()`) : null;
    check('at 1280px the loading skeleton has the two columns too', skeleton?.cardRight != null && skeleton.rowsLeft != null && skeleton.rowsLeft >= skeleton.cardRight, JSON.stringify(skeleton));
    check('within the same 1040px', skeleton?.width === 1040, JSON.stringify(skeleton));
    check('and its period block sits in its title row, between the title and the account button', skeleton?.inRow === true, JSON.stringify(skeleton));
    await page.failRequests(null);
    await page.goto(`${mock.url}/`);
    await page.waitFor(TABS);
    const arrived = (await periodPlace()).period;
    check(
      'where the real period control then arrives',
      !!arrived && skeleton?.periodLeft != null && Math.abs(arrived.left - skeleton.periodLeft) <= 1 && Math.abs(arrived.right - skeleton.periodRight) <= 1,
      `${JSON.stringify(arrived)} vs ${JSON.stringify(skeleton)}`,
    );
    await page.setViewport(390, 844);
    await page.sleep(300);
  },

  // Recording a sale. The Add sheet opens on Sale with the last sale's size
  // and an empty price; the quantity and the three prices stay
  // linked; Save checks the form; and every way a save can go wrong keeps
  // what the owner typed: leaving with unsaved input (Review Focus 2), a
  // double tap (3), no signal (4), and leaving while a save is still running
  // (ruling R23a). Expected values come from the lib functions the form uses.
  async addSale() {
    const L0 = await ledger();
    const size = lastSaleDefaults(L0.sales).eggSize;
    // The per-tray price typed for each sale that's saved.
    const PRICE = '210';
    const FORM = '#sale-form';
    const SAVE = 'button[form="sale-form"]';
    const ALERT = `${SHEET} [role="alert"]`;
    const CONFIRM_TITLE = `document.querySelector('dialog.confirm[open] h2')?.textContent`;
    // The newest toast's text ('' when none is showing).
    const TOAST = `([...document.querySelectorAll('.toast')].pop()?.textContent ?? '').trim()`;
    const field = (label) => `${FORM} input[aria-label="${label}"]`;
    const valueOf = (label) => page.evaluate(`document.querySelector(${JSON.stringify(field(label))})?.value ?? null`);
    // A size segment. The radio inside it is see-through and the segment's
    // text is drawn over it, so a click is aimed at the segment (its label).
    const sizeSegment = (name) => `${FORM} label:has(input[name="egg-size"][value="${name}"])`;
    // Sets a field the way the browser's own controls do (the date picker, a
    // field emptied). React keeps its own record of an input's value and
    // ignores a plain `el.value = …`, so the setter is called from the input
    // prototype, then the input event React listens for is sent.
    const setNative = (selector, value) => page.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    async function openSheet() {
      await page.click('button.record-button[data-kind="sale"]');
      return sheetReady('Record a sale', 'Record a sale');
    }

    // Opening: Sale, the last sale's size, an empty price, and focus on the
    // sheet's title, with no ring drawn.
    check('Record a sale on Home opens the sheet', await openSheet(), await text(`${SHEET} h2`));
    const addFocus = await page.evaluate(FOCUSED);
    check('it opens with focus on its title, Record a sale, not on Cancel or Save, and no ring is drawn', addFocus.tag === 'H2' && addFocus.text === 'Record a sale' && addFocus.ring === 'none', JSON.stringify(addFocus));
    check('it starts on Sale', await exists('input[name="entry-type"][value="sale"]:checked'));
    // A sheet scrolls on its own when its form is taller than the window,
    // with the scrollbar drawn on the sheet.
    const sheetThumb = await thumbContrast(`document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)})`);
    check('a sheet\'s scrollbar thumb stands out 3:1 or more from the sheet, in light and dark mode', thumbClear(sheetThumb), JSON.stringify(sheetThumb));
    const types = await segmentsOf('entry-type');
    check('the chosen type, Sale, is the one label drawn heavy; the others are lighter', choiceShows(types, 'sale'), segmentsDetail(types));
    check(`the size is the last sale's (${size})`, await exists(`${FORM} input[name="egg-size"][value="${size}"]:checked`));
    // The prices start empty: each sale's price is typed, never carried
    // over from the last sale.
    const priceFields = async () => ({ perTray: await valueOf('Per tray'), perEgg: await valueOf('Per egg'), total: await valueOf('Total') });
    const startPrices = await priceFields();
    check('Per tray, Per egg and Total all start empty', Object.values(startPrices).every((v) => v === ''), JSON.stringify(startPrices));
    const saleHint = await page.evaluate(`document.querySelector(${JSON.stringify(field('Note'))})?.placeholder`);
    check('the sale\'s note hints at the customer', saleHint === 'Customer or note', saleHint);
    const saleSections = await formSections(FORM);
    check('the form asks for Egg size, How many and Price, in plain dark titles', saleSections.map((s) => s.title).join(' | ') === 'Egg size | How many | Price' && saleSections.every((s) => s.plain), JSON.stringify(saleSections));
    check('and says the prices are linked', saleSections[2]?.lines[0] === 'Fill in any one. The other two are worked out.', JSON.stringify(saleSections[2]));
    const sizePills = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${FORM} input[name="egg-size"]`)})].map((input) => { const box = input.closest('label').getBoundingClientRect(); return { text: input.closest('label').textContent, name: input.getAttribute('aria-label'), top: Math.round(box.top), height: Math.round(box.height) }; })`);
    check('the seven sizes show their full names', sizePills.map((s) => s.text).join(' | ') === EGG_SIZES.join(' | ') && sizePills.every((s) => s.name === null), sizePills.map((s) => s.text).join(' | '));
    check('on two rows of pills at least 44px tall', new Set(sizePills.map((s) => s.top)).size === 2 && sizePills.every((s) => s.height >= 44), JSON.stringify(sizePills));
    // A typical sale needs no scrolling: everything down to Paid shows above
    // Save, which shows too. Date (today) and Note (optional) come after.
    const fit = await page.evaluate(`(() => {
      const body = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)});
      const paid = document.querySelector('#sale-form input[role="switch"]').closest('label').getBoundingClientRect();
      const footer = document.querySelector(${JSON.stringify(`${SHEET} .sheet-footer`)})?.getBoundingClientRect();
      const note = document.querySelector('#sale-form input[role="switch"]').closest('label').parentElement.parentElement.querySelector('p').getBoundingClientRect();
      return { scrolled: body.scrollTop, paid: Math.round(paid.bottom), note: Math.round(note.bottom), footer: footer ? Math.round(footer.top) : null };
    })()`);
    check('at 390×844 everything down to Paid shows above Save, without scrolling', fit.scrolled === 0 && fit.footer !== null && fit.paid <= fit.footer, JSON.stringify(fit));
    check("and the line under Paid isn't up against Save's edge", fit.footer - fit.note >= 12, JSON.stringify(fit));
    const save = await readSave();
    check('Save sale is one big green button under the form, and only Cancel is in the top bar', saveIs(save, 'Save sale', 'sale'), JSON.stringify(save));
    await page.evaluate(`(() => { const body = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)}); body.scrollTop = body.scrollHeight; })()`);
    await page.sleep(100);
    const saveAtEnd = await readSave();
    check('and it stays put when the form is scrolled to its end', saveAtEnd?.within && saveAtEnd.top === save?.top, JSON.stringify(saveAtEnd));
    await page.evaluate(`document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)}).scrollTop = 0`);
    // The chosen kind wears its colour in the switch above too.
    const typeThumb = () => page.evaluate(`(() => {
      const label = document.querySelector('input[name="entry-type"]:checked').closest('label');
      return { fill: getComputedStyle(label.querySelector('[data-thumb]')).backgroundColor, ink: getComputedStyle(label).color, ring: (() => { const input = label.querySelector('input'); input.focus(); return getComputedStyle(label).outlineColor; })() };
    })()`);
    await page.press('Tab');
    const thumb = await typeThumb();
    check('Sale is chosen in green, with its words and focus ring dark', thumb.fill === KIND_COLOURS.sale && thumb.ink === 'rgb(25, 25, 25)' && thumb.ring === 'rgb(25, 25, 25)', JSON.stringify(thumb));

    // Review Focus 2: the keyboard comes up while someone is typing. On a
    // short screen (a phone on its side) a pinned Save would leave no room
    // for the fields, so it moves to the end of the form; the field being
    // typed in keeps its focus and its words, both ways.
    await page.type(field('Note'), 'Aling Nena');
    const typing = () => page.evaluate(`({ focus: document.activeElement?.getAttribute('aria-label'), note: document.querySelector(${JSON.stringify(field('Note'))}).value })`);
    const stillTyping = (now) => now.focus === 'Note' && now.note === 'Aling Nena';
    await page.setViewport(390, 340);
    await page.sleep(300);
    const shortSave = await readSave();
    const shortTyping = await typing();
    check('with 340px of height, Save moves into the form, and the note being typed keeps its focus and words', shortSave?.count === 1 && shortSave.inBody && !shortSave.pinned && stillTyping(shortTyping), `${JSON.stringify(shortSave)} ${JSON.stringify(shortTyping)}`);
    await page.setViewport(390, 844);
    await page.sleep(300);
    const tallSave = await readSave();
    const tallTyping = await typing();
    check('and with the height back, Save is pinned again, still with the note', !!tallSave?.pinned && !tallSave.inBody && stillTyping(tallTyping), `${JSON.stringify(tallSave)} ${JSON.stringify(tallTyping)}`);
    await page.type(field('Note'), '');
    const targets = await page.evaluate(`(() => {
      const form = document.querySelector(${JSON.stringify(FORM)});
      const small = [...form.querySelectorAll('button')].filter((el) => { const r = el.getBoundingClientRect(); return r.width < 44 || r.height < 44; });
      const fonts = [...form.querySelectorAll('input:not([type="radio"]):not([type="checkbox"])')].map((el) => parseFloat(getComputedStyle(el).fontSize));
      return { buttons: form.querySelectorAll('button').length, small: small.map((el) => el.getAttribute('aria-label')), fonts };
    })()`);
    check('the − and + buttons are at least 44×44', targets.buttons === 2 && targets.small.length === 0, JSON.stringify(targets));
    check('every field\'s text is at least 16px', targets.fonts.length > 0 && targets.fonts.every((px) => px >= 16), targets.fonts.join(' '));
    await shot('15-add-sale');

    // The seven size segments still read in full on a 360px phone.
    await page.setViewport(360, 740);
    await page.sleep(300);
    const narrow = await page.evaluate(`(() => {
      const labels = [...document.querySelectorAll(${JSON.stringify(`${FORM} input[name="egg-size"]`)})].map((input) => input.closest('label'));
      const clipped = labels.filter((label) => { const t = label.lastElementChild; return t.scrollWidth > t.clientWidth; }).map((label) => label.textContent);
      const body = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)});
      return { segments: labels.length, clipped, sheetFits: body.scrollWidth <= body.clientWidth };
    })()`);
    check('at 360px all seven sizes read in full, and nothing is wider than the sheet', narrow.segments === 7 && narrow.clipped.length === 0 && narrow.sheetFits, JSON.stringify(narrow));

    // On a tall phone the panel is as tall as the form, not a fixed 92% of
    // the screen with an empty band under the last row. Between the Note row
    // and Save there should be only the body's own bottom padding.
    await page.setViewport(430, 1040);
    await page.sleep(300);
    const tall = await page.evaluate(`(() => {
      const body = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)});
      const panel = body.parentElement.getBoundingClientRect();
      const footer = document.querySelector(${JSON.stringify(`${SHEET} .sheet-footer`)}).getBoundingClientRect();
      const note = document.querySelector(${JSON.stringify(field('Note'))}).closest('label').getBoundingClientRect();
      return {
        panel: Math.round(panel.height),
        cap: Math.round(innerHeight * 0.92),
        band: Math.round(footer.top - note.bottom),
        padding: parseFloat(getComputedStyle(body).paddingBottom),
        scrolls: body.scrollHeight > body.clientHeight + 1,
      };
    })()`);
    check(
      'at 430×1040 the sheet is as tall as the form, with no empty band under Note',
      tall.panel < tall.cap && tall.band <= tall.padding + 1 && !tall.scrolls,
      JSON.stringify(tall),
    );
    await page.setViewport(390, 844);
    await page.sleep(300);

    // Quantity and price.
    await page.type(field('Trays'), '10');
    await page.type(field('Loose eggs'), '5');
    check('10 trays and 5 pcs read = 305 eggs', (await text(`${FORM} .qty-total`)) === '= 305 eggs', await text(`${FORM} .qty-total`));
    check('with no price typed, Total stays empty', (await valueOf('Total')) === '', await valueOf('Total'));
    // A size that has sold before, so choosing it could have filled in its
    // last price.
    const other = EGG_SIZES.find((s) => s !== size && L0.sales.some((sale) => sale.eggSize === s)) ?? EGG_SIZES.find((s) => s !== size);
    // page.click scrolls what it presses to the middle of the form first. That
    // scroll is undone here, so anything a size is then seen to have moved by
    // is the choice's own doing.
    const chooseSize = async (name) => {
      const BODY = `document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)})`;
      const before = await page.evaluate(`${BODY}.scrollTop`);
      await page.click(sizeSegment(name));
      await page.evaluate(`${BODY}.scrollTop = ${before}`);
    };
    const sizesBefore = await segmentsOf('egg-size', FORM);
    await chooseSize(other);
    const sizesAfter = await segmentsOf('egg-size', FORM);
    check(
      `choosing ${other} moves the heavy weight to it, and none of the seven size segments moves or changes size`,
      choiceShows(sizesAfter, other) && unmoved(sizesBefore, sizesAfter),
      `${segmentsDetail(sizesBefore)} → ${segmentsDetail(sizesAfter)}`,
    );
    const otherPrices = await priceFields();
    check(`choosing ${other}, which has sold before, leaves the price empty`, Object.values(otherPrices).every((v) => v === ''), JSON.stringify(otherPrices));
    await page.type(field('Per tray'), '230');
    const total305 = salePrices({ basis: 'perTray', amount: '230' }, 305).total;
    check(`Total follows the typed price (${formatAmountInput(total305)})`, (await valueOf('Total')) === formatAmountInput(total305), await valueOf('Total'));
    const third = EGG_SIZES.find((s) => s !== size && s !== other);
    // With 200% text the sizes wrap onto more than one row, and a new choice
    // still moves none of them.
    await page.evaluate(`document.documentElement.style.fontSize = '200%'`);
    await page.sleep(300);
    const largeSizes = await segmentsOf('egg-size', FORM);
    await chooseSize(third);
    const largeSizesAfter = await segmentsOf('egg-size', FORM);
    check(
      `with 200% text, where the sizes wrap, choosing ${third} moves nothing either`,
      choiceShows(largeSizesAfter, third) && unmoved(largeSizes, largeSizesAfter) && new Set(largeSizes.map((s) => s.box.split(' ')[1])).size > 1,
      `${segmentsDetail(largeSizes)} → ${segmentsDetail(largeSizesAfter)}`,
    );
    check(`a typed price stays when the size changes (to ${third}), reading 230.00 away from the field`, (await valueOf('Per tray')) === '230.00', await valueOf('Per tray'));
    await page.evaluate(`document.documentElement.style.fontSize = ''`);
    await page.sleep(300);
    // The same in a second font, Arial, whose semibold is also wider than
    // its regular (in Jumbo and Reject, though not in X, S or M). The phone's
    // own font decides how much wider, and in any of them a choice must move
    // nothing. The choice goes back to the third size after, so the sale
    // saved below is unchanged.
    await page.evaluate(`(() => { const s = document.createElement('style'); s.id = 'smoke-arial'; s.textContent = '* { font-family: Arial !important; }'; document.head.append(s); })()`);
    await page.sleep(300);
    const wider = ['Jumbo', 'Reject'].find((s) => s !== third);
    const arialSizes = await segmentsOf('egg-size', FORM);
    await chooseSize(wider);
    const arialSizesWider = await segmentsOf('egg-size', FORM);
    await chooseSize(third);
    const arialSizesBack = await segmentsOf('egg-size', FORM);
    await page.evaluate(`document.getElementById('smoke-arial')?.remove()`);
    await page.sleep(300);
    check(
      `in Arial, whose semibold is wider, choosing ${wider} and then ${third} again moves nothing either`,
      choiceShows(arialSizesWider, wider) && choiceShows(arialSizesBack, third) && unmoved(arialSizes, arialSizesWider) && unmoved(arialSizes, arialSizesBack),
      `${segmentsDetail(arialSizes)} → ${segmentsDetail(arialSizesWider)} → ${segmentsDetail(arialSizesBack)}`,
    );

    // Paid.
    const SWITCH = `${FORM} input[role="switch"]`;
    const PAID_NOTE = "Turn this off if they'll pay later (utang).";
    const UTANG = "Saved as utang. It's added to your profit once you mark it paid.";
    const switchNote = async () => norm(await page.evaluate(`document.querySelector(${JSON.stringify(SWITCH)}).closest('label').parentElement.parentElement.querySelector('p')?.textContent`));
    check('Paid starts on, and says when to turn it off', (await page.evaluate(`document.querySelector(${JSON.stringify(SWITCH)})?.checked`)) === true && (await switchNote()) === PAID_NOTE, await switchNote());
    // Which side the knob is on is what says on or off, so it has to stand
    // out from the track 3:1 or more (WCAG 1.4.11), both ways, in both themes.
    const knobRatios = async () => {
      const ratios = {};
      for (const colorScheme of ['light', 'dark']) {
        await page.setMedia({ colorScheme });
        await page.sleep(300);
        ratios[colorScheme] = await page.evaluate(`(() => {
          const track = document.querySelector(${JSON.stringify(SWITCH)}).nextElementSibling;
          const lum = (el) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const [r, g, b] = getComputedStyle(el).backgroundColor.match(/[0-9.]+/g).map(Number); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
          const [hi, lo] = [lum(track), lum(track.nextElementSibling)].sort((x, y) => y - x);
          return Math.round(((hi + 0.05) / (lo + 0.05)) * 10) / 10;
        })()`);
      }
      await page.setMedia({ colorScheme: 'light' });
      return ratios;
    };
    const knobOn = await knobRatios();
    await page.click(SWITCH);
    check('turning Paid off says it will be saved as utang', (await switchNote()) === UTANG, await switchNote());
    const knobOff = await knobRatios();
    check("the switch's knob stands out 3:1 or more from its track, on and off, in light and dark mode", [knobOn, knobOff].every((r) => r.light >= 3 && r.dark >= 3), JSON.stringify({ knobOn, knobOff }));
    // Final review: off, the track is all that outlines the switch (the
    // white knob barely shows on the row), so it must stand out from the
    // row 3:1 or more (WCAG 1.4.11), in light and dark mode.
    const offTrack = {};
    for (const colorScheme of ['light', 'dark']) {
      await page.setMedia({ colorScheme });
      await page.sleep(300);
      offTrack[colorScheme] = await page.evaluate(`(() => {
        const input = document.querySelector(${JSON.stringify(SWITCH)});
        const track = input.nextElementSibling;
        let row = track.parentElement;
        while (row && getComputedStyle(row).backgroundColor === 'rgba(0, 0, 0, 0)') row = row.parentElement;
        const parse = (c) => c.match(/[0-9.]+/g).slice(0, 3).map(Number);
        const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const a = getComputedStyle(track).backgroundColor;
        const b = getComputedStyle(row).backgroundColor;
        const [hi, lo] = [lum(parse(a)), lum(parse(b))].sort((x, y) => y - x);
        return { checked: input.checked, track: a, row: b, ratio: Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 };
      })()`);
    }
    await page.setMedia({ colorScheme: 'light' });
    await page.sleep(300);
    check('the switch, off, stands out 3:1 or more from its row, in light and dark mode', ['light', 'dark'].every((t) => offTrack[t].checked === false && offTrack[t].ratio >= 3), JSON.stringify(offTrack));

    // Validation runs on Save: the message under the section at fault, and
    // focus on its first field, marked invalid and described by the message.
    const QTY_ERROR = 'Enter the trays or loose eggs you sold, in whole numbers.';
    await setNative(field('Trays'), '');
    await setNative(field('Loose eggs'), '');
    await page.click(SAVE);
    check('Save with no quantity says what to fix', await until(`document.querySelector(${JSON.stringify(`${FORM} .field-error`)})?.textContent === ${JSON.stringify(QTY_ERROR)}`), await text(`${FORM} .field-error`));
    check('and focuses Trays', await until(`document.activeElement?.getAttribute('aria-label') === 'Trays'`), String(await page.evaluate(`document.activeElement?.getAttribute('aria-label')`)));
    const marked = await page.evaluate(`(() => {
      const el = document.activeElement;
      const ids = (el?.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
      return { invalid: el?.getAttribute('aria-invalid'), described: ids.some((id) => document.getElementById(id)?.textContent === ${JSON.stringify(QTY_ERROR)}) };
    })()`);
    check('which is marked invalid and described by the message', marked.invalid === 'true' && marked.described, JSON.stringify(marked));
    check('the sheet stays open', await exists(SHEET));

    // A count keeps the text it's given. "2.5" used to lose its point and
    // become 25, ten times the eggs and the total, with nothing said. Typed
    // key by key (Trays) or pasted in one go (Loose eggs), it now stays as
    // it is, and Save's check refuses it with the quantity message.
    await page.type(field('Trays'), '2');
    for (const key of ['.', '5']) await page.send('Input.insertText', { text: key });
    await page.type(field('Loose eggs'), '1.5');
    const counts = { trays: await valueOf('Trays'), pcs: await valueOf('Loose eggs') };
    check('a count typed or pasted as 2.5 keeps its point', counts.trays === '2.5' && counts.pcs === '1.5', JSON.stringify(counts));
    let refused = false;
    // Only then is Save pressed: a failed run holds 25 trays, a valid sale.
    if (counts.trays === '2.5' && counts.pcs === '1.5') {
      const salesBefore = (await ledger()).sales.length;
      await page.click(SAVE);
      refused = (await until(`document.activeElement?.getAttribute('aria-label') === 'Trays'`))
        && (await text(`${FORM} .field-error`)) === QTY_ERROR && (await exists(SHEET)) && (await ledger()).sales.length === salesBefore;
    }
    check('and Save refuses it with the quantity message, saving nothing', refused, await text(`${FORM} .field-error`));
    // The other rules, in the order the fields appear: each names its fix and
    // puts focus on the field to fix.
    const refuses = async (words, label) => { await page.click(SAVE); return (await refusedWith(FORM, words)) && until(`document.activeElement?.getAttribute('aria-label') === '${label}'`); };
    await setNative(field('Loose eggs'), '');
    await page.type(field('Trays'), '1');
    await page.type(field('Per tray'), '');
    check('a sale with no price says which prices would do', await refuses('Enter a price: per tray, per egg or the total.', 'Per tray'), await text(`${FORM} .field-error`));
    await page.type(field('Per tray'), '99999999999999999999');
    check('a total too big to save says how to write one', await refuses('Enter the total as a number, like 2385.', 'Total'), await text(`${FORM} .field-error`));
    await page.type(field('Per tray'), '230');
    await setNative(field('Date'), '');
    check('a sale with no date asks for one', await refuses('Choose a date.', 'Date'), await text(`${FORM} .field-error`));
    await setNative(field('Date'), today);
    await setNative(field('Trays'), '');
    await setNative(field('Loose eggs'), '');

    // Review Focus 2: unsaved input is never thrown away without asking.
    await page.type(field('Trays'), '7');
    await back();
    check('Back with unsaved input asks Discard this sale?', await until(`${CONFIRM_TITLE} === 'Discard this sale?'`), String(await page.evaluate(CONFIRM_TITLE)));
    await page.click({ text: 'Keep editing' });
    check('Keep editing keeps the sheet open, Trays at 7', (await until(`!document.querySelector('dialog.confirm[open]')`)) && (await exists(SHEET)) && (await valueOf('Trays')) === '7', `Trays ${await valueOf('Trays')}`);
    check('and the app stays where it was', (await page.evaluate('location.hash')) === '', `hash "${await page.evaluate('location.hash')}"`);
    await page.press('Escape');
    check('Escape asks again', await until(`${CONFIRM_TITLE} === 'Discard this sale?'`), String(await page.evaluate(CONFIRM_TITLE)));
    // The question opens with focus on its title too, not on either answer.
    const askFocus = await page.evaluate(FOCUSED);
    check('the question opens with focus on its title, not on Keep editing or Discard', askFocus.tag === 'H2' && askFocus.text === 'Discard this sale?' && askFocus.ring === 'none', JSON.stringify(askFocus));
    // The first Tab reaches Keep editing, the safe answer, and shows the
    // ring. It is drawn inside the button, following its rounded outer
    // corner, so it never stands past the dialog's edge.
    await page.press('Tab');
    const ring = await page.evaluate(`(() => {
      const button = document.activeElement;
      const style = getComputedStyle(button);
      const b = button.getBoundingClientRect();
      const d = document.querySelector('dialog.confirm[open]').getBoundingClientRect();
      return {
        label: button.textContent.trim(),
        visible: button.matches(':focus-visible'),
        outline: style.outlineStyle + ' ' + style.outlineWidth,
        offset: style.outlineOffset,
        corner: style.borderBottomLeftRadius,
        inside: b.left >= d.left && b.right <= d.right && b.bottom <= d.bottom,
      };
    })()`);
    check(
      'Keep editing\'s keyboard ring is drawn inside it, following its rounded corner',
      ring.label === 'Keep editing' && ring.visible && ring.outline === 'solid 2px' && ring.offset === '-2px' && ring.corner === '20px' && ring.inside,
      JSON.stringify(ring),
    );
    await page.click({ text: 'Discard' });
    check('Discard closes the sheet', await until(noDialogOpen));
    check('and the tab bar is usable again', await tabBarUsable());

    // Review Focus 3: two taps on Save before the screen can update save one
    // sale. The hook behind the form refuses a second save while one runs,
    // with an error, so an error flashing up in the closing sheet would mean
    // the second tap got through to it: the form must stop it first.
    check('a reopened sheet starts clean', (await openSheet()) && (await valueOf('Trays')) === '' && (await valueOf('Per tray')) === '', `Trays "${await valueOf('Trays')}", Per tray ${await valueOf('Per tray')}`);
    await page.type(field('Trays'), '2');
    await page.type(field('Per tray'), PRICE);
    await page.evaluate(`(() => {
      const sheet = document.querySelector(${JSON.stringify(SHEET)});
      window.__alerts = 0;
      window.__alertWatch = new MutationObserver(() => { if (sheet.querySelector('[role="alert"]')) window.__alerts++; });
      window.__alertWatch.observe(sheet, { childList: true, subtree: true });
      const b = document.querySelector(${JSON.stringify(SAVE)});
      b.click();
      b.click();
    })()`);
    check('a double-tapped Save confirms with a toast', await until(`(${TOAST}).startsWith('Sale saved')`, 5000), await page.evaluate(TOAST));
    await until(noDialogOpen);
    await page.sleep(500); // a second save, had one got through, lands by now
    const alerts = await page.evaluate('window.__alertWatch.disconnect(), window.__alerts');
    check('the second tap never reached the save (no error flashed up)', alerts === 0, `${alerts} alert mutation(s)`);
    const L1 = await ledger();
    check('and exactly one sale was saved', L1.sales.length === L0.sales.length + 1, `${L1.sales.length - L0.sales.length} new`);

    // Ruling R23a: a sheet that's saving can't be dismissed, not even by the
    // browser forcing a close on a second Escape in a row, or by Back; if the
    // save then fails, its error shows in that sheet, with the input kept.
    // The POST is held for 2.5s, then fails as if the signal dropped.
    await openSheet();
    await page.type(field('Trays'), '4');
    await page.type(field('Per tray'), PRICE);
    await page.failRequests(`${mock.url}/api/sales`, { after: 2500 });
    await page.click(SAVE);
    check('Save shows Saving… while the save runs', await until(`document.querySelector(${JSON.stringify(SAVE)})?.textContent.includes('Saving')`, 2000), await text(SAVE));
    // The second Escape closes the dialog whatever the page wants, and the
    // sheet opens it again when the browser announces that close (its close
    // event). The browser announces it a moment later, not at once: on a
    // busy machine, after this check had already looked. So the check looks
    // once the announcement has been made, when the sheet has had its say.
    await page.evaluate(`(() => {
      window.__closeAnnounced = false;
      document.querySelector(${JSON.stringify(SHEET)}).addEventListener('close', () => { window.__closeAnnounced = true; }, { once: true });
    })()`);
    await page.press('Escape');
    await page.press('Escape');
    await back();
    await until('window.__closeAnnounced', 3000);
    // Without the busy guard the sheet would still be open here, because it's
    // dirty: Escape and Back would ask "Discard this sale?" instead. But that
    // offers a Discard mid-save, which would close the sheet while the save
    // runs, and a failure would then have nowhere to show. So nothing may
    // ask, and the save must still be running when this looks.
    const midSave = await page.evaluate(`({
      open: !!document.querySelector(${JSON.stringify(SHEET)}),
      trays: document.querySelector(${JSON.stringify(field('Trays'))})?.value,
      asked: ${CONFIRM_TITLE} ?? null,
      saving: !!document.querySelector(${JSON.stringify(SAVE)})?.textContent.includes('Saving'),
    })`);
    check(
      'mid-save, Escape twice then Back leave the sheet open, Trays at 4, and ask nothing',
      midSave.open && midSave.trays === '4' && midSave.asked === null && midSave.saving,
      JSON.stringify(midSave),
    );
    check('when that save fails, the error shows in the sheet', await until(`!!document.querySelector(${JSON.stringify(ALERT)})`, 5000), await text(ALERT));
    check('and Trays still reads 4', (await exists(SHEET)) && (await valueOf('Trays')) === '4', `Trays ${await valueOf('Trays')}`);
    await page.failRequests(null);
    await page.click({ text: 'Cancel' });
    check('Cancel asks before discarding', await until(`${CONFIRM_TITLE} === 'Discard this sale?'`), String(await page.evaluate(CONFIRM_TITLE)));
    await page.click({ text: 'Discard' });
    check('Discard closes it', await until(noDialogOpen));
    check('and the failed save saved nothing', (await ledger()).sales.length === L1.sales.length);

    // Review Focus 4: no signal. The error shows in the sheet, every value
    // stays, and once the signal is back, Save saves once.
    await openSheet();
    await page.type(field('Trays'), '3');
    await page.type(field('Per tray'), PRICE);
    await page.setNetwork({ offline: true });
    await page.click(SAVE);
    check('an offline save shows the error in the sheet', await until(`!!document.querySelector(${JSON.stringify(ALERT)})`, 5000), await text(ALERT));
    check('in the app\'s own words', (await text(ALERT)) === 'Could not save your sale. Please try again.', await text(ALERT));
    check('the sheet stays open, Trays at 3', (await exists(SHEET)) && (await valueOf('Trays')) === '3', `Trays ${await valueOf('Trays')}`);
    await page.setNetwork({ offline: false });
    const salesBeforeOnline = (await ledger()).sales.length;
    const saved3 = `Sale saved · ${formatCurrency(Number(salePrices({ basis: 'perTray', amount: PRICE }, 90).total))}`;
    await page.click(SAVE);
    check(`back online, Save confirms: ${saved3}`, await until(`(${TOAST}) === ${JSON.stringify(saved3)}`, 5000), await page.evaluate(TOAST));
    await until(noDialogOpen);
    await page.sleep(300);
    check('and exactly one sale was saved', (await ledger()).sales.length === salesBeforeOnline + 1);

    // Back-dated: the toast says which day it went to.
    const yesterday = addDays(today, -1);
    await openSheet();
    await page.type(field('Trays'), '1');
    await page.type(field('Per tray'), PRICE);
    await setNative(field('Date'), yesterday);
    check('the Date row reads Yesterday', (await text(`${FORM} .date-value`)) === periodName('daily', yesterday, today), await text(`${FORM} .date-value`));
    await page.click(SAVE);
    const suffix = `· for ${formatShortDate(yesterday)}`;
    check(`a back-dated sale's toast ends ${suffix}`, await until(`(${TOAST}).endsWith(${JSON.stringify(suffix)})`, 5000), await page.evaluate(TOAST));
    check('and the sheet closes', await until(noDialogOpen));

    // A cleared date (Backspace on a desktop, Clear in a phone's picker)
    // reads "None", and that must stay readable in dark mode: 4.5:1, like
    // any text. The pill's grey is see-through, so the colour behind the
    // text is worked out by laying each background over the one beneath
    // it, down to the first solid one (the row).
    await page.setMedia({ colorScheme: 'dark' });
    await openSheet();
    await setNative(field('Date'), '');
    const none = await page.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(`${FORM} .date-value`)});
      const parse = (css) => { const [r, g, b, a = 1] = css.match(/[0-9.]+/g).map(Number); return { r, g, b, a }; };
      const over = (top, under) => ({
        r: top.r * top.a + under.r * (1 - top.a),
        g: top.g * top.a + under.g * (1 - top.a),
        b: top.b * top.a + under.b * (1 - top.a),
        a: 1,
      });
      const layers = [];
      for (let node = el; node; node = node.parentElement) {
        const bg = parse(getComputedStyle(node).backgroundColor);
        if (bg.a > 0) layers.push(bg);
        if (bg.a === 1) break;
      }
      const behind = layers.reverse().reduce((under, top) => over(top, under));
      const ink = over(parse(getComputedStyle(el).color), behind);
      const lum = ({ r, g, b }) => {
        const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const [light, dark] = [lum(ink), lum(behind)].sort((x, y) => y - x);
      return { text: el.textContent.trim(), ratio: Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100 };
    })()`);
    check('in dark mode a cleared date reads None at 4.5:1 or more', none.text === 'None' && none.ratio >= 4.5, JSON.stringify(none));
    // The cleared date is unsaved input, so Cancel asks first.
    await page.click({ text: 'Cancel' });
    await until(`${CONFIRM_TITLE} === 'Discard this sale?'`);
    await page.click({ text: 'Discard' });
    await until(noDialogOpen);
    await page.setMedia({ colorScheme: 'light' });
    await page.mouseAway();
  },

  // Recording an expense and a harvest, from Home's Record buttons.
  // The expense's three prices stay linked (a Per item change sets Total, a
  // Total change sets Per item); the harvest shows the good eggs as it is
  // typed; and the three forms keep their input while the owner switches
  // type, without the sheet changing size under their finger (ruling R34).
  async addOther() {
    const L0 = await ledger();
    const item = lastExpenseDefaults(L0.expenses).item;
    const EXP = '#expense-form';
    const HAR = '#harvest-form';
    const TOAST = `([...document.querySelectorAll('.toast')].pop()?.textContent ?? '').trim()`;
    const CONFIRM_TITLE = `document.querySelector('dialog.confirm[open] h2')?.textContent`;
    const valueIn = (form, label) => page.evaluate(`document.querySelector(${JSON.stringify(`${form} input[aria-label="${label}"]`)})?.value ?? null`);
    const inField = (form, label) => `${form} input[aria-label="${label}"]`;
    async function recordButton(kind, title) {
      await page.evaluate(`document.querySelector('button.record-button[data-kind="${kind}"]').click()`);
      return sheetReady(title, `the ${kind} Record button`);
    }
    const setType = (value) => page.click(`label:has(input[name="entry-type"][value="${value}"])`);

    // Sale: only that the button opens its own kind; addSale records one.
    check('Record a sale opens the sheet under that name', await recordButton('sale', 'Record a sale'), await text(`${SHEET} h2`));
    check('the Sale type is selected', await exists('input[name="entry-type"][value="sale"]:checked'));
    await page.press('Escape');
    await until(noDialogOpen);

    // A short screen (a small phone with its keyboard up), where Save moves to
    // the end of the form: it comes right after the form showing, whichever
    // kind that is. The other two are hidden in the same place and can be
    // much taller; they once left Save 355px down, under a blank area.
    const chooseKind = async (value) => { await page.evaluate(`document.querySelector('input[name="entry-type"][value="${value}"]').click()`); await page.sleep(150); };
    await page.setViewport(390, 340);
    await recordButton('sale', 'Record a sale');
    await page.type(inField('#sale-form', 'Note'), 'Kept while away');
    const afterForm = {};
    for (const kind of ['sale', 'expense', 'harvest']) {
      await chooseKind(kind);
      afterForm[kind] = await page.evaluate(`(() => {
        const save = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body button[type="submit"]`)});
        const form = document.querySelector('#${kind}-form');
        return save && form ? Math.round(save.getBoundingClientRect().top - form.getBoundingClientRect().bottom) : null;
      })()`);
    }
    check('with 340px of height, Save comes right after the form showing, for all three kinds', Object.values(afterForm).every((gap) => gap !== null && gap >= 0 && gap <= 32), JSON.stringify(afterForm));
    await chooseKind('sale');
    check('and a form that was out of sight still holds what was typed', (await valueIn('#sale-form', 'Note')) === 'Kept while away', String(await valueIn('#sale-form', 'Note')));
    await page.type(inField('#sale-form', 'Note'), '');
    // The limit itself, at the usual text size: 360px of height.
    const saveAt = async (width, height) => { await page.setViewport(width, height); await page.sleep(200); const save = await readSave(); return save?.pinned ? 'pinned' : save?.inBody ? 'in the form' : 'missing'; };
    const limit = [await saveAt(390, 360), await saveAt(390, 350)];
    check('Save is pinned with 360px of height, and goes into the form with less', limit.join(' | ') === 'pinned | in the form', limit.join(' | '));
    await page.setViewport(390, 844);
    await page.press('Escape');
    await until(noDialogOpen);

    // Large text with the keyboard up: the top bar and Save are twice as tall,
    // so a pinned Save leaves no room to see the field being typed in.
    await page.evaluate(`document.documentElement.style.fontSize = '200%'`);
    await recordButton('sale', 'Record a sale');
    await page.evaluate(`document.querySelector(${JSON.stringify(inField('#sale-form', 'Per tray'))}).focus()`);
    const seen = {};
    for (const [width, height] of [[360, 380], [320, 365], [360, 440], [390, 508]]) {
      await page.setViewport(width, height);
      await page.sleep(250);
      seen[`${width}×${height}`] = await page.evaluate(`(() => {
        const field = document.activeElement;
        const body = field.closest('.sheet-body');
        if (!body || field.getAttribute('aria-label') !== 'Per tray') return { lostFocus: true };
        field.scrollIntoView({ block: 'nearest' });
        const f = field.getBoundingClientRect(); const b = body.getBoundingClientRect();
        return { room: body.clientHeight, whole: f.top >= b.top - 1 && f.bottom <= b.bottom + 1 };
      })()`);
    }
    check('with 200% text and little height, the form keeps room and the field being typed in shows whole', Object.values(seen).every((s) => s.whole && s.room >= 170), JSON.stringify(seen));
    const bigText = await saveAt(360, 640);
    check('and on a 360×640 phone with no keyboard up, Save is pinned at 200% text too', bigText === 'pinned', bigText);
    await page.setViewport(390, 844);
    await page.press('Escape');
    await until(noDialogOpen);
    await page.evaluate(`document.documentElement.style.fontSize = ''`);
    await page.sleep(200);

    // Expense.
    check('Record an expense opens the sheet under that name', await recordButton('expense', 'Record an expense'), await text(`${SHEET} h2`));
    check('the Expense type is selected', await exists('input[name="entry-type"][value="expense"]:checked'));
    check(`the item is the last expense's (${item})`, await exists(`${EXP} input[name="expense-item"][value="${item}"]:checked`));
    check('the quantity starts at 1', (await valueIn(EXP, 'Quantity')) === '1', await valueIn(EXP, 'Quantity'));
    // The price starts empty here too: typed for each expense, never
    // carried over from the last one.
    const expensePrices = { perItem: await valueIn(EXP, 'Per item'), total: await valueIn(EXP, 'Total') };
    check('Per item and Total start empty', expensePrices.perItem === '' && expensePrices.total === '', JSON.stringify(expensePrices));
    const expenseHint = await page.evaluate(`document.querySelector(${JSON.stringify(inField(EXP, 'Note'))})?.placeholder`);
    check('the expense\'s note hints at the supplier, not a customer', expenseHint === 'Supplier or note', expenseHint);
    const expenseSections = await formSections(EXP);
    check('it asks for Item, Quantity and Price, and says the prices are linked', expenseSections.map((s) => s.title).join(' | ') === 'Item | Quantity | Price' && expenseSections.every((s) => s.plain) && expenseSections[2].lines[0] === 'Fill in either one. The other is worked out.', JSON.stringify(expenseSections));
    const itemNames = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${EXP} input[name="expense-item"]`)})].map((input) => input.closest('label').textContent).join(' | ')`);
    check('the items show their full names', itemNames === 'Feeds | Fly Trap | Medicines/Vitamins | Others', itemNames);
    const expenseSave = await readSave();
    check('its button reads Save expense, in coral', saveIs(expenseSave, 'Save expense', 'expense'), JSON.stringify(expenseSave));
    await shot('16-add-expense');

    const itemsBefore = await segmentsOf('expense-item', EXP);
    await page.click(`${EXP} label:has(input[name="expense-item"][value="Fly Trap"])`);
    const itemsAfter = await segmentsOf('expense-item', EXP);
    check(
      'choosing Fly Trap moves the heavy weight to it, and no item segment moves or changes size',
      choiceShows(itemsAfter, 'Fly Trap') && unmoved(itemsBefore, itemsAfter),
      `${segmentsDetail(itemsBefore)} → ${segmentsDetail(itemsAfter)}`,
    );
    check('and choosing Fly Trap leaves the price empty', (await valueIn(EXP, 'Per item')) === '' && (await valueIn(EXP, 'Total')) === '', `${await valueIn(EXP, 'Per item')} / ${await valueIn(EXP, 'Total')}`);
    await page.type(inField(EXP, 'Quantity'), '2');
    await page.type(inField(EXP, 'Per item'), '150');
    check('2 at ₱150 per item reads a Total of 300.00', (await valueIn(EXP, 'Total')) === '300.00', await valueIn(EXP, 'Total'));
    await page.type(inField(EXP, 'Total'), '500');
    check('typing 500 in Total sets Per item to 250.00', (await valueIn(EXP, 'Per item')) === '250.00', await valueIn(EXP, 'Per item'));
    await page.type(inField(EXP, 'Quantity'), '4');
    check('changing the quantity recomputes Total from Per item (1,000.00)', (await valueIn(EXP, 'Total')) === '1,000.00', await valueIn(EXP, 'Total'));
    // Away from a money field its amount is grouped; with focus it's the
    // plain digits to type over. Commas typed or pasted in are dropped, so a
    // pasted "1,580.00" is still a price the linking and Save can read.
    const focusedTotal = await page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(inField(EXP, 'Total'))}); el.focus(); return el.value; })()`);
    check('focusing Total shows the plain digits to type (1000.00)', focusedTotal === '1000.00', focusedTotal);
    await page.type(inField(EXP, 'Per item'), '1,580.00');
    check('a pasted 1,580.00 is kept as the price 1580.00', (await valueIn(EXP, 'Per item')) === '1580.00', await valueIn(EXP, 'Per item'));
    check('and Total follows it, grouped away from the field (6,320.00)', (await valueIn(EXP, 'Total')) === '6,320.00', await valueIn(EXP, 'Total'));
    await page.press('Tab');
    const tabbed = await page.evaluate(`(() => { const el = document.activeElement; return { label: el.getAttribute('aria-label'), value: el.value, start: el.selectionStart, end: el.selectionEnd }; })()`);
    check('Tab into Total selects its plain digits, ready to type over', tabbed.label === 'Total' && tabbed.value === '6320.00' && tabbed.start === 0 && tabbed.end === 7, JSON.stringify(tabbed));

    // Validation: first rule broken, focus on its field.
    await page.type(inField(EXP, 'Quantity'), '0');
    await page.click('button[form="expense-form"]');
    const QTY_ERROR = 'Enter how many you bought, in whole numbers.';
    check('Save with quantity 0 says what to fix', await until(`document.querySelector(${JSON.stringify(`${EXP} .field-error`)})?.textContent === ${JSON.stringify(QTY_ERROR)}`), await text(`${EXP} .field-error`));
    check('and focuses Quantity, marked invalid', await until(`document.activeElement?.getAttribute('aria-label') === 'Quantity' && document.activeElement.getAttribute('aria-invalid') === 'true'`));
    await page.type(inField(EXP, 'Quantity'), '2');
    await page.type(inField(EXP, 'Per item'), '');
    await page.click('button[form="expense-form"]');
    check('an empty Per item says what to fix', await until(`document.querySelector(${JSON.stringify(`${EXP} .field-error`)})?.textContent === 'Enter a price: per item or the total.'`), await text(`${EXP} .field-error`));
    check('and focuses Per item', await until(`document.activeElement?.getAttribute('aria-label') === 'Per item'`));
    await page.type(inField(EXP, 'Per item'), '250');
    check('Total follows Per item again (500.00)', (await valueIn(EXP, 'Total')) === '500.00', await valueIn(EXP, 'Total'));

    await page.click('button[form="expense-form"]');
    check('Save confirms "Expense saved · ₱500.00"', await until(`(${TOAST}) === 'Expense saved · ₱500.00'`, 5000), await page.evaluate(TOAST));
    check('and the sheet closes', await until(noDialogOpen));
    const L1 = await ledger();
    const savedExpense = L1.expenses.find((e) => !L0.expenses.some((o) => o.id === e.id));
    check('exactly one expense was saved, with the right values', L1.expenses.length === L0.expenses.length + 1 && savedExpense?.item === 'Fly Trap' && savedExpense.quantity === 2 && savedExpense.price === 250 && savedExpense.date === today, JSON.stringify(savedExpense));

    // The three forms keep their input, and the sheet holds still. Heights
    // are read on each type: a form hidden with display:none would give the
    // panel the height of whichever form showed.
    await page.click('button.record-button[data-kind="sale"]');
    await sheetReady('Record a sale', 'Record a sale');
    await page.type(inField('#sale-form', 'Trays'), '4');
    const geometry = () => page.evaluate(`(() => {
      const body = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)});
      const panel = body.parentElement.getBoundingClientRect();
      const control = document.querySelector('[aria-label="Entry type"]').getBoundingClientRect();
      return { height: panel.height, top: panel.top, control: control.top };
    })()`);
    const onSale = await geometry();
    await setType('expense');
    check('switching to Expense changes the title', await until(`document.querySelector(${JSON.stringify(`${SHEET} h2`)})?.textContent === 'Record an expense'`), await text(`${SHEET} h2`));
    await page.sleep(300);
    const onExpense = await geometry();
    await setType('harvest');
    await page.sleep(300);
    const onHarvest = await geometry();
    check(
      'the panel is the same height on Sale, Expense and Harvest',
      Math.abs(onSale.height - onExpense.height) <= 1 && Math.abs(onSale.height - onHarvest.height) <= 1,
      `${onSale.height} / ${onExpense.height} / ${onHarvest.height}px`,
    );
    check(
      'and the type control stays where it was',
      Math.abs(onSale.control - onExpense.control) <= 1 && Math.abs(onSale.control - onHarvest.control) <= 1,
      `${onSale.control} / ${onExpense.control} / ${onHarvest.control}px`,
    );
    const reachable = await page.evaluate(`(() => {
      const out = (selector) => !!document.querySelector(selector)?.closest('[inert]') && getComputedStyle(document.querySelector(selector)).visibility === 'hidden';
      return { sale: out('#sale-form'), expense: out('#expense-form'), harvest: out('#harvest-form') };
    })()`);
    check('only the showing form is reachable (the others are inert and invisible)', reachable.sale && reachable.expense && !reachable.harvest, JSON.stringify(reachable));
    await setType('sale');
    await page.sleep(300);
    check('switching type keeps input: Trays still reads 4', (await valueIn('#sale-form', 'Trays')) === '4', await valueIn('#sale-form', 'Trays'));
    await page.click({ text: 'Cancel' });
    check('Cancel asks before discarding', await until(`${CONFIRM_TITLE} === 'Discard this sale?'`), String(await page.evaluate(CONFIRM_TITLE)));
    await page.click({ text: 'Discard' });
    check('Discard closes it', await until(noDialogOpen));

    // Harvest.
    check('Record a harvest opens the sheet under that name', await recordButton('harvest', 'Record a harvest'), await text(`${SHEET} h2`));
    await page.type(inField(HAR, 'Trays harvested'), '34');
    await page.type(inField(HAR, 'Loose eggs harvested'), '12');
    await page.type(inField(HAR, 'Loose eggs rejected'), '24');
    const good = await text(`${HAR} .good-eggs`);
    check('34 trays + 12 pcs less 24 rejected reads the good eggs', good === 'Good eggs: 1,008 (33 trays + 18 pcs)', good);
    const harvestSections = await formSections(HAR);
    // innerText, not textContent: a number field keeps an unseen copy of its
    // value beside it to set its width, and only what's seen counts here.
    const harvestRows = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${HAR} h3 ~ div label`)})].map((el) => el.innerText.trim()).join(' | ')`);
    check('Harvested and Rejected each ask for Trays and Loose eggs', harvestSections.map((s) => s.title).join(' | ') === 'Harvested | Rejected' && harvestSections.every((s) => s.plain) && harvestRows === 'Trays | Loose eggs | Trays | Loose eggs', `${JSON.stringify(harvestSections)} ${harvestRows}`);
    const harvestSave = await readSave();
    check('its button reads Save harvest, in yellow', saveIs(harvestSave, 'Save harvest', 'harvest'), JSON.stringify(harvestSave));
    await shot('17-add-harvest');
    await page.click('button[form="harvest-form"]');
    check('Save confirms "Harvest saved · 1,008 good eggs"', await until(`(${TOAST}) === 'Harvest saved · 1,008 good eggs'`, 5000), await page.evaluate(TOAST));
    check('and the sheet closes', await until(noDialogOpen));
    const L2 = await ledger();
    const savedHarvest = L2.harvests.find((h) => !L1.harvests.some((o) => o.id === h.id));
    check('exactly one harvest was saved, with the right values', L2.harvests.length === L1.harvests.length + 1 && savedHarvest?.harvested === 1032 && savedHarvest.rejected === 24, JSON.stringify(savedHarvest));

    // Harvest validation.
    await recordButton('harvest', 'Record a harvest');
    for (const [part, words] of [['harvested', 'Enter the eggs harvested in whole numbers.'], ['rejected', 'Enter the eggs rejected in whole numbers.']]) {
      await page.type(inField(HAR, `Loose eggs ${part}`), '1.5');
      await page.click('button[form="harvest-form"]');
      check(`1.5 loose eggs ${part} asks for whole numbers`, (await refusedWith(HAR, words)) && (await until(`document.activeElement?.getAttribute('aria-label') === 'Trays ${part}'`)), await text(`${HAR} .field-error`));
      await page.type(inField(HAR, `Loose eggs ${part}`), '');
    }
    await page.type(inField(HAR, 'Loose eggs harvested'), '5');
    await page.type(inField(HAR, 'Loose eggs rejected'), '6');
    await page.click('button[form="harvest-form"]');
    check('rejected over harvested says so', await refusedWith(HAR, "Rejected eggs can't be more than the eggs harvested."), await text(`${HAR} .field-error`));
    check('the sheet stays open and saved nothing', (await exists(SHEET)) && (await ledger()).harvests.length === L2.harvests.length);

    // A failed save keeps what was typed, in both forms.
    await page.setNetwork({ offline: true });
    await page.type(inField(HAR, 'Loose eggs rejected'), '1');
    await page.click('button[form="harvest-form"]');
    check('an offline harvest save shows the error in the sheet', await until(`!!document.querySelector(${JSON.stringify(`${SHEET} [role="alert"]`)})`, 5000), await text(`${SHEET} [role="alert"]`));
    check('in the app\'s own words', (await text(`${SHEET} [role="alert"]`)) === 'Could not save your harvest. Please try again.', await text(`${SHEET} [role="alert"]`));
    check('with the loose eggs harvested still 5', (await valueIn(HAR, 'Loose eggs harvested')) === '5', await valueIn(HAR, 'Loose eggs harvested'));
    await page.setNetwork({ offline: false });
    await page.click({ text: 'Cancel' });
    await until(`${CONFIRM_TITLE} === 'Discard this harvest?'`);
    await page.click({ text: 'Discard' });
    check('Discard closes it', await until(noDialogOpen));

    // Back-dated entries say which day they went to (spec 7.2), as sales do.
    const yesterday = addDays(today, -1);
    const suffix = `· for ${formatShortDate(yesterday)}`;
    const setDate = (form, value) => page.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(`${form} input[aria-label="Date"]`)});
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await recordButton('expense', 'Record an expense');
    await page.type(inField(EXP, 'Per item'), '150');
    await setDate(EXP, '');
    await page.click('button[form="expense-form"]');
    check('an expense with no date asks for one', await refusedWith(EXP, 'Choose a date.'), await text(`${EXP} .field-error`));
    await setDate(EXP, yesterday);
    await page.click('button[form="expense-form"]');
    check(`a back-dated expense's toast ends ${suffix}`, await until(`(${TOAST}).startsWith('Expense saved') && (${TOAST}).endsWith(${JSON.stringify(suffix)})`, 5000), await page.evaluate(TOAST));
    await until(noDialogOpen);
    await recordButton('harvest', 'Record a harvest');
    await page.type(inField(HAR, 'Loose eggs harvested'), '9');
    await setDate(HAR, '');
    await page.click('button[form="harvest-form"]');
    check('a harvest with no date asks for one', await refusedWith(HAR, 'Choose a date.'), await text(`${HAR} .field-error`));
    await setDate(HAR, yesterday);
    await page.click('button[form="harvest-form"]');
    check(`a back-dated harvest's toast ends ${suffix}`, await until(`(${TOAST}).startsWith('Harvest saved') && (${TOAST}).endsWith(${JSON.stringify(suffix)})`, 5000), await page.evaluate(TOAST));
    await until(noDialogOpen);
    await page.mouseAway();
  },

  // The Records tab and Home's Latest section: the first page, Show
  // more, the filters and their totals line, search, the empty states, what
  // the tab remembers, and the unpaid row. Expected values come from
  // the lib functions the client uses, applied to the ledger as it is now
  // (earlier sections saved entries to the same mock).
  async activity() {
    const E = activityEntries(await ledger());
    const ROWS = '.activity-row';
    const SEARCH = 'input[type="search"][aria-label="Search records"]';
    const chip = (value) => `label:has(input[name="activity-filter"][value="${value}"])`;
    const isChecked = (value) => exists(`input[name="activity-filter"][value="${value}"]:checked`);
    const rowCount = () => page.evaluate(`document.querySelectorAll(${JSON.stringify(ROWS)}).length`);
    const rowsBecome = (n) => until(`document.querySelectorAll(${JSON.stringify(ROWS)}).length === ${n}`);
    const totalsBecome = (line) => until(`document.querySelector('.activity-totals')?.textContent === ${JSON.stringify(line)}`);
    const searchValue = () => page.evaluate(`document.querySelector(${JSON.stringify(SEARCH)})?.value ?? null`);
    const onActivity = () => until(heading('Records'));
    const toActivity = async () => { await page.click(`${TABS} a[href="#activity"]`); await onActivity(); };
    const toOverview = async () => { await page.click(`${TABS} a[href="/"]`); await until(heading('Home')); };
    const filtered = (filter, query = '') => filterActivity(E, { filter, query });

    // The first page: 30 rows, and the first day's header with its net.
    await toActivity();
    check('Records says how to add one: a Record button in the title row', await page.evaluate(`(() => { const b = document.querySelector('button.record-entry'); const h = document.querySelector('h1'); if (!b || !h) return false; const r = b.getBoundingClientRect(); const t = h.getBoundingClientRect(); return b.textContent.trim() === 'Record' && r.height >= 44 && r.top < t.bottom && r.bottom > t.top && r.left >= t.right; })()`));
    check('Records has a search field with the right placeholder', (await page.evaluate(`document.querySelector(${JSON.stringify(SEARCH)})?.placeholder`)) === 'Search notes, sizes, items');
    check('All is the chosen filter on a fresh visit', await isChecked('all'));
    // On a phone the fifth filter runs off the edge. The start of its word has
    // to show, or it's a blank grey stub that nobody would swipe to.
    const wordInView = await page.evaluate(`(() => { const text = document.querySelector('input[name="activity-filter"][value="unpaid"]').parentElement.querySelector('[data-label]').firstChild; const range = document.createRange(); range.setStart(text, 0); range.setEnd(text, 1); return Math.round(innerWidth - range.getBoundingClientRect().right); })()`);
    check('the start of the fifth filter, Unpaid, shows at the edge of a 390px screen', wordInView >= 0, `its U ends ${wordInView}px inside the screen`);
    // And at every common phone width the edge cuts through a filter, unless
    // all five fit. If one ended right at the edge, the row would look complete.
    const looksComplete = [];
    for (const width of [320, 360, 375, 390, 412, 430]) {
      await page.setViewport(width, 844);
      await page.sleep(150);
      const chips = await page.evaluate(`[...document.querySelectorAll('label:has(input[name="activity-filter"])')].map((el) => { const r = el.getBoundingClientRect(); return { inside: Math.round(innerWidth - r.left), outside: Math.round(r.right - innerWidth) }; })`);
      const allFit = chips.every((c) => c.outside <= 0);
      if (!allFit && !chips.some((c) => c.inside >= 16 && c.outside >= 8)) looksComplete.push(`${width}px: ${JSON.stringify(chips.slice(-2))}`);
    }
    await page.setViewport(390, 844);
    await page.sleep(150);
    check('at every phone width the edge cuts through a filter, so the row looks like it goes on', looksComplete.length === 0, looksComplete.join('; '));
    check(`the first page holds ${Math.min(30, E.length)} rows`, (await rowCount()) === Math.min(30, E.length), String(await rowCount()));
    const { groups } = groupByDay(E, { today, limit: 30 });
    const header = await text('.day-header');
    const expectedHeader = groups[0].net === null ? [groups[0].label] : [groups[0].label, formatSigned(groups[0].net)];
    check('the first day header shows its label and net', expectedHeader.every((part) => header.includes(part)), `${header} vs ${expectedHeader.join(' + ')}`);
    const headerStyle = await page.evaluate(`(() => { const style = getComputedStyle(document.querySelector('.day-header')); return { size: style.fontSize, transform: style.textTransform }; })()`);
    check('day headers are 16px and in their own case', headerStyle.size === '16px' && headerStyle.transform === 'none', JSON.stringify(headerStyle));
    // Every row of the first page, against its entry: what it's called, that
    // the whole title shows, how tall it is, and what its tile looks like.
    const readRows = () => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(ROWS)})].map((row) => {
      const title = row.querySelector('.row-title');
      const svg = row.querySelector('svg');
      return {
        title: title.textContent, cut: title.scrollWidth > title.clientWidth || title.scrollHeight > title.clientHeight,
        height: Math.round(row.getBoundingClientRect().height), tag: row.querySelector('.unpaid-tag')?.textContent ?? null,
        tile: getComputedStyle(svg.parentElement).backgroundColor, icon: svg.getAttribute('class'),
      };
    })`);
    const TILE = { sale: 'rgb(54, 217, 138)', expense: 'rgb(255, 122, 92)', harvest: 'rgb(255, 201, 61)' };
    const ICON = { Feeds: 'lucide-wheat', 'Fly Trap': 'lucide-bug', 'Medicines/Vitamins': 'lucide-pill', Others: 'lucide-package' };
    const KIND_ICONS = { sale: 'lucide-hand-coins', harvest: 'lucide-egg' };
    const iconOf = (entry) => ICON[entry.record.item] ?? KIND_ICONS[entry.kind];
    // The rows that don't match their entries, by `test(row, entry)`.
    const wrongRows = (rows, entries, test) => rows.filter((row, i) => !test(row, entries[i])).map((row) => JSON.stringify(row)).slice(0, 3);
    const firstRows = await readRows();
    const firstEntries = E.slice(0, 30);
    const mistitled = wrongRows(firstRows, firstEntries, (row, entry) => row.title === entry.title);
    check('every row says what happened, as "Sold 9 trays of Jumbo"', firstRows.length === firstEntries.length && mistitled.length === 0 && firstRows.some((row) => /^Sold .+ of /.test(row.title)), mistitled.join(' ') || firstRows[0]?.title);
    check('and no title is cut off', firstRows.every((row) => !row.cut), firstRows.filter((row) => row.cut).map((row) => row.title).join(' | '));
    const heights = firstRows.map((row) => row.height);
    check('rows are at least 60px and at most 90px tall', Math.min(...heights) >= 60 && Math.max(...heights) <= 90, `${Math.min(...heights)} to ${Math.max(...heights)}px`);
    const mistiled = wrongRows(firstRows, firstEntries, (row, entry) => row.tile === TILE[entry.kind] && row.icon.split(' ').includes(iconOf(entry)));
    check('each row\'s tile wears its kind\'s colour, and its item\'s icon', mistiled.length === 0, mistiled.join(' '));
    const mistagged = wrongRows(firstRows, firstEntries, (row, entry) => row.tag === (entry.pending ? 'Unpaid' : null));
    check('only unpaid sales carry the Unpaid tag', mistagged.length === 0, mistagged.join(' '));
    check('the All view with no search has no totals line', !(await exists('.activity-totals')));
    await page.mouseAway();
    await shot('18-activity-all');
    // Show more, from the keyboard. Focus moves to the first row it brings
    // in, where the owner was heading. The button goes once the last page is
    // in, and focus used to fall to the page with it.
    if (E.length > 30) {
      await page.evaluate(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Show more').focus()`);
      await page.press('Enter');
      await rowsBecome(Math.min(60, E.length));
    }
    check(`Show more brings it to ${Math.min(60, E.length)} rows`, (await rowCount()) === Math.min(60, E.length), String(await rowCount()));
    const FOCUSED_ROW = `(() => {
      const el = document.activeElement;
      return { row: [...document.querySelectorAll(${JSON.stringify(ROWS)})].indexOf(el) + 1, focused: el === document.body ? 'the page' : el?.textContent.trim().slice(0, 40) };
    })()`;
    const afterMore = await page.evaluate(FOCUSED_ROW);
    check('and focus moves to row 31, the first it brought in', E.length <= 30 || afterMore.row === 31, JSON.stringify(afterMore));
    // The same from the last page's press, which takes the button away.
    const SHOW_MORE = `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Show more')`;
    let lastPress = null;
    for (let i = 0; i < 10 && (await page.evaluate(`!!${SHOW_MORE}`)); i++) {
      const before = await rowCount();
      await page.evaluate(`${SHOW_MORE}.focus()`);
      await page.press('Enter');
      await rowsBecome(Math.min(before + 30, E.length));
      lastPress = { before, ...(await page.evaluate(FOCUSED_ROW)), gone: !(await page.evaluate(`!!${SHOW_MORE}`)) };
    }
    check('and from the last page\'s press, which takes Show more away, to the first row it brought in', lastPress === null || (lastPress.gone && lastPress.row === lastPress.before + 1), JSON.stringify(lastPress));

    // Ruling R36: a new filter or search starts at the first page again.
    await page.click(chip('sales'));
    await rowsBecome(Math.min(30, filtered('sales').length));
    check('choosing a chip after Show more starts again at the first page', (await rowCount()) === Math.min(30, filtered('sales').length), String(await rowCount()));
    const salesLine = activityTotals(filtered('sales'), 'sales', false);
    await totalsBecome(salesLine);
    check('Sales shows its totals line', (await text('.activity-totals')) === salesLine, `${await text('.activity-totals')} vs ${salesLine}`);
    await page.click(chip('all'));
    await rowsBecome(Math.min(30, E.length));
    if (E.length > 30) {
      await page.click({ text: 'Show more' });
      await rowsBecome(Math.min(60, E.length));
      await page.type(SEARCH, 'e');
      const eMatches = filtered('all', 'e').length;
      await rowsBecome(Math.min(30, eMatches));
      check('typing a search after Show more starts again at the first page', (await rowCount()) === Math.min(30, eMatches), `${await rowCount()} rows for ${eMatches} matches`);
      await page.type(SEARCH, '');
      await rowsBecome(Math.min(30, E.length));
    }

    // Unpaid.
    await page.click(chip('unpaid'));
    const unpaidRows = filtered('unpaid');
    const unpaidLine = activityTotals(unpaidRows, 'unpaid', false);
    await totalsBecome(unpaidLine);
    check('Unpaid shows its totals line', (await text('.activity-totals')) === unpaidLine, `${await text('.activity-totals')} vs ${unpaidLine}`);
    const unpaidAll = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(ROWS)})].every((row) => row.querySelector('.unpaid-tag')?.textContent === 'Unpaid')`);
    check('every Unpaid row says Unpaid', unpaidRows.length > 0 && unpaidAll && (await rowCount()) === Math.min(30, unpaidRows.length), `${await rowCount()} rows`);
    check('the Unpaid chip carries the count', (await text(chip('unpaid'))) === `Unpaid ${unpaidRows.length}`, await text(chip('unpaid')));
    check('filtered lists show no day net', !(await exists('.day-header .day-net')));
    await page.mouseAway();
    await shot('19-activity-unpaid');

    // Every kind of expense keeps its own icon.
    await page.click(chip('expenses'));
    const expenseEntries = filtered('expenses').slice(0, 30);
    await rowsBecome(expenseEntries.length);
    const expenseRows = await readRows();
    const wrongIcons = wrongRows(expenseRows, expenseEntries, (row, entry) => row.title === entry.title && row.icon.split(' ').includes(iconOf(entry)));
    check('every expense shows the icon of what was bought', wrongIcons.length === 0 && new Set(expenseRows.map((row) => row.icon)).size > 1, wrongIcons.join(' '));

    // Search.
    await page.click(chip('all'));
    await page.type(SEARCH, 'aling');
    const aling = filtered('all', 'aling').length;
    const alingLine = activityTotals(filtered('all', 'aling'), 'all', true);
    await totalsBecome(alingLine);
    check(`searching "aling" reads ${alingLine}`, (await text('.activity-totals')) === alingLine && /^\d[\d,]* results?$/.test(alingLine ?? ''), await text('.activity-totals'));
    check('and shows those rows', (await rowCount()) === Math.min(30, aling), `${await rowCount()} rows for ${aling} matches`);
    check('a Clear search button shows while the field has text', await exists('button[aria-label="Clear search"]'));
    await page.type(SEARCH, 'zzzz');
    await until(`document.body.innerText.includes('No results for')`);
    check('a search with no match says so', (await text('.empty-state p')) === 'No results for "zzzz"', await text('.empty-state p'));
    await page.mouseAway();
    await shot('20-activity-no-results');
    await page.click('.empty-state button');
    await rowsBecome(Math.min(30, E.length));
    check('Clear search empties the field', (await searchValue()) === '', String(await searchValue()));
    // It goes with the empty list it sits in, so focus moves to the field,
    // as the x sends it, rather than falling to the page.
    check('and puts focus back in the field', await until(`document.activeElement === document.querySelector(${JSON.stringify(SEARCH)})`), await page.evaluate(`document.activeElement === document.body ? 'the page' : document.activeElement?.tagName`));
    check('and brings the rows back', (await rowCount()) === Math.min(30, E.length), String(await rowCount()));
    check('the clear button goes with the text', !(await exists('button[aria-label="Clear search"]')));
    await page.type(SEARCH, 'zzzz');
    await until(`!!document.querySelector('button[aria-label="Clear search"]')`);
    await page.click('button[aria-label="Clear search"]');
    check('the x button clears it too, and puts focus back in the field', await until(`document.querySelector(${JSON.stringify(SEARCH)})?.value === '' && document.activeElement === document.querySelector(${JSON.stringify(SEARCH)})`));

    // Sizes: chips 36px, search text at least 16px, rows at least 60px.
    const sizes = await page.evaluate(`(() => {
      const r = (el) => el.getBoundingClientRect();
      const chips = [...document.querySelectorAll('input[name="activity-filter"]')].map((el) => Math.round(r(el.closest('label')).height));
      const search = document.querySelector(${JSON.stringify(SEARCH)});
      const row = document.querySelector(${JSON.stringify(ROWS)});
      return { chips, font: parseFloat(getComputedStyle(search).fontSize), row: Math.round(r(row).height), page: document.documentElement.scrollWidth <= document.documentElement.clientWidth };
    })()`);
    check('the five chips are 36px tall', sizes.chips.length === 5 && sizes.chips.every((h) => h === 36), sizes.chips.join(' '));
    check('the search text is at least 16px', sizes.font >= 16, `${sizes.font}px`);
    check('a row is at least 60px tall, and the page is no wider than the screen', sizes.row >= 60 && sizes.page, `${sizes.row}px`);

    // Memory: the filter survives a trip to Home.
    await page.click(chip('expenses'));
    await toOverview();
    await toActivity();
    check('the filter is remembered after a trip to Home', await isChecked('expenses'));
    await page.click(chip('all'));

    // The shortcut from Home.
    await toOverview();
    await page.click('.unpaid-row');
    await onActivity();
    check('the unpaid row opens Records on Unpaid', await isChecked('unpaid'));
    // Unpaid is the last filter, past the edge of a phone until the row is
    // scrolled. Arriving on it has to show which filter is on.
    await page.sleep(400);
    const chosenChip = await page.evaluate(`(() => { const r = document.querySelector('input[name="activity-filter"]:checked').parentElement.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), innerWidth]; })()`);
    check('and the chosen filter is in view', chosenChip[0] >= 0 && chosenChip[1] <= chosenChip[2], chosenChip.join(' '));

    // Latest.
    await toOverview();
    const latest = await page.evaluate(`[...document.querySelectorAll('section.latest .activity-row .row-title')].map((el) => el.textContent.trim())`);
    const expectedLatest = E.slice(0, 3).map((e) => e.title);
    check('See all is drawn as something to tap: weight 800', (await weightOf('See all')) >= 800, String(await weightOf('See all')));
    const gapUnder = (section) => page.evaluate(`(() => { const s = document.querySelector(${JSON.stringify(section)}); return Math.round(s.querySelector('ul').getBoundingClientRect().top - s.querySelector('h2').getBoundingClientRect().bottom); })()`);
    check('Latest records sits as close to its list as Details does, See all or not', (await gapUnder('section.latest')) === (await gapUnder('section.details')), `${await gapUnder('section.latest')}px vs ${await gapUnder('section.details')}px`);
    check('Latest records shows the three newest entries', JSON.stringify(latest) === JSON.stringify(expectedLatest), `${latest.join(' | ')} vs ${expectedLatest.join(' | ')}`);
    await page.evaluate(`document.querySelector('section.latest')?.scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await page.mouseAway();
    await shot('21-overview-latest');
    await page.click({ text: 'See all' });
    await onActivity();
    check('See all opens Records on All with an empty search', (await isChecked('all')) && (await searchValue()) === '', `search "${await searchValue()}"`);
    await toOverview();

    // Nothing recorded yet: Records says what will show up and offers the
    // same three buttons as Home.
    await withMock({ days: 0 }, async () => {
      check('with nothing recorded, Home\'s list says what it\'s for', (await text('section.latest')) === 'Latest recordsYour newest records show up here.', await text('section.latest'));
      const kindsOffered = () => page.evaluate(`[...document.querySelectorAll('.empty-state .record-button')].map((el) => el.dataset.kind).join(' ')`);
      await toActivity();
      check('and Records reads No records yet., with the three Record buttons', (await text('.empty-state h2')) === 'No records yet.' && (await kindsOffered()) === 'sale expense harvest', `${await text('.empty-state')} · ${await kindsOffered()}`);
      await page.mouseAway();
      await shot('21b-records-empty');
      // With only a sale saved, a kind with nothing in it offers its own button.
      const saved = await page.evaluate(`fetch(${JSON.stringify(`${mock.url}/api/sales`)}, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eggSize: 'Large', quantity: 30, pricePerEgg: 7, totalPrice: 210, status: 'paid', date: ${JSON.stringify(today)} }) }).then((r) => r.status)`);
      check('the test sale was saved', saved === 201, String(saved));
      await page.goto(`${mock.url}/`);
      await page.waitFor(TABS);
      await toActivity();
      await page.click(chip('expenses'));
      check('Expenses with none says so and offers one button', (await until(`document.querySelector('.empty-state p')?.textContent === 'No expenses yet. Record one and it shows up here.'`)) && (await kindsOffered()) === 'expense', `${await text('.empty-state')} · ${await kindsOffered()}`);
      await page.evaluate(`document.querySelector('.empty-state .record-button')?.focus()`);
      await page.press('Enter');
      check('which opens the sheet on Expense', (await sheetReady('Record an expense', 'the empty list\'s button')) && (await exists('input[name="entry-type"][value="expense"]:checked')));
      // Saving it takes the empty screen away, and the button with it. The
      // keyboard carries on from Record in the title row, not from the page.
      await page.type('#expense-form input[aria-label="Per item"]', '100');
      await page.click('button[form="expense-form"]');
      await until(noDialogOpen);
      await rowsBecome(1);
      const carriesOn = await page.evaluate(`document.activeElement === document.body ? 'the page' : document.activeElement?.className`);
      check('once it\'s saved, the button is gone and focus is on Record', !(await exists('.empty-state')) && /\brecord-entry\b/.test(carriesOn), carriesOn);
    });
  },

  // The entry details sheet: what each kind shows, Mark as paid, Edit, Delete
  // (with the question first), and a very long note on a small phone (Review
  // Focus 5). Expected values come from the lib functions the client uses,
  // applied to the ledger as it is now (earlier sections saved and changed
  // entries in the same mock), and each row is found by its place in the DOM.
  async details() {
    const ROWS = '.activity-row';
    const TOAST = `([...document.querySelectorAll('.toast')].pop()?.textContent ?? '').trim()`;
    const CONFIRM = 'dialog.confirm[open]';
    const chip = (value) => `label:has(input[name="activity-filter"][value="${value}"])`;
    const toActivity = async () => {
      if ((await text('h1')) !== 'Records') { await page.click(`${TABS} a[href="#activity"]`); await until(heading('Records')); }
    };
    // Chooses a filter, waits for the list to be that filter's first page and
    // returns the entries it should hold.
    async function showFilter(filter) {
      await toActivity();
      await page.click(chip(filter));
      const matches = filterActivity(activityEntries(await ledger()), { filter, query: '' });
      await until(`document.querySelectorAll(${JSON.stringify(ROWS)}).length === ${Math.min(30, matches.length)}`);
      return matches;
    }
    // Opens the nth row, then waits for the sheet to settle.
    async function openRow(index) {
      await page.evaluate(`(() => { const row = document.querySelectorAll(${JSON.stringify(ROWS)})[${index}]; row.scrollIntoView({ block: 'center', behavior: 'instant' }); row.click(); })()`);
      await sheetReady(null, `row ${index + 1}`, 450);
    }
    const sheetText = async () => norm(await page.evaluate(`document.querySelector(${JSON.stringify(SHEET)})?.textContent ?? ''`));
    const title = () => text(`${SHEET} h2`);
    const sheetTitleIs = (name) => until(`document.querySelector(${JSON.stringify(`${SHEET} h2`)})?.textContent === ${JSON.stringify(name)}`, 3000);
    const hasButton = (label) => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${SHEET} button`)})].some((b) => b.textContent.trim() === ${JSON.stringify(label)})`);
    // Clicks a button by its words. `times` clicks land in the same instant,
    // like a double tap that arrives before the screen has redrawn.
    const pressButton = (label, { within = SHEET, times = 1 } = {}) => page.evaluate(`(() => {
      const b = [...document.querySelectorAll(${JSON.stringify(`${within} button`)})].find((el) => el.textContent.trim() === ${JSON.stringify(label)});
      for (let i = 0; i < ${times}; i++) b.click();
    })()`);
    const closeDetails = async () => { await pressButton('Done'); return until(noDialogOpen); };
    // What the sheet opens with: the tile, the record's title and the amount,
    // from the top down, plus the pink tag and the Mark as paid button when
    // the sale is unpaid. `list` is the first block of rows under them.
    const readHead = () => page.evaluate(`(() => {
      const sheet = document.querySelector(${JSON.stringify(SHEET)});
      const box = (el) => { const r = el?.getBoundingClientRect(); return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), fill: getComputedStyle(el).backgroundColor } : null; };
      const amount = sheet.querySelector('.details-amount');
      const tag = sheet.querySelector('.unpaid-tag');
      return {
        words: sheet.querySelector('.details-title')?.textContent ?? null,
        tile: box(amount.parentElement.querySelector('[aria-hidden="true"]')),
        title: box(sheet.querySelector('.details-title')),
        amount: box(amount),
        tag: tag && { ...box(tag), words: tag.textContent.trim() },
        pay: box([...sheet.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Mark as paid')),
        list: box(sheet.querySelector('ul')),
      };
    })()`);
    // It opens with the words that were tapped, between the tile and the amount.
    const opensWith = (head, entry) => head.words === entry.title && head.tile.fill === KIND_COLOURS[entry.kind] && head.tile.bottom <= head.title.top && head.title.bottom <= head.amount.top;
    // Whether the button with these words draws an icon beside them, hidden
    // from screen readers, which already read the words.
    const hasIcon = (label) => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${SHEET} button`)})].find((b) => b.textContent.trim() === ${JSON.stringify(label)})?.querySelector('svg')?.getAttribute('aria-hidden') === 'true'`);

    // A paid sale.
    let rows = await showFilter('all');
    const paid = rows.slice(0, 30).findIndex((e) => e.kind === 'sale' && !e.pending);
    await openRow(paid);
    check('opening a paid sale shows the Sale title', (await title()) === 'Sale', await title());
    check('.details-amount is the row\'s amount', (await text('.details-amount')) === rows[paid].amountText, `${await text('.details-amount')} vs ${rows[paid].amountText}`);
    const paidHead = await readHead();
    check('it opens with the words that were tapped, between a green tile and the amount', opensWith(paidHead, rows[paid]), `${rows[paid].title} ${JSON.stringify(paidHead)}`);
    const body = await sheetText();
    check('the details say Paid', body.includes('Paid') && !body.includes('Unpaid'), body.slice(0, 80));
    check('Edit and Delete show, and Mark as paid does not', (await hasButton('Edit')) && (await hasButton('Delete')) && !(await hasButton('Mark as paid')));
    check('they are drawn as something to tap: weight 800', (await weightOf('Edit')) >= 800 && (await weightOf('Delete')) >= 800, `${await weightOf('Edit')} ${await weightOf('Delete')}`);
    check('Edit and Delete each have an icon, hidden from screen readers', (await hasIcon('Edit')) && (await hasIcon('Delete')));
    const labels = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${SHEET} .list-row-label`)})].map((el) => el.textContent.trim())`);
    const wanted = ['Date', 'Size', 'Quantity', 'Per tray', 'Per egg', 'Total', 'Note', 'Added'];
    check('a sale lists its date, size, quantity, prices, note and when it was added', JSON.stringify(labels) === JSON.stringify(wanted), labels.join(' | '));
    const listRoles = await page.evaluate(`({
      sheet: [...document.querySelectorAll(${JSON.stringify(`${SHEET} ul`)})].map((ul) => ul.getAttribute('role')),
      page: [...document.querySelectorAll('ul')].filter((ul) => !ul.closest('dialog')).map((ul) => ul.getAttribute('role')),
    })`);
    check('the details\' lists and Records\' days each say role="list"', listRoles.sheet.length >= 2 && listRoles.page.length >= 1 && [...listRoles.sheet, ...listRoles.page].every((role) => role === 'list'), JSON.stringify(listRoles));
    await shot('22-details-paid');
    check('Done closes it', await closeDetails());

    // Mark as paid, under the Unpaid filter.
    const unpaidRows = await showFilter('unpaid');
    const owed = unpaidSummary((await ledger()).sales).count;
    await openRow(0);
    const inks = await page.evaluate(`['${ROWS} .tabular-nums', '.details-amount'].map((s) => getComputedStyle(document.querySelector(s)).color)`);
    check('its amount is the same colour as in the list', inks[0] === inks[1], inks.join(' vs '));
    check('an unpaid sale says Unpaid · utang', (await sheetText()).includes('Unpaid · utang'), (await sheetText()).slice(0, 80));
    check('and offers Mark as paid', await hasButton('Mark as paid'));
    const owedHead = await readHead();
    check('it opens with that sale\'s words, and Unpaid · utang is the pink tag', opensWith(owedHead, unpaidRows[0]) && owedHead.tag?.words === 'Unpaid · utang' && owedHead.tag.fill === KIND_COLOURS.utang, JSON.stringify(owedHead));
    const { pay, tag, list } = owedHead;
    check('Mark as paid is a big green button right under the amount and its tag, as wide as the rows below',
      pay?.fill === KIND_COLOURS.sale && pay.bottom - pay.top >= 44 && pay.top >= tag?.bottom && pay.top - tag.bottom <= 24 && pay.bottom <= list.top && pay.left === list.left && pay.right === list.right, JSON.stringify(owedHead));
    await shot('23-details-unpaid');
    // The server answers after 1.5s, so the progress stays on screen to be
    // seen, and a double tap and two Escapes have time to try their luck.
    await page.setNetwork({ latency: 1500 });
    await pressButton('Mark as paid', { times: 2 });
    check('while it works the action says Marking…', await until(`document.querySelector(${JSON.stringify(SHEET)})?.textContent.includes('Marking…')`, 2000));
    await page.press('Escape');
    await page.press('Escape');
    await page.sleep(300); // a forced close is undone a moment after it happens
    check('and the sheet cannot be dismissed meanwhile', await exists(SHEET));
    await page.setNetwork({});
    check('Mark as paid toasts Marked as paid', await until(`(${TOAST}) === 'Marked as paid'`, 8000), await page.evaluate(TOAST));
    const toastOnTop = await page.evaluate(`(() => {
      const el = [...document.querySelectorAll('.toast')].pop();
      const r = el?.getBoundingClientRect();
      const hit = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { onTop: !!hit && el.contains(hit), sheetOpen: !!document.querySelector(${JSON.stringify(SHEET)}) };
    })()`);
    check('the toast is on top of the open details sheet', toastOnTop.onTop && toastOnTop.sheetOpen, JSON.stringify(toastOnTop));
    check('the sheet then says Paid', await until(`!document.querySelector(${JSON.stringify(SHEET)}).textContent.includes('Unpaid')`, 3000) && (await sheetText()).includes('Paid'));
    const settled = await readHead();
    check('and the pink tag and the button are gone', settled.tag === null && settled.pay === null, JSON.stringify(settled));
    check('the second tap showed no error', !(await exists(`${SHEET} [role="alert"]`)));
    check('and the ledger has one unpaid sale fewer', unpaidSummary((await ledger()).sales).count === owed - 1, `${owed} -> ${unpaidSummary((await ledger()).sales).count}`);
    await closeDetails();

    // A failed Mark as paid keeps the sheet open with a banner. Another
    // unpaid sale is saved straight to the mock, and the page reloaded so the
    // app knows about it (a reload to the same address with a #fragment would
    // only scroll).
    const post = (body) => page.evaluate(`fetch(${JSON.stringify(`${mock.url}/api/sales`)}, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(${JSON.stringify(body)}) }).then((r) => r.status)`);
    const reload = async () => { await page.goto(`${mock.url}/`); await page.waitFor(TABS); };
    {
      await post({ eggSize: 'Large', quantity: 30, pricePerEgg: 7, date: today, status: 'pending' });
      await reload();
      await showFilter('unpaid');
      await openRow(0);
      await page.failRequests(`${mock.url}/api/sales`, { after: 300 });
      await pressButton('Mark as paid');
      check('a failed Mark as paid shows a banner in the sheet', await until(`!!document.querySelector(${JSON.stringify(`${SHEET} [role="alert"]`)})`, 5000), await text(`${SHEET} [role="alert"]`));
      check('in the app\'s own words', (await text(`${SHEET} [role="alert"]`)) === 'Could not mark this sale as paid. Please try again.', await text(`${SHEET} [role="alert"]`));
      check('and the sheet is still open, still unpaid', (await exists(SHEET)) && (await sheetText()).includes('Unpaid · utang'));
      await page.failRequests(null);
      await closeDetails();
    }

    // A harvest has nothing to edit.
    rows = await showFilter('harvests');
    await openRow(0);
    check('a harvest opens with the Harvest title', (await title()) === 'Harvest', await title());
    check('and offers no Edit, only Delete', !(await hasButton('Edit')) && (await hasButton('Delete')));
    const harvestHead = await readHead();
    check('and with its own words, under a yellow tile', opensWith(harvestHead, rows[0]), `${rows[0].title} ${JSON.stringify(harvestHead)}`);
    check('its amount is the eggs harvested', (await text('.details-amount')) === rows[0].amountText, await text('.details-amount'));
    await shot('24-details-harvest');
    await closeDetails();

    // On a small phone Edit is reached by scrolling down, and the form that
    // takes the details' place has to start at its own top. The same going back.
    rows = await showFilter('all');
    await page.setViewport(360, 740);
    await openRow(rows.slice(0, 30).findIndex((e) => e.kind === 'sale'));
    const BODY = `document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)})`;
    const toEnd = () => page.evaluate(`(() => { const body = ${BODY}; body.scrollTop = body.scrollHeight; return Math.round(body.scrollTop); })()`);
    const starts = { detailsScrolled: await toEnd() };
    await pressButton('Edit');
    await sheetTitleIs('Edit sale');
    await page.sleep(200);
    starts.form = await page.evaluate(`Math.round(${BODY}.scrollTop)`);
    starts.formScrolled = await toEnd();
    await pressButton('Cancel');
    await sheetTitleIs('Sale');
    await page.sleep(200);
    starts.details = await page.evaluate(`Math.round(${BODY}.scrollTop)`);
    check('Edit on a small phone opens the form at its top, and Cancel the details at theirs', starts.detailsScrolled > 0 && starts.form === 0 && starts.formScrolled > 0 && starts.details === 0, JSON.stringify(starts));
    await closeDetails();
    await page.setViewport(390, 844);
    await page.sleep(200);

    // Edit. The list has changed since the first look (a sale was marked paid
    // and another saved), so the row is found again.
    rows = await showFilter('all');
    await openRow(rows.slice(0, 30).findIndex((e) => e.kind === 'sale' && !e.pending));
    const amountShown = await text('.details-amount');
    await pressButton('Edit');
    check('Edit opens the Edit sale form', await sheetTitleIs('Edit sale'), await title());
    const editSave = await readSave();
    check('its button reads Save changes, in the sale\'s green', saveIs(editSave, 'Save changes', 'sale'), JSON.stringify(editSave));
    check('with no entry-type segments', !(await exists('input[name="entry-type"]')));
    // Its prices read the way money reads everywhere: the total as the
    // details showed it, grouped in thousands.
    const editTotal = await page.evaluate(`document.querySelector('#edit-form input[aria-label="Total"]')?.value ?? null`);
    check('its Total reads as the details showed the amount, grouped', editTotal !== null && `₱${editTotal}` === amountShown.replace(/^[+−]/, ''), `${editTotal} vs ${amountShown}`);
    await page.type('#edit-form input[aria-label="Note"]', 'Thrown away');
    await pressButton('Cancel');
    check('Cancel with changes asks Discard your changes?', await until(`document.querySelector(${JSON.stringify(`${CONFIRM} h2`)})?.textContent === 'Discard your changes?'`, 3000));
    // A history Back (the browser's Back button, Alt+←, Safari's swipe) while
    // a question is up answers it as Android's Back does, with its safe
    // answer. Here it used to put a second "Discard your changes?" on top,
    // whose Discard closed the sheet and left the first one behind.
    const QUESTIONS_AFTER_BACK = `({
      questions: document.querySelectorAll(${JSON.stringify(CONFIRM)}).length,
      sheet: ${SHEET_TITLE},
      note: document.querySelector('#edit-form input[aria-label="Note"]')?.value ?? null,
    })`;
    await back();
    await until(`document.querySelectorAll(${JSON.stringify(CONFIRM)}).length === 0`, 1500);
    await page.sleep(300); // and nothing opens a moment later
    const backFromDiscard = await page.evaluate(QUESTIONS_AFTER_BACK);
    check('a history Back while Discard your changes? is up answers Keep editing: no question left, the edit and its note kept', backFromDiscard.questions === 0 && backFromDiscard.sheet === 'Edit sale' && !!backFromDiscard.note?.includes('Thrown away'), JSON.stringify(backFromDiscard));
    // A failed run can leave one or two questions up.
    for (let i = 0; i < 2 && (await exists(CONFIRM)); i++) { await pressButton('Keep editing', { within: CONFIRM }); await page.sleep(300); }
    await pressButton('Cancel');
    await until(`document.querySelector(${JSON.stringify(`${CONFIRM} h2`)})?.textContent === 'Discard your changes?'`, 3000);
    await pressButton('Discard', { within: CONFIRM });
    check('Discard returns to the details, without the note', (await sheetTitleIs('Sale')) && (await text('.details-note')) !== 'Thrown away', await text('.details-note'));
    await pressButton('Edit');
    await until(`!!document.querySelector('#edit-form')`);
    await page.type('#edit-form input[aria-label="Note"]', 'Edited by smoke test');
    await page.click('button[form="edit-form"]');
    check('Save toasts Changes saved', await until(`(${TOAST}) === 'Changes saved'`, 5000), await page.evaluate(TOAST));
    check('and returns to the details, showing the note', await until(`document.querySelector('.details-note')?.textContent === 'Edited by smoke test'`, 3000), await text('.details-note'));
    check('the ledger holds the new note', (await ledger()).sales.some((s) => s.description === 'Edited by smoke test'));
    await closeDetails();

    // Delete: it asks first.
    const expenseRows = await showFilter('expenses');
    const expensesBefore = (await ledger()).expenses.length;
    await openRow(0);
    // Like every sheet and question, these open with focus on their title.
    const detailsFocus = await page.evaluate(FOCUSED);
    const expenseHead = await readHead();
    check('an expense opens with its own words, under a coral tile', opensWith(expenseHead, expenseRows[0]), `${expenseRows[0].title} ${JSON.stringify(expenseHead)}`);
    check('the details sheet opens with focus on its title, not on a button', detailsFocus.tag === 'H2' && detailsFocus.text === 'Expense' && detailsFocus.ring === 'none', JSON.stringify(detailsFocus));
    await pressButton('Delete');
    check('Delete asks Delete this expense?', await until(`document.querySelector(${JSON.stringify(`${CONFIRM} h2`)})?.textContent === 'Delete this expense?'`, 3000), await text(`${CONFIRM} h2`));
    const deleteFocus = await page.evaluate(FOCUSED);
    check('and opens with focus on its title, not on Cancel or Delete', deleteFocus.tag === 'H2' && deleteFocus.text === 'Delete this expense?' && deleteFocus.ring === 'none', JSON.stringify(deleteFocus));
    check('and says it can\'t be undone', (await text(`${CONFIRM} p`)) === "This can't be undone.", await text(`${CONFIRM} p`));
    await page.sleep(300);
    await shot('25-details-delete-confirm');
    await pressButton('Cancel', { within: CONFIRM });
    check('Cancel keeps the entry and the sheet', (await until(`!document.querySelector(${JSON.stringify(CONFIRM)})`)) && (await exists(SHEET)) && (await ledger()).expenses.length === expensesBefore);
    // A history Back answers this question as Cancel too. It used to close
    // the sheet and leave the question up over the page, where its Delete
    // still deleted the entry the owner had just left.
    await pressButton('Delete');
    await until(`!!document.querySelector(${JSON.stringify(CONFIRM)})`);
    await back();
    await until(`document.querySelectorAll(${JSON.stringify(CONFIRM)}).length === 0`, 1500);
    await page.sleep(300);
    const backFromDelete = await page.evaluate(QUESTIONS_AFTER_BACK);
    const expensesAfterBack = (await ledger()).expenses.length;
    check('a history Back while Delete this expense? is up answers Cancel: the question goes, the sheet and the entry stay', backFromDelete.questions === 0 && backFromDelete.sheet === 'Expense' && expensesAfterBack === expensesBefore, JSON.stringify({ ...backFromDelete, expenses: `${expensesBefore} -> ${expensesAfterBack}` }));
    if (await exists(CONFIRM)) { await pressButton('Cancel', { within: CONFIRM }); await until(`!document.querySelector(${JSON.stringify(CONFIRM)})`); }
    // The sheet's history entry is back in place, so the next Back closes
    // the sheet rather than the screen behind it.
    let nextBackCloses = false;
    if (backFromDelete.sheet === 'Expense') {
      await back();
      nextBackCloses = (await until(noDialogOpen)) && (await text('h1')) === 'Records';
    }
    check('and the next Back closes the sheet, with Records still behind it', nextBackCloses, `${await page.evaluate(SHEET_TITLE)} over ${await text('h1')}`);
    await showFilter('expenses');
    await openRow(0);
    await pressButton('Delete');
    await until(`!!document.querySelector(${JSON.stringify(CONFIRM)})`);
    await pressButton('Delete', { within: CONFIRM });
    check('confirming toasts Expense deleted', await until(`(${TOAST}) === 'Expense deleted'`, 5000), await page.evaluate(TOAST));
    check('and closes the sheet', await until(noDialogOpen));
    check('and the ledger has one expense fewer', (await ledger()).expenses.length === expensesBefore - 1, `${expensesBefore} -> ${(await ledger()).expenses.length}`);

    // Closing the sheet closes its question too. A refresh that finds the
    // entry gone (deleted on another phone, say) closes the sheet by itself;
    // the question used to stay up over the page. The entry is deleted
    // straight from the mock, and the app told the page is visible again,
    // which makes it refresh. It refreshes that way at most every 30
    // seconds, so the page's clock is moved on a minute for this one refresh
    // rather than waiting; the reload in the next step starts it afresh.
    {
      const [gone] = await showFilter('expenses');
      await openRow(0);
      await pressButton('Delete');
      await until(`!!document.querySelector(${JSON.stringify(CONFIRM)})`);
      const status = await page.evaluate(`fetch(${JSON.stringify(`${mock.url}/api/expenses/${gone.id}`)}, { method: 'DELETE', credentials: 'include' }).then((r) => r.status)`);
      await page.evaluate(`(() => { const now = Date.now; window.__realNow = now; Date.now = () => now.call(Date) + 60000; })()`);
      await page.evaluate(`document.dispatchEvent(new Event('visibilitychange'))`);
      const allClosed = await until(noDialogOpen, 5000);
      await page.evaluate('Date.now = window.__realNow');
      check('an entry a refresh finds gone, with Delete this expense? up, closes the sheet and the question both', allClosed, `DELETE ${status}; open: ${await page.evaluate(`[...document.querySelectorAll('dialog[open]')].map((d) => d.className.split(' ')[0]).join(', ')`)}`);
      if (await exists(CONFIRM)) await pressButton('Cancel', { within: CONFIRM });
      await until(noDialogOpen);
    }

    // Review Focus 5: a 500-letter note on a 360px phone.
    const note = 'N'.repeat(500);
    const res = await post({ eggSize: 'Large', quantity: 30, pricePerEgg: 7, date: today, status: 'paid', description: note });
    check('the long-note sale was saved', res === 201, String(res));
    await page.setViewport(360, 740);
    await reload();
    await toActivity();
    await until(`document.querySelectorAll(${JSON.stringify(ROWS)}).length > 0`);
    const longRow = await page.evaluate(`(() => {
      const row = document.querySelector(${JSON.stringify(ROWS)});
      const style = getComputedStyle(row.querySelector('.row-subtitle'));
      const root = document.documentElement;
      return { white: style.whiteSpace, overflow: style.textOverflow, height: Math.round(row.getBoundingClientRect().height), fits: root.scrollWidth <= root.clientWidth, note: row.textContent.includes('NNNN') };
    })()`);
    check('in Records the long note is one ellipsised line', longRow.note && longRow.white === 'nowrap' && longRow.overflow === 'ellipsis', JSON.stringify(longRow));
    check('its row is at most 80px tall, and the page is no wider than the screen', longRow.height <= 80 && longRow.fits, JSON.stringify(longRow));
    await openRow(0);
    const longNote = await page.evaluate(`(() => {
      const el = document.querySelector('.details-note');
      const root = document.documentElement;
      const body = document.querySelector(${JSON.stringify(`${SHEET} .sheet-body`)});
      return { length: el.textContent.length, fits: el.scrollWidth <= el.clientWidth, page: root.scrollWidth <= root.clientWidth, sheet: body.scrollWidth <= body.clientWidth };
    })()`);
    check('in the details the whole note wraps inside its row', longNote.length === 500 && longNote.fits && longNote.sheet, JSON.stringify(longNote));
    check('and the page has no horizontal overflow', longNote.page, JSON.stringify(longNote));
    await shot('26-details-long-note');
    await closeDetails();
    await page.setViewport(390, 844);
    await page.sleep(300);
    await page.mouseAway();
  },

  // Nothing is wider than the screen, on the smallest phone and with text at
  // twice its size: Home, Records, the three record forms and a sale's
  // details. #root clips what sticks out sideways, so the widths alone could
  // agree while something was cut off: each thing drawn is checked against
  // the screen's own edges as well.
  async fits() {
    const TOO_WIDE = `(() => {
      const root = document.documentElement;
      const sheet = document.querySelector(${JSON.stringify(SHEET)});
      const body = sheet?.querySelector('.sheet-body');
      const wide = [];
      if (root.scrollWidth > root.clientWidth) wide.push('page ' + root.scrollWidth + ' > ' + root.clientWidth);
      if (body && body.scrollWidth > body.clientWidth) wide.push('sheet ' + body.scrollWidth + ' > ' + body.clientWidth);
      // The filters scroll sideways on purpose. An unseen field, a hidden
      // form and text for screen readers only (1px wide) aren't drawn.
      const scrollsSideways = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p !== body) return true; return false; };
      for (const el of (sheet ?? document.body).querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1 || (r.left >= -0.5 && r.right <= root.clientWidth + 0.5)) continue;
        const style = getComputedStyle(el);
        if (style.visibility === 'hidden' || style.opacity === '0' || scrollsSideways(el)) continue;
        wide.push(el.tagName.toLowerCase() + '.' + String(el.getAttribute('class') ?? '').slice(0, 40) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
      }
      return wide.slice(0, 4);
    })()`;
    const toTab = async (href, name) => { await page.click(`${TABS} a[href="${href}"]`); await until(heading(name)); await page.sleep(300); };
    for (const { width, height, size, where } of [
      { width: 320, height: 640, size: '', where: 'at 320×640' },
      { width: 390, height: 844, size: '200%', where: 'at 390×844 with 200% text' },
      { width: 360, height: 740, size: '200%', where: 'at 360×740 with 200% text' },
    ]) {
      await page.setViewport(width, height);
      await page.evaluate(`document.documentElement.style.fontSize = '${size}'`);
      await page.sleep(300);
      const wide = {};
      const look = async (name) => { wide[name] = await page.evaluate(TOO_WIDE); };
      await toTab('/', 'Home');
      await look('Home');
      for (const kind of ['sale', 'expense', 'harvest']) {
        await page.click(`button.record-button[data-kind="${kind}"]`);
        await sheetReady(null, `Record ${kind}`);
        await look(`${kind} form`);
        await page.click({ text: 'Cancel' });
        await until(noDialogOpen);
      }
      await toTab('#activity', 'Records');
      await look('Records');
      await page.evaluate(`[...document.querySelectorAll('.activity-row')].find((row) => row.textContent.includes('Sold')).click()`);
      await sheetReady('Sale', 'a sale', 450);
      await look("a sale's details");
      await page.click({ text: 'Done' });
      await until(noDialogOpen);
      for (const [name, found] of Object.entries(wide)) check(`${where} nothing in ${name} is wider than the screen`, found.length === 0, found.join(' · '));
    }
    await page.evaluate(`document.documentElement.style.fontSize = ''`);
    // A hint too long for its field ends in "…", not in half a letter.
    const hint = await page.evaluate(`getComputedStyle(document.querySelector('input[type="search"]')).textOverflow`);
    check('a search hint that doesn\'t fit ends in "…"', hint === 'ellipsis', hint);

    // The table's four columns show without scrolling sideways on a 360px
    // phone, or the last one, Profit, would be the one out of sight.
    await page.setViewport(360, 740);
    await toTab('/', 'Home');
    await page.click({ text: 'Table' });
    const tables = {};
    for (const granularity of ['daily', 'weekly', 'monthly', 'yearly']) {
      await page.click(`label:has(input[name="granularity"][value="${granularity}"])`);
      await page.sleep(200);
      tables[granularity] = await page.evaluate(`(() => { const box = document.querySelector('table.profit-table').parentElement; return [box.scrollWidth, box.clientWidth]; })()`);
    }
    check('at 360px the whole table fits its card, by day, week, month and year', Object.values(tables).every(([needs, has]) => needs <= has), JSON.stringify(tables));
    await page.click({ text: 'Chart' });
    await page.setViewport(390, 844);
  },

  // Log out and back in. Watches every frame for the page growing wider than
  // the screen: the login ↔ app slide-in used to stick out 14px, which zooms
  // phones out.
  async signOut() {
    if ((await text('h1')) !== 'Home') {
      await page.click(`${TABS} a[href="/"]`);
      await until(heading('Home'));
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
