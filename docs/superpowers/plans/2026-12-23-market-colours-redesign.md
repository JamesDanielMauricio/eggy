# Market Colours Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Egg Farm Ledger the approved "Market colours" look and a beginner-friendly layout and wording, without changing any feature, figure or saved data.

**Architecture:** Rebuild the screens in place on the existing logic. Colours and type are CSS variables in `client/src/index.css`, so Task 1 restyles the whole app at once; Tasks 2 to 8 then change one screen or sheet each. Wording that depends on data lives in pure functions in `client/src/lib/`, tested without a browser.

**Tech Stack:** React 19, Vite 8, Tailwind 4 (`@theme inline`), `motion`, `lucide-react`, `node --test`, and the headless-browser smoke test in `.claude/skills/run-eggfarm/`.

**Spec:** `docs/superpowers/specs/2026-12-22-market-colours-redesign-design.md`. Read it first. This plan points at its tables (§) instead of repeating them. The picture beside it shows the target; where they differ, the text wins.

## Global Constraints

- **Never run anything in `server/`**: its `.env` points at the live database. Use the mock API.
- **Never push, and never merge to `main`**: that deploys the live app. All work stays on the local branch `market-colours`.
- No new npm packages. No change to the API, the server, the database or any calculation. The tests for pricing, periods, history, series, rows, format and carry-over pass **untouched**.
- Text in rem; inputs at least 16px; tap targets at least 44px (the filter pills on Records stay 36px); layouts hold at 200% text and at 320px wide; reduced motion honoured.
- WCAG 2.2 AA in both themes: text 4.5:1, graphics and state 3:1. Colour never works alone. Sale, expense, harvest and utang colours are fills under `--on-kind`, never text or thin lines.
- All history changes go through `appHistory`. The fixed bars stay portals into `<body>`. `#root { overflow-x: clip }`, the scroll padding and focus moving to a sheet's title all stay.
- Components use the utilities and never ask which theme is on. Comments explain *why*, in plain words: the owner is learning from this code. Update a comment when the code under it changes.
- The spec's §5 (direction contract) is never copied into source, comments or anything shipped. No Maya or GCash names in the app.
- A smoke check changes only for a reason in the spec's §9, and stays as strict. Each task lists its changes; if any other check fails, fix the app, not the check.
- **The gate**, run at the end of every task, from the repo root:
  `npm test --prefix client && npm run lint --prefix client && npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs`
  Expected: 0 failing tests, no new lint warnings, and "all checks passed" with exit code 0. Then look at the screenshots it saved.
- Commit by path. Check `git status` first. Every message ends with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **An entry dated later than today** (the date field allows it): the sentence counts the whole month but the comparison stops at today. The line's words must follow the sentence, never "better than" beside "You made". → unit test, Task 2.
2. **The keyboard opens while someone is typing** on a short screen: Save moves into the form, and the field keeps its focus and text. → smoke, Task 6.
3. **A week across New Year** ("Dec 29, 2025–Jan 4, 2026") on a 320px phone or with 200% text: the name wraps between ‹ and ›, and neither leaves the screen. → smoke, Task 2.
4. **A search that spans two parts of a row** ("jumbo 9 trays"), which works today: it still finds the sale after the titles change. → unit test, Task 5.
5. **A big unpaid total** on a 320px phone or with 200% text: the pink row wraps and never clips the amount. → smoke, Task 3.

## Files

| File | Job after this work |
|---|---|
| `client/src/index.css`, `client/src/assets/fonts/` (new) | Palette, type, radii, Nunito |
| `client/src/components/BalanceCard.jsx`, `HeroAmount.jsx` | The sentence, the change line, the two boxes |
| `client/src/components/PeriodStepper.jsx` (new) | ‹ period name › |
| `client/src/components/kinds.js` (new) | One place for each kind's fill, icon and "Record a …" words |
| `client/src/components/RecordButtons.jsx`, `UnpaidRow.jsx` (new) | The big buttons; the pink row |
| `client/src/components/QuickActions.jsx` | Deleted in Task 3 |
| `client/src/lib/summary.js`, `labels.js`, `activity.js`, `metrics.js`, `catalog.js` | Wording only; `metrics.js` keeps just `harvestTotals` |

---

### Task 1: Colours, Nunito and shape

The whole app changes colour, font and corners. Layout and words stay as they are.

**Files:**
- Create: `client/src/assets/fonts/nunito-latin.woff2`, `nunito-latin-ext.woff2`, `OFL.txt`; `client/test/palette.test.js`
- Modify: `client/src/index.css`, `client/index.html`, `client/src/LoginPage.jsx`, `client/src/screens/{AppShell,Activity,Overview}.jsx`, `client/src/sheets/{AccountSheet,DetailsSheet}.jsx`, and in `client/src/components/`: `Segmented`, `HeroAmount`, `BalanceCard`, `TabBar`, `QuickActions`, `LargeTitle`, `ListGroup`, `ActivityRow`, `FormFields`, `Sheet`, `ConfirmDialog`, `Toast`, `Banner`, `Skeleton`, `ProfitChart`
- Test: `client/test/palette.test.js`, `.claude/skills/run-eggfarm/smoke.mjs`

