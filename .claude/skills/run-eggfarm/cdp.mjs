// Minimal Chrome DevTools Protocol client for driving the Egg Farm Ledger in
// a headless Chromium-based browser (Edge or Chrome) — no Playwright needed.
// Requires Node 22+ (global WebSocket and fetch).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const BROWSER_CANDIDATES = [
  process.env.EGGY_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];

export function findBrowser() {
  const found = BROWSER_CANDIDATES.find((candidate) => candidate && fs.existsSync(candidate));
  if (!found) throw new Error('No Edge/Chrome/Chromium found. Set EGGY_BROWSER to the browser executable.');
  return found;
}

// The keys page.press() knows. Chrome acts on a synthetic key (Tab moves
// focus, Enter activates) only when it carries the Windows virtual key code
// too, and a key that types a character also needs that character as `text`.
const KEYS = {
  Escape: { code: 'Escape', keyCode: 27 },
  Enter: { code: 'Enter', keyCode: 13, text: '\r' },
  Tab: { code: 'Tab', keyCode: 9 },
  ArrowLeft: { code: 'ArrowLeft', keyCode: 37 },
  ArrowRight: { code: 'ArrowRight', keyCode: 39 },
  ArrowUp: { code: 'ArrowUp', keyCode: 38 },
  ArrowDown: { code: 'ArrowDown', keyCode: 40 },
  ' ': { code: 'Space', keyCode: 32, text: ' ' },
  Home: { code: 'Home', keyCode: 36 },
  End: { code: 'End', keyCode: 35 },
};

