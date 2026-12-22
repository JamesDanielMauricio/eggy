---
name: "Egg Farm Ledger"
description: "The farm's books as a board: every record a card, in the list that says where its money is."
colors:
  white: "#FFFFFF"
  list: "#E9EDF2"
  list-dark: "#121A26"
  card: "#FFFFFF"
  card-dark: "#222D3D"
  ink: "#16233A"
  ink-dark: "#E9EFF7"
  muted: "#4A5970"
  muted-dark: "#AAB8CB"
  line: "#D5DBE4"
  line-dark: "#33415A"
  edge: "#77859B"
  edge-dark: "#7B8CA6"
  chosen: "#E9EDF2"
  soft: "#E1E7EE"
  soft-dark: "#2F3C50"
  softer: "#D3DBE6"
  softer-dark: "#3B4A61"
  money-in: "#14663F"
  money-in-dark: "#86DBAE"
  money-out: "#A3301C"
  money-out-dark: "#FFAA9A"
  out-ground: "#FBE9E5"
  out-ground-dark: "#46261F"
  action: "#1B7A4A"
  action-hover: "#14663F"
  action-press: "#0F5132"
  yolk: "#F4C94B"
  drop: "#FFF3CC"
  drop-dark: "#3A3420"
  draft: "#A97300"
  draft-dark: "#F4C94B"
  tag: "#FFDD8A"
  blue: "#2468B2"
  blue-dark: "#16395F"
  blue-deep: "#17487F"
  blue-deep-dark: "#0E2742"
  teal: "#1B6B6B"
  teal-dark: "#123F3F"
  teal-deep: "#114B4B"
  teal-deep-dark: "#0B2A2A"
  olive: "#4D671F"
  olive-dark: "#2F4013"
  olive-deep: "#374B14"
  olive-deep-dark: "#1F2B0B"
  purple: "#5D4CAB"
  purple-dark: "#352B66"
  purple-deep: "#433680"
  purple-deep-dark: "#241D49"
  loss: "#8E2A1A"
  loss-dark: "#5A1C12"
  loss-deep: "#631D12"
  loss-deep-dark: "#3F140D"
  bar-profit: "#1B7A4A"
  bar-profit-dark: "#3FA374"
  bar-loss: "#B23A24"
  bar-loss-dark: "#D9634C"
  toast: "#0E1829"
  label-ink: "#16233A"
  egg: "#FFF6E6"
  size-extra-small: "#F7BAD6"
  size-small: "#FFCB9A"
  size-medium: "#F9DF7B"
  size-large: "#BDE48F"
  size-extra-large: "#93DFCB"
  size-jumbo: "#9CC8FA"
  size-reject: "#D0D6DF"
  item-feeds: "#EBC68F"
  item-fly-trap: "#D3C5F6"
  item-medicine: "#F9B7AB"
  item-others: "#D0D6DF"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 750
    lineHeight: "0.97"
  result:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.375rem"
    fontWeight: 750
    lineHeight: "1.11"
  heading:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 750
    lineHeight: "1.875rem"
  name:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 650
    lineHeight: "1.5rem"
  base:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: "1.375rem"
  small:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: "1.3125rem"
  tiny:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
rounded:
  box: "4px"
  card: "11px"
  today: "16px"
  full: "9999px"
spacing:
  card-gap: "6px"
  list-gap: "10px"
  board-margin: "12px"
  form-margin: "16px"
components:
  add-button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    height: "46px"
  save-button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.white}"
    typography: "{typography.name}"
    rounded: "{rounded.full}"
    height: "50px"
  list:
    backgroundColor: "{colors.list}"
    textColor: "{colors.ink}"
    rounded: "{rounded.box}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "9px 12px 10px"
  size-tag:
    textColor: "{colors.label-ink}"
    typography: "{typography.tiny}"
    rounded: "{rounded.box}"
  due-tag:
    backgroundColor: "{colors.tag}"
    textColor: "{colors.label-ink}"
    typography: "{typography.tiny}"
    rounded: "{rounded.box}"
  field:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.base}"
    rounded: "{rounded.box}"
    height: "44px"
  choice-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.card}"
    rounded: "{rounded.full}"
    height: "44px"
  message:
    backgroundColor: "{colors.toast}"
    textColor: "{colors.white}"
    rounded: "{rounded.box}"
