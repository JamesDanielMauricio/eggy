import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const DARK = '@media (prefers-color-scheme: dark)';
const tokensIn = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1], m[2]]));
const light = tokensIn(css.slice(css.indexOf(':root {'), css.indexOf(DARK)));
const dark = { ...light, ...tokensIn(css.slice(css.indexOf(DARK), css.indexOf('@theme inline'))) };

const GROUNDS = ['bg', 'surface', 'surface-raised', 'sheet', 'fill'];
const PAIRS = [
  ...['label', 'label-2', 'positive', 'destructive'].flatMap((text) => GROUNDS.map((ground) => [text, ground, 4.5])),
  ...['sale', 'expense', 'harvest', 'utang'].map((fill) => ['on-kind', fill, 4.5]),
  ['on-ink', 'positive', 3], ['on-ink', 'label-2', 3], // the switch's knob on its track, on and off
  ['on-ink', 'label', 4.5], ['label', 'utang-row', 4.5], ['label-2', 'utang-row', 4.5], ['up-text', 'up-bg', 4.5], ['pending', 'utang-row', 3],
  ...['chart-profit', 'chart-loss', 'chart-costs', 'chart-zero'].flatMap((bar) => ['surface', 'fill'].map((ground) => [bar, ground, 3])),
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
    for (const [top, ground, floor] of PAIRS) {
      assert.ok(tokens[top] && tokens[ground], `${top} or ${ground} is missing`);
      const ratio = contrast(tokens[top], tokens[ground]);
      assert.ok(ratio >= floor, `${top} on ${ground} is ${ratio.toFixed(2)}:1, needs ${floor}`);
    }
  });
}

test('the old accent, badge, thumb and faint-grey colours are gone', () => {
  assert.doesNotMatch(css, /--(color-)?(accent|on-accent|badge|thumb|label-3)\b/);
});
