import type {Shop} from './shop.ts';
import type {Lesson} from './lessons.ts';
import type {Wings} from '../shared/wings.ts';
import type {Cake} from './cake.ts';
import type { Puzzle } from './puzzles.ts';
import { Trace } from '../shared/trace.ts';
import type { Paths } from './paths.ts';
import { Tree } from './tree.ts';
import { Apples } from './apples.ts';
/** The whole encounter as plain numbers, with no drawing. Distances are logical pixels on a 1920 x 1080 stage. */
import type { Paw } from '../shared/protocol.ts';

export const WORLD = {
  width: 4000,
  bankY: 800,
  start: 430,
  minX: 150,
  hedgehog: 700,
  bridge: { from: 1100, to: 2800, rise: 110 },
  log: 3500,
  maxX: 3170,
  /** The tuft ducks inside this distance from the log. */
  duck: 1000,
  /** The paw lights inside this distance from the log. */
  reach: 420,
} as const;

/** Size of the 512 px source frame on the stage. */
export const TUTU_SCALE = 0.8;
/** Ground covered by one full stride (two steps), in source pixels. Measure this on the final walk clip. */
export const STRIDE_SOURCE_PX = 240;
export const STRIDE = STRIDE_SOURCE_PX * TUTU_SCALE;
const SPEED = STRIDE * 1.25;
const ACCELERATION = SPEED / 0.1;

export const HOP_SECONDS = 0.72;
export const FADE_SECONDS = 0.6;
const FOUND_SECONDS = 3.5;
const MAX_STEP = 1 / 60;
/** Longest pause that is caught up. After a longer one the game simply carries on from where it was. */
const MAX_ELAPSED = 0.25;

/** Height of the walking surface. The arch meets both banks level, so there is no jolt stepping on. */
export function groundY(x: number): number {
  const { from, to, rise } = WORLD.bridge;
  if (x <= from || x >= to) return WORLD.bankY;
  return WORLD.bankY - (rise * (1 - Math.cos((2 * Math.PI * (x - from)) / (to - from)))) / 2;
}

export function slope(x: number): number {
  const { from, to, rise } = WORLD.bridge;
  if (x <= from || x >= to) return 0;
  return (-rise * Math.PI * Math.sin((2 * Math.PI * (x - from)) / (to - from))) / (to - from);
}

/** hiding: look for the baby. found: joy. again: the paw replays. leaving: fading out before the restart. */
export type Stage = 'hiding' | 'found' | 'again' | 'leaving';

const approach = (value: number, target: number, step: number) =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step);

export class World {
  paths?: Paths;
  puzzle?: Puzzle;
  shop?:Shop;
  lesson?:Lesson;
  wings?:Wings;
  cake?:Cake;
  trace = new Trace();
  tree = new Tree();
  apples = new Apples();
  x: number = WORLD.start;
  /** Signed speed along the ground. */
  speed = 0;
  facing: 1 | -1 = 1;
  /** Position in the walk loop, 0 to 1. Driven by distance covered, never by time. */
  stride = 0;
  stage: Stage = 'hiding';
  stageTime = 0;
  /** Seconds since this visit began. */
  time = 0;
  /** Seconds left of the current hop. */
  hop = 0;
  /** How far the tuft shows, 1 fully up to 0 ducked. */
  tuft = 1;

  get paw(): Paw {
    if (this.paths?.finished) return this.paths.replay ? 'again' : 'find';
    if(this.shop)return this.shop.panel;
    if(this.lesson)return this.lesson.panel;
    if(this.wings)return this.wings.code;
    if(this.cake)return this.cake.tray;
    if(this.paths?.location==='islands')return 'find';
    if (this.puzzle)
      return this.puzzle.ready &&
        this.puzzle.cursor !== this.puzzle.first &&
        !this.puzzle.matched.has(this.puzzle.cursor)
        ? 'find'
        : 'off';
    if (this.paths?.location === 'map') return this.paths.travel ? 'off' : 'find';
    if (this.paths?.location === 'door') return this.trace.code;
    if (this.tree.active) return this.tree.ready && this.tree.choice >= 0 ? 'find' : 'off';
    if (this.stage === 'hiding') return this.inReach ? 'find' : 'off';
    return this.stage === 'again' ? 'again' : 'off';
  }

  get inReach() {
    return WORLD.log - this.x <= WORLD.reach;
  }

  get walking() {
    return this.speed !== 0;
  }

  /** Advance by elapsed seconds. The result does not depend on the frame rate. */
  update(elapsed: number, direction: number, pressed: boolean, speedFactor = 1) {
    if (pressed) this.press();
    let left = Math.min(Math.max(elapsed, 0), MAX_ELAPSED);
    while (left > 1e-9) {
      const dt = Math.min(left, MAX_STEP);
      this.step(dt, direction, speedFactor);
      left -= dt;
    }
  }

  private press() {
    const { paw } = this;
    if (paw === 'find') this.enter('found');
    if (paw === 'again') this.enter('leaving');
    // A press with nothing to find still earns a hop.
    else if (this.hop <= 0) this.hop = HOP_SECONDS;
  }

  private enter(stage: Stage) {
    this.stage = stage;
    this.stageTime = 0;
  }

  private step(dt: number, direction: number, speedFactor: number) {
    this.time += dt;
    this.stageTime += dt;
    this.hop = Math.max(0, this.hop - dt);
    if (this.stage === 'found' && this.stageTime >= FOUND_SECONDS) this.enter('again');
    if (this.stage === 'leaving' && this.stageTime >= FADE_SECONDS) return this.restart();

    const before = this.speed;
    this.speed = approach(before, direction * SPEED * speedFactor, ACCELERATION * dt * speedFactor);
    if (this.speed) this.facing = this.speed > 0 ? 1 : -1;
    const along = ((before + this.speed) / 2) * dt;
    const x = this.x + along / Math.hypot(1, slope(this.x));
    this.x = Math.min(WORLD.maxX, Math.max(WORLD.minX, x));
    if (this.x !== x) this.speed = 0;
    else this.stride = (this.stride + Math.abs(along) / STRIDE) % 1;
    if (!this.speed) this.stride = 0;

    const near = WORLD.log - this.x < WORLD.duck;
    this.tuft = approach(this.tuft, near ? 0 : 1, dt / (near ? 0.35 : 0.9));
  }

  private restart() {
    Object.assign(this, new World());
  }
}
