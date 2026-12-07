---
name: "Egg Farm Ledger"
description: "The farm's books in the iPhone money-app canon, with the selected period's profit as the balance."
colors:
  brand: "#007A3D"
  tint: "#007A3D"
  tint-dark: "#2EE88E"
  card-a: "#1C1C1E"
  card-b: "#000000"
  card-a-dark: "#124A32"
  card-b-dark: "#0A2E1F"
  positive: "#1B7D3D"
  positive-dark: "#30D158"
  pending: "#C93400"
  pending-dark: "#FF9F0A"
  destructive: "#D70015"
  destructive-dark: "#FF6961"
  badge: "#C93400"
  kind-sale: "#1B7D3D"
  kind-expense: "#5B5BD6"
  kind-harvest: "#BB8500"
  chart-profit: "#1B7D3D"
  chart-profit-dark: "#2A8F3F"
  chart-loss: "#E0315A"
  chart-loss-dark: "#FF5C7C"
  chart-costs: "#5B5BD6"
  chart-costs-dark: "#7D7AFF"
  chart-grid: "#E5E5EA"
  chart-grid-dark: "#38383A"
  chart-zero: "#AEAEB2"
  chart-zero-dark: "#636366"
  bg: "#F2F2F7"
  bg-dark: "#000000"
  surface: "#FFFFFF"
  surface-dark: "#1C1C1E"
  surface-raised: "#FFFFFF"
  surface-raised-dark: "#2C2C2E"
  sheet: "#F2F2F7"
  sheet-dark: "#1C1C1E"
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
  thumb: "#FFFFFF"
  thumb-dark: "#636366"
  white: "#FFFFFF"
typography:
  large-title:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: "2.5625rem"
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
    fontWeight: 400
    lineHeight: "1.375rem"
  subhead:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: "1.25rem"
  footnote:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1.125rem"
  caption:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: "1rem"
  caption2:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: "0.8125rem"
  chart-label:
    fontFamily: "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"
    fontSize: "11px"
    fontWeight: 400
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
  card: "20px"
  3xl: "24px"
  full: "9999px"
spacing:
  grid: "4px"
  title-gap: "8px"
  inline-gap: "12px"
  margin: "16px"
  card-inset: "20px"
  block-gap: "24px"
components:
  balance-card:
    backgroundColor: "{colors.card-a}"
    textColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "20px"
  change-pill:
    backgroundColor: "rgba(255, 255, 255, 0.14)"
    textColor: "{colors.white}"
    typography: "{typography.footnote}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  inset-list:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
  inset-list-raised:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.xl}"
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
  kind-tile-sale:
    backgroundColor: "{colors.kind-sale}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    size: "36px"
  kind-tile-expense:
    backgroundColor: "{colors.kind-expense}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    size: "36px"
  kind-tile-harvest:
    backgroundColor: "{colors.kind-harvest}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    size: "36px"
  quick-action:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tint}"
    rounded: "{rounded.full}"
    size: "56px"
  unpaid-badge:
    backgroundColor: "{colors.badge}"
    textColor: "{colors.white}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: "20px"
  profit-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "16px"
  segmented:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.subhead}"
    rounded: "{rounded.segment}"
    height: "36px"
  segmented-form:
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
    backgroundColor: "{colors.brand}"
    textColor: "{colors.white}"
  search-field:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.body}"
    rounded: "{rounded.search}"
    padding: "0 44px 0 36px"
    height: "44px"
  switch:
    backgroundColor: "{colors.label-3}"
    rounded: "{rounded.full}"
    width: "51px"
    height: "31px"
  switch-on:
    backgroundColor: "{colors.tint}"
  button-filled:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.white}"
    typography: "{typography.headline}"
    rounded: "{rounded.xl}"
    height: "50px"
  button-text:
    textColor: "{colors.tint}"
    typography: "{typography.body}"
    height: "44px"
  add-button:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    size: "56px"
  tab-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.label-2}"
    typography: "{typography.caption2}"
    rounded: "{rounded.full}"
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
    rounded: "{rounded.xl}"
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

**Creative North Star: "The Farm's Bank Balance"**

The Overview is the farm's bank balance. The selected period's net profit sits large on a black balance card, with its change from the period before beneath it, and below the card a bar chart that is also the period picker: tap a bar and the card, the change, the details and the breakdowns all move to that period. It answers the owner's first question (are we making money, and is it getting better?), which the owner put in three words when asked what the first screen is for: "Profit and trends".

Around that balance the system is the iPhone money-app canon executed straight. The owner pinned the form with the words "Standard banking app" and the references "Apple Wallet / Card" and "GCash / Maya"; the bar is that the app sits comfortably beside them on the same phone. That means a grey grouped background, white inset lists with hairline separators, a Maya-style black card with one brand green for the + and every tappable tint, the phone's own system font, round entry tiles in three kind colours, signed pesos with cents, and a floating capsule tab bar with a raised green + in the middle. Density is the canon's too: 44px rows, flat surfaces told apart by tone rather than shadow, and amounts that lead every row. Light and dark follow the phone. Motion is brief and always has a job: sheets rise in about 250ms and drop away, segment thumbs glide, the hero amount rolls to its new value, and nothing animates on first load.

It refuses the stock admin dashboard (a grid of stat tiles over a line chart) and the retired cream, barnwood and yolk ledger with its serif type. Where the build parts from the canon or from the spec's text, a contrast, copy or accessibility rule required it; every case is listed under "Departures from the Spec".

**Key Characteristics:**
- A grey grouped ground, white inset lists, and 0.5px hairlines that start where the text starts.
- One brand green: the + and every tappable tint, and nothing decorative. The balance card is black (deep green in dark mode).
- The phone's own font in iOS's text styles, sized in rem; tabular figures where amounts line up, proportional figures in the hero.
- Round kind tiles (sale green, expense indigo, harvest gold) with 20px white line glyphs.
- Signed pesos with cents: "+" for money in, a true minus "−" (U+2212) for money out.
- A floating capsule tab bar at the bottom at every width, over a scroll-edge fade.
- Every task in a sheet that rises from the bottom, which the phone's Back closes.
- WCAG 2.2 AA in both themes, layouts that hold at 200% text, and reduced motion honoured.

## Colors

The palette is restrained: iPhone neutrals, one brand green, a black card, an income green, an orange and a red with one job each, three kind colours, and a chart set.

Every colour is a CSS custom property in `client/src/index.css`, with its light value on `:root` and, where it differs, a dark value under `prefers-color-scheme: dark`. There is no in-app toggle. In the frontmatter a key is the property's name without its dashes (`--label-2` is `label-2`), and a `-dark` key is the same property's dark value. Components never ask which theme is showing: they use the utility (`bg-surface`, `text-label-2`) and the browser swaps the value underneath.

