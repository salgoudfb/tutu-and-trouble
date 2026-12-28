import { chefTimes, readOrder } from '../src/tv/chef.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cake } from '../src/tv/cake.ts';
import { Paths } from '../src/tv/paths.ts';
import { asInput, asTvMessage, isTray } from '../src/shared/protocol.ts';
import { PadGate } from '../src/tv/input.ts';
test('every birthday order has one solution and a fresh opening fruit on replay', () => {
  let previous = '';
  for (let i = 0; i < 200; i++) {
    const g = new Cake(previous);
    assert.notEqual(g.first[0], previous[0]);
    previous = g.first;
    for (let n = 0; n < 3; n++) {
      assert.equal(g.round, n);
      assert.equal(new Set(g.plates).size, 3);
      assert.equal(g.plates.filter((row) => [...(g.base + row)].sort().join('') === g.order).length, 1);
      assert.ok(g.order.length <= 8 && g.base.length >= 1);
      assert.equal(new Set(g.order).size, n === 0 ? 1 : 2);
      for (const phrase of readOrder(g)) assert.ok(phrase in chefTimes);
      const tray = g.tray;
      assert.ok(isTray(tray));
      g.advance(0.1, 0, false, (g.answer + 1) % 3);
      assert.equal(g.phase, 'oops');
      g.advance(0.8, 0, false);
      assert.equal(g.tray, tray);
      g.advance(0.1, 0, false, g.answer);
      assert.ok(isTray(g.tray));
      g.advance(4, 0, false);
    }
    assert.equal(g.phase, 'done');
  }
});
test('arrows select one plate per press, and the paw serves it', () => {
  const g = new Cake();
  const d = Math.sign(g.answer - g.cursor);
  g.advance(0.1, d, false);
  g.advance(0.1, d, true);
  assert.equal(g.phase, 'serve');
});
test('only three valid plate choices reach the TV and resets discard pending taps', () => {
  assert.ok(asTvMessage({ t: 'paw', paw: new Cake().tray }));
  assert.ok(!isTray('cake:p1:0:1:2:0'));
  assert.ok(!isTray('cake:p0:11111:2:1'));
  const gate = new PadGate();
  for (const plate of [0, 1, 2, -1, 3, '1']) {
    const msg = asInput({ seq: 1, x: 0, act: false, plate })!;
    gate.receive(msg, 1);
    assert.equal(gate.plate, [0, 1, 2].includes(plate as number) ? plate : undefined);
    gate.reset();
    assert.equal(gate.plate, undefined);
  }
});
test('a finished cake has its own persistent star and returns to the dessert map', () => {
  const p = new Paths();
  p.island=1;
  p.location = 'cake';
  p.finish(0);
  p.back(0, false);
  assert.equal(p.location, 'map');
  assert.ok(new Paths([...p.stars].join(',')).stars.has('cake'));
});


test('the chef reads the whole card in display order, never the missing quantity', () => {
  const g = new Cake();
  g.base = '00';
  g.order = '00000';
  assert.deepEqual(readOrder(g), ['welcome', 'erdbeere5', 'which']);
  g.round = 1;
  g.base = '22';
  g.order = '1222';
  assert.deepEqual(readOrder(g), ['kirsche1', 'zitrone3']);
  g.round = 2;
  g.base = '0011';
  g.order = '00001111';
  assert.deepEqual(readOrder(g), ['erdbeere4', 'kirsche4']);
});
