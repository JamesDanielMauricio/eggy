# Market colours redesign: design

Date: 2026-12-22. Replaces the look described in `2026-12-08-maya-style-redesign-design.md` and in `DESIGN.md`. Product truth stays in `PRODUCT.md`, which this work also updates (section 8).

![The eight key screens](2026-12-22-market-colours-screens.png)

The picture is a drawing at real phone size (390×844) with sample figures, not the farm's. Where the picture and this text disagree, the text wins.

*My call* marks a decision I made that the owner hasn't seen in words yet.

## 1. Intent

The owner asked for "a full redesign, a better and beginner friendly but still looks modern", made with the impeccable design skill, with one hard rule: **"Don't break anything and make no mistake."**

What makes today's app hard for a newcomer:

- Home shows a bare number under four tabs. You have to know what "Net profit · December 2026" means.
- Eight small icons and a floating + offer several ways to do the same thing.
- The sale form uses "XS S M L XL" and "Loose pcs", never says that one price is enough, and keeps Save as small text in the top corner.
- In Activity, a sale is titled "Jumbo", which is a size, not something that happened.

Assumption, since the owner didn't name a particular beginner: it's **anyone opening the app for the first time**, whether they check the numbers or record the day's entries.

## 2. Goals, non-goals, anti-goals

**Goals**

1. Home says the result in a sentence: "You made ₱53,344.67 profit this month."
2. There is one obvious way to record each thing: three big labelled buttons.
3. Forms read top to bottom and end in one big Save button that is always in view.
4. Every record is titled by what happened: "Sold 9 trays of Jumbo".
5. Empty screens say what will appear and how to start.
6. It looks like the "Market colours" drawing the owner chose out of three.

**Non-goals**

- No new features, and none removed. Per tray / per egg / total pricing, utang, the chart that picks the period, the table view, search, filters, edit, delete, Back closing sheets, dark mode, large text and offline all behave as they do today.
- No change to the API, the server, the database or any calculation. "Eggs sold", for one, still counts paid sales only.
- No new npm packages.
- No new app icon.

**Anti-goals (a failure even if it works)**

- A newcomer still has to ask what a word or an icon means.
- Colour is the only thing telling a sale from an expense, or paid from unpaid.
- Text or controls fall below WCAG 2.2 AA in either theme.
- A smoke-test check is loosened just because it failed. Section 9 lists the only ones allowed to change.

## 3. Constraints carried over

- React 19, Vite 8, Tailwind 4, `motion`, `lucide-react`. Colours are CSS variables in `client/src/index.css`, with a dark block under `prefers-color-scheme: dark`. Components use the utilities and never ask which theme is on.
- Text in rem, inputs at least 16px, tap targets at least 44px (the filter pills on Records stay 36px, as today), layouts hold at 200% text and at 320px wide, reduced motion honoured.
- All history changes go through `appHistory`. The fixed bars stay portals into `<body>`. `#root { overflow-x: clip }`, the scroll padding that keeps keyboard focus clear of the bars, and focus moving to a sheet's title all stay.
- The page is one column up to 640px from 768px, and Home splits into two columns from 1100px (68.75rem), with the left one sticky.
- Comments explain why, in plain words. The owner is learning from this code.
- **Never run anything in `server/`**: its `.env` points at the live database. Use the mock API in `.claude/skills/run-eggfarm/`.
- **Never push or merge to `main` without the owner's say-so**: pushing `main` deploys the live app. The work happens on the branch `market-colours`.

## 4. Approaches

**How it looks.** The owner chose from three drawings: "Wall calendar", **"Market colours"** (chosen) and "The usual" money-app look.

**How it's built** (*my call*; both earlier redesigns were built this way):

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Rebuild the screens in place on the existing logic** | Changes the components, styles and wording. Data loading, saving, history and pricing code stay untouched, so the hard-won behaviour can't regress by being rewritten. | **Chosen** |
| B. Build a second set of screens beside the old ones, then swap | Easy to compare, but every fix is made twice and the swap is one big risky step. | Rejected |
| C. Only change colours and font | Smallest change, but the parts that confuse a beginner are the structure and the words. | Rejected |

Impeccable is followed by hand from a clone of its repo (skill v4.13.16), as before. Its launcher isn't run, because it downloads and runs a program.

## 5. Direction contract (development only: never copy into source, comments or anything shipped)

