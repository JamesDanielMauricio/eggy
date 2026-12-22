---
name: "Egg Farm Ledger"
description: "The farm's books in market colours: one plain sentence about the money, and one bright button for each thing that can happen."
colors:
  bg: "#FFFFFF"
  bg-dark: "#121211"
  surface: "#F4F3F0"
  surface-dark: "#1F1E1C"
  surface-raised: "#F4F3F0"
  surface-raised-dark: "#292724"
  sheet: "#FFFFFF"
  sheet-dark: "#1A1917"
  fill: "#E8E6E1"
  fill-dark: "#33312D"
  separator: "#E2DFD8"
  separator-dark: "#38352F"
  label: "#191919"
  label-dark: "#F7F5F0"
  on-ink: "#FFFFFF"
  on-ink-dark: "#191919"
  label-2: "#5B5B5B"
  label-2-dark: "#ACA89F"
  tint: "#191919"
  tint-dark: "#F7F5F0"
  sale: "#36D98A"
  expense: "#FF7A5C"
  harvest: "#FFC93D"
  utang: "#FFB3D0"
  on-kind: "#191919"
  utang-row: "#FFE4EF"
  utang-row-dark: "#3B1B29"
  pending: "#A0124E"
  pending-dark: "#FFB3D0"
  positive: "#0B713D"
  positive-dark: "#4ADE97"
  destructive: "#C4001A"
  destructive-dark: "#FF8A80"
  up-bg: "#D9F7E7"
  up-bg-dark: "#12351F"
  up-text: "#0B5A31"
  up-text-dark: "#8CEBB8"
  chart-profit: "#138A4C"
  chart-profit-dark: "#36D98A"
  chart-loss: "#D62F55"
  chart-loss-dark: "#FF6B8A"
  chart-costs: "#C8452B"
  chart-costs-dark: "#FF7A5C"
  chart-grid: "#E2DFD8"
  chart-grid-dark: "#38352F"
  chart-zero: "#7F7B73"
  chart-zero-dark: "#8A867D"
typography:
  large-title:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 900
    lineHeight: "2.25rem"
  hero:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.375rem"
    fontWeight: 900
    lineHeight: 1.1
    fontFeature: "pnum"
  sentence:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: "1.6875rem"
  sheet-amount:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 900
    lineHeight: "2.125rem"
  title3:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 900
    lineHeight: "1.625rem"
  headline:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 900
    lineHeight: "1.375rem"
  body:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: "1.375rem"
  record:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 800
    lineHeight: "1.3125rem"
  subhead:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: "1.25rem"
  footnote:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: "1.1875rem"
  small:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: "1.125rem"
rounded:
  md: "0.375rem"
  lg: "0.5rem"
  xl: "0.75rem"
  box: "1rem"
  button: "1.125rem"
  card: "1.25rem"
  record: "1.375rem"
  sheet: "1.5rem"
  full: "9999px"
spacing:
  grid: "4px"
  record-gap: "8px"
  stack-gap: "12px"
  sheet-margin: "16px"
  margin: "20px"
  block-gap: "24px"