### Primary
- **Brand Green** (#007A3D, both themes): filled controls behind white text (5.45:1): the +, Sign in, Retry on the error screen, the selected filter chip.
- **Tint** (#007A3D; #2EE88E in dark): everything tappable that isn't filled: text buttons (Cancel, Save, See all), the current tab, quick-action and stepper glyphs, the switch when on. It is also the focus ring, the text caret, and at 30% the text selection.
- **Card Black** (#1C1C1E to #000000; deep green #124A32 to #0A2E1F in dark, since black would vanish on the black page): the balance card's quiet top-to-bottom gradient and nothing else. White text on it measures at least 10:1.

### Secondary
Status colours. Each has one job and never decorates.
- **Income Green** (`positive`): money-in amounts and "Paid".
- **Utang Orange** (`pending`): unpaid amounts, the word "Unpaid", the utang total.
- **Alert Red** (`destructive`): Delete, Log out, Discard, field errors, sign-in errors, and the alert glyph in banners and on the error screen.
- **Badge Orange** (`badge`, both themes): the Unpaid count badge, behind white text (5.3:1).

### Tertiary
Kind and chart colours.
- **Sale Green, Expense Indigo, Harvest Gold** (`kind-sale`, `kind-expense`, `kind-harvest`, the same in both themes): tile backgrounds behind white glyphs (5.2:1, 5.4:1 and 3.3:1, all above the 3:1 that graphics need). Colour says the kind of entry; for an expense the glyph says the item, because no set of five colours stayed distinct for colour-blind readers.
- **The chart set:** `chart-profit` for profit bars and the sales-by-size bars, `chart-loss` for loss bars (it leans rose, so colour-blind readers can still tell it from the green), `chart-costs` for the costs-by-category bars, `chart-grid` for gridlines and `chart-zero` for the zero line. These are used as `var(--chart-…)` directly, not as utilities.

### Neutral
- **Grouped Grey** (`bg`; black in dark): the page, and the browser's `theme-color`. It is also `<html>`'s background, so the strip a desktop scrollbar keeps free matches the page.
- **List White** (`surface`; #1C1C1E in dark): inset lists, cards, quick-action circles, banners, the "Updating…" pill, and at 80% the tab bar and the compact title bar.
- **Raised** (`surface-raised`; #2C2C2E in dark): lists, form sections and banners inside sheets, the alert dialog, the chart popover. In dark mode the sheet itself is surface-coloured, so what sits on it steps up to raised to keep an edge.
- **Sheet Grey** (`sheet`): the sheet's own ground.
- **Fill** (`fill`): translucent grey for the search field, the segment track, unselected chips, the date pill, the account initial's circle, the chart's selection band, pressed rows and skeleton blocks.
- **Hairline** (`separator`): the 0.5px lines between rows, and the edges of the tab bar, the compact bar, the popover and the alert's buttons.
- **Label** (`label`): primary text. **Secondary Label** (`label-2`): secondary text, every placeholder, and the scrollbar thumb. **Tertiary Label** (`label-3`): never text. It draws the sheet's grabber and the switch's off track in light mode.
- **Thumb** (`thumb`): the segmented control's sliding thumb. It isn't in the spec's colour table; it was added for this control. In light mode it is white on the grey track, as on iPhone. In dark mode it is a grey one step above the track (#636366), because the selected label there is white and reads on it at 6.0:1; a white thumb would erase it. Against its track the thumb is too faint to mark the choice by itself (1.27:1 in light mode, 2.8:1 on the dark page and 2.1:1 in a dark sheet, where a state needs 3:1), so the chosen label turns semibold as well: see Segmented Control.
- **White** (#FFFFFF): Tailwind's plain white, for everything on brand green, the card or a kind colour, and the switch knob.

### Named Rules
**The One Green Rule.** Brand green means "press this". It fills the + and filled buttons; the tint marks every other tappable thing. Nothing decorative is brand green. Income amounts and sale tiles use their own greens and always carry a sign or a glyph.

**The Placeholder Rule.** A placeholder is text, so it meets 4.5:1. Placeholders use `label-2` (5.2:1 on white, 4.9:1 on the dark raised surface), never `label-3` (3.3:1 on white). On the grey `fill`, where `label-2` drops to 4.1:1, the hint is `label` at 60% (5.3:1 light, 6.8:1 dark), as in the Activity search field.

**The Never Colour Alone Rule.** Amounts carry "+" or "−", unpaid entries carry the word "Unpaid", a bar's sign is its direction from the zero line, a tile's glyph names the item, and the chosen segment's label is semibold. Text never uses the chart colours.

## Typography

**Display Font:** the phone's own system font: `ui-sans-serif`, then `system-ui`, `sans-serif` and the colour-emoji fonts
**Body Font:** the same stack. It resolves to SF Pro on iPhone, Roboto on Android and Segoe UI on Windows.

**Character:** No typeface of its own: the app speaks in the phone's voice, which is what the canon asks for, and nothing is downloaded. The stack is declared in `@theme` rather than taken from Tailwind, because Tailwind 4.3.3's default starts at `-apple-system` and skips `ui-sans-serif`; the same fonts resolve either way. The craft floor normally refuses the platform sans as a display voice. Here the direction earns it: PRODUCT.md names the system font as part of the canon the app follows, so the phone's own voice is the point.

### Hierarchy
iOS's text styles, one utility each (`text-large-title` to `text-caption2`). Each sets its size, line height and, where it has one, weight. All are in rem.
- **Large Title** (700, 34px / 41px): each tab's title, at the top left.
- **Hero** (600, 48px / 52px): the balance card's net profit and nothing else. It steps down to 40px, then 34px, then shrinks continuously, so it never wraps or clips. The cents are 60% size on the same baseline.
- **Sheet Amount** (700, 28px / 34px): the amount at the top of an entry's details, in tabular figures.
- **Title 3** (600, 20px / 25px): card and section titles ("Profit by month", "Details", "Latest"), and the error screen's heading.
- **Headline** (600, 17px / 22px): sheet and alert titles, the compact bar's title, revenue and costs on the card, the Retry button, the account initial. Save, Done, Sign in and the alert's safe answer use Body at 600, which matches Headline.
- **Body** (400, 17px / 22px): rows, inputs and text buttons. No input is smaller, because phones zoom in on a focused field under 16px.
- **Subhead** (400, 15px / 20px): row subtitles, banners, the card's top row, segments (the chosen one 600), chips (500), toasts (500), the Activity totals line.
- **Footnote** (400, 13px / 18px): form section headers and day headers (both uppercase), section footers and errors, the change pill (600), the labels on the card and under the quick actions, the chart's table.
- **Caption** (400, 12px / 16px): the badge count (600) and the chart popover.
- **Caption 2** (500, 11px / 13px): tab labels.
- **Chart Label** (400, a fixed 11px): tick and period labels inside the chart's SVG. The selected period's label is 600 in `label`.

The sign-in heading is a one-off: 28px bold on a 36px line.

### Named Rules
**The Figures Rule.** Wherever amounts line up (lists, the table, the card's revenue and costs, form fields, the chart's tick labels), use tabular figures. The hero uses proportional figures, at rest and all through its roll.

**The Widest Digit Rule.** The hero's size is judged once, on a hidden copy of the final figure in which every digit is drawn as the font's widest digit. Which digit that is depends on the font, so it's read once from a hidden row of the ten digits. A tabular copy isn't an upper bound: in Segoe UI 600 at 48px every tabular digit is 26.65px, but the proportional 4 is 27.66px. No figure with the same digits, commas and sign can be wider than the copy, so the figure never clips. The price: in the shrink range the figure can be up to about 3.7% smaller than a judgement on tabular digits would give, and at the 48, 40 and 34px steps only a figure within that margin of a step is affected.

**The Rem Rule.** Text is sized in rem, so the phone's text-size setting scales it. The one exception is the chart's 11px SVG text, which keeps the plot's fixed geometry; the Table view carries every value in text that scales.

## Layout

The spatial model is one column on a phone, widening in two steps.

- **Widths.** Phones get one column with a 16px margin. From 768px the content sits in a centred column up to 640px, the tab bar becomes a centred capsule up to 400px, and sheets become centred modals. From 1100px the Overview widens to 1040px and splits into two columns 24px apart; Activity stays a single 640px column, because lists read best narrow. The 1100px breakpoint is written as 68.75rem, because Tailwind only orders breakpoints that share a unit.
- **Rhythm.** A 4px grid. 24px between Overview blocks, 8px from a block's title to its content, 16px from the large title to the period control on phones, 20px between form sections. Rows are at least 44px tall, or 60px with a subtitle. Rows pad 16px from the leading edge, and the hairline between rows starts where the text starts (past a tile), with none above the first row.
- **First viewport** (phone, 390×844), top to bottom: the large title with the account button at the right; the full-width period control; the balance card, about 210px tall; the four quick actions; the profit chart card, starting above the fold; the floating tab bar.
- **The tab bar** is a bottom capsule at every width, 16px in from the sides, resting just above the home indicator and at least 16px off the bottom edge. Content stops 24px above it: the page's bottom padding is the bar's 64px, plus that offset, plus 24px. Toasts sit 12px above the bar.
- **The scroll-edge fade.** Under the bar, at every width, the page fades into its own ground: solid `bg` from the bottom edge up to the bar's middle, thinning to nothing 12px above the bar. It sits over the page and under the bar, lets every tap through, and the loading skeleton draws it too, so nothing changes at the bottom when the Overview arrives.
- **Keyboard focus stays clear of the bars.** When Tab moves focus, the browser scrolls the control into view against the window and can't see the fixed bars drawn over it. Every screen with the fade therefore sets scroll padding on `<html>`. At the bottom it is the tab bar's clearance, the page's own bottom padding (104px at the default text size), which leaves a focus ring 8px above the fade. At the top it reaches 1rem under the compact bar (60px), where the wide Overview's sticky column holds too. `scrollIntoView()` lands in the same place. The bars' sizes are CSS variables in `client/src/index.css` (`--tab-bar-bottom`, `--tab-bar-height`, `--tab-bar-clearance`, `--compact-bar-height`). The scroll padding reads them, and so do the components, through the constants in `TabBar.jsx` and `LargeTitle.jsx`, so the two can't drift apart. Sign-in and the full-screen error have no bars and no padding.
- **The wide Overview** (1100px and up):
  - The left column (card, quick actions, chart) is sticky beside the longer right column. A column that fits the window holds 16px under the 44px compact bar. A taller one (a short window, or large text) scrolls until its end shows above the tab bar's clearance, then holds, so its bottom is never out of reach. Its `top` is the smaller of those two, worked out from the column's measured height. When Shift+Tab goes back up into a held column, the browser scrolls as if the column moved with the page, which left a quick action under the compact bar with large text (from 150% in a 1366×657 window, 175% in 1280×800). So the column finishes that scroll itself, for keyboard focus only, until the control reaches the scroll padding.
  - The period control moves up into the title row, between the title and the account button. It is at most 24rem wide (384px at the default text size) and gives way when room runs short, and it sits centred because the title and the button each take half of the room left. It is rendered there by a media-query hook, not moved by CSS, so the Tab key and screen readers meet title, control, button in the order seen. With the control out of the columns, the chart card ends at 699px in a 1280×800 window, above the fade's top at 708px.
  - With larger text the title row wraps in page order: the account button first, then the control. At 1280px wide the row is one line up to 164%; from 165% the button is alone on a second line; from 180% the control and button share the second line; from 223% the button takes a third.
- **Sheets.** On phones a panel from the bottom edge, as tall as its content up to the smaller of 92dvh and the visible height minus 8px, so an iPhone keyboard shrinks it and its top bar stays in view. From 768px a centred modal 480px wide (at most the window minus 32px).
- **At 200% text:**
  - Nothing that holds text has a fixed height; rows use minimum heights.
  - When a label and its value or control don't fit side by side, the value or control wraps onto a line of its own, kept at the right, instead of overlapping or cutting the label: list rows, form rows, breakdown rows, the card's revenue and costs, day headers' nets, the chart header's buttons.
  - Activity rows keep at least 7rem for the text, and the amount wraps under it below that. Once the text column is under 12rem, the title and subtitle wrap instead of being cut short.
  - A sheet's top bar narrower than 18rem puts Cancel and Save on the first line and the title on the second.
  - Quick actions drop to fewer columns, because each needs 4rem.
  - Segmented controls wrap onto a second row rather than cut a label down.
  - The note field asks for 8rem and wraps under its label at full width.
  - Icon-only controls stay in px: the 56px +, the stepper's 44px buttons with their 32px circles, the chart's 44px ‹ and ›. Their icons don't grow with the text, and sized in rem they doubled and spilled.
  - Known limits: a long placeholder in a one-line field is cut off, and the chart table's right-hand columns scroll sideways with nothing showing that more is there.

### Named Rules
**The Bottom Capsule Rule.** The tab bar is a capsule at the bottom at every width, over the scroll-edge fade. Docking it at the top on wide screens would be a navigation redesign, which is the owner's call.

**The Page Order Rule.** What moves on a wide screen is rendered in its new place, not repositioned with CSS, so the Tab key and screen readers follow what's seen.

## Elevation & Depth

Flat by default, as on iPhone. Lists and cards sit flat on the grey ground and separate from it by tone (white on grey, or raised grey on the dark sheet), never by shadow. The few shadows are soft, offset and blurred, and they mark things that lift or float: the balance card, the +, and the floating layers. Translucent material (the surface colour at 80% over a 24px backdrop blur) is kept for the two pieces of chrome that content really scrolls under: the tab bar and the compact title bar.

### Shadow Vocabulary
- **Card Lift** (`box-shadow: 0 8px 24px -8px rgba(20, 99, 232, 0.45)`): the balance card, in light mode only; none in dark.
- **Button Lift** (`box-shadow: 0 4px 12px rgba(0, 122, 61, 0.35)`; in dark `0 4px 12px rgba(0, 0, 0, 0.5)`): the +. On the dark bar a green shadow reads as a glow, so dark mode lifts it with a plain dark shadow.
- **Bar Float** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08)`): the tab bar, with its hairline edge and material.
- **Toast** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16)`).
- **Popover** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12)`): the chart's mouse readout, with a hairline edge on the raised surface.
- **Modal** (`box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2)`): the centred sheet on wide screens, and the alert dialog.
- **Thumb** (`box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15)`): the segment thumb.
- **Knob** (`box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15), 0 1px 1px rgba(0, 0, 0, 0.16)`): the switch knob.

### Scrims
- A sheet's backdrop is black at 40% (60% in dark), fading in over 250ms and out over 200ms. The alert dialog adds black at 20% (40% in dark) on top.
- Nothing on the page can paint the strip a desktop scrollbar keeps free, so while a sheet is open `<html>` itself darkens as much as the dim does: its background mixes `bg` at 60% with black, or 48% under an alert (40% and 24% in dark), and fades with the dim.

### Named Rules
**The Flat List Rule.** Lists and cards never cast shadows. Only the balance card, the + and the floating layers (tab bar, toast, popover, modal, alert) do.

**The No Glow Rule.** Coloured shadows are for light mode only. In dark mode, lift with a plain dark shadow or not at all.

**The Real Material Rule.** Blur only where content passes underneath: the tab bar and the compact title bar. Never as decoration.

## Shapes

Two silhouettes carry the system, the circle and the gently rounded rectangle, with capsules for anything pill-like.

- **Circles:** kind tiles (28, 36 and 48px), quick actions (56px), the + (56px), the account initial (36px, or 56px in the account sheet), the stepper's circles (32px inside 44px targets), the switch knob.
- **Capsules:** the tab bar, the change pill, filter chips, the badge, the "Updating…" pill, the switch track (51 × 31px), the breakdown bars (8px tall). The toast's 24px corners make a capsule on one line and keep soft corners when it wraps.
- **Gently rounded (12px):** inset lists, the chart card, form sections, banners, full-width buttons, the popover.
- **The balance card (20px):** the one larger radius, so the card reads as the screen's centrepiece.
- **Sheets (16px):** the top corners on phones, all four on the centred modal.
- **The alert (14px):** its two buttons round their own outer corners instead of being clipped by the dialog, so nothing can cut into their focus rings.
- **Small radii:** the segment track and segments (9px) with the thumb inset 2px at 7px; the search field (10px); the date pill, the chart's selection band and the table's row ends (8px); the text fields' focus box (6px).
- **Chart bars:** at most 24px wide (about 55% of their column). The end away from zero is rounded 4px and the end at zero stays square, so every bar visibly grows out of the same line.
- **Hairlines:** 0.5px, starting at the text inset.
- **The app icon:** a white egg (four curves, wider at the bottom than the top) on brand green. The rounded variants use a corner radius of 113 on a 512 grid. See "Provenance".

## Components

### Balance Card
The system's signature object: the balance, for reading only.
- **Shape and colour:** 20px corners and padding, the Card Black gradient, all text white, the Card Lift shadow in light mode. It doesn't respond to taps.
- **Content:** "Net profit" and the period's name (subhead); the hero; the change row, at least 28px tall whether it holds the pill, "No entries yet" or nothing, so the card doesn't jump; then Revenue and Costs (footnote labels over tabular headline amounts), which wrap onto two lines when two long amounts don't fit side by side.
- **Change pill:** a capsule of white at 14% behind white footnote text at 600, for example "₱5,120.00 vs Nov" after an arrow. The arrow is lucide's up or down arrow at 1em, with a 2.5 stroke to sit with the semibold letters. It's hidden from screen readers, which hear "Up ₱5,120.00 compared with November 2026" instead. Direction is carried by the arrow and the words, never by red or green, which fail on the card.
- **Hero roll:** when the period changes, the figure rolls to its new value over 300ms (ease-out). It never rolls on first load. Under reduced motion, or when a frame of the roll couldn't fit at the final size (a huge figure stepping down to a short one), the new figure simply replaces the old.

### Profit Chart
A card that is both the trend and the period picker.
- **Card:** the surface colour, 12px corners, 16px padding. The header holds the title ("Profit by day", "by week", "by month" or "by year", in Title 3), a Table/Chart toggle (subhead at 600 with a 17px glyph), and ‹ › (20px chevrons in 44px-wide targets, at 30% at either end, where they're `aria-disabled` and keep keyboard focus). On a 360px phone it fits one line; with large text the buttons wrap below the title as one group, kept at the right.
- **Plot:** 180px of bars over 24px of labels. One bar per period (7 days, 12 weeks, 12 months or 6 years), never starting before the first entry's period. A profit rises from the 1px zero line in `chart-profit`; a loss hangs below it in `chart-loss`. Hairline gridlines sit at round values, with their tick labels ("₱20k", "−₱5k") at the right end of each line, inside the plot. Period labels sit under the bars; weeks are labelled on every third bar, counting back from the newest. No axis lines, no legend.
- **Selection:** a full-height band in `fill`, rounded 8px, behind the selected bar, whose label turns `label` at 600. A mouse hover shows the band at half strength and a popover beside the column, never over it: the period, then profit, revenue and costs, values first.
- **Input:** each column is an invisible full-height button, named like "November 2026: profit ₱12,300.00" and `aria-pressed` when selected. The chart is one tab stop; ← and → move the selection, Home and End jump to the ends. On a 360px phone a column is about 21px wide (about 24px at 390px), under WCAG 2.5.8's 24px. It passes through that criterion's Equivalent exception: the 44px ‹ and › and the arrow keys reach every period.
- **Text:** the labels are a fixed 11px and don't follow the text-size setting. The Table view covers them: every value (Period, Revenue, Costs, Net; newest first; the selected row filled) in footnote text that does scale, scrolling sideways inside the card if huge amounts ever need it.
- **Motion:** bars ease to their new heights over 200ms (ease-out) when the window or the granularity changes, and bars added later grow from the zero line. The first drawing never animates, and refreshes keep the bars up with no skeleton flash.
- **Empty:** just the zero line and "No entries yet".

### Cards / Containers
- **Inset lists:** the surface colour (raised inside sheets), 12px corners, rows at least 44px, values right-aligned in tabular figures, a value with nothing to show reading "—". A tappable row gets a 17px chevron, and takes `fill` when hovered or pressed, following the list's corners on its first and last rows.
- **Breakdown lists** ("Sales by size", "Costs by category"): each row holds the name and amount, then an 8px capsule bar at the share's width in `chart-profit` or `chart-costs` on a `fill` track, with the share beside it ("39%", footnote, `label-2`). Cost rows start with a 28px tile. Every row prints its own numbers, so the list is its own table and needs no hover layer.
- **Activity rows:** at least 60px, a 36px tile, the title (body) over a subtitle (subhead, `label-2`), each cut short with "…" on one line, and the amount at the right in tabular body text coloured by its tone: `positive` for money in, `pending` for utang (with "Unpaid" under it), `label` for money out, `label-2` for eggs. The whole row is one button.

### Kind Tiles
A round tile with a white line glyph on the kind's colour. It's decoration (hidden from screen readers), because the text beside it always says what the entry is.
- **Sizes:** 36px in rows, 28px in the costs breakdown, 48px atop an entry's details.
- **Glyph:** 20px at a 2px stroke on every tile, the small 28px tile included. Lucide draws inside a 24-unit box with about 2px of air on each side, so a 20px icon draws a glyph of about 17px: about 60% of the 28px tile, the iPhone proportion.
- **Which glyph:** hand-coins for a sale, egg for a harvest; for an expense, by item: wheat (Feeds), bug (Fly Trap), pill (Medicines/Vitamins), package (Others, and any item not listed).

### Quick Actions
Four shortcuts under the card: Sale, Expense and Harvest open the Add sheet on that kind; Unpaid opens Activity filtered to unpaid sales.
- **Look:** 56px circles in the surface colour holding 24px tint glyphs (hand-coins, receipt, egg, notebook-pen), with footnote labels below; pressed, they dim to 60%.
- **Badge:** when sales are unpaid, Unpaid carries a 20px-tall orange badge with the count (caption at 600, white), and its accessible name reads like "Unpaid sales, 3".
- **Grid:** four across while each column has at least 4rem; with large text, fewer.

### Buttons
- **Filled:** brand green with white text and 12px corners: Sign in (full width, 50px, Body at 600) and the error screen's Retry (44px, Headline, with a refresh glyph). Hover brightens to 110%, pressing darkens to 90%; Sign in instead dims to 80% when pressed and to 70% while it works.
- **The +:** a 56px brand circle with a 24px plus, lifted by Button Lift. It opens the Add sheet on Sale. It's a button, not a tab, since it opens a sheet rather than a screen.
- **Text buttons:** tint-coloured, at least 44px: Cancel, Save and Done in a sheet's top bar (Save and Done at 600), See all, Clear search, a banner's Retry. They dim to 70% on hover and 50% when pressed.
- **Destructive:** Delete, Log out and Discard are text in `destructive`, on a raised row or in the alert.

### Focus Ring
- A 2px tint outline, 2px outside the element, shown only for keyboard focus (`:focus-visible`), and never removed. It's one rule in `client/src/index.css`, written outside any Tailwind layer.
- **Inset where a control fills a rounded edge.** The alert's two buttons run to the dialog's edges, so their ring is drawn 2px inside each button (`dialog.confirm button:focus-visible`), following the button's own corners, the dialog's 14px outer corners included, instead of standing square past them. Segments, filter chips and the date row draw an inset ring on the segment, the chip or the row when the invisible input inside it has focus. The switch draws its ring on the track, outside.
- **Write an inset ring as plain CSS, not a utility.** Because the global rule is unlayered, it beats every Tailwind utility: a `focus-visible:` utility can't change the ring's offset. Tappable list rows carry `focus-visible:-outline-offset-2`, but the global rule wins and their ring is drawn 2px outside them (checked in the browser).
- **Never under the bars.** Wherever Tab or Shift+Tab stops, the whole ring is clear of the fade, the tab bar and the compact bar (see Layout: the scroll padding, and the wide Overview's held column). The smoke test walks both directions through Activity and the Overview, in a desktop window and on a phone, to check it.

### Chips
- **Filter chips** (Activity): 36px capsules in subhead at 500, `label` on `fill`; the selected one is brand green with white text. They are native radio buttons, so the arrow keys and screen readers work.
- **The row** scrolls sideways when the five chips don't fit and bleeds to the screen edges, with its scrollbar hidden. It keeps 16px after the last chip (an 8px spacer plus the 8px gap, because some browsers drop a scrolling row's end padding), and 16px of scroll padding so a chip chosen half off screen stops short of the edge. "Unpaid" carries the count when there is one ("Unpaid 3").

### Segmented Control
Exclusive choices, like iPhone's: the period control (Day, Week, Month, Year) and the forms' type, size and item choices.
- **Look:** a `fill` track with 9px corners; segments in subhead, regular, the chosen one at 600; 36px tall for the period control, 40px in forms. The `thumb` (7px corners, inset 2px, with a soft shadow) glides to the chosen segment over 200ms (ease-out). Each control has its own thumb, so two controls on one screen never trade theirs.
- **The choice shows in the label.** The chosen label is semibold and the rest regular, so the choice shows in the label as on iPhone, because the thumb alone falls short of the 3:1 a state needs against its track (WCAG 1.4.11): 1.27:1 in light mode, 2.8:1 on the dark page, 2.1:1 in a dark sheet. A 3:1 edge round the thumb would have done it too, but in light mode that edge needs a mid grey (#828282 or darker) that no iPhone control draws. The rest are regular rather than medium because on Windows the browser draws Segoe UI's medium with its semibold face, so medium beside semibold showed no difference there. The labels read at 21:1 (light) and 6.0:1 (dark) on the thumb, and 12.8:1 or better on the track.
- **A new choice moves nothing.** Every label is laid out at its semibold width, chosen or not, by an invisible copy of zero height in its `::after` (`content: attr(data-label)`). So a choice never shifts a neighbour, the thumb or the row, though semibold letters are wider than regular ones. Being invisible, the copy isn't read into the radio's name.
- **Widths:** segments share the width equally, or with `proportional` each is as wide as its label plus an equal share of the room left (the seven egg sizes, where "Jumbo" sits beside "S"). No segment is ever narrower than its label: the row wraps onto a second line instead.
- **Behaviour:** native radio buttons styled as segments.

### Inputs / Fields
Forms are laid out like iPhone Settings.
- **Sections:** rows on `surface-raised` with 12px corners, under a footnote header in uppercase `label-2`, with an optional footer and the error Save found in that section (footnote, `destructive`), which the field at fault points to (`aria-describedby`).
- **Rows:** at least 44px. A row holding one field is that field's label, so a tap anywhere on the row lands in the field.
- **Text fields:** Body (17px), transparent, values right-aligned, placeholders in `label-2`.
- **Money fields:** the ₱ sits inside the field, grey with the placeholder while the field is empty (so "₱0.00" reads as one hint). At rest the amount is grouped like money everywhere else ("2,135.00"); while the field has focus it shows the plain digits being typed ("2135.00"). Commas typed or pasted in are dropped as they arrive, so the form only ever holds plain digits. The field is as wide as its text, up to 160px.
- **Stepper:** − and + in 32px `fill` circles inside 44px targets, sized in px, around a 48px count field; − rests at 40% at zero.
- **Switch:** a 51 × 31px track with a 27px white knob that slides over 200ms (ease-out), drawn over a real checkbox with `role="switch"`. On, the track is the tint (6.0:1 against the row in light mode, 4.9:1 in dark). Off, it is `label-3` in light mode, 3.26:1 against the white row, which passes WCAG 1.4.11's 3:1 for parts of a control; in dark it is `label-2`, lighter than the row (4.9:1).
- **Date:** a `fill` pill naming the day the way the app names days ("Today", "Yesterday", "Wed, Dec 2"), with the real date field invisible over the whole row, so a tap opens the phone's own picker. A cleared date reads "None" in `label`, because `label-2` on the pill measures 3.7:1 in dark mode.
- **Note:** an optional line of up to 500 characters whose hint names what usually goes in it: "Customer or note" on a sale, "Supplier or note" on an expense.
- **Search** (Activity): a 44px field in `fill` with 10px corners, a 17px search glyph at the left, the hint "Search notes, sizes, items" in `label` at 60%, and the app's own 44px clear button (the browser's × is hidden).
- **Sign in:** an inset list with two rows, Username (no auto-capitalisation) and Password, with a 44px show/hide button (eye, eye-off).

### Navigation
- **Tab bar:** a capsule 16px in from the sides, at least 64px tall, up to 400px wide from 768px, resting just above the home indicator, in the surface colour at 80% over a 24px blur, with a hairline edge and Bar Float. Overview (wallet) and Activity (list) are links with `aria-current`: 24px icons over Caption 2 labels at 500, the current tab in tint and the other in `label-2` (`label` on hover). The + sits between them. The bar is drawn straight into `<body>`, so a screen sliding in with a transform can't carry it along.
- **Large title and compact bar:** each tab opens with its 34px title (on the Overview, the account button at the right: a 36px initial in a 44px target). Once the title has slid fully under the place where the compact bar sits, the 44px bar fades in over 150ms (ease-out): a centred 17px title on the same material, with a hairline under it. The bar is hidden from screen readers, which already have the title.
- **Tabs:** switches are instant, and each starts the tab at its top. Activity lives at `#activity`, so Back returns to the Overview.

