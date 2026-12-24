import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/tv/world.ts';

function encounter() {
  const world = new World();
  const tree = world.tree;
  const cues: string[] = [];
  const tick = (dir = 0, press = false) => {
    const cue = tree.advance(0.1, dir, press);
    if (cue) cues.push(cue);
  };
  const wait = (seconds: number, dir = 0) => {
    for (let i = 0; i < seconds * 10; i++) tick(dir);
  };
  tree.start();
  return { world, tree, tick, wait, cues };
}

test('no accidental movement from holding the trail arrow, no timeout', () => {
  const { tree, world, wait, cues } = encounter();
  wait(6, 1);
  assert.equal(world.paw, 'off');
  wait(30, 1);
  assert.equal(world.paw, 'off');
  assert.equal(tree.choice, -1);
  assert.equal(tree.hint, false);
  assert.equal(tree.round, 0);
  assert.deepEqual(cues.slice(0, 2), ['maus', 'maus']);
});
test('wrong food comes back and a hint remains until the right bite', () => {
  const { tree, world, tick, wait, cues } = encounter();
  wait(8);
  tick(-1);
  tick(0, true);
  assert.equal(world.paw, 'off');
  wait(1);
  tick(1, true);
  assert.equal(tree.choice, 0);
  wait(6);
  assert.ok(tree.hint && tree.ready);
  assert.deepEqual(cues, ['maus', 'banane', 'hatschi', 'maus']);
  tick(-1);
  tick(1);
  tick(0, true);
  wait(3);
  assert.equal(tree.round, 1);
  assert.equal(tree.hint, false);
});
test('three bites, one move per held arrow, then the path reopens', () => {
  const { tree, wait, tick, cues } = encounter();
  wait(8);
  tick(0, true);
  assert.equal(tree.choice, -1);
  tick(-1);
  tick(1);
  tick(0, true);
  wait(7);
  wait(1, -1);
  tick(0, true);
  wait(7);
  wait(1, 1);
  tick(0, true);
  wait(4);
  assert.deepEqual(cues, [
    'maus',
    'banane',
    'melone',
    'lecker',
    'baer',
    'banane',
    'lecker',
    'nase',
    'nuss',
    'satt',
  ]);
  assert.equal(tree.phase, 'done');
  tree.start();
  assert.equal(tree.active, false);
});
