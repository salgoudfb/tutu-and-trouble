import test from 'node:test';
import assert from 'node:assert/strict';
import { Trace, alphabet } from '../src/shared/trace.ts';
import { asInput, asTvMessage } from '../src/shared/protocol.ts';
import { Tree, letters } from '../src/tv/tree.ts';
import { Paths } from '../src/tv/paths.ts';
test('every letter survives the wire, reverse strokes, lifts and reconnection', () => {
  for (const letter of alphabet) {
    const guide = new Trace(letter),
      tv = new Trace(letter);
    guide.mark(0, 0);
    assert.ok(!guide.done);
    for (const b of [...guide.beads].reverse()) guide.mark(b.x + 12, b.y - 8);
    const packet = asInput({ seq: 1, x: 0, act: false, ink: guide.code })!;
    assert.ok(packet.ink);
    tv.merge(packet.ink);
    assert.ok(tv.done);
    assert.ok(asTvMessage({ t: 'paw', paw: tv.code }));
  }
  assert.equal(asTvMessage({ t: 'paw', paw: 'ink:A:' + '1'.repeat(150) }), undefined);
});
test('lone crossbar or missing crossbar cannot finish A', () => {
  const a = new Trace();
  for (const b of a.beads) if (!b.part) a.mark(b.x, b.y);
  assert.ok(!a.done);
});
test('the dessert menu exposes both puzzles beside the cake', () => {
  const p = new Paths();
  p.island=1;
  p.openMap();
  assert.equal(p.selectedStop,'cake');
  p.choose(0.1,-1,false);
  p.choose(0.1,0,false);
  assert.equal(p.selectedStop, 'pairs');

  p.choose(0.1, -1, false);
  assert.equal(p.selectedStop, 'pattern');
});
test('each oak menu has three distinct foods and just one right answer', () => {
  for (let i = 0; i < 150; i++) {
    const t = new Tree();
    t.shuffle();
    const prompts = new Set();
    for (t.round = 0; t.round < 3; t.round++) {
      prompts.add(t.target.letter);
      assert.equal(new Set(t.menu).size, 3);
      assert.equal(t.menu.filter((n) => letters[n] === t.target.letter).length, 1);
      assert.equal(letters[t.menu[t.target.goal]!], t.target.letter);
    }
    assert.equal(prompts.size, 3);
  }
});