### Sheets
Every task opens in a sheet over the tab it came from: Add, an entry's details (and Edit), and the account.
- **Motion:** on a phone the panel rises from the bottom on a spring (stiffness 250, damping 26, mass 0.8), which settles in about 250ms and lands without a visible bounce, and drops away in 200ms (ease-in). On a wide screen the modal fades in over 200ms and scales up from 96% on the same spring. The backdrop fades with it.
- **Top bar:** a 36 × 5px grabber in `label-3`, then a row at least 44px tall: a leading button (Cancel), the title (Headline, centred), a trailing button (Save, Done). Narrower than 18rem, with large text, the buttons take the first line and the title the second.
- **Dragging:** only the grabber and top bar drag, so scrolling a form never closes it. Let go past 120px, or faster than 500px a second, and the sheet closes; anything gentler springs back.
- **Height:** every sheet is as tall as its content on a phone, capped at the smaller of 92dvh and the visible height minus 8px. The account sheet holds only three things, so it's short. The Add sheet keeps one height across Sale, Expense and Harvest: the three forms stay mounted in one grid cell, with the ones not showing invisible and inert, so the sheet is as tall as the tallest form and its top bar and type control never jump under the finger (the shorter forms leave space below them).
- **Closing:** Cancel, a tap beside the panel (a press that starts and ends there), Escape, Back and a swipe all take the same path: never in the middle of a save, and when there's unsaved input, the alert asks first ("Discard this sale?": Keep editing or Discard). A sheet that's saving can't be dismissed; if the browser forces it shut, it opens again at once with focus where it was. Focus returns to whatever opened the sheet.
- **Focus:** a sheet opens with focus on its title, never on a button. Left to itself, `showModal()` focuses the first button (Cancel, or Done or Save), and on a phone, where a tap gives the button that opened the sheet no focus of its own, the browser draws the keyboard ring around that button, so it looked pressed. The title is also what a screen reader should read first, and the first Tab from it reaches the top bar. The title draws no ring (`.dialog-title:focus`), because it's text, not a control.
- **Details:** a 48px tile, the amount in Sheet Amount, and for a sale "Paid" in `positive` or "Unpaid · utang" in `pending`, each with a 17px icon; then the entry's rows on raised lists; then its actions as full-width text rows (Mark as paid, Edit, Delete).
- **Account:** Done in the top bar, then a 56px initial, "Signed in as" and the username, and a red Log out row, with no confirmation, because signing back in is quick. Done comes first, so the first Tab from the title reaches it rather than Log out.