- **THESIS.** The farm's ledger as a market stall: each kind of record has its own bright colour, and the result is said out loud in a sentence. It refuses the quiet grey money-app dashboard.
- **OWN-WORLD.** White page, warm light-grey cards, near-black ink. Green for sales, coral for expenses, yellow for harvests, pink for utang, always as solid fills under black content. Nunito, heavy. Round shapes, no shadows on the page.
- **STORY.** Open the app, read one sentence, press the colour of what just happened, press Save.
- **FIRST VIEWPORT** (390×844): title and account; Day/Week/Month/Year; ‹ December 2026 ›; the sentence; the change; paid sales and expenses; three Record buttons; the utang row; the top of the chart; the bottom bar.
- **SIGNATURE MOVE.** The colour of a kind follows it everywhere: Record button, the switch and Save button in its form, its tile in every list.
- **FORM.** Seed: none (unavailable). Look picked by the owner from three hand-made drawings.
- **FINISH.** This build ends with the finish review, its verdict and a rewritten `DESIGN.md`.

## 6. The look

### 6.1 Colour rules

1. **Kind = colour.** Green, coral, yellow and pink only ever mean sale, expense, harvest and utang. One exception: the account circle is yellow, as in the drawing. They are fills with near-black content on top, never text or thin lines, because on white they measure only 1.5 to 2.6:1.
2. **Chosen = ink.** The chosen period, filter, size and item are a near-black pill with white text (reversed in dark), and heavier type. The one exception is the Sale / Expense / Harvest switch, where the chosen one wears its kind's colour.
3. **Tappable text is ink too**, at weight 800 with an icon or a clear button position. Green text now only means money in.
4. **Colour never works alone.** The words always say the same thing.

### 6.2 Palette (`client/src/index.css`)

Contrast was calculated for every pair below. The builder re-checks any pair not listed.

| Token | Light | Dark | Job |
|---|---|---|---|
| `--bg` | #FFFFFF | #121211 | Page, and the dark `theme-color` |
| `--surface` | #F4F3F0 | #1F1E1C | Cards, lists, unchosen pills on the page |
| `--surface-raised` | #F4F3F0 | #292724 | The same inside sheets, the alert, the chart's popover |
| `--sheet` | #FFFFFF | #1A1917 | A sheet's ground |
| `--fill` | #E8E6E1 | #33312D | Pressed rows, stepper buttons, the date pill, the chart's chosen column |
| `--separator` | #E2DFD8 | #38352F | Hairlines (decoration only) |
| `--label` | #191919 | #F7F5F0 | Text, and the ink fill of chosen pills and ink buttons |
| `--on-ink` (new) | #FFFFFF | #191919 | Text on an ink fill (17.6 / 16.1:1) |
| `--label-2` | #5B5B5B (6.1 on a card) | #ACA89F (6.3 on raised) | Secondary text, hints, placeholders |
| `--tint` | = `--label` | = `--label` | Tappable text, focus ring, caret |
| `--sale` (new) | #36D98A | same | Sale fills (black on it: 9.6:1) |
| `--expense` (new) | #FF7A5C | same | Expense fills (6.9:1) |
| `--harvest` (new) | #FFC93D | same | Harvest fills (11.5:1) |
| `--utang` (new) | #FFB3D0 | same | The "Unpaid" tag (10.6:1) |
| `--utang-row` (new) | #FFE4EF | #3B1B29 | The unpaid row on Home |
| `--on-kind` (new) | #191919 | #191919 | Text and icons on the four fills above |
| `--positive` | #0B713D (5.50 on a card, 4.89 on a pressed row) | #4ADE97 | Money in, "Paid", the switch when on |
| `--pending` | #A0124E (6.5 on its row) | #FFB3D0 | The clock on the unpaid row |
| `--destructive` | #C4001A (5.6) | #FF8A80 | Delete, Discard, errors |
| `--up-bg` / `--up-text` (new) | #D9F7E7 / #0B5A31 (7.3) | #12351F / #8CEBB8 (9.5) | The change line when things got better |
| `--chart-profit` | #138A4C (4.0) | #36D98A | Profit bars, sales-by-size bars |
| `--chart-loss` | #D62F55 (4.3) | #FF6B8A | Loss bars (they also hang below the zero line) |
| `--chart-costs` | #C8452B (4.4) | #FF7A5C | Expenses-by-type bars |
| `--chart-zero` | #7F7B73 | #8A867D | The zero line |

