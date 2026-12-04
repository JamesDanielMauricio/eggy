# Banking-Style Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Egg Farm Ledger's UI with the approved banking-style design: an Overview built on a brand-blue balance card and a tappable profit chart, an Activity feed grouped by day, and sheets that slide up for recording and details. Light and dark themes follow the phone.

**Architecture:** New screens, sheets and components are built on the existing data layer (`useLedger`, `api.js`, the pricing and period helpers), which stays as it is. All new figures come from small pure modules in `client/src/lib/`, written test-first and run with `node --test`. The UI is checked end to end by the run-eggfarm smoke test, which drives the built app against the mock API in headless Edge. Tokens live in CSS custom properties that switch on `prefers-color-scheme`. Tailwind 4 maps them to utilities.

**Tech Stack:** React 19, Vite 8, Tailwind CSS 4, motion, lucide-react, `node --test`, headless Edge over CDP (`.claude/skills/run-eggfarm/`).

**Spec:** `docs/superpowers/specs/2026-12-04-banking-style-redesign-design.md`. Read it alongside this plan. Section numbers below (§7.2 and so on) refer to it.

## Global Constraints

- **Stack:**
  - The stack stays: React 19, Vite 8, Tailwind CSS 4, motion and lucide-react.
  - Add no runtime dependency.
  - Remove `recharts`, `@fontsource-variable/bitter` and `@fontsource-variable/work-sans`.
- **Files that don't change:** `server/**`, `client/src/lib/api.js`, `client/src/lib/useLedger.js` and `client/src/lib/rows.js`.
  - `client/public/sw.js` changes in one place only: the cache-name bump in Task 16.
  - `useSalePricing.js` gains one optional parameter, in Task 12.
- **Never run the real server for this work.** That means no `npm run dev`, `npm start` or `db:*` in `server/`, because `server/.env` points at the production database. Verify only with `.claude/skills/run-eggfarm/` against the mock API.
- **The server confirms every save:**
  - Nothing is inserted optimistically.
  - Every save, delete and mark-paid shows that it's in progress.
  - A failed save keeps everything the owner typed.
- **Lib modules import their siblings with explicit `.js` extensions.** Node loads them in the unit tests and in the smoke test.
- **Colour and type tokens** take exactly the values in spec §8's tables.
  - One addition is a builder's call: `--thumb` (#FFFFFF light, #636366 dark), the segmented-control thumb.
  - Record it in DESIGN.md.
- **Accessibility:**
  - Meet WCAG 2.2 AA.
  - Input text is at least 16px; inputs here use the 17px body size.
  - Tap targets follow spec §10:
    - 44px for rows, buttons, steppers, tab bar slots and the password toggle
    - 56px for quick actions
    - 36px for the period control and filter chips
    - 40px for form segments
  - A 2px tint ring shows on `:focus-visible` and is never removed.
- **Motion:**
  - `MotionConfig reducedMotion="user"` stays.
  - CSS transitions and animations go behind Tailwind's `motion-safe:` variant.
  - Don't use a global rule that sets every transition to 0.01ms.
  - Nothing animates on first load.
- **Keep `#root { overflow-x: clip; }`.**
- **Spacing, radii, depth and icon sizes** follow spec §8 ("Space, shape, depth" and "Icons"):
  - a 4px grid and a 16px page margin
  - 24px between Overview blocks
  - radii of 12px for lists, 20px for the card and 16px for sheet tops
  - lucide icons at a 2px stroke, sized 24, 20 and 17px
- **Dates use en-US, the app's existing locale:**
  - "Wed, Dec 2", "Nov 23–29", "December 2026"
  - "Wednesday, December 2"
  - "Thu, Dec 3, 2026" and "Dec 3, 2026, 6:42 PM"

  The spec's day-first examples only illustrate the layout.
- **Money:**
  - Format with `formatCurrency`. Negatives use the true minus sign, U+2212 "−".
  - In lists, income shows "+" and expenses "−".
  - Unpaid amounts and period totals carry no sign unless they're negative.
  - Trays use `formatTrays` as it is: "10 trays + 5 pcs".
- **Copy:**
  - Spec strings are used word for word; each task lists the ones it needs.
  - The smoke test's text helpers turn ’ into ', so typographic apostrophes are allowed.
- **Comments say why, not what.** The owner is learning full-stack development, so explain decisions where they're made.
- **Branch and commits:**
  - Work on branch `redesign-banking-ui` and commit once per task.
  - Run `git status` before every commit, and add the attribution trailer your session requires.
  - **Never push.** Pushing `main` deploys live.
- **Impeccable:**
  - **Before UI work:** before each UI task (7–16), read `craft-floor.md`.
  - **Where it is:** the impeccable clone in the session scratchpad, at `<scratchpad>/impeccable-src/repo/.claude/skills/impeccable/reference/craft-floor.md`. If it's gone, clone https://github.com/pbakaus/impeccable there and check out `6b1eed9`.
  - **Never run its launcher.**
  - **Conflicts:** if the craft floor contradicts this plan or the spec, the craft floor wins. Note the change for DESIGN.md (Task 18).
- **Keep private things out of committed files:**
  - Spec §5, the direction contract, never goes into source, comments, markup or anything shipped.
  - Committed files carry no personal paths: no user names and no scratchpad paths.
- **Mock data isn't the farm's.** Its figures are never quoted as real.

## Review Focus

These failure modes are implied by the spec but no unit test covers them. Each line names the task whose smoke checks pin it.

1. **A long hero figure on a 320px phone** never wraps and never clips. The size steps 48 → 40 → 34px, then shrinks further only if the figure still doesn't fit. Pinned in Task 10.
2. **Leaving with unsaved input:** Back, Escape, Cancel, the backdrop or a swipe asks "Discard this sale?" first. "Keep editing" keeps every value, and the app never leaves. Pinned in Task 12.
3. **Save tapped twice in quick succession** saves exactly one entry. Pinned in Task 12.
4. **A failed save (offline):**
   - The sheet stays open, every value stays, and an alert banner shows.
   - Once back online, Save succeeds and saves once.

   Pinned in Task 12.
5. **A 500-character note with no spaces:**
   - Activity rows truncate it to one line.
   - The details sheet wraps it.
   - The page never gets wider than the screen.

   Pinned in Task 15.

## File map

| Path | Responsibility |
|---|---|
| `client/src/lib/catalog.js` (new) | sizes, items, short labels, `expenseTotal`, `trayPcsToTotal`, `isPaid` |
| `client/src/lib/labels.js` (new) | every period, day and timestamp label |
| `client/src/lib/series.js` (new) | the chart's periods, its window and its scale |
| `client/src/lib/summary.js` (new) | period totals, the change pill, unpaid, all-time profit |
| `client/src/lib/carryOver.js` (new) | the last sale's or expense's defaults and prices |
| `client/src/lib/activity.js` (new) | feed rows, filters, search, totals line, day groups |
| `client/src/lib/useMediaQuery.js` (new) | `useMediaQuery(query) → boolean` |
| `client/src/screens/AppShell.jsx` (new) | ledger, tabs and hash, sheets, toasts, loading and error states |
| `client/src/screens/Overview.jsx`, `Activity.jsx` (new) | the two tabs |
| `client/src/sheets/AddSheet.jsx`, `SaleForm.jsx`, `ExpenseForm.jsx`, `HarvestForm.jsx`, `DetailsSheet.jsx`, `AccountSheet.jsx` (new) | sheet contents |
| `client/src/components/*.jsx` (new) | `Sheet`, `ConfirmDialog`, `Toast`, `Banner`, `TabBar`, `LargeTitle`, `Skeleton`, `Segmented`, `BalanceCard`, `HeroAmount`, `QuickActions`, `ProfitChart`, `BreakdownList`, `ListGroup`, `KindTile`, `ActivityRow`, `FormFields`, `AppIcon` |
| `client/src/index.css`, `App.jsx`, `LoginPage.jsx`, `main.jsx`, `index.html` | rewritten or trimmed |
| `client/src/lib/format.js`, `periods.js`, `useSalePricing.js` | small additions |
| `client/public/*` | new icon set, manifest |
| `.claude/skills/run-eggfarm/*` | driver commands, sectioned smoke test, icon renderer, timing markers, SKILL.md |
| removed | `EggFarmDashboard.jsx`, `TrendChart.jsx`, `BrandMark.jsx`, `lib/charts.js`, `lib/theme.js` |

## Commands

Run from the repo root in Git Bash.

| What | Command | Passing output |
|---|---|---|
| All unit tests | `npm test --prefix client` | `# fail 0` |
| One test file | `node --test client/test/<name>.test.js` | `# fail 0` |
| Lint | `npm run lint --prefix client` | `0 warnings and 0 errors` |
| Build | `npm run build --prefix client` | `✓ built in` |
| Smoke test (needs a fresh build) | `node .claude/skills/run-eggfarm/smoke.mjs [--only a,b]` | last line `all checks passed` |
| Drive the app | `node .claude/skills/run-eggfarm/driver.mjs [--width W --height H --days N --latency MS] <<'EOF' … EOF` | no `FAIL:` line |

`<scratchpad>` means the session's scratchpad directory.

---

### Task 1: Catalog, money formats and period ranges

**Files:**
- Create: `client/src/lib/catalog.js`, `client/test/catalog.test.js`
- Modify: `client/src/lib/format.js`, `client/test/format.test.js`, `client/src/lib/periods.js`, `client/test/periods.test.js`
- Modify: `docs/superpowers/specs/2026-12-04-banking-style-redesign-design.md` (the status line only)

**Interfaces:**
- Consumes: `TRAY_SIZE` (`salePricing.js`), `isoWeekValueOf`, `isoWeekValueToMonday` (`periods.js`)
- Produces:
  - **`catalog.js`:**
    - `EGG_SIZES`, `SIZE_SHORT`, `EXPENSE_ITEMS`, `ITEM_SHORT`
    - `expenseTotal(expense) → number`
    - `trayPcsToTotal(trays: string, pcs: string) → number | null`
    - `isPaid(sale) → boolean`
  - **`format.js`:**
    - `formatCurrency(amount)`, now with a "−" minus
    - `splitCurrency(amount) → { sign, pesos, cents }`
    - `formatSigned(amount) → string`
    - `formatEggs(n) → string`
    - `formatTick(value) → string`
  - **`periods.js`:**
    - `addDays(dateStr, days) → 'YYYY-MM-DD'`, now exported
    - `periodRange(granularity, value) → { from, to }`
    - `periodValueOf(dateStr, granularity) → value`

- [ ] **Step 1: Branch, and record the baseline for the size and speed comparison in Task 18**

```bash
git checkout -b redesign-banking-ui
npm run build --prefix client | tee "<scratchpad>/baseline-build.txt"
ls -l client/dist/assets > "<scratchpad>/baseline-assets.txt"
cp -r client/dist "<scratchpad>/dist-baseline"
```

Expected: the listing includes `.woff2` files and a `TrendChart-*.js` chunk.

- [ ] **Step 2: Write the failing tests**

`client/test/catalog.test.js`:

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EGG_SIZES, EXPENSE_ITEMS, ITEM_SHORT, SIZE_SHORT, expenseTotal, isPaid, trayPcsToTotal } from '../src/lib/catalog.js';

test('sizes run small to large and each has a short label', () => {
  assert.deepEqual(EGG_SIZES, ['Extra Small', 'Small', 'Medium', 'Large', 'Extra Large', 'Jumbo', 'Reject']);
  assert.deepEqual(EGG_SIZES.map((s) => SIZE_SHORT[s]), ['XS', 'S', 'M', 'L', 'XL', 'Jumbo', 'Reject']);
});

test('expense items keep their stored names and get short labels', () => {
  assert.deepEqual(EXPENSE_ITEMS, ['Feeds', 'Fly Trap', 'Medicines/Vitamins', 'Others']);
  assert.deepEqual(EXPENSE_ITEMS.map((i) => ITEM_SHORT[i]), ['Feeds', 'Fly trap', 'Meds', 'Others']);
});

test('trays and loose pcs add up to eggs; blanks count as zero', () => {
  assert.equal(trayPcsToTotal('10', '5'), 305);
  assert.equal(trayPcsToTotal('', '12'), 12);
  assert.equal(trayPcsToTotal('', ''), 0);
  assert.equal(trayPcsToTotal('1.5', ''), null);
  assert.equal(trayPcsToTotal('-1', ''), null);
  assert.equal(trayPcsToTotal('abc', ''), null);
});

test('an expense costs quantity × price; only pending sales are unpaid', () => {
  assert.equal(expenseTotal({ quantity: 3, price: 1450 }), 4350);
  assert.equal(isPaid({ status: 'paid' }), true);
  assert.equal(isPaid({ status: 'pending' }), false);
});
```

In `client/test/format.test.js`, change the existing minus test's expectation to `'−₱76,720.00'`, extend the import, and add:

```js
test('splitCurrency separates sign, pesos and cents for the hero figure', () => {
  assert.deepEqual(splitCurrency(48230.5), { sign: '', pesos: '₱48,230', cents: '.50' });
  assert.deepEqual(splitCurrency(-1230.5), { sign: '−', pesos: '₱1,230', cents: '.50' });
  assert.deepEqual(splitCurrency(-0.004), { sign: '', pesos: '₱0', cents: '.00' });
});

test('formatSigned marks income with + and costs with −', () => {
  assert.equal(formatSigned(1240), '+₱1,240.00');
  assert.equal(formatSigned(-895), '−₱895.00');
  assert.equal(formatSigned(0.004), '₱0.00');
});

test('formatEggs counts eggs', () => {
  assert.equal(formatEggs(1230), '1,230 eggs');
  assert.equal(formatEggs(1), '1 egg');
  assert.equal(formatEggs(0), '0 eggs');
});

