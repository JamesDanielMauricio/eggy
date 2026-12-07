# Maya-style Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the iPhone-canon look of the Egg Farm Ledger with a Maya-style one (white/black + mint, metric tabs over a big number, an icon grid, a flat bottom bar with a raised +) without changing any feature.

**Architecture:** Rebuild in place. Tokens in `client/src/index.css` re-colour everything; four components get new markup (`BalanceCard`, `QuickActions`, `TabBar`, `Segmented` gains a chips variant); one new pure module (`lib/metrics.js`) decides what each metric tab shows, so it can be unit-tested. `client/src/lib/` logic that exists today is not edited.

**Tech Stack:** React 19, Vite, Tailwind 4 (`@theme inline` tokens), `motion`, `lucide-react`, `node --test`, the run-eggfarm CDP driver and `smoke.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-08-maya-style-redesign-design.md` (read it first; §6 holds every value).

## Global Constraints

- No new npm dependencies; no downloaded fonts; no Maya logo, name or artwork in the app.
- No edits to existing files in `client/src/lib/`, `server/`, `api/`. New file `client/src/lib/metrics.js` is allowed.
- Every feature and form behaves exactly as today (pricing per egg / tray / total, utang, chart picks the period, search, filters, details, edit, delete, Back closes sheets).
- WCAG 2.2 AA both themes: text ≥ 4.5:1, graphics and state ≥ 3:1. Mint (#2EE88E) is never text or a thin line on white.
- Text in rem; inputs ≥ 16px; tap targets ≥ 44px; holds at 200% text; reduced motion honoured.
- Keep: `#root { overflow-x: clip }`, fixed bars as portals into `<body>`, focus moving to sheet titles, scroll padding that keeps keyboard focus clear of fixed bars.
- Every new or changed security- or a11y-relevant rule gets a comment saying why (house style: explain in comments).
- Never run `server/` for testing: use the run-eggfarm mock. Rebuild (`npm run build --prefix client`) before every driver or smoke run.
- Smoke behaviour checks stay as strict; only checks naming moved/changed UI are rewritten.

## Review Focus

1. **200% text on a 390px phone:** the metric tabs row and the icon grid wrap or drop columns, never overlap or clip. → smoke check in Task 3 and Task 5.
2. **Empty period / empty ledger on every tab:** Harvest shows "0 eggs", Sales and Costs show their "No … in <period>" line, nothing reads NaN or `undefined`. → unit test in Task 2, smoke in Task 3.
3. **Keyboard focus under the raised +:** Tab through Overview and Activity; no focused control's ring is covered by the bar or the + that sticks up above it. → `focusWalk` updated in Task 6.
4. **Metric tab survives navigation:** pick Harvest, go to Activity, come back → still Harvest (it lives in AppShell's `overview` state). → smoke in Task 3.
5. **Dark mode contrast of every new pairing** (mint on raised, label-2 on surface, chip text on accent). → contrast script run in Task 1, screenshots in Task 7.

---

### Task 1: Palette, type and metadata

**Files:**
- Modify: `client/src/index.css` (`:root` and dark blocks, `@theme inline`, `@theme` large-title)
- Modify: `client/src/LoginPage.jsx:95`, `client/src/screens/AppShell.jsx:252`, `client/src/screens/Activity.jsx:117`
- Modify: `client/index.html:13`, `client/public/manifest.webmanifest:8-9`, `client/public/sw.js:5`
- Modify: `.claude/skills/run-eggfarm/smoke.mjs:648-649`

**Interfaces:**
- Produces: utilities `bg-accent`, `text-on-accent` (from `--accent`, `--on-accent`); all token values in spec §6.1. `--brand`, `--card-a`, `--card-b`, `--kind-*` stay defined until Task 4/2 stop reading them, then are deleted in Task 7.

- [ ] **Step 1:** Set the spec §6.1 values in both theme blocks: `--bg #FFFFFF/#000000`, `--surface #F4F5F6/#141416`, `--surface-raised #F4F5F6/#1E1E21`, `--sheet #FFFFFF/#141416`, `--tint #007A3D/#2EE88E`, `--positive #007A3D/#2EE88E`, `--chart-profit #007A3D/#2EE88E`, `--chart-costs #6C6C70/#98989F`; add `--accent: #2EE88E` and `--on-accent: #000000` (both themes) and their `--color-accent` / `--color-on-accent` lines in `@theme inline`. Comment each new value with its measured contrast.
- [ ] **Step 2:** Large title to `1.75rem`, line height `2.125rem`, weight 700.
- [ ] **Step 3:** Replace `bg-brand text-white` with `bg-accent text-on-accent` in the three files listed (Sign in, Retry, selected filter chip). The selected filter chip also gets `font-semibold` (unselected keeps `font-medium`) so mint never carries the choice alone.
- [ ] **Step 4:** Light `theme-color` meta → `#FFFFFF`; manifest `theme_color` and `background_color` → `#FFFFFF`; `CACHE_NAME` → `'eggy-static-v4'`; smoke checks at 648-649 expect `#FFFFFF` (update their labels too).
- [ ] **Step 5:** Re-run the contrast script with every pair in spec §6.1 (copy `scratchpad/c2.mjs` pattern) and confirm each ≥ its floor. Expected: all pass.
- [ ] **Step 6:** `npm run build --prefix client && node .claude/skills/run-eggfarm/smoke.mjs` → "all checks passed". If a check asserts an old colour (e.g. the segmented thumb ratio), fix the check's expectation only if the new value still meets the floor; otherwise fix the token.
- [ ] **Step 7:** Commit: `git commit -m "Retheme to white, black and mint tokens"`.

### Task 2: Lists, kind tiles and the metrics module

**Files:**
- Modify: `client/src/components/ListGroup.jsx` (`InsetList`, `ListRow` corner classes)
- Modify: `client/src/components/KindTile.jsx`
- Create: `client/src/lib/metrics.js`
- Test: `client/test/metrics.test.js`

**Interfaces:**
- Produces:
  - `harvestTotals(harvests: Harvest[]) -> { harvested: number, rejected: number, count: number, average: number | null }` (average = harvested / count, null when count 0)
  - `METRICS = ['profit', 'sales', 'costs', 'harvest']`, `METRIC_LABELS = { profit: 'Profit', sales: 'Sales', costs: 'Costs', harvest: 'Harvest' }`
  - `metricFigure(metric, { summary, harvest, topCost, change, phrase }) -> { value: number, format: 'currency' | 'count', label: string, lines: Array<{ text: string, spoken?: string }> }` where `summary` is `periodSummary(...)`, `harvest` is `harvestTotals(...)`, `topCost` is `{ name, value } | null`, `change` is `changeText(...)` output or null, `phrase` is `periodPhrase(...)`.

- [ ] **Step 1: Write the failing tests** in `client/test/metrics.test.js` using `fixtures.js`:
  - `harvestTotals([])` deep-equals `{ harvested: 0, rejected: 0, count: 0, average: null }`; for two harvests `{harvested: 1000, rejected: 20}` and `{harvested: 900, rejected: 10}` → `{ harvested: 1900, rejected: 30, count: 2, average: 950 }`.
  - `metricFigure('profit', …)` → `{ value: summary.net, format: 'currency', label: 'Net profit' }`, `lines` empty (the change pill is rendered separately from `change`).
  - `metricFigure('sales', …)` with `summary.eggsSold = 300, revenue = 2400` → `value 2400`, lines `['300 eggs sold', '₱8.00 per egg']`; with `eggsSold 0` → lines `['No sales ' + phrase]`.
  - `metricFigure('costs', …)` with `topCost {name:'Feeds', value:1580}` → `value summary.costs`, lines `['Most on Feeds: ₱1,580.00']`; with `topCost null` → `['No costs ' + phrase]`.
  - `metricFigure('harvest', …)` → `value harvest.harvested`, `format 'count'`, lines `['30 rejected', '950 eggs per harvest']`; with count 0 → value 0, lines `['No harvests ' + phrase]`.
- [ ] **Step 2:** `npm test --prefix client` → FAIL (module missing).
- [ ] **Step 3:** Implement `client/src/lib/metrics.js` with the signatures above, using `formatEggs`, `formatCurrency`, `formatCount` from `./format.js`. Labels: Profit → "Net profit", Sales → "Revenue", Costs → "Costs", Harvest → "Eggs harvested".
- [ ] **Step 4:** `npm test --prefix client` → all pass.
- [ ] **Step 5:** `InsetList` → `rounded-2xl bg-surface`; `ListRow`'s first/last pressed corners → `rounded-t-2xl` / `rounded-b-2xl`. `KindTile`: background `bg-fill`, glyph `text-label`; drop the `KINDS[*].background` entries and update its comment (glyph names the kind and item; colour no longer does).
- [ ] **Step 6:** Build + smoke → all pass (fix any check that asserted a tile colour, keeping its intent: the glyph per item).
- [ ] **Step 7:** Commit: `git commit -m "Flat grey lists, one-colour tiles, and a metrics module for the tabs"`.

### Task 3: Metric tabs over the big number

**Files:**
- Modify: `client/src/components/BalanceCard.jsx` (rewrite; keep the file and the `balance-card` class on the root `<section>`)
- Modify: `client/src/components/HeroAmount.jsx` (add `format` prop)
- Modify: `client/src/screens/Overview.jsx` (pass the new props), `client/src/screens/AppShell.jsx:28-30` (state gains `metric: 'profit'`)
- Modify: `.claude/skills/run-eggfarm/smoke.mjs:729-733, 1058, 1087, 1117, 1159`

**Interfaces:**
- Consumes: `metricFigure`, `harvestTotals`, `METRICS`, `METRIC_LABELS` (Task 2).
- Produces: `BalanceCard({ metric, onMetricChange, periodName, figure, change, emptyLedger })` where `figure` is `metricFigure(...)` output. `HeroAmount({ value, format = 'currency' })`; `'count'` renders `formatCount(value)` with no ₱ and no cents and keeps the widest-digit sizing and roll.

- [ ] **Step 1:** Rewrite `BalanceCard` per spec §6.3 items 2–4: a radiogroup `aria-label="Show"` of native radios (`name="metric"`) styled as text tabs; chosen = `text-label font-semibold` with a 2px `bg-tint` underline (may glide with `motion` `layoutId`, instant under reduced motion); others `text-label-2`. Same invisible-semibold-copy trick as `Segmented` so choosing moves nothing. Under it: period name (subhead, `text-label-2`), `figure.label` (footnote), `<HeroAmount value={figure.value} format={figure.format} />` in `text-label`, then on Profit the existing `change-pill` (now `bg-fill text-label`, keep its sr-only spoken text and arrow), on other tabs `figure.lines` as subhead `text-label-2`. Empty ledger keeps "No entries yet". No background, no shadow.
- [ ] **Step 2:** `HeroAmount` `format` prop: thread it to the measuring copies and `Figure` so sizing judges the text actually shown.
- [ ] **Step 3:** AppShell `overview` state gets `metric: 'profit'`; Overview computes `harvest = harvestTotals(entries.harvests)`, `topCost = costRows[0] ? { name, value } : null` (use the numeric value from `breakdown`, not `valueText`), `figure = metricFigure(state.metric, …)`, and passes `onMetricChange={(metric) => onStateChange({ ...state, metric })}`.
- [ ] **Step 4:** Smoke: replace the Revenue/Costs checks (729-730) with: clicking `label:has(input[name="metric"][value="sales"])` makes `.hero-amount` read `formatCurrency(s.revenue)`; `costs` → `formatCurrency(s.costs)`; `harvest` → the period's harvested sum, no ₱; back to `profit` → net. Add: pick Harvest, go to Activity and back → `input[name="metric"][value="harvest"]:checked` exists (Review Focus 4). Add: on a `--days 0` ledger each tab shows no "NaN"/"undefined" (Review Focus 2). At 200% text on 390px the four tabs don't overlap (bounding boxes disjoint) and nothing is wider than the screen (Review Focus 1). Keep the change-pill checks (732-739). Update 1058/1087/1117/1159 to the new `.balance-card` shape (it still exists; it's just no longer a coloured card).
- [ ] **Step 5:** Build + smoke → all pass. Screenshot Overview light/dark at 390×844 and look.
- [ ] **Step 6:** Commit: `git commit -m "Metric tabs over the big number"`.

### Task 4: Period chips

**Files:**
- Modify: `client/src/components/Segmented.jsx` (add `variant`)
- Modify: `client/src/screens/Overview.jsx` (period control uses `variant="chips"`)

**Interfaces:**
- Produces: `Segmented({ …existing, variant = 'segmented' | 'chips' })`. `chips`: no track; `gap-2`; each option a `rounded-full min-h-9` pill on `bg-fill`; the chosen one gets a `bg-accent` thumb (same `layoutId` glide) and `text-on-accent font-semibold`. Native radios, arrow keys and the semibold-copy trick unchanged. `'segmented'` (forms) looks as today on the new tokens.

- [ ] **Step 1:** Implement the variant.
- [ ] **Step 2:** Overview's `periodControl` passes `variant="chips"`; wide screens still render it in the title row.
- [ ] **Step 3:** Smoke: the `segmentsOf('granularity')` checks (668, 747, 1206-1209) still pass or are updated for chip geometry (a chosen chip semibold, equal heights, wraps at large text without clipping). Build + smoke → all pass.
- [ ] **Step 4:** Commit: `git commit -m "Period control as mint chips"`.

### Task 5: Icon grid

**Files:**
- Modify: `client/src/components/QuickActions.jsx` (rewrite)
- Modify: `client/src/screens/Overview.jsx` (pass `onShowActivity`)
- Modify: `.claude/skills/run-eggfarm/smoke.mjs:762, 1062, 1669`

**Interfaces:**
- Produces: `QuickActions({ unpaidCount, onAdd, onUnpaid, onShowActivity })`. Root: a `bg-surface rounded-2xl` card, `grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))]`. Eight `button.quick-action` cells (min 44×44): top row Sale / Expense / Harvest (`onAdd(kind)`), Unpaid (`onUnpaid`, badge, aria-label "Unpaid sales, N"); bottom row Sales / Expenses / Harvests / All (`onShowActivity({ filter, query: '' })`, aria-labels "Sales list", "Expenses list", "Harvests list", "All activity"). Icons: 24px lucide line icons in `text-label` (top row keeps HandCoins, Receipt, Egg, NotebookPen; bottom row the builder picks, e.g. List-style icons). Label footnote `text-label`.

- [ ] **Step 1:** Implement. Keep the badge markup (orange `bg-badge` with white text).
- [ ] **Step 2:** Smoke: 762 (56px circles) → each `.quick-action` is at least 44×44; 1062 count → 8; 1669's `startsWith(label)` lookup still finds the top-row button first (DOM order); add a check per bottom-row cell: clicking it lands on Activity with `input[name="activity-filter"][value=<filter>]:checked`, then Back returns to Overview. Add: at 200% text the grid drops columns, no overlap (Review Focus 1).
- [ ] **Step 3:** Build + smoke → all pass.
- [ ] **Step 4:** Commit: `git commit -m "Icon grid for actions and filtered lists"`.

### Task 6: Flat bottom bar with a raised +

**Files:**
- Modify: `client/src/components/TabBar.jsx`, `client/src/index.css` (bar variables, scroll padding), `client/src/components/Toast.jsx:35`, `client/src/components/Skeleton.jsx`
- Modify: `.claude/skills/run-eggfarm/smoke.mjs:137, 193, 332, 515, 1169, ~1182`

**Interfaces:**
- Produces: `TabBar` unchanged props. CSS variables: `--tab-bar-bottom: 0px` (bar sits on the edge; safe area is padding inside it), `--tab-bar-height: 4rem`, new `--tab-bar-overhang: 1.75rem` (how far the + rises above the bar), `--tab-bar-clearance: calc(var(--tab-bar-height) + env(safe-area-inset-bottom) + var(--tab-bar-overhang) + 1rem)`. `ScrollEdgeFade` stays exported but renders an invisible, zero-height `.scroll-edge-fade` marker positioned at the clearance line, so `html:has(.scroll-edge-fade)` and the smoke's geometry still work (comment why).

- [ ] **Step 1:** Bar per spec §6.5: `fixed inset-x-0 bottom-0`, `bg-bg border-t-[0.5px] border-separator`, `padding-bottom: env(safe-area-inset-bottom)`, 3 columns: Home (Wallet icon, label "Home"), the + (56px `bg-accent text-on-accent` circle, `-mt-7` so its centre sits on the bar's top edge, neutral shadow `0 4px 12px rgba(0,0,0,0.18)`), Activity. Desktop (≥768px): the bar stays full width; its three cells sit in the centred 400px. Keep portal, `inert`, `aria-label="Tabs"`, `aria-current`, modifier-click behaviour.
- [ ] **Step 2:** Toast `bottom` → `calc(var(--tab-bar-clearance) - 0.25rem)` (above the +). Skeleton: draws the new bar shape and the new Overview blocks (tabs row, number, chips, grid card, chart card) using the same Overview layout constants.
- [ ] **Step 3:** Smoke: 332 current tab text → "Home"; `tabBarDrift` (137) adapted to a bar anchored at `bottom: 0`; `focusWalk` (193) measures against the marker so no focus ring sits under the bar or the + (Review Focus 3); 515 and 1169 read the marker; the wide check near 1182 becomes "the top of the chart card is above the marker" (spec §7); sticky-column checks after it unchanged.
- [ ] **Step 4:** Build + smoke → all pass. Screenshot Overview and Activity at 390×844 scrolled to the bottom, light and dark.
- [ ] **Step 5:** Commit: `git commit -m "Flat bottom bar with a raised mint +"`.

### Task 7: Finish: retire old tokens, review, document

**Files:**
- Modify: `client/src/index.css` (delete `--brand`, `--card-a`, `--card-b`, `--kind-*` and their `@theme inline` lines once `grep -r "brand\|card-a\|kind-" client/src` finds no readers)
- Modify: `DESIGN.md` (rewrite)
- Modify: `client/src/components/BreakdownList.jsx`, `ProfitChart.jsx` only if a review finding requires it

- [ ] **Step 1:** Delete the retired tokens; build; `npm test --prefix client`; full smoke → all pass.
- [ ] **Step 2:** Screenshots with the driver into the session scratchpad's `review/` folder (`--out`), not `.impeccable/` in the repo, which isn't gitignored: 390×844 and 1280×800, light and dark, Overview (each metric tab), Activity, Add sheet (sale), Details sheet; plus 390×844 at 200% text. Open each and confirm it shows what its name says.
- [ ] **Step 3:** Impeccable detector: inject the clone's `crates/live/assets/detect-antipatterns-browser.js` into the built Overview and Activity via `cdp.mjs` and print its findings; fix mechanical ones; rebuild; smoke.
- [ ] **Step 4:** Finish review: spawn a fresh general-purpose subagent with the clone's `reference/degraded/finish-reviewer.md` path, the spec's direction contract (§5), the screenshot paths, the detector findings, the craft-floor path, "code-led, no image generation". Act on its disposition (ship / fix / rebuild / recapture) as impeccable's new-work §7 says; one fix round, then a verdict pass.
- [ ] **Step 5:** Rewrite `DESIGN.md` for the new system in impeccable's `reference/document.md` format (frontmatter tokens + prose), describing what was built.
- [ ] **Step 6:** `git status` (no secrets, no `.env`), commit spec + plan + DESIGN.md: `git commit -m "Document the Maya-style design system"`. Do not push; ask the owner.