**Interfaces:**
- Produces colour utilities: `bg-sale`, `bg-expense`, `bg-harvest`, `bg-utang`, `bg-utang-row`, `text-on-kind`, `text-on-ink`, `bg-up-bg`, `text-up-text`. An ink fill is `bg-label text-on-ink`.
- Produces type utilities (size/line/weight): `text-large-title` 1.875/2.25rem/900, `text-hero` 3.375rem/900, `text-sentence` 1.3125/1.6875rem/700, `text-title3` 1.25/1.625rem/900, `text-headline` 1.0625/1.375rem/900, `text-body` 1.0625/1.375rem/600, `text-record` 1/1.3125rem/800, `text-subhead` 0.9375/1.25rem/600, `text-footnote` 0.875/1.1875rem/600, `text-small` 0.8125/1.125rem/700. `text-sheet-amount` keeps its size at 900. `text-caption` and `text-caption2` go; their uses become `text-small`.
- Produces radius utilities: `rounded-card` 1.25rem, `rounded-record` 1.375rem, `rounded-box` 1rem, `rounded-button` 1.125rem, `rounded-sheet` 1.5rem.

- [ ] **Step 1: Write the failing palette test** in `client/test/palette.test.js`. It reads the real CSS, so the palette can't drift below AA later.

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const DARK = '@media (prefers-color-scheme: dark)';
const tokensIn = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1], m[2]]));
const light = tokensIn(css.slice(css.indexOf(':root {'), css.indexOf(DARK)));
const dark = { ...light, ...tokensIn(css.slice(css.indexOf(DARK), css.indexOf('@theme inline'))) };

const GROUNDS = ['bg', 'surface', 'surface-raised', 'sheet', 'fill'];
const PAIRS = [
  ...['label', 'label-2', 'positive', 'destructive'].flatMap((text) => GROUNDS.map((ground) => [text, ground, 4.5])),
  ...['sale', 'expense', 'harvest', 'utang'].map((fill) => ['on-kind', fill, 4.5]),
  ['on-ink', 'label', 4.5], ['label', 'utang-row', 4.5], ['label-2', 'utang-row', 4.5], ['up-text', 'up-bg', 4.5], ['pending', 'utang-row', 3],
  ...['chart-profit', 'chart-loss', 'chart-costs', 'chart-zero'].flatMap((bar) => ['surface', 'fill'].map((ground) => [bar, ground, 3])),
];

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [theme, tokens] of Object.entries({ light, dark })) {
  test(`every colour pair the app draws is readable in ${theme} mode`, () => {
    for (const [top, ground, floor] of PAIRS) {
      assert.ok(tokens[top] && tokens[ground], `${top} or ${ground} is missing`);
      const ratio = contrast(tokens[top], tokens[ground]);
      assert.ok(ratio >= floor, `${top} on ${ground} is ${ratio.toFixed(2)}:1, needs ${floor}`);
    }
  });
}

test('the old accent, badge, thumb and faint-grey colours are gone', () => {
  assert.doesNotMatch(css, /--(color-)?(accent|on-accent|badge|thumb|label-3)\b/);
});
```

- [ ] **Step 2: Run it.** `npm test --prefix client` → the three new tests FAIL ("on-kind or sale is missing"); the other 90 pass.
- [ ] **Step 3: Update the smoke checks** (reason 1: colours, weights, sizes):
  - `choiceShows`: chosen weight `>= 900`, others `<= 700`; the "1.1 times the ink" rule stays. Labels say "heavy" instead of "semibold".
  - `barShape.plusFill` and the chosen period chip's fill → `rgb(25, 25, 25)`; the chip's text → `rgb(255, 255, 255)`. Ring checks say "ink" instead of "mint", still 3:1.
  - The hero is `54` px on a 390px screen; the huge figure shrinks below `36` px.
  - New, in `overview`, after the hero's size:

```js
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
```

- [ ] **Step 4: Add the font.** Google's `https://fonts.googleapis.com/css2?family=Nunito:wght@200..1000&display=swap`, fetched with a current Chrome user agent, names one woff2 per subset. Save `latin` (39,128 bytes) and `latin-ext` (35,588 bytes) under the names above, and `OFL.txt` from `https://raw.githubusercontent.com/google/fonts/main/ofl/nunito/OFL.txt`. In `index.css` add two `@font-face` rules: `font-family: 'Nunito'`, `font-weight: 200 1000`, `font-display: swap`, each with the `unicode-range` from that response. Put `'Nunito'` first in `--font-sans`. In `index.html` preload both: `<link rel="preload" as="font" type="font/woff2" crossorigin href="/src/assets/fonts/…">`.
- [ ] **Step 5: Set the palette, type and radii** in `index.css` from spec §6.2 and the Interfaces above. `--tint: var(--label)`, `--chart-grid: var(--separator)`; `body` gets `font-weight: 600`. Set the dark `theme-color` in `index.html` to `#121211`. The manifest and `sw.js` don't change.
- [ ] **Step 6: Move every reader of a removed colour.** The +, Sign in, Retry, the chosen period and the chosen filter → `bg-label text-on-ink`, with rings drawn *inside* them in `--on-ink`. `Segmented`'s track → `rounded-full bg-surface`, or `bg-surface-raised` with its new prop `raised` (the forms pass it, as they do for `Banner`); segments at least 44px tall, thumb ink, labels 700 and 900 when chosen, the reserved width at 900. Badge → `bg-utang text-on-kind`. Grabber → `bg-label-2`. The Paid switch, on → `bg-positive`. Account circle → `bg-harvest text-on-kind`. Search field → `bg-surface` with `placeholder:text-label-2`.
- [ ] **Step 7: Apply the shapes** (spec §6.4): page padding `px-5` on `main`, the skeleton and the filter row's bleed (sheets keep `px-4`); lists, their first and last rows' pressed corners, and cards `rounded-card`; big buttons `rounded-button`; sheets `rounded-t-sheet`. The compact title bar becomes solid `bg-bg`, like the bottom bar.
- [ ] **Step 8: `HeroAmount`:** `SIZES = [3.375, 2.75, 2.25]`, `MEASURE_SIZE = 3.375`, cents `0.55em`. Listen for `loadingdone` on `document.fonts`, and there pick the widest digit again and refit; remove the listener on unmount.
- [ ] **Step 9: Run the gate.** Then check `client/dist`: `assets/` holds two hashed `nunito-*.woff2` files, and `index.html` preloads those same two names. If the names differ from the ones in the CSS, every visit would download the font twice.
- [ ] **Step 10: Commit** "Market colours, Nunito and new shapes".