---

# Design System: Egg Farm Ledger

## Overview

**Creative North Star: "The Board"**

A month is a board, and every record is a card in one of four lists: Paid sales, Not paid yet (utang), Expenses, Harvest. The list a sale sits in answers the question the farm asks most, *has this been paid?*, and moving its card is how it gets paid. Over the lists, a band says what it all comes to: "You made ₱54,779.67".

The owner chose this way of working in December 2026, naming Trello as an app they enjoy, and approved it in a clickable sample. It replaces Market Colours, a page of round buttons and pills. It borrows how a board works and nothing of anyone's name, logo or artwork.

**Key Characteristics:**
- One strong colour fills the screen behind pale lists and white cards.
- Two kinds of shape, by one rule: what you tap is rounded, what holds something is a box.
- Eggs drawn to scale, from Extra Small to Jumbo, wherever a size is named.
- Archivo throughout: sturdy, with figures of one width, so amounts line up.
- Plain words: "You made", "Goes in Paid sales", "Did they pay?".

## Colors

All values are CSS variables in `client/src/index.css`, light and dark. `client/test/palette.test.js` reads that file and fails when a pair gets too close to tell apart.

### Board colours
A board takes its colour from its month: teal, olive, purple, blue, in turn, so another month is felt before it's read. December, years, ranges and all dates are blue. Each has a deeper shade for the band and the phone's tabs. White is written on all of them. The **chosen** tab is light with ink on it, in both themes, so it's never in doubt which list is showing.

**A losing period** turns the band red, with "You lost" and a falling arrow. The board behind it keeps its colour.

### Money
- **money-in** green with a +, **money-out** red with a −. An unpaid amount is plain ink with no sign, because it hasn't come in.
- **action** green is only for a screen's one main button: adding, saving, signing in.

### Attention
- **yolk** marks what's happening now: the list a card can be dropped on, a card just saved, selected text, the account button.
- **tag**, a paler yellow, marks what's owed: the count on the tab, the day it's been owed since.

### Labels
Each egg size and each thing bought has a colour of its own, always under `label-ink`, and the same in both themes, like real labels. They're named in `client/src/components/labelColours.js`.

### Named Rules
**Never Colour Alone.** A sign, a word or an icon says the same thing.
**Bright Sun.** Text is 4.5:1 or better, and edges, bars and outlines that carry meaning 3:1.

## Typography

**Archivo**, one variable font kept in the app (68 KB in two files, licence beside them). It has the ₱, and all its figures take the same width.

| Role | Size | Weight | Where |
|---|---|---|---|
| Sign-in name | 60px, less on small phones | 750 | "Egg Farm Ledger" |
| Result | 38px (32px on a computer) | 750 | the amount in the band |
| Heading | 22px | 750 | Your months, the loading error |
| Name | 18px | 650 | the board's name, a form's title, Save |
| Base | 16px | 400 / 650 | everything read or typed; 650 for names, buttons and amounts |
| Small | 15px | 400 / 650 | the line under a list's title, Totals |
| Tiny | 14px | 400 / 650 | labels, notes, dates, worked-out figures |

Sizes are in rem, so the phone's text size scales them. **Nothing is under 14px, and nothing typed in is under 16px** (iOS zooms in on smaller fields).

## Layout

- **On a phone** one list shows with the edge of the next beside it. Lists are swiped sideways and snap; four tabs jump between them and show which one you're on.
- **On a computer** (from 62.5rem, 1000px) all four lists stand side by side and the tabs go. Only Paid sales keeps a green Add button.
- The board is as tall as the screen and each list scrolls by itself. Where there isn't height for that, lists keep 18rem and the page scrolls.
- **A form** fills a phone's screen. On a computer it's a 396px panel at the right, and the lists make room and stay usable.
- Margins are 12px round the lists and 16px in a form. Cards sit 6px apart, and days 14px.
- `WIDE` in `lib/useWide.js` and the media query in `index.css` must be the same width.