**The One History Path Rule.** Each sheet adds a browser history entry, so the phone's Back closes it, and Activity adds one, so Back returns to the Overview. Every one of these changes goes through `client/src/lib/appHistory.js`, never straight to `history`. The reason: `history.back()` doesn't happen when it's called. The browser goes back a moment later and only then fires `popstate`, and anything pushed in that moment goes astray: Chromium still steps back from the entry that was current when `back()` was called, skipping the new entry and leaving it where Back can't reach, and the late `popstate` looks like the owner pressing Back, so a sheet opened in that moment (+ tapped just after another sheet closed, or just after the Overview tab) would take it for one and close at once. `appHistory.run()` makes each change straight away unless one of the app's own steps back is still on its way, in which case it waits for that step to land. A `popstate` the app caused is recognised as the app's, so only the owner's own Back and Forward reach the sheets. Its one rule: call `appHistory.back()` only while an entry the app pushed is current. In the same spirit, the sheet and the alert ignore a `close` event that arrives after they've opened again, because the browser announces a close late (up to half a second on a slow phone).

### Alert Dialog
A question with two answers, over everything, a sheet included.
- **Look:** 270px wide, 14px corners, the raised surface, Modal shadow. A Headline title (with an optional footnote message), then two buttons side by side under a hairline: the safe answer (tint, at 600) and the action (tint, or `destructive` for Discard and Delete). Pressed or hovered, a button takes `fill`, rounded to its own outer corner.
- **Behaviour:** focus starts on the title, as in a sheet, and the first Tab reaches the safe answer; Escape answers it, and so does Back over an entry's details, leaving the sheet open; focus returns where it was. Both buttons draw the inset focus ring.