test('chart ticks are short pesos', () => {
  assert.equal(formatTick(20000), '₱20k');
  assert.equal(formatTick(-5000), '−₱5k');
  assert.equal(formatTick(2500), '₱2.5k');
  assert.equal(formatTick(500), '₱500');
  assert.equal(formatTick(0), '₱0');
  assert.equal(formatTick(1500000), '₱1.5M');
});
```

In `client/test/periods.test.js`, extend the import and add:

```js
test('periodRange gives the first and last date of each kind of period', () => {
  assert.deepEqual(periodRange('daily', '2026-12-04'), { from: '2026-12-04', to: '2026-12-04' });
  assert.deepEqual(periodRange('weekly', '2026-W49'), { from: '2026-11-30', to: '2026-12-06' });
  assert.deepEqual(periodRange('weekly', '2026-W53'), { from: '2026-12-28', to: '2027-01-03' });
  assert.deepEqual(periodRange('monthly', '2028-02'), { from: '2028-02-01', to: '2028-02-29' });
  assert.deepEqual(periodRange('monthly', '2026-02'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(periodRange('yearly', '2026'), { from: '2026-01-01', to: '2026-12-31' });
});

test('periodValueOf finds the period a date falls in', () => {
  assert.equal(periodValueOf('2026-12-04', 'daily'), '2026-12-04');
  assert.equal(periodValueOf('2026-12-04', 'weekly'), '2026-W49');
  assert.equal(periodValueOf('2027-01-01', 'weekly'), '2026-W53');
  assert.equal(periodValueOf('2026-12-04', 'monthly'), '2026-12');
  assert.equal(periodValueOf('2026-12-04', 'yearly'), '2026');
});

test('addDays crosses month and year ends', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
});
```

- [ ] **Step 3: Run the tests and see them fail**

Run: `npm test --prefix client`

Expected: FAIL. `catalog.js` can't be found, the new exports are missing, and the minus test fails.

- [ ] **Step 4: Implement**

- **`catalog.js`:**
  - `trayPcsToTotal` takes today's rule from `EggFarmDashboard.jsx:85`: a blank counts as 0, and any value that isn't a whole number of 0 or more returns null. The old copy goes with that file in Task 17.
  - `isPaid` is `sale.status !== 'pending'`, the same rule as today's `paidSales`.
- **`format.js`:**
  - `formatCurrency` puts `'−'` (U+2212) before the peso sign.
  - `splitCurrency` splits `formatCurrency`'s own string at the last `.`, so the rounding stays identical.
  - `formatSigned` adds `+` only when the amount rounds to more than ₱0.00.
  - `formatTick` uses the existing compact formatter, with `K` lowercased and the same minus.
- **`periods.js`:**
  - Export the existing internal `addDays`.
  - `periodValueOf` returns the same value shapes the native pickers use, via `isoWeekValueOf` for weeks.

- [ ] **Step 5: Run the tests and see them pass**

Run: `npm test --prefix client`

Expected: `# fail 0`.

- [ ] **Step 6: Mark the spec approved, then commit**

In the spec's status line, change `**draft, waiting for the owner's approval.**` to `**approved by the owner (4 December 2026).**`.

```bash
git status
git add client/src/lib/catalog.js client/src/lib/format.js client/src/lib/periods.js client/test docs/superpowers
git commit -m "Add catalog, money formats and period ranges for the redesign"
```

---

### Task 2: Period and date labels

**Files:**
- Create: `client/src/lib/labels.js`, `client/test/labels.test.js`

**Interfaces:**
- Consumes: `addDays`, `periodRange`, `periodValueOf`, `isoWeekValueToMonday` (`periods.js`), `parseDateLocal` (`format.js`)
- Produces, with values like those in the tests:
  - `periodName(g, value, today)`: the balance card's period
  - `periodShortName(g, value)`: table rows and the chart popover
  - `periodLongName(g, value)`: bar names for screen readers
  - `periodPhrase(g, value, today)`: follows "No sales …"
  - `tickLabel(g, value)`: x-axis labels
  - `dayLabel(dateStr, today)`: Activity day headers
  - `entryDate(dateStr)`: the details sheet's Date row
  - `formatDateTime(iso)`: the details sheet's Added row

- [ ] **Step 1: Write the failing test** in `client/test/labels.test.js`

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayLabel, entryDate, formatDateTime, periodLongName, periodName, periodPhrase, periodShortName, tickLabel } from '../src/lib/labels.js';

const TODAY = '2026-12-04'; // a Friday

test('periodName names the balance card period', () => {
  assert.equal(periodName('daily', '2026-12-04', TODAY), 'Today');
  assert.equal(periodName('daily', '2026-12-03', TODAY), 'Yesterday');
  assert.equal(periodName('daily', '2026-12-02', TODAY), 'Wed, Dec 2');
  assert.equal(periodName('daily', '2025-12-02', TODAY), 'Tue, Dec 2, 2025');
  assert.equal(periodName('weekly', '2026-W49', TODAY), 'This week');
  assert.equal(periodName('weekly', '2026-W48', TODAY), 'Nov 23–29');
  assert.equal(periodName('weekly', '2026-W44', TODAY), 'Oct 26–Nov 1');
  assert.equal(periodName('weekly', '2025-W48', TODAY), 'Nov 24–30, 2025');
  assert.equal(periodName('weekly', '2026-W01', TODAY), 'Dec 29, 2025–Jan 4, 2026');
  assert.equal(periodName('monthly', '2026-12', TODAY), 'December 2026');
  assert.equal(periodName('yearly', '2026', TODAY), '2026');
});

test('short and long names', () => {
  assert.equal(periodShortName('daily', '2026-12-04'), 'Fri, Dec 4');
  assert.equal(periodShortName('weekly', '2026-W49'), 'Nov 30–Dec 6');
  assert.equal(periodShortName('monthly', '2026-12'), 'Dec 2026');
  assert.equal(periodShortName('yearly', '2026'), '2026');
  assert.equal(periodLongName('daily', '2026-12-04'), 'Friday, December 4, 2026');
  assert.equal(periodLongName('weekly', '2026-W49'), 'Week of November 30, 2026');
  assert.equal(periodLongName('monthly', '2026-11'), 'November 2026');
  assert.equal(periodLongName('yearly', '2026'), '2026');
});

test('periodPhrase fits after "No sales"', () => {
  assert.equal(periodPhrase('daily', '2026-12-04', TODAY), 'today');
  assert.equal(periodPhrase('daily', '2026-12-03', TODAY), 'yesterday');
  assert.equal(periodPhrase('daily', '2026-12-02', TODAY), 'on Wed, Dec 2');
  assert.equal(periodPhrase('weekly', '2026-W49', TODAY), 'this week');
  assert.equal(periodPhrase('weekly', '2026-W48', TODAY), 'in the week of Nov 23');
  assert.equal(periodPhrase('monthly', '2026-12', TODAY), 'in December 2026');
  assert.equal(periodPhrase('yearly', '2026', TODAY), 'in 2026');
});

test('chart axis labels', () => {
  assert.equal(tickLabel('daily', '2026-12-04'), 'F');
  assert.equal(tickLabel('weekly', '2026-W49'), 'Nov 30');
  assert.equal(tickLabel('monthly', '2026-12'), 'D');
  assert.equal(tickLabel('yearly', '2026'), '2026');
});

test('day headers, entry dates and saved times', () => {
  assert.equal(dayLabel('2026-12-04', TODAY), 'Today');
  assert.equal(dayLabel('2026-12-03', TODAY), 'Yesterday');
  assert.equal(dayLabel('2026-12-02', TODAY), 'Wednesday, December 2');
  assert.equal(dayLabel('2025-12-02', TODAY), 'Tuesday, December 2, 2025');
  assert.equal(entryDate('2026-12-03'), 'Thu, Dec 3, 2026');
  assert.equal(formatDateTime(new Date(2026, 11, 3, 18, 42).toISOString()), 'Dec 3, 2026, 6:42 PM');
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `node --test client/test/labels.test.js`

Expected: FAIL, because `labels.js` can't be found.

- [ ] **Step 3: Implement `labels.js`**

- **Formatters:** build every `Intl.DateTimeFormat('en-US', …)` once, at module level, as `format.js` does.
- **Week ranges are built by hand, not with `formatRange`,** because `formatRange` inserts thin spaces. The year rules:
  - If the Monday and the Sunday fall in different years, show both full dates.
  - Otherwise, add `, YYYY` when that year isn't `today`'s year.
- **Daily names and phrases** add the year in the same way.
- **`formatDateTime`** replaces U+202F (Node's ICU puts it before AM/PM) with a plain space.

- [ ] **Step 4: Run it and see it pass**

Run: `node --test client/test/labels.test.js`

Expected: `# fail 0`.

- [ ] **Step 5: Commit**

```bash
git status
git add client/src/lib/labels.js client/test/labels.test.js
git commit -m "Add period, day and timestamp labels"
```

---

### Task 3: Chart series and window

**Files:**
- Create: `client/src/lib/series.js`, `client/test/series.test.js`, `client/test/fixtures.js`

**Interfaces:**
- Consumes:
  - `stepPeriod` (`periods.js`)
  - `periodValueOf` (Task 1)
  - `isPaid`, `expenseTotal` (Task 1)
  - `saleTotal`
  - `periodShortName` (Task 2)
- Produces:
  - `WINDOW_SIZE = { daily: 7, weekly: 12, monthly: 12, yearly: 6 }`
  - `periodSeries(sales, expenses, g, endValue, count) → [{ value, label, revenue, costs, net }]`, oldest first. `label` is `periodShortName`.
  - `windowCount(g, windowEnd, firstValue) → number`
  - `nextWindowEnd(g, windowEnd, selected, firstValue, currentValue) → value`. The spec's `count` argument is `WINDOW_SIZE[g]`, read inside.
  - `firstPeriodValue(ledger, g, currentValue) → value | null`
  - `chartScale(nets) → { ticks, min, max }`
  - `client/test/fixtures.js`, shared by Tasks 3–6

- [ ] **Step 1: Write the fixtures and the failing test**

`client/test/fixtures.js`:

```js
// Shared made-up records for the lib tests (not the farm's figures).
export const TODAY = '2026-12-04'; // a Friday; ISO week 2026-W49 runs Mon Nov 30 – Sun Dec 6
export const sales = [
  { id: 's1', eggSize: 'Large', quantity: 300, date: '2026-11-03', pricePerEgg: 7, totalPrice: 2100, status: 'paid', description: null, createdAt: '2026-11-03T08:00:00.000Z' },
  { id: 's2', eggSize: 'Large', quantity: 60, date: '2026-11-20', pricePerEgg: 7.5, totalPrice: null, status: 'pending', description: null, createdAt: '2026-11-20T08:00:00.000Z' },
  { id: 's3', eggSize: 'Medium', quantity: 150, date: '2026-12-02', pricePerEgg: 7, totalPrice: 1050, status: 'paid', description: null, createdAt: '2026-12-02T08:00:00.000Z' },
];
export const expenses = [
  { id: 'e1', item: 'Feeds', quantity: 2, date: '2026-11-10', price: 1450, description: null, createdAt: '2026-11-10T08:00:00.000Z' },
  { id: 'e2', item: 'Others', quantity: 1, date: '2026-09-15', price: 300, description: null, createdAt: '2026-09-15T08:00:00.000Z' },
];
export const harvests = [
  { id: 'h1', harvested: 1000, rejected: 30, date: '2026-12-01', createdAt: '2026-12-01T08:00:00.000Z' },
  { id: 'h2', harvested: 1025, rejected: 31, date: '2026-12-03', createdAt: '2026-12-03T08:00:00.000Z' },
];
export const ledger = { sales, expenses, harvests };
```

`client/test/series.test.js`:

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WINDOW_SIZE, chartScale, firstPeriodValue, nextWindowEnd, periodSeries, windowCount } from '../src/lib/series.js';
import { expenses, ledger, sales } from './fixtures.js';

test('periodSeries fills empty periods with zeros and leaves pending sales out', () => {
  const series = periodSeries(sales, expenses, 'monthly', '2026-12', 4);
  assert.deepEqual(series.map(({ value, revenue, costs, net }) => [value, revenue, costs, net]), [
    ['2026-09', 0, 300, -300],
    ['2026-10', 0, 0, 0],
    ['2026-11', 2100, 2900, -800],
    ['2026-12', 1050, 0, 1050],
  ]);
  assert.equal(series[3].label, 'Dec 2026');
});

test('periodSeries counts days and steps ISO weeks across the year end', () => {
  const days = periodSeries(sales, expenses, 'daily', '2026-12-04', 7);
  assert.equal(days[0].value, '2026-11-28');
  assert.deepEqual(days.find((p) => p.value === '2026-12-02'), { value: '2026-12-02', label: 'Wed, Dec 2', revenue: 1050, costs: 0, net: 1050 });
  assert.deepEqual(periodSeries([], [], 'weekly', '2027-W01', 3).map((p) => p.value), ['2026-W52', '2026-W53', '2027-W01']);
});

test('the window holds at most WINDOW_SIZE periods and never starts before the first entry', () => {
  assert.deepEqual(WINDOW_SIZE, { daily: 7, weekly: 12, monthly: 12, yearly: 6 });
  assert.equal(windowCount('monthly', '2026-12', '2026-10'), 3);
  assert.equal(windowCount('monthly', '2026-12', '2025-01'), 12);
  assert.equal(windowCount('weekly', '2027-W01', '2026-W52'), 3);
  assert.equal(windowCount('yearly', '2026', '2019'), 6);
  assert.equal(windowCount('monthly', '2026-12', null), 1); // no entries: just the current period
});

test('nextWindowEnd slides the window just far enough to include the selection', () => {
  assert.equal(nextWindowEnd('monthly', '2026-12', '2026-05', '2024-01', '2026-12'), '2026-12'); // inside: unchanged
  assert.equal(nextWindowEnd('monthly', '2026-12', '2025-12', '2024-01', '2026-12'), '2026-11'); // just before: window starts there
  assert.equal(nextWindowEnd('monthly', '2026-06', '2026-07', '2024-01', '2026-12'), '2026-07'); // just after: window ends there
  assert.equal(nextWindowEnd('weekly', '2027-W12', '2026-W53', '2026-W01', '2027-W12'), '2027-W11');
});

test('firstPeriodValue is the earliest entry of any kind, never later than now', () => {
  assert.equal(firstPeriodValue(ledger, 'monthly', '2026-12'), '2026-09');
  assert.equal(firstPeriodValue({ sales: [], expenses: [], harvests: [] }, 'monthly', '2026-12'), null);
  const onlyFuture = { sales: [{ ...sales[0], date: '2027-02-01' }], expenses: [], harvests: [] };
  assert.equal(firstPeriodValue(onlyFuture, 'monthly', '2026-12'), '2026-12');
});

