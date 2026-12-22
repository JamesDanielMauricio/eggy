import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const DARK = '@media (prefers-color-scheme: dark)';
const tokensIn = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1], m[2]]));
const light = tokensIn(css.slice(css.indexOf(':root {'), css.indexOf(DARK)));
const dark = { ...light, ...tokensIn(css.slice(css.indexOf(DARK), css.indexOf('@theme inline'))) };

const TONES = ['blue', 'teal', 'olive', 'purple'];
const LABELS = [
  'size-extra-small', 'size-small', 'size-medium', 'size-large', 'size-extra-large', 'size-jumbo', 'size-reject',
  'item-feeds', 'item-fly-trap', 'item-medicine', 'item-others',
];
const PAIRS = [
  // Reading.
  ...['ink', 'muted'].flatMap((text) => ['list', 'card', 'drop'].map((ground) => [text, ground, 4.5])),
  ...['soft', 'softer'].map((ground) => ['ink', ground, 4.5]),
  ['money-in', 'card', 4.5], ['money-out', 'card', 4.5], ['money-out', 'list', 4.5], ['money-out', 'out-ground', 4.5],
  ['card', 'ink', 4.5], // a chosen choice is written in the card's colour on ink
  ...LABELS.map((label) => ['label-ink', label, 4.5]),
  ['label-ink', 'tag', 4.5], ['label-ink', 'yolk', 4.5],
  // White words on a coloured board, its band, a loss, and what sits on them.
  ...TONES.flatMap((tone) => [['white', tone, 4.5], ['white', `${tone}-deep`, 4.5]]),
  ...['loss', 'loss-deep', 'action', 'action-hover', 'action-press', 'toast'].map((ground) => ['white', ground, 4.5]),
  ['tag', 'toast', 4.5],
  // The chosen tab: read easily, and told from the others at a glance.
  ['label-ink', 'chosen', 4.5], ...[...TONES.map((tone) => `${tone}-deep`), 'loss'].map((ground) => ['chosen', ground, 3]),
  // Edges, bars and outlines that carry meaning on their own.
  ['edge', 'card', 3], ['edge', 'list', 3], ['bar-profit', 'list', 3], ['bar-loss', 'list', 3], ['draft', 'list', 3],
  // An egg is told from the colour behind it by its outline.
  ...LABELS.slice(0, 7).map((label) => ['label-ink', label, 3]),
];

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [theme, tokens] of Object.entries({ light, dark })) {
  test(`every colour pair the app draws is readable in ${theme} mode`, () => {
    const faint = PAIRS.flatMap(([top, ground, floor]) => {
      if (!tokens[top] || !tokens[ground]) return [`${top} or ${ground} is missing`];
      const ratio = contrast(tokens[top], tokens[ground]);
      return ratio >= floor ? [] : [`${top} on ${ground} is ${ratio.toFixed(2)}:1, needs ${floor}`];
    });
    assert.deepEqual(faint, []);
  });
}

test('every colour a tone or theme names is one the test can see', () => {
  for (const tone of TONES) assert.match(css, new RegExp(`data-tone='${tone}'\\]|:root \\{[^}]*--ground: var\\(--${tone}\\)`));
});

test('nothing of the last look is left', () => {
  assert.doesNotMatch(css, /Nunito|--(color-)?(surface|sale|expense|harvest|utang|on-kind|chart-[a-z]+|label-2|tint)\b/);
});
