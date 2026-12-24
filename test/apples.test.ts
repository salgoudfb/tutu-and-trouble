import test from 'node:test';
import assert from 'node:assert/strict';
import { Apples, numbers } from '../src/tv/apples.ts';

test('demonstration catches one and waiting alone never solves a round', () => {
  const a = new Apples();
  a.start();
  for (let i = 0; i < 800; i++) a.advance(0.1, 0);
  assert.equal(a.count, 1);
  a.advance(0.05, 1);
  for (let i = 0; i < 300; i++) a.advance(0.1, 0);
  assert.ok(a.count > 1 && a.count < a.target);
});
test('targets change, catches stay in bounds and an overshoot is recoverable', () => {
  let previous = 0;
  for (let run = 0; run < 100; run++) {
    const a = new Apples();
    a.start(previous);
    assert.ok(a.target >= 5 && a.target <= 10 && a.target !== previous);
    previous = a.target;
    const heard = [];
    let missed = false;
    for (let i = 0; i < 900 && a.active; i++) {
      const aim = a.final && a.bunch < 3 && !missed ? a.other : a.x;
      const dir = a.count && Math.abs(aim - a.basket) > 25 ? Math.sign(aim - a.basket) : 0;
      const before = a.count,
        voice = a.advance(0.1, dir);
      if (voice === 'zuviel') {
        assert.equal(before, a.count);
        missed = true;
      }
      if (voice) heard.push(voice);
      if (a.count !== before) {
        assert.ok(a.count - before > 0 && a.count - before <= 3);
        assert.equal(voice, numbers[a.count - 1]);
      }
    }
    assert.equal(a.count, a.target);
    assert.ok(heard.includes('fehlen'));
    assert.equal(heard.at(-1), 'danke');
    assert.equal(a.phase, 'done');
  }
});