test('chartScale picks at most three round intervals and always includes zero', () => {
  assert.deepEqual(chartScale([-800, 1050, 0]), { ticks: [-1000, 0, 1000, 2000], min: -1000, max: 2000 });
  assert.deepEqual(chartScale([500, 1200, 2600]), { ticks: [0, 1000, 2000, 3000], min: 0, max: 3000 });
  assert.deepEqual(chartScale([-300, -2600]), { ticks: [-3000, -2000, -1000, 0], min: -3000, max: 0 });
  assert.deepEqual(chartScale([-260, 260]), { ticks: [-500, 0, 500], min: -500, max: 500 });
  assert.deepEqual(chartScale([0, 0]), { ticks: [0], min: 0, max: 1 });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `node --test client/test/series.test.js`

Expected: FAIL, because `series.js` can't be found.

- [ ] **Step 3: Implement `series.js`**

- **`periodSeries`:** build the window's values with `stepPeriod`. Bucket each record with `periodValueOf`, so it runs in one pass with no per-period filter.
- **`nextWindowEnd`:**
  - The window start is `max(firstValue, windowEnd − (WINDOW_SIZE − 1))`.
  - A selection inside the window leaves the window as it is.
  - After the window, the window ends on the selection.
  - Before the window, the window ends at `min(selected + (WINDOW_SIZE − 1), currentValue)`.
- **`chartScale`:**
  - Take `hi = max(0, …nets)` and `lo = min(0, …nets)`. When both are 0, return `{ ticks: [0], min: 0, max: 1 }`.
  - Otherwise use the smallest step on the 1 / 2 / 2.5 / 5 × 10ⁿ ladder for which `ceil(hi/step) − floor(lo/step) ≤ 3`. Start the ladder at `10^floor(log10((hi − lo)/3))`.
  - Ticks run from `floor(lo/step)·step` to `ceil(hi/step)·step`.
  - Watch for −0, because `deepEqual` tells it apart from 0.

- [ ] **Step 4: Run it and see it pass**

Run: `node --test client/test/series.test.js`

Expected: `# fail 0`.

- [ ] **Step 5: Commit**

```bash
git status
git add client/src/lib/series.js client/test/series.test.js client/test/fixtures.js
git commit -m "Add the profit chart's series, window and scale"
```

---

### Task 4: Period summary and the change pill

**Files:**
- Create: `client/src/lib/summary.js`, `client/test/summary.test.js`

**Interfaces:**
- Consumes:
  - `isInSelectedPeriod`, `stepPeriod` (`periods.js`)
  - `periodRange`, `periodValueOf`, `addDays` (Task 1)
  - `isPaid`, `expenseTotal` (Task 1)
  - `saleTotal`
  - `formatCurrency` (Task 1)
- Produces:
  - `periodEntries(ledger, g, value) → { sales, expenses, harvests }`
  - `periodSummary(ledger, g, value) → { revenue, costs, net, eggsSold, avgPricePerEgg, avgHarvest, avgRejected, harvestCount, hasEntries }`
  - `netForRange(sales, expenses, from, to) → { revenue, costs, net, hasEntries }`
  - `comparisonRange(g, value, today) → { from, to, label, phrase, spoken }`
  - `changeFor(ledger, g, value, today) → { delta, label, phrase, spoken, hasEntries }`
  - `changeText(change) → { text, spoken }`
  - `unpaidSummary(sales) → { total, count }`
  - `allTimeProfit(sales, expenses) → number`

- [ ] **Step 1: Write the failing test** in `client/test/summary.test.js`

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allTimeProfit, changeFor, changeText, comparisonRange, netForRange, periodEntries, periodSummary, unpaidSummary } from '../src/lib/summary.js';
import { expenses, ledger, sales } from './fixtures.js';

test('netForRange sums paid sales minus costs between two dates, inclusive', () => {
  assert.deepEqual(netForRange(sales, expenses, '2026-11-01', '2026-11-30'), { revenue: 2100, costs: 2900, net: -800, hasEntries: true });
  assert.deepEqual(netForRange(sales, expenses, '2026-10-01', '2026-10-31'), { revenue: 0, costs: 0, net: 0, hasEntries: false });
  // an unpaid sale is an entry, but never revenue
  assert.deepEqual(netForRange(sales, expenses, '2026-11-15', '2026-11-25'), { revenue: 0, costs: 0, net: 0, hasEntries: true });
});

test('periodEntries and periodSummary cover one period', () => {
  const nov = periodEntries(ledger, 'monthly', '2026-11');
  assert.deepEqual([nov.sales.map((s) => s.id), nov.expenses.map((e) => e.id), nov.harvests.length], [['s1', 's2'], ['e1'], 0]);
  assert.deepEqual(periodSummary(ledger, 'monthly', '2026-12'), {
    revenue: 1050, costs: 0, net: 1050, eggsSold: 150, avgPricePerEgg: 7,
    avgHarvest: 1013, avgRejected: 31, harvestCount: 2, hasEntries: true,
  });
  const s = periodSummary(ledger, 'monthly', '2026-11');
  assert.deepEqual([s.revenue, s.eggsSold, s.net], [2100, 300, -800]); // the pending sale is left out
  assert.deepEqual(periodSummary(ledger, 'monthly', '2026-10'), {
    revenue: 0, costs: 0, net: 0, eggsSold: 0, avgPricePerEgg: null,
    avgHarvest: null, avgRejected: null, harvestCount: 0, hasEntries: false,
  });
});

test('the current month compares with the same days of last month', () => {
  assert.deepEqual(comparisonRange('monthly', '2026-12', '2026-12-04'),
    { from: '2026-11-01', to: '2026-11-04', label: 'Nov 1–4', phrase: 'in Nov 1–4', spoken: 'November 1 to 4' });
  const first = comparisonRange('monthly', '2026-12', '2026-12-01');
  assert.deepEqual([first.from, first.to, first.label, first.phrase, first.spoken], ['2026-11-01', '2026-11-01', 'Nov 1', 'on Nov 1', 'November 1']);
  const capped = comparisonRange('monthly', '2026-03', '2026-03-30');
  assert.deepEqual([capped.from, capped.to, capped.label], ['2026-02-01', '2026-02-28', 'Feb 1–28']);
  assert.equal(comparisonRange('monthly', '2028-03', '2028-03-31').to, '2028-02-29');
});

test('a finished month compares with the whole month before', () => {
  assert.deepEqual(comparisonRange('monthly', '2026-11', '2026-12-04'),
    { from: '2026-10-01', to: '2026-10-31', label: 'Oct', phrase: 'in Oct', spoken: 'October 2026' });
  assert.equal(comparisonRange('monthly', '2026-01', '2026-12-04').label, 'Dec 2025');
});

test('weeks compare the same weekdays, or the whole week once it is over', () => {
  assert.deepEqual(comparisonRange('weekly', '2026-W49', '2026-12-04'),
    { from: '2026-11-23', to: '2026-11-27', label: 'Mon–Fri last week', phrase: 'Mon–Fri last week', spoken: 'Monday to Friday last week' });
  const monday = comparisonRange('weekly', '2026-W49', '2026-11-30');
  assert.deepEqual([monday.from, monday.to, monday.label], ['2026-11-23', '2026-11-23', 'Mon last week']);
  const sunday = comparisonRange('weekly', '2026-W49', '2026-12-06');
  assert.deepEqual([sunday.from, sunday.to, sunday.label], ['2026-11-23', '2026-11-29', 'last week']);
  assert.deepEqual(comparisonRange('weekly', '2026-W48', '2026-12-04'),
    { from: '2026-11-16', to: '2026-11-22', label: 'week of Nov 16', phrase: 'in the week of Nov 16', spoken: 'the week of November 16' });
});

test('a day compares with the whole day before', () => {
  assert.deepEqual(comparisonRange('daily', '2026-12-04', '2026-12-04'),
    { from: '2026-12-03', to: '2026-12-03', label: 'yesterday', phrase: 'yesterday', spoken: 'yesterday' });
  assert.deepEqual(comparisonRange('daily', '2026-12-02', '2026-12-04'),
    { from: '2026-12-01', to: '2026-12-01', label: 'Tue, Dec 1', phrase: 'on Tue, Dec 1', spoken: 'Tuesday, December 1' });
});

test('years compare the same dates last year, capping 29 February', () => {
  assert.deepEqual(comparisonRange('yearly', '2026', '2026-12-04'),
    { from: '2025-01-01', to: '2025-12-04', label: 'Jan 1–Dec 4, 2025', phrase: 'in Jan 1–Dec 4, 2025', spoken: 'January 1 to December 4, 2025' });
  const leap = comparisonRange('yearly', '2028', '2028-02-29');
  assert.deepEqual([leap.from, leap.to, leap.label], ['2027-01-01', '2027-02-28', 'Jan 1–Feb 28, 2027']);
  const newYear = comparisonRange('yearly', '2026', '2026-01-01');
  assert.deepEqual([newYear.from, newYear.to, newYear.label], ['2025-01-01', '2025-01-01', 'Jan 1, 2025']);
  assert.deepEqual(comparisonRange('yearly', '2025', '2026-12-04'),
    { from: '2024-01-01', to: '2024-12-31', label: '2024', phrase: 'in 2024', spoken: '2024' });
});

test('changeFor measures the current period so far against its comparison', () => {
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-12', '2026-12-04'),
    { delta: -1050, label: 'Nov 1–4', phrase: 'in Nov 1–4', spoken: 'November 1 to 4', hasEntries: true });
  assert.deepEqual(changeFor(ledger, 'monthly', '2026-11', '2026-12-04'),
    { delta: -800, label: 'Oct', phrase: 'in Oct', spoken: 'October 2026', hasEntries: false });
});

test('changeText words the pill; the arrow and words carry the direction', () => {
  assert.deepEqual(changeText({ delta: 5120, label: 'Nov', phrase: 'in Nov', spoken: 'November 2026', hasEntries: true }),
    { text: '▲ ₱5,120.00 vs Nov', spoken: 'Up ₱5,120.00 compared with November 2026' });
  assert.deepEqual(changeText({ delta: -1050, label: 'Nov 1–4', phrase: 'in Nov 1–4', spoken: 'November 1 to 4', hasEntries: true }),
    { text: '▼ ₱1,050.00 vs Nov 1–4', spoken: 'Down ₱1,050.00 compared with November 1 to 4' });
  assert.deepEqual(changeText({ delta: 0.001, label: 'Nov', phrase: 'in Nov', spoken: 'November 2026', hasEntries: true }),
    { text: 'Same as Nov', spoken: 'Same as November 2026' });
  assert.deepEqual(changeText({ delta: 300, label: 'yesterday', phrase: 'yesterday', spoken: 'yesterday', hasEntries: false }),
    { text: 'No entries yesterday', spoken: 'No entries yesterday' });
});