`--chart-grid` becomes `--separator`'s value. `--label-3`, `--accent`, `--on-accent`, `--badge` and `--thumb` go once nothing reads them. The focus ring is ink. Inside an ink-filled control it is `--on-ink`, and inside a kind-filled one `--on-kind`, so it always shows.

### 6.3 Lettering

**Nunito**, one variable font, self-hosted.

- Two files from Google Fonts go in `client/src/assets/fonts/`: `nunito-latin.woff2` (39 KB) and `nunito-latin-ext.woff2` (36 KB), with the licence, `OFL.txt`, beside them. The second file is needed because ₱ lives in it. The system font stays as the fallback.
- `font-display: swap`, and both files are preloaded from `index.html`, so the first paint seldom shows the fallback. Vite must give them hashed names, so the service worker keeps them offline like the app's own code. Check that in the built `dist/`.
- Nunito's digits are all the same width (measured at weights 600 and 900), so columns of money line up.
- `HeroAmount` measures text once to pick a size that fits. That must run again when the font arrives, or the figure keeps a size worked out for the fallback font. Its `ResizeObserver` won't notice, because the box doesn't change size.

| Text style | Size / line | Weight |
|---|---|---|
| Large title | 30 / 36 | 900 |
| Hero figure | 54, then 44, then 36, then shrinking to fit; cents at 0.55em | 900 |
| Sentence around it | 21 / 27 | 700 |
| Section heading, period name | 20 / 26 | 900 |
| Sheet title, buttons | 17–18 / 22 | 900 |
| Body, form rows, inputs | 17 / 22 | 600 |
| Record title | 16 / 21 | 800 |
| Secondary | 14–15 / 19–20 | 600 |
| Small labels, bottom bar | 13 / 18 | 700 (900 when current) |

Sizes are written in rem. Section headings are in sentence case and ink; the small grey capitals go. Controls whose chosen label is heavier keep today's trick of reserving the heavy width, so a new choice moves nothing.

### 6.4 Shape

Page padding 20px; sheets keep 16px. Radii: cards and lists 20, Record buttons 22, stat boxes 16, big buttons 18, a sheet's top corners 24, pills fully round. No nested cards and no shadows on the page. Sheets, toasts and the popover keep theirs.

## 7. The screens

### 7.1 Home

The title and the tab both say **Home** (the title was "Overview"). Top to bottom on a phone:

1. **Title row:** "Home" and the account button (yellow circle, same behaviour).
2. **Period control:** Day · Week · Month · Year as one pill-shaped switch, at least 44px tall (36px today). Choosing one still lands on the current period.
3. **Period stepper:** ‹, the period's name, ›. These are the chart's two arrow buttons, moved here because they change everything on the screen, not just the chart. They keep today's end-of-range behaviour (`aria-disabled`, focus kept, 30% opacity). Their spoken names become "Previous month" / "Next month" (day, week, year).
4. **The sentence** (7.2), with the big figure inside it.
5. **The change line** (7.3).
6. **Paid sales** and **Expenses:** two boxes, to read only.
7. **Record a sale / Record an expense / Record a harvest:** three buttons at least 100px tall, icon above label, 8px apart. Each opens the record sheet on its kind. When three don't fit side by side (large text), they stack as full-width rows with the icon beside the label.
8. **Unpaid row** (pink), only when something is unpaid: "1 sale not paid yet (utang)", the total, ›. It opens Records on Unpaid. It covers all time, as today.
9. **Profit chart** (7.4), then **Details**, **Sales by size**, **Expenses by type** and **Latest records** with "See all".

Details lists, in order: Eggs harvested (rejected under it), Average harvest (average rejected under it), Eggs sold (trays under it), Average price per egg, All-time profit. "Eggs harvested" is new here, because its tab is gone. "Unpaid (utang)" leaves the list, because the pink row now does its job.

The four tabs over the number and the eight-icon grid go. Everything they led to is still there:

| Was | Now |
|---|---|
| Profit / Sales / Costs tabs | The sentence and the two boxes |
| Sales tab: eggs sold, price per egg | Details |
| Costs tab: "Most on Feeds" | Expenses by type, whose first row is the largest |
| Harvest tab | Details: Eggs harvested, Average harvest |
| Sale / Expense / Harvest icons, floating + | The three Record buttons, and Record on the Records screen |
| Unpaid icon | The pink row, and the Unpaid filter |
| Sales / Expenses / Harvests / All icons | The filters at the top of Records |

