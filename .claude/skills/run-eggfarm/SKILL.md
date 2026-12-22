---
name: run-eggfarm
description: Run, build, screenshot, smoke-test and time the Egg Farm Ledger (eggfarm) PWA in a headless browser against a mock API. Use when asked to start or launch the app, take screenshots of its UI, check a UI change in a real browser, run the end-to-end smoke test, or measure how fast the board loads. Never start the real server for this — server/.env points at the production database.
---

The Egg Farm Ledger is a React + Vite PWA (`client/`) backed by an Express API
(`server/`). Agents drive the **built client** in headless Edge/Chrome through
`.claude/skills/run-eggfarm/driver.mjs` (commands on stdin), against
`mock-api.mjs` — a fake of the API with seeded sample data. All paths below
are relative to the repo root.

**Do not run `server/` (`npm run dev`, `npm start`, `db:*`) to test UI work:
`server/.env`'s `DATABASE_URL` is the live Neon database.** The mock replaces it.

## Prerequisites

Verified on Windows 11 (Git Bash for the heredocs) with Node 24.14 and the
preinstalled Microsoft Edge 157. Needs Node 22+ (global `WebSocket`/`fetch`)
and any Chromium-based browser — no Playwright, Chrome or chromium-cli. The
driver finds Edge/Chrome in their standard locations; otherwise set
`EGGY_BROWSER=/path/to/browser`.

## Setup

```bash
npm install          # root postinstall also installs server/ and client/
```

## Build

```bash
npm run build --prefix client      # → client/dist (what the mock serves)
```

Rebuild after every client change; the scripts below serve `client/dist`.
For hot reload instead, see "Iterating with hot reload".

## Run (agent path)

**Full regression check** — signs in, then walks the board, the list of periods
and the search, adds a sale, an expense and a harvest, opens, changes and
deletes cards, moves sales between Paid and Not paid by button, mouse and
finger, breaks the network, presses Back, checks that everything fits small
screens and large text, and signs out. Exit 0 and "all checks passed" on
success, with screenshots of each screen:

```bash
node .claude/skills/run-eggfarm/smoke.mjs
node .claude/skills/run-eggfarm/smoke.mjs --only sale,moves   # just those sections
```

The checks run in sections, in this order: `signIn`, `board`, `periods`,
`search`, `sale`, `expense`, `harvest`, `cards`, `moves`, `network`, `back`,
`fits`, `signOut`. Each starts from this month's board, so `--only a,b` runs
`signIn` first (every other section needs a signed-in app) and then the named
sections, in the order above. `signOut` ends with the no-console-errors check.
Other options: `--out DIR`, `--dist DIR` and `--port N`. Later sections read
records that earlier ones saved to the mock, so a section run alone sees a
fresher ledger. If a section stops, `stopped-<section>.png` shows what it saw.

`--port` lets several runs go side by side, each with its own sections (a run
uses that port and the next one). Build the client with `VITE_API_URL=` (empty)
first, so it calls whichever port served it; see Gotchas. About four runs at
once is fine; with more, the timed checks (holding a card, gliding lists) can
miss their moment.

**Ad-hoc driving** — pipe commands; the driver starts the mock API on port
3000, runs them in a 390×844 phone viewport, then shuts everything down. It
stops at the first failing command and saves `failure.png`.

```bash
node .claude/skills/run-eggfarm/driver.mjs <<'EOF'
nav /
login
sleep 1200
screenshot board
click text=Add a sale
wait-for [data-editor]
screenshot sale
press Escape
eval document.querySelectorAll('[data-list="paid"] [data-card]').length
errors
EOF
```

Screenshots land in `<tmp>/eggfarm-run/` (the driver prints the full path;
`smoke.mjs` uses `<tmp>/eggfarm-run/smoke/`); `--out DIR` overrides. **Look at
them** — a passing run can still render wrong.

| command | does |
|---|---|
| `nav [/path]` | load the app (default `/`) |
| `login [user pass]` | fill the sign-in form (default `demo demo`), wait for the board, move the mouse away |
| `login-cookie` | set the session cookie instead (then `nav /` lands signed in) |
| `wait-for <css>` / `wait-for text=<text>` | wait up to 15s; text match is case-insensitive |
| `click <css>` / `click text=<label>` / `click text^=<prefix>` | click by selector, exact visible text or aria-label (`text=Expenses` = tab), or prefix (`text^=Not paid` for "Not paid 3") |
| `type <css> <text>` / `type-nth <css> <n> <text>` | replace a field's value (React-safe) |
| `hover <css>` / `hover text=<label>` | rest the mouse on an element without clicking (a desktop hover) |
| `press <key>` | send a key to the page: `Escape`, `Enter`, `Tab`, `Home`, `End` or an arrow (`ArrowDown`) |
| `back` | the phone's Back button (`history.back()`), then a short wait |
| `scroll <y>` / `scroll-to <css>` · `sleep <ms>` · `viewport <w> <h>` · `mouse-away` | as named |
| `media light|dark` / `motion reduce|no-preference` | emulate the colour scheme / the reduced-motion setting |
| `offline on|off` | cut or restore the phone's connection (done in the browser, so it works against any app URL) |
| `block <pattern|off>` | fail requests whose URL matches a pattern such as `*/api/ledger*`; `off` lifts it |
| `assert <js>` | fail the script when the page expression is falsy |
| `screenshot <name>` | viewport PNG → `<out>/<name>.png` |
| `eval <js>` · `text` · `errors` | print a JS result / the visible text / console errors |

