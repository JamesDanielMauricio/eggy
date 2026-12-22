# The board: a Trello-like Egg Farm Ledger

Date: 2026-12-23. Status: the look and the way of working were approved by the owner in a clickable
sample ("yes. Once done, push to live"). This document turns that sample into a design a builder can
follow, and settles the parts the sample left out.

## Why

The owner asked for a completely different design **and** a different way of using the app, after
finding the Market colours look too rounded and three other directions wrong. Asked for an app they
enjoy, they chose Trello. The app must stay beginner friendly and modern, and nothing that works today
may break.

A board suits this farm because the list a sale sits in answers the question the farm asks most:
*has this been paid?*

## Goals

- Home, Records and the entry details become one screen: a **board** for a period, with four lists of
  cards.
- A first-time user can see whether the farm is making money, add a sale, and mark one as paid without
  being shown how.
- A typical sale is recorded on one phone screen, with no scrolling.
- Boxes and rounded things are both there, by one rule (see Shapes).

## Not goals

- No change to the server, the database, the API or any calculation. No new packages.
- No Trello name, logo or artwork. No new kinds of record, no custom lists, no card ordering by hand.
- No change to the phone's app icon.

## What would make it a failure

Money shown wrongly or counted twice; a record lost, or saved somewhere the owner didn't mean; a sale
that can only be marked paid by dragging; text too faint for bright sun.

## Approaches

1. **Board screens on today's foundations (chosen).** New screens and forms, but the same data
   loading, saving, history (Back) handling, price rules and wording helpers, which are already tested.
2. *Restyle today's screens as a board.* Less work, but Home, Records and Details are built round
   scrolling pages and tabs; bending them would leave two ways of working in one app.
3. *Ship the sample's code.* It redraws everything on every tap, has no loading, saving or failure
   states, and keeps its records in memory. It's a picture of the answer, not the answer.

## The board

A **period** is a board. Its lists, left to right:

| List | Holds | Line under the title | Button |
|---|---|---|---|
| Paid sales | paid sales dated in the period | `₱53,344.67, 23 sales` | Add a sale |
| Not paid yet (utang) | **every** unpaid sale from **any** date, oldest first | `₱4,770.00, not in your profit` | Add an unpaid sale |
| Expenses | expenses dated in the period | `−₱9,480.00, 3 expenses` | Add an expense |
| Harvest | harvests dated in the period | `11,240 eggs, 11 harvests` | Add a harvest |

Newest first in every list but Not paid yet, by date and then by when it was saved. The app opens on
this month's board.