### Toasts
Brief good news, one at a time ("Sale saved", with the total, and "· for Dec 2" when back-dated).
- **Look:** centred 12px above the tab bar, at most 360px wide: a capsule in `label` with text in `bg` (dark in light mode, light in dark), subhead at 500, with the Toast shadow. It fades and slides 8px in over 200ms (ease-out), and hides after 4 seconds.
- **Behaviour:** announced politely (`role="status"`), and only once: while a sheet or alert is open, the toast shows inside that dialog at the same spot on screen, and a toast that moves between hosts isn't announced again. Errors never go in a toast.

### Interaction States
- **Hover and pressed:** text and glyph buttons dim to 70% and 50%; filled buttons brighten to 110% and darken to 90%; tappable rows and alert buttons take `fill`; quick actions dim to 60%.
- **Focus:** see Focus Ring.
- **Disabled:** the chart's ‹ › at the ends (30%), the stepper's − at zero (40%), action rows while another action runs (50%). Controls that must keep keyboard focus are `aria-disabled` rather than disabled, and ignore the press.
- **Busy:** every save, delete and mark-paid shows that it's working: a 17px spinner and the action in progress ("Saving…", "Marking…", "Deleting…", "Signing in…"), with the bar button in `label-2`. Nothing appears in the ledger until the server confirms it, and a failed save keeps everything typed.
- **Selected:** the segment thumb and semibold label; the brand-green chip; the chart's band and semibold label; the table's filled row; the current tab in tint.