test('unpaid is all-time; all-time profit leaves utang out', () => {
  assert.deepEqual(unpaidSummary(sales), { total: 450, count: 1 });
  assert.equal(allTimeProfit(sales, expenses), -50);
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `node --test client/test/summary.test.js`

Expected: FAIL, because `summary.js` can't be found.

- [ ] **Step 3: Implement `summary.js`**

- **When a period counts as current:** a period is current when `value === periodValueOf(today, g)`. The current side of `changeFor` covers from the period's start up to `today`, which is the spec's "P so far".
- **The comparison stretch** keeps the same offset from the start of the previous period (`stepPeriod(g, value, -1)`), capped at that period's last day.
- **`hasEntries`** means any sale (paid or not) or expense dated in the compared stretch.
- **Labels:** add `, YYYY` when the compared stretch's year differs from the selected period's year. Examples: 'Dec 2025', 'Jan 1–Dec 4, 2025', 'week of Dec 28, 2026'.
- **`phrase`** follows "No entries":
  - "on" before a single date
  - "in" before a range, a month or a year
  - nothing before "yesterday" or the weekday forms
  - a finished week reads "in the week of …"
- **Same as before:** `changeText` treats a delta that rounds to ₱0.00 as "Same as".
- **Averages:** `avgHarvest` and `avgRejected` are rounded with `Math.round`.

- [ ] **Step 4: Run it and see it pass**

Run: `node --test client/test/summary.test.js`

Expected: `# fail 0`.

- [ ] **Step 5: Commit**

```bash
git status
git add client/src/lib/summary.js client/test/summary.test.js
git commit -m "Add period summaries and the like-for-like change pill"
```

---

### Task 5: Carry-over defaults

**Files:**
- Create: `client/src/lib/carryOver.js`, `client/test/carryOver.test.js`

**Interfaces:**
- Consumes: `salePrices`, `saleTotal` (`salePricing.js`)
- Produces. "Latest" always means by `createdAt`, never by entry date.
  - `lastSaleDefaults(sales) → { eggSize }`, defaulting to `'Medium'`
  - `lastPerTray(sales, size) → string` such as `'210.00'`, or `''`
  - `lastExpenseDefaults(expenses) → { item }`, defaulting to `'Feeds'`
  - `lastPerItem(expenses, item) → string` such as `'1450.00'`, or `''`

- [ ] **Step 1: Write the failing test** in `client/test/carryOver.test.js`

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastExpenseDefaults, lastPerItem, lastPerTray, lastSaleDefaults } from '../src/lib/carryOver.js';
import { expenses, sales } from './fixtures.js';

test('a new sale starts on the size of the most recently saved sale', () => {
  assert.deepEqual(lastSaleDefaults([]), { eggSize: 'Medium' });
  assert.deepEqual(lastSaleDefaults([sales[0]]), { eggSize: 'Large' });
  const backdated = { ...sales[0], id: 's4', eggSize: 'Jumbo', date: '2026-10-01', createdAt: '2026-12-04T09:00:00.000Z' };
  assert.deepEqual(lastSaleDefaults([...sales, backdated]), { eggSize: 'Jumbo' });
});

test('per tray carries over from the most recent sale of that size', () => {
  const sale = (id, quantity, pricePerEgg, totalPrice, createdAt) => ({ id, eggSize: 'Large', quantity, pricePerEgg, totalPrice, status: 'paid', date: '2026-12-01', createdAt });
  const older = sale('a', 300, 7.5, null, '2026-12-01T08:00:00.000Z');
  const newer = sale('b', 305, 7, 2135, '2026-12-02T08:00:00.000Z');
  assert.equal(lastPerTray([older, newer], 'Large'), '210.00');
  assert.equal(lastPerTray([older], 'Large'), '225.00');
  assert.equal(lastPerTray([older, newer], 'Jumbo'), '');
});

test('a new expense starts on the most recent item and its per-item price', () => {
  assert.deepEqual(lastExpenseDefaults(expenses), { item: 'Feeds' });
  assert.deepEqual(lastExpenseDefaults([expenses[1]]), { item: 'Others' });
  assert.deepEqual(lastExpenseDefaults([]), { item: 'Feeds' });
  assert.equal(lastPerItem(expenses, 'Feeds'), '1450.00');
  assert.equal(lastPerItem(expenses, 'Fly Trap'), '');
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `node --test client/test/carryOver.test.js`

Expected: FAIL, because `carryOver.js` can't be found.

- [ ] **Step 3: Implement `carryOver.js`**

`lastPerTray` is `salePrices({ basis: 'existing', amount: saleTotal(s).toFixed(2), quantity: s.quantity }, s.quantity).perTray`. That's the same derivation the Edit form uses, so the rounding matches.

- [ ] **Step 4: Run it and see it pass**

Run: `node --test client/test/carryOver.test.js`

Expected: `# fail 0`.

- [ ] **Step 5: Commit**

```bash
git status
git add client/src/lib/carryOver.js client/test/carryOver.test.js
git commit -m "Carry size, item and price over from the last entry"
```

---

### Task 6: Activity feed logic

**Files:**
- Create: `client/src/lib/activity.js`, `client/test/activity.test.js`

**Interfaces:**
- Consumes: `saleTotal`, `isPaid`, `expenseTotal`, `formatCurrency`, `formatSigned`, `formatCount`, `formatTrays`, `dayLabel`
- Produces:
  - `FILTERS = ['all', 'sales', 'expenses', 'harvests', 'unpaid']`
  - `activityEntries(ledger) → Entry[]`, sorted by `date` descending, then `createdAt` descending. Each `Entry` is `{ key, kind, id, date, createdAt, title, subtitle, note, amount, amountText, tone, pending, record }`:
    - `kind` is `'sale' | 'expense' | 'harvest'`
    - `key` is `` `${kind}:${id}` ``
    - `tone` is `'positive' | 'pending' | 'label' | 'secondary'`
  - `filterActivity(entries, { filter, query }) → Entry[]`
  - `activityTotals(entries, filter, hasQuery) → string | null`
  - `groupByDay(entries, { today, limit }) → { groups: [{ date, label, net, entries }], hasMore }`. `net` is `null` on a day with no paid sale and no expense.

- [ ] **Step 1: Write the failing test** in `client/test/activity.test.js`

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityEntries, activityTotals, filterActivity, groupByDay } from '../src/lib/activity.js';
import { periodSummary } from '../src/lib/summary.js';
import { TODAY, ledger } from './fixtures.js';

const sale = { id: 's1', eggSize: 'Large', quantity: 305, date: '2026-12-04', pricePerEgg: 7, totalPrice: 2135, status: 'paid', description: 'Aling Nena', createdAt: '2026-12-04T10:00:00.000Z' };
const unpaid = { ...sale, id: 's2', status: 'pending', description: 'Sari-sari store', createdAt: '2026-12-04T07:00:00.000Z' };
const expense = { id: 'e1', item: 'Medicines/Vitamins', quantity: 1, date: '2026-12-04', price: 895, description: null, createdAt: '2026-12-04T09:00:00.000Z' };
const harvest = { id: 'h1', harvested: 1050, rejected: 30, date: '2026-12-04', createdAt: '2026-12-04T08:00:00.000Z' };
const day = { sales: [sale, unpaid], expenses: [expense], harvests: [harvest] };
const row = ({ key, kind, title, subtitle, amount, amountText, tone, pending }) => ({ key, kind, title, subtitle, amount, amountText, tone, pending });

test('each kind of entry becomes one row', () => {
  const [s, e, h, u] = activityEntries(day);
  assert.deepEqual(row(s), { key: 'sale:s1', kind: 'sale', title: 'Large', subtitle: '10 trays + 5 pcs · Aling Nena', amount: 2135, amountText: '+₱2,135.00', tone: 'positive', pending: false });
  assert.deepEqual(row(e), { key: 'expense:e1', kind: 'expense', title: 'Medicines/Vitamins', subtitle: '1 × ₱895.00', amount: 895, amountText: '−₱895.00', tone: 'label', pending: false });
  assert.deepEqual(row(h), { key: 'harvest:h1', kind: 'harvest', title: 'Harvest', subtitle: '1,020 good · 30 rejected', amount: 1050, amountText: '1,050 eggs', tone: 'secondary', pending: false });
  assert.deepEqual(row(u), { key: 'sale:s2', kind: 'sale', title: 'Large', subtitle: '10 trays + 5 pcs · Sari-sari store', amount: 2135, amountText: '₱2,135.00', tone: 'pending', pending: true });
  assert.equal(s.record, sale);
});

test('rows run newest date first, then most recently saved within a day', () => {
  const backdated = { ...sale, id: 's0', date: '2026-12-03', createdAt: '2026-12-04T11:00:00.000Z' };
  assert.deepEqual(activityEntries({ ...day, sales: [backdated, sale, unpaid] }).map((r) => r.key),
    ['sale:s1', 'expense:e1', 'harvest:h1', 'sale:s2', 'sale:s0']);
});

test('filters pick one kind, Sales includes unpaid sales, and search ignores case and outer spaces', () => {
  const all = activityEntries(day);
  const keys = (filter, query = '') => filterActivity(all, { filter, query }).map((r) => r.key);
  assert.deepEqual(keys('sales'), ['sale:s1', 'sale:s2']);
  assert.deepEqual(keys('unpaid'), ['sale:s2']);
  assert.deepEqual(keys('expenses'), ['expense:e1']);
  assert.deepEqual(keys('harvests'), ['harvest:h1']);
  assert.deepEqual(keys('all', '  nena '), ['sale:s1']);
  assert.deepEqual(keys('all', 'MEDICINES'), ['expense:e1']);
  assert.deepEqual(keys('unpaid', 'nena'), []);
});

test('the totals line sums exactly the rows shown', () => {
  const all = activityEntries(day);
  const by = (filter) => filterActivity(all, { filter, query: '' });
  assert.equal(activityTotals(all, 'all', false), null);
  assert.equal(activityTotals(by('sales'), 'sales', false), '2 sales · ₱2,135.00 paid · ₱2,135.00 unpaid');
  assert.equal(activityTotals(by('sales').slice(0, 1), 'sales', false), '1 sale · ₱2,135.00 paid');
  assert.equal(activityTotals(by('unpaid'), 'unpaid', false), '1 unpaid · ₱2,135.00 owed');
  assert.equal(activityTotals(by('expenses'), 'expenses', false), '1 expense · ₱895.00');
  assert.equal(activityTotals(by('harvests'), 'harvests', false), '1 harvest · 1,020 good eggs');
  assert.equal(activityTotals(all, 'all', true), '4 results');
  assert.equal(activityTotals(all.slice(0, 1), 'all', true), '1 result');
  assert.equal(activityTotals([], 'sales', false), null);
});

test("day groups carry the whole day's net and leave utang out", () => {
  const yesterday = { ...expense, id: 'e2', date: '2026-12-03', quantity: 2, price: 150, createdAt: '2026-12-03T08:00:00.000Z' };
  const onlyUtang = { ...unpaid, id: 's3', date: '2026-12-02', createdAt: '2026-12-02T08:00:00.000Z' };
  const entries = activityEntries({ sales: [sale, unpaid, onlyUtang], expenses: [expense, yesterday], harvests: [harvest] });
  const page = groupByDay(entries, { today: TODAY, limit: 30 });
  assert.deepEqual(page.groups.map((g) => [g.date, g.label, g.net, g.entries.length]), [
    ['2026-12-04', 'Today', 1240, 4],
    ['2026-12-03', 'Yesterday', -300, 1],
    ['2026-12-02', 'Wednesday, December 2', null, 1],
  ]);
  assert.equal(page.hasMore, false);
  const first = groupByDay(entries, { today: TODAY, limit: 1 });
  assert.deepEqual(first.groups.map((g) => [g.date, g.net, g.entries.length]), [['2026-12-04', 1240, 1]]); // hidden rows still count
  assert.equal(first.hasMore, true);
});

test('day nets add up to the net Overview shows for the period', () => {
  const { groups } = groupByDay(activityEntries(ledger), { today: TODAY, limit: Infinity });
  const november = groups.filter((g) => g.date.startsWith('2026-11')).reduce((sum, g) => sum + (g.net ?? 0), 0);
  assert.equal(november, periodSummary(ledger, 'monthly', '2026-11').net);
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `node --test client/test/activity.test.js`

Expected: FAIL, because `activity.js` can't be found.

- [ ] **Step 3: Implement `activity.js`**

- **Search:** matches `title + ' ' + subtitle + ' ' + note`, lowercased, against the trimmed and lowercased query.
- **Day nets:** `groupByDay` works out each date's net from **every** entry passed in for that date before it pages. Then it takes the first `limit` entries and groups them.

- [ ] **Step 4: Run it and see it pass**

Run: `npm test --prefix client`

Expected: `# fail 0`.

- [ ] **Step 5: Commit**

```bash
git status
git add client/src/lib/activity.js client/test/activity.test.js
git commit -m "Add the Activity feed's rows, filters, totals and day groups"
```

---

### Task 7: Visual foundation (tokens, system font, page shell)

**Files:**
- Rewrite: `client/src/index.css`
- Modify: `client/index.html`, `client/src/main.jsx`, `client/package.json` and the lockfile (the uninstall)
- Modify: `.claude/skills/run-eggfarm/cdp.mjs`, `.claude/skills/run-eggfarm/driver.mjs`

**Interfaces:**
- Produces:
  - **Colour tokens:** CSS variables `--bg`, `--surface`, `--surface-raised`, `--sheet`, `--fill`, `--separator`, `--label`, `--label-2`, `--label-3`, `--tint`, `--brand`, `--card-a`, `--card-b`, `--positive`, `--pending`, `--destructive`, `--badge`, `--kind-sale`, `--kind-expense`, `--kind-harvest`, `--chart-profit`, `--chart-loss`, `--chart-costs`, `--chart-grid`, `--chart-zero` and `--thumb`, with the §8 values for light, and for dark under `@media (prefers-color-scheme: dark)`.
  - **Tailwind colour utilities** through `@theme inline { --color-<token>: var(--<token>) }`: `bg-bg`, `bg-surface`, `bg-surface-raised`, `bg-sheet`, `bg-fill`, `border-separator`, `text-label`, `text-label-2`, `text-label-3`, `text-tint`, `bg-brand`, `text-positive`, `text-pending`, `text-destructive`, `bg-badge`, `bg-kind-*` and `bg-thumb`.
    - Chart colours and the card gradient are used as `var(--…)`.
  - **Type utilities,** sized in rem with line height and weight via `--text-<name>--line-height` and `--text-<name>--font-weight`:

    | Utility | Size / line height | Weight |
    |---|---|---|
    | `text-large-title` | 2.125rem / 2.5625rem | 700 |
    | `text-hero` | 3rem / 3.25rem | 600 |
    | `text-sheet-amount` | 1.75rem / 2.125rem | 700 |
    | `text-title3` | 1.25rem / 1.5625rem | 600 |
    | `text-headline` | 1.0625rem / 1.375rem | 600 |
    | `text-body` | 1.0625rem / 1.375rem | |
    | `text-subhead` | 0.9375rem / 1.25rem | |
    | `text-footnote` | 0.8125rem / 1.125rem | |
    | `text-caption` | 0.75rem / 1rem | |
    | `text-caption2` | 0.6875rem / 0.8125rem | |

  - **Driver commands:**
    - `media <light|dark>`
    - `motion <reduce|no-preference>`
    - `assert <js expression>`, which fails the script with `assertion failed: <expression>` when the result is falsy
  - **`cdp.mjs`:** `page.setMedia({ colorScheme, reducedMotion })`, through `Emulation.setEmulatedMedia`

- [ ] **Step 1: Read `craft-floor.md`** (see Global Constraints). Note anything that bears on tokens, type or focus.

- [ ] **Step 2: Add the driver commands** (`media`, `motion`, `assert`) and `setMedia`. `setMedia` sends both media features on every call, so setting one keeps the other.

- [ ] **Step 3: Write the check, and see it fail on the current build**

```bash
npm run build --prefix client
node .claude/skills/run-eggfarm/driver.mjs <<'EOF'
nav /
wait-for input[autocomplete="username"]
assert getComputedStyle(document.body).backgroundColor === 'rgb(242, 242, 247)'
assert getComputedStyle(document.body).fontFamily.startsWith('ui-sans-serif')
assert !performance.getEntriesByType('resource').some((e) => e.name.endsWith('.woff2'))
assert document.querySelector('meta[name=viewport]').content.includes('viewport-fit=cover')
media dark
assert getComputedStyle(document.body).backgroundColor === 'rgb(0, 0, 0)'
assert getComputedStyle(document.documentElement).getPropertyValue('--tint').trim().toUpperCase() === '#409CFF'
EOF
```

Expected: `FAIL: assertion failed: getComputedStyle(document.body).backgroundColor === 'rgb(242, 242, 247)'`

- [ ] **Step 4: Rewrite `index.css`**

- **Order:** `@import "tailwindcss";`, then the light tokens on `:root`, the dark tokens in the media query, `@theme inline` for the colours, and `@theme` for the text sizes.
- **Base rules:**
  - `html { color-scheme: light dark; scrollbar-gutter: stable; }`
  - `body { background: var(--bg); color: var(--label); }`
  - `#root { overflow-x: clip; min-height: 100dvh; }`. Keep today's comment saying why.
  - `:focus-visible { outline: 2px solid var(--tint); outline-offset: 2px; }`
  - `html.sheet-open { overflow: hidden; }`, which Task 8 uses.
- **Don't use a global reduced-motion rule.**

- [ ] **Step 5: Update the `index.html` head and the fonts**

Replace the viewport and theme-color tags with these lines:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F2F2F7" />
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#000000" />
<meta name="color-scheme" content="light dark" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
```

- In `main.jsx`, remove both `@fontsource` imports and their comment.
- Then run `npm uninstall @fontsource-variable/bitter @fontsource-variable/work-sans --prefix client`.
- The old screens look unstyled until Tasks 8–15 replace them. That's expected.

- [ ] **Step 6: Run the check from Step 3 again, plus tests, lint and build**

Expected: the driver prints no `FAIL:` line. Tests, lint and build all pass.

- [ ] **Step 7: Commit**

```bash
git status
git add client .claude/skills/run-eggfarm/cdp.mjs .claude/skills/run-eggfarm/driver.mjs
git commit -m "Add light and dark tokens, the system font and the page shell"
```

---

### Task 8: App shell, sheets and the sectioned smoke test

**Files:**
- Create in `client/src/`:
  - `screens/AppShell.jsx`
  - placeholder screens `screens/Overview.jsx` and `screens/Activity.jsx`, which render only their `LargeTitle`
  - `components/TabBar.jsx`, `LargeTitle.jsx`, `Sheet.jsx`, `ConfirmDialog.jsx`, `Toast.jsx`, `Banner.jsx` and `Skeleton.jsx`
  - `sheets/AccountSheet.jsx`
  - `lib/useMediaQuery.js`
- Modify: `client/src/App.jsx`, `.claude/skills/run-eggfarm/cdp.mjs`, `.claude/skills/run-eggfarm/driver.mjs`
- Rewrite: `.claude/skills/run-eggfarm/smoke.mjs`

**Interfaces:**
- Consumes: `useLedger`, `getTodayLocal`, `ScreenTransition` (`MotionUI.jsx`), `SPRING` (`lib/motion.js`)
- Produces:
  - **`Sheet` and its helpers:**
    - `Sheet({ open, onClose, title, leading, trailing, dirty = false, discardTitle, busy = false, children })`
    - `useSheet() → { requestClose }`
    - `BarButton({ children, onClick, type = 'button', form, emphasis = false, busy = false })`
  - **Dialogs, toasts and banners:**
    - `ConfirmDialog({ open, title, message, confirmLabel, cancelLabel = 'Cancel', destructive = false, onConfirm, onCancel })`
    - `ToastProvider`, `useToast() → (message: string) => void`
    - `Banner({ children, actionLabel, onAction })`, which renders `role="alert"`
  - **Chrome:**
    - `TabBar({ tab, onOverview, onActivity, onAdd })`
    - `LargeTitle({ title, trailing, below })`
    - `OverviewSkeleton()`
  - **Account sheet:** `AccountSheet({ open, onClose, username, onLogout })`
  - **Hook:** `useMediaQuery(query) → boolean`
  - **`AppShell({ username, onLogout, initialLedger })`** owns:
    - `ledger = useLedger(initialLedger)`
    - `tab`: `'overview' | 'activity'`, read from the hash
    - `overview`: `{ granularity: 'monthly', selected, windowEnd, view: 'chart' }`, with both period values starting at `getPeriodDefaultValue('monthly')`
    - `activity`: `{ filter: 'all', query: '', limit: 30 }`
    - `sheet`: `null | { type: 'add', kind } | { type: 'details', key } | { type: 'account' }`
    - `today = getTodayLocal()`, worked out on each render
  - **`cdp.mjs`:** `page.press(key)` and `page.drag(selector, dx, dy)`. `drag` presses the mouse at the element's centre, moves in steps and releases.
  - **Driver:**
    - `press <Key>`, through `page.press(key)` with `Input.dispatchKeyEvent`. It covers Escape, Enter, Tab, ArrowLeft, ArrowRight, Home and End.
    - `back`, which runs `history.back()` and waits 300ms.
    - `login` now waits for `nav[aria-label="Tabs"]`.
  - **Smoke runner** (later tasks add sections):
    - `node smoke.mjs [--out DIR] [--dist DIR] [--only a,b]`
    - The section order is `signIn, shell, overview, chart, addSale, addOther, activity, details, signOut`.
    - `signIn` always runs. `--only` runs `signIn` plus the sections named.
    - `signOut` (which includes the no-console-errors check) runs last.

**Decisions the code must follow:**

- **Tabs:**
  - `#activity` means Activity, and anything else means Overview. The app reads the hash on load and listens for `hashchange`.
  - The Activity tab, "See all" and the Unpaid shortcuts call `history.pushState({ tab: 'activity' }, '', '#activity')`.
  - The Overview tab calls `history.back()` when `history.state?.tab === 'activity'`. Otherwise it calls `replaceState` to the bare path. That way Back never returns to a tab the owner just left.
  - Tab links are `<a href="/">` and `<a href="#activity">`, which the app handles itself. The current one has `aria-current="page"`.
- **The Sheet:**
  - **Markup and backdrop:**
    - It's a native `<dialog class="sheet">`, opened with `showModal()` and styled as a full-screen transparent layer.
    - `::backdrop` is transparent. A motion backdrop `div` draws black at 40% (60% in dark) and fades.
    - The panel is a `motion.div` inside an `AnimatePresence`. `onExitComplete` calls `dialog.close()`, so the exit animation plays before the dialog closes.
    - Closing hands focus back to the opener.
  - **Size and position:**
    - On phones it's a bottom panel, full width, with 16px top corners.
    - Its height is `min(92dvh, visualViewport.height − 8px)`, kept current by a `visualViewport` resize listener. It sits on the keyboard's top edge, so the top bar stays visible above the keyboard.
    - The scrolling region is `.sheet-body`, with `overscroll-behavior: contain`.
    - At 768px and up (`useMediaQuery`), it becomes a centred 480px modal that fades in and scales up from 0.96.
  - **Motion:**
    - The panel rises in about 250ms on `SPRING` and drops away in about 200ms.
    - While a sheet is open, `html` gets the class `sheet-open`.
  - **History and closing:**
    - **On open:** `history.pushState({ sheet: true }, '')`.
    - **`requestClose`:**
      - Does nothing while `busy`.
      - If `dirty`, it opens `ConfirmDialog` with `discardTitle`, confirm label "Discard" and cancel label "Keep editing". Otherwise it calls `onClose()`.
    - **When `open` turns false while the sheet's history entry is still on top:** call `history.back()` and ignore the `popstate` that follows.
    - **On a `popstate` the app didn't cause** (the phone's Back):
      - If `dirty`, push the entry again and ask.
      - Otherwise call `onClose()`.
    - **Escape:** the dialog's `cancel` event calls `preventDefault()`, then `requestClose()`.
    - **Backdrop:** a click whose target is the dialog itself calls `requestClose()`.
    - **A native `close` the app didn't start** (the browser's close watcher) calls `onClose()`, so React state stays in sync.
  - **Dragging:**
    - Only the grabber and top bar start a drag, through motion `useDragControls`. The panel has `dragListener={false}` and `drag="y"` with constraints `{ top: 0, bottom: 0 }` and elastic `{ top: 0, bottom: 1 }`.
    - Releasing more than 120px down, or faster than 500px/s, calls `requestClose()`. Anything else springs back.
    - The handle area has `touch-action: none`.
  - **Top bar:**
    - It's 44px tall and holds `leading`, the title as an `h2` (17px semibold) and `trailing`.
    - `BarButton` with `emphasis` is semibold tint. With `busy`, it shows a `motion-safe:animate-spin` spinner, reads "Saving…" and has `aria-disabled="true"`.
- **ConfirmDialog:**
  - It's its own `<dialog class="confirm">`, opened with `showModal()` and stacked above the sheet.
  - Escape and the cancel button call `onCancel`.
  - The confirm button is `text-destructive` when `destructive` is set.
- **Toasts:**
  - `ToastProvider` always renders `<div role="status" aria-live="polite">`. Inside it, one `.toast` at a time hides after 4s.
  - The toast is centred, at most 360px wide, and sits 12px above the tab bar.
  - It's a dark capsule in light mode and a light one in dark mode. It fades and slides about 8px over 200ms.
- **TabBar:**
  - A `nav[aria-label="Tabs"]`: a floating capsule 16px in from the sides, about 64px tall, above `env(safe-area-inset-bottom)`.
  - Its material is `--surface` at about 80% with a backdrop blur and a hairline edge.
  - Icons are lucide `Wallet` and `List` at 24px, plus a raised 56px `bg-brand` button, `button[aria-label="Add entry"]`, with `Plus`.
  - At 768px and up, the bar is at most 400px wide and centred.
- **Page padding:** page content gets bottom padding of the tab bar height plus the safe area plus 24px, so the bar never covers the last row.
- **Page width:**
  - At 768px and up, page content sits in a centred column at most 640px wide.
  - Activity keeps that width at every size.
  - Task 11 widens the Overview to two columns at 1100px and up.
- **LargeTitle:**
  - An `h1` at 34px bold. The top padding includes `env(safe-area-inset-top)`.
  - An IntersectionObserver on the `h1` fades in a fixed `.compact-bar` (44px, centred 17px title, the translucent material, a hairline) over 150ms. The bar is `aria-hidden="true"`, because the `h1` stays in the page.
- **States:**
  - While `loading`, show `OverviewSkeleton`. It uses blocks in `--fill` with `motion-safe:animate-pulse`. Its tab-bar shape is a `div`, not a `nav`, so the driver's `login` waits for real data.
  - With an error and nothing loaded yet, show a full-screen "Couldn't load the ledger", the error text and a Retry button that calls `retry()`. Track "loaded once" in a ref.
  - With an error after a load, show `Banner` "Couldn't refresh. Showing what was loaded before." with Retry.
  - When `syncStatus === 'slow'`, show an "Updating…" pill under the title.
- **The account button** is a 36px `bg-fill` circle holding the username's first letter, with `aria-label="Account"`.
- **The account sheet** shows a 56px initial circle, "Signed in as {username}" and a destructive "Log out" row. Log out closes the sheet, then calls `onLogout`.
- **`App.jsx`:**
  - Render `AppShell` instead of `EggFarmDashboard`, and `OverviewSkeleton` instead of `DashboardSkeleton`.
  - Remove the `loadTrendChart` call and its comment.
  - Keep `ScreenTransition` and the parallel session and ledger requests.

- [ ] **Step 1: Read `craft-floor.md` and `operate.md`.**

- [ ] **Step 2: Add the driver commands** (`press`, `back`) and change `login` to wait for the tab bar.

- [ ] **Step 3: Rewrite `smoke.mjs` as a sectioned runner, and write the shell checks first**

Keep today's `check` and `shot` helpers, the failure screenshot and the exit code. Add these:

```js
import { getTodayLocal } from '../../../client/src/lib/periods.js';
const today = getTodayLocal(); // same machine and clock as the browser
const norm = (s) => (s ?? '').replace(/’/g, "'").trim();
const text = async (selector) => norm(await page.evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent`));
const exists = (selector) => page.evaluate(`!!document.querySelector(${JSON.stringify(selector)})`);
// The phone's Back button. Wherever a later task's checks say `back`, they mean this helper.
const back = async () => { await page.evaluate('history.back()'); await page.sleep(300); };
// The ledger exactly as the client sees it, mapped like api.js's row mappers.
async function ledger() {
  const raw = await page.evaluate(`fetch('/api/ledger').then((r) => r.json())`);
  return {
    sales: raw.sales.map((r) => ({ id: r.id, eggSize: r.eggSize, quantity: r.quantity, date: r.saleDate, pricePerEgg: Number(r.pricePerEgg), totalPrice: r.totalPrice == null ? null : Number(r.totalPrice), status: r.status, description: r.description, createdAt: r.createdAt })),
    expenses: raw.expenses.map((r) => ({ id: r.id, item: r.item, quantity: r.quantity, date: r.expenseDate, price: Number(r.price), description: r.description, createdAt: r.createdAt })),
    harvests: raw.harvests.map((r) => ({ id: r.id, harvested: r.harvested, rejected: r.rejected, date: r.harvestDate, createdAt: r.createdAt })),
  };
}
// Runs `fn` against a second, fresh mock, such as an empty ledger. The
// sign-in cookie is shared because cookies ignore the port.
async function withMock(options, fn) { /* start on options.port, goto, wait for the tab bar, run, close, return to the main mock */ }
```

**`signIn`**: today's sign-in checks, which are the wrong password, show password and the right password. Signing in now waits for `nav[aria-label="Tabs"]`.

**`shell`** checks:
- **Tabs:**
  - `nav[aria-label="Tabs"] a[aria-current="page"]` reads "Overview", and the `h1` is "Overview".
  - Clicking `a[href="#activity"]` gives `location.hash === '#activity'`, `h1` "Activity" and `aria-current` on Activity.
  - `back` gives hash `''` and `h1` "Overview".
  - Activity, then the Overview tab, gives hash `''` and `h1` "Overview".
- **Account sheet:**
  - `button[aria-label="Account"]` opens `dialog.sheet[open]` containing "Signed in as demo". `back` closes it, with no `dialog[open]`, the hash still `''` and the tab bar visible.
  - Open it again and `press Escape`: it closes, and `document.activeElement` is the Account button.
  - Open it again, then dispatch a `click` on the `dialog.sheet` element itself: it closes.
  - Open it again:
    - `page.drag` on the sheet's `.sheet-body` (0, 200) leaves it open, because only the handle drags.
    - `page.drag` on the grabber (0, 200) closes it.
- **Toast region:** `[role="status"]` exists.

**`signOut`**: keep today's frame-by-frame width sampler around logging out and back in. Logging out now goes through the account sheet's "Log out". Then the no-console-errors check.

- [ ] **Step 4: Build, run the smoke test and see the shell checks fail**

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only shell`

