import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOLD_MS, dropList, edgeSpeed, isTap, pressBecomes } from '../src/lib/hold.js';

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
