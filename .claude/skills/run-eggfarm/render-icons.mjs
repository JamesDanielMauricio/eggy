// Draws the app icon (a white egg on brand green) and writes the five files
// the installed app needs into client/public/. This script is the one source
// of the drawing: change the numbers here and run it again, rather than
// editing the PNGs by hand.
//
//   node .claude/skills/run-eggfarm/render-icons.mjs
//
// favicon.svg is written as text. The PNGs are rendered by headless Edge/Chrome
// through the same driver the smoke test uses, so no image library is needed.
import fs from 'node:fs';
import path from 'node:path';
import { launch } from './cdp.mjs';
import { REPO_ROOT } from './mock-api.mjs';

const PUBLIC_DIR = path.join(REPO_ROOT, 'client', 'public');
const BRAND = '#007A3D'; // --brand in client/src/index.css

// An egg is wider at the bottom than the top, so its outline is four curves
// rather than an ellipse. It spans x 120-392 and y 96-424 of the 512 box,
// which keeps it inside the central 80% circle that a maskable icon must
// keep clear (radius 205 from the centre; the egg's farthest point is ~168).
const EGG = 'M256 96C336 96 392 216 392 296C392 376 332 424 256 424C180 424 120 376 120 296C120 216 176 96 256 96Z';

// `rounded` icons carry their own rounded corners (the corners stay
// transparent). The others are full-bleed squares because the phone cuts
// their shape itself: iOS rounds the home-screen icon, and Android masks a
// maskable one.
const drawing = (rounded) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512"${rounded ? ' rx="113"' : ''} fill="${BRAND}"/>
  <path d="${EGG}" fill="#FFFFFF"/>
</svg>
`;

const FILES = [
  { name: 'icon-192.png', size: 192, rounded: true },
  { name: 'icon-512.png', size: 512, rounded: true },
  { name: 'icon-maskable-512.png', size: 512, rounded: false },
  { name: 'apple-touch-icon.png', size: 180, rounded: false },
];

fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), drawing(true));
console.log('wrote favicon.svg');

for (const { name, size, rounded } of FILES) {
  // One browser per size: the viewport must be exactly the icon's size, at
  // 1 pixel per CSS pixel, or the PNG would come out scaled.
  const page = await launch({ width: size, height: size, dpr: 1, mobile: false });
  try {
    // Alpha 0 keeps the rounded corners transparent instead of white.
    await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const html = `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${drawing(rounded)}`;
    await page.goto(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    await page.screenshot(path.join(PUBLIC_DIR, name));
    console.log(`wrote ${name}`);
  } finally {
    await page.close();
  }
}
