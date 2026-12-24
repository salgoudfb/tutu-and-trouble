import test from 'node:test';
import assert from 'node:assert/strict';
import { Puzzle } from '../src/tv/puzzles.ts';
import { Paths, stops } from '../src/tv/paths.ts';
import { Tree } from '../src/tv/tree.ts';

test('oak replays use three entirely new questions', () => {
  const t = new Tree();
  t.shuffle();
  for (let i = 0; i < 60; i++) {
    const before = t.questions;
    t.shuffle(before);
    assert.ok(t.questions.every((x) => !before.includes(x)));
  }
});
test('replay is the default, with a home alternative, for every game', () => {
  for (const stop of stops) {
    const p = new Paths();
    p.location = stop;
    p.finish(1);
    assert.ok(p.stars.has(stop));
    assert.equal(p.decide(0.25, 1, true), 'replay');
    p.decide(0.1, 0, false);
    assert.equal(p.decide(0.1, 1, true), 'home');
  }
});
test('patterns have three solvable rounds with unlimited retry', () => {
  const q = new Puzzle('pattern');
  for (let i = 0; i < 3; i++) {
    assert.equal(new Set(q.cards).size, 3);
    assert.ok(q.answer >= 0);
    const choices = [...q.cards];
    const wrong = (q.answer + 1) % 3;
    q.cursor = wrong;
    q.advance(0.1, 0, true);
    q.advance(2, 0, false);
    assert.equal(q.round, i);
    assert.ok(q.ready);
    assert.deepEqual(q.cards, choices);
    assert.equal(q.cursor, wrong);
    q.cursor = q.answer;
    q.advance(0.1, 0, true);
    q.advance(2, 0, false);
  }
  assert.ok(q.done);
});
test('memory ignores double taps and keeps pairs after mistakes', () => {
  const q = new Puzzle('pairs');
  q.advance(3.2, 0, false);
  const pick = (i: number) => {
    q.cursor = i;
    q.advance(0.1, 0, true);
  };
  const match = (i: number) => {
    pick(i);
    pick(q.cards.lastIndexOf(q.cards[i]!));
    q.advance(2, 0, false);
  };
  pick(0);
  pick(0);
  assert.equal(q.second, -1);
  match(0);
  const left = q.cards.map((_, i) => i).filter((i) => !q.matched.has(i));
  pick(left[0]!);
  pick(left.find((i) => q.cards[i] !== q.cards[left[0]!])!);
  q.advance(2, 0, false);
  assert.equal(q.matched.size, 2);
  for (const i of left) if (!q.matched.has(i)) match(i);
  assert.ok(q.done);
});