### Named Rule
**One Phone Screen.** The whole sale form, paid or unpaid, fits 390×664 and 360×640 without scrolling. On a short screen the preview keeps its words and gives up its card, and the egg circles shrink.

## Elevation & Depth

Cards have a small, tight shadow, because they can be picked up. The form panel, menus, questions and messages float higher. A card being dragged is highest and tilts a little. Nothing else has a shadow.

## Shapes

**If you tap it, it's rounded. If it holds information or takes typing, it's a box.** Never both in one element, and no slants or cut corners. The owner arrived at this after finding one version too round and the next too boxy.

| | Corner |
|---|---|
| Lists, fields, labels, tags, messages, menus, questions, bars, the form panel, the sign-in form | 4px (`--radius-box`) |
| Cards | 11px (`--radius-card`) |
| Buttons, tabs, choices | full pill |
| −, +, close, show password, egg sizes | circle |
| Today | 16px |
| Account | an egg |

A band as wide as the screen is rounded only at the corners that meet the page.

## Components

### The Band
The board's name (opens Your months), search and account on one line; then "You made" or "You lost", the amount, and a line comparing it with the stretch before. **Today** shows today's result and opens today's board. While a search is typed, the band says "11 records match, from all dates" instead.

### Lists
A title, a line that adds up **the cards showing**, a Totals button (all but Not paid yet), the cards, and an Add button that stays put. Days have a heading, with the day's total when it has two cards or more. Not paid yet isn't split by day and holds every unpaid sale of any date, oldest first. 40 cards, then "Show more". An empty list says what goes in it.

### Cards
A label, what it was, the amount, the note. An unpaid card leads with who owes, then a yellow tag with the day and "Mark as paid". Tapping a card opens it. The form's preview, the board and the picked-up card are all drawn by `CardFace` in `RecordCard.jsx`.

### Moving a Card
A mouse drags at once; a finger holds for 0.35s first, so swiping and scrolling still work (`lib/hold.js`). The list it would land in turns yellow: its whole column counts, also the space under a short list, and the phone's tabs take a drop too. The card moves when the server confirms, not before, and the message has an Undo. **Every drag has a button that does the same.**

### Forms
- A strip in the board's colour names the list it goes in and shows the card taking shape. On a computer the draft appears in its list, with a dashed outline.
- **Egg sizes** are round, each with its egg to scale. **Counters** are a box between − and +. **Choices** are one pill with the chosen part filled with ink.
- **One price box**, with what it's for beside it and the other prices worked out below.
- **Save** names the record and the money: "Save sale: ₱2,385.00".
- An error sits under its field, says how to fix it, marks the box red and takes the focus there.
- Closing with something typed keeps it for 7 seconds, behind "Keep editing". Tapping Add in that time opens an empty form that offers it too: "Your last sale wasn't saved. Bring it back".

### Tapping Twice
When a form or a board opens or closes, or an unpaid card goes, presses don't count for 0.45s (`lib/settle.js`). Otherwise the second half of a double tap lands on something nobody has seen yet, and could mark a sale unpaid. The keyboard is never held back.

### Your Months
A row for each period: its name, its result, a bar (green for profit, red for a loss) and its figures. The same rows for days, weeks and years; any two dates; and a line for all time.

### Messages and Questions
A dark box near the bottom of a phone, or the top right of a computer: 4 seconds, or 7 with a button. A failure to move cards names them and stays until it's answered. Only deleting asks a question, because it can't be undone.

### Loading and Failing
Loading shows the board's own shape in grey blocks, made of the real words so nothing moves when they arrive. When nothing could load: what happened, what to do, Retry. A failed refresh keeps the board and says so above the lists.

### Signing In
The name very large on blue, and six eggs, smallest to biggest, standing on the form.

