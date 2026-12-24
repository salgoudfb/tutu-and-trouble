import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarise } from '../src/tv/frames.ts';
import { FADE_SECONDS, groundY, slope, STRIDE, WORLD, World } from '../src/tv/world.ts';

/** Runs a world for some seconds at a frame rate. */
function run(world: World, seconds: number, direction: number, fps = 60) {
  for (let i = 0; i < Math.round(seconds * fps); i++) world.update(1 / fps, direction, false);
}
function walkToLog() {
  const world = new World();
  run(world, 25, 1);
  return world;
}

test('distance does not depend on frame rate', () => {
  const at = [24, 30, 60, 120].map((fps) => { const w = new World(); run(w, 8, 1, fps); return w.x; });
  for (const x of at) assert.ok(Math.abs(x - at[2]!) < 2, `${at}`);
});

test('the arch meets both banks and rises in the middle', () => {
  const { from, to, rise } = WORLD.bridge;
  assert.equal(groundY(from - 1), WORLD.bankY);
  assert.ok(Math.abs(groundY(from + 1) - WORLD.bankY) < 0.1);
  assert.ok(Math.abs(groundY((from + to) / 2) - (WORLD.bankY - rise)) < 1e-9);
  for (let x = from + 5; x < to; x += 50) assert.ok(Math.abs(slope(x) - (groundY(x + 0.5) - groundY(x - 0.5))) < 1e-3);
});

test('the walk loop follows ground covered, uphill too', () => {
  const world = new World();
  let ground = 0;
  let strides = 0;
  for (let i = 0; i < 60 * 9; i++) {
    const { x, stride } = world;
    world.update(1 / 60, 1, false);
    ground += Math.hypot(world.x - x, groundY(world.x) - groundY(x));
    strides += (world.stride - stride + 1) % 1;
  }
  assert.ok(world.x > WORLD.bridge.from + 500);
  assert.ok(Math.abs(ground / STRIDE - strides) < 0.01, `${ground / STRIDE} against ${strides}`);
});

test('letting go stops quickly and rests in the idle pose', () => {
  const world = new World();
  run(world, 2, 1);
  const { x } = world;
  run(world, 0.2, 0);
  assert.equal(world.walking, false);
  assert.ok(world.x - x < 40);
});

test('repeated reversals stay in place and in bounds', () => {
  const world = new World();
  run(world, 5, 1);
  const { x } = world;
  for (let i = 0; i < 100; i++) run(world, 0.5, i % 2 ? 1 : -1);
  assert.ok(Math.abs(world.x - x) < STRIDE);
  assert.equal(world.facing, 1);
  run(world, 30, -1);
  assert.equal(world.x, WORLD.minX);
  assert.equal(world.walking, false);
});

test('the tuft ducks as Tutu approaches and the paw lights within reach', () => {
  const world = new World();
  run(world, 1, 0);
  assert.equal(world.tuft, 1);
  assert.equal(world.paw, 'off');
  while (world.paw === 'off') run(world, 0.1, 1);
  assert.equal(world.tuft, 0);
  assert.ok(WORLD.log - world.x <= WORLD.reach);
});

test('a paw press far away only hops', () => {
  const world = new World();
  world.update(1 / 60, 0, true);
  assert.equal(world.stage, 'hiding');
  assert.ok(world.hop > 0);
});

test('the baby reveal can be replayed', () => {
  const world = walkToLog();
  for (let round = 0; round < 3; round++) {
    assert.equal(world.paw, 'find');
    world.update(1 / 60, 0, true);
    assert.equal(world.stage, 'found');
    assert.equal(world.paw, 'off');
    run(world, 4, 0);
    assert.equal(world.paw, 'again');
    world.update(1 / 60, 0, true);
    run(world, FADE_SECONDS + 0.1, 0);
    assert.equal(world.stage, 'hiding');
    assert.equal(world.x, WORLD.start);
    run(world, 25, 1);
  }
});

test('a long pause does not fling Tutu forward', () => {
  const world = new World();
  run(world, 1, 1);
  const { x } = world;
  world.update(60, 1, false);
  assert.ok(world.x - x < 100);
});

test('frame summary', () => {
  assert.deepEqual(summarise([]), { seconds: 0, fps: 0, p50: 0, p95: 0, p99: 0, worst: 0, over33: 0 });
  const r = summarise([...Array(99).fill(16), 100]);
  assert.equal(r.p50, 16);
  assert.equal(r.worst, 100);
  assert.equal(r.over33, 1);
});
