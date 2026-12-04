# Egg Farm Ledger: banking-style redesign

Design doc · 4 December 2026 · Status: **approved by the owner (4 December 2026).** A builder check has read it, and its questions are answered in the doc. The owner has decided D1 and D2 (§14).

Every figure in the sketches is made up to show layout. None of them are the farm's numbers.

## 1. Why

The owner asked to improve the UI/UX, then said: "I need a completely different UI/UX."

What the owner told us:

- **Who uses it:** mostly the owner, reviewing how the farm is doing, often at the end of the day. They record entries too.
- **What the first screen must answer:** profit and trends. Are we making money, and is it getting better?
- **What's wrong now:** it looks generic, and recording is slow.
- **Direction:** the standard money-app look, done straight. Chosen over three custom looks.
- **Quality bar:** Apple Wallet / Apple Card and GCash / Maya.
- **Themes:** light and dark, following the phone.

What the current build shows (screenshots against the mock API):

1. Home leads with all-time profit. Money still owed (utang) isn't on it.
2. There are two separate Day/Week/Month/Year controls, and the period summary opens on an empty "today".
3. The daily chart is about 30 hairline bars, dominated by weekly feed purchases.
4. On a phone, the Sale form's Save button is below the fold.
5. Records are tall cards (about five per screen) with edit and delete icons on every row. There's no day grouping and no total for a filter.
6. Log out sits in the header.
7. On desktop it's the phone layout stretched wide.
8. The cream-and-serif look is the generic "AI-made app" default.

`PRODUCT.md` holds the product truth: users, capabilities, rules and principles. It was updated this session, and its Brand Commitments now record this direction. This doc doesn't repeat it.

## 2. Goals, non-goals, anti-goals

**Goals**

1. **Profit first.** On a phone, without scrolling, the first screen shows three things: the chosen period's net profit, how it compares with the period before, and the trend over recent periods.
2. **Fast recording.** A typical sale goes: tap +, tap a size, type the trays, tap Save.
   - Size and price carry over from the last sale.
   - Save is always visible.
   - On a 390×844 phone with the keyboard closed, nothing needs scrolling.
3. **One place for every entry.** One Activity feed grouped by day. It has search and filters that show totals, and each entry's actions live in a details sheet.
4. **Money-app polish:**
   - the system font
   - grouped lists
   - sheets that slide up
   - a brand-blue balance card
   - quick actions
   - light and dark themes
5. **Nothing lost.** Every capability in PRODUCT.md stays, along with its rules:
   - Utang never counts as revenue.
   - Per-egg, per-tray and total prices stay linked.
6. **Not slower.** Drop the two web fonts and the chart library, so first load gets lighter.

**Non-goals**

- **No server, API or database changes.** So no harvest editing, no customer list and no roles.
- **No features beyond the redesign:** no undo, export, reminders, offline entry, budgets or multiple farms.
- **No theme switch inside the app.** The phone decides.
- **No language other than English**, plus "utang".

**Anti-goals** (failure even if everything works)

- It reads as a template or an AI-made app: cream and serif, gradient blobs, glass on everything, emoji icons, decorative charts.
- Recording takes more taps or more scrolling than today.
- Utang appears inside revenue anywhere, or is hard to find.
- Numbers disagree: a period's totals on Overview don't match the sum of that period's entries in Activity.
- Text or charts become hard to read in sunlight, in dark mode, or without colour.
- A capability disappears: edit, delete, mark paid, search or "show more".

## 3. Constraints

- **The stack stays:** React 19, Vite 8, Tailwind CSS 4, motion and lucide-react.
- **The data layer stays.** These files in `client/src/lib/` are kept, and the new UI is built on top of them:
  - `useLedger.js`, `api.js`
  - `periods.js`, `format.js`, `rows.js`
  - `salePricing.js`, `useSalePricing.js`
- **The server confirms every save.**
  - `useLedger` updates the screen only after the API answers. Nothing is inserted optimistically.
  - So every save, delete and mark-paid needs a visible in-progress state.
  - A failure must keep what the owner typed.
- **Never run the real server for UI work.** `server/.env` points at the production database. Use the mock API and the driver in `.claude/skills/run-eggfarm/`.
- **The PWA stays installable.**
  - Keep `public/sw.js`, the manifest and standalone mode. The service worker never caches `/api`.
  - Respect the phone's safe areas, which needs `viewport-fit=cover`.
- **Accessibility floor:**
  - WCAG 2.2 AA
  - input text at least 16px
  - reduced motion respected
  - tap targets as listed in §10
- **Keep `#root { overflow-x: clip; }`.** It stops slide-in animations from causing sideways scrolling.
- **Impeccable is followed by hand, from a local copy.**
  - **Source:** https://github.com/pbakaus/impeccable (skill v4.13.1, commit 6b1eed9).
  - **Where:** a clone in the Claude session's temporary scratchpad folder, outside this repo. If it's gone, clone the repo again at that commit.
  - **What's not run:** its launcher, because it downloads and runs a binary.
  - **The swaps** for steps that need the launcher:
    - **Context loader:** read `PRODUCT.md` directly.
    - **Surface brief:** §5 of this doc.
    - **`impeccable detect`:** inject `crates/live/assets/detect-antipatterns-browser.js` into the built pages, using the run-eggfarm CDP helper (`cdp.mjs`).
    - **`impeccable shot` / `first-viewport`:** the run-eggfarm driver's screenshots.
  - **Files the build uses,** under `.claude/skills/impeccable/reference/`:
    - `craft-floor.md`: read right before any UI edit.
    - `operate.md`: guidance for app screens.
    - `document.md`: the format for `DESIGN.md`.
    - `degraded/finish-reviewer.md`: the finish review.

## 4. Approaches

### The look (the owner chose)

| Direction | Idea | Trade-off |
|---|---|---|
| **Standard banking app (chosen)** | Phone-banking and e-wallet conventions done straight: balance card, quick actions, grouped lists, sheets | Familiar from apps the owner already uses every day, so it's quick to read and trust. It's less distinctive, so it has to feel like the farm's own through precision and the farm's units, not through decoration. |
| Feed-sack print | A custom look drawn from feed-sack printing | More distinctive, but heavier to scan at the end of the day |
| Wall calendar | Days as the main structure | Strong for the daily rhythm, weak for trends |
| Palengke price board | Market price-board lettering and big figures | Bold and local, but loud for a reviewing tool |