Expected: FAIL, waiting for `nav[aria-label="Tabs"]`.

- [ ] **Step 5: Build the shell, the sheet and the other pieces** to the decisions above.

- [ ] **Step 6: Build and run the whole smoke test**

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs`

Expected: `all checks passed`. Tests and lint pass too.

- [ ] **Step 7: Take screenshots and look at them**

Use the driver to capture the shell and the account sheet at 390×844, in `media light` and `media dark`. Check the tab bar, the title and the sheet against spec §6 and §7.5.

- [ ] **Step 8: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm
git commit -m "Add the app shell: tabs, sheets with Back support, toasts and the sectioned smoke test"
```

---

### Task 9: Login

**Files:**
- Rewrite: `client/src/LoginPage.jsx`
- Create: `client/src/components/AppIcon.jsx`
- Modify: `.claude/skills/run-eggfarm/smoke.mjs` (`signIn`)

**Interfaces:**
- Consumes: `login`, `errorMessage` (`api.js`)
- Produces: `AppIcon({ size = 72 })`, which renders `<img src="/favicon.svg" width height alt="">`. `LoginPage({ onLoggedIn })` keeps its prop.

**Spec §7.6:**
- **Layout:** a centred column at most 400px wide, on `--bg`.
- **Heading:** the icon, an `h1` "Egg Farm Ledger" at 28px bold, and "Sign in to the farm's ledger" in `text-label-2`.
- **Form:** an inset list with two fields.
  - The username field keeps `autocomplete="username"` and `autocapitalize="none"`.
  - The password field keeps `autocomplete="current-password"`, with a 44×44 show/hide button labelled "Show password" / "Hide password".
- **Button:** a full-width 50px `bg-brand` "Sign in" button, which reads "Signing in…" with a spinner while working.
- **Errors** appear under the button as `role="alert"`: "Wrong username or password." for a 401, otherwise "Could not log in. Please try again."

- [ ] **Step 1: Read `craft-floor.md`.**

- [ ] **Step 2: Add `signIn` checks, and see them fail on the current build**
  - The `h1` reads "Egg Farm Ledger".
  - The body contains "Sign in to the farm's ledger".
  - After a wrong password, `[role="alert"]` contains "Wrong username or password."
  - The show-password button measures at least 44×44 (`getBoundingClientRect`).
  - The username input's font size is at least 16px.

- [ ] **Step 3: Rewrite `LoginPage.jsx` and add `AppIcon`.** The icon is still the old one until Task 16; that's expected.

- [ ] **Step 4: Build and run the smoke test**

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only shell`

Expected: `all checks passed`.

- [ ] **Step 5: Take screenshots** of the login page at 390×844 and 1280×800, light and dark, and look at them.

- [ ] **Step 6: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm/smoke.mjs
git commit -m "Redesign the sign-in screen"
```

---

### Task 10: Overview top (period control, balance card, quick actions)

**Files:**
- Create: `client/src/components/Segmented.jsx`, `BalanceCard.jsx`, `HeroAmount.jsx`, `QuickActions.jsx`
- Modify: `client/src/screens/Overview.jsx`, `client/src/screens/AppShell.jsx`
- Modify: `.claude/skills/run-eggfarm/cdp.mjs`, `driver.mjs`, `smoke.mjs` (adds the `overview` section)

**Interfaces:**
- Consumes: `periodSummary`, `changeFor`, `changeText`, `unpaidSummary` (Task 4), `periodName` (Task 2), `splitCurrency`, `formatCurrency` (Task 1), `getPeriodDefaultValue`
- Produces:
  - `Segmented({ name, label, options: [{ value, label, ariaLabel? }], value, onChange, size = 'md' })`. It renders native radios (`input[type=radio][name]`), and the options' labels are the segments. `sm` is 36px tall, `md` 40px. A `bg-thumb` thumb glides about 200ms (motion `layoutId`). Focus shows the ring on the segment.
  - `HeroAmount({ value })` renders `p.hero-amount`.
  - `BalanceCard({ periodName, net, change, revenue, costs, emptyLedger })`, where `change` is `{ text, spoken } | null`.
  - `QuickActions({ unpaidCount, onAdd(kind), onUnpaid })`.
  - `Overview({ ledger, today, state, onStateChange, onAdd, onOpenEntry, onShowUnpaid, onShowActivity })`.
  - `cdp.mjs`:
    - `page.setNetwork({ offline = false, latency = 0 })` (`Network.emulateNetworkConditions`)
    - `page.blockUrls(patterns)` (`Network.setBlockedURLs`)
  - Driver:
    - `offline <on|off>`
    - `block <pattern|off>`

**Details:**
- **Period control:**
  - `Segmented` with `size="sm"`, name `granularity`, label "Period", options Day / Week / Month / Year mapping to `daily` / `weekly` / `monthly` / `yearly`.
  - Changing it sets `selected = windowEnd = getPeriodDefaultValue(g)`.
- **BalanceCard:**
  - Padding 20px, radius 20px, background `linear-gradient(var(--card-a), var(--card-b))`.
  - One soft blue shadow, in light mode only. All text is white.
  - The top row has "Net profit" on the left and `.balance-period` on the right.
  - Then `HeroAmount`, then the `.change-pill`: white on `rgba(255,255,255,.18)`, fully round. Its visible text is `aria-hidden`, and an `sr-only` span holds `spoken`.
  - The bottom row shows Revenue and Costs: 13px labels over 17px semibold `tabular-nums` values in `.balance-revenue` and `.balance-costs`.
  - With `emptyLedger`, the pill's place shows "No entries yet".
  - The card doesn't respond to taps.