### Task 2: Home says the result in a sentence

**Files:**
- Create: `client/src/components/PeriodStepper.jsx`
- Modify: `client/src/lib/{summary,labels,metrics}.js`, `client/src/components/{BalanceCard,HeroAmount,ProfitChart,Segmented,Skeleton}.jsx`, `client/src/screens/{Overview,AppShell}.jsx`
- Test: `client/test/{summary,labels,metrics}.test.js`, `smoke.mjs`

**Interfaces:**
- Produces in `summary.js`:
  - `resultSentence(net, phrase) → { made: boolean, value: number, before: string, after: string }`
  - `comparisonRange(g, value, today) → { from, to, phrase }` (dates unchanged; `label` and `spoken` go)
  - `changeFor(ledger, g, value, today) → { delta, phrase, hasEntries }`
  - `changeText(change, made) → { text, direction: 'up' | 'down' | null }`
- `HeroAmount({ value, meaning })`: a block `<span class="hero-amount">`. A change of `meaning` never rolls. `format` and the egg-count mode go.
- `BalanceCard({ sentence, change, emptyLedger, paidSales, expenses })`: `<section class="balance-card">` holding `p.result-sentence`, `p.change-pill`, and a `<dl>` with two `.stat-box`es, each a `dt` and `dd`.
- `PeriodStepper({ granularity, name, canPrev, canNext, onPrev, onNext })`: the name keeps the class `balance-period`; the arrows are named `Previous month` / `Next month` (day, week, year).
- `Segmented` loses `size` and `variant`; `proportional` and `ariaLabel` stay until Task 7.
- `metrics.js` exports only `harvestTotals`.

- [ ] **Step 1: Write the failing unit tests.** In `summary.test.js`, replace the tests of `comparisonRange`'s words, `changeFor` and `changeText` with these. In `labels.test.js`, `periodPhrase` for the current month and year now gives `'this month'` and `'this year'`; add `periodPhrase('monthly', '2026-11', TODAY)` → `'in November 2026'` and `periodPhrase('yearly', '2025', TODAY)` → `'in 2025'`. In `metrics.test.js`, drop the tests of `METRICS` and `metricFigure`.