### Focus
A 3px ring inside the element, white on a coloured ground, for the keyboard only. A form or question puts focus on its title, which draws no ring because it isn't a control. Each list is one Tab stop, and ↑ ↓ move through its cards.

### Motion
A form rises in 0.22s, a message in 0.2s, and a card just saved drops 6px into place with a yellow outline. All of it is CSS inside `prefers-reduced-motion: no-preference`. Tapping a tab slides the lists, or jumps when motion is reduced.

## Do's and Don'ts

### Do:
- **Do** decide a shape by the rule: tapped, or holding something.
- **Do** put what decides something (which list, a total, a rule, what Back closes) in `client/src/lib` with a test, and keep the screens for drawing.
- **Do** use the tokens, and add new colour pairs to `palette.test.js`.
- **Do** use one word for one thing: sale, expense, harvest, profit, not paid (utang). "pcs" is for written-out quantities; the form says "Loose eggs".
- **Do** keep targets at 44px or more.
- **Do** draw icons with lucide, in the text's colour.
- **Do** give every layer that opens a `useBackLayer`, so the phone's Back button closes it.

### Don't:
- **Don't** make a drag the only way to do something.
- **Don't** show money as moved, saved or deleted before the server says so.
- **Don't** fill in a price. Each sale's price is typed.
- **Don't** count unpaid sales in any profit.
- **Don't** use yellow for decoration, or green for a second button on a screen.
- **Don't** put a fixed height on anything that holds text.
- **Don't** call `history.pushState`, `replaceState` or `back` directly (see `lib/appHistory.js`).
- **Don't** show another app's name, logo or artwork.

## Provenance

The app icon is drawn once, in code, and rendered from that drawing. Every shipping raster comes from the same source and the same run:

| File | Pixels | Shape | Source | Renderer | Regenerate with | Rendered |
|---|---|---|---|---|---|---|
| `client/public/icon-192.png` | 192 × 192 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/icon-512.png` | 512 × 512 | rounded corners, transparent outside them (RGBA); manifest purpose `any` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/icon-maskable-512.png` | 512 × 512 | full-bleed square (RGB); manifest purpose `maskable` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |
| `client/public/apple-touch-icon.png` | 180 × 180 | full-bleed square (RGB), which iOS rounds itself; linked from `client/index.html` | the drawing in `.claude/skills/run-eggfarm/render-icons.mjs` | headless Microsoft Edge, driven through `.claude/skills/run-eggfarm/cdp.mjs` | `node .claude/skills/run-eggfarm/render-icons.mjs` | 2026-12-08, commit 7b0e357 |

- **The drawing:** a 512 × 512 square in #007A3D (the green of the look the icon was drawn for), with a corner radius of 113 for the rounded variants, and a white egg drawn as four curves, wider at the bottom than the top, spanning x 120 to 392 and y 96 to 424. The egg's farthest point is about 168 from the centre, inside the 205 radius that a maskable icon must keep clear. The same script writes `client/public/favicon.svg` (the rounded drawing, as text), which the browser tab uses.
- **The renderer:** for each size, `render-icons.mjs` opens a fresh headless browser through `cdp.mjs` with the viewport exactly the icon's size at 1 device pixel per CSS pixel and a transparent default background, loads the drawing, and saves a PNG screenshot. `cdp.mjs` takes Microsoft Edge first, then Chrome; set `EGGY_BROWSER` to use another Chromium browser.
- **Dates:** the set was first rendered on 2026-12-04 (commit 7d6a80c, in blue) and re-rendered in green on 2026-12-08 (commit 7b0e357). The Maya retheme (commit 30f28bd) changed the `theme-color` and manifest colours to #FFFFFF and moved the service worker cache to `eggy-static-v4`. The board changed them to its blues (#17487F and #2468B2) and the cache to `eggy-static-v5`. The icon itself hasn't changed since.
- **To change the icon:** edit the numbers in `render-icons.mjs`, never the PNGs, and run the command from the repository root. Then bump `CACHE_NAME` in `client/public/sw.js`: the service worker serves these unhashed files from its cache first, so an installed app would otherwise keep the old icon.