### How it gets built (my call)

- **A. Rebuild the UI on the existing data layer. Chosen.**
  - New screens, sheets and components.
  - The tested pricing, period and sync logic stays, so the risk sits in what the owner sees, not in the numbers.
- **B. Restyle the current components. Rejected.**
  - The new flows (one feed, sheets, a chart that picks the period) don't fit the current structure.
  - The result would be polish on the look being replaced.
- **C. Adopt an iPhone-style UI kit. Rejected.** It's a heavy new dependency, it fights Tailwind, and it looks like every other kit app.

## 5. Direction contract

This section is for development only. Never copy it into source code, comments, markup or anything shipped to the browser.

Impeccable normally keeps the direction contract in a "surface brief", written by its command-line tool. That tool isn't run in this project, so the contract lives here.

- **THESIS.** The Overview is the farm's bank balance, made of three things:
  - one period's net profit on a brand-blue card
  - its change from the period before
  - a bar chart that is also the period picker

  It refuses the stock admin dashboard (a grid of stat tiles over a line chart). It also refuses the retired cream-and-serif ledger.
- **OWN-WORLD.** The iPhone money-app canon:
  - **Background:** grey grouped background (#F2F2F7; black in dark).
  - **Lists:** white inset lists (#1C1C1E in dark) with hairline separators.
  - **Brand blue:** one saturated blue (#0A5BD8) owns the balance card, the + button and every tappable tint.
  - **Type:** the phone's own system font.
  - **Entry tiles:** round, with white glyphs in three kind colours: sale green, expense indigo, harvest gold.
  - **Amounts:** signed pesos with cents.
  - **Tab bar:** a floating capsule with a raised blue + in the middle.
- **STORY.** The owner opens the app and sees:
  - this month's net profit
  - whether it beat last month
  - the last twelve months as bars

  From there, the owner can:
  - tap a bar to inspect any month
  - tap + to record a sale in a few taps
  - see who still owes them (utang) in one tap
  - find or fix any entry in Activity
- **FIRST VIEWPORT** (phone, 390×844), top to bottom:
  1. The large title "Overview" at the top left, with the account button at the top right.
  2. A full-width Day / Week / Month / Year control.
  3. The balance card, about 210px tall: the period name, net profit at 48px, a change pill, then revenue and costs.
  4. A row of four quick actions: Sale, Expense, Harvest, and Unpaid with a count badge.
  5. The profit chart card, starting above the fold.
  6. The floating tab bar at the bottom, with the + in its centre. The + is the primary action.

  *Signature interaction:* tapping a bar re-scopes the whole screen (card, change, details, breakdowns) to that period.

  *Motion grammar:*
  - Sheets rise in about 250ms and drop away on dismiss.
  - Segment thumbs glide.
  - The hero amount rolls briefly to its new value.
  - Nothing animates on first load.
- **FORM.** The category canon executed straight (impeccable's standing exit). seed: none (pinned). The pinning words: "Standard banking app"; references "Apple Wallet / Card" and "GCash / Maya".
- **FINISH.** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## 6. Structure and navigation

```
Login
 └─ App
     ├─ Overview          tab, opens first
     ├─ Activity          tab
     └─ Sheets, over either tab:
          Add / Edit · Entry details · Account
```

- **Tab bar.**
  - **Shape:** a floating capsule, 16px in from the sides, sitting just above the bottom safe area, about 64px tall.
  - **Material:** translucent (the surface colour at about 80% with a background blur), with a hairline edge.
  - **Slots:** Overview (icon and label), a raised 56px blue + button in the middle, and Activity (icon and label).
  - **Colours:** the current tab uses the tint colour; the other uses the secondary text colour.
  - **The + is a button, not a tab.** It opens the Add sheet on Sale.
- **Large titles.** Each tab starts with a 34px bold title. Once it scrolls away, a compact 44px bar fades in with:
  - a centred 17px title
  - the translucent material
  - a hairline underneath
- **Back button.**
  - Opening any sheet adds a browser history entry, so the phone's Back closes the sheet instead of leaving the app.
  - Activity lives at `#activity`, so Back from Activity returns to Overview.
- **Unsaved input.** Closing an Add or Edit sheet that has changes first asks "Discard this sale?", with Discard and Keep editing. That covers every way out: Cancel, tapping outside, Escape, Back and swiping down.
- **Swipe to dismiss.** A sheet can be dragged down by its grabber and top bar. Only those parts drag, so scrolling the form never closes it.
- **Session memory.** While the app is open, Activity keeps its filter and search.

## 7. Screens

### 7.1 Overview

```
┌──────────────────────────────────────┐
│ Overview                         (J) │ ← large title, account button
│ ┌ Day │ Week │ Month● │ Year ┐       │ ← scopes everything below
│ ╭──────────────────────────────────╮ │
│ │ Net profit         December 2026 │ │
│ │ ₱48,230.50                       │ │ ← 48px, cents smaller
│ │ ( ▲ ₱5,120.00 vs Nov )           │ │
│ │ Revenue           Costs          │ │
│ │ ₱62,400.00        ₱14,169.50     │ │
│ ╰──────────────────────────────────╯ │
│   ( ₱ )    ( ≡ )    ( ◯ )    ( ✎ )³  │ ← quick actions
│   Sale    Expense  Harvest  Unpaid   │
│ ╭──────────────────────────────────╮ │
│ │ Profit by month     Table   ‹  › │ │
│ │  ▂ ▃ ▅ ▃ ▆ ▅ ▇ ▅ ▃ ▆ ▅ █         │ │ ← tap a bar to select it
│ │  J F M A M J J A S O N D          │ │
│ ╰──────────────────────────────────╯ │
│ Details …                            │
│   ( Overview )    (+)   ( Activity ) │ ← floating tab bar
└──────────────────────────────────────┘
```

Top to bottom:

1. **Header.** The large title "Overview". At the right, the account button: a 36px grey circle holding the username's first letter, with the accessible name "Account".
2. **Period control.** Day / Week / Month / Year.
   - Month is selected on every launch.
   - Changing it selects the current day, week, month or year (`getPeriodDefaultValue`).
   - It's the only period control on the screen.
3. **Balance card.**
   - **Top row:** "Net profit" on the left. The period name on the right: "Today", "Wed, 2 Dec", "This week", "23–29 Nov", "December 2026" or "2026".
   - **Hero:** the period's net profit.
     - Pesos are 48px semibold, with the cents at about 60% size on the same baseline.
     - A loss shows a true minus sign: "−₱1,230.50".
     - The figure never wraps. When the number is long, it steps down to 40px, then to 34px, so it fits a 320px-wide phone. Measure by width or by character count; that's the builder's choice.
   - **Change pill:** the difference from the previous period, in pesos. It always compares like with like.
     - **A finished period** is compared with the whole period before it: "▲ ₱5,120.00 vs Nov".
     - **The current period, still in progress,** is compared with the same stretch of the period before:
       - **This month:** on 4 December, that's 1–4 November ("▲ ₱5,120.00 vs 1–4 Nov").
       - **This week:** the same weekdays of last week ("vs Mon–Thu last week").
       - **This year:** the same dates last year ("vs 1 Jan–4 Dec 2025").
       - **Why:** otherwise most of every month would open on a misleading "▼", with a few days of December measured against all of November.
     - **Edge cases:**
       - Entry dates have no time of day, so Day compares today with all of yesterday.
       - A shorter month caps the stretch at its last day: 30 March is compared with 1–28 February.
       - 29 February is compared with 28 February.
     - **Other texts:** "Same as Nov", or "No entries in Nov" when the compared stretch has no sales or expenses.
     - **Look:** white text on white at 18% opacity.
     - **Direction:** the arrow and the words carry it, not red or green, which would fail contrast on blue.
     - **Screen readers** hear "Up ₱5,120.00 compared with 1 to 4 November".
   - **Bottom row:** Revenue (paid sales) and Costs (expenses), in white 17px semibold.
   - **Taps:** the card itself doesn't respond to them.
4. **Quick actions.** Four equal columns.
   - **Look:** each is a 56px circle in the surface colour holding a 24px tint-coloured glyph, with a 13px label below.
   - **Sale, Expense and Harvest** open the Add sheet on that type.
   - **Unpaid** opens Activity with the Unpaid filter on.
     - When sales are unpaid, it carries an orange badge with their count.
     - Its accessible name then reads like "Unpaid sales, 3".
5. **Profit chart card.** See §9.1.
6. **Details,** an inset list for the selected period:
   - **Eggs sold:** "1,230 eggs", with "41 trays" underneath in secondary text.
   - **Average price per egg:** "₱7.12".
   - **Average harvest:** "1,012 eggs", with "31 rejected" underneath. It's the average per harvest entry, as the app computes it today.
   - **Unpaid (utang):** "₱2,100.00", with "3 sales" underneath.
     - It's all-time, not just this period, because utang is owed until it's paid.
     - Tapping it opens Activity on Unpaid.
   - **All-time profit:** "₱312,450.00".
   - A value with nothing to show reads "—".
7. **Sales by size** and **Costs by category.** See §9.2.
8. **Latest.** The three newest entries, in Activity's order and with its row design, plus a "See all" link to Activity. Tapping a row opens its details sheet.

The content leaves room at the bottom, so the tab bar never covers the last row.

**A change from today:** the stats are no longer all-time. They follow the selected period, because the owner reviews by period. All-time profit stays as one row.

**States**

- **First load:** a skeleton in the same layout, in the fill colour:
  - the title and the period control
  - a card-shaped block and four circles
  - a chart block and some list rows

  No shimmer. At most a slow opacity pulse, and none under reduced motion.
- **Background refresh:** the screen keeps showing the current data. If the refresh is slow (`syncStatus` is `slow`), a small "Updating…" pill appears under the title.
- **Refresh failed:** a slim banner reads "Couldn't refresh. Showing what was loaded before.", with Retry.
- **Nothing could load:** a full-screen message reads "Couldn't load the ledger", with Retry.
- **Empty ledger:**
  - The card shows ₱0.00 and "No entries yet".
  - The chart shows only its zero line and "No entries yet".
  - The lists collapse to one line each.
  - The quick actions stay.
- **A period with no entries:** the card shows ₱0.00, and each list says so in one line, for example "No sales on Wed, 2 Dec".

### 7.2 Add sheet (and Edit)

```
┌──────────────────────────────────────┐
│                 ───                  │ ← grabber
│ Cancel         New sale         Save │ ← always on screen
│ ┌ Sale● │ Expense │ Harvest ┐        │
│ SIZE                                 │
│ ┌ XS │ S │ M │ L● │ XL │ Jumbo │ Reject ┐
│ QUANTITY                             │
│ Trays                 [−]  10  [+]   │
│ Loose pcs                        5   │
│                         = 305 eggs   │
│ PRICE                                │
│ Per tray                   ₱210.00   │ ← carried over from the last Large sale
│ Per egg                      ₱7.00   │
│ Total                    ₱2,135.00   │
│ Paid                          ( ●)   │
│ Date                          Today  │
│ Note              Customer or note   │
└──────────────────────────────────────┘
```

**Container.** A native `<dialog>` opened with `showModal()`. That gives focus trapping, Escape and an inert background for free.

- **Phones:** a bottom sheet.
  - It's full width, with 16px top corners.
  - It's as tall as its content, up to 92% of the screen, and the content scrolls inside it.
- **Bigger screens:** a centred 480px modal.
- **On close:** focus returns to whatever opened the sheet.

**Top bar.**

- **Contents:** Cancel, the title, and Save.
  - The title is one of "New sale", "New expense", "New harvest", "Edit sale" or "Edit expense".
  - The bar stays visible at all times, including above the keyboard.
  - Save is a semibold, tint-coloured text button.
- **While saving:** Save shows a spinner and "Saving…", and the form locks.
- **If the save fails:**
  - A banner at the top of the sheet shows the error (`role="alert"`).
  - Every input keeps its value.

**Type.** Sale / Expense / Harvest.

- **Starting type:** Sale, or whichever type the quick action asked for.
- **Switching:** each type keeps its own inputs while the sheet is open, so switching back and forth loses nothing.
- **Edit:** the type control is hidden.

**Sale form**

1. **Size:** one row of seven segments, labelled XS, S, M, L, XL, Jumbo and Reject.
   - Each segment's accessible name is the full size, for example "Extra Small".
   - It starts on the size of the most recently saved sale.
2. **Quantity:**
   - "Trays" has − and + buttons around a number field.
   - "Loose pcs" takes 0 to 29.
   - A footer shows the total, for example "= 305 eggs".
3. **Price:** Per tray, Per egg and Total, linked through `useSalePricing` exactly as today.
   - **Starting value:** Per tray starts at the per-tray price of the most recently saved sale of the chosen size, taken from `salePrices()`.
   - **Size changes:** changing the size updates the price only if the owner hasn't typed one yet.
   - **No history:** with no earlier sale of that size, the fields start empty.
4. **Paid:** a switch, on by default. Turning it off shows "Saved as utang. It counts as revenue once you mark it paid."
5. **Date:** the native date picker. It starts on today and reads "Today" when it is.
6. **Note:** optional, up to 500 characters, with the placeholder "Customer or note".

**Expense form**

1. **Item:** Feeds / Fly trap / Meds / Others.
   - Accessible names are the full item names, for example "Medicines/Vitamins".
   - It starts on the item of the most recent expense.
2. **Quantity:** − and + buttons around a number field, starting at 1.
3. **Price:** Per item and Total, linked the way the current expense form links them. Per item starts at the most recent per-item price for that item.
4. **Date** and **Note,** as for sales.

**Harvest form**

1. **Harvested:** trays and loose pcs.
2. **Rejected:** trays and loose pcs.
3. **Good eggs:** a footer, for example "Good eggs: 1,020 (34 trays)".
4. **Date.** Harvests have no note field.

**Validation.**

- **On Save:** if something's wrong, the current message appears under the section at fault, and its first field gets focus. Example: "Enter a quantity greater than 0 (trays and/or pcs)."
- **Save is never silently greyed out.**
- **Harvests:** rejected can't exceed harvested.

**After saving.**

- **The sheet closes, and a toast confirms the save.** Examples:
  - "Sale saved · ₱2,135.00"
  - "Expense saved · ₱4,350.00"
  - "Harvest saved · 1,020 good eggs"
- **Back-dated entries:** when the date isn't today, the toast adds it, for example "· for 2 Dec". That way a back-dated entry doesn't feel lost.
- **Overview:** it stays on whatever period it was showing.
- **Dates:** new entries always start on today, whatever period the Overview shows.

**Edit.**

- **Form:** the same one, prefilled, using the `existing` pricing basis.
- **Where it opens:** from an entry's details sheet, replacing its contents. Cancel goes back to the details.
- **Harvests:** can't be edited, because there's no API for it.

### 7.3 Activity

```
┌──────────────────────────────────────┐
│ Activity                             │
│ ┌ ⌕ Search notes, sizes, items     ┐ │
│ (All●) (Sales) (Expenses) (Harvests) (Unpaid 3) →
│                                      │
│ TODAY                     +₱1,240.00 │
│ ╭──────────────────────────────────╮ │
│ │ (S) Large               +₱2,135.00│ │
│ │     10 trays 5 pcs · Aling Nena   │ │
│ │ (E) Medicines/Vitamins    −₱895.00│ │
│ │     1 × ₱895.00                   │ │
│ │ (H) Harvest             1,050 eggs│ │
│ │     1,020 good · 30 rejected      │ │
│ ╰──────────────────────────────────╯ │
│ YESTERDAY                     …      │
└──────────────────────────────────────┘
```

- **Search.** An iPhone-style search field. It matches what each row shows, ignoring case: the title, the subtitle and the note. So notes, size names and item names are all searchable.
- **Filters.** Chips for All, Sales, Expenses, Harvests and Unpaid.
  - One chip is active at a time.
  - Unpaid shows its count.
- **Totals line.** With a filter or search active, one line above the list sums it up:
  - "8 sales · ₱14,700.00 paid · ₱2,100.00 unpaid"
  - "5 expenses · ₱21,750.00"
  - "3 unpaid · ₱2,100.00 owed"
  - "12 harvests · 12,140 good eggs"
  - "6 results", for a search across all kinds
- **Sales includes unpaid sales.**
  - Its totals line keeps paid and unpaid apart, so the two parts add up to the rows shown.
  - That way utang never merges into a figure that reads like revenue.
  - The unpaid part appears only when there is some.
- **Day groups.** Each day is an inset group headed by its date: "Today", "Yesterday" or "Wednesday, 2 December". Earlier years add the year.
  - In the All view with no search, the header's right side shows the day's net: paid sales minus expenses, with utang left out, the same way Overview counts. That day's unpaid rows carry the word "Unpaid", so the difference is visible.
  - The net covers the whole day, even when "Show more" hasn't revealed all its rows yet.
  - It's hidden on days with no money.
- **Rows.** Each row is at least 60px tall. The whole row is one button that opens the details sheet.

  | Kind | Tile | Title | Subtitle | Amount |
  |---|---|---|---|---|
  | Paid sale | green, coins | Size ("Large") | Quantity · note | "+₱2,135.00", green |
  | Unpaid sale | green, coins | Size | Quantity · note | "₱2,135.00", orange, with "Unpaid" under it |
  | Expense | indigo, category glyph | Item ("Feeds") | "3 × ₱1,450.00 · note" | "−₱4,350.00", label colour |
  | Harvest | gold, egg | "Harvest" | "1,020 good · 30 rejected" | "1,050 eggs", secondary colour |

- **Order.** Newest date first. Within a day, the most recently saved first. See decision D1.
- **Show more.** 30 entries at a time, then a "Show more" row. With a filter or search on, it pages through the matches.
- **Empty states:**
  - **No entries at all:** "No entries yet. Tap + to record a sale."
  - **No matches:** "No results for "nena"", with a Clear search button.
  - **Nothing owed under Unpaid:** "Nothing unpaid. Every sale is settled."

### 7.4 Entry details sheet

```
│ Sale                            Done │
│                (S)                   │
│            +₱2,135.00                │
│              ✓ Paid                  │
│ Date                 Thu, 3 Dec 2026 │
│ Size                           Large │
│ Quantity   10 trays 5 pcs (305 eggs) │
│ Per tray                     ₱210.00 │
│ Per egg                        ₱7.00 │
│ Note                      Aling Nena │
│ Added            3 Dec 2026, 6:42 PM │
│                                      │
│ Mark as paid           (unpaid only) │
│ Edit                                 │
│ Delete                               │
```

- **Top:**
  - a 48px tile
  - the amount at 28px, with the same sign and colour rules as the rows
  - the status: "✓ Paid", or "Unpaid · utang" in orange with a clock icon
- **Details:**
  - **Sales:** date, size, quantity, per tray, per egg, total, note, and when it was saved.
  - **Expenses:** date, item, quantity, per item, total, note, and when it was saved.
  - **Harvests:** date, harvested, rejected, good eggs, and when it was saved.
- **Actions:**
  - **"Mark as paid":** unpaid sales only, in the tint colour. It updates in place and shows the toast "Marked as paid".
  - **"Edit":** sales and expenses only.
  - **"Delete":** in red. It asks first: "Delete this sale? This can't be undone.", with Delete and Cancel. Then the sheet closes and a toast says "Sale deleted".
  - **While the server works:** each action shows progress.
  - **On failure:** a banner appears in the sheet, and the sheet stays open.

### 7.5 Account sheet

A small sheet with three things:

- the initial in a 56px circle
- "Signed in as {username}"
- a red "Log out" row, using the existing logout

There's no confirmation, because signing back in is easy.

### 7.6 Login

- **Layout:** a centred column, at most 400px wide, on the grouped background.
- **Heading:** the app icon (72px), "Egg Farm Ledger" (28px bold), and "Sign in to the farm's ledger" in secondary text.
- **Form:** an inset list with two fields.
  - **Username:** no auto-capitalisation, `autocomplete="username"`.
  - **Password:** `autocomplete="current-password"`, with a 44px show/hide button.
- **Button:** a full-width 50px "Sign in" in brand blue. While working, it shows a spinner and "Signing in…".
- **Errors:** they appear under the button (`role="alert"`). A 401 reads "Wrong username or password.", as today.
- **Existing behaviour stays,** including the screen transition into the app.

### 7.7 App-wide pieces

- **Toasts:**
  - **Placement:** one at a time, centred just above the tab bar, at most 360px wide.
  - **Look:** a dark capsule in light mode, a light one in dark mode.
  - **Behaviour:** they hide after 4 seconds and are announced (`role="status"`).
- **Errors:** inline banners near whatever failed (`role="alert"`). An error never goes in a toast.
- **Offline:** requests fail with the normal error banners. There's no offline queue; that's a non-goal.

### 7.8 Bigger screens

- **768px and up:**
  - Content sits in a centred column up to 640px wide.
  - The tab bar becomes a centred capsule up to 400px wide.
  - Sheets become centred modals.
- **1100px and up:** the Overview splits into two columns within 1040px.
  - The left column holds the card, the quick actions and the chart.
  - The right column holds the details, the breakdowns and the latest entries.
  - Activity stays a single 640px column, because lists read best narrow.

## 8. Visual system

### Colour

The strategy is restrained:

- iPhone neutrals
- one brand blue
- green, orange and red, each with one job
- three kind colours

CSS custom properties switch light and dark through `prefers-color-scheme`, with `color-scheme: light dark` on the root.

| Token | Light | Dark | Job | Contrast checked |
|---|---|---|---|---|
| `--bg` | #F2F2F7 | #000000 | grouped page background | |
| `--surface` | #FFFFFF | #1C1C1E | lists, cards, quick-action circles | |
| `--surface-raised` | #FFFFFF | #2C2C2E | lists inside sheets | |
| `--sheet` | #F2F2F7 | #1C1C1E | sheet background | |
| `--fill` | rgba(120,120,128,.12) | rgba(120,120,128,.24) | search field, segment track, skeletons, chart selection band | |
| `--separator` | rgba(60,60,67,.29) | rgba(84,84,88,.65) | hairlines | |
| `--label` | #000000 | #FFFFFF | primary text | 21:1 · 17:1 |
| `--label-2` | #6C6C70 | #98989F | secondary text | 5.2:1 (4.7 on bg) · 5.9:1 (4.9 on raised) |
| `--label-3` | #8E8E93 | #636366 | placeholders only | not for content |
| `--tint` | #0A5BD8 | #409CFF | links, text buttons, current tab, quick-action glyphs | 6.0:1 (5.4 on bg) · 6.0:1 (4.9 on raised) |
| `--brand` | #0A5BD8 | #0A5BD8 | filled buttons, the + | white text 6.0:1 |
| `--card-a` → `--card-b` | #1463E8 → #0B4FCB | #0B4FCB → #083E9E | balance card, a quiet top-to-bottom shift | white text ≥ 5.3:1 |
| `--positive` | #1B7D3D | #30D158 | income amounts | 5.2:1 (4.7 on bg) · 8.4:1 |
| `--pending` | #C93400 | #FF9F0A | unpaid amounts and labels | 5.3:1 · 8.3:1 |
| `--destructive` | #D70015 | #FF6961 | Delete | 5.4:1 · 6.0:1 (4.9 on raised) |
| `--badge` | #C93400 | #C93400 | unpaid count badge, white text | 5.3:1 |
| `--kind-sale` | #1B7D3D | same | sale tile | white glyph 5.2:1 |
| `--kind-expense` | #5B5BD6 | same | expense tile | white glyph 5.4:1 |
| `--kind-harvest` | #BB8500 | same | harvest tile | white glyph 3.3:1 |
| `--chart-profit` | #1B7D3D | #2A8F3F | profit bars, sales-by-size bars | |
| `--chart-loss` | #E0315A | #FF5C7C | loss bars | |
| `--chart-costs` | #5B5BD6 | #7D7AFF | costs-by-category bars | |
| `--chart-grid` | #E5E5EA | #38383A | gridlines | |
| `--chart-zero` | #AEAEB2 | #636366 | zero line | |

**Colour-blind and contrast checks**, run with the dataviz skill's `validate_palette.js`:

- **Profit and loss bars pass every check:**
  - light: #1B7D3D / #E0315A, colour-blind separation ΔE 8.9
  - dark: #2A8F3F / #FF5C7C, ΔE 9.0

  A plain red failed against the green (ΔE 5–7), so the loss colour leans toward rose.
- **The three kind colours pass across all pairs, on both the white and the dark surface:**
  - worst colour-blind separation ΔE 8.7
  - normal-vision separation ΔE 20.3
  - at least 3:1 contrast against both surfaces
- **The dark-mode sales and cost bars pass** (#2A8F3F / #7D7AFF).
- **Rejected: one colour per expense category.** Every five-colour set we tried failed. Brown, gold and green collide for colour-blind readers, and even for normal vision. So colour shows the kind of entry, and the icon shows the category.
- **Colour is never the only signal:**
  - Amounts carry + or −.
  - Unpaid entries carry the word "Unpaid".
  - A chart bar's sign shows as its direction from the zero line.
- **Text never uses the chart colours.**

### Type

The font is the phone's own system font, through Tailwind's default `font-sans` stack: SF Pro on iPhone, Roboto on Android and Segoe UI on Windows. The two `@fontsource` packages and their imports go.

The scale is iOS's own text styles:

| Role | Size / line height (px) | Weight |
|---|---|---|
| Large title | 34 / 41 | 700 |
| Hero amount | 48 / 52 (steps to 40, then 34) | 600; cents at about 60% |
| Sheet amount | 28 / 34 | 700 |
| Card titles ("Profit by month") | 20 / 25 | 600 |
| Headline (sheet titles, emphasis) | 17 / 22 | 600 |
| Body (rows, inputs) | 17 / 22 | 400 |
| Subheadline (row subtitles) | 15 / 20 | 400 |
| Footnote (form section headers and footers) | 13 / 18 | 400; section headers uppercase |
| Caption (chart labels, badges) | 11–12 / 13–16 | 400–600 |

- **Units:** sizes are in rem, so the browser's text-size setting scales them.
- **Figures:**
  - Amounts in lists and tables use `tabular-nums`, so they line up.
  - The hero uses proportional figures.

### Space, shape, depth

- **Spacing:**
  - a 4px grid
  - a 16px page margin
  - 24px between Overview blocks
  - 8px from a block's title to its content
- **Rows and padding:**
  - Rows are at least 44px tall, or 60px with a subtitle.
  - Lists have 16px padding; the balance card has 20px.
- **Radii:**
  - inset lists: 12px
  - the balance card: 20px
  - sheet top corners: 16px
  - full-width buttons: 12px
  - pills and chips: fully round
  - tiles: circular
- **Depth:**
  - Lists and cards sit flat on the grey background, as on iPhone.
  - The balance card gets one soft blue shadow, in light mode only.
  - The tab bar uses its translucent material, a hairline and a faint shadow.
  - The sheet backdrop is black at 40%, or 60% in dark.

### Icons

The icons come from lucide-react, at the default 2px stroke.

**Sizes:**

- 24px in the tab bar and quick actions
- 20px in tiles
- 17px inline

**Suggested glyphs** (all present in the installed version):

- **Tabs:** `wallet` (Overview), `list` (Activity), `plus` (Add).
- **Kinds and categories:**
  - `hand-coins` (sale), `egg` (harvest)
  - `wheat` (Feeds), `bug` (Fly Trap), `pill` (Medicines/Vitamins), `package` (Others)
- **Quick actions:** `hand-coins`, `receipt`, `egg` and `notebook-pen` (the utang notebook).
- **Interface:**
  - `search`, `x`, `chevron-left`, `chevron-right`, `minus`
  - `circle-check`, `clock`, `circle-alert`, `refresh-cw`
  - `log-out`, `eye`, `eye-off`
  - `table-2`, `chart-column`

The emoji stamp in `BrandMark.jsx` goes.

### Motion

- **Sheets:**
  - They rise from the bottom in about 250ms on an ease-out spring, and drop away in about 200ms.
  - On big screens, the modal fades in and scales up from 96%.
  - The backdrop fades.
- **Segment thumb:** it glides, in about 200ms.
- **Hero amount:** it rolls to a new value over about 300ms when the period changes. It never rolls on first load.
- **Chart bars:** they ease to their new heights in about 200ms when the period window or the granularity changes.
- **Toasts and the title bar:**
  - Toasts fade and slide about 8px, in 200ms.
  - The compact title bar fades in, in 150ms.
- **What doesn't animate:**
  - Tab switches are instant.
  - No load cascades, no parallax and no animated gradients.
- **Reduced motion:** `MotionConfig reducedMotion="user"` stays. Under reduced motion everything above is instant, but state changes still show.

### App icon (decision D2)

The icon is a white egg on brand blue, drawn as `public/favicon.svg`. Headless Edge renders it to four PNGs:

- `icon-192.png`
- `icon-512.png`
- a maskable 512px icon, with the egg inside the safe zone
- `apple-touch-icon.png`, at 180px

Two files then change:

- **`index.html`:** add `viewport-fit=cover`, and a pair of `theme-color` tags (#F2F2F7 for light, #000000 for dark).
- **`manifest.webmanifest`:** set `theme_color` and `background_color` to #F2F2F7, and add the maskable icon.

## 9. Charts and numbers

### 9.1 Profit chart

- **Form:** one vertical bar per period, showing net profit.
  - A profit rises from a zero line, and a loss hangs below it.
  - It's one series, so there's no legend.
  - The card title names the period: "Profit by day", "by week", "by month" or "by year".
- **Window:** the chart shows a run of consecutive periods.
  - **Length:** 7 days, 12 weeks, 12 months or 6 years. Empty periods are drawn as zero.
  - **Start:** it never begins before the first entry's period, so a young ledger shows fewer, wider bars. With no entries at all, the window is just the current period.
  - **First view:** it ends at the current period.
- **Moving around:**
  - Tapping a bar selects that period and re-scopes the whole Overview.
  - ‹ and › step one period at a time.
  - Stepping past the window's edge slides the window just far enough to include the selection.
  - › stops at the current period, and ‹ stops at the first entry's period.
- **Selection:** a full-height rounded band in `--fill` sits behind the selected bar. That bar's label turns label-coloured and semibold.
- **Marks:** bars are at most 24px wide (about 55% of their column).
  - The end away from zero has 4px rounding.
  - The end at zero is square.
- **Axes:**
  - There are no axis lines.
  - Three hairline gridlines sit at round values (`niceTicks`).
  - The zero line is 1px, in `--chart-zero`.
  - Tick labels sit at the right end of each gridline, inside the plot: 11px secondary text in short pesos ("₱20k", "−₱5k").
  - X labels are 11px:
    - month initials (J F M …)
    - weekday initials for days
    - the Monday's date on every third week
    - full years
- **Size:** a 180px plot plus 24px of labels.
- **Hover (mouse only):** a small popover shows the period, profit, revenue and costs. On touch, the tap selects the period and the card above already shows the numbers.
- **Keyboard and screen readers:**
  - The chart is one tab stop (`role="group"`), named "Profit by month. Choose a period."
  - Each bar is a button named like "November 2026: profit ₱12,300.00". The selected one has `aria-pressed`.
  - ← and → move the selection; Home and End jump to the ends.
- **Table view:**
  - A "Table" button swaps the bars for a table in the same card.
  - The table has columns Period, Revenue, Costs and Net. The newest period comes first, and the selected row is highlighted.
  - The button then reads "Chart".
- **Refresh:** the bars stay up while data refreshes, with no skeleton flash.
- **Empty:** just the zero line and "No entries yet".
- **Build:** a small custom SVG component, replacing recharts (my call; see §14).

### 9.2 Breakdown lists

- **Sales by size:** eggs sold per size (paid sales, as today). Rows run in size order from Extra Small to Reject, because sizes have a natural order.
- **Costs by category:** pesos per item, largest first. Each row starts with its 28px category tile.
- **Each row:**
  - The label and value share one line, with the value right-aligned in tabular figures.
  - The share appears in 13px secondary text, for example "39%".
  - An 8px bar sits beneath at the share's width, with a 4px rounded end.
  - Sales bars use `--chart-profit`, and cost bars use `--chart-costs`.
- **Only categories with a value appear.**
- **No hover layer is needed.** Every row carries its own label and value, so the list is its own table.

### 9.3 Numbers

- **Money:** `formatCurrency`, which gives ₱, thousands separators and two decimals.
  - Lists show "+" for income and "−" (U+2212) for expenses.
  - Unpaid amounts and period totals carry no sign unless they're negative.
- **Eggs:** "1,230 eggs". Trays read "41 trays" or "10 trays 5 pcs" (`formatTrays`).
- **Shares:** `formatShare`.
- **Dates:** "Today", "Yesterday", then weekday, day and month. The year appears only when it isn't the current year.

## 10. Accessibility

- **Contrast:**
  - Every text pairing meets WCAG AA; see the table in §8.
  - Chart marks and tile glyphs meet 3:1.
- **Tap targets:**
  - Rows, buttons, steppers, tab bar slots and the password toggle are at least 44px.
  - Quick actions are 56px.
  - The period control and the filter chips are 36px tall.
  - Form segments are 40px.
  - With spacing, everything clears WCAG 2.2's 24px minimum.
- **Focus:**
  - A visible 2px tint ring shows on `:focus-visible`, and it's never removed.
  - Sheets trap focus and hand it back when they close.
- **Semantics:**
  - The tab bar is a `nav` with `aria-current`.
  - Segmented controls are native radio inputs styled as segments, so arrow keys work.
  - Lists are marked up as lists.
  - Amounts carry text signs, and status carries words.
- **Announcements:** toasts use `role="status"`, and errors use `role="alert"`.
- **Zoom:** layouts hold at 200% text size. Nothing with text has a fixed height, and the hero steps down.
- **Motion:** as described in §8.

## 11. Data and logic

### Definitions

Here P is the selected period.

| Figure | Definition |
|---|---|
| Revenue(P) | Sum of `saleTotal` for paid sales dated in P. The rule is unchanged: pending sales are not revenue. |
| Costs(P) | Sum of quantity × price for expenses dated in P. |
| Net profit(P) | Revenue − Costs. |
| Change(P) | Net(P so far) − Net(the comparable stretch of the previous period), where the previous period is `stepPeriod(g, value, -1)`. A finished period compares whole with whole. The current period compares its dates up to today with the same dates of the previous period (rules in §7.1). Shows "No entries" when that stretch has no sales or expenses. |
| Eggs sold(P) | Sum of the quantity of paid sales in P, as today. |
| Average price per egg(P) | Revenue ÷ eggs sold, or "—" with no paid sales, as today. |
| Average harvest(P) | Total harvested ÷ the number of harvest entries in P, rounded; the same for rejected. As today, but now per period. |
| Unpaid | Sum and count of pending sales, across all dates. |
| All-time profit | All paid revenue − all costs. |
| Day net (Activity) | Paid sales − expenses for that date. |

### New pure functions (test-first)

New modules in `client/src/lib/`. Each one's tests go in `client/test/` and are written before the code. They run with `node --test`, like the existing tests.

1. **`periodSeries(sales, expenses, granularity, endValue, count)`:** the consecutive periods ending at `endValue`, each as `{ value, label, revenue, costs, net }`, with gaps filled with zeros.
2. **`nextWindowEnd(granularity, windowEnd, selected, count, firstValue, currentValue)`:** slides the chart window just enough to include `selected`. It stays between the first entry's period and the current period.
3. **`periodSummary(ledger, granularity, value)`:** for one period, returns:
   - revenue, costs and net
   - eggs sold and average price per egg
   - average harvest and average rejected
   - whether the period has any entries
4. **`lastSaleDefaults(sales)` and `lastPerTray(sales, size)`:**
   - the size of the most recently saved sale
   - the per-tray price of the most recent sale of a given size

   "Most recent" means by `createdAt`.
5. **`lastExpenseDefaults(expenses)` and `lastPerItem(expenses, item)`:** the same, for expenses.
6. **`activityEntries(ledger)`:** sales, expenses and harvests as one list of `{ kind, id, date, createdAt, title, subtitle, amount, status, record }`.
7. **`filterActivity(entries, { filter, query })` and `activityTotals(entries, filter)`:** filtering, search, and the totals line.
8. **`groupByDay(entries)`:** returns `[{ date, label, net, entries }]`, newest date first and the most recently saved first within a day. Each day's net covers the whole day.
9. **`unpaidSummary(sales)`:** returns `{ total, count }`.
10. **`comparisonRange(granularity, value, today)` and `netForRange(sales, expenses, from, to)`:**
    - `comparisonRange` gives the dates the change pill compares against, as `{ from, to, label }`.
      - A finished period gets the whole previous period.
      - The current period gets the same stretch of the previous one (rules in §7.1).
    - `netForRange` gives the net profit over any date range.

The tests should pin these edge cases:

- periods with no entries
- the window at both ends
- ISO weeks across a year boundary
- loss periods
- a pending sale never reaching revenue
- the comparable stretch: short months, 29 February, and the first day of a week, month or year

### Reused as they are

- **`periods.js`:** `stepPeriod`, `getPeriodKey`, `formatPeriodLabel`, `getPeriodDefaultValue`, `isInSelectedPeriod` and `formatSelectedPeriodLabel`.
- **The other data-layer files:**
  - `format.js`
  - `rows.js` (`breakdown`, `sameRows`)
  - `salePricing.js` (`saleTotal`, `salePrices`, `TRAY_SIZE`)
  - `useSalePricing.js`, `useLedger.js`, `api.js`
- **Replaced:** `periodSeries` replaces `aggregateByPeriod` and `PERIOD_LIMITS` for the chart. If nothing else uses them, remove them and their tests.

## 12. Files

- **Replaced:** `client/src/EggFarmDashboard.jsx` (1,624 lines). It splits into three groups; the builder picks the exact split:
  - **Screens:** Overview and Activity.
  - **Sheets:** Add/Edit, Entry details and Account.
  - **Components:**
    - the sheet, the segmented control, the list group and row
    - the kind tile and the amount
    - the profit chart and the breakdown list
    - the toast, the tab bar, the large title and the skeletons
- **Rewritten:**
  - **`client/src/index.css`:** the light and dark tokens.
  - **`client/src/LoginPage.jsx`.**
  - **`client/src/App.jsx`:** the shell and the loading skeleton.
  - **`client/src/components/MotionUI.jsx`:** keep whatever's still useful.
  - **`client/src/components/TrendChart.jsx`:** replaced by the SVG profit chart.
  - **`client/src/components/BrandMark.jsx`:** becomes the app icon.
  - **`client/src/lib/theme.js`:** rewritten or removed.
- **Removed:**
  - `recharts` and its lazy loader, `lib/charts.js`
  - `@fontsource-variable/bitter` and `@fontsource-variable/work-sans`, with their imports in `main.jsx`
- **Updated:**
  - `client/index.html` and `client/public/manifest.webmanifest`
  - the icons (D2)
  - `.claude/skills/run-eggfarm/`: the selectors in `smoke.mjs` and `SKILL.md`, plus a driver command that emulates dark mode
- **Untouched:**
  - `server/**`
  - `client/src/lib/api.js` and `client/src/lib/useLedger.js`
  - `client/public/sw.js`

## 13. How we'll check it

1. **Tests:** `npm test --prefix client` passes, existing and new tests alike.
2. **Lint and build:** `npm run lint --prefix client` and `npm run build --prefix client` both pass. Compare bundle sizes before and after; expect the new one to be smaller.
3. **Smoke test:** the updated smoke test passes against the mock API.
4. **Screenshots:** taken with the run-eggfarm driver at 390×844, 360×740 and 1280×800, in light and dark. They cover:
   - login
   - Overview, at the top and scrolled
   - the Add sheet for each type, with and without the keyboard area
   - Activity: all entries, Unpaid, and a search with no results
   - details for a paid sale, an unpaid sale and a harvest
   - the delete confirmation
   - an empty ledger, loading, and an error
5. **Impeccable's finish:**
   1. Run its browser detector on the built pages.
   2. Get a finish review from a fresh context. That's a subagent following impeccable's `degraded/finish-reviewer.md`, because the shipped reviewer agent isn't installed.
   3. Write `DESIGN.md` from what was built.
   4. Record how the icon PNGs were made.

## 14. Decisions

### Decided by the owner (4 December 2026)

- **D1. Activity order: by date, grouped by day.**
  - **Before:** the Records list was sorted by when each entry was saved. Commit 6467dcd chose that because same-day entries were showing up in random order.
  - **Decision:** newest date first, under day headers. Within each day, the most recently saved comes first, which keeps 6467dcd's fix.
  - **What changes:** an entry dated last week appears under last week, not at the top. The save toast names the date, so it doesn't feel lost.
  - **Not chosen:** keeping save-time order without day headers.
- **D2. A new app icon: yes.**
  - **Why:** the tan egg belongs to the retired look and would clash with the blue app on the home screen.
  - **Decision:** a white egg on brand blue, built as described in §8.

### My calls (say if you want any of them changed)

1. **Replace recharts with a small custom SVG chart.** The new chart needs tap-to-select, loss bars, keyboard support and a table view. Dropping the library also makes the app lighter.
2. **Drop the two web fonts** for the phone's own font. That's the convention, and it loads faster.
3. **Tile colour shows the kind of entry; the icon shows the category.** A colour per category failed the colour-blind check.
4. **Show the change from last period in pesos, not percent.** Percent breaks when the last period was a loss or zero.
5. **Month is the default period, and the Day chart shows 7 days.** Fourteen or more bars get too thin to tap on a phone.
6. **Size, item and price carry over** from the last entry.
7. **Paid is on by default.** Unpaid amounts are orange and labelled "Unpaid", and unpaid totals are all-time.
8. **Overview figures follow the selected period.** All-time profit stays as one row.
9. **Marking a sale paid takes two taps:** the row, then "Mark as paid", with the sale's details in view. Today it's one tap on the row.
10. **Back closes sheets,** and leaving a sheet with unsaved input asks first.
11. **Compare like with like.** While the current period is still in progress, the change pill compares it with the same stretch of the period before ("vs 1–4 Nov"), not the whole period. Otherwise most of each month would open on a misleading drop.
12. **The Sales filter's total splits paid and unpaid** ("₱14,700.00 paid · ₱2,100.00 unpaid"). Its parts then match the rows shown, and utang never reads as revenue.

## 15. Left to the builder

- The file and component split, and the names.
- How the chart's tick labels thin out, and any label formats not given above.
- Spring settings within the stated durations.
- Skeleton shapes.
- Copy for empty states, toasts and errors beyond what's given here, in the same plain, short voice and using the farm's units.
- Whether `aggregateByPeriod` and `PERIOD_LIMITS` stay. Remove them, with their tests, if nothing uses them.
- The status-bar meta tags for iOS standalone mode.
- Conflicts with impeccable's craft floor, which is read before any UI edit. If it contradicts a detail here, the craft floor wins; note the change for DESIGN.md.