```js
test('the result reads as a sentence, judged in centavos', () => {
  assert.deepEqual(resultSentence(53344.67, 'this month'), { made: true, value: 53344.67, before: 'You made', after: 'profit this month.' });
  assert.deepEqual(resultSentence(-7080, 'in November 2026'), { made: false, value: 7080, before: 'You lost', after: 'in November 2026.' });
  assert.deepEqual(resultSentence(0, 'today'), { made: true, value: 0, before: 'You made', after: 'profit today.' });
  assert.deepEqual(resultSentence(-0.001, 'today'), { made: true, value: 0, before: 'You made', after: 'profit today.' });
});

test('each period is compared with the same stretch as before, in plain words', () => {
  const cases = [
    ['daily', '2026-12-04', '2026-12-04', '2026-12-03', '2026-12-03', 'yesterday'],
    ['daily', '2026-12-02', '2026-12-04', '2026-12-01', '2026-12-01', 'the day before'],
    ['weekly', '2026-W49', '2026-12-04', '2026-11-23', '2026-11-27', 'at this point last week'],
    ['weekly', '2026-W49', '2026-12-06', '2026-11-23', '2026-11-29', 'last week'],
    ['weekly', '2026-W48', '2026-12-04', '2026-11-16', '2026-11-22', 'the week before'],
    ['monthly', '2026-12', '2026-12-04', '2026-11-01', '2026-11-04', 'at this point last month'],
    ['monthly', '2026-12', '2026-12-30', '2026-11-01', '2026-11-30', 'last month'],
    ['monthly', '2026-03', '2026-03-30', '2026-02-01', '2026-02-28', 'last month'],
    ['monthly', '2028-03', '2028-03-31', '2028-02-01', '2028-02-29', 'last month'],
    ['monthly', '2026-11', '2026-12-04', '2026-10-01', '2026-10-31', 'in October'],
    ['monthly', '2026-01', '2026-12-04', '2025-12-01', '2025-12-31', 'in December 2025'],
    ['yearly', '2026', '2026-12-04', '2025-01-01', '2025-12-04', 'at this point last year'],
    ['yearly', '2028', '2028-02-29', '2027-01-01', '2027-02-28', 'at this point last year'],
    ['yearly', '2026', '2026-12-31', '2025-01-01', '2025-12-31', 'last year'],
    ['yearly', '2025', '2026-12-04', '2024-01-01', '2024-12-31', 'in 2024'],
  ];
  for (const [g, value, today, from, to, phrase] of cases) {
    assert.deepEqual(comparisonRange(g, value, today), { from, to, phrase }, `${g} ${value} on ${today}`);
  }
});

test('changeFor measures the period so far against that stretch', () => {
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-12', '2026-12-04'), { delta: -1050, phrase: 'at this point last month', hasEntries: true });
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-11', '2026-12-04'), { delta: -800, phrase: 'in October', hasEntries: false });
});

test('the change line says more or less beside a profit, better or worse beside a loss', () => {
  const change = (delta, phrase = 'at this point last month', hasEntries = true) => ({ delta, phrase, hasEntries });
  assert.deepEqual(changeText(change(4611.85), true), { text: '₱4,611.85 more than at this point last month', direction: 'up' });
  assert.deepEqual(changeText(change(-4611.85), true), { text: '₱4,611.85 less than at this point last month', direction: 'down' });
  assert.deepEqual(changeText(change(2000), false), { text: '₱2,000.00 better than at this point last month', direction: 'up' });
  assert.deepEqual(changeText(change(-11712.18), false), { text: '₱11,712.18 worse than at this point last month', direction: 'down' });
  assert.deepEqual(changeText(change(0.001, 'yesterday'), true), { text: 'Same as yesterday', direction: null });
  assert.deepEqual(changeText(change(300, 'in October', false), true), { text: 'No sales or expenses in October', direction: null });
  assert.deepEqual(changeText(change(300, 'at this point last month', false), true), { text: 'No sales or expenses by this point last month', direction: null });
});

test('the change line follows the sentence, even with an entry dated ahead', () => {
  // ₱1,050 dated 20 December counts in December's sentence, but the
  // comparison stops at today, when the month still stood at a loss.
  const ahead = {
    sales: [{ ...sales[2], date: '2026-12-20' }],
    expenses: [{ ...expenses[1], date: '2026-12-02' }, { ...expenses[1], id: 'e3', date: '2026-11-02', price: 500 }],
    harvests: [],
  };
  const { made } = resultSentence(periodSummary(ahead, 'monthly', '2026-12').net, 'this month');
  assert.equal(made, true);
  assert.equal(changeText(changeFor(ahead, 'monthly', '2026-12', '2026-12-04'), made).text, '₱200.00 more than at this point last month');
});
```

- [ ] **Step 2: Run them.** `npm test --prefix client` → FAIL (`resultSentence` is not exported).
- [ ] **Step 3: Implement the four functions and `periodPhrase`.** Everything rounds to centavos before it's judged. Delete `shortRange`, `spokenRange` and any formatter in `labels.js` that nothing reads any more.
- [ ] **Step 4: Run the unit tests** → PASS.
- [ ] **Step 5: Change the smoke checks.** Add near the top of `overview`:

```js
    // A paragraph as a screen reader hears it: without its hidden pieces.
    const spoken = (selector) => page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}).cloneNode(true); el.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove()); return el.textContent.replace(/\\s+/g, ' ').trim(); })()`);
    const sentenceFor = (summary, phrase) => { const s = resultSentence(summary.net, phrase); return `${s.before} ${formatCurrency(s.value)} ${s.after}`; };
