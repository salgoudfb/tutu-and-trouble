import test from 'node:test';
import assert from 'node:assert/strict';
import { Apples } from '../src/tv/apples.ts';

test('one demonstration, no idle auto-win, then a gentle current after an attempt', () => {
  const a = new Apples();
  a.start();
  const heard = [];
  for (let i = 0; i < 800; i++) {
    const cue = a.advance(0.1, 0);
    if (cue) heard.push(cue);
  }
  assert.deepEqual(heard, ['eins']);
  for (let i = 0; i < 4; i++) {
    a.advance(0.05, 1);
    for (let k = 0; k < 200; k++) {
      const cue = a.advance(0.1, 0);
      if (cue) heard.push(cue);
    }
  }
  assert.deepEqual(heard, ['eins', 'zwei', 'drei', 'vier', 'fuenf', 'danke']);
  a.start();
  assert.equal(a.phase, 'done');
});
test('holding the trail arrow leaves the demonstration centred', () => {
  const a = new Apples();
  a.start();
  for (let i = 0; i < 48; i++) a.advance(0.1, 1);
  assert.equal(a.count, 1);
  assert.equal(a.basket, 640);
  a.advance(0.1, 0);
  a.advance(0.1, -1);
  assert.ok(a.basket < 640);
});
