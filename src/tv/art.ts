/**
 * Placeholder art, painted once at start-up. Everything here is meant to be replaced.
 * Tutu's frames follow the interchange format exactly (512 x 512, root at 256,464), so real frames drop in.
 */
import { STRIDE_SOURCE_PX, WORLD, groundY } from './world.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, turn = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
  c.fill();
}

function shape(c: Ctx, fill: string, points: [number, number][]) {
  c.fillStyle = fill;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

function line(c: Ctx, colour: string, width: number, points: [number, number][]) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

/** Repeatable scatter, so the scene looks the same on every start. */
export function scatter(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

const FUR = '#5cc4b4';
const FUR_DARK = '#3b9d90';

/** One frame of Tutu facing right. Phase runs 0 to 1. Idle breathes instead of walking. */
export function tutu(c: Ctx, phase: number, walking: boolean) {
  const lift = walking ? Math.abs(Math.sin(phase * TAU)) * 9 : Math.sin(phase * TAU) * 3;
  const hip = 372 - lift;

  const leg = (offset: number, colour: string, shoe: string) => {
    const p = (phase + offset) % 1;
    const reach = STRIDE_SOURCE_PX / 4;
    let x = offset ? 22 : -22;
    let y = 0;
    let tilt = 0;
    if (walking) {
      // On the ground the foot moves back at exactly walking speed. This is what keeps it planted.
      if (p < 0.5) x = reach - p * STRIDE_SOURCE_PX;
      else {
        const swing = (p - 0.5) * 2;
        x = -reach + 2 * reach * (swing * swing * (3 - 2 * swing));
        y = -Math.sin(swing * Math.PI) * 34;
        tilt = Math.cos(swing * Math.PI) * 0.35;
      }
    }
    line(c, colour, 36, [[256 + (offset ? 14 : -14), hip], [256 + x * 0.6, hip + 42 + y * 0.7], [256 + x, 440 + y]]);
    c.save();
    c.translate(256 + x, 464 + y);
    c.rotate(tilt);
    ellipse(c, 8, -13, 36, 13, shoe);
    c.restore();
  };
  const arm = (side: number, colour: string) => {
    const swing = walking ? Math.sin(phase * TAU) * 34 * side : side * 10;
    line(c, colour, 28, [[256 + side * -8, 292 - lift], [256 + swing * 0.7 - side * 4, 332 - lift], [262 + swing * 1.4, 362 - lift]]);
  };

  leg(0.5, FUR_DARK, '#d9558b');
  arm(1, FUR_DARK);
  ellipse(c, 256, 318 - lift, 74, 78, FUR);
  leg(0, FUR, '#ff7fb0');
  // Skirt
  const sway = walking ? Math.sin(phase * TAU * 2) * 5 : 0;
  for (let i = -4; i <= 4; i++) ellipse(c, 256 + i * 25 + sway, 364 - lift + Math.abs(i) * -3, 25, 22, i % 2 ? '#ff9ec7' : '#ffc1dc');
  ellipse(c, 256, 346 - lift, 80, 15, '#ff7fb0');
  // Head, with small tufts for fur
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    ellipse(c, 260 + Math.cos(a) * 90, 196 - lift + Math.sin(a) * 82, 18, 11, FUR, a);
  }
  ellipse(c, 260, 196 - lift, 94, 86, FUR);
  shape(c, '#ffe9b8', [[196, 132 - lift], [186, 84 - lift], [226, 114 - lift]]);
  shape(c, '#ffe9b8', [[296, 114 - lift], [332, 82 - lift], [326, 130 - lift]]);
  ellipse(c, 300, 214 - lift, 52, 40, '#c8f2e6');
  ellipse(c, 272, 184 - lift, 17, 21, '#fff');
  ellipse(c, 320, 184 - lift, 16, 20, '#fff');
  ellipse(c, 278, 187 - lift, 9, 12, '#2b2440');
  ellipse(c, 326, 187 - lift, 9, 12, '#2b2440');
  ellipse(c, 308, 208 - lift, 9, 6, '#ff7fb0');
  c.strokeStyle = '#2b2440';
  c.lineWidth = 5;
  c.beginPath();
  c.arc(304, 218 - lift, 18, 0.2, Math.PI - 0.4);
  c.stroke();
  // Bow on her left ear and a star on her chest: both show when a frame is mirrored
  ellipse(c, 196, 134 - lift, 24, 15, '#ff4f7b', 0.5);
  ellipse(c, 236, 120 - lift, 24, 15, '#ff4f7b', -0.9);
  ellipse(c, 215, 129 - lift, 10, 10, '#c92f5b');
  star(c, 292, 306 - lift, 17, '#ffd84d');
  arm(-1, FUR);
}

function star(c: Ctx, x: number, y: number, r: number, fill: string) {
  shape(c, fill, Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.48 : r;
    return [x + Math.cos(a) * d, y + Math.sin(a) * d] as [number, number];
  }));
}

