import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOLD_MS, dropList, edgeSpeed, isTap, pressBecomes, slideTo, whereOver } from '../src/lib/hold.js';

const press = (pointerType, distance, heldFor) => pressBecomes({ pointerType, distance, heldFor });

test('a mouse picks a card up as soon as it really moves', () => {
  assert.equal(press('mouse', 0, 5000), 'press', 'holding still is still a click');
  assert.equal(press('mouse', 5, 10), 'press', 'a shaky click');
  assert.equal(press('mouse', 6, 10), 'drag');
});

test('a finger has to hold still first, or it scrolls', () => {
  assert.equal(press('touch', 0, 100), 'press');
  assert.equal(press('touch', 9, 100), 'press', 'fingers are never quite still');
  assert.equal(press('touch', 11, 100), 'scroll');
  assert.equal(press('touch', 0, HOLD_MS), 'drag');
  assert.equal(press('touch', 9, HOLD_MS), 'drag');
  assert.equal(press('pen', 11, 100), 'scroll', 'a pen scrolls like a finger');
});

test('a slow tap is still a tap', () => {
  assert.equal(isTap('touch', 4), true);
  assert.equal(isTap('touch', 40), false);
  assert.equal(isTap('mouse', 0), false, 'a mouse that moved a card and brought it back changed its mind');
});

test('a sale goes between Paid and Not paid, and nowhere else', () => {
  assert.equal(dropList('owe', 'paid'), 'paid');
  assert.equal(dropList('paid', 'owe'), 'owe');
  for (const over of ['owe', 'expenses', 'harvest', undefined]) assert.equal(dropList('owe', over), null);
});

test('near an edge the board moves along, faster the nearer', () => {
  assert.equal(edgeSpeed(200, 0, 390), 0);
  assert.ok(edgeSpeed(380, 0, 390) > edgeSpeed(350, 0, 390));
  assert.ok(edgeSpeed(350, 0, 390) > 0);
  assert.ok(edgeSpeed(10, 0, 390) < 0);
  assert.equal(edgeSpeed(-30, 0, 390), edgeSpeed(0, 0, 390), 'no faster past the edge');
});

test('it moves as far on a quick screen as on a slow one, and no further than the other list', () => {
  const run = (frame) => { let at = 0; for (let t = 0; t < 240; t += frame) at = slideTo(at, 720, frame, 330); return at; };
  assert.ok(Math.abs(run(8) - run(16)) < 1);
  assert.ok(Math.abs(run(8) - 172.8) < 1, 'pixels a second, not pixels a frame');
  assert.equal(slideTo(325, 720, 16, 330), 330, 'Not paid lines up, and stays');
  assert.equal(slideTo(5, -720, 16, 330), 0);
  assert.equal(slideTo(600, 720, 16, 330), 600, 'already past it: no jump back');
  assert.equal(slideTo(600, -720, 10, 330), 592.8);
});

test('a card is over a list by its column, also in the empty space under a short one', () => {
  const box = { left: 0, right: 900, top: 150, bottom: 700 };
  const list = (key, left, bottom) => ({ key, left, right: left + 290, top: 150, bottom });
  const lists = [list('paid', 12, 260), list('owe', 312, 700), list('expenses', 612, 400)];
  const tabs = [{ key: 'paid', left: 10, right: 80, top: 100, bottom: 144 }, { key: 'owe', left: 84, right: 180, top: 100, bottom: 144 }];
  const over = (x, y) => whereOver({ x, y }, { box, lists, tabs });
  assert.deepEqual(over(100, 200), { key: 'paid', on: 'list' });
  assert.deepEqual(over(100, 650), { key: 'paid', on: 'list' }, 'under a list with one card');
  assert.deepEqual(over(100, 120), { key: 'owe', on: 'tab' });
  assert.equal(over(100, 50), null, 'up in the band');
  assert.equal(over(306, 300), null, 'between two lists');
  assert.equal(over(950, 300), null, 'past the lists, over the form at the side');
  assert.equal(whereOver({ x: 0, y: 0 }, { box, lists, tabs: [{ key: 'paid', left: 0, right: 0, top: 0, bottom: 0 }] }), null, 'tabs that are not drawn');
});
