# Maya-style redesign: design

Date: 2026-12-08. Replaces the look described in `2026-12-04-banking-style-redesign-design.md` and in `DESIGN.md`. Product truth stays in `PRODUCT.md`.

## 1. Intent

The owner wants the Egg Farm Ledger to look and feel like the Maya money app they use every day, not like an iPhone settings screen. A colour swap (black card, green tint) was tried first, and the owner said "the UI is still the same": the iPhone structure (grey grouped ground, white inset lists, floating capsule bar, four round buttons) is what reads as "Apple". So this is a redesign of the screens' structure and look, not a re-tint.

The owner's constraint, said twice: **don't complicate the build.**

## 2. Goals, non-goals, anti-goals

**Goals (the owner picked all four Maya traits):**

1. **Black and white with a mint accent.** A white page (black in dark mode), black text, lots of space, mint only where it matters.
2. **Tabs over the balance.** The Overview opens on one big number with text tabs above it: Profit · Sales · Costs · Harvest. Each tab switches the big number for the selected period.
3. **An icon grid.** Two rows of plain one-colour icons replace the four round quick-action buttons.
4. **A flat bottom bar with a big centre button.** A full-width bar (Home · + · Activity), the + a raised mint circle, like Maya's "Pay with QR". It replaces the floating capsule.

**Non-goals:**

- No feature changes. Every feature and form behaves exactly as today: per egg / per tray / total pricing, utang, the chart that picks the period, search and filters, entry details, edit and delete, the Back button closing sheets, offline shell.
- No changes to `client/src/lib/` logic, the API, the server, or the data.
- No new npm dependencies. No downloaded fonts.
- No Maya logo, name, wordmark or brand artwork anywhere in the app. Maya is the style reference only.

**Anti-goals (a failure even if it works):**

- It still reads as the iPhone canon with green paint (grey ground + white rounded lists + capsule bar).
- Mint used as text on white, or anything that drops below WCAG 2.2 AA.
- A regression in the smoke test's behaviour checks (focus handling, Back closes sheets, no sideways overflow, large-text wrapping).

## 3. Constraints carried over

All of these stay as they are today and are already enforced in code and in `smoke.mjs`:

- React 19 + Vite + Tailwind 4 + `motion` + `lucide-react`. Colours are CSS variables in `client/src/index.css` with a dark block under `prefers-color-scheme: dark`; components use utilities (`bg-surface`, `text-label-2`) and never ask which theme is on.
- WCAG 2.2 AA in both themes; text in rem; inputs at least 16px; rows at least 44px; layouts hold at 200% text; reduced motion honoured.
- `#root { overflow-x: clip; }`, the portal approach for fixed bars, the scroll padding that keeps keyboard focus clear of fixed bars, focus moving to sheet titles.
- Phone first (390×844 is the reference), centred 640px column from 768px, the two-column Overview from 1100px.

## 4. Approaches

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Rebuild the screens in place on the existing logic** | Rewrites the Overview header, quick actions, tab bar, lists and tokens inside the current component files; data layer, hooks and form logic untouched. Smallest diff that truly replaces the look. | **Chosen** (owner approved the sketch) |
| B. Build a parallel set of new screens, then swap | Same end result with duplicated components and a big-bang switch | Rejected: double the work, against "don't complicate" |
| C. Adopt a UI kit | Heavy dependency that fights Tailwind and looks like every kit app | Rejected |

How impeccable is used (same arrangement as the last redesign): its skill is followed by hand from a scratchpad clone of https://github.com/pbakaus/impeccable (skill v4.13.1). Its launcher is not run, because it downloads and runs a binary. The direction is **pinned by the owner** ("UI like Maya", plus the four traits and the approved sketch), so there is no concept roll. Before any UI edit, read `reference/craft-floor.md`; the guidance for app screens is `reference/operate.md` and `reference/mode-operate.md`.

## 5. Direction contract (development only: never copy into source, comments or anything shipped)