/** 260 x 300, feet at the bottom centre. */
export function baby(c: Ctx) {
  ellipse(c, 95, 284, 26, 14, '#e9b51e');
  ellipse(c, 165, 284, 26, 14, '#e9b51e');
  ellipse(c, 38, 196, 16, 32, '#ffd23f', 0.7);
  ellipse(c, 222, 196, 16, 32, '#ffd23f', -0.7);
  ellipse(c, 130, 200, 92, 86, '#ffd23f');
  ellipse(c, 130, 236, 54, 42, '#ffeb9c');
  for (const x of [100, 156]) {
    ellipse(c, x, 178, 19, 23, '#fff');
    ellipse(c, x + 1, 182, 10, 13, '#2b2440');
    ellipse(c, x + 4, 177, 4, 5, '#fff');
  }
  ellipse(c, 74, 208, 13, 9, '#ffab6b');
  ellipse(c, 184, 208, 13, 9, '#ffab6b');
  c.fillStyle = '#8c2f39';
  c.beginPath();
  c.arc(129, 210, 20, 0, Math.PI);
  c.fill();
  c.save();
  c.translate(40, 0);
  tuft(c);
  c.restore();
}

/** 180 x 130, joined to the head at the bottom centre. */
export function tuft(c: Ctx) {
  for (const [x, y, rx, turn] of [[34, 78, 46, 0.7], [146, 78, 46, -0.7], [58, 54, 54, 1.15], [122, 54, 54, -1.15], [90, 50, 52, 1.57]] as const) {
    ellipse(c, x, y, rx, 18, '#ff8a1f', turn);
  }
  ellipse(c, 90, 100, 44, 26, '#f27405');
  ellipse(c, 82, 44, 24, 6, '#ffb566', 1.5);
}

/** 210 x 200, feet at the bottom. The apple is separate so the art can animate it. */
export function hedgehog(c: Ctx) {
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (0.62 + (i / 14) * 0.98);
    line(c, i % 2 ? '#7a5230' : '#8f643d', 15, [[92 + Math.cos(a) * 40, 116 + Math.sin(a) * 40], [92 + Math.cos(a) * 82, 116 + Math.sin(a) * 82]]);
  }
  ellipse(c, 98, 124, 60, 60, '#8f643d');
  ellipse(c, 122, 134, 44, 48, '#f3d9b1');
  ellipse(c, 150, 122, 22, 13, '#f3d9b1');
  ellipse(c, 170, 118, 9, 8, '#3a2a20');
  ellipse(c, 130, 108, 7, 9, '#3a2a20');
  ellipse(c, 84, 188, 22, 10, '#7a5230');
  ellipse(c, 128, 188, 22, 10, '#7a5230');
}

/** 80 x 90 */
export function apple(c: Ctx) {
  ellipse(c, 28, 52, 24, 30, '#e5343d');
  ellipse(c, 50, 52, 24, 30, '#e5343d');
  ellipse(c, 24, 42, 6, 10, '#ff8b88', 0.4);
  line(c, '#6b4527', 6, [[39, 28], [43, 10]]);
  ellipse(c, 57, 13, 15, 7, '#62b04a', -0.4);
}

/** 80 x 56, a paw print walking right. */
export function track(c: Ctx) {
  ellipse(c, 28, 28, 19, 16, '#ffd84d');
  for (const [x, y] of [[50, 9], [62, 21], [62, 36], [50, 48]] as const) ellipse(c, x, y, 9, 7, '#ffd84d');
}

/** 620 x 300. The ground line is at y 250. */
export function log(c: Ctx) {
  ellipse(c, 80, 170, 60, 88, '#5d3f28');
  c.fillStyle = '#76502f';
  c.fillRect(80, 82, 450, 176);
  ellipse(c, 530, 170, 60, 88, '#76502f');
  for (let i = 0; i < 5; i++) line(c, '#624226', 7, [[130 + i * 30, 112 + i * 30], [440 + i * 12, 108 + i * 31]]);
  ellipse(c, 80, 170, 52, 78, '#c99a63');
  ellipse(c, 80, 170, 34, 52, '#a97945');
  ellipse(c, 80, 170, 15, 24, '#7d5530');
}