components:
  record-button-sale:
    backgroundColor: "{colors.sale}"
    textColor: "{colors.on-kind}"
    rounded: "{rounded.record}"
    height: "6.5rem"
  record-button-expense:
    backgroundColor: "{colors.expense}"
    textColor: "{colors.on-kind}"
    rounded: "{rounded.record}"
    height: "6.5rem"
  record-button-harvest:
    backgroundColor: "{colors.harvest}"
    textColor: "{colors.on-kind}"
    rounded: "{rounded.record}"
    height: "6.5rem"
  save-button:
    backgroundColor: "{colors.sale}"
    textColor: "{colors.on-kind}"
    typography: "{typography.headline}"
    rounded: "{rounded.button}"
    height: "3.375rem"
  ink-button:
    backgroundColor: "{colors.label}"
    textColor: "{colors.on-ink}"
    typography: "{typography.headline}"
    rounded: "{rounded.button}"
    height: "50px"
  record-entry:
    backgroundColor: "{colors.label}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.full}"
    height: "2.75rem"
  hero-amount:
    textColor: "{colors.label}"
    typography: "{typography.hero}"
  change-line:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.label}"
    typography: "{typography.footnote}"
    rounded: "{rounded.box}"
    padding: "6px 12px"
  change-line-up:
    backgroundColor: "{colors.up-bg}"
    textColor: "{colors.up-text}"
  stat-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.label}"
    rounded: "{rounded.box}"
    padding: "10px 14px"
  unpaid-row:
    backgroundColor: "{colors.utang-row}"
    textColor: "{colors.label}"
    typography: "{typography.subhead}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  unpaid-tag:
    backgroundColor: "{colors.utang}"
    textColor: "{colors.on-kind}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
  switch-choice-selected:
    backgroundColor: "{colors.label}"
    textColor: "{colors.on-ink}"
    typography: "{typography.subhead}"
    rounded: "{rounded.full}"
  pill:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.label}"
    typography: "{typography.subhead}"
    rounded: "{rounded.full}"
    height: "2.75rem"
  pill-selected:
    backgroundColor: "{colors.label}"
    textColor: "{colors.on-ink}"
  filter-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.label}"
    typography: "{typography.subhead}"
    rounded: "{rounded.full}"
    height: "2.25rem"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "16px"
  search-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.label}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    height: "2.75rem"
  toast:
    backgroundColor: "{colors.label}"
    textColor: "{colors.on-ink}"
    typography: "{typography.subhead}"
    rounded: "24px"
    padding: "10px 16px"
---

# Design System: Egg Farm Ledger

## Overview

**Creative North Star: "Market Colours"**

The ledger looks like a palengke stall: a clean white table with bright things on it, each easy to name from across the aisle. Sales are green, expenses are coral, harvests are yellow and money still owed (utang) is pink. Everything around them is quiet, warm grey and near-black, so the colours always mean something.

It's made for someone opening the app for the first time. Home says how the farm is doing in a sentence ("You made ₱53,344.67 profit this month."), and under it are three big buttons that say what they do ("Record a sale"). A record is titled by what happened ("Sold 9 trays of Jumbo"), and every form ends in one big button named for what it saves.

The owner chose this look over two others in December 2026. It replaces a quiet black-and-mint money-app style with four tabs over a big number, a grid of eight icons and a floating +.

**Key Characteristics:**
- A white page (near-black in dark mode) with warm grey cards, flat, without shadows.
- Four bright colours, each with one meaning, always solid fills under near-black content.
- Near-black "ink" for text, chosen pills and the buttons that aren't about one kind of record.
- Nunito throughout, set heavy: 600 for reading, 900 for what matters.
- Round shapes: 20px cards, 22px Record buttons, full pills.
- Plain words before symbols: a sentence, not a metric; "Record a sale", not +.

## Colors

Warm neutrals and ink, with one bright colour for each kind of record.

Every colour is a CSS custom property in `client/src/index.css`, with its light value on `:root` and, where it differs, a dark value under `prefers-color-scheme: dark`. In the frontmatter a key is the property's name, and a `-dark` key is its dark value. Components use the utilities (`bg-surface`, `text-label-2`) and never ask which theme is on. `client/test/palette.test.js` reads the file and fails if a pair of colours gets too close.