### Loading, Refresh, Error and Empty States
- **First load:** the Overview's own shape in `fill` blocks (the title, the account circle, the period control, up in the title row from 1100px, then the card, four circles, the chart and two lists), with the tab bar's outline and the fade. Only a slow opacity pulse says "loading", and under reduced motion the blocks stay still. It also covers the sign-in check, so a reload flows straight into the Overview.
- **Slow refresh:** the screen keeps its data; after 3 seconds a small "Updating…" pill with a spinner appears under the title, on the surface colour (on `fill` its grey text measured only 4.1:1).
- **Refresh failed:** a banner over the last good data: "Couldn’t refresh. Showing what was loaded before.", with Retry.
- **Banners:** `role="alert"`, the surface colour (raised inside sheets), 12px corners, a 20px alert glyph in `destructive`, subhead text, and an optional text action whose 44px target adds no height. A banner stays until the problem is gone. Save failures show one inside the sheet, above the form.
- **Nothing could load:** a full screen: a 24px alert glyph, "Couldn’t load the ledger" (Title 3), a body that names the cause and the recovery, and a filled Retry. When the failure carried no reason of its own, the body reads "Your records are kept online and didn’t come through this time. Check your connection, then retry."; a failure with its own words (a lapsed session, a server message) shows those. The craft floor asks errors to name the problem and the recovery, and the generic fallback ("Could not load your records. Please retry.") only repeated the heading. The app recognises that fallback by its exact wording, because `client/src/lib/useLedger.js` doesn't change; the smoke test fails if the two drift apart.
- **Sign-in errors:** under the button, in `destructive` subhead: "Wrong username or password." or "Could not log in. Please try again."
- **Empty:** the card shows ₱0.00 and "No entries yet"; the chart shows its zero line and "No entries yet"; the Details rows read "—"; the breakdowns and Latest collapse to one line each ("No sales this week", "No entries yet. Tap + to record a sale."); the quick actions stay. In Activity an empty list says so in one line, and a search with no match offers Clear search.