```

  - Metric tabs (reason 2), each replaced at its new home: `spoken('.result-sentence') === sentenceFor(s, 'this month')`; the `.stat-box` texts are `Paid sales` + `formatCurrency(s.revenue)` and `Expenses` + `formatCurrency(s.costs)`; Details' `Eggs harvested` equals the month's total with `N rejected` under it. The checks that the chosen tab survives a visit to Activity, the empty ledger's four tabs and the 200% tab overlap go with the tabs. In their place: on an empty ledger `.balance-card` shows no `NaN` or `undefined`, and at 200% text the two boxes never overlap.
  - Change line (reason 1): `text('.change-pill') === change.text`, with `change = changeText(changeFor(…), resultSentence(s.net, '').made)`. The "read out in words" check becomes: the line holds no `.sr-only` copy. The 200% check keeps its corner and arrow parts; the "vs" range is gone from the words.
  - Period switch (reason 1): at least 44px tall, and above the sentence on a phone. Arrow names: `Previous month` / `Next month`, and `Previous day` / `Next day` on Day.
  - Reworded: `Expenses by type`; the empty card reads `Nothing recorded yet. Start with a button below.`
  - New:

```js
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
```

    Call `stepperHolds()` at 320px, and at 390px with 200% text. On the empty ledger, `spoken('.result-sentence') === 'You made ₱0.00 profit this month.'`. Import `resultSentence` and `periodPhrase` at the top of `smoke.mjs`.
- [ ] **Step 6: Run** `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only overview,chart` → the changed checks FAIL.
- [ ] **Step 7: Build it.** `BalanceCard`: one paragraph in `text-sentence`, the figure on its own line; the change line `rounded-2xl`, `bg-up-bg text-up-text` when `direction` is `'up'`, else `bg-surface text-label`; the boxes `rounded-box bg-surface`, each asking for at least 9rem, so they stack with large text. Order on a phone: switch, stepper, `BalanceCard`, then the rest as it is. On wide screens the switch stays in the title row. `ProfitChart` loses its two arrow buttons but keeps `canPrev`, `canNext`, `onPrev` and `onNext` for the arrow keys. The stepper's arrows keep the `aria-disabled` behaviour, moved with its comment. Details' rows follow spec §7.1; `Unpaid (utang)` stays until Task 3. Empty lines: `No paid sales …`, `No expenses …`. Drop `metric` from `AppShell`'s state, and match the skeleton's blocks.
- [ ] **Step 8: Run the gate, then commit** "Home says the result in a sentence".

### Task 3: Three Record buttons and the unpaid row

**Files:**
- Create: `client/src/components/kinds.js`, `RecordButtons.jsx`, `UnpaidRow.jsx`
- Delete: `client/src/components/QuickActions.jsx`
- Modify: `client/src/screens/Overview.jsx`, `client/src/components/{TabBar,Skeleton}.jsx`
- Test: `smoke.mjs`

**Interfaces:**
- `kinds.js`: `KINDS = ['sale', 'expense', 'harvest']`; `KIND_LABEL` `{ sale: 'Sale', expense: 'Expense', harvest: 'Harvest' }`; `RECORD_LABEL` `{ sale: 'Record a sale', expense: 'Record an expense', harvest: 'Record a harvest' }`; `KIND_FILL` `{ sale: 'bg-sale', expense: 'bg-expense', harvest: 'bg-harvest' }`; `KIND_ICON` `{ sale: HandCoins, expense: ReceiptText, harvest: Egg }`. Whole class names, because Tailwind only finds classes written out in full.
- `RecordButtons({ onRecord, kinds = KINDS })`: buttons with class `record-button` and `data-kind`; calls `onRecord(kind)`.
- `UnpaidRow({ count, total, onClick })`: one button with class `unpaid-row`.

- [ ] **Step 1: Change the smoke checks.**
  - `heading('Overview')` and "reads Overview" → `Home` everywhere (reason 1). Section names and check wording about the screen may say Home too.
  - The `quickAction(label, title)` helper → `recordButton(kind, title)`, clicking `button.record-button[data-kind="…"]`. The tap-flash list swaps `button.quick-action` for `button.record-button`.
  - Icon grid (reason 2) → three `.record-button`s with the exact labels, each at least 100px tall and side by side at 390, 360 and 320px; at 200% text on 390px they stack full width; never overlapping. Each opens the sheet on its own kind. The empty ledger keeps all three.
  - The four list icons (reason 2) → from Home, the Records tab, then each of the filters `sales`, `expenses`, `harvests` and `all` shows its first page: `min(30, filterActivity(E, { filter, query: '' }).length)` rows.
  - The Unpaid icon and the Details row (reason 2) → `.unpaid-row` reads `N sales not paid yet (utang)` (or `1 sale …`) and `formatCurrency(unpaidSummary(L.sales).total)`, opens Records on Unpaid, and isn't there on an empty ledger.
  - New (Review Focus 5): with the row's amount set to `₱12,345,678.90` in the page, at 320px and at 390px with 200% text, neither the row nor the page has `scrollWidth > clientWidth`.
- [ ] **Step 2: Run** the build and `--only shell,overview,chart,addOther,activity` → the changed checks FAIL.
- [ ] **Step 3: Build it.** Button: `rounded-record`, its kind's fill, `text-on-kind`, icon 28px above the label. The wrapper is a container: `grid-cols-1 @min-[17.5rem]:grid-cols-3 gap-2`. 17.5rem is three 88px buttons and their gaps, the most a 320px phone can hold; below it each button becomes a full-width row, icon beside label. Row: `bg-utang-row`, the clock in `text-pending`, the words, the amount, a chevron. Both go after the two boxes (spec §7.1, items 7 and 8). Remove Details' Unpaid row. Title → "Home"; the tab's icon → lucide `House`. Match the skeleton.
- [ ] **Step 4: Run the gate, then commit** "Three Record buttons and the unpaid row".

### Task 4: The chart

**Files:** Modify `client/src/components/ProfitChart.jsx`, `client/src/lib/labels.js`. Test `client/test/labels.test.js`, `smoke.mjs`.

**Interfaces:** `tickLabel(g, value, roomy = false)`; `emptyChartText(g) → string` in `labels.js`.

- [ ] **Step 1: Write the failing unit tests.**

```js
test('chart labels take three letters when there is room', () => {
  assert.equal(tickLabel('daily', '2026-12-04', true), 'Fri');
  assert.equal(tickLabel('monthly', '2026-12', true), 'Dec');
  assert.equal(tickLabel('monthly', '2026-12'), 'D');
  assert.equal(tickLabel('weekly', '2026-W49', true), 'Nov 30');
  assert.equal(tickLabel('yearly', '2026', true), '2026');
});

