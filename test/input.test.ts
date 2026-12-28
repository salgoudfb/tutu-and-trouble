import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Held } from '../src/pad/held.ts';
import { asInput, asPadHello, parseJson } from '../src/shared/protocol.ts';
import { PadGate } from '../src/tv/input.ts';

test('input is bounded', () => {
  assert.deepEqual(asInput({ seq: 42, x: 1, act: false }), { seq: 42, x: 1, act: false });
  assert.deepEqual(asInput({ seq: 1, x: 0, act: true, worldX: 900 }), { seq: 1, x: 0, act: true });
  for (const bad of [null, [], 'x', {}, { seq: 1, x: 2, act: false }, { seq: 1, x: NaN, act: false }, { seq: -1, x: 0, act: false },
    { seq: 1.5, x: 0, act: false }, { seq: 1, x: '1', act: false }, { seq: 1, x: 0, act: 1 }]) assert.equal(asInput(bad), undefined);
  assert.equal(parseJson('{'), undefined);
  assert.equal(asPadHello({ t: 'join', token: 'short' }), undefined);
});

test('stale and repeated sequence numbers are ignored', () => {
  const gate = new PadGate();
  gate.receive({ seq: 5, x: 1, act: false }, 0);
  gate.receive({ seq: 4, x: -1, act: false }, 10);
  gate.receive({ seq: 5, x: -1, act: false }, 10);
  assert.equal(gate.direction(20), 1);
});

test('movement stops 250 ms after the last packet', () => {
  const gate = new PadGate();
  gate.receive({ seq: 0, x: 1, act: false }, 1000);
  assert.equal(gate.direction(1249), 1);
  assert.equal(gate.direction(1250), 0);
  gate.receive({ seq: 1, x: 1, act: false }, 1300);
  assert.equal(gate.direction(1301), 1);
});

test('the paw fires once per press', () => {
  const gate = new PadGate();
  gate.receive({ seq: 0, x: 0, act: true }, 0);
  assert.equal(gate.takePress(), false, 'already held while joining');
  gate.receive({ seq: 1, x: 0, act: false }, 1);
  gate.receive({ seq: 2, x: 0, act: true }, 2);
  gate.receive({ seq: 3, x: 0, act: true }, 3);
  gate.receive({ seq: 4, x: 0, act: false }, 4);
  assert.equal(gate.takePress(), true, 'a tap between two frames counts');
  assert.equal(gate.takePress(), false);
});

test('a returning pad starts its sequence again', () => {
  const gate = new PadGate();
  gate.receive({ seq: 900, x: 1, act: false }, 0);
  gate.reset();
  assert.equal(gate.direction(1), 0);
  gate.receive({ seq: 0, x: -1, act: false }, 1);
  assert.equal(gate.direction(2), -1);
});

test('fingers: newest arrow wins, falls back, slides, and works with the paw', () => {
  const held = new Held();
  held.press(1, 'left');
  held.press(2, 'right');
  assert.equal(held.x, 1);
  held.press(3, 'paw');
  assert.deepEqual([held.x, held.act], [1, true]);
  held.release(2);
  assert.equal(held.x, -1);
  held.slide(1, 'right');
  assert.equal(held.x, 1);
  held.slide(1, undefined);
  held.slide(1, 'paw');
  held.slide(9, 'left');
  assert.equal(held.x, 1);
  held.clear();
  assert.deepEqual([held.x, held.act], [0, false]);
});