**On wide screens** the period control moves up into the title row, as today. The left column holds items 3 to 9's chart and stays sticky; the right column holds the lists.

**The loading skeleton** follows the new layout, including two tabs in the bottom bar.

### 7.2 The sentence

A new pure function in `client/src/lib/summary.js`, tested without a browser. It judges in centavos, so −₱0.001 counts as zero.

| Net for the period | Sentence |
|---|---|
| Zero or more | You made **₱53,344.67** profit this month. |
| Below zero | You lost **₱7,080.00** this month. |

- The figure has no minus sign, because "lost" says it.
- The ending comes from `periodPhrase()`: "today", "yesterday", "on Wed, Dec 2", "this week", "in the week of Nov 23", "in November 2026", "in 2025". One change to it: the current month and year read "this month" and "this year", as the current day and week already do. The lists' empty lines use the same function and change with it.
- The words around the figure share one size, and the whole thing is one paragraph, read out as one sentence. The change line follows it as a paragraph of its own.
- The figure still rolls for 0.3s between periods. It never rolls between a profit and a loss, since the in-between numbers would mean nothing. That reuses `HeroAmount`'s existing rule for a change of meaning. Its egg-count mode goes.

### 7.3 The change line

It compares the same stretch as today (`comparisonRange()`'s dates don't change); only the words do.

| Case | Words | Arrow | Colour |
|---|---|---|---|
| Not a loss, and higher | ₱4,611.85 more than … | up | green |
| Not a loss, and lower | ₱4,611.85 less than … | down | neutral |
| A loss, but better than before | ₱2,000.00 better than … | up | green |
| A loss, and worse than before | ₱11,712.18 worse than … | down | neutral |
| No difference | Same as … | none | neutral |
| No sales or expenses to compare with | No sales or expenses … | none | neutral |
| The ledger is empty | Nothing recorded yet. Start with a button below. | none | neutral |

"Better / worse" is there because "₱2,000 more" beside "You lost" would read as losing more.