test('the empty chart says what will show up', () => {
  assert.equal(emptyChartText('monthly'), 'Your profit shows up here as bars, one for each month, after your first sale or expense.');
  assert.match(emptyChartText('daily'), /one for each day,/);
});
```

- [ ] **Step 2: Run them** → FAIL. Implement both functions → PASS.
- [ ] **Step 3: Change the smoke checks.** Table headings and popover: `Paid sales`, `Expenses`, `Profit` (reason 1). The empty ledger's "No entries yet" and single bar (reason 2) → the card holds `emptyChartText('monthly')`, no `button[data-period]` and no Table button. New: with `withMock({ port: 3001, days: 400 }, …)` at 390px, twelve months show one letter each; on Day all seven labels have three letters; in both, no two axis labels overlap. Run `--only overview,chart` → FAIL.
- [ ] **Step 4: Build it.** `MAX_BAR 40`, `CORNER 8`, zero line 2px (losses hang from under it), axis text 13px at 700 and 900 for the chosen one, tick gutter 8px a character, `roomy = column >= 28`. When `empty`, return only the title and the sentence.
- [ ] **Step 5: Run the gate, then commit** "Bigger bars and plain words on the chart".

### Task 5: Records and the two-tab bar

**Files:**
- Modify: `client/src/lib/activity.js`, `client/src/components/{ActivityRow,KindTile,TabBar,Skeleton,Toast}.jsx`, `client/src/screens/{Activity,Overview,AppShell}.jsx`, `client/src/index.css`, `.claude/skills/run-eggfarm/SKILL.md`
- Test: `client/test/activity.test.js`, `smoke.mjs`

**Interfaces:**
- Each entry from `activityEntries()` gains `keywords: string`: exactly what the search looks in today (old title, old subtitle, note). `subtitle` may be `null`.
- `KindTile({ kind, item, size = 40 })` wears `KIND_FILL` with `text-on-kind`. Feeds, Fly Trap, Medicines/Vitamins and Others keep today's icons; anything else gets `KIND_ICON`. **Trap:** `ActivityRow` passes `entry.title` as `item` today; it must become `entry.record.item`, or every expense loses its icon.
- `Activity` gains `onRecord(kind)`. `TabBar({ tab, onOverview, onActivity })` loses `onAdd`.

- [ ] **Step 1: Write the failing unit tests.** In the first test, the four rows' `title` / `subtitle` become `Sold 10 trays + 5 pcs of Large` / `Aling Nena`; `Bought medicines/vitamins` / `1 × ₱895.00`; `Harvested 1,050 eggs` / `1,020 good · 30 rejected`; `Sold 10 trays + 5 pcs of Large` / `Sari-sari store`. Their amounts and tones stay. Add:

```js
test('titles say what happened, and a sale with no note has no second line', () => {
  const titleOf = (over) => activityEntries({ sales: [], expenses: [{ ...expense, ...over }], harvests: [] })[0].title;
  assert.equal(titleOf({ item: 'Feeds' }), 'Bought feeds');
  assert.equal(titleOf({ item: 'Fly Trap' }), 'Bought fly traps');
  assert.equal(titleOf({ item: 'Others' }), 'Other expense');
  const plain = activityEntries({ sales: [{ ...sale, quantity: 30, description: null }], expenses: [], harvests: [] })[0];
  assert.deepEqual([plain.title, plain.subtitle], ['Sold 1 tray of Large', null]);
});