Options: `--app URL` (default `http://localhost:3000`), `--no-mock`,
`--days N` (how many days of sample data the mock holds; default 60, `0` = an
empty ledger), `--width`/`--height`, `--out DIR`.

The mock's `--latency MS` option (the driver's and `mock-api.mjs`'s) is **not
safe**: it currently crashes on navigation (a known issue). To slow the API
down, use the browser instead: `page.setNetwork({ latency })` in `cdp.mjs`.

**Load-time measurement** — throttled phone profile (4× CPU, slow 4G, 250 ms
per API call); prints medians for when the result (`[data-board] .result-amount`) and the
first card (`[data-card]`) appear, on a first and a repeat visit (~1 min):

```bash
node .claude/skills/run-eggfarm/timing.mjs --runs 3
```

To compare versions, build each with `npx vite build --outDir <dir>` (run in
`client/`) and pass `--dist <dir>`. 

**App icons** — `render-icons.mjs` draws the egg icon (white egg on the brand
green) and writes `favicon.svg` plus `icon-192.png`, `icon-512.png`,
`icon-maskable-512.png` and `apple-touch-icon.png` into `client/public/`. Edit
the drawing in that script and re-run it; don't touch the PNGs by hand. Like
the driver it needs Edge/Chrome (the PNGs are screenshots of the SVG):

```bash
node .claude/skills/run-eggfarm/render-icons.mjs
```

**Pure logic, no browser** — most of `client/src/lib` (`board`, `drafts`,
`format`, `periods`, `salePricing`, ...) imports cleanly in Node:

```bash
node -e "import('./client/src/lib/format.js').then((m) => console.log(m.formatTrays(331)))"
```

### Iterating with hot reload

Run Vite in the background (port 5173), then point the driver at it — the
driver's mock still serves the API on 3000 and allows the cross-origin calls:

```bash
npm run dev --prefix client        # background; ready when :5173 answers
node .claude/skills/run-eggfarm/driver.mjs --app http://localhost:5173 <<'EOF'
nav /
login
screenshot dev-board
EOF
```

Stop Vite afterwards (PowerShell; it listens on IPv6 `localhost`, which port
lookups miss, so match the command line):

```powershell
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*vite*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

## Run (human path)

```bash
node .claude/skills/run-eggfarm/mock-api.mjs   # → open http://localhost:3000, log in demo / demo. Ctrl-C to stop.
```

## Test

```bash
npm test --prefix client    # node --test, pure logic
npm test --prefix server    # runs tsc first; the DB module is mocked
```

## Gotchas

- **`client/.env` sets `VITE_API_URL=http://localhost:3000`, and Vite bakes it
  into production builds too**, so a locally built `client/dist` always calls
  port 3000. That's why the mock serves both the files and the API on 3000.
  (Vercel has no `.env`, so the live build uses relative `/api`.)
- **Clicks only land once the target is still, uncovered and the page isn't
  wider than its layout.** `cdp.mjs` waits for all three. Two app bugs (fixed
  Nov 2026; `smoke.mjs` fails if either comes back) made clicks silently miss:
  rows gliding into place were drawn over a just-opened editor's Save/Cancel
  for ~0.5 s, and the login ↔ app slide-in (`x: 14px → 0`) stuck out
  past the screen, so the mobile viewport widened (innerHeight 844 → 875) and
  a click aimed by CSS position hit the form beside the button. To detect
  overflow compare `scrollWidth` with `clientWidth`: `innerWidth` grows along
  with the page, so `scrollWidth > innerWidth` never fires. Moving elements
  can still cover targets — replicate the wait if you write your own clicks.
- **`innerText` applies CSS `text-transform`**: text styled uppercase reads as
  capitals, hence case-insensitive text waits.
- **React inputs ignore `el.value = …`** — use `type` (CDP `Input.insertText`).
- **Never full-page screenshot**: the board is as tall as the screen and its
  lists scroll inside it, so there is no longer page to photograph. Scroll the
  list, then take a viewport shot.
- **The virtual mouse stays where it last clicked**, so screenshots can show a
  hover. `login` moves it away; `mouse-away` does it any time.
- **For 0.45s after a form or a board opens or closes, the app ignores presses**
  (`client/src/lib/settle.js`), so a double tap can't hit what it can't have
  seen. `driver.mjs` and `smoke.mjs` wait it out; a script of your own on
  `cdp.mjs` has to as well. A click made with `el.click()` isn't held back.
- **`page.click` presses with a mouse, `page.finger` touches** (`cdp.mjs`). They
  move cards differently: a mouse drags at once, a finger must hold for 0.35s
  (`{ hold: 450 }`), or the list scrolls.
- **Edge lists hidden internal pages (a sync dialog) as `page` targets** — the
  driver opens its own tab rather than taking the first one.
- **Sample data ends yesterday on purpose**: a day's cards are in the order
  they were saved (`createdAt`), so a sample card stamped later than "now" would
  sit above one you just added.
- **Choices (egg size, price, paid, kinds of period) are radios with opacity 0
  stretched over each label** — click by the label
  (`click text=Large`) rather than hunting for an `input`.
- **The service worker caches only what it fetched while active**, so the true
  "repeat visit" in `timing.mjs` is the third load.

## Troubleshooting

- **`Error: listen EADDRINUSE: address already in use :::3000`** — a previous
  mock (or the real dev server) still holds port 3000. Find it by command
  line, not by port (`netstat`/`Get-NetTCPConnection` missed it):
  `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*mock-api.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
- **A step "passes" but nothing happened** (form still open, still on sign-in)
  — the click hit something else mid-animation. Use `click` from `cdp.mjs`, or
  `wait-for` the settled state before acting.