/** 620 x 130. Moss along the top edge of the log, in front of whoever hides behind it. */
export function moss(c: Ctx) {
  const r = scatter(5);
  for (let i = 0; i < 46; i++) {
    ellipse(c, 80 + r() * 470, 52 + r() * 34, 26 + r() * 20, 18 + r() * 12, ['#5f9e45', '#74b454', '#4b8638'][i % 3]!);
  }
  for (let i = 0; i < 9; i++) ellipse(c, 110 + i * 52, 88 + (i % 3) * 11, 13, 25, '#5f9e45');
}

export function sky(c: Ctx, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#6db7d9');
  g.addColorStop(0.5, '#c5e6d2');
  g.addColorStop(0.8, '#ffe8b5');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

/** Distant hills with cottages. */
export function village(c: Ctx, w: number, h: number) {
  const r = scatter(11);
  const hill = (x: number) => 190 + Math.sin(x / 210) * 45 + Math.sin(x / 90) * 14;
  shape(c, '#9ccbad', [[0, h], ...Array.from({ length: Math.ceil(w / 20) + 1 }, (_, i) => [i * 20, hill(i * 20 + 300) - 60] as [number, number]), [w, h]]);
  shape(c, '#83bb93', [[0, h], ...Array.from({ length: Math.ceil(w / 20) + 1 }, (_, i) => [i * 20, hill(i * 20)] as [number, number]), [w, h]]);
  for (let x = 160; x < w - 100; x += 300 + r() * 170) {
    const y = hill(x) + 24;
    const s = 0.8 + r() * 0.4;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = '#c4705a';
    c.fillRect(24, -118, 17, 46);
    c.fillStyle = '#fff0d6';
    c.fillRect(-45, -60, 90, 64);
    shape(c, ['#dd7b61', '#c9688a', '#d99a4e'][Math.floor(r() * 3)]!, [[-62, -54], [0, -112], [62, -54]]);
    c.fillStyle = '#ffd36b';
    c.fillRect(-31, -42, 22, 22);
    c.fillStyle = '#8a5a3c';
    c.fillRect(8, -36, 22, 40);
    c.restore();
  }
}

export function trees(c: Ctx, w: number, h: number) {
  const r = scatter(23);
  for (let x = -20; x < w + 60; x += 120 + r() * 170) {
    const top = 60 + r() * 150;
    const s = 80 + r() * 50;
    c.fillStyle = '#6f5a48';
    c.fillRect(x - 15, top + s, 30, h - top);
    for (let i = 0; i < 7; i++) ellipse(c, x + (r() - 0.5) * s * 1.5, top + s * 0.6 + (r() - 0.5) * s * 1.3, s * 0.62, s * 0.56, ['#5aa06d', '#4c9162', '#69ad78'][i % 3]!);
  }
  for (let x = 0; x < w; x += 60) ellipse(c, x, h - 26, 62, 48, '#4c9162');
}

/** A bank of earth and grass. The walking line is at y 40. */
export function bank(c: Ctx, w: number, h: number, seed: number) {
  const r = scatter(seed);
  c.fillStyle = '#7d5a3c';
  c.beginPath();
  c.roundRect?.(0, 30, w, h + 80, 46);
  if (!c.roundRect) c.rect(0, 30, w, h);
  c.fill();
  for (let i = 0; i < w / 70; i++) ellipse(c, 40 + r() * (w - 80), 150 + r() * (h - 170), 18 + r() * 20, 9 + r() * 8, '#694a30');
  for (let x = 14; x < w - 10; x += 26) ellipse(c, x, 76, 30, 30 + r() * 24, '#4f9a48');
  c.fillStyle = '#6fbb55';
  c.beginPath();
  c.rect(0, 14, w, 70);
  c.fill();
  for (let x = 6; x < w; x += 15) line(c, '#83cc64', 5, [[x, 20], [x + (r() - 0.5) * 12, 2 + r() * 10]]);
}

const { from, to, rise } = WORLD.bridge;
export const DECK = { x: from - 30, w: to - from + 60, h: rise + 300, line: rise + 110 };
/** Walking line inside the deck and railing textures. */
const deckY = (localX: number) => DECK.line + groundY(DECK.x + localX) - WORLD.bankY;

export function deck(c: Ctx) {
  const span = Array.from({ length: Math.ceil(DECK.w / 10) + 1 }, (_, i) => i * 10);
  // Far railing
  for (let x = 90; x < DECK.w - 40; x += 210) line(c, '#7f5a39', 13, [[x, deckY(x) - 14], [x, deckY(x) - 92]]);
  line(c, '#8f6844', 11, span.map((x) => [x, deckY(x) - 84]));
  // Beam below, then planks. The deck runs from 24 above the walking line to 40 below it.
  line(c, '#5b3d26', 34, span.map((x) => [x, deckY(x) + 56]));
  for (let x = 0; x < DECK.w; x += 34) {
    shape(c, (x / 34) % 2 ? '#c08a56' : '#b17c4a', [[x + 5, deckY(x) - 24], [x + 37, deckY(x + 32) - 24], [x + 32, deckY(x + 32) + 40], [x, deckY(x) + 40]]);
  }
  line(c, '#8a5f39', 7, span.map((x) => [x, deckY(x) + 42]));
}

/** Kept low and thin so Tutu's shoes stay visible between the posts. */
export function railing(c: Ctx) {
  const span = Array.from({ length: Math.ceil(DECK.w / 10) + 1 }, (_, i) => i * 10);
  for (let x = 40; x < DECK.w; x += 270) {
    line(c, '#6d4a2d', 18, [[x, deckY(x) + 50], [x, deckY(x) - 66]]);
    ellipse(c, x, deckY(x) - 72, 14, 12, '#9c7048');
  }
  line(c, '#8d6340', 10, span.map((x) => [x, deckY(x) - 52]));
}

/** The far shore, then water. */
const SHORE = 90;
export function stream(c: Ctx, w: number, h: number) {
  c.fillStyle = '#4c9162';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#58b2cf';
  c.fillRect(0, SHORE, w, h - SHORE);
  const r = scatter(41);
  for (let x = 0; x < w; x += 58) ellipse(c, x, SHORE - 6, 44, 15 + r() * 10, '#5aa06d');
  for (let i = 0; i < 40; i++) {
    const [x, y] = [r() * w, SHORE + 34 + r() * (h - SHORE - 44)];
    line(c, '#a6e1ec', 5, [[x, y], [x + 40 + r() * 70, y]]);
  }
}

/** 420 x 300 */
export function fern(c: Ctx) {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.36;
    for (let k = 1; k < 13; k++) {
      const d = k * 21;
      const bend = (i - 3) * k * k * 0.32;
      const [x, y] = [210 + Math.cos(a) * d + bend, 300 + Math.sin(a) * d + Math.abs(bend) * 0.5];
      const size = 32 * (1 - k / 14);
      ellipse(c, x - size * 0.5, y, size, 8, '#2f6e44', a + 0.9);
      ellipse(c, x + size * 0.5, y, size, 8, '#387c4e', a - 0.9);
    }
  }
}