- **HeroAmount:**
  - Pesos at `text-hero`, with the cents at `0.6em` on the same baseline. `white-space: nowrap`.
  - An `sr-only` span always holds `formatCurrency(value)`. The visual part is `aria-hidden`.
  - **Fit:** measure an invisible copy of the final text in a layout effect and on container resize. Use 48px, else 40, else 34. If 34 is still too wide, scale to `34 × available ÷ needed`, so the figure never clips.
  - **Roll:** it rolls from the previous value over about 300ms (`animate` from `motion`, ease-out) only when `value` changes after mount. It never rolls on first render, or under `useReducedMotion()`.
- **QuickActions:**
  - Four equal columns. Each is a 56px `bg-surface` circle holding a 24px `text-tint` glyph (`HandCoins`, `Receipt`, `Egg`, `NotebookPen`), over a 13px label.
  - Sale, Expense and Harvest call `onAdd('sale' | 'expense' | 'harvest')`. Their sheet arrives in Task 12; until then the state change renders nothing.
  - Unpaid has `aria-label` "Unpaid sales, N" when N > 0, otherwise "Unpaid sales". It carries a `bg-badge` count badge.
  - Its `onUnpaid` routing to Activity is wired in Task 14.

- [ ] **Step 1: Read `craft-floor.md`.**

- [ ] **Step 2: Add the `cdp.mjs` and driver network commands.**

- [ ] **Step 3: Write the `overview` smoke section, and see it fail**

Expected values come from `ledger()` and the client's lib functions:

```js
const L = await ledger();
const month = today.slice(0, 7);
const s = periodSummary(L, 'monthly', month);
```

- **Default state:**
  - `input[name="granularity"][value="monthly"]:checked` exists.
  - `.balance-period` equals `periodName('monthly', month, today)`.
  - `.hero-amount` contains `formatCurrency(s.net)`, and its computed font size is 48px at 390px wide.
  - `.balance-revenue` equals `formatCurrency(s.revenue)`, and `.balance-costs` equals `formatCurrency(s.costs)`.
  - `.change-pill` contains `changeText(changeFor(L, 'monthly', month, today)).text`.
- **Week:** clicking `text=Week` and waiting 400ms gives "This week" and the week's net in the hero.
- **Unpaid action:** its `aria-label` matches `unpaidSummary(L.sales).count`, using the rule above.
- **Review Focus 1, at a 320×640 viewport:**
  - For each of Day, Week, Month and Year, `.hero-amount` has `scrollWidth ≤ clientWidth`, and `document.documentElement.scrollWidth ≤ clientWidth`.
  - Then run `withMock({ port: 3001, days: 0 }, …)`:
    - POST `/api/sales` with `{ eggSize: 'Large', quantity: 300000000, pricePerEgg: 33.33, totalPrice: 9999000000, date: today, status: 'paid' }`, then reload and choose Year.
    - The hero contains `₱9,999,000,000.00`, has no overflow, and computes to a font size under 34px.
  - Restore the viewport to 390×844.
- **Error state:**
  - `page.blockUrls(['*/api/ledger*'])` and reload: "Couldn't load the ledger" shows.
  - Unblock and click Retry: `.hero-amount` appears.
- **Refresh failed:**
  - Patch `Date.now` to run 60s ahead, which makes the 30s refresh window pass. Block the ledger, then dispatch `visibilitychange` on `document`.
  - The banner "Couldn't refresh. Showing what was loaded before." appears, and the hero still shows its figure.
  - Unblock and click Retry: the banner goes.
- **Slow refresh:**
  - `page.setNetwork({ latency: 4000 })`, patch `Date.now` ahead again, then dispatch `visibilitychange`: "Updating…" appears.
  - Reset the network: the pill disappears.

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only overview`

Expected: FAIL, because `input[name="granularity"]` is missing.

- [ ] **Step 4: Build the components and wire the Overview state in `AppShell`.**

- [ ] **Step 5: Build and run the whole smoke test**

Expected: `all checks passed`. Tests and lint pass too.

- [ ] **Step 6: Take screenshots** of the Overview top at 390×844 and 320×640, light and dark, and look at them.

- [ ] **Step 7: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm
git commit -m "Add the Overview's period control, balance card and quick actions"
```

---

### Task 11: Overview body (profit chart, details, breakdowns, wide layout)