test('search still finds everything it found before the titles changed', () => {
  const others = { ...expense, id: 'e2', item: 'Others' };
  const trap = { ...expense, id: 'e3', item: 'Fly Trap' };
  const all = activityEntries({ sales: [sale], expenses: [expense, others, trap], harvests: [harvest] });
  const found = (query) => filterActivity(all, { filter: 'all', query }).map((r) => r.key);
  assert.deepEqual(found('large 10 trays'), ['sale:s1']); // across the old title and subtitle
  assert.deepEqual(found('5 pcs · aling'), ['sale:s1']);
  assert.deepEqual(found('Others'), ['expense:e2']);
  assert.deepEqual(found('Fly Trap'), ['expense:e3']);
  assert.deepEqual(found('harvest'), ['harvest:h1']);
  assert.deepEqual(found('sold'), ['sale:s1']); // and the new words work too
});
```

- [ ] **Step 2: Run them** → FAIL. Implement in `activity.js` → PASS. `activityTotals` and `groupByDay` don't change.
- [ ] **Step 3: Change the smoke checks** (reason 1 unless noted).
  - `heading('Activity')` and the tab → `Records`.
  - `button[aria-label="Add entry"]` → on Records, `button.record-entry`; on Home, `button.record-button[data-kind="sale"]`. **Both race checks stay, on Records.**
  - The bar's shape: still flat, full width, on the bottom edge, in the page colour, with the marker on its top edge; now with exactly two links and no button.
  - A row is at most 90px tall (reason 3). New: every row's `.row-title` on the first page equals its entry's `title`; no title is cut off (`scrollWidth <= clientWidth`); unpaid rows hold a `.unpaid-tag`; `.day-header` is 16px and not uppercase.
  - New: on an empty ledger Records reads `No records yet.` with three `.record-button`s. With only a sale saved there, Expenses reads `No expenses yet. Record one and it shows up here.` with one button, which opens the sheet on Expense.
- [ ] **Step 4: Run** the build and `--only shell,addSale,addOther,activity,details` → the changed checks FAIL.
- [ ] **Step 5: Build it** from spec §7.5, §7.8 and §7.9.
  - Row: title in `text-record`, wrapping; the line under it cut with "…", left out when `null`; an unpaid amount in ink with `<span class="unpaid-tag">` on `bg-utang`.
  - Title row: a "Record" ink pill with a + (`record-entry`), opening the sheet on Sale. Search's spoken name → "Search records".
  - Home's list → "Latest records"; when empty, "Your newest records show up here."
  - Bottom bar, and its outline in the skeleton: two columns, `text-small`, 900 when current. Remove `--tab-bar-overhang` and `TAB_BAR_OVERHANG` everywhere.
  - Beside `tabFromHash`, a comment says why the address is still `#activity`: Back depends on it, and nobody sees it in the installed app.
  - `SKILL.md`: `text=Activity` → `text=Records`, and the words around it.
- [ ] **Step 6: Run the gate, then commit** "Records say what happened, and the bar has two tabs".

### Task 6: The record sheet and its Save button

**Files:** Modify `client/src/components/{Sheet,Segmented}.jsx`, `client/src/sheets/{AddSheet,DetailsSheet}.jsx`. Test `smoke.mjs`.

**Interfaces:**
- `Sheet` gains `footer` (a node). It's drawn in `div.sheet-footer`, after `.sheet-body` and outside it; when `visibleHeight < 360` it's drawn at the end of `.sheet-body` instead.
- `SaveButton({ form, kind, busy, children })`, exported from `Sheet.jsx`: `type="submit"`, full width, `KIND_FILL[kind]`, `text-on-kind`. While busy: `aria-disabled`, spinner, "Saving…", presses ignored, as `BarButton` does.
- A `Segmented` option may carry `kind`; its chosen thumb then wears that fill, with text and ring in `--on-kind`.

