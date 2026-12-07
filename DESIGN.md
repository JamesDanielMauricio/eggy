---
name: "Egg Farm Ledger"
description: "The farm's books as a money app: one big number on a white page, switched by text tabs, with every action one tap away."
colors:
  bg: "#FFFFFF"
  bg-dark: "#000000"
  surface: "#F4F5F6"
  surface-dark: "#141416"
  surface-raised: "#F4F5F6"
  surface-raised-dark: "#1E1E21"
  sheet: "#FFFFFF"
  sheet-dark: "#141416"
  fill: "rgba(120, 120, 128, 0.12)"
  fill-dark: "rgba(120, 120, 128, 0.24)"
  separator: "rgba(60, 60, 67, 0.29)"
  separator-dark: "rgba(84, 84, 88, 0.65)"
  label: "#000000"
  label-dark: "#FFFFFF"
  label-2: "#6C6C70"
  label-2-dark: "#98989F"
  label-3: "#8E8E93"
  label-3-dark: "#636366"
  tint: "#007A3D"
  tint-dark: "#2EE88E"
  accent: "#2EE88E"
  on-accent: "#000000"
  positive: "#007A3D"
  positive-dark: "#2EE88E"
  pending: "#C93400"
  pending-dark: "#FF9F0A"
  destructive: "#D70015"
  destructive-dark: "#FF6961"
  badge: "#C93400"
  chart-profit: "#007A3D"
  chart-profit-dark: "#2EE88E"
  chart-loss: "#E0315A"
  chart-loss-dark: "#FF5C7C"
  chart-costs: "#6C6C70"
  chart-costs-dark: "#98989F"
  chart-grid: "#E5E5EA"
  chart-grid-dark: "#38383A"
  chart-zero: "#AEAEB2"
  chart-zero-dark: "#636366"
  thumb: "#FFFFFF"
  thumb-dark: "#636366"
  white: "#FFFFFF"
typography:
  large-title:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: "2.125rem"
  hero:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: "3.25rem"
    fontFeature: "pnum"
  sheet-amount:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: "2.125rem"
  title3:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: "1.5625rem"
  headline:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: "1.375rem"
  body:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "1.0625rem"
    lineHeight: "1.375rem"
  subhead:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.9375rem"
    lineHeight: "1.25rem"
  footnote:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.8125rem"
    lineHeight: "1.125rem"
  caption:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.75rem"
    lineHeight: "1rem"
  caption2:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.6875rem"
    lineHeight: "0.8125rem"
  chart-label:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "11px"
rounded:
  chart-bar: "4px"
  md: "6px"
  segment-thumb: "7px"
  lg: "8px"
  segment: "9px"
  search: "10px"
  xl: "12px"
  alert: "14px"
  2xl: "16px"
  3xl: "24px"
  full: "9999px"
spacing:
  grid: "4px"
  title-gap: "8px"
  inline-gap: "12px"
  margin: "16px"
  block-gap: "24px"
components:
  metric-tab:
    textColor: "{colors.label-2}"
    typography: "{typography.body}"
    height: "44px"
  metric-tab-selected:
    textColor: "{colors.label}"
  hero-amount:
    textColor: "{colors.label}"
    typography: "{typography.hero}"
  change-pill:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.footnote}"
    rounded: "{rounded.2xl}"
    padding: "4px 12px"
  period-chip:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.subhead}"
    rounded: "{rounded.full}"
    height: "36px"
  period-chip-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
  icon-grid:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.2xl}"
    padding: "8px"
  icon-grid-cell:
    textColor: "{colors.label}"
    typography: "{typography.footnote}"
    rounded: "{rounded.xl}"
    padding: "12px 4px"
  unpaid-badge:
    backgroundColor: "{colors.badge}"
    textColor: "{colors.white}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: "20px"
  inset-list:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.2xl}"
  inset-list-raised:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.2xl}"
  list-row:
    textColor: "{colors.label}"
    typography: "{typography.body}"
    padding: "10px 16px"
    height: "44px"
  activity-row:
    textColor: "{colors.label}"
    typography: "{typography.body}"
    padding: "10px 16px"
    height: "60px"
  kind-tile:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    rounded: "{rounded.full}"
    size: "36px"
  profit-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.2xl}"
    padding: "16px"
  segmented:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.subhead}"
    rounded: "{rounded.segment}"
    height: "40px"
  segmented-thumb:
    backgroundColor: "{colors.thumb}"
    rounded: "{rounded.segment-thumb}"
  filter-chip:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.subhead}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "36px"
  filter-chip-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
  search-field:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.body}"
    rounded: "{rounded.search}"
    padding: "0 44px 0 36px"
    height: "44px"
  switch:
    backgroundColor: "{colors.label-2}"
    rounded: "{rounded.full}"
    width: "51px"
    height: "31px"
  switch-on:
    backgroundColor: "{colors.tint}"
  button-filled:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    height: "50px"
  button-text:
    textColor: "{colors.tint}"
    typography: "{typography.body}"
    height: "44px"
  add-button:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.full}"
    size: "56px"
  account-button:
    rounded: "{rounded.full}"
    size: "44px"
  account-initial:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    rounded: "{rounded.full}"
    size: "36px"
  tab-bar:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.label-2}"
    typography: "{typography.caption2}"
    height: "64px"
  tab-bar-current:
    textColor: "{colors.tint}"
  sheet:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.2xl}"
  alert-dialog:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.alert}"
    width: "270px"
  banner:
    backgroundColor: "{colors.surface}"
    typography: "{typography.subhead}"
    rounded: "{rounded.2xl}"
    padding: "12px 16px"
  toast:
    backgroundColor: "{colors.label}"
    textColor: "{colors.bg}"
    typography: "{typography.subhead}"
    rounded: "{rounded.3xl}"
    padding: "10px 16px"
---

# Design System: Egg Farm Ledger

## Overview

**Creative North Star: "The Farm's Money App"**

The Overview opens on one big number on a white page: the selected period's net profit, with text tabs above it (Profit, Sales, Costs, Harvest) that switch the number to that measure for the same period. Under the number sit what it is and when ("Net profit · December 2026"), then one line of context (the change from the period before, or the eggs and price behind the sales), then the period chips. Below that, a grey icon grid puts every action one tap away, and the profit chart doubles as the period picker. It answers the owner's first question (are we making money, and is it getting better?), which the owner put in three words: "Profit and trends".

The look follows the Maya money app the owner uses every day, by the owner's own request ("make it so that the UI is like Maya instead of apple UI"), and replaces an earlier iPhone-settings look (grey grouped ground, white inset lists, floating capsule tab bar, four round buttons) that the owner said still read as Apple. It is black and white with one mint accent: a white page (black in dark mode), black type, soft grey cards with 16px corners and no shadows, mint only as a fill under black content, and a flat full-width bottom bar with a raised mint + in the middle. Icons are one-colour lucide line icons in the text colour. Light and dark follow the phone's setting; there is no in-app toggle. The phone's own system font is kept, nothing is downloaded, and Maya's name, logo and artwork appear nowhere: Maya is a style reference only.