**Files:**
- Create: `client/src/components/ProfitChart.jsx`, `BreakdownList.jsx`, `ListGroup.jsx`, `KindTile.jsx`
- Modify: `client/src/screens/Overview.jsx`, `client/src/screens/AppShell.jsx`
- Modify: `.claude/skills/run-eggfarm/driver.mjs` (`--days N`, passed to `startMockApi`), `cdp.mjs` (`page.hover(selector)`, a `mouseMoved` to the element's centre), `smoke.mjs` (adds the `chart` section)

**Interfaces:**
- Consumes:
  - `periodSeries`, `windowCount`, `nextWindowEnd`, `firstPeriodValue`, `chartScale`, `WINDOW_SIZE` (Task 3)
  - `periodSummary`, `periodEntries`, `unpaidSummary`, `allTimeProfit` (Task 4)
  - `periodLongName`, `periodShortName`, `periodPhrase`, `tickLabel` (Task 2)
  - `formatTick`, `formatEggs` (Task 1), `breakdown` (`rows.js`), `formatShare`, `formatTrays`
  - `EGG_SIZES`, `expenseTotal`
- Produces:
  - `ProfitChart({ granularity, series, selected, onSelect, canPrev, canNext, onPrev, onNext, onFirst, onLast, view, onToggleView, empty })`
  - `BreakdownList({ title, rows: [{ name, valueText, share, item? }], tone: 'profit' | 'costs', emptyText })`
  - `InsetList({ children })`, `ListRow({ label, value, sub, onClick })`
  - `KindTile({ kind, item, size = 36 })`. The glyphs are `HandCoins` for sales, `Egg` for harvests, and for expenses `Wheat`, `Bug`, `Pill` or `Package` by item. The background is `bg-kind-*`, with a white glyph at 20px (16px on the 28px tile).

**Details:**
- **Chart state** lives in AppShell's `overview`:
  - `firstValue` is `min(firstPeriodValue(ledger, g, current), selected)`, so the selected period is always drawn.
  - `count` is `windowCount(g, windowEnd, firstValue)`.
  - Tapping a bar selects it.
  - ‹ and › step `selected` by one and set `windowEnd = nextWindowEnd(…)`.
  - ‹ is disabled at `firstValue` (or with no entries), and › at the current period. Home and End jump to `firstValue` and to the current period.
- **Chart structure:**
  - **Card:** an `article.profit-card` (`bg-surface`, radius 12px, padding 16px).
  - **Header:**
    - An `h2` "Profit by day" / "by week" / "by month" / "by year".
    - A "Table" / "Chart" text button with `Table2` / `ChartColumn` icons.
    - 44px `button[aria-label="Previous period"]` and `button[aria-label="Next period"]`.
  - **Plot area:**
    - A `div[role="group"][aria-label="Profit by month. Choose a period."]`. Inside it, an `aria-hidden` `svg.profit-chart`, with a 180px plot and 24px of labels.
    - A row of transparent full-height `button[data-period]` columns lies over the SVG. Each is named `"{periodLongName}: profit {formatCurrency(net)}"` (or `loss {formatCurrency(-net)}` below zero) and carries `aria-pressed`.
    - Only the selected column has `tabIndex=0`. Arrow keys, Home and End move the selection, and focus follows it.
- **Marks:**
  - Bar width is `min(24, 0.55 × column)`. Fill is `var(--chart-profit)`, or `var(--chart-loss)` below zero.
  - The end away from zero has 4px rounding, and the zero end is square, drawn as a path.
  - Gridlines sit at `chartScale` ticks in `var(--chart-grid)`, 1px. The zero line is 1px in `var(--chart-zero)`.
  - Tick labels sit at the right end above each line: 11px `text-label-2`, from `formatTick`. Keep a right gutter so bars never sit under them.
  - X labels come from `tickLabel`. Weekly ones show on every third bar, counting back from the newest. The selected bar's label is `text-label` semibold.
  - A full-height band, radius 8px, in `var(--fill)`, sits behind the selected column.
  - Bars ease to new heights over 200ms. Use index keys and `initial={false}`, so the first load doesn't animate.
  - With an empty ledger, the chart shows only the zero line and "No entries yet".
- **Hover:** `pointerType === 'mouse'` only. A `.chart-popover` shows `periodShortName`, then Profit, Revenue and Costs.
- **Table view:**
  - A `table.profit-table` with an `sr-only` caption and columns Period, Revenue, Costs and Net, newest first.
  - The selected row has a `bg-fill` background and an `sr-only` "(selected)".
  - Numbers are right-aligned `tabular-nums`.
- **Details** (`section.details`, an inset list):
  - "Eggs sold" shows `formatEggs`, with `formatTrays` under it.
  - "Average price per egg".
  - "Average harvest" shows `formatEggs(avgHarvest)`, with "N rejected" under it.
  - "Unpaid (utang)" is a button: all-time `formatCurrency(total)`, with "N sales" under it. Its routing is wired in Task 14.
  - "All-time profit".
  - Any value with nothing to show reads "—". That includes eggs sold of 0, a null average, no unpaid sales and an empty ledger's all-time profit.
- **Breakdowns:**
  - "Sales by size" uses `breakdown(paid sales in P, eggSize, quantity, EGG_SIZES)`, showing `formatEggs` values and `--chart-profit` bars.
  - "Costs by category" uses `breakdown(expenses in P, item, expenseTotal)`, largest first, showing `formatCurrency` values, a 28px `KindTile` and `--chart-costs` bars.
  - Each row has the label and value on one line, then an 8px rounded bar at the share's width on a `--fill` track, with `formatShare` in 13px `text-label-2`.
  - Empty states: "No sales {periodPhrase}" and "No costs {periodPhrase}".
- **Wide layout:** at 1100px and up, the Overview becomes a two-column grid within 1040px. The left column holds the card, the quick actions and the chart. The right holds the details, the breakdowns and, in Task 14, Latest.

- [ ] **Step 1: Read `craft-floor.md`, and the dataviz skill's `references/marks-and-anatomy.md` and `references/interaction.md`.**

- [ ] **Step 2: Add the driver's `--days` and `page.hover`. Write the `chart` smoke section, and see it fail**

Use `first = firstPeriodValue(L, 'monthly', month)` and `count = windowCount('monthly', month, first)`.

- **Bars:**
  - `button[data-period]` count equals `count`.
  - The `aria-pressed="true"` bar has `data-period === month`, and its `aria-label` follows the naming rule.
- **Selecting:**
  - Clicking the first bar sets `.balance-period` to `periodName('monthly', firstBar, today)`, and the hero shows that month's net.
  - "Previous period" is disabled when `firstBar === first`.
  - Focusing the pressed bar and pressing `ArrowRight` moves the pressed bar to the next month. Pressing `End` brings it back to `month`.
- **Day view:** click `text=Day`, and 7 bars show. `press Home` presses the bar for `firstPeriodValue(L, 'daily', today)`.
- **Table:** clicking `text=Table` shows a `table.profit-table` whose rows match the bar count, newest first. Clicking `text=Chart` brings the SVG back.
- **Hover:** `page.hover` on a bar makes `.chart-popover` show that bar's `periodShortName`.
- **Details:** for Month, the "Eggs sold" row shows `formatEggs(s.eggsSold)`, and "All-time profit" shows `formatCurrency(allTimeProfit(L.sales, L.expenses))`.
- **Breakdowns:** the size rows follow `EGG_SIZES` order, and the cost rows' values run in descending order.
- **Empty ledger,** with `withMock({ port: 3001, days: 0 })`:
  - The hero contains ₱0.00, and the card and the chart each read "No entries yet".
  - There's one `button[data-period]`, and four quick actions.
- **Wide layout:** at a 1280×800 viewport, `section.details`'s left edge is at least the balance card's right edge. Then restore the viewport.

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only chart`

Expected: FAIL, because `svg.profit-chart` is missing.

- [ ] **Step 3: Build the components** to the details above.

- [ ] **Step 4: Build and run the whole smoke test**

Expected: `all checks passed`. Tests and lint pass too.

- [ ] **Step 5: Take screenshots and look at them,** as dataviz step 7 asks.
  - **Viewports:** 390×844 (top and scrolled), 360×740 and 1280×800, light and dark. Add the empty ledger with `--days 0`.
  - **Look for:** label collisions, bars under tick labels and anything overflowing.

- [ ] **Step 6: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm
git commit -m "Add the tappable profit chart, period details and breakdowns"
```

---

### Task 12: Add sheet and the sale form

**Files:**
- Create: `client/src/sheets/AddSheet.jsx`, `client/src/sheets/SaleForm.jsx`, `client/src/components/FormFields.jsx`
- Modify: `client/src/lib/useSalePricing.js`, `client/src/screens/AppShell.jsx`, `.claude/skills/run-eggfarm/smoke.mjs` (adds the `addSale` section)

**Interfaces:**
- Consumes:
  - `Sheet`, `BarButton`, `useSheet`, `ConfirmDialog`, `useToast` (Task 8)
  - `Segmented` (Task 10)
  - `lastSaleDefaults`, `lastPerTray` (Task 5)
  - `trayPcsToTotal`, `EGG_SIZES`, `SIZE_SHORT` (Task 1)
  - `useSalePricing`, `saleTotal`, `errorMessage`, `formatShortDate`, `periodName`
- Produces:
  - **`useSalePricing(quantity, sale, initialSource)`:** with no `sale` and a non-empty `initialSource.amount`, it starts from `initialSource`. Otherwise it behaves exactly as today.
  - **Form fields:**
    - `FormSection({ title, footer, error, errorId, children })`. The header is 13px uppercase `text-label-2`. The list is `bg-surface-raised` with radius 12px. The error is a `p.field-error` in `text-destructive`.
    - `Stepper({ label, value, onChange, decreaseLabel, increaseLabel, inputRef, invalid, describedBy })`. The − and + buttons are 44px. The field is `inputMode="numeric"`, 17px and centred. + on a blank gives 1, and − stops at 0.
    - `NumberRow({ label, value, onChange, inputRef, invalid, describedBy })`
    - `MoneyRow({ label, value, onChange, inputRef, invalid, describedBy })`, with a ₱ adornment and `inputMode="decimal"`, right-aligned.
    - `SwitchRow({ label, checked, onChange })`, an `input[type=checkbox][role=switch]`.
    - `DateRow({ value, onChange, today, inputRef })`. The row shows `periodName('daily', value, today)`, so "Today" when it is. A transparent `input[type=date][aria-label="Date"]` covers the row, and a click calls `showPicker?.()`.
    - `NoteRow({ value, onChange })`, an `input[aria-label="Note"]` with `maxLength=500` and the placeholder "Customer or note".
  - **`SaleForm({ id, sale, sales, today, onSubmit, onDirtyChange, onSavingChange, hidden })`:**
    - `onSubmit(payload)` returns a promise. A rejection shows the banner and keeps every value.
  - **`AddSheet({ open, initialKind, ledger, actions, today, onClose })`**, where `actions` is `{ addSale, addExpense, addHarvest }`.

**Details:**
- **The AddSheet:**
  - **Title:** "New sale", "New expense" or "New harvest".
  - **Top bar:** `leading` is a Cancel `BarButton` that calls `requestClose`. `trailing` is `BarButton type="submit" form="<kind>-form" emphasis busy={saving}` reading "Save".
  - **Type:** a `Segmented` with name `entry-type` (Sale / Expense / Harvest).
  - **Forms:**
    - All three forms stay mounted, and the inactive ones are `hidden`. That way switching type loses nothing.
    - The forms remount each time the sheet opens, with a key on an open counter, so each new sheet starts clean with fresh defaults.
    - Their ids are `sale-form`, `expense-form` and `harvest-form`.
  - **`dirty`** is true when any form is dirty.
  - **`discardTitle`** names the dirty form's kind, for example "Discard this sale?". When several forms are dirty, it's "Discard these entries?".
  - **After a successful save:** the sheet closes (`onClose()`, with no prompt), and a toast confirms it.
    - The toast reads `Sale saved · ${formatCurrency(saleTotal(saved))}`.
    - When the date isn't today, it adds `· for ${formatShortDate(date)}`.
  - **Until Task 13** adds the expense and harvest forms, those two slots render nothing.
- **The SaleForm:**
  - **Sections, in order:**
    - Size: a `Segmented` with name `egg-size`, `SIZE_SHORT` labels and `ariaLabel` full names.
    - Quantity: Trays as a `Stepper` (`aria-label="Trays"`), Loose pcs as a `NumberRow`, and a `.qty-total` footer reading `= ${formatCount(q)} eggs`.
    - Price: Per tray, Per egg and Total as `MoneyRow`s.
    - Paid: a `SwitchRow`. When it's off, the footer reads "Saved as utang. It counts as revenue once you mark it paid."
    - Then Date and Note.
  - **Starting values:**
    - Size: `sale?.eggSize ?? lastSaleDefaults(sales).eggSize`.
    - Price: from `useSalePricing(quantity, sale, sale ? undefined : { basis: 'perTray', amount: lastPerTray(sales, size) })`.
    - Paid: `sale ? sale.status !== 'pending' : true`.
    - Date: `sale?.date ?? today`.
  - **Size changes:** on a new sale, when the owner hasn't typed a price yet (`priceTouched` is false), a size change calls `changePerTray(lastPerTray(sales, size))`. If that size has no earlier sale, it calls `reset()`.
  - **Loose pcs:** like today's `trayPcsToTotal`, the field takes any whole number. Values over 29 still count.
  - **Validation** runs on Save. The message shows under the section at fault, and that section's first field gets focus, `aria-invalid` and `aria-describedby`. Save is never greyed out. The rules, in order:
    1. 'Enter a quantity greater than 0 (trays and/or pcs).' focuses Trays.
    2. 'Enter a valid price of 0 or more.' focuses Per tray.
    3. 'Enter a valid sale total.' covers an invalid total or one of 1e18 or more, and focuses Total.
    4. 'Select a date.' focuses Date.
  - **Payload:** `{ eggSize, quantity, date, pricePerEgg: Number(perEgg), totalPrice: Number(total), status: paid ? 'paid' : 'pending', description: note.trim() || (sale ? null : undefined) }`.
  - **Saving:**
    - A `savingRef`, checked and set before any `await`, ignores a second submit.
    - `<fieldset disabled={saving}>` locks the inputs.
    - The form reports `onSavingChange` and `onDirtyChange`. Dirty means the current values differ from the starting snapshot.
  - **Failure:** a `Banner` at the top shows `errorMessage(err, sale ? 'Could not update this sale. Please try again.' : 'Could not save your sale. Please try again.')`.
  - **Fit:** at 390×844 with no keyboard, the whole sale form fits without scrolling. Size segments shrink to fit 360px wide without overflowing.

- [ ] **Step 1: Read `craft-floor.md`.**

- [ ] **Step 2: Write the `addSale` smoke section, and see it fail**

Use `L0 = await ledger()`, `size = lastSaleDefaults(L0.sales).eggSize` and `perTray = lastPerTray(L0.sales, size)`. Scope every field to `#sale-form`. To set the date, use the native value setter plus a bubbling `input` event.

- **Opening:**
  - `button[aria-label="Add entry"]` opens `dialog.sheet[open]` with `h2` "New sale".
  - `input[name="entry-type"][value="sale"]:checked` exists, as does `input[name="egg-size"][value="${size}"]:checked`.
  - Per tray holds `perTray`.
- **Fit:** the sheet's scrolling body has `scrollHeight ≤ clientHeight + 1` at 390×844.
- **Quantity and price:**
  - Trays 10 and Loose pcs 5 show "= 305 eggs". Total equals `(Number(perTray) * 305 / 30).toFixed(2)`.
  - Choosing another size that has history makes Per tray follow `lastPerTray`.
  - Typing 230 in Per tray, then choosing a third size, leaves Per tray at "230".
- **Paid:** turning the switch off shows the utang footer.
- **Validation:** clearing trays and pcs, then clicking Save, shows 'Enter a quantity greater than 0 (trays and/or pcs).' The active element has `aria-label` "Trays".
- **Review Focus 2:**
  - Type 7 in Trays, then `back`: `dialog.confirm[open]` reads "Discard this sale?".
  - "Keep editing" keeps the sheet open, Trays at "7" and the hash unchanged.
  - `press Escape` asks again, and "Discard" leaves no `dialog[open]` and the tab bar visible.
- **Review Focus 3:**
  - Open the sheet and type 2 in Trays. Then in one evaluate: `const b = document.querySelector('button[form="sale-form"]'); b.click(); b.click();`.
  - The toast starts "Sale saved", and the ledger has exactly one more sale than `L0`.
- **Review Focus 4:**
  - Open the sheet, type 3 in Trays, call `page.setNetwork({ offline: true })`, then Save. A `dialog.sheet [role="alert"]` shows, the sheet stays open and Trays still reads "3".
  - Call `page.setNetwork({ offline: false })` and Save again: a toast shows, and the ledger has exactly one more sale.
- **Back-dated:** open the sheet, type 1 in Trays, set the date to yesterday and Save. The toast ends with `· for ${formatShortDate(yesterday)}`.

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only addSale`

Expected: FAIL, because the "New sale" heading never appears.

- [ ] **Step 3: Implement** the `useSalePricing` parameter, `FormFields`, `SaleForm` and `AddSheet`, and render `AddSheet` from `AppShell`.

- [ ] **Step 4: Build and run the whole smoke test**

Expected: `all checks passed`. Tests and lint pass too.

- [ ] **Step 5: Take screenshots** of the add-sale sheet at 390×844, at 390×500 (standing in for the keyboard) and at 1280×800, light and dark. Look at them.

- [ ] **Step 6: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm/smoke.mjs
git commit -m "Add the Add sheet and a faster sale form with carried-over size and price"
```

---

### Task 13: Expense and harvest forms

**Files:**
- Create: `client/src/sheets/ExpenseForm.jsx`, `client/src/sheets/HarvestForm.jsx`
- Modify: `client/src/sheets/AddSheet.jsx`, `.claude/skills/run-eggfarm/smoke.mjs` (adds the `addOther` section)

**Interfaces:**
- Consumes: `FormFields` (Task 12), `lastExpenseDefaults`, `lastPerItem` (Task 5), `EXPENSE_ITEMS`, `ITEM_SHORT`, `trayPcsToTotal`, `expenseTotal`, `formatTrays`, `formatCount`
- Produces: `ExpenseForm({ id, expense, expenses, today, onSubmit, onDirtyChange, onSavingChange, hidden })` and `HarvestForm({ id, today, onSubmit, onDirtyChange, onSavingChange, hidden })`. Both use SaleForm's contract.

**Details:**
- **ExpenseForm:**
  - **Fields:**
    - Item: a `Segmented` with name `expense-item`, `ITEM_SHORT` labels and full-name `ariaLabel`s.
    - Quantity: a `Stepper` (`aria-label="Quantity"`) starting at "1".
    - Per item and Total: `MoneyRow`s.
    - Then Date and Note.
  - **Starting values:**
    - Item: `expense?.item ?? lastExpenseDefaults(expenses).item`.
    - Per item: `lastPerItem(expenses, item)` for a new expense, `price.toFixed(2)` for an edit.
  - **Linking** follows today's rule:
    - A Per item change sets Total to `(perItem × q).toFixed(2)`.
    - A Total change sets Per item to `(total ÷ q).toFixed(2)`.
    - A Quantity change recomputes Total from Per item.
  - **Item changes:** on a new expense with no typed price, an item change carries over that item's price.
  - **Validation:**
    1. 'Enter a whole-number quantity greater than 0.' focuses Quantity.
    2. 'Enter a valid price of 0 or more.' focuses Per item.
    3. 'Select a date.'
  - **Payload:** `{ item, quantity, date, price: Number(perItem), description: note.trim() || (expense ? null : undefined) }`.
  - **Failure fallback:** 'Could not save your expense. Please try again.' or 'Could not update this expense. Please try again.'
  - **Toast:** `Expense saved · ${formatCurrency(expenseTotal(saved))}`.
- **HarvestForm:**
  - **Fields:** Harvested trays and pcs, then Rejected trays and pcs, as `Stepper`s and `NumberRow`s labelled "Harvested trays", "Harvested pcs", "Rejected trays" and "Rejected pcs". Then the Date. There's no note.
  - **Footer:** `.good-eggs` reads `Good eggs: ${formatCount(good)} (${formatTrays(good)})`.
  - **Validation:**
    1. 'Enter a valid number of trays/pcs harvested (0 or more).'
    2. 'Enter a valid number of trays/pcs rejected (0 or more).'
    3. 'Rejected eggs cannot exceed harvested eggs.'
    4. 'Select a date.'
  - **Payload:** `{ harvested, rejected, date }`.
  - **Failure fallback:** 'Could not save your harvest. Please try again.'
  - **Toast:** `Harvest saved · ${formatCount(harvested - rejected)} good eggs`.

- [ ] **Step 1: Read `craft-floor.md`.**

- [ ] **Step 2: Write the `addOther` smoke section, and see it fail**

- **Expense:**
  - The Expense quick action opens "New expense". The item is `lastExpenseDefaults(L.expenses).item`, the quantity "1", and Per item `lastPerItem(L.expenses, item)`.
  - Choose `text=Fly trap`, set the quantity to 2 and Per item to 150: Total reads "300.00".
  - Type 500 in Total: Per item reads "250.00".
  - Save: the toast reads "Expense saved · ₱500.00".
- **Switching type keeps input:** type 4 in Trays on Sale, switch to Expense, switch back. Trays still reads "4". Then Discard.
- **Harvest:**
  - The Harvest quick action opens "New harvest". Harvested trays 34 and pcs 12, with Rejected pcs 24, show "Good eggs: 1,008 (33 trays + 18 pcs)".
  - Save: the toast reads "Harvest saved · 1,008 good eggs".
- **Harvest validation:** Harvested pcs 5 and Rejected pcs 6, then Save, shows 'Rejected eggs cannot exceed harvested eggs.'

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only addOther`

Expected: FAIL, because "New expense" never appears.

- [ ] **Step 3: Implement both forms and slot them into `AddSheet`.**

- [ ] **Step 4: Build and run the whole smoke test**

Expected: `all checks passed`.

- [ ] **Step 5: Take screenshots** of the expense and harvest sheets at 390×844 and 390×500, light and dark. Look at them.

- [ ] **Step 6: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm/smoke.mjs
git commit -m "Add the expense and harvest forms"
```

---

### Task 14: Activity, plus Latest and the Unpaid shortcuts

**Files:**
- Create: `client/src/components/ActivityRow.jsx`
- Modify: `client/src/screens/Activity.jsx` (the full screen), `client/src/screens/Overview.jsx` (Latest), `client/src/screens/AppShell.jsx`, `.claude/skills/run-eggfarm/smoke.mjs` (adds the `activity` section)

**Interfaces:**
- Consumes: `activityEntries`, `filterActivity`, `activityTotals`, `groupByDay`, `FILTERS` (Task 6), `unpaidSummary`, `formatSigned`, `KindTile`, `InsetList`
- Produces:
  - `ActivityRow({ entry, onOpen })`: a `li > button.activity-row`.
  - `Activity({ ledger, today, state, onStateChange, onOpenEntry })`.
  - AppShell's `showActivity({ filter, query })` pushes `#activity` (Task 8's rule), sets the filter and query, and resets `limit` to 30.

**Details:**
- **Header:** the large title "Activity".
- **Search:** `input[type=search][aria-label="Search activity"]` with the placeholder "Search notes, sizes, items". It has a `Search` icon and a `bg-fill` background. While it has text, a `button[aria-label="Clear search"]` shows.
- **Filter chips:**
  - Radios named `activity-filter` with the values in `FILTERS`. The labels are "All", "Sales", "Expenses", "Harvests" and "Unpaid N" (just "Unpaid" when N is 0).
  - Chips are 36px tall and fully round. The selected one is `bg-brand` white. The row scrolls sideways when it doesn't fit.
- **Totals:** `.activity-totals` shows `activityTotals(…)` when it isn't null.
- **Day groups:** each is a `section.day-group` with an `h2.day-header`: 13px uppercase `text-label-2` for `label`, with the net on the right in `formatSigned` `tabular-nums`. The net shows only in the All view with no search, and only when `net !== null`.
- **Rows:**
  - Each row is at least 60px tall: a 36px `KindTile`, the title, and a subtitle on one line (`truncate`).
  - The amount is `text-positive`, `text-pending`, `text-label` or `text-label-2` by `tone`. Unpaid rows show "Unpaid" under the amount in `text-pending`.
  - Tapping a row calls `onOpenEntry(entry.key)`.
- **Paging:** "Show more" adds 30.
- **Empty states:**
  - "No entries yet. Tap + to record a sale."
  - `No results for "${query}"`, with a "Clear search" button.
  - Under Unpaid: "Nothing unpaid. Every sale is settled."
- **Overview Latest:**
  - A `section.latest` with the `h2` "Latest", the first three `activityEntries` as `ActivityRow`s, and a "See all" button that calls `showActivity({ filter: 'all', query: '' })`.
  - With no entries, it collapses to one line: "No entries yet. Tap + to record a sale."
- **Unpaid shortcuts:** the quick action and the "Unpaid (utang)" details row call `showActivity({ filter: 'unpaid', query: '' })`.
- **Session memory:** filter and search survive tab switches. They live in AppShell.

- [ ] **Step 1: Read `craft-floor.md`.**

- [ ] **Step 2: Write the `activity` smoke section, and see it fail**

Use `E = activityEntries(await ledger())`.

- **First page:**
  - On Activity, there are `Math.min(30, E.length)` `.activity-row`s.
  - The first `.day-header` contains `groupByDay(E, { today, limit: 30 }).groups[0].label`, plus its `formatSigned(net)` when the net isn't null.
  - "Show more" brings the row count to `Math.min(60, E.length)`.
- **Filters:**
  - The Unpaid chip makes `.activity-totals` equal `activityTotals(filterActivity(E, { filter: 'unpaid', query: '' }), 'unpaid', false)`, and every row contains "Unpaid".
  - The Sales chip makes `.activity-totals` match its expected line.