- [ ] **Step 1: Change the smoke checks.**
  - `New sale` / `New expense` / `New harvest` → `Record a sale` / `Record an expense` / `Record a harvest`.
  - "The whole sale form fits" (reason 3) → at 390×844 with `.sheet-body` at `scrollTop` 0, the Paid row's bottom is at or above `.sheet-footer`'s top, and Save's bottom is within the window.
  - "No empty band under Note" is measured to the footer's top, in a 430×1040 window. The form is now taller than 92% of 932px, so the old window can't show it whole; this follows from the same moved limit. The rule itself (no more than the body's own padding) doesn't change.
  - New: the button reads `Save sale` / `Save expense` / `Save harvest` in the kind's colour, and `Save changes` when editing; it's in view at both ends of the form's scroll; it isn't in the top bar.
  - New (Review Focus 2): type `Aling Nena` in Note, then `setViewport(390, 340)`: Save is inside `.sheet-body`, and Note still has focus and its text. Back at 844 it's in `.sheet-footer`, with focus and text unchanged.
- [ ] **Step 2: Run** the build and `--only shell,addSale,addOther,details` → the changed checks FAIL.
- [ ] **Step 3: Build it.** The footer pads for the home bar (`pb-[max(env(safe-area-inset-bottom),1rem)]`), and the body then drops its own bottom safe-area padding. The existing checks for double taps, saving offline and leaving mid-save must pass as they are.
- [ ] **Step 4: Run the gate, then commit** "One big Save button that stays in view".

### Task 7: The forms' fields and words

**Files:** Modify `client/src/sheets/{SaleForm,ExpenseForm,HarvestForm}.jsx`, `client/src/components/{FormFields,Segmented}.jsx`, `client/src/lib/catalog.js`. Test `client/test/catalog.test.js`, `smoke.mjs`.

**Interfaces:**
- `Segmented({ name, label, options, value, onChange, variant = 'switch' | 'pills', raised = false })`. `'pills'` is a wrapping row of separate pills, 44px tall, 12px side padding, 8px gaps, chosen = ink. `proportional` and `ariaLabel` go.
- `FormSection` gains `hint` (a line between the title and the rows). `Stepper` and `NumberRow` gain `spokenLabel = label`.
- `catalog.js` loses `SIZE_SHORT` and `ITEM_SHORT`.

- [ ] **Step 1: Update `catalog.test.js`:** drop the two short-name assertions and keep the stored names.
- [ ] **Step 2: Change the smoke checks** (reason 1): `Loose pcs` → `Loose eggs`; `Harvested trays` / `Harvested pcs` / `Rejected trays` / `Rejected pcs` → `Trays harvested` / `Loose eggs harvested` / `Trays rejected` / `Loose eggs rejected`; every message in spec §7.6's table. The size checks at 360px, 200% text and in Arial stay, on full names. New: the seven sizes take two rows at 390px; the price hints and both Paid notes match the spec word for word; each message in the table shows for the input that breaks its rule (for the sale total, a per-tray price of `99999999999999999999`).
- [ ] **Step 3: Run** the build and `--only addSale,addOther,details` → the changed checks FAIL.
- [ ] **Step 4: Build it** from spec §7.6. Section titles `Egg size`, `How many`, `Price`, `Item`, `Quantity`, `Harvested`, `Rejected`, in sentence case and ink. Only the messages change in each `findProblem()`; the conditions and their order don't.
- [ ] **Step 5: Run the gate**, including Task 6's check that Paid and Save are in view at 390×844. Commit "Full names and plain words in the forms".

### Task 8: A record's details

**Files:** Modify `client/src/sheets/DetailsSheet.jsx`. Test `smoke.mjs`.

- [ ] **Step 1: Add the smoke checks:** `.details-title` equals the tapped row's title and sits between the tile and `.details-amount`; an unpaid sale shows `Unpaid · utang` in a `.unpaid-tag` and a full-width `Mark as paid` in `rgb(54, 217, 138)`, at least 44px tall, directly under the amount; Edit and Delete each hold a hidden icon. The existing checks (the double tap, `Marking…`, the failure banner, focus, the questions) stay as they are. Run `--only details` → the new ones FAIL.
- [ ] **Step 2: Build it** from spec §7.7. `Mark as paid` moves out of the action list and keeps its `busy` and `disabled` rules. Icons: lucide `Pencil` and `Trash2`.
- [ ] **Step 3: Run the gate, then commit** "Details open with the record's own words".

### Task 9: Check everything, then the documents

**Files:** Modify `smoke.mjs`, `PRODUCT.md`, `DESIGN.md`; fix whatever the checks find.

- [ ] **Step 1: Add the smoke check** "no page is wider than the screen": Home, Records, the three record forms and a sale's details, at 320×640 and at 390×844 with 200% text, each with `scrollWidth <= clientWidth` on the page, and on `.sheet-body` when a sheet is open. Fix what fails.
- [ ] **Step 2: Look at every screen** with `driver.mjs`: sign-in, the load error, Home (profit, loss, empty), Records (all, unpaid, no match, empty), the three forms, an error message, the utang note, both kinds of details, editing, the account sheet and a question. Each at 390×844, 360, 320 and 1280×800, in light and dark, plus 200% text at 390. Compare with the spec's picture and fix what's off.
- [ ] **Step 3: Impeccable's checks**, by hand from a clone of `github.com/pbakaus/impeccable` (v4.13.16). Never run its launcher: it downloads and runs a program. Inject `crates/live/assets/detect-antipatterns-browser.js` into the built pages through `cdp.mjs`. Then a fresh reviewer who didn't build this follows `reference/degraded/finish-reviewer.md`. Fix each finding, or write down why not.
- [ ] **Step 4: Documents** (spec §8): update `PRODUCT.md`; rewrite `DESIGN.md` from the code as built, in `reference/document.md`'s format. Search the repo's current docs and comments for `mint`, `quick action`, `metric tab`, `Net profit` and `balance card`, and correct any that describe the old app. Leave dated plans and specs alone.
- [ ] **Step 5: Run the gate** one last time. Confirm the untouched tests really are: `git diff --stat main -- client/test` lists only `palette`, `summary`, `labels`, `metrics`, `activity` and `catalog`. Confirm `git diff --stat main -- server api` is empty.
- [ ] **Step 6: Commit** "Documents for Market colours". Then show the owner the running app on the mock API. Merging and pushing are their decision.