### Screen Transition
Signing in and out slides the whole screen: the new one fades in from 14px to the side over 360ms (ease-out), the old one leaves 8px the other way in 130ms, inert as it goes. The first screen of a visit never animates in, and the tabs never slide.

### Browser Surfaces
The parts the browser draws are themed from the palette too.
- **Scrollbars:** `scrollbar-color` gives a `label-2` thumb on a transparent track. Chromium then draws thin, rounded standard scrollbars in that grey over the page colour, in both themes. The value is inherited, so a sheet's scrollbar and the chart table's sideways one get the same thumb. Once the app picks the colour, WCAG's exception for the browser's own controls no longer applies and the thumb needs 3:1 against what it's drawn on (1.4.11). `label-2` gives 4.7:1 on the page and a sheet and 5.2:1 on the table's card in light mode; 7.3:1 on the page and 5.9:1 on a sheet or card in dark. `label-3`, used before, measured 2.9:1 on the light page and sheet, and 2.8:1 on a dark sheet or card. `scrollbar-gutter: stable` keeps the page from shifting when a scrollbar appears, and `<html>`'s background makes the gutter the page's own grey. The chip row hides its scrollbar.
- **Selection:** the tint at 30%, so selected text stays readable in both themes. **Caret:** the tint.
- **Links:** the underline sits 0.15em below the text, clear of descenders.
- **Theme:** `color-scheme: light dark`, so the browser's own controls match; `theme-color` is #F2F2F7 in light mode and #000000 in dark, and the manifest's `theme_color` and `background_color` are #F2F2F7.
- **Numerals:** tabular in tabular data (see the Figures Rule).

## Do's and Don'ts

### Do:
- **Do** use the tokens through their utilities (`bg-surface`, `text-label-2`, `border-separator`), so the theme flips underneath. Only places a utility can't reach (the chart's SVG, the card's gradient, the scroll-edge fade) read the variables with `var()`.
- **Do** keep every text pairing, placeholders included, at 4.5:1 or better: `label-2` on white and raised surfaces, `label` at 60% on `fill`.
- **Do** keep tap targets at 44px or more (56px for quick actions and the +, 36px for the period control and chips, 40px for form segments).
- **Do** size lucide icons at 24px (tab bar, quick actions, the +, the error screen's alert), 20px (tiles, the chart's ‹ ›, banners, the password toggle) or 17px (inline), at a 2px stroke; the change pill's arrow, at 1em and a 2.5 stroke, is the one exception.
- **Do** let a row's value or control wrap under its label, kept at the right, when large text leaves no room.
- **Do** keep icon-only controls in px, and everything with text in rem.
- **Do** put errors in a banner near what failed, and keep toasts for good news.
- **Do** show progress on every save, delete and mark-paid, and keep the owner's input when a save fails.
- **Do** route every history change through `appHistory.run()`.
- **Do** write an inset focus ring as plain CSS beside the global rule in `client/src/index.css`, like the alert's.
- **Do** put CSS animation behind Tailwind's `motion-safe:`, and let `motion` follow `MotionConfig reducedMotion="user"`; there is deliberately no global rule that cancels motion.

