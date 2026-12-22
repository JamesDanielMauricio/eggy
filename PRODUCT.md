# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: the farm owner. They mostly open the app to review how the farm
is doing (sales, expenses and profit), often at the end of the day, and they also
record entries themselves. Other accounts can sign in, but every account shares
one ledger: there are no roles and no per-user records.

## Product Purpose

A private ledger for one egg farm in the Philippines. It records egg sales,
farm expenses and daily harvests, tracks sales that are still unpaid (utang),
and shows profit and how it is trending. Each month is a board, and every record
is a card in one of its lists.

Success means the owner can tell at a glance whether the farm is making money
and which way it is heading, and can record a typical entry quickly, without
scrolling, re-typing or doing arithmetic. Someone new to the app can do both
without being shown how.

## Positioning

It counts the way this farm sells:

- Eggs move in 30-egg trays plus loose pieces.
- A sale can be priced per egg, per tray or as a total, and the three stay
  linked.
- Eggs come in seven grades: Extra Small, Small, Medium, Large, Extra Large,
  Jumbo and Reject.
- Credit sales (utang) don't count towards profit until they are marked paid.

## Operating Context

- An installable phone web app (PWA) that also opens in desktop browsers. The
  app shell works offline; the data needs a connection.
- Money is in Philippine pesos (₱). The interface is in English and keeps
  Filipino words where they are the real words (utang).
- Customer names live in a sale's free-text note ("Aling Nena", a sari-sari
  store, a palengke stall). There is no customer list.
- Ledger shape in the synthetic sample data (unconfirmed for the real farm):
  - 1 to 2 sales a day, of a few to about 20 trays each.
  - Feed bought weekly, making up most of the expenses.
  - A harvest logged most days: about 900 to 1,100 eggs with a few dozen
    rejects.

## Capabilities and Constraints

- **Sales:** egg size, quantity as trays + loose eggs, price, paid or pending, date
  and an optional note. Price can be entered per egg, per tray or as a total,
  and the three stay linked.
- **Expenses:**
  - Item is one of Feeds, Fly Trap, Medicines/Vitamins or Others.
  - Quantity, price per item or total, date and an optional note.
- **Harvests:** eggs harvested, eggs rejected and the date.
- **Record actions:**
  - Sales and expenses can be edited; harvests can't.
  - Any record can be deleted.
  - An unpaid sale can be marked paid with a tap, or by dragging its card, and
    back again.
- **Reporting:**
  - Profit, which leaves unpaid sales out, compared with the period before.
  - Today's result, always in view.
  - A board for any day, week, month or year, any two dates, or all time.
  - What each list on it adds up to: paid sales by egg size, expenses by type,
    eggs harvested and rejected, the average harvest and price per egg.
  - Every unpaid sale, whatever its date, until it's paid.
  - Search across all dates.
- **Stack:** React 19, Vite and Tailwind CSS 4 on the client; Express, Drizzle
  and Postgres on Vercel for the API. The data model and API stay as they are for
  UI work.
- **Sign-in:** a sign-in lasts about 400 days.

## Brand Commitments

- **Name:** "Egg Farm Ledger".
- **Visual direction:** a board. The owner named Trello as an app they enjoy and
  chose its way of working (Dec 2026): lists, cards, and dragging a sale to
  Paid. The look is the farm's own: eggs drawn to scale, a strong colour for each
  month, Archivo lettering. Some things are boxes and some are rounded, by one
  rule, which the owner asked for after finding one look too round and the next
  too boxy. It replaces Market colours. `DESIGN.md` describes it.
- **Not Trello:** its name, logo and artwork are never used.
- **Quality bar:** it should sit comfortably next to the apps the owner uses every
  day. Their polish is the bar.
- **Themes:** light and dark, following the phone's setting.
- **Old identity:** the earlier cream, barnwood and yolk look is retired and
  is not a commitment.

## Evidence on Hand

Real farm data lives only in the production database and is never used for
design work. Design and testing use the synthetic data in
`.claude/skills/run-eggfarm/mock-api.mjs`. That data isn't real, so its figures
must never be quoted as the farm's own.

## Product Principles

1. **Profit and its direction lead.** The first screen answers "are we making
   money, and is it getting better?"
2. **Someone new can use it without help.** They can read the board and record a
   sale without being shown how: sentences before symbols, buttons that say
   what they do, and errors that say how to fix them.
3. **Recording is fast.** It takes few taps and carries sensible defaults
   forward, and a typical sale needs no scrolling.
4. **Speak the farm's units.** Use trays and loose eggs, sizes, ₱ and utang. Never make
   the owner do the math.
5. **Owed money is visible but never counted as profit.** The list a sale is in
   says whether it has been paid.
6. **It looks like this farm's own tool, not a template.**

## Accessibility & Inclusion

- **Phones in bright light:** earlier design notes in the code say the app is
  used on phones in bright light (unconfirmed). Keep contrast at WCAG AA or
  better, with large tap targets.
- **Input text:** at least 16px, so iOS doesn't zoom in on focus.
- **Motion:** respect the reduced-motion setting.