| Looking at | The "…" |
|---|---|
| Today | yesterday |
| This week / month / year, part-way | at this point last week / month / year |
| The same, once the stretch is all of the last one | last week / month / year |
| An earlier day, week | the day before, the week before |
| An earlier month, year | in October (with the year if it differs from the selected period's), in 2025 |

After "No sales or expenses", "at this point" becomes "by this point". The words are now plain enough to be read out as they are, so the separate spoken version goes. With large text the line wraps, keeps 16px corners, and the arrow stays beside its first line.

### 7.4 The chart

Same data, same bars-as-buttons, same keys, same table view. Changes:

- Bars up to 40px wide with 8px top corners, and a 2px zero line. The chosen column keeps its band.
- Day and month labels show three letters ("Oct", "Mon") when every column is at least 28px wide, and one letter otherwise, as now. Twelve months on a phone stay at one letter.
- "Revenue", "Costs" and "Net" become **Paid sales**, **Expenses** and **Profit** in the table and the popover.
- With an empty ledger the card shrinks to its title and one sentence, as drawn: "Your profit shows up here as bars, one for each month, after your first sale or expense." (day, week, year to match). There is no blank plot, no single empty bar and no Table button, since there is nothing in them yet (*my call, after the builder check*). One entry of any kind brings the full card back.

### 7.5 Records

"Activity" becomes **Records** on the tab, the title and the search field's spoken name. The address stays `#activity`, and so do the file and function names. Nobody sees them in the installed app, and the Back-button logic depends on that address (*my call*; a comment says so).

- **A "Record" button in the title row** (*my call*). Today's + works on both screens, so dropping it entirely would have taken recording away from this one. It's an ink pill with a + icon, and opens the record sheet on Sale, as the + does.
- Search and the five filters work as they do now.
- Day headers keep their text ("Sunday, December 20") and the day's total, now 16px and heavy instead of small grey capitals.
- Each row has a 40px round tile in its kind's colour, a title, one line under it and the amount:

| Kind | Title | Under it | Amount |
|---|---|---|---|
| Sale | Sold 9 trays of Jumbo | the note, if any | +₱2,385.00 in green |
| Unpaid sale | Sold 6 trays of Medium | the note, if any | ₱1,815.00 in ink, with a pink "Unpaid" tag |
| Expense | Bought feeds / Bought fly traps / Bought medicines/vitamins / Other expense | 6 × ₱1,580.00 · note | −₱9,480.00 |
| Harvest | Harvested 1,041 eggs | 1,033 good · 8 rejected | 1,041 eggs |

- Titles wrap to a second line instead of being cut off; the line under them stays on one line with "…".
- **"pcs" stays wherever a quantity is written out** ("17 trays + 10 pcs"), as drawn: it's the farm's own word and it's short (*my call, after the builder check*). "Loose eggs" is for the form's fields, where a newcomer has to know what to type. `formatTrays()` doesn't change.
- **Search must keep finding everything it finds today.** The titles change, so each entry also carries its stored size or item name, and "harvest", for the search to look in. "Others", "Fly Trap" and "10 trays" must all still match.

### 7.6 Recording and editing

The sheet opens as today: focus on its title, history entry, drag to close, discard question, one height for all three kinds. From top to bottom:

1. Top bar: Cancel, and the title **Record a sale** / **Record an expense** / **Record a harvest**. Save leaves the top bar.
2. The Sale / Expense / Harvest switch, the chosen one in its colour.
3. The fields (below).
4. A pinned bottom bar with one full-width button in the kind's colour: **Save sale** / **Save expense** / **Save harvest**. When editing: **Save changes**.

`Sheet` gets a `footer` slot for this, outside the scrolling part, so it can't cover a focused field. While saving, the button shows the spinner and "Saving…" and ignores presses, as `BarButton` does now. When less than 360px of height is visible (a phone on its side with the keyboard up), the button isn't pinned. It scrolls with the form instead, so there is still room for the fields.

**Sale form**

- **Egg size:** all seven full names as wrapping pills, 44px tall. With 12px side padding they take two rows at 390px.
- **How many:** Trays (stepper) and **Loose eggs** (was "Loose pcs"), then "= 270 eggs".
- **Price:** "Fill in any one. The other two are worked out." Then Per tray, Per egg and Total, linked as today.
- **Paid** switch, always with a line under it:
  - on: "Turn this off if they'll pay later (utang)."
  - off: "Saved as utang. It's added to your profit once you mark it paid."
- **Date** and **Note**.

At 390×844, everything down to the Paid switch and the Save button are in view without scrolling. Date and Note are a short scroll down. Date starts on today and Note is optional, so a typical sale needs neither. **This is a trade-off:** today the whole form fits, using the short size names and the small Save.

**Expense form:** Item as pills with full names (Feeds, Fly Trap, Medicines/Vitamins, Others), Quantity, Price ("Fill in either one. The other is worked out."), Date, Note.

**Harvest form:** "Harvested" and "Rejected" groups, each with Trays and Loose eggs, the good-eggs line, Date. The spoken names are "Trays harvested", "Loose eggs harvested" and so on, so the four fields can be told apart.

`SIZE_SHORT` and `ITEM_SHORT` go, since nothing uses short names any more.

**Error messages** name the fix. The rules behind them don't change.

| Now | Becomes |
|---|---|
| Enter a quantity greater than 0 (trays and/or pcs). | Enter the trays or loose eggs you sold, in whole numbers. |
| Enter a valid price of 0 or more. (sale) | Enter a price: per tray, per egg or the total. |
| Enter a valid sale total. | Enter the total as a number, like 2385. |
| Enter a whole-number quantity greater than 0. | Enter how many you bought, in whole numbers. |
| Enter a valid price of 0 or more. (expense) | Enter a price: per item or the total. |
| Enter a valid number of trays/pcs harvested (0 or more). | Enter the eggs harvested in whole numbers. |
| Enter a valid number of trays/pcs rejected (0 or more). | Enter the eggs rejected in whole numbers. |
| Rejected eggs cannot exceed harvested eggs. | Rejected eggs can't be more than the eggs harvested. |
| Select a date. | Choose a date. |

### 7.7 A record's details

Same facts, same actions. The tile wears its kind's colour. The record's title ("Sold 6 trays of Medium") sits between the tile and the amount, so the sheet opens with the words that were tapped. "Paid" stays green with its tick; "Unpaid · utang" becomes the pink tag.

For an unpaid sale, **Mark as paid** becomes a full-width green button under the amount, since it's the main thing to do there. Edit and Delete stay rows at the bottom, now with a pencil and a bin icon.

### 7.8 Empty screens

| Where | Says | Offers |
|---|---|---|
| Home, empty ledger | "Nothing recorded yet. Start with a button below." | the three Record buttons just under it |
| Latest records, empty ledger | "Your newest records show up here." | |
| Records, empty ledger | **No records yet.** "Sales, expenses and harvests you record show up here, newest first." | the same three Record buttons |
| Records, no sales / expenses / harvests | "No sales yet. Record one and it shows up here." (and so on) | a button for that kind |
| Records, nothing unpaid | "Nothing unpaid. Every sale is settled." | |
| Search with no match | as today | Clear search |
| Sales by size, Expenses by type | "No paid sales this month", "No expenses this month" | |

"No sales …" under Sales by size becomes "No paid sales …" because that list counts paid sales only, so the old line was wrong in a month of utang.

### 7.9 Everything else

- **Bottom bar:** Home and Records, flat, 4rem tall, no raised button. The space reserved for the + (`--tab-bar-overhang`) goes, and the page padding, scroll padding, toast position and skeleton all follow from the CSS variables. The current tab is ink and heavy.
- **Icons:** lucide throughout. Home gets a house instead of a wallet, and the expense icon becomes the plain receipt (`ReceiptText`), because the one in the drawing has a dollar sign (*my call*).
- **Sign-in, the load error, banners, toasts, questions, the account sheet:** new colours, font and shapes. Sign in and Retry become ink buttons. Words and behaviour stay.
- **One word per thing:** "expense" everywhere (the drawing said "Costs"), "paid sales" instead of "revenue", "profit" instead of "net" (*my call*). Code names stay.
- `index.html`: the dark `theme-color` becomes #121211. The manifest doesn't change, so the service worker's cache name doesn't either.

## 8. Documents

- `PRODUCT.md`: the visual direction becomes Market colours, and the quality bar drops "system font", the balance card and "their conventions are the template". A principle is added: someone new can read Home and record a sale without help. "Needs no scrolling" becomes "a typical sale needs no scrolling". It also lists recharts, which the app no longer uses; that word goes.
- `DESIGN.md`: rewritten at the end from what was built, in impeccable's `reference/document.md` format.
- `.claude/skills/run-eggfarm/SKILL.md`: its `text=Activity` example becomes `text=Records`.

## 9. How we'll know nothing broke

Before any change: 90 of 90 unit tests pass and the smoke test passes with no console errors.

**Unit tests.** Written first for the sentence, the change line, the record titles and the search. The tests for pricing, periods, history, series and rows must pass untouched. Tests change only where this document changes the words, or removes something: the tabs, the short names, the spoken change line.

**Smoke test** (`smoke.mjs`), re-run after each stage. A check may change only for one of these reasons:

1. **It names something that moved or was reworded:** Overview → Home, Activity → Records, + → a Record button, New sale → Record a sale, Loose pcs → Loose eggs, the arrows' names, error messages, colours, font weights, the hero's size and the period control's height. The check stays as strict.
2. **What it tested is gone:** the four metric tabs, the icon grid, the Unpaid row in Details, and the empty ledger's single blank bar. The first three are each replaced by a check that the new home (the table in 7.1) shows the same figure or opens the same filter; the last by a check for the empty card's sentence.
3. **Two limits this design really moves:**
   - "the whole sale form fits without scrolling" → everything down to Paid, and Save, are in view without scrolling at 390×844.
   - "a row is at most 80px tall" → 90px, since titles can take two lines.

The two race checks (a sheet reopened the instant it closed, and + tapped just after the Overview tab) must survive, using the Record button on Records.

New checks: the sentence in profit, loss and zero; each Record button opens its kind; Save stays in view while the form scrolls, and un-pins on a very short screen; every row title matches its record; Nunito really loads, ₱ included; no page is wider than the screen at 320px or at 200% text.

**By eye:** every screen at 390×844, 360, 320 and 1280×800, in light and dark, plus 200% text on a phone.

**Impeccable's own checks:** its detector run on the built pages, then its finish review by a fresh reviewer that didn't build it. Findings are fixed or answered.

**Shipping:** the branch stays local. The owner looks at it running first, then decides whether to merge and push.

## 10. Left to the builder

- Exact spacing on the 4px grid, and the width at which the Record buttons stack.
- How the wrapping pills share code with `Segmented`, and whether the footer button extends `BarButton`.
- Whether the compact title bar keeps its blur or becomes solid like the bottom bar.
- Motion: today's durations and reduced-motion handling stay; nothing new is needed.
- The order of the work, as long as the app runs and its tests pass at the end of every stage.