### Don't:
- **Don't** use `label-3` for any text, placeholders included (3.3:1 on white), or for the scrollbar thumb (2.9:1 on the page).
- **Don't** raise the change pill's wash above 14%, or move the pill up the card: this rule dates from the blue card, where even 14% measured about 4.1:1 at the top edge; on the black card it has ample margin, but keep it for a quiet wash.
- **Don't** use Unicode glyphs or emoji as icons; draw them with lucide.
- **Don't** mark the pill's direction with red or green; they fail on the card.
- **Don't** give lists or cards shadows, or use a coloured shadow in dark mode.
- **Don't** animate anything on first load: the hero doesn't roll in and the bars don't grow in. Tab switches stay instant.
- **Don't** let the hero wrap or clip; it steps 48, 40, 34px and then shrinks, and skips its roll when a frame can't fit.
- **Don't** use the chart colours for text, or give each expense category its own colour.
- **Don't** call `history.pushState`, `replaceState` or `back` directly.
- **Don't** put a fixed height on anything that holds text.
- **Don't** add height above the wide Overview's columns lightly: in a 1280×800 window the chart clears the fade by 9px at rest. The refresh banner or the "Updating…" pill already push it back under the fade until the page scrolls.
- **Don't** dock the tab bar at the top on wide screens, or drop the scroll-edge fade under it.
- **Don't** give a screen the bars without the scroll padding, or size the bars anywhere but their CSS variables: keyboard focus would land under them again.
- **Don't** let the thumb alone mark the chosen segment, or let a choice change a segment's width: keep the semibold label and its `::after` copy together.
- **Don't** bring back the cream, barnwood and yolk look or a serif face, or a grid of stat tiles over a line chart.

## Departures from the Spec

The spec, `docs/superpowers/specs/2026-12-04-banking-style-redesign-design.md`, says in §15 that impeccable's craft floor wins any conflict with it and that each change is noted here. The spec's own §10 ("Every text pairing meets WCAG AA"; layouts hold at 200% text) also outranks the values given elsewhere in it. These are the places where the build differs from what the spec says, and why.

1. **Placeholders use `label-2`, not `label-3`.** §8 gives `--label-3` the job "placeholders only". It measures 3.3:1 on white (2.3:1 on the dark raised surface), under the 4.5:1 that §10 and the craft floor's "placeholder text ≥4.5:1" require. `label-2` gives 5.2:1 and 4.9:1. The cost: hints read one step darker than stock iOS.
2. **The search field's hint is `label` at 60%.** On the grey `fill`, even `label-2` measures 4.1:1 in light mode. The label colour at 60% gives 5.3:1 (6.8:1 in dark) and still reads as a hint.
3. **The change pill's wash is 14%, not 18%.** §7.1 asks for white text on white at 18%. Measured against the blue behind the pill, 18% gave 4.3:1 in light mode, under the 4.5:1 that 13px text needs; 15% gave 4.56:1, and 14% gives 4.65:1. In dark mode it went from 5.4:1 to 5.9:1. The cost: the wash reads a little lighter than specified.
4. **The pill's direction is a drawn arrow, not "▲".** §7.1's examples write the direction as a text triangle ("▲ ₱5,120.00 vs Nov"). The craft floor refuses "Unicode glyphs or emoji standing in for an icon system", so the pill uses lucide's up and down arrows: white, 1em, and hidden from screen readers, which still hear "Up …" or "Down … compared with …". The arrow's stroke is 2.5 rather than §8's 2, to sit with the semibold text.
5. **The expense note's hint is "Supplier or note".** §7.2 gives the expense form "Date and Note, as for sales", which would show "Customer or note". The craft floor's copy rule, the product's own language, wins: "Customer" names nobody on an expense. Sales keep "Customer or note".
6. **The font stack is declared, `ui-sans-serif` first.** §8 asks for Tailwind's default `font-sans` stack. Tailwind 4.3.3's default starts at `-apple-system` and skips `ui-sans-serif`, so `client/src/index.css` declares `ui-sans-serif, system-ui, sans-serif` and the emoji fonts. The same system fonts resolve.
7. **Values wrap under their labels at large text.** §9.2 has a breakdown row's label and value share one line. They do at normal sizes; when large text leaves no room, the value wraps under the label, at the right, as list and form rows do (§10: layouts hold at 200%).
8. **The chart's text is a fixed 11px.** §8 sizes text in rem. The chart's SVG labels stay at 11px so the plot keeps its fixed 180px + 24px geometry; the Table view carries every value in rem text.
9. **The hero sometimes skips its roll, and keeps shrinking past 34px.** §8 has the hero roll for about 300ms when the period changes, and step down from 48px to 40px, then 34px. When a frame of the roll couldn't fit the card at the final size (a huge figure stepping down to a short one), the new figure replaces the old instead; and a figure too long even at 34px shrinks continuously. Both keep the figure from ever clipping. Judging the size on the widest-digit copy also means a figure in the shrink range can be up to about 3.7% smaller than a judgement on tabular digits would give (see the Widest Digit Rule).

Some things are additions the spec doesn't mention, rather than changes to it: the `thumb` colour, and the chosen segment's semibold label; the scroll-edge fade, with the scroll padding that keeps keyboard focus out from under the bars; on wide screens, the sticky left column and the period control in the title row; the themed browser surfaces; the plain shadow under the + in dark mode; the alert's inset focus ring; and the error screen's body text (§15 leaves error copy to the builder).

## Provenance

The app icon is drawn once, in code, and rendered from that drawing. Every shipping raster comes from the same source and the same run:

| File | Pixels | Shape | Source | Renderer | Regenerate with | Rendered |
|---|---|---|---|---|---|---|
| `client/public/icon-192.png` | 192 × 192 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-04, commit 7d6a80c |
| `client/public/icon-512.png` | 512 × 512 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-04, commit 7d6a80c |
| `client/public/icon-maskable-512.png` | 512 × 512 | full-bleed square (RGB); manifest purpose `maskable` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-04, commit 7d6a80c |
| `client/public/apple-touch-icon.png` | 180 × 180 | full-bleed square (RGB), which iOS rounds itself; linked from `client/index.html` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-04, commit 7d6a80c |

- **The drawing:** a 512 × 512 square in brand green (#007A3D), with a corner radius of 113 for the rounded variants, and a white egg drawn as four curves, wider at the bottom than the top, spanning x 120 to 392 and y 96 to 424. The egg's farthest point is about 168 from the centre, inside the 205 radius that a maskable icon must keep clear. The same script writes `client/public/favicon.svg` (the rounded drawing, as text), which the browser tab and the sign-in screen's icon use.
- **The renderer:** for each size, `render-icons.mjs` opens a fresh headless browser through `cdp.mjs` with the viewport exactly the icon's size at 1 device pixel per CSS pixel and a transparent default background, loads the drawing, and saves a PNG screenshot. `cdp.mjs` takes Microsoft Edge first, then Chrome; set `EGGY_BROWSER` to use another Chromium browser.
- **Dates:** the four PNGs and `favicon.svg` were first rendered on 2026-12-04, in commit 7d6a80c ("Add the blue app icon set and refresh the service worker cache"), and re-rendered in brand green on 2026-12-08 with the Maya-style palette, when the service worker cache moved to `eggy-static-v3`.
- **To change the icon:** edit the numbers in `render-icons.mjs`, never the PNGs, and run the command from the repository root. Then bump `CACHE_NAME` in `client/public/sw.js`: the service worker serves these unhashed files from its cache first, so an installed app would otherwise keep the old icon.