### Primary: the four kinds
Fills only, the same in both themes, always under `on-kind` (#191919).
- **Sale Green** (`sale`): Record a sale, the sale choice in the form's switch, Save sale, Mark as paid, sale tiles. 9.6:1 under its text.
- **Expense Coral** (`expense`): the same places for expenses. 6.9:1.
- **Harvest Yellow** (`harvest`): the same places for harvests, and the account initial. 11.4:1.
- **Utang Pink** (`utang`): the "Unpaid" tag. 10.6:1. Its pale sibling `utang-row` is the ground of the unpaid row on Home, whose clock is drawn in `pending`.

### Secondary: money and results
- **Money-in Green** (`positive`): amounts received, "Paid", a day's net when it's a gain, and the switch when it's on. 5.5:1 on a card, 4.9:1 on a pressed row.
- **Better Green** (`up-bg`, `up-text`): the line under Home's sentence, only when things got better.
- **Alarm Red** (`destructive`): Delete, Log out, Discard and errors.
- **Chart colours** (`chart-profit`, `chart-loss`, `chart-costs`): deeper than the fills in light mode, because a bar has to stand out 3:1 from its card on its own. In dark mode profit and costs are the bright fills themselves.

### Neutral
- **Page** (`bg`), **Card** (`surface`), **Sheet** (`sheet`) and **Raised** (`surface-raised`, the groups inside sheets, the question box and the chart's popover). In light mode Card and Raised are the same grey; in dark mode Raised is a step lighter, so a sheet's groups keep an edge.
- **Fill** (`fill`): pressed rows, the stepper's circles, the date pill, breakdown tracks, the chart's chosen column, skeleton blocks.
- **Hairline** (`separator`): the 0.5px lines between rows and beside the bars. Decoration only (1.2:1), never the sole sign of anything.
- **Ink** (`label`): text, and the fill of the chosen pill, Sign in, Retry, Record and the toast, whose text is `on-ink` (17.6:1). In dark mode the ink turns light and its text dark. `tint`, for tappable text, the focus ring and the caret, is the ink too.
- **Grey** (`label-2`): secondary text, hints, placeholders, tick labels, the unchosen tab, the scrollbar thumb. 6.1:1 on a card.

### Named Rules
**The One Meaning Rule.** Green, coral, yellow and pink mean sale, expense, harvest and utang, everywhere they appear. A button that isn't about one kind is ink. (The account initial is the one yellow that isn't a harvest.)

**The Fill Rule.** The four bright colours are only ever fills under `on-kind`. As text or thin lines on white they measure 1.5:1 to 2.6:1. A coloured word uses `positive`, `pending` or `destructive`; a bar uses a chart colour.

**The Never Alone Rule.** Every colour comes with a word, an icon or a sign that says the same thing: a tile has its own icon, an unpaid sale its tag, a gain its arrow and "more than", a chosen pill its heavier label.

## Typography

**Font:** Nunito, one variable font for everything, with the phone's own fonts behind it for emoji and for the moment before it arrives.

**Character:** Round and sturdy, a little like a hand-painted price board, and heavy enough to read in the sun. It's kept in the app as two files (`client/src/assets/fonts/`, with its licence): everyday letters, and the rarer characters, which is where the ₱ lives. Both are preloaded, work offline, and are never fetched from Google.

### Hierarchy
Sizes are at the default text size; all are set in rem, and each `text-<name>` utility carries its own line height and weight.
- **Hero** (900, 54px, line height 1.1): the figure in Home's sentence and nothing else. It steps down to 44px, then 36px, then shrinks to fit, so it never wraps or clips. Cents are 55% size on the same baseline. Proportional figures.
- **Large title** (900, 30/36): the screen's name.
- **Sheet amount** (900, 28/34): the amount at the top of a record's details.
- **Sentence** (700, 21/27): the words around the hero figure.
- **Title 3** (900, 20/26): section headings, the period's name, a record's title in its details.
- **Headline** (900, 17/22): sheet titles, big buttons, the stat boxes' amounts.
- **Body** (600, 17/22): rows, inputs, text buttons. No input is smaller than 16px, because phones zoom in on one that is. A sentence that can wrap (Records' empty screens) takes 24px lines.
- **Record** (800, 16/21): a record's title and amount; at 900, a form section's title and a day's header. The Record buttons use 16px at 900 with 1.2 lines.
- **Subhead** (600, 15/20): choices in switches and pills, the unpaid row, banners, toasts.
- **Footnote** (600, 14/19): the change line, hints and notes in forms, the line under a record's title, field errors.
- **Small** (700, 13/18): the bottom bar, tags, the stat boxes' labels, the chart's table.
- **Chart text** (700, 13px fixed): tick and period labels, 900 on the chosen period. It's inside a drawing with a fixed height, so it doesn't scale; the table view does.

### Named Rules
**The Heavier Choice Rule.** A chosen label goes from 700 to 900. Every label is laid out at its heavy width through an invisible copy (`ChoiceLabel` in `Segmented.jsx`), so choosing moves nothing.

**The Sentence Case Rule.** Headings, buttons and labels are in sentence case and ink. No small grey capitals, and no small label above a heading or the big figure.

**The Aligned Money Rule.** Amounts in columns use tabular figures and sit at the right. The minus is the true minus sign (−).

## Layout

One column on a phone, widening in two steps.

- **Widths.** Phones get one column with a 20px margin; sheets keep 16px. From 768px the content sits in a centred column up to 640px, and sheets become centred modals. From 1100px Home widens to 1040px and splits into two columns 24px apart; Records stays at 640px, because lists read best narrow. The 1100px breakpoint is written as 68.75rem, because Tailwind only orders breakpoints that share a unit.
- **Rhythm.** A 4px grid. 24px between Home's blocks; 12px inside the result block (switch, stepper, sentence, boxes, Record buttons, unpaid row), so it reads as one; 8px between Record buttons and from a section title to its list; 16px between form sections. Rows are at least 44px tall, or 60px with a tile. Rows pad 16px, and the hairline between them starts where the text starts.
- **Home, top to bottom:** title and account; Day, Week, Month, Year; ‹ period ›; the sentence; the change line; Paid sales and Expenses; the three Record buttons; the unpaid row, when something is unpaid; the profit chart; Details; Sales by size; Expenses by type; Latest records. On a 390×844 phone everything down to the unpaid row is in view.
- **The bottom bar** spans the window at every width, on the bottom edge, 4rem tall above the safe area. Its two tabs sit in the middle 20rem. Page content and keyboard focus stop 1rem above it, and toasts sit 0.75rem above it.
- **Keyboard focus stays clear of the bars.** When Tab moves focus, the browser scrolls the control into view against the window and can't see the fixed bars. So every screen with the bottom bar sets scroll padding on `<html>`: the bar's clearance at the bottom, and 1rem under the 2.75rem compact bar at the top. The rule switches on through an invisible zero-height marker on the bar's top edge (`.scroll-edge-fade`, named after a fade it replaced). Sign-in and the full-screen error have no bars and no padding.
- **Home on a wide screen** (1100px and up):
  - The left column (everything down to the chart) is sticky beside the longer right column (the lists). A column that fits the window holds 1rem under the compact bar; a taller one scrolls until its end shows above the bottom bar, then holds. When keyboard focus moves back up into a held column, it finishes the browser's scroll itself.
  - The period switch moves up into the title row, at most 24rem wide and centred. A media-query hook renders it there, so the Tab key and screen readers meet title, switch and button in the order seen.
- **Sheets.** On phones a panel from the bottom edge, up to the smaller of 92dvh and the visible height minus 8px, so an iPhone keyboard shrinks it and its top bar stays in view. Each is as tall as its content, up to that height; the record sheet goes by its tallest form. From 768px a centred modal 480px wide (at most the window minus 32px).
- **At 200% text, and at 320px wide,** nothing drawn is wider than the screen (the smoke test's `fits` section measures it):
  - Nothing that holds text has a fixed height; rows use minimum heights.
  - The Record buttons share a row while it's at least 17.5rem wide; otherwise they stack as full-width rows, icon beside words.
  - The switch wraps onto a second row rather than cut a label down; pills wrap, and a pill too long for the row wraps its words.
  - The two stat boxes sit side by side while each has 8rem.
  - When a label and its value or control don't fit side by side, the value or control wraps onto a line of its own, kept at the right. Sign-in's fields wrap under their labels at the left.
  - A record's text keeps at least 7rem, and the amount wraps under it below that. Once the text column is under 12rem, the line under the title wraps instead of being cut short.
  - A sheet's top bar narrower than 18rem puts Cancel on the first line and the title on the second.
  - A hint that doesn't fit its field ends in "…".

### Named Rules
**The Fixed Icon Control Rule.** A control that holds only an icon or a picture is sized in px (the period arrows, the stepper's buttons, the account button), so large text grows the words around it and leaves it in place. Everything with text is sized in rem.

**The Page Order Rule.** What moves on a wide screen is rendered in its new place, not repositioned with CSS, so the Tab key and screen readers follow what's seen.

**The One Measurement Rule.** The bars' sizes live only in their CSS variables (`--tab-bar-height`, `--tab-bar-clearance`, `--compact-bar-height`). The page padding, the scroll padding, the toast, the skeleton and the sticky column all read them.

## Elevation & Depth

Flat. Cards separate from the page by tone alone. Both bars are solid page colour with a hairline. Shadows are neutral and mark only what floats.

### Shadow Vocabulary
- **Toast** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16)`).
- **Popover** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12)`): the chart's mouse readout, with a hairline edge.
- **Modal** (`box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2)`): the centred sheet on wide screens, and the question box.
- **Knob** (`box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15), 0 1px 1px rgba(0, 0, 0, 0.16)`): the switch's knob.

### Scrims
- A sheet's backdrop is black at 40% (60% in dark), fading in over 250ms and out over 200ms. A question adds black at 20% (40% in dark).
- Nothing on the page can paint the strip a desktop scrollbar keeps free, so while a sheet is open `<html>` itself darkens by the same amount.

### Named Rules
**The Flat Card Rule.** Cards, lists, boxes, the big buttons and the bars never cast shadows. No coloured shadow, in either theme.

## Shapes

Round everywhere, and rounder as things get bigger. Radii are named by what wears them and set in rem, so they stay in proportion with large text.

- **24px** (`sheet`): a sheet's top corners on phones, all four on wide screens; the toast.
- **22px** (`record`): the Record buttons, and the track of a switch (half a segment's height, so it's a full pill on one row and keeps its shape on two).
- **20px** (`card`): cards, lists, form sections, banners, Show more, the question box.
- **18px** (`button`): the big buttons (Save, Mark as paid, Sign in, Retry) and the unpaid row.
- **16px** (`box`): the stat boxes and the change line.
- **12px** the chart's popover and a tab's focus shape; **8px** the date pill, the chart's column band and the bars' top corners; **6px** a field's focus ring.
- **Full:** pills, chips, the search field, the Record button on Records, tags, tiles, round buttons.

No card sits inside another card. No borders except hairlines.

## Components

### The Result
Home's answer to "how are we doing?". For reading only.
- **The sentence:** "You made ₱54,779.67 profit this month." or "You lost ₱7,080.00 this month.", in Sentence with the figure in Hero on its own line. It's one paragraph, read out as one sentence. The figure never carries a minus, because "lost" says it.
- **Roll:** between periods the figure rolls to its new value over 300ms (ease-out). Never on first load, never between made and lost, and not under reduced motion or when a frame couldn't fit.
- **The change line:** Footnote at 800, 16px corners, 6px by 12px padding: "₱10,511.85 more than at this point last month". `up-bg` with an up arrow when things got better; otherwise `surface`, with a down arrow or none. After a loss the words are "better than" and "worse than". With large text it wraps and the arrow stays beside the first line.
- **Stat boxes:** Paid sales and Expenses, each a Small grey label over a Headline amount.

### Period Switch and Stepper
- **Switch:** Day, Week, Month, Year in one pill-shaped track, each at least 44px tall, the chosen one an ink thumb that glides over 200ms.
- **Stepper:** ‹ and › in 44px round `surface` buttons either side of the period's name (Title 3, centred, wrapping between them). At either end an arrow drops to 30% and is `aria-disabled`, so it keeps keyboard focus.

### Record Buttons
The signature. Three buttons, one for each kind, in its colour: a 28px icon over "Record a sale", "Record an expense", "Record a harvest".
- **Shape:** 22px corners, at least 6.5rem tall, 8px apart. Stacked, or alone on an empty list, they're full-width rows at least 3.5rem tall.
- **States:** 95% brightness on hover, 90% pressed.
- **On Records:** one ink pill, + and "Record", in the title row. It opens the form on Sale.

### Unpaid Row
Shown on Home only while something is unpaid. A `utang-row` button with 18px corners: a clock in `pending`, "1 sale not paid yet (utang)", the total and a chevron. It opens Records on Unpaid.

### Profit Chart
A card that is both the trend and a period picker.
- **Header:** "Profit by month" in Title 3, and a Table/Chart toggle.
- **Plot:** 180px of bars over 24px of labels. One bar per period (7 days, 12 weeks, 12 months or 6 years), never starting before the first entry's period. Bars are up to 40px wide with 8px corners. A profit rises from the 2px zero line, a loss hangs below it. Hairline gridlines at round values, labelled at the right. Labels show three letters ("Oct") when each column has 28px, one letter otherwise; weeks are labelled on every third bar.
- **Selection:** a full-height `fill` band behind the bar, 12px wider on each side (64px at most), whose label turns ink and 900. A mouse hover shows the band at half strength, and a popover with profit, paid sales and expenses.
- **Input:** each column is a full-height button. The chart is one tab stop; ← and → move the choice, Home and End jump to the ends. The stepper's 44px arrows do the same for a thumb.
- **Table view:** Period, Paid sales, Expenses, Profit, newest first, in Small at 600 with 8px between columns, so four fit a 360px phone. Longer amounts scroll sideways inside the card.
- **Motion:** bars ease to new heights over 200ms. The first drawing never animates.
- **Empty ledger:** the title and one sentence, with no plot and no toggle.

### Lists
- **Inset lists:** `surface` (raised inside sheets), 20px corners, values at the right, "—" when there's nothing to show. A tappable row takes `fill` on hover and press, following the list's corners.
- **Record rows:** a 40px kind tile, what happened in Record ("Sold 9 trays of Jumbo"), a grey line about it, and the amount at the right: `positive` for money in, ink for money out and for utang, grey for eggs. Utang carries the pink "Unpaid" tag. A title wraps and is never cut short; the line under it stays on one line with "…". The whole row is one button.
- **Day groups:** the day in Record at 900 with its net at the right (only on an unfiltered, unsearched list), then that day's list.
- **Breakdown lists** (Sales by size, Expenses by type): name and amount over an 8px bar with its share beside it. Expense rows start with a 28px tile.

### Kind Tiles
A circle in the kind's colour with a dark icon: hand-coins for a sale, egg for a harvest, and for an expense what was bought (wheat, bug, pill, package). 40px in lists (22px icon), 28px in Expenses by type (20px), 56px atop a record's details (28px). Hidden from screen readers, since the words beside it say the same.

### Buttons
- **Kind button** (`BigButton`): full width, at least 3.375rem tall, 18px corners, Headline on the kind's colour. Save sale, Save expense, Save harvest, Save changes, Mark as paid. 95% and 90% brightness on hover and press. Busy, it shows a spinner and "Saving…" and ignores presses; blocked by something else, it rests at 50%.
- **Ink button:** Sign in (full width, at least 50px) and Retry (at least 44px).
- **Text buttons:** ink at 800 or 900, at least 44px: Cancel, Done, Table, See all, Clear search, Edit, Delete, Log out, a banner's Retry. They dim to 70% on hover and 50% pressed.
- **Destructive:** Delete and Log out are rows with an icon, in `destructive`.
- **Account button:** a 44px target around a 36px yellow circle with the username's first letter.

### Choices
All are native radio buttons under drawn labels, so arrow keys, form behaviour and screen readers come from the browser.
- **Switch** (`Segmented`): a few short choices in one track. An option with a kind (Sale, Expense, Harvest in the record sheet) wears that kind's colour when chosen; the rest are ink.
- **Pills** (`Segmented variant="pills"`): longer names in a wrapping row, 44px tall, 12px side padding, 8px apart. The seven egg sizes and the expense items, always by their full names.
- **Filter chips** (Records): 36px pills with 12px side padding, in a row that scrolls sideways and bleeds to the screen edges. That padding makes the edge cut through a filter at every phone width, which is what says the row goes on. "Unpaid" carries its count. When Records opens on a filter past the edge, the row scrolls to show it.

### Inputs / Fields
Grouped rows on the sheet, like a phone's settings.
- **Sections:** an ink title (Record at 900), sometimes a grey hint under it ("Fill in any one. The other two are worked out."), then rows on `surface-raised`, then a note, and any error in `destructive` that the field points to.
- **Rows:** at least 44px. A row holding one field is that field's label, so a tap anywhere lands in the field.
- **Money:** the ₱ sits inside the field, grey while it's empty. At rest the amount is grouped ("2,135.00"); while typing it shows plain digits. As wide as its text, up to 160px.
- **Stepper:** − and + in 32px `fill` circles inside 44px targets, around a 48px field. − rests at 40% at zero.
- **Switch:** a 51×31px track over a real checkbox, with a knob in the page's opposite of ink (white in light mode, near-black in dark), so it shows on both tracks. `positive` when on and `label-2` when off, both 3:1 or more against the row.
- **Date:** a `fill` pill naming the day ("Today", "Yesterday", "Wed, Dec 2"), with the real date field invisible over the whole row.
- **Paid:** always has a line under it saying what the switch does now.
- **Search:** a 44px pill in `surface` with its glyph at the left and the app's own 44px clear button.
- **Sign in:** a list of two rows, with one show-password eye, the app's own.

### Navigation
- **Bottom bar:** Home (house) and Records (list): 24px icons over Small labels, the current one ink and 900, the other `label-2`. Drawn straight into `<body>`, so a sliding screen can't carry it along.
- **Compact bar:** once a screen's title has scrolled away, a 2.75rem bar with the same title fades in over 150ms. Hidden from screen readers, which have the title already.
- **Tabs** switch instantly and start at the top. Records lives at `#activity` (its old name, kept because the Back button depends on it), so Back returns to Home. In the code the two screens are `Overview` and `Activity`.

### Sheets
- **Motion:** the panel rises on a spring (stiffness 250, damping 26, mass 0.8) and leaves in 200ms. On a wide screen it fades and scales from 96%. Instant under reduced motion.
- **Top bar:** a 36×5px grabber, then Cancel at the left and the title centred, or Done at the right. Only this part drags; past 120px, or faster than 500px a second, the sheet closes.
- **Footer:** the Save button is pinned under the scrolling part, so it's always in view and can't cover a field. When that would leave the form under 197px of room (a window under 360px high at the usual text size, taller with large text) it moves to the end of the form.
- **One height for all three forms:** they stay mounted in one grid cell, with the hidden ones inert, so the sheet never jumps when the kind changes and nothing typed is lost. While Save is at the end of the form, the hidden ones take no height, so it comes right after the one showing.
- **Closing:** Cancel, Escape, Back, a tap beside the panel and a swipe all take the same path: never mid-save, and with a question first when something was typed.
- **Focus:** a sheet opens with focus on its title, and hands it back to what opened it, or to Records' Record button if that's gone.
- **Details:** the 56px tile, the record's title, the amount, then "Paid" with a tick or the pink "Unpaid · utang". An unpaid sale has Mark as paid as a big green button next; Edit and Delete are rows at the end.

**The One History Path Rule.** Each sheet adds a browser history entry, so the phone's Back closes it, and Records adds one, so Back returns to Home. Every one of these changes goes through `client/src/lib/appHistory.js`, never straight to `history`, because `history.back()` lands late: anything pushed before it lands goes astray, and the late `popstate` looks like the owner pressing Back.

### Questions
Two answers over everything ("Discard this sale?"): a 270px box, 20px corners, a Headline title and two buttons under a hairline, the safe answer first at 900, the other at 800, in `destructive` when it deletes. Focus starts on the title; Escape gives the safe answer.

### Toasts and Banners
- **Toast:** brief good news in ink, at most 360px wide, for 4 seconds. Announced once, and shown inside an open sheet when there is one.
- **Banner:** something failed, shown near it until it's gone: a `destructive` alert glyph, Subhead text, and Retry when there's a way back.

### Loading, Error and Empty States
- **First load:** Home's own shape in pulsing `fill` blocks, built from the same layout constants as the real screen.
- **Slow refresh:** after 3 seconds, a small "Updating…" pill under the title.
- **Nothing could load:** a full screen with what happened, what to do, and an ink Retry.
- **Empty** screens say what will show up there, and offer the button that starts it: "No records yet. Sales, expenses and harvests you record show up here, newest first.", then the three Record buttons.

### Focus Ring
A 2px ink outline, 2px outside the element, for keyboard focus only (`:focus-visible`), never removed.
- On a control filled with ink or a kind's colour it's drawn 5px inside instead, in the colour of the control's own text. Any button wearing `text-on-ink` or `text-on-kind` gets this by itself.
- Choices draw it on the label around the invisible radio. The question's two buttons draw it 2px inside.
- The global rules aren't in a Tailwind layer, so they beat a `focus-visible:` utility on the same element. Write an exception as plain CSS, or as `has-focus-visible:` on a wrapper.
- Titles that receive focus draw none, because they aren't controls.

### Browser Surfaces
- **Scrollbars:** a `label-2` thumb on a clear track, 5:1 or more on every ground. `scrollbar-gutter: stable` keeps the page from shifting.
- **Selection:** ink at 15% (Sale Green means a sale, so it stays out of selected text). **Caret:** ink.
- **Theme:** `theme-color` is #FFFFFF in light mode and #121211 in dark. The manifest's colours are #FFFFFF.
- **Sign-in and sign-out** slide the whole screen: the new one fades in from 14px to the side over 360ms, the old one leaves 8px the other way in 130ms. The first screen of a visit never animates in, and the tabs never slide.

## Do's and Don'ts

### Do:
- **Do** use the tokens through their utilities, so the theme flips underneath. Only what a utility can't reach (the chart's SVG, the breakdown bars) reads a variable with `var()`.
- **Do** take a kind's colour, icon and words from `client/src/components/kinds.js`, and an amount's colour from its `TONE_CLASS`.
- **Do** put `text-on-kind` on every kind colour and `text-on-ink` on every ink fill.
- **Do** say what happened in a record's title and what a button does in its label.
- **Do** use the same word for one thing: expense, paid sales, profit, unpaid (utang). "pcs" is for written-out quantities; the form's fields say "Loose eggs".
- **Do** name the fix in an error: "Enter a price: per tray, per egg or the total."
- **Do** keep text at 4.5:1 and graphics and states at 3:1, in both themes, and add new pairs to `palette.test.js`.
- **Do** keep tap targets at 44px or more (the filter chips are 36px).
- **Do** draw icons with lucide in the text colour: 28px on Record buttons, 24px in the bottom bar, 20 to 22px in tiles and arrows, 17px inline.
- **Do** let a row's value or control wrap under its label when large text leaves no room.
- **Do** put CSS animation behind `motion-safe:`, and let `motion` follow the reduced-motion setting.

### Don't:
- **Don't** use green, coral, yellow or pink for anything but their own kind, or as text or thin lines.
- **Don't** give a kind button white text (1.8:1 on Sale Green).
- **Don't** bring back the four tabs over the number, the icon grid, the floating + or the short size names.
- **Don't** put a small label above a heading or the big figure, or set headings in capitals.
- **Don't** give cards, lists, buttons or the bars a shadow.
- **Don't** colour the change line red when things got worse; it stays neutral and the words say it.
- **Don't** pin anything over a form's fields; what must stay in view goes in the sheet's footer.
- **Don't** animate anything on first load, or let the hero figure wrap or clip.
- **Don't** put a fixed height on anything that holds text.
- **Don't** call `history.pushState`, `replaceState` or `back` directly.
- **Don't** use Unicode glyphs or emoji as icons.
- **Don't** show another app's name, logo or artwork.

## Provenance

The app icon is drawn once, in code, and rendered from that drawing. Every shipping raster comes from the same source and the same run:

| File | Pixels | Shape | Source | Renderer | Regenerate with | Rendered |
|---|---|---|---|---|---|---|
| `client/public/icon-192.png` | 192 × 192 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/icon-512.png` | 512 × 512 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/icon-maskable-512.png` | 512 × 512 | full-bleed square (RGB); manifest purpose `maskable` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/apple-touch-icon.png` | 180 × 180 | full-bleed square (RGB), which iOS rounds itself; linked from `client/index.html` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |

- **The drawing:** a 512 × 512 square in #007A3D (the green of the look the icon was drawn for), with a corner radius of 113 for the rounded variants, and a white egg drawn as four curves, wider at the bottom than the top, spanning x 120 to 392 and y 96 to 424. The egg's farthest point is about 168 from the centre, inside the 205 radius that a maskable icon must keep clear. The same script writes `client/public/favicon.svg` (the rounded drawing, as text), which the browser tab and the sign-in screen's icon use.
- **The renderer:** for each size, `render-icons.mjs` opens a fresh headless browser through `cdp.mjs` with the viewport exactly the icon's size at 1 device pixel per CSS pixel and a transparent default background, loads the drawing, and saves a PNG screenshot. `cdp.mjs` takes Microsoft Edge first, then Chrome; set `EGGY_BROWSER` to use another Chromium browser.
- **Dates:** the set was first rendered on 2026-12-04 (commit 7d6a80c, in blue) and re-rendered in green on 2026-12-08 (commit 7b0e357). The Maya retheme (commit 30f28bd) changed the `theme-color` and manifest colours to #FFFFFF and moved the service worker cache to `eggy-static-v4`; the icon itself did not change, and neither did Market colours change it.
- **To change the icon:** edit the numbers in `render-icons.mjs`, never the PNGs, and run the command from the repository root. Then bump `CACHE_NAME` in `client/public/sw.js`: the service worker serves these unhashed files from its cache first, so an installed app would otherwise keep the old icon.
