import test from 'node:test';
import assert from 'node:assert/strict';
import { Paths, stops } from '../src/tv/paths.ts';
import { PadGate } from '../src/tv/input.ts';
import { asInput } from '../src/shared/protocol.ts';

function visit(p: Paths) {
  p.choose(0.02, 0, true);
  for (let i = 0; i < 4; i++) p.choose(0.25, 0, false);
}
test('all paths are open from the start and a held direction moves once', () => {
  for (let i = 0; i < stops.length; i++) {
    const p = new Paths();
    const d = Math.sign(i - p.selected);
    while (p.selected !== i) {
      p.choose(0.1, 0, false);
      p.choose(0.1, d, false);
    }
    p.choose(0.1, d, false);
    visit(p);
    assert.equal(p.location, stops[i]);
    p.back(1, true);
    p.choose(0.1, 1, false);
    assert.equal(p.selected, i);
    assert.deepEqual([...p.stars], [stops[i]]);
  }
});
test('replays keep one star and early exits never award one', () => {
  const p = new Paths('tree,bridge,invalid');
  visit(p);
  p.back(0, true);
  p.choose(0.1, -1, false);
  visit(p);
  p.back(0, false);
  assert.deepEqual([...p.stars], ['tree', 'door']);
});
test('home consumes no paw press and ignores repeated network packets', () => {
  const gate = new PadGate();
  const packet = asInput({ seq: 1, x: 0, act: false, home: true })!;
  gate.receive(packet, 0);
  assert.equal(gate.takePress(), false);
  assert.equal(gate.takeHome(), true);
  gate.receive(packet, 50);
  assert.equal(gate.takeHome(), false);
});