// Launches a fresh headless browser (throwaway profile) and returns a page
// handle. Defaults to an iPhone-sized viewport, since the app is phone-first.
export async function launch({ width = 390, height = 844, dpr = 2, mobile = true } = {}) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eggfarm-browser-'));
  const args = [
    '--headless=new',
    // Port 0 = the browser picks a free port and writes it to
    // DevToolsActivePort in the profile, so parallel runs never collide.
    '--remote-debugging-port=0',
    `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--hide-scrollbars', '--force-color-profile=srgb',
  ];
  // Untested here: Chromium usually refuses to start as root in a Linux
  // container without this.
  if (process.platform === 'linux') args.push('--no-sandbox');
  const proc = spawn(findBrowser(), [...args, 'about:blank'], { stdio: 'ignore' });
  const exited = new Promise((resolve) => proc.once('exit', resolve));

  let port;
  for (let i = 0; i < 300 && !port; i++) {
    try {
      port = Number(fs.readFileSync(path.join(profileDir, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || undefined;
    } catch { /* not written yet */ }
    if (!port) await sleep(100);
  }
  if (!port) { proc.kill(); throw new Error('Browser did not start (no DevToolsActivePort after 30s)'); }

  // Edge lists hidden internal pages (e.g. edge://sync-confirmation-dialog)
  // as "page" targets too, so open a dedicated tab instead of picking one.
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
      if (res.ok) target = await res.json();
    } catch { /* endpoint not ready */ }
    if (!target) await sleep(100);
  }
  if (!target) { proc.kill(); throw new Error('Could not open a browser tab over DevTools'); }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  let routing = null; // { from, to } while page.route() is on
  let failing = null; // { prefix, after } while page.failRequests() is on
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} ${msg.error.data || ''}`.trim()));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      consoleErrors.push(d.exception?.description || d.text);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    } else if (msg.method === 'Fetch.requestPaused') {
      // page.route() and page.failRequests() pause every matching request;
      // each must be answered (failed, or sent on) or it hangs forever.
      const { requestId, request } = msg.params;
      if (failing && request.url.startsWith(failing.prefix)) {
        setTimeout(() => send('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' }).catch(() => {}), failing.after);
      } else {
        const url = routing && request.url.startsWith(routing.from) ? routing.to + request.url.slice(routing.from.length) : undefined;
        send('Fetch.continueRequest', { requestId, url }).catch(() => {});
      }
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  // Pauses the requests page.route() and page.failRequests() are after, and
  // only those: Fetch.enable replaces the whole list each time it's called.
  const pauseRequests = () => {
    const prefixes = [routing?.from, failing?.prefix].filter(Boolean);
    return prefixes.length
      ? send('Fetch.enable', { patterns: prefixes.map((prefix) => ({ urlPattern: `${prefix}*` })) })
      : send('Fetch.disable');
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  let viewport = { width, height };
  // Emulation.setEmulatedMedia replaces the whole feature list on every call,
  // so remember both features and send both each time: setting one keeps the other.
  const media = { colorScheme: 'light', reducedMotion: 'no-preference' };
  const applyMedia = () => send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: media.colorScheme },
      { name: 'prefers-reduced-motion', value: media.reducedMotion },
    ],
  });
  // Pin light + no-preference up front: otherwise headless Edge/Chrome follow
  // the host OS theme, and the same script would give different results per
  // machine. Done here, not in each script, so the driver, smoke.mjs and
  // timing.mjs all start from the same place.
  await applyMedia();

  // `what` is a CSS selector, { text } (exact visible text or aria-label of a
  // button/link/label/input) or { textStartsWith } (e.g. "Unpaid" for the
  // "Unpaid (3)" filter).
  const finder = (what) => {
    if (typeof what === 'string') return `document.querySelector(${JSON.stringify(what)})`;
    const pool = `[...document.querySelectorAll('button, a, label, summary, [role=button], input, select')]`;
    if (what.textStartsWith) return `${pool}.find((el) => el.innerText?.trim().startsWith(${JSON.stringify(what.textStartsWith)}))`;
    return `${pool}.find((el) => el.innerText?.trim() === ${JSON.stringify(what.text)} || el.getAttribute('aria-label') === ${JSON.stringify(what.text)})`;
  };

  // The centre of the target (after scrolling it into view), once it is safe
  // to aim a real mouse at it. Waits until the target is (a) still — same
  // position on two checks 50ms apart, (b) not covered at its centre, and
  // (c) the page is no wider than its layout width. All three bit us: rows
  // gliding into place were drawn over a just-opened editor's Save button for
  // ~0.5s; and a slide-in that sticks out past the screen edge widens the
  // mobile viewport (innerWidth AND scrollWidth both jump, so compare
  // scrollWidth with clientWidth, which stays put), and a click aimed by CSS
  // position lands beside the button instead.
  const settledCentre = async (what, timeout, verb) => {
    const probe = `(() => {
      const el = ${finder(what)};
      if (!el) return null;
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      const top = document.elementFromPoint(x, y);
      const root = document.documentElement;
      return { x, y, covered: !(top === el || el.contains(top)), overflow: root.scrollWidth > root.clientWidth };
    })()`;
    const start = Date.now();
    let last = null;
    while (Date.now() - start < timeout) {
      const box = await evaluate(probe);
      if (box && last && !box.covered && !box.overflow && Math.abs(box.x - last.x) < 0.5 && Math.abs(box.y - last.y) < 0.5) return box;
      last = box;
      await sleep(50);
    }
    throw new Error(last ? `${JSON.stringify(what)} never settled (covered: ${last.covered}, page too wide: ${last.overflow})` : `nothing to ${verb} for ${JSON.stringify(what)}`);
  };

  return {
    send,
    evaluate,
    consoleErrors,
    sleep,
    get viewport() { return viewport; },
    async goto(url) {
      await send('Page.navigate', { url });
      for (let i = 0; i < 200; i++) {
        if ((await evaluate('document.readyState').catch(() => '')) === 'complete') return;
        await sleep(50);
      }
    },
    async setViewport(w, h) {
      viewport = { width: w, height: h };
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile });
    },
    // Emulates prefers-color-scheme and/or prefers-reduced-motion.
    async setMedia({ colorScheme, reducedMotion } = {}) {
      if (colorScheme) media.colorScheme = colorScheme;
      if (reducedMotion) media.reducedMotion = reducedMotion;
      await applyMedia();
    },
    // Sends the page's requests whose URL starts with `from` to the same path
    // under `to` instead, without the page noticing. The built app calls its
    // API at a fixed origin (client/.env's VITE_API_URL is baked in at build
    // time), so this is how a second mock on another port gets the app's API
    // calls. route(null) stops it.
    async route(from, to) {
      routing = from ? { from, to } : null;
      await pauseRequests();
    },
    // Fails the page's requests whose URL starts with `prefix`, `after` ms
    // after they're sent, as if the phone had lost its signal mid-request
    // (the page sees fetch reject, as it would offline). failRequests(null)
    // lets requests through again.
    async failRequests(prefix, { after = 0 } = {}) {
      failing = prefix ? { prefix, after } : null;
      await pauseRequests();
    },
    // Slows or cuts the page's network the way a phone's connection does:
    // `latency` ms is added to every request, `offline` fails them all. Done
    // in the browser, so it needs nothing from the mock API. setNetwork({})
    // puts the network back to normal.
    async setNetwork({ offline = false, latency = 0 } = {}) {
      await send('Network.emulateNetworkConditions', { offline, latency, downloadThroughput: -1, uploadThroughput: -1 });
    },
    // Fails every request matching these URL patterns ("*" is a wildcard), as
    // if that one endpoint were down while the rest of the network works.
    // blockUrls([]) lifts the block. (The service worker never handles
    // /api/*, so the block reaches the ledger fetch.)
    async blockUrls(patterns) {
      await send('Network.setBlockedURLs', { urls: patterns });
    },
    // Skips the sign-in form: the mock API treats `token=demo` as logged in.
    async setLoginCookie() {
      await send('Network.setCookie', { name: 'token', value: 'demo', domain: 'localhost', path: '/' });
    },
    // A selector, or { text } matched case-insensitively against the page's
    // visible text — innerText applies CSS text-transform, so text
    // styled uppercase reads as capitals.
    async waitFor(what, timeout = 15000) {
      const check = typeof what === 'string'
        ? `!!document.querySelector(${JSON.stringify(what)})`
        : `!!document.body && document.body.innerText.toLowerCase().includes(${JSON.stringify(what.text.toLowerCase())})`;
      const start = Date.now();
      while (Date.now() - start < timeout) {
        if (await evaluate(check).catch(() => false)) return;
        await sleep(50);
      }
      throw new Error(`timed out after ${timeout}ms waiting for ${JSON.stringify(what)}`);
    },
    // Real mouse events at the element's centre, so React handlers, :active
    // styles and motion's tap logic all fire. Waits for the target to settle
    // first (see settledCentre).
    async click(what, timeout = 5000) {
      const { x, y } = await settledCentre(what, timeout, 'click');
      for (const type of ['mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      }
    },
    // Moves the mouse onto the element's centre without pressing, the way a
    // desktop mouse rests on something. Hover styles and pointer handlers
    // fire with pointerType "mouse", as they would for a real mouse. Waits for the target to settle
    // first, like click.
    async hover(what, timeout = 5000) {
      const { x, y } = await settledCentre(what, timeout, 'hover');
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    },
    // Presses the mouse at the element's centre, moves it by (dx, dy) in small
    // steps and releases. The steps matter: a card starts to move only after a
    // few pixels of travel.
    async drag(what, dx, dy, steps = 10) {
      const { x, y } = await settledCentre(what, 5000, 'drag');
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
      for (let i = 1; i <= steps; i++) {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (dx * i) / steps, y: y + (dy * i) / steps, button: 'left', buttons: 1 });
        await sleep(16);
      }
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x + dx, y: y + dy, button: 'left', buttons: 0, clickCount: 1 });
    },
    // Where the middle of something is, once it's still and nothing covers it.
    centre: (what, timeout = 5000) => settledCentre(what, timeout, 'aim at'),
    // One raw mouse event, for a drag that has to stop half way and be looked
    // at: mouse('mousePressed', x, y), mouse('mouseMoved', …), mouse('mouseReleased', …).
    async mouse(type, x, y) {
      const down = type !== 'mouseReleased';
      await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: down ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 });
    },
    // One raw finger event, the same way: 'touchStart', 'touchMove' or
    // 'touchEnd' (which takes no position). The browser treats these as a real
    // finger: it scrolls, taps and long-presses by itself.
    async touch(type, x, y) {
      await send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    },
    // A finger that lands on something, waits `hold` ms, moves by (dx, dy) in
    // small steps and lifts. With no hold it's a swipe.
    async finger(what, dx, dy, { hold = 0, steps = 12 } = {}) {
      const { x, y } = await settledCentre(what, 5000, 'touch');
      await this.touch('touchStart', x, y);
      if (hold) await sleep(hold);
      for (let i = 1; i <= steps; i++) {
        await this.touch('touchMove', x + (dx * i) / steps, y + (dy * i) / steps);
        await sleep(16);
      }
      await this.touch('touchEnd');
    },
    // A real key press, down then up, so the browser's own default actions
    // run: Escape fires an open dialog's cancel event, Tab moves focus.
    // With `shift`, Shift is held through it (8 is Shift in CDP's modifier
    // bits), so Tab moves focus back instead.
    async press(key, { shift = false } = {}) {
      const def = KEYS[key];
      if (!def) throw new Error(`press knows ${Object.keys(KEYS).join(', ')}; not "${key}"`);
      const event = { key, code: def.code, windowsVirtualKeyCode: def.keyCode, nativeVirtualKeyCode: def.keyCode, modifiers: shift ? 8 : 0 };
      await send('Input.dispatchKeyEvent', def.text
        ? { type: 'keyDown', ...event, text: def.text, unmodifiedText: def.text }
        : { type: 'rawKeyDown', ...event });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
    },
    // Focuses the nth match, selects its content and types over it.
    // Input.insertText goes through the browser's input pipeline, so React's
    // onChange fires — assigning `el.value` would not.
    async type(selector, text, index = 0) {
      const found = await evaluate(`(() => { const el = document.querySelectorAll(${JSON.stringify(selector)})[${index}]; if (!el) return false; el.scrollIntoView({ block: 'center', behavior: 'instant' }); el.focus(); el.select?.(); return true; })()`);
      if (!found) throw new Error(`no element #${index} for ${selector}`);
      await send('Input.insertText', { text });
    },
    async scrollTo(y) { await evaluate(`window.scrollTo({ top: ${Number(y)}, behavior: 'instant' })`); },
    // The virtual mouse stays where it last clicked, so screenshots catch that
    // control's hover colour unless the pointer is moved off first.
    async mouseAway() { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 }); },
    // Viewport only, as the owner sees it: the lists scroll by themselves.
    async screenshot(file) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      return file;
    },
    async close() {
      ws.close();
      try {
        const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
        const browserWs = new WebSocket(webSocketDebuggerUrl);
        await new Promise((resolve) => { browserWs.onopen = resolve; browserWs.onerror = resolve; });
        browserWs.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
        // It writes to its profile until it has gone. Deleting that too soon
        // fails, or leaves a folder of some 15 MB behind on every run.
        await Promise.race([exited, sleep(5000)]);
      } catch { /* already gone */ }
      proc.kill();
      // Its helpers can hold profile files for a moment longer.
      for (let i = 0; i < 40; i++) {
        try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* still held */ }
        await sleep(250);
        if (!fs.existsSync(profileDir)) break;
      }
    },
  };
}
