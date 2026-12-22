import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETTLE_MS, createSettle } from '../src/lib/settle.js';

function at() {
  let time = 1000;
  const settle = createSettle(() => time);
  return { settle, wait: (ms) => { time += ms; }, tap: () => { settle.press(); return settle.refuses(1); } };
}

test('a second tap lands on what has only just appeared, and is refused', () => {
  const { settle, wait, tap } = at();
  assert.equal(tap(), false, 'an ordinary tap');
  settle.start();
  wait(300);
  assert.equal(tap(), true);
  wait(SETTLE_MS);
  assert.equal(tap(), false, 'and soon taps work again');
});

test('a press that began too early stays refused, however long it takes', () => {
  const { settle, wait } = at();
  settle.start();
  wait(SETTLE_MS - 10);
  settle.press();
  wait(200);
  assert.equal(settle.refuses(1), true);
});

test('the end of the very press that opened something is refused too', () => {
  const { settle } = at();
  settle.press(); // held down, let go, and that opened a card
  settle.start();
  assert.equal(settle.refuses(1), true, 'its click comes last');
});

test('a click with no press before it, as a screen reader makes, is judged by its own moment', () => {
  const { settle, wait } = at();
  settle.press();
  settle.finish(); // that press became a scroll
  settle.start();
  assert.equal(settle.refuses(1), true);
  wait(SETTLE_MS);
  assert.equal(settle.refuses(1), false, 'not refused for ever');
});

test("a press's own time counts, but not one that makes no sense", () => {
  const { settle, wait } = at();
  wait(60_000);
  settle.start();
  wait(SETTLE_MS + 100);
  settle.press(61_100); // made 100 ms after the change, and heard late
  assert.equal(settle.refuses(1), true);
  for (const wrong of [0, -5, 1.7e12, NaN, undefined]) {
    settle.press(wrong);
    assert.equal(settle.refuses(1), false, `${wrong} would refuse every tap from now on, or none`);
  }
});

test('the keyboard is never refused', () => {
  const { settle } = at();
  settle.start();
  assert.equal(settle.refuses(0), false, 'Enter and Space click with a count of 0');
});