- **Search:**
  - All plus the search "aling" shows `n results` and n rows, where `n = filterActivity(E, { filter: 'all', query: 'aling' }).length` (at most 30).
  - The search "zzzz" shows `No results for "zzzz"`. "Clear search" empties the field and brings the rows back.
- **Memory:** choose Expenses, go to Overview and back to Activity. The Expenses chip is still checked.
- **Shortcuts:**
  - On Overview, the Unpaid quick action opens Activity with `input[name="activity-filter"][value="unpaid"]:checked`. So does the "Unpaid (utang)" row.
  - Overview's `section.latest` shows 3 rows whose titles equal `E.slice(0, 3).map((e) => e.title)`. "See all" opens Activity with All checked and the search empty.

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only activity`

Expected: FAIL, because the search field is missing.

- [ ] **Step 3: Implement** to the details above.

- [ ] **Step 4: Build and run the whole smoke test**

Expected: `all checks passed`.

- [ ] **Step 5: Take screenshots** of Activity (all, Unpaid, a search with no results) at 390×844 and 1280×800, light and dark. Look at them.

- [ ] **Step 6: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm/smoke.mjs
git commit -m "Add the Activity feed with search, filters, totals and day groups"
```

---

### Task 15: Entry details, edit and delete

**Files:**
- Create: `client/src/sheets/DetailsSheet.jsx`
- Modify: `client/src/screens/AppShell.jsx`, `.claude/skills/run-eggfarm/smoke.mjs` (adds the `details` section)

**Interfaces:**
- Consumes:
  - `Sheet`, `BarButton`, `ConfirmDialog`, `Banner`, `useToast` (Task 8)
  - `SaleForm`, `ExpenseForm` (Tasks 12–13)
  - `activityEntries` (each row's `amountText` and `tone`), `KindTile`
  - `entryDate`, `formatDateTime` (Task 2), `salePrices`, `saleTotal`, `expenseTotal`, `formatTrays`, `formatEggs`
  - the `updateSale`, `updateSaleStatus`, `deleteSale`, `updateExpense`, `deleteExpense` and `deleteHarvest` actions
- Produces: `DetailsSheet({ entryKey, ledger, actions, today, onClose })`.

**Details:**
- **The record:**
  - The record comes from the current ledger by `entryKey`, so marking it paid updates the sheet in place.
  - If the record disappears, the sheet calls `onClose()`.
- **Title and top area:**
  - The title is "Sale", "Expense" or "Harvest", with a "Done" `BarButton` on the trailing side.
  - Below it: a 48px `KindTile`, then the amount in `.details-amount` at `text-sheet-amount`, using the row's `amountText` and tone.
  - Sales add a status line: "✓ Paid" (`CircleCheck`) in `text-positive`, or "Unpaid · utang" (`Clock`) in `text-pending`.
- **Rows** (an inset list):
  - **Sale:** Date (`entryDate`), Size, Quantity (`${formatTrays(q)} (${formatEggs(q)})`), Per tray, Per egg, Total, Note and Added (`formatDateTime(createdAt)`). Prices come from `salePrices({ basis: 'existing', … })`.
  - **Expense:** Date, Item, Quantity, Per item, Total, Note and Added.
  - **Harvest:** Date, Harvested, Rejected, Good eggs and Added.
  - The Note value wraps with `overflow-wrap: anywhere`.
- **Actions:**
  - **"Mark as paid":** unpaid sales only, in tint. It calls `updateSaleStatus(id, 'paid')`, then toasts "Marked as paid".
  - **"Edit":** sales and expenses only. It swaps the sheet's contents to the same form with `id="edit-form"` and the title "Edit sale" / "Edit expense". There are no type segments.
    - `leading` Cancel returns to the details. If the form is dirty, it first asks with a `ConfirmDialog` titled "Discard your changes?".
    - Saving calls `updateSale` / `updateExpense`, toasts "Changes saved" and returns to the details.
    - The Sheet's `dirty` and `discardTitle` ("Discard your changes?") apply while editing.
  - **"Delete":** in `text-destructive`. It asks first, with a `ConfirmDialog` titled "Delete this sale?" (or expense, or harvest), the message "This can't be undone.", the confirm label "Delete" and `destructive`.
    - Then it calls the matching delete, closes the sheet and toasts "Sale deleted", "Expense deleted" or "Harvest deleted".
  - **While the server works,** the action shows a spinner and "Marking…" or "Deleting…".
  - **On failure,** a `Banner` shows in the sheet with `errorMessage(err, 'Could not mark this sale as paid. Please try again.')` or `'Could not delete this {kind}. Please try again.'`, and the sheet stays open.

- [ ] **Step 1: Read `craft-floor.md`.**

- [ ] **Step 2: Write the `details` smoke section, and see it fail**

Work out the expected values from `activityEntries(await ledger())`, using each row's position in the DOM.

- **Paid sale:** opening the first paid-sale row shows the `h2` "Sale". `.details-amount` equals its `amountText`, the body contains "Paid", and "Edit" and "Delete" show but "Mark as paid" doesn't.
- **Mark as paid:**
  - Under the Unpaid filter, opening the first row shows "Unpaid · utang".
  - "Mark as paid" toasts "Marked as paid", the status line then shows "Paid", and `unpaidSummary(ledger.sales).count` drops by 1.
- **Harvest:** opening a harvest row shows no "Edit".
- **Edit:** opening a paid sale and choosing "Edit" shows the `h2` "Edit sale". Typing the note "Edited by smoke test" and saving toasts "Changes saved", and the details show the note.
- **Delete:** opening an expense and choosing "Delete" shows `dialog.confirm` containing "Delete this expense?" and "This can't be undone." Take a screenshot. "Delete" toasts "Expense deleted", and the ledger has one expense fewer.
- **Review Focus 5:**
  - Record a sale whose note is `'N'.repeat(500)`, then set a 360×740 viewport.
  - In Activity, that row's subtitle computes to `white-space: nowrap` and `text-overflow: ellipsis`. The row is at most 80px tall, and `document.documentElement.scrollWidth ≤ clientWidth`.
  - In its details, the note element's `scrollWidth ≤ clientWidth`, and the page has no horizontal overflow.

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only details`

Expected: FAIL, because no `h2` "Sale" appears.

- [ ] **Step 3: Implement `DetailsSheet`** and render it from `AppShell` for `{ type: 'details' }`.

- [ ] **Step 4: Build and run the whole smoke test**

Expected: `all checks passed`.

- [ ] **Step 5: Take screenshots** of the details for a paid sale, an unpaid sale and a harvest, plus the delete confirmation, at 390×844, light and dark. Look at them.

- [ ] **Step 6: Commit**

```bash
git status
git add client/src .claude/skills/run-eggfarm/smoke.mjs
git commit -m "Add the entry details sheet with mark paid, edit and delete"
```

---

### Task 16: App icon

**Files:**
- Create: `.claude/skills/run-eggfarm/render-icons.mjs`, `client/public/icon-maskable-512.png`
- Replace: `client/public/favicon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`
- Modify: `client/public/manifest.webmanifest`, `client/public/sw.js` (`CACHE_NAME` only), `.claude/skills/run-eggfarm/smoke.mjs` (`shell`)

**Interfaces:**
- Consumes: `launch` (`cdp.mjs`)
- Produces: `node .claude/skills/run-eggfarm/render-icons.mjs`. This one script is the source of the drawing. It writes `favicon.svg` and renders the four PNGs.

**Details:**
- **The drawing:** a white egg on brand #0A5BD8, in a 512 viewBox.
  - `favicon.svg`, `icon-192.png` and `icon-512.png` use a rounded square (corner radius about 22%) with transparent corners. Render with `Emulation.setDefaultBackgroundColorOverride` at alpha 0.
  - `apple-touch-icon.png` (180px) is full-bleed and square, because iOS rounds it.
  - `icon-maskable-512.png` is full-bleed, with the egg scaled to sit inside the central 80% safe-zone circle.
  - Render at `dpr: 1`, with each viewport the icon's exact size.
- **The manifest:** set `theme_color` and `background_color` to `#F2F2F7`, and add `{ "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }`.
- **`sw.js`:**
  - Change `CACHE_NAME` from `'eggy-static-v1'` to `'eggy-static-v2'`.
  - Add a comment on why: the worker serves unhashed files (`/favicon.svg`, the icons, the manifest) cache-first, so an existing install would keep the old icon forever. Its activate step deletes caches with any other name.
  - Nothing else in `sw.js` changes. It still never caches `/api`.

- [ ] **Step 1: Add the `shell` smoke checks, and see them fail**
  - `/manifest.webmanifest` has `theme_color` and `background_color` equal to `#F2F2F7`, and an icon with `purpose` `maskable`.
  - Every icon URL in the manifest, plus `/apple-touch-icon.png`, answers 200 with `content-type` `image/png`.

Run: `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs --only shell`

Expected: FAIL on `theme_color`.

- [ ] **Step 2: Write `render-icons.mjs`, then run it**

Run: `node .claude/skills/run-eggfarm/render-icons.mjs`

Expected: five files written.

- [ ] **Step 3: Check the PNG sizes and look at the icons**

Read each PNG's size from its header bytes:

```bash
node -e "for (const f of ['icon-192','icon-512','icon-maskable-512','apple-touch-icon']) { const b = require('fs').readFileSync('client/public/' + f + '.png'); console.log(f, b.readUInt32BE(16), b.readUInt32BE(20)); }"
```

Expected: 192 192, 512 512, 512 512, 180 180. Then open each PNG with the Read tool and look at it.

- [ ] **Step 4: Update the manifest and `sw.js`, build, and run the whole smoke test**

Expected: `all checks passed`.

- [ ] **Step 5: Commit**

```bash
git status
git add client/public .claude/skills/run-eggfarm
git commit -m "Add the blue app icon set and refresh the service worker cache"
```

---

### Task 17: Remove the old UI and dependencies

**Files:**
- Delete: `client/src/EggFarmDashboard.jsx`, `client/src/components/TrendChart.jsx`, `client/src/components/BrandMark.jsx`, `client/src/lib/charts.js`, `client/src/lib/theme.js`
- Modify:
  - `client/src/components/MotionUI.jsx`: keep `ScreenTransition` and anything still imported; drop `SegmentedControl`, `AnimatedNumber` and `SaveFeedback` if nothing uses them.
  - `client/src/lib/periods.js`: remove `aggregateByPeriod` and `PERIOD_LIMITS`.
  - `client/src/lib/format.js` and `client/test/format.test.js`: remove `axisTickFormatter` and its test, and any formatter `grep` shows is now unused.
  - `client/vite.config.js`: the comment's recharts sentence goes.
  - `client/package.json` and the lockfile.
  - `.claude/skills/run-eggfarm/timing.mjs`: the markers become `.hero-amount` and `svg.profit-chart`.
  - `.claude/skills/run-eggfarm/SKILL.md`: the selectors, the new driver commands and options, the smoke sections and `--only`, and `render-icons.mjs`.

- [ ] **Step 1: Delete the files and uninstall recharts**

```bash
npm uninstall recharts --prefix client
```

- [ ] **Step 2: Confirm nothing refers to the old UI**

Run: `grep -rnE "eggy-|recharts|fontsource|theme\.js|EggFarmDashboard|TrendChart|BrandMark|loadTrendChart|aggregateByPeriod|PERIOD_LIMITS|axisTickFormatter" client/src client/test client/index.html client/vite.config.js .claude/skills/run-eggfarm`

Expected: no matches, apart from `CACHE_NAME`'s `eggy-static-v2` in `sw.js`, which isn't searched here.

- [ ] **Step 3: Run tests, lint, build, the whole smoke test and timing**

Run: `npm test --prefix client && npm run lint --prefix client && npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs && node .claude/skills/run-eggfarm/timing.mjs`

Expected: `# fail 0`, `0 warnings and 0 errors`, `✓ built in`, `all checks passed`, and timing prints its medians.

- [ ] **Step 4: Commit**

```bash
git status
git add -A client .claude/skills/run-eggfarm
git commit -m "Remove the old dashboard, recharts and the retired theme"
```

---

### Task 18: Finish (screenshots, detector, finish review, DESIGN.md)

**Files:**
- Create: `DESIGN.md` at the repo root
- Modify: whatever the review finds

- [ ] **Step 1: Take the screenshot matrix** with a driver script kept in the scratchpad.
  - **Viewports:** 390×844, 360×740 and 1280×800, each in light and dark.
  - **States:**
    - login
    - Overview at the top and scrolled
    - the Add sheet for each type, at full height and at height 500
    - Activity: all, Unpaid, and a search with no results
    - details for a paid sale, an unpaid sale and a harvest
    - the delete confirmation
    - the empty ledger (`--days 0`)
    - loading (`--latency 3000`, captured before the data arrives)
    - the error state (`block */api/ledger*`)

  Look at every image. Fix what's wrong, and re-run the smoke test after each fix.

  Then check zoom (spec §10):
  - Set `document.documentElement.style.fontSize = '200%'` at 390×844.
  - Screenshot the Overview, an Add sheet, Activity and a details sheet.
  - For each, `document.documentElement.scrollWidth ≤ clientWidth`, and no text is cut off.

- [ ] **Step 2: Compare against the baseline**
  - **Bundle:** compare `npm run build --prefix client` with `<scratchpad>/baseline-build.txt`. Expect less gzipped JS in total, and no font files.
  - **Speed:** run `node .claude/skills/run-eggfarm/timing.mjs --dist "<scratchpad>/dist-baseline"` and then without `--dist`. Expect the new build to be no slower.
  - Record both comparisons for the report.

- [ ] **Step 3: Run impeccable's browser detector**
  - Read the top of `<scratchpad>/impeccable-src/repo/crates/live/assets/detect-antipatterns-browser.js` for its API.
  - Inject it with `page.evaluate` into each main state: login, Overview, an open sheet, Activity and details.
  - Collect what `impeccableScanAsync()` returns (or `impeccableDetectAsync()`). Fix each real finding, and note each false positive with the reason.

- [ ] **Step 4: Get the finish review from a fresh context**
  - Dispatch a fresh general-purpose subagent. Give it:
    - `degraded/finish-reviewer.md` from the clone
    - `PRODUCT.md`
    - the spec, minus §5
    - the screenshot paths
    - the detector results
  - It returns a verdict. Fix every blocking finding, then re-run the smoke test and the review until the verdict passes.

- [ ] **Step 5: Write `DESIGN.md`** in the format of `document.md` from the clone.
  - **Contents:**
    - the tokens, the type scale and the components
    - motion and the states
    - each place the craft floor overrode the spec, and why
    - the `--thumb` addition
  - **Provenance section:** for each shipping raster (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `apple-touch-icon.png`), record:
    - the source: the drawing in `render-icons.mjs`
    - the renderer: headless Edge through `cdp.mjs`
    - the regenerate command
    - the date

- [ ] **Step 6: Run the final checks and commit**

Run: `npm test --prefix client && npm run lint --prefix client && npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs`

Expected: everything passes.

```bash
git status
git add -A
git commit -m "Finish the redesign: review fixes and DESIGN.md"
```

- [ ] **Step 7: Hand off** with superpowers:finishing-a-development-branch. Don't push: pushing `main` deploys live, and that's the owner's call.