export function shadow(c: Ctx) {
  const g = c.createRadialGradient(100, 100, 10, 100, 100, 100);
  g.addColorStop(0, 'rgba(30,25,50,0.42)');
  g.addColorStop(0.6, 'rgba(30,25,50,0.25)');
  g.addColorStop(1, 'rgba(30,25,50,0)');
  c.scale(1, 0.25);
  c.fillStyle = g;
  c.fillRect(0, 0, 200, 200);
}

export function pollen(c: Ctx) {
  const g = c.createRadialGradient(16, 16, 1, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,250,205,1)');
  g.addColorStop(0.35, 'rgba(255,240,160,0.65)');
  g.addColorStop(1, 'rgba(255,240,160,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
}

/** 160 x 160 */
export function pawIcon(c: Ctx) {
  ellipse(c, 80, 80, 76, 76, '#fff');
  ellipse(c, 80, 80, 67, 67, '#ff7fb0');
  ellipse(c, 80, 98, 30, 24, '#fff');
  for (const [x, y] of [[43, 72], [65, 50], [95, 50], [117, 72]] as const) ellipse(c, x, y, 12, 15, '#fff');
}

export function heart(c: Ctx) {
  ellipse(c, 21, 22, 15, 15, '#ff5d8f');
  ellipse(c, 43, 22, 15, 15, '#ff5d8f');
  shape(c, '#ff5d8f', [[8, 29], [56, 29], [32, 58]]);
}