- **THESIS.** The farm's money app: one big number on a white page, switched by text tabs, with every action one tap away in an icon grid. It refuses the iPhone settings canon (grey ground, inset white lists, floating capsule).
- **OWN-WORLD.** White page, black type, soft grey cards (#F4F5F6) with 16px corners and no shadows; mint #2EE88E as fills only, always under black content; dark green #007A3D for tappable text in light mode, mint in dark. One-colour line icons in the text colour. Flat full-width bottom bar with a raised mint +.
- **STORY.** The owner opens the app at the end of the day, sees this period's profit large, flicks to Sales / Costs / Harvest for the same period, then taps an icon to record or review.
- **FIRST VIEWPORT** (390×844): title row with account button; the four metric tabs; the period name; the big number; the change pill (Profit tab); the period chips; the icon grid (both rows); the top of the profit chart; the bottom bar.
- **FORM.** seed: none (pinned). "make it so that the UI is like Maya instead of apple UI"; traits chosen: "Black/white + mint, Tabs over balance, Icon grid, Bottom bar + center".
- **FINISH.** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## 6. The design

### 6.1 Palette (`client/src/index.css`)

Measured contrast in brackets. Every pairing meets AA.

| Token | Light | Dark | Job |
|---|---|---|---|
| `--bg` | #FFFFFF | #000000 | The page, `theme-color`, manifest colours |
| `--surface` | #F4F5F6 | #141416 | Cards: the icon grid, the chart, lists, banners |
| `--surface-raised` | #F4F5F6 | #1E1E21 | Lists and fields inside sheets, the alert, the popover. Grey in light mode so form groups show on the white sheet, as in Maya (*builder-check call*). Over the grey chart card the popover keeps its hairline edge; check it still reads. |
| `--sheet` | #FFFFFF | #141416 | The sheet's ground |
| `--label` | #000000 | #FFFFFF | Text |
| `--label-2` | #6C6C70 (4.8 on surface) | #98989F (5.8 on raised) | Secondary text, placeholders |
| `--tint` | #007A3D (5.0 on surface) | #2EE88E (10.3 on raised) | Tappable text and glyphs, focus ring, caret, selected tab underline |
| `--accent` (new) | #2EE88E | #2EE88E | Mint fills: the +, Sign in, Retry, selected period chip, selected filter chip |
| `--on-accent` (new) | #000000 (13.1) | #000000 | Text and glyphs on mint |
| `--positive` | #007A3D | #2EE88E | Money-in amounts, "Paid" |
| `--chart-profit` | #007A3D | #2EE88E | Profit bars, sales-by-size bars |
| `--chart-costs` | #6C6C70 (4.8) | #98989F | Costs-by-category bars |

Unchanged: `--pending`, `--destructive`, `--badge`, `--chart-loss`, `--chart-grid`, `--chart-zero`, `--fill`, `--separator`, `--thumb` (dark thumb stays #636366). `--brand`, `--card-a`, `--card-b` and the `kind-*` colours are retired once nothing reads them. The builder confirms every pairing it adds against the 4.5:1 (text) and 3:1 (graphics, state) floors.

Mint is never text or a thin line on white: on white it measures about 1.6:1.

### 6.2 Type

The phone's system font stays (nothing downloaded). Changes:
- The big number: 700 weight, still the `HeroAmount` component with its widest-digit sizing and roll.
- Large titles drop from 34px to 28px (700): Maya's headers are modest; the number is the hero.
- Everything else keeps its current text style.

### 6.3 Overview (phone)

Top to bottom:

1. **Title row.** "Overview" and the account button, as today (compact bar on scroll stays).
2. **Metric tabs.** Text tabs: Profit · Sales · Costs · Harvest. Native radios (like `Segmented`), so arrow keys and screen readers work. The chosen tab is `label` + semibold with a 2px `tint` underline; the others are `label-2` regular. State is carried by weight and colour, not the underline alone.
3. **Period name** (e.g. "December 2026") in subhead `label-2`.
4. **The big number** for the chosen tab, black on white, no card:

   | Tab | Big number | Line under it |
   |---|---|---|
   | Profit | `summary.net` | The existing change pill (arrow + text) on `--fill` with `label` text |
   | Sales | `summary.revenue` | "Eggs sold" (`formatEggs(summary.eggsSold)`) and average price per egg |
   | Costs | `summary.costs` | Largest cost category and its amount, from the existing costs breakdown; "No costs …" when none |
   | Harvest | Total eggs harvested in the period (sum of `harvested` over the period's harvests) | Total rejected, and the average per harvest |

   Revenue and Costs move out of the header (they are their own tabs now). The empty-ledger "No entries yet" line stays. Harvest is a count, not pesos: `HeroAmount` gets a count mode (no ₱, no cents) and keeps its sizing rules.
5. **Period chips.** Day · Week · Month · Year as four pill chips. Chosen: `--accent` fill, `--on-accent` text, semibold. Others: `--fill`, `label`. Still the same radio group and behaviour (picking one lands on the current period). On wide screens it still moves up into the title row.
6. **Icon grid.** One `--surface` card, 16px corners, two rows of four. Each cell: a 24px lucide line icon in `label`, the label under it in footnote. Top row opens the existing flows; bottom row opens Activity already filtered (`onShowActivity({ filter, query: '' })`):

   | Top row | Action | Bottom row | Action |
   |---|---|---|---|
   | Sale | Add sheet on sale | Sales | Activity, filter `sales` |
   | Expense | Add sheet on expense | Expenses | Activity, filter `expenses` |
   | Harvest | Add sheet on harvest | Harvests | Activity, filter `harvests` |
   | Unpaid (badge) | Activity, filter `unpaid` (as today) | All | Activity, filter `all` |

   Each cell is a button at least 44×44, with the same accessible names as today where they exist ("Unpaid sales, 3"). At large text the grid drops columns rather than overlapping, as `QuickActions` does now.
7. **Profit chart card**, then **Details**, **Sales by size**, **Costs by category**, **Latest**: same content and behaviour, on `--surface` cards with 16px corners.

Wide screens (1100px+) keep today's two columns and sticky left column: the left column holds tabs, number, chips (when not in the title row), grid and chart.

### 6.4 Lists and rows

`InsetList` becomes a `--surface` card with 16px corners. Hairlines between rows stay. Activity rows lose the coloured kind circles: `KindTile` becomes a `--fill` circle with the glyph in `label` (the glyph already names the kind and the expense item; amounts still carry + / −; unpaid still says "Unpaid").

### 6.5 Bottom bar

A flat full-width bar fixed to the bottom: `--bg` with a top hairline, the bottom safe area inside it, 64px tall above the safe area. Three cells: Home (Wallet icon, label "Home"), the +, Activity. The + is a 56px `--accent` circle with a black + glyph, raised so its centre sits on the bar's top edge, with a soft neutral shadow. Current tab: `tint` text and icon; others `label-2`. It is still a portal into `<body>`, still inert while the shell leaves, still `aria-label="Add entry"` on the +.

Because the bar is solid, the scroll-edge fade is no longer needed visually. The scroll padding must still apply: keep a marker the `html:has(...)` rule can match, and update `--tab-bar-bottom`, `--tab-bar-height` and `--tab-bar-clearance` so content and keyboard focus stop above the top of the raised +, not just the bar's top edge (*builder-check call*). Toasts sit above the raised + too.

The tab label changes from "Overview" to "Home". The screen title stays "Overview".

### 6.6 Activity

Same structure. Search field on `--fill`. Filter chips: chosen one `--accent` + `--on-accent`. Day groups use the new lists. "Show more" is a `--surface` button with `tint` text.

### 6.7 Sheets, dialogs, sign-in, error screen

Restyled through the tokens only: sheet ground `--sheet`, sections `--surface-raised`, 16px corners. Filled buttons (Sign in, Retry) become `--accent` with `--on-accent` text. Form behaviour, field layout, steppers and validation unchanged. The `Segmented` controls inside forms keep their look on the new tokens.

### 6.8 Icons and metadata

The app icon stays the white egg on #007A3D (already shipped). `theme-color` meta tags and the manifest's `theme_color` / `background_color` become #FFFFFF (light) to match the new page; dark stays #000000. That changes an unhashed file, so bump the service worker's `CACHE_NAME` to `eggy-static-v4`. `smoke.mjs`'s two manifest checks change to #FFFFFF.

## 7. Verification

- `npm test --prefix client` stays green (logic untouched).
- `smoke.mjs`: update only checks that name things that moved or changed (the balance card's revenue and costs, quick actions, tab label "Overview" → "Home", manifest colours, colour-specific assertions). Behaviour checks stay as strict as they are. Add checks for: each metric tab switches the big number; each bottom-row grid cell opens Activity on the right filter.
- The wide-layout check "at 1280×800 at rest the whole chart card ends above the fade" (`smoke.mjs`, near line 1182) is relaxed to "the top of the chart card shows above the bar", the same rule as the phone's first viewport (*builder-check call*: the new left column is about 40px taller, and compacting the wide layout to keep the old check would be design work for little gain). The sticky-column checks after it (the column holds, its bottom stays reachable, keyboard focus finishes its scroll) stay as strict as they are.
- Builder's own calls the check flagged as fine to decide: the bottom bar's width on desktop; the selected filter chip also turns semibold, so mint never carries the choice alone; distinct accessible names where "Sales" / "Harvest" appear both as a metric tab and a grid button (e.g. the grid's are "Sales list", "Harvests list"); empty-period wording on the Sales and Harvest tabs; the loading skeleton follows the new layout.
- Screenshots with the run-eggfarm driver at 390×844 and 1280×800, light and dark, plus 200% text on a phone; open each one and look.
- Impeccable's detector: inject `crates/live/assets/detect-antipatterns-browser.js` from the clone into the built pages through `cdp.mjs`; fix what's mechanical.
- Impeccable's finish review: a fresh subagent following `reference/degraded/finish-reviewer.md`, given this doc's direction contract, the screenshots and the craft-floor path. Act on its disposition.
- After the build, rewrite `DESIGN.md` to describe the new system (overwrite, since the old world is replaced), following impeccable's `reference/document.md` format.

## 8. Left to the builder

- Exact spacing values on the 4px grid, the change pill's exact shape, and icon choices from lucide for the grid's bottom row.
- How `HeroAmount`'s count mode is parameterised.
- Whether the metric tab is kept in the Overview's state in `AppShell` (recommended: yes, alongside granularity, so it survives a visit to Activity).
- Motion: the existing durations and reduced-motion handling; the tab underline may glide like the segment thumb.