Density stays comfortable: 44px rows, a 4px grid, 24px between blocks. Motion is brief and always has a job: the tab underline and chip thumb glide in 200ms, the big number rolls to its new value in 300ms, sheets rise on a spring and drop away, and nothing animates on first load. It refuses the stock admin dashboard (a grid of stat tiles over a line chart), the retired cream, barnwood and yolk ledger, and the iPhone-settings look it replaced.

**Key Characteristics:**
- A white page (black in dark), black type, and soft grey cards and lists with 16px corners, flat, no shadows.
- One mint (#2EE88E) as a fill only, always under black text: the +, Sign in, Retry, the chosen period chip and filter chip.
- Dark green (#007A3D) for tappable text and money-in in light mode; mint takes both jobs in dark mode.
- Text tabs over a big number, with the label and period under the number, never an eyebrow above it.
- An icon grid of one-colour line icons in a single grey card.
- One-colour kind tiles: a grey circle with the glyph in the text colour.
- A flat bottom bar in the page colour with a hairline above it and a raised 56px mint +.
- Signed pesos with cents: "+" for money in, a true minus "−" (U+2212) for money out.
- WCAG 2.2 AA in both themes, layouts that hold at 200% text, reduced motion honoured.

## Colors

Black and white with one mint accent, a dark green for tappable text, and status colours that each have one job.

Every colour is a CSS custom property in `client/src/index.css`, with its light value on `:root` and, where it differs, a dark value under `prefers-color-scheme: dark`. In the frontmatter a key is the property's name without its dashes (`--label-2` is `label-2`), and a `-dark` key is the same property's dark value. `accent`, `on-accent` and `badge` have no dark value because what sits on them (black on mint, white on orange) reads the same in both themes. Components never ask which theme is showing: they use the utility (`bg-surface`, `text-label-2`) and the `@theme inline` block makes each utility read the variable, so the value swaps underneath.

### Primary
- **Mint** (`accent`, both themes): a fill only, always under `on-accent` black (13.1:1). The +, Sign in, the error screen's Retry, the chosen period chip and the chosen filter chip. On white, mint measures 1.6:1, so it is never text, never a thin line, and never the only sign of a choice.
- **Black on Mint** (`on-accent`): text and glyphs on mint.
- **Ledger Green / Mint Tint** (`tint`): everything tappable that isn't filled: text buttons (Cancel, Save, Done, See all, Show more), the current tab, the metric tab's underline, the chart's Table/Chart toggle and ‹ ›, stepper glyphs, the switch when on. It is also the focus ring, the text caret and, at 30%, the text selection. In light mode it is the dark green (5.45:1 on white, 5.0:1 on the grey cards); in dark mode it is mint (10.3:1 even on the raised grey).

### Secondary
Status colours. Each has one job and never decorates.
- **Money-in Green** (`positive`): money-in amounts and "Paid". It matches the tint in each theme.
- **Utang Orange** (`pending`): unpaid amounts, the word "Unpaid" and the utang total (4.8:1 on the grey cards).
- **Alert Red** (`destructive`): Delete, Log out, Discard, field errors, sign-in errors, and the alert glyph in banners and on the error screen (4.9:1 on the grey cards).
- **Badge Orange** (`badge`, both themes): the Unpaid count badge, behind white text (5.3:1).

### Tertiary
The chart set, used as `var(--chart-…)` directly, not as utilities, and never for text.
- `chart-profit` for profit bars and the sales-by-size bars (green in light, mint in dark).
- `chart-loss` for loss bars. It leans rose, so colour-blind readers can still tell it from the green.
- `chart-costs` for the costs-by-category bars: the secondary grey, 4.8:1 on the card (bars need 3:1).
- `chart-grid` for gridlines and `chart-zero` for the zero line.

### Neutral
- **Page** (`bg`): white, black in dark. The page, `<html>`'s background (so the strip a desktop scrollbar keeps free matches), the bottom bar, the browser's `theme-color` and the manifest's colours.
- **Card Grey** (`surface`; #141416 in dark): the icon grid, the chart card, inset lists, banners, the "Updating…" pill, the Show more button, and at 80% the compact title bar.
- **Raised** (`surface-raised`): lists, form sections, the Log out row and banners inside sheets, the alert dialog, the chart popover. In light mode it is the same grey as the cards, so a form's groups show on the white sheet. In dark mode the sheet is #141416, so what sits on it steps up to #1E1E21 to keep an edge.
- **Sheet** (`sheet`): the sheet's own ground, white in light and #141416 in dark.
- **Fill** (`fill`): translucent grey for unchosen chips, the change pill, kind tiles, the account initial, the search field, the segment track, the date pill, stepper circles, the chart's selection band, hovered and pressed rows and cells, and skeleton blocks.
- **Hairline** (`separator`): the 0.5px lines between rows, under the metric tabs, above the bottom bar, under the compact bar, and round the popover and the alert's buttons.
- **Label** (`label`): primary text, icons in the grid, glyphs on tiles. **Secondary Label** (`label-2`): secondary text, every placeholder, unchosen metric tabs and the inactive tab, and the scrollbar thumb. **Tertiary Label** (`label-3`): never text. It draws only the sheet's grabber (3.3:1 on the white sheet).
- **Thumb** (`thumb`): the forms' segmented-control thumb. White on the grey track in light mode; in dark mode a grey one step above the track (#636366), where the white chosen label reads at 6.0:1.
- **White** (#FFFFFF): Tailwind's plain white, for the badge count and the switch knob.

### Named Rules
**The Mint Is a Fill Rule.** Mint is only ever a fill under black content. It never carries text on white and never marks a choice alone: a chosen chip is also semibold. Tappable text in light mode is the dark green.

**The Placeholder Rule.** A placeholder is text, so it meets 4.5:1. Placeholders use `label-2` (4.8:1 on the grey groups, 5.8:1 on the dark raised grey), never `label-3`. On the search field's `fill`, the hint is `label` at 60% (5.5:1 light, 6.8:1 dark).

**The Never Colour Alone Rule.** Amounts carry "+" or "−", unpaid entries carry the word "Unpaid", a bar's sign is its direction from the zero line, a tile's glyph names the item, and a chosen tab, chip or segment is semibold. The change pill's direction is an arrow and words, never red or green.

## Typography

**Display Font:** the phone's own system font: `ui-sans-serif`, then `system-ui`, `sans-serif` and the colour-emoji fonts
**Body Font:** the same stack. It resolves to SF Pro on iPhone, Roboto on Android and Segoe UI on Windows.

**Character:** No typeface of its own and nothing downloaded: the big number carries the voice through size and weight, the way a money app's balance does. The stack is declared in `@theme` because Tailwind's newer default starts at `-apple-system` and skips `ui-sans-serif`; the same fonts resolve either way. The craft floor normally refuses the platform sans as a display voice; here the owner pinned the direction ("no downloaded fonts"), and PRODUCT.md names the system font as part of the app's footing.

### Hierarchy
iOS-derived text styles, one utility each (`text-large-title` to `text-caption2`). Each sets its size, line height and, where it has one, weight. All are in rem.
- **Large Title** (700, 28px / 34px): each tab's title, at the top left. Modest, as in Maya, so the number is the hero.
- **Hero** (600, 48px, line height 1.0833): the Overview's big number and nothing else. It steps down to 40px, then 34px, then shrinks continuously, so it never wraps or clips. Pesos' cents are 60% size on the same baseline; the Harvest tab draws a whole count with no ₱ and no cents.
- **Sheet Amount** (700, 28px / 34px): the amount at the top of an entry's details, in tabular figures.
- **Title 3** (600, 20px / 25px): section titles ("Profit by month", "Details", "Sales by size", "Latest"), the error screen's heading, the 56px account initial.
- **Headline** (600, 17px / 22px): sheet and alert titles, the compact bar's title, the error screen's Retry. Save, Done, Sign in and the alert's safe answer use Body at 600, which matches it.
- **Body** (400, 17px / 22px): the metric tabs, rows, inputs and text buttons. No input is smaller, because phones zoom in on a focused field under 16px.
- **Subhead** (15px / 20px): the label and period under the big number, the lines under it, period chips and segments (the chosen one 600), filter chips (500, the chosen one 600), row subtitles, banners, toasts (500), the Activity totals line, the Table/Chart toggle (600).
- **Footnote** (13px / 18px): the change pill (600), the icon grid's labels, form section headers and day headers (both uppercase), section footers and errors, the breakdown shares, the chart's table, "No entries yet" under the number (600).
- **Caption** (12px / 16px): the badge count (600) and the chart popover.
- **Caption 2** (11px / 13px): bottom-bar labels, at 500.
- **Chart Label** (a fixed 11px): tick and period labels inside the chart's SVG. The selected period's label is drawn in `label`, the rest in `label-2`.

The sign-in heading is a one-off: 28px bold on a 36px line.

### Named Rules
**The No Eyebrow Rule.** Nothing sits above a heading or the big number as a small label. The tab already names the number, so what it is and when go under it, in subhead `label-2`: "Net profit · December 2026". The craft floor refuses eyebrows and kickers; don't add one to a new surface.

**The Figures Rule.** Wherever amounts line up (lists, the table, form fields, the chart's tick labels, day nets), use tabular figures. The hero uses proportional figures, at rest and all through its roll.

**The Widest Digit Rule.** The hero's size is judged once, on a hidden copy of the final figure in which every digit is drawn as the font's widest digit, read once from a hidden row of the ten digits (in Segoe UI it is the 4). No figure with the same digits, commas and sign can be wider than the copy, so the figure never clips, and its size never flickers during a roll.

**The Rem Rule.** Text is sized in rem, so the phone's text-size setting scales it. The exceptions are the chart's 11px SVG text, which keeps the plot's fixed geometry (the Table view carries every value in text that scales), and the account initial's 17px letter, which is a picture inside a fixed circle.

## Layout

One column on a phone, widening in two steps.

- **Widths.** Phones get one column with a 16px margin. From 768px the content sits in a centred column up to 640px, and sheets become centred modals. From 1100px the Overview widens to 1040px and splits into two columns 24px apart; Activity stays a single 640px column, because lists read best narrow. The 1100px breakpoint is written as 68.75rem, because Tailwind only orders breakpoints that share a unit.
- **Rhythm.** A 4px grid. 24px between the title row and the first block and between Overview blocks; 16px from the metric tabs to the number and from the number's block to the period chips; 8px from a section title to its list; 20px between form sections. Rows are at least 44px tall, or 60px with a tile and a subtitle. Rows pad 16px from the leading edge, and the hairline between rows starts where the text starts (past a tile), with none above the first row.
- **First viewport** (phone, 390×844), top to bottom: the title with the account button at the right; the metric tabs; the big number; its label and period; the change pill (Profit tab) or the tab's lines; the period chips; the icon grid, both rows; the top of the profit chart card; the bottom bar.
- **The bottom bar** spans the window at every width, fixed to the bottom edge, with the bottom safe area padded inside it. Its three cells (Home, +, Activity) sit together in the middle 400px. The bar is 4rem tall above the safe area; the 56px + is centred on its top edge, so it rises 28px above it. Page content and keyboard focus stop 1rem above the top of the +: the page's bottom padding is `--tab-bar-clearance` (4rem + safe area + 28px + 1rem, 108px at the default text size). Toasts sit 0.75rem above the top of the +.
- **Keyboard focus stays clear of the bars.** When Tab moves focus, the browser scrolls the control into view against the window and can't see the fixed bars. So every screen with the bottom bar sets scroll padding on `<html>`: at the bottom the bar's clearance, at the top 1rem under the 2.75rem compact bar. The rule switches on through an invisible zero-height marker drawn at the top of the + (`.scroll-edge-fade`, named after the fade it replaced). The bars' sizes are CSS variables in `client/src/index.css` (`--tab-bar-bottom`, `--tab-bar-height`, `--tab-bar-overhang`, `--tab-bar-clearance`, `--compact-bar-height`). The scroll padding reads them, and so do the components, through the constants in `TabBar.jsx` and `LargeTitle.jsx`, so the two can't drift apart. Sign-in and the full-screen error have no bars and no padding.
- **The wide Overview** (1100px and up):
  - The left column (tabs, number, icon grid, chart) is sticky beside the longer right column (Details, the two breakdowns, Latest). A column that fits the window holds 1rem under the compact bar; a taller one (a short window, or large text) scrolls until its end shows above the bar's clearance, then holds. Its `top` is the smaller of the two, worked out from the column's measured height. When keyboard focus moves back up into a held column, the column finishes the browser's scroll itself, for keyboard focus only, until the control reaches the scroll padding.
  - The period chips move up into the title row, between the title and the account button: at most 24rem wide, giving way when room runs short, and centred because the title and the button each take half of the room left. They are rendered there by a media-query hook, not moved by CSS, so the Tab key and screen readers meet title, chips, button in the order seen.
- **Sheets.** On phones a panel from the bottom edge, as tall as its content up to the smaller of 92dvh and the visible height minus 8px, so an iPhone keyboard shrinks it and its top bar stays in view. From 768px a centred modal 480px wide (at most the window minus 32px).
- **At 200% text:**
  - Nothing that holds text has a fixed height; rows use minimum heights.
  - The metric tabs wrap onto a second line; every label keeps its full width.
  - The change pill wraps with its 16px corners, the arrow stays beside the first line, and the compared range ("vs Nov 1–8") stays whole on one line.
  - The period chips wrap rather than cut a label down.
  - The icon grid drops to fewer columns, because each needs at least 4.5rem.
  - When a label and its value or control don't fit side by side, the value or control wraps onto a line of its own, kept at the right: list rows, form rows, breakdown rows, day headers' nets, the chart header's buttons.
  - Activity rows keep at least 7rem for the text, and the amount wraps under it below that. Once the text column is under 12rem, the title and subtitle wrap instead of being cut short.
  - A sheet's top bar narrower than 18rem puts Cancel and Save on the first line and the title on the second.
  - Icon-only controls stay in px: the 56px +, the 44px account button with its 36px circle, the stepper's 44px buttons with their 32px circles, the chart's 44px ‹ and ›. Sized in rem they doubled and spilled; the account button would no longer fit beside the title.

### Named Rules
**The Fixed Icon Control Rule.** A control that holds only an icon or a picture is sized in px, so large text grows the words around it and leaves it in place. Everything with text is sized in rem.

**The Page Order Rule.** What moves on a wide screen is rendered in its new place, not repositioned with CSS, so the Tab key and screen readers follow what's seen.

**The One Measurement Rule.** The bars' sizes live only in their CSS variables. The page padding, the scroll padding, the toast, the skeleton and the sticky column all read them.

## Elevation & Depth

Flat. Cards and lists are grey on the white page (a step up from black in dark mode) and separate from it by tone alone, never by shadow. The bottom bar is solid page colour with a hairline above it. The few shadows are soft and neutral, and mark only things that float: the +, the toast, the chart popover, the centred sheet and the alert, plus the small control parts (segment thumb, switch knob). Translucent material is kept for the one piece of chrome content scrolls under: the compact title bar, in the card grey at 80% over a 24px backdrop blur.

### Shadow Vocabulary
- **Button Lift** (`box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18)`; in dark `0 4px 12px rgba(0, 0, 0, 0.5)`): the raised mint +.
- **Toast** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16)`).
- **Popover** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12)`): the chart's mouse readout, with a hairline edge on the raised surface.
- **Modal** (`box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2)`): the centred sheet on wide screens, and the alert dialog.
- **Thumb** (`box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15)`): the forms' segment thumb.
- **Knob** (`box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15), 0 1px 1px rgba(0, 0, 0, 0.16)`): the switch knob.

### Scrims
- A sheet's backdrop is black at 40% (60% in dark), fading in over 250ms and out over 200ms. The alert dialog adds black at 20% (40% in dark) on top.
- Nothing on the page can paint the strip a desktop scrollbar keeps free, so while a sheet is open `<html>` itself darkens as much as the dim does: its background mixes `bg` at 60% with black, or 48% under an alert (40% and 24% in dark), and fades with the dim.

### Named Rules
**The Flat Card Rule.** Cards, lists, the icon grid and the bottom bar never cast shadows. Only floating layers (the +, toast, popover, modal, alert) and control parts do.

**The Neutral Shadow Rule.** Shadows are black at low opacity. No coloured shadow, in either theme.

**The Real Material Rule.** Blur only where content passes underneath: the compact title bar. Never as decoration.

## Shapes

Two silhouettes carry the system: the 16px rounded rectangle and the circle, with capsules for chips.

- **16px corners:** every card and list (the icon grid, the chart card, inset lists, form sections, banners, the Log out row, Show more, the sign-in list), the change pill, and sheets (top corners on phones, all four on the centred modal).
- **Circles:** the + (56px), kind tiles (28, 36 and 48px), the account initial (36px in a 44px target, or 56px in the account sheet), the stepper's circles (32px inside 44px targets), the switch knob.
- **Capsules:** period chips and filter chips (36px tall), the badge, the "Updating…" pill, the switch track (51 × 31px), the breakdown bars (8px tall), the metric tab's 2px underline. The toast's 24px corners make a capsule on one line and keep soft corners when it wraps.
- **12px corners:** the filled buttons (Sign in, Retry), the icon grid's cells and the bottom bar's tab cells (their hover and focus shape, inset 8px from the grid's 16px card), and the chart popover.
- **The alert (14px):** its two buttons round their own outer corners instead of being clipped by the dialog, so nothing can cut into their focus rings.
- **Small radii:** the search field (10px); the forms' segment track (9px) with its thumb inset 2px at 7px; the date pill, the chart's selection band and the table's row ends (8px); the text fields' focus box (6px).
- **Chart bars:** at most 24px wide. The end away from zero is rounded 4px and the end at zero stays square, so every bar visibly grows out of the same line.
- **Hairlines:** 0.5px, starting at the text inset.
- **The app icon:** a white egg on #007A3D, with a corner radius of 113 on a 512 grid for the rounded variants. See "Provenance".

## Components

### Metric Tabs and the Big Number
The system's signature: one number for the period, switched by text tabs. It is for reading only, apart from the tabs; there is no card behind it.
- **Tabs:** Profit, Sales, Costs, Harvest, in Body, as a radiogroup named "Show" of native radio buttons, so arrow keys and screen readers work. A row with a hairline under it, 20px between tabs, each at least 44px tall. The chosen tab is `label` and semibold with a 2px `tint` underline that sits on the hairline; the others are `label-2` and regular (`label` on hover). Weight and colour carry the choice on their own; the underline is a second cue. The underline glides between tabs in 200ms (ease-out), instantly under reduced motion. Every label is laid out at its semibold width through an invisible zero-height copy in `::after`, so a new choice moves nothing. The focus ring is drawn on the tab, outside it.
- **The number:** the Hero style in `label`, 16px under the tabs. Profit shows net profit, Sales revenue, Costs costs (all pesos with cents) and Harvest the period's eggs harvested (a whole count).
- **Label and period:** under the number, subhead `label-2`: "Net profit · December 2026", "Revenue · …", "Costs · …", "Eggs harvested · …". The section's accessible name is the same label.
- **The line under it:** a row at least 28px tall whatever it holds, so the page doesn't jump between tabs or periods. On Profit, the change pill. On Sales, "4,196 eggs sold" and "₱7.63 per egg". On Costs, "Most on Feeds: ₱…". On Harvest, "N rejected" and "N eggs per harvest". With nothing in the period, one line: "No paid sales in December" (revenue counts paid sales only, so a period of utang sales still has none here), "No costs …", "No harvests …". With an empty ledger, "No entries yet" in footnote at 600.
- **Change pill:** `label` footnote at 600 on `fill`, 16px corners, 4px by 12px padding, for example "₱11,712.18 vs Nov 1–8" after an arrow. The arrow is lucide's up or down arrow at 1em with a 2.5 stroke, hidden from screen readers, which hear the spoken version ("Up … compared with …") instead.
- **Roll:** when the period or the tab changes within pesos, the number rolls to its new value over 300ms (ease-out). It never rolls on first load, never between pesos and a count (the frames would mean nothing), and under reduced motion, or when a frame of the roll couldn't fit at the final size, the new figure simply replaces the old.

### Period Chips
The period control (Day, Week, Month, Year), drawn as the `chips` variant of the segmented control.
- **Look:** four separate capsules, equal widths, 8px apart, at least 36px tall, subhead in `label` on `fill`. The chosen one has a mint thumb behind black text at 600; the thumb glides between chips in 200ms (ease-out). Same native radio group as before, so picking one lands on the current period.
- **Place:** under the number's block on phones and in the 640px column; up in the title row from 1100px.
- **Focus:** an inset ring on the chip whose radio has focus: the tint on an unchosen chip, and black (`on-accent`, 13:1) on the chosen mint one, since the tint is mint itself in dark mode and Tab always lands on the chosen chip.

### Icon Grid
The actions, as a money app's services grid. One grey card (`surface`, 16px corners, 8px padding, 8px gaps), two rows of four cells.
- **Cells:** a 24px lucide line icon at a 2px stroke in `label`, the label under it in footnote, the whole cell a button at least 44px each way, with 12px corners that take `fill` on hover and press.
- **Top row (record):** Sale (hand-coins), Expense (receipt), Harvest (egg) open the Add sheet on that kind; Unpaid (notebook-pen) opens Activity filtered to unpaid sales.
- **Bottom row (review):** Sales (trending-up), Expenses (trending-down), Harvests (calendar-days), All (history) open Activity on that filter with the search cleared. Their accessible names are "Sales list", "Expenses list", "Harvests list" and "All activity", so they don't share a name with the metric tabs.
- **Badge:** when sales are unpaid, Unpaid's icon carries a 20px-tall orange badge with the count (caption at 600, white), and its accessible name reads "Unpaid sales, 3".
- **Columns:** four while each is at least 4.5rem wide; with large text, fewer.

### Profit Chart
A card that is both the trend and the period picker.
- **Card:** `surface`, 16px corners, 16px padding. The header holds the title ("Profit by day", "by week", "by month" or "by year", in Title 3), a Table/Chart toggle in `tint` (subhead at 600 with a 17px glyph), and ‹ › (20px chevrons in 44px-wide targets, at 30% at either end, where they're `aria-disabled` and keep keyboard focus). With large text the buttons wrap below the title as one group, kept at the right.
- **Plot:** 180px of bars over 24px of labels. One bar per period (7 days, 12 weeks, 12 months or 6 years), never starting before the first entry's period. A profit rises from the 1px zero line in `chart-profit`; a loss hangs below it in `chart-loss`. Hairline gridlines sit at round values, with their tick labels ("₱20k", "₱60k") at the right end of each line, inside the plot. Weeks are labelled on every third bar, counting back from the newest. No axis lines, no legend.
- **Selection:** a full-height band in `fill`, rounded 8px, behind the selected bar, whose label turns `label`. A mouse hover shows the band at half strength and a popover beside the column: the period, then profit, revenue and costs.
- **Input:** each column is an invisible full-height button, `aria-pressed` when selected. The chart is one tab stop; ← and → move the selection, Home and End jump to the ends. On narrow phones a column is under WCAG 2.5.8's 24px; the 44px ‹ and › and the arrow keys reach every period.
- **Table view:** every value (Period, Revenue, Costs, Net; newest first; the selected row filled) in footnote text that scales, scrolling sideways inside the card if huge amounts ever need it.
- **Motion:** bars ease to their new heights over 200ms when the window or the granularity changes. The first drawing never animates.
- **Empty:** just the zero line and "No entries yet".

### Cards / Containers
- **Inset lists:** `surface` (raised inside sheets), 16px corners, rows at least 44px, values right-aligned in tabular figures, a value with nothing to show reading "—". A tappable row gets a 17px chevron in `label-2` and takes `fill` when hovered or pressed, following the list's corners on its first and last rows.
- **Breakdown lists** ("Sales by size", "Costs by category"): each row holds the name and amount, then an 8px capsule bar at the share's width in `chart-profit` or `chart-costs` on a `fill` track, with the share beside it ("39%", footnote, `label-2`). Cost rows start with a 28px kind tile.
- **Activity rows:** at least 60px, a 36px kind tile, the title (body) over a subtitle (subhead, `label-2`), each cut short with "…" on one line, and the amount at the right in tabular body text coloured by its tone: `positive` for money in, `pending` for utang (with "Unpaid" under it), `label` for money out, `label-2` for eggs. The whole row is one button.
- **Day groups** (Activity): a footnote header in uppercase `label-2` with the day's signed net at the right (only when the list isn't filtered or searched), then the day's inset list.

### Kind Tiles
A grey circle (`fill`) with the glyph in `label`, the same for every kind. It's decoration (hidden from screen readers), because the text beside it always says what the entry is; the glyph carries the kind, so no tile needs a colour of its own.
- **Sizes:** 36px in rows, 28px in the costs breakdown, 48px atop an entry's details.
- **Glyph:** 20px at a 2px stroke on every tile, the small 28px tile included (lucide draws inside a 24-unit box, so the drawing is about 17px).
- **Which glyph:** hand-coins for a sale, egg for a harvest; for an expense, by item: wheat (Feeds), bug (Fly Trap), pill (Medicines/Vitamins), package (Others, and any item not listed).

### Buttons
- **Filled:** mint with black text and 12px corners: Sign in (full width, at least 50px, Body at 600; dims to 80% pressed and 70% while it works) and the error screen's Retry (at least 44px, Headline, a 17px refresh glyph; brightens to 110% on hover and darkens to 90% pressed).
- **The +:** a 56px mint circle with a black 24px plus at a 2.5 stroke, lifted by Button Lift, brightening to 105% on hover and 95% pressed. It opens the Add sheet on Sale. It's a button named "Add entry", not a tab, since it opens a sheet rather than a screen.
- **Text buttons:** `tint`, at least 44px: Cancel, Save and Done in a sheet's top bar (Save and Done at 600), See all, Clear search, a banner's Retry. They dim to 70% on hover and 50% pressed.
- **Show more** (Activity): a full-width `surface` button with 16px corners and `tint` text, at least 44px, taking `fill` when pressed.
- **Destructive:** Delete, Log out and Discard are text in `destructive`, on a raised row or in the alert.
- **Account button:** a 44px round target holding a 36px `fill` circle with the username's first letter (17px, 600, `label`), beside the Overview's title. Both sizes are px, so it stays beside the title at any text size. Its accessible name is "Account".

### Focus Ring
- A 2px `tint` outline, 2px outside the element, shown only for keyboard focus (`:focus-visible`), and never removed. It's one rule in `client/src/index.css`, written outside any Tailwind layer.
- **Inset where a control fills an edge.** The alert's two buttons run to the dialog's edges, so their ring is drawn 2px inside each button (`dialog.confirm button:focus-visible`), following the button's own corners. Period chips, segments, filter chips and the date row draw an inset ring on the chip, segment or row when the invisible input inside has focus (black on a chosen mint chip, the tint elsewhere); a metric tab draws its ring outside the tab; the switch draws its ring on the track, outside.
- **Write an inset ring as plain CSS or a `has-focus-visible:` utility on the wrapper, not a `focus-visible:` offset on the element.** The global rule is unlayered, so it beats every Tailwind utility on the same element: tappable list rows carry `focus-visible:-outline-offset-2`, but the global rule wins and their ring is drawn outside them.
- **Titles draw no ring.** A sheet or alert opens with focus on its title (`.dialog-title:focus` has no outline), because the title is text, not a control.
- **Never under the bars.** Wherever Tab or Shift+Tab stops, the whole ring is clear of the bottom bar, the raised + and the compact bar (see Layout).

### Chips
- **Filter chips** (Activity): 36px capsules, 16px side padding, in subhead: unchosen are `label` at 500 on `fill`; the chosen one is mint with black text at 600. They are native radio buttons in a radiogroup named "Filter". "Unpaid" carries the count when there is one ("Unpaid 3").
- **The row** scrolls sideways when the five chips don't fit and bleeds to the screen edges, with its scrollbar hidden. It keeps 16px after the last chip (an 8px spacer plus the 8px gap, because some browsers drop a scrolling row's end padding), and 16px of scroll padding so a chip chosen half off screen stops short of the edge.

### Segmented Control
Exclusive choices inside forms: the Add sheet's type (Sale, Expense, Harvest), and the size and item choices.
- **Look:** a `fill` track with 9px corners; segments at least 40px tall in subhead, regular, the chosen one at 600. The `thumb` (7px corners, inset 2px, Thumb shadow) glides to the chosen segment over 200ms (ease-out). Each control has its own thumb, so two controls on one screen never trade theirs.
- **The choice shows in the label.** The thumb alone falls short of the 3:1 a state needs against its track (WCAG 1.4.11), in both themes, so the chosen label is semibold and the rest regular. Regular rather than medium, because on Windows the browser draws Segoe UI's medium with its semibold face.
- **A new choice moves nothing.** Every label is laid out at its semibold width through an invisible zero-height copy in `::after` (`content: attr(data-label)`), which isn't read into the radio's name.
- **Widths:** segments share the width equally, or with `proportional` each is as wide as its label plus an equal share of the room left (the seven egg sizes, where "Jumbo" sits beside "S"). No segment is ever narrower than its label: the row wraps instead.

### Inputs / Fields
Forms are grouped rows on the white sheet.
- **Sections:** rows on `surface-raised` with 16px corners, under a footnote header in uppercase `label-2`, with an optional footer and the error Save found in that section (footnote, `destructive`), which the field at fault points to (`aria-describedby`).
- **Rows:** at least 44px. A row holding one field is that field's label, so a tap anywhere on the row lands in the field.
- **Text fields:** Body (17px), transparent, values right-aligned, placeholders in `label-2`, with a 6px focus box.
- **Money fields:** the ₱ sits inside the field, grey with the placeholder while the field is empty. At rest the amount is grouped like money elsewhere ("2,135.00"); while the field has focus it shows the plain digits being typed. The field is as wide as its text, up to 160px.
- **Stepper:** − and + in 32px `fill` circles inside 44px `tint` targets, sized in px, around a 48px count field; − rests at 40% at zero.
- **Switch:** a 51 × 31px track with a 27px white knob that slides over 200ms (ease-out), drawn over a real checkbox with `role="switch"`. On, the track is the tint (5.0:1 against the grey row in light mode, 10.3:1 in dark). Off, it is `label-2` in both modes (4.8:1 on the light grey row, 5.8:1 on the dark one): off, the white knob barely shows, so the track is the switch's only outline and must clear WCAG 1.4.11's 3:1.
- **Date:** a `fill` pill with 8px corners naming the day ("Today", "Yesterday", "Wed, Dec 2"), with the real date field invisible over the whole row, so a tap opens the phone's own picker.
- **Note:** an optional line of up to 500 characters whose hint names what usually goes in it: "Customer or note" on a sale, "Supplier or note" on an expense.
- **Search** (Activity): a 44px field in `fill` with 10px corners, a 17px search glyph in `label-2` at the left, the hint "Search notes, sizes, items" in `label` at 60%, and the app's own 44px clear button (the browser's × is hidden).
- **Sign in:** a 16px-cornered `surface` list with two rows, Username (no auto-capitalisation) and Password, with a 44px show/hide button (eye, eye-off, 20px, `label-2`).

### Navigation
- **Bottom bar:** flat and full width on the bottom edge, in `bg` with a 0.5px hairline above it, at least 4rem tall above the safe area. Home (wallet) and Activity (list) are links with `aria-current`: 24px icons over Caption 2 labels at 500, the current tab in `tint` and the other in `label-2` (`label` on hover). The raised mint + sits between them. The bar is drawn straight into `<body>` (a portal), so a screen sliding in with a transform can't carry it along, and it goes inert while its screen leaves. The tab is named "Home"; the screen title stays "Overview".
- **Large title and compact bar:** each tab opens with its 28px title (on the Overview, the account button at the right). Once the title has slid fully under the place where the compact bar sits, the 2.75rem bar fades in over 150ms (ease-out): a centred Headline title on the card grey at 80% with a 24px blur, with a hairline under it. The bar is hidden from screen readers, which already have the title.
- **Tabs:** switches are instant, and each starts the tab at its top. Activity lives at `#activity`, so Back returns to the Overview.

### Sheets
Every task opens in a sheet over the tab it came from: Add, an entry's details (and Edit), and the account.
- **Ground:** `sheet` (white; #141416 in dark), with its groups on `surface-raised`.
- **Motion:** on a phone the panel rises from the bottom on a spring (stiffness 250, damping 26, mass 0.8) and drops away in 200ms (ease-in). On a wide screen the modal fades in over 200ms and scales up from 96% on the same spring. The backdrop fades with it. Under reduced motion all of it is instant.
- **Top bar:** a 36 × 5px grabber in `label-3`, then a row at least 44px tall: a leading button (Cancel), the title (Headline, centred), a trailing button (Save, Done). Narrower than 18rem, with large text, the buttons take the first line and the title the second.
- **Dragging:** only the grabber and top bar drag, so scrolling a form never closes it. Let go past 120px, or faster than 500px a second, and the sheet closes; anything gentler springs back.
- **Height:** every sheet is as tall as its content on a phone, capped at the smaller of 92dvh and the visible height minus 8px. The Add sheet keeps one height across Sale, Expense and Harvest: the three forms stay mounted in one grid cell, with the ones not showing invisible and inert, so its top bar and type control never jump under the finger.
- **Closing:** Cancel, a tap beside the panel, Escape, Back and a swipe all take the same path: never in the middle of a save, and when there's unsaved input, the alert asks first ("Discard this sale?": Keep editing or Discard). Focus returns to whatever opened the sheet.
- **Focus:** a sheet opens with focus on its title, never on a button, so a screen reader reads the title first and no button looks pressed on a phone. The first Tab reaches the top bar.
- **Details:** a 48px kind tile, the amount in Sheet Amount coloured by its tone, and for a sale "Paid" in `positive` or "Unpaid · utang" in `pending`, each with a 17px icon; then the entry's rows on raised lists; then its actions as full-width text rows (Mark as paid, Edit, Delete).
- **Account:** Done in the top bar, then a 56px initial, "Signed in as" and the username in semibold, and a raised Log out row in `destructive` with a 17px icon, with no confirmation, because signing back in is quick.

**The One History Path Rule.** Each sheet adds a browser history entry, so the phone's Back closes it, and Activity adds one, so Back returns to the Overview. Every one of these changes goes through `client/src/lib/appHistory.js`, never straight to `history`, because `history.back()` lands late: anything pushed before it lands goes astray, and the late `popstate` looks like the owner pressing Back. `appHistory.run()` makes each change straight away unless one of the app's own steps back is still on its way, and waits for it if so. Call `appHistory.back()` only while an entry the app pushed is current.

### Alert Dialog
A question with two answers, over everything, a sheet included.
- **Look:** 270px wide, 14px corners, the raised surface, Modal shadow. A Headline title (with an optional footnote message), then two buttons side by side under a hairline: the safe answer (`tint`, at 600) and the action (`tint`, or `destructive` for Discard and Delete). Pressed or hovered, a button takes `fill`, rounded to its own outer corner.
- **Behaviour:** focus starts on the title, and the first Tab reaches the safe answer; Escape answers it; focus returns where it was. Both buttons draw the inset focus ring.

### Toasts
Brief good news, one at a time ("Sale saved").
- **Look:** centred 0.75rem above the top of the +, at most 360px wide: `label` with text in `bg` (black with white text in light mode, the reverse in dark), subhead at 500, 24px corners, the Toast shadow. It fades and slides 8px in over 200ms (ease-out), and hides after 4 seconds.
- **Behaviour:** announced politely (`role="status"`), and only once: while a sheet or alert is open, the toast shows inside that dialog at the same spot on screen, and a toast that moves between hosts isn't announced again. Errors never go in a toast.

### Interaction States
- **Hover and pressed:** text buttons dim to 70% and 50%; the + brightens to 105% and darkens to 95%; Retry brightens to 110% and darkens to 90%; tappable rows, grid cells and alert buttons take `fill`; unchosen metric tabs and the inactive bottom tab turn `label` on hover.
- **Focus:** see Focus Ring.
- **Disabled:** the chart's ‹ › at the ends (30%), the stepper's − at zero (40%), action rows while another action runs (50%). Controls that must keep keyboard focus are `aria-disabled` rather than disabled, and ignore the press.
- **Busy:** every save, delete and mark-paid shows that it's working: a 17px spinner and the action in progress ("Saving…", "Marking…", "Deleting…", "Signing in…"), with the bar button in `label-2`. Nothing appears in the ledger until the server confirms it, and a failed save keeps everything typed.
- **Selected:** the metric tab's semibold label and green underline; the mint chip with its semibold label; the segment thumb and semibold label; the chart's band and darker label; the table's filled row; the current bottom tab in `tint`.

### Loading, Refresh, Error and Empty States
- **First load:** the Overview's own shape in `fill` blocks with a slow opacity pulse (still under reduced motion): the title, the account circle, the tabs, the number, its label, the period chips (in the title row from 1100px), the icon grid's card, the chart and two lists, with the bottom bar's outline and its raised circle. It also covers the sign-in check, so a reload flows straight into the Overview.
- **Slow refresh:** the screen keeps its data; after 3 seconds a small "Updating…" capsule with a spinner appears under the title, in `label-2` on `surface`.
- **Refresh failed:** a banner over the last good data: "Couldn’t refresh. Showing what was loaded before.", with Retry.
- **Banners:** `role="alert"`, `surface` (raised inside sheets), 16px corners, a 20px alert glyph in `destructive`, subhead text, and an optional text action whose 44px target adds no height. Save failures show one inside the sheet, above the form.
- **Nothing could load:** a full screen: a 24px alert glyph in `destructive`, "Couldn’t load the ledger" (Title 3), a body in subhead `label-2` that names the cause and the recovery, and the filled Retry. When the failure carried no reason of its own, the body reads "Your records are kept online and didn’t come through this time. Check your connection, then retry."
- **Sign-in errors:** under the button, in `destructive` subhead: "Wrong username or password." or "Could not log in. Please try again."
- **Empty:** the number shows ₱0.00 with "No entries yet"; the chart shows its zero line and "No entries yet"; the Details rows read "—"; the breakdowns and Latest collapse to one line each ("No sales in December", "No entries yet. Tap + to record a sale."); the icon grid stays. In Activity an empty list says so in one line, and a search with no match offers Clear search.

### Screen Transition
Signing in and out slides the whole screen: the new one fades in from 14px to the side over 360ms, the old one leaves 8px the other way in 130ms, inert as it goes. The first screen of a visit never animates in, and the tabs never slide.

### Browser Surfaces
- **Scrollbars:** `scrollbar-color` gives a `label-2` thumb on a transparent track, inherited by sheets and the chart table. Once the app picks the colour, the thumb needs 3:1 against what it's drawn on (1.4.11): `label-2` gives 4.8:1 or more in light mode and 5.8:1 or more in dark. `scrollbar-gutter: stable` keeps the page from shifting, and `<html>`'s background makes the gutter the page's own colour. The chip row hides its scrollbar.
- **Selection:** the tint at 30%. **Caret:** the tint.
- **Links:** the underline sits 0.15em below the text, clear of descenders.
- **Theme:** `color-scheme: light dark`; `theme-color` is #FFFFFF in light mode and #000000 in dark, and the manifest's `theme_color` and `background_color` are #FFFFFF.

## Do's and Don'ts

### Do:
- **Do** use the tokens through their utilities (`bg-surface`, `text-label-2`, `bg-accent`, `text-on-accent`), so the theme flips underneath. Only places a utility can't reach (the chart's SVG, the breakdown bars) read the variables with `var()`.
- **Do** put mint only behind black content, and pair every mint choice with a semibold label.
- **Do** use the dark green `tint` for tappable text in light mode, never mint.
- **Do** give every card, list, form section, banner and the change pill 16px corners (`rounded-2xl`), on `surface` (or `surface-raised` in a sheet), with no shadow.
- **Do** put a number's label and period under it, in subhead `label-2`.
- **Do** draw icons with lucide in the text colour: 24px (grid, bottom bar, the +, the error screen's alert), 20px (tiles, the chart's ‹ ›, banners, the password toggle) or 17px (inline), at a 2px stroke. The change pill's arrow (1em, 2.5) and the +'s plus (2.5) are the exceptions.
- **Do** keep every text pairing, placeholders included, at 4.5:1 or better: `label-2` on the grey and raised surfaces, `label` at 60% on `fill`.
- **Do** keep tap targets at 44px or more (56px for the +, 36px for chips, 40px for form segments).
- **Do** keep icon-only controls (the +, the account button, stepper, chart arrows) in px, and everything with text in rem.
- **Do** let a row's value or control wrap under its label, kept at the right, when large text leaves no room.
- **Do** put errors in a banner near what failed, and keep toasts for good news.
- **Do** route every history change through `appHistory.run()`.
- **Do** put CSS animation behind Tailwind's `motion-safe:`, and let `motion` follow the reduced-motion setting; there is deliberately no global rule that cancels motion.

### Don't:
- **Don't** set mint text or a mint line on white (1.6:1), or let mint alone mark a choice.
- **Don't** put an eyebrow or kicker above a heading or the big number.
- **Don't** bring back the iPhone-settings look: a grey grouped page with white inset lists, a floating capsule tab bar, four round quick-action buttons, a black balance card.
- **Don't** give kind tiles their own colours; the glyph names the kind.
- **Don't** give cards, lists, the icon grid or the bottom bar a shadow, or use a coloured shadow anywhere.
- **Don't** use `label-3` for any text, placeholders included (3.3:1 on white), or for the scrollbar thumb.
- **Don't** use Unicode glyphs or emoji as icons.
- **Don't** mark the change pill's direction with red or green.
- **Don't** animate anything on first load: the number doesn't roll in and the bars don't grow in. Tab switches stay instant.
- **Don't** let the hero wrap or clip; it steps 48, 40, 34px and then shrinks, and skips its roll when a frame can't fit.
- **Don't** use the chart colours for text.
- **Don't** call `history.pushState`, `replaceState` or `back` directly.
- **Don't** put a fixed height on anything that holds text.
- **Don't** size the bars anywhere but their CSS variables, or give a screen the bottom bar without the scroll-padding marker: keyboard focus would land under them.
- **Don't** let a choice change a tab's, chip's or segment's width: keep the semibold label and its `::after` copy together.
- **Don't** show Maya's name, logo, wordmark or artwork anywhere.
- **Don't** bring back the cream, barnwood and yolk look or a serif face, or a grid of stat tiles over a line chart.

## Departures from the Spec

The spec is `docs/superpowers/specs/2026-12-08-maya-style-redesign-design.md`, with its plan in `docs/superpowers/plans/2026-12-08-maya-style-redesign.md`. This file describes the build; where the two differ, the build is recorded here, with why.

1. **The label and period sit under the number, not above it.** Spec §6.3 and the plan place the period name (and, in the plan, the figure's label in footnote) above the big number. The build puts both under it in one subhead line ("Net profit · December 2026"), because a small label over the figure is an eyebrow, which the craft floor refuses, and the tab already names the number.
2. **The big number is 600, not 700.** Spec §6.2 gives the big number a 700 weight. The `--text-hero` token still sets 600, and the build draws it at 600.
3. **The icon grid's columns need 4.5rem, not 4rem.** Spec §6.3 asks the grid to drop columns at large text "as `QuickActions` does now" (4rem then). The grid's minimum column is 4.5rem.
4. **A new module in `client/src/lib/`.** Spec §2 rules out changes to `client/src/lib/` logic. No existing logic changed, but the tabs' figures come from a new file, `client/src/lib/metrics.js` (`METRICS`, `harvestTotals`, `metricFigure`).
5. **The bottom bar's height is 4rem.** Spec §6.5 says 64px. It is 64px at the default text size and grows with the text; the + is a fixed 56px and the overhang a fixed 28px.
6. **The bottom bar on desktop** (left to the builder by the spec): it still spans the window; its three cells sit in the middle 400px.

Carried over from the previous build and still true, each because the craft floor or WCAG required it: placeholders use `label-2`, not `label-3`; the search hint is `label` at 60%; the change pill's direction is a drawn arrow, not "▲"; the expense note's hint is "Supplier or note"; the font stack is declared with `ui-sans-serif` first; values wrap under their labels at large text; the chart's text is a fixed 11px; the hero skips its roll when a frame can't fit and keeps shrinking past 34px.

## Provenance

The app icon is drawn once, in code, and rendered from that drawing. Every shipping raster comes from the same source and the same run:

| File | Pixels | Shape | Source | Renderer | Regenerate with | Rendered |
|---|---|---|---|---|---|---|
| `client/public/icon-192.png` | 192 × 192 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/icon-512.png` | 512 × 512 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/icon-maskable-512.png` | 512 × 512 | full-bleed square (RGB); manifest purpose `maskable` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/apple-touch-icon.png` | 180 × 180 | full-bleed square (RGB), which iOS rounds itself; linked from `client/index.html` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |

- **The drawing:** a 512 × 512 square in #007A3D (the light-mode `tint`), with a corner radius of 113 for the rounded variants, and a white egg drawn as four curves, wider at the bottom than the top, spanning x 120 to 392 and y 96 to 424. The egg's farthest point is about 168 from the centre, inside the 205 radius that a maskable icon must keep clear. The same script writes `client/public/favicon.svg` (the rounded drawing, as text), which the browser tab and the sign-in screen's icon use.
- **The renderer:** for each size, `render-icons.mjs` opens a fresh headless browser through `cdp.mjs` with the viewport exactly the icon's size at 1 device pixel per CSS pixel and a transparent default background, loads the drawing, and saves a PNG screenshot. `cdp.mjs` takes Microsoft Edge first, then Chrome; set `EGGY_BROWSER` to use another Chromium browser.
- **Dates:** the set was first rendered on 2026-12-04 (commit 7d6a80c, in blue) and re-rendered in green on 2026-12-08 (commit 7b0e357). The Maya retheme (commit 30f28bd) changed the `theme-color` and manifest colours to #FFFFFF and moved the service worker cache to `eggy-static-v4`; the icon itself did not change.
- **To change the icon:** edit the numbers in `render-icons.mjs`, never the PNGs, and run the command from the repository root. Then bump `CACHE_NAME` in `client/public/sw.js`: the service worker serves these unhashed files from its cache first, so an installed app would otherwise keep the old icon.