**The band at the top**, darker than the board: the period's name (opens the list of periods), Search,
and the account button; then "You made" or "You lost", the amount, and one line comparing it with the
stretch before (today's wording and rules, `changeText`). When nothing at all is recorded, that line
is "Add your first card to a list below." On a range of dates it says how many records there are,
because there's nothing fair to compare with. A **Today** button at the right shows today's result
("+₱2,385.00", "−₱450.00" or "Nothing yet") and opens today's board; it's there on every board but
today's.

**A losing period** turns the whole band red, with a falling arrow and "You lost ₱7,080.00". The
amount has no minus sign, because "lost" says it.

**On a phone** one list shows at a time with the edge of the next, swiped sideways and snapping. Four
tabs under the band (Paid, Not paid *n*, Expenses, Harvest) jump to a list and show which one you're
on. **On a computer** (from 1000px) the four lists stand side by side and there are no tabs.

Each list scrolls by itself. It shows 40 cards, then "Show more". Day headings ("Today", "Yesterday",
"Wed, Dec 2") split every list but Not paid yet, with that day's total when it has two cards or more.
Where there isn't height for that (a phone on its side, very large text), a list keeps at least 18rem
and the page scrolls instead.

**Cards.** A coloured label (the egg size with its egg drawn to scale, or the expense item), what it
was ("9 trays + 10 pcs", "3 × ₱1,580.00", "1,041 eggs"), the amount (+ green, − red, plain when
unpaid; rejected eggs for a harvest) and the note. An unpaid card leads with the note, because that's
who owes ("No name added" when it's empty), and has a yellow tag ("Tue, Dec 15, 8 days ago") and a
**Mark as paid** button.

**Totals**, a button on each list but Not paid yet, unfolds the breakdowns Home has today, with each
part's share: sales by size with eggs, all sizes in eggs and trays, the average for one egg; expenses
by item; eggs harvested, rejected and good, and the usual harvest with its usual rejects.

A list's line and totals always add up **the cards it's showing**, also in a search: searching for a
customer's name shows what they owe under Not paid yet and what they've paid under Paid sales. Cards
show the whole note, however long.

**Empty lists teach:** "Sales you've been paid for go here.", "Sales you're still waiting to be paid
for go here." (or "Everyone has paid." once there are sales), "Feeds, medicine and anything else you
buy go here.", "The eggs you collect go here, day by day." With a search on: "Nothing here matches."

## Moving a sale between Paid and Not paid

- **Mark as paid** on the card, one tap. The other way round is in the card's form.
- **Dragging** a sale card onto the other list. A mouse drags at once; a finger **presses and holds**
  for 0.35s first, so swiping and scrolling still work. The held card lifts and tilts; the list it
  would land in is outlined in yellow. Near the left or right edge the board moves along, and on a
  phone the Paid and Not paid tabs take a drop too. A list's whole column takes it, also the empty
  space under a short list. Expenses and harvests don't drag: they have nowhere to go. Escape, or
  letting go anywhere else, puts the card back.
- The card moves **when the server confirms**, not before; until then it's faded and says "Saving…".
  Then: "Marked as paid. ₱2,385.00 now counts as profit in December 2026." with **Undo** for 7 seconds.
- If it fails, the card stays where it was and a message with "Try again" stays on the board. It names
  the sale, or all of them when several failed, and Try again is for all. A sale that was deleted on
  another device goes from the board, and the message says so.
- A sale whose form is open with something typed in it isn't moved: "Save this sale or close it first."
- The board stays where it is, so several debts can be settled in a row, even when the sale belongs to
  another month; the message names that month.
- A card whose own form is open can't be moved: the form is where its paid choice is being made, and
  saving it would undo the move.

## Adding and changing

Tapping a list's button, or a card, opens its form. **On a phone** it fills the screen: a strip at the
top names the list it goes in and shows the card taking shape. **On a computer** it's a panel at the
right, the lists stay usable, and the card takes shape in its list with a dashed outline.

**Sale:** egg size (seven round buttons, each with its egg to scale); Trays and Loose eggs with − and
+; one Price box with "Per tray / Per egg / Total" and the other two worked out under it, after the
egg count ("270 eggs: ₱8.83 per egg, ₱2,385.00 in total"); "Did they pay?" Paid / Not yet (utang);
Date; Note, which becomes "Who owes you?" when unpaid. **Expense:** what you bought, how many, one
Price box (For each / Total), date, note. **Harvest:** trays and loose eggs harvested, trays and loose
eggs rejected, the good eggs worked out, date.

The Save button names the record and the money ("Save sale: ₱2,385.00") and is always in view when
there's room for it. The whole sale form, paid or unpaid, fits 390×664 and 360×640 with no scrolling.

- **Prices start empty.** The sample filled in the last price; today's app deliberately doesn't ("each
  sale's price is typed"). That rule protects money, so it stays. The last size and item still carry over.
- **The date** starts on today, or, on a past board **the owner opened**, on its last day (yesterday's
  board adds to yesterday). Only a board that was already over **when it was opened** counts: one left
  open past midnight adds to the new day. Nor does a board the app moved to by itself, to show a card
  just saved: the next card starts on today. The date is named in the preview, and in the message after
  saving when it isn't today.
- Changing Per tray / Per egg / Total only changes which price the box shows. What was typed last stays
  the one the others are worked out from, as today, and a typed or saved price never changes with the size.
  An expense works as it does today: only the price of each is kept, so a new quantity changes the
  total. Save, the preview and the card all show the money that will really be kept (₱1,000 for 3 is
  kept as 3 × ₱333.33, ₱999.99).
- **Every rule for a valid record stays** (whole numbers; a price is needed but may be 0; totals under
  1e18; rejected can't pass harvested; a date), except one addition: a harvest with both harvested
  boxes blank is refused ("Enter how many eggs you harvested."). Typing 0 is still allowed.
- **After saving**, the board goes to the period and list the card is in, and the card is outlined for
  a moment: "Saved in Paid sales." or "Changes saved."
- **Closing with something typed** (✕, Escape, Back) closes the form and says "The sale was not
  saved." with **Keep editing** for 7 seconds, which brings it all back. On a computer, opening another
  card meanwhile asks first: "Save this sale or close it first." Tapping Add in those 7 seconds opens
  an empty form with the offer in it: "Your last sale wasn't saved. Bring it back".
- **A double tap does one thing.** For 0.45s after a form or a board opens or closes, or an unpaid card
  leaves its list, presses don't count: the second tap would land on something not seen yet.
- **Nothing closes while a save runs.** A failed save says why in the form and keeps everything typed.
- **Opening a card** shows its form filled in, "Added Dec 3, 2026, 4:12 PM" at the end, Save changes
  and Delete. A harvest can't be changed (the server has no way to), so it shows its figures and says
  "A harvest can't be changed. If it's wrong, delete it and add it again."
- **Delete asks first** ("Delete this sale? This can't be undone."). The sample offered Undo instead,
  but the server can't bring a deleted record back, only make a new one with a new "added" time. For
  the same reason a saved record's message has no Undo: undoing it would delete it without asking.

## Other periods

The period's name opens **Your months**: "All time, you made ₱…", a Days / Weeks / Months / Years /
Dates choice, and one row a period, newest first, with its name, result, paid sales and expenses, eggs
harvested, how many are not paid, and a bar (green for profit, red for a loss, none for nothing). The
all-time line opens a board of all dates, which is every record in one place. It replaces the chart: the
same comparison, readable without axes. Today's period says "So far". Weeks, months and years are
listed from the first record to the latest one or today, whichever is later, so a record dated ahead
can be reached; days only when they hold records, plus today. 60 rows, then "Show more". **Dates**
asks for a first and last day ("Pick both dates.", "The first date must come before the last one.").

Search covers every record of every date: what it is, size, item, note, amount and date. While
there's something typed the band says "12 records match, from all dates" instead of a result that
isn't about them, and each phone tab shows how many of its cards match.

## Signing in

A blue screen with a very large "Egg Farm Ledger", "Sign in to the farm's ledger", and six eggs from
Extra Small to Jumbo standing on the top edge of the form. Username and Password are labelled boxes,
with the show-password eye; the error sits under the password; one green Sign in button. How signing
in works doesn't change. The account button shows the account's first letter and opens "Signed in as
…" with Sign out, because several accounts share the ledger.

## Loading and no internet

- **Loading:** the board's own shape in grey blocks, in this month's colour, so nothing jumps.
- **The first load fails:** a full screen, "Couldn't load the ledger", what to do, and Retry.
- **A refresh fails:** the board stays, with "Couldn't refresh. Showing what was loaded before." and Retry.
- **A slow refresh:** "Updating…" in a strip under the band.
- An entry deleted elsewhere closes its form and says so.

## Shapes

**If you tap it, it's rounded. If it holds information or takes typing, it's a box.** Never both in
one element, and no slants or cut corners.

| | Corner |
|---|---|
| Lists, boxes you type in, labels, tags, messages, menus, bars, the form panel, the sign-in form | 4px |
| Cards | 11px |
| Buttons, tabs, choices | full pill |
| − and +, close, show password, egg-size buttons | circle |
| Today button | 16px |
| Account button | egg |

A band as wide as the screen is rounded only at the corners that meet the page (the top band's bottom
corners, the phone sign-in form's top corners).

## Colour and type

The approved sample's palette, unchanged; its values are in `client/src/index.css`. Each board has a colour by its month (teal, olive, purple, blue in
turn; December, years and ranges are blue), always under white text. Green #1B7A4A is for the buttons
that add or save, yellow #F4C94B for what's highlighted, red for money out and losses. Light and dark
follow the phone. Text is 4.5:1 or better and controls 3:1 or better, checked by a test. Colour is
never alone: a sign, a word or an icon says it too.

One typeface, **Archivo** (68 KB, kept in the app, its licence beside it), because it's sturdy, has a
₱, and its figures line up. Nothing under 14px; fields 16px or more.

## Finding your way without a mouse or by ear

Each list is one Tab stop, then ↑ and ↓ move through its cards. Every drag has a button that does the
same. Messages are announced. Focus goes into a form when it opens and back to where it was when it
closes. Targets are 44px or more. Reduced motion turns off the slides, the tilt and the outline's
fade, not the information. At 200% text everything can still be reached and read.

**Back** closes whatever opened last (form, search, account menu, list of periods), one at a time, and
never leaves the app while something is open.

## What stays the same

Records and how they're saved, profit (unpaid sales never count), price rounding, weeks from Monday,
comparisons, refreshing on return, 400-day sign-in, working offline up to the data, sharing one ledger.

## Where today's features went

Home's figure, comparison, paid sales, expenses → the band and the lists. Unpaid row → the Not paid
yet list and its count. Details and breakdowns → Totals. Chart and period stepper → Your months.
Latest records and Records → the lists, and the all-dates board. The three Record buttons and the
switch between kinds inside a form → each list's own Add button (knowingly: on a phone an expense or a
harvest is a tab and a tap, as in the approved sample). Filters → the lists, search and Totals. Entry details → the
card's form. All-time profit → Your months.

## Checks before it goes live

Unit tests for every rule above that isn't drawing; browser checks for signing in, each form, moving a
sale both ways by mouse and by press-and-hold, failures at each save, Back, search, periods, empty and
losing boards, 320–1440px, 200% text, light and dark; a look at every screen; a fresh reviewer over
the whole change. Everything must pass on `main` before it's pushed.

## Left to the builder

File names, component boundaries, exact timings, and any wording not quoted here.
