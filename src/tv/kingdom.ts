import { arrow, disc, fruit, pawBadge, rounded, star, title, type Paw } from './clearing.ts';
import { desserts, stops, type Paths } from './paths.ts';
import type { Cake } from './cake.ts';
import { tutu } from './tutu.ts';
type C = CanvasRenderingContext2D;
type Pics = HTMLImageElement[];
const { sin, PI } = Math;
function start(c: C, img: HTMLImageElement) {
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  c.drawImage(img, 0, 0, 1280, 720);
}
function panel(c: C, x: number, y: number, w: number, h: number, lit: boolean) {
  c.save();
  c.beginPath();
  rounded(c, x - w / 2, y - h / 2, w, h, h * 0.42);
  c.shadowColor = lit ? '#fff487' : '#3e191566';
  c.shadowBlur = lit ? 24 : 9;
  c.shadowOffsetY = 6;
  c.fillStyle = lit ? '#11685f' : '#163b48';
  c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = lit ? 7 : 4;
  c.strokeStyle = lit ? '#ffe598' : '#d99b59';
  c.stroke();
  c.restore();
}
export function islands(c: C, p: Paths, pics: Pics, paw: Paw) {
  start(c, pics[13]!);
  for (let i = 0; i < 38; i++) {
    const x = (i * 171 + 12 * p.time) % 1280,
      y = (i * 113 + 20 * p.time) % 720;
    disc(c, x, y, 1.9 + 1.6 * sin(i + 3 * p.time), '#fff4b8cb');
  }
  const running = p.crossing !== p.island;
  const x = 310 + p.crossing * 660;
  c.save();
  c.translate(x, 407 - 52 * sin(PI * p.crossing));
  c.scale(running ? (p.island ? 1 : -1) : p.island ? -1 : 1, 1);
  tutu(c, pics, p.time, 226, running ? 'run' : 'wave', p.time % 14);
  c.restore();
  for (let i = 0; i < 2; i++) {
    const lit = p.island === i,
      mid = 310 + i * 660;
    panel(c, mid, 585, lit ? 445 : 401, 106, lit);
    title(c, i ? 'Tortenreich' : 'Flüsterwald', mid, 600, lit ? 46 : 40);
    if (lit) pawBadge(c, mid + 195, 543, paw, p.time);
    const games=i?desserts:stops;
    const count = games.length;
    for (let j = 0; j < count; j++) {
      const sx = mid + 46 * (j - (count - 1) / 2);
      disc(c, sx, 658, 20, '#153e44');
      if (p.stars.has(games[j]!)) star(c, sx, 658, 16);
      else disc(c, sx, 658, 7, '#ffe7aa80');
    }
  }
  arrow(c, 640 + sin(p.time * 4) * 6, 585, p.island ? -1 : 1);
  c.restore();
}
function topping(items: string, i: number) {
  const rows = items.length > 4 ? 2 : 1,
    top = Math.ceil(items.length / rows);
  const lower = i >= top,
    n = lower ? items.length - top : top;
  return { x: 793 + ((i % top) - (n - 1) / 2) * 79, y: 241 + (rows === 1 ? 0 : lower ? 29 : -33) };
}
// Both poses share the same mouth corners. Only the space between the lips
// opens, so his eyes, bow tie and the kitchen stay perfectly still.
function chef(c: C, bg: HTMLImageElement, smile: HTMLImageElement, edge: number, voice: number) {
  c.save();
  c.scale(1280 / bg.width, 433 / edge);
  c.translate(260, 372);
  c.beginPath();
  c.moveTo(20, 42);
  c.bezierCurveTo(62, 31, 145, 24, 199, 12);
  c.bezierCurveTo(232, 122, 59, 171, 20, 42);
  c.clip();
  c.drawImage(smile, 0, 0);
  if (voice > 0.025) {
    c.beginPath();
    c.moveTo(33, 45);
    c.bezierCurveTo(75, 88 - 52 * voice, 166, 72 - 40 * voice, 192, 22);
    c.bezierCurveTo(173, 77 + 78 * voice, 68, 96 + 49 * voice, 33, 45);
    c.clip();
    c.drawImage(bg, 260, 372, 230, 124, 0, 0, 230, 124);
  }
  c.restore();
}

let kitchen: HTMLImageElement | undefined;
const gestures = new WeakMap<Cake, { start: number, last: number, alpha: number, frame: number }>();

// Keep the moving head separate from the speech pose, even between syllables.
function waitForPlate(c: C, g: Cake, speaking: boolean) {
  if (!kitchen) {
    kitchen = new Image();
    kitchen.src = "/woods/chef-motion.webp";
  }
  if (!kitchen.naturalWidth) return;
  const t = g.time;
  let pose = gestures.get(g);
  if (!pose) {
    pose = { start: t, last: t, alpha: 0, frame: 0 };
    gestures.set(g, pose);
  }
  const dt = Math.max(0, t - pose.last);
  pose.last = t;
  if (speaking || g.phase !== 'pick') pose.start = t;
  const age = (t - pose.start) % 7 - 0.25;
  if (age >= 0 && age < 4) {
    pose.frame = Math.floor(age * 10);
    pose.alpha = Math.min(1, age * 6, (4 - age) * 4);
  } else pose.alpha = Math.max(0, pose.alpha - dt * 7);
  if (!pose.alpha) return;
  c.save();
  c.globalAlpha *= pose.alpha;
  c.drawImage(kitchen, pose.frame % 8 * 480, Math.floor(pose.frame / 8) * 368,
    480, 368, 0, 0, 720, 552 * 433 / 518.4);
  c.restore();
}

export function bakery(c: C, g: Cake, p: Pics, paw: Paw, voice: number, speaking = false) {
  const bg = p[14]!;
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  // Keep the chef behind the worktop and leave room for the gold plate.
  const edge = Math.round(bg.height * 0.72);
  c.drawImage(bg, 0, 0, bg.width, edge, 0, 0, 1280, 433);
  c.drawImage(bg, 0, edge, bg.width, bg.height - edge, 0, 432, 1280, 288);
  const t = g.time,
    serve = g.phase === 'serve',
    last = serve && g.round === 2;
  const grin = serve ? Math.max(0, Math.min(1, (g.elapsed - 0.6) * 5, (1.45 - g.elapsed) * 4)) : 0;
  chef(c, bg, p[17]!, edge, Math.max(voice, grin));
  waitForPlate(c, g, speaking);
  const added = serve ? g.plates[g.cursor]! : '',
    all = g.base + added;
  const topX = 793;
  // The order card shows quantities, never the missing number.
  const kinds = g.totals;
  panel(c, topX, 86, kinds.length === 1 ? 255 : 477, 118, true);
  kinds.forEach(({ fruit: v, count }, i) => {
    const x = topX + (i - (kinds.length - 1) / 2) * 228;
    title(c, String(count), x - 52, 109, 68);
    fruit(c, p, 4 + Number(v), x + 36, 86, 94);
  });
  if (kinds.length === 2) title(c, '+', topX, 103, 49);
  for (let i = 0; i < 3; i++) {
    const x = 1090 + i * 60;
    disc(c, x, 63, 26, '#16454b');
    star(c, x, 63, i < g.round + Number(serve) ? 20 : 6);
  }
  c.save();
  c.shadowColor = '#53172766';
  c.shadowBlur = 14;
  c.shadowOffsetY = 9;
  c.drawImage(p[15]!, 538, 164, 510, 340);
  c.restore();
  const fly = Math.min(1, g.elapsed / 0.68);
  const plateX = (i: number) => 235 + 405 * i;
  const offset = (i: number, n: number) => (i - (n - 1) / 2) * Math.min(89, 242 / n);
  const renderFruit = (v: string, x: number, y: number, size: number) => {
    c.fillStyle = '#62252140';
    c.beginPath();
    c.ellipse(x, y + size * 0.34, size * 0.32, size * 0.08, 0, 0, 7);
    c.fill();
    fruit(c, p, 4 + Number(v), x, y, size);
  };
  if (!serve) {
    g.plates.forEach((items, i) => {
      const active = g.cursor === i,
        x = plateX(i) + (active && g.phase === 'oops' ? sin(39 * g.elapsed) * 12 : 0),
        y = active ? 593 : 605;
      c.save();
      c.shadowColor = active ? '#fff484' : '#67323a99';
      c.shadowBlur = active ? 20 : 9;
      for (const [j, color] of [active ? '#ffe688' : '#aa6641', '#fffbeb', '#d8af66', '#fff2da'].entries()) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x, y, 175 - 7 * j, 87 - 6 * j, 0, 0, 7);
        c.fill();
        c.shadowColor = 'transparent';
      }
      c.restore();
      [...items].forEach((v, k) =>
        renderFruit(v, x + offset(k, items.length), y - 6, items.length === 4 ? 66 : 88),
      );
      if (active) pawBadge(c, x + 130, y - 57, paw, t);
    });
    if (g.cursor > 0) arrow(c, plateX(g.cursor) - 200, 600, -1);
    if (g.cursor < 2) arrow(c, plateX(g.cursor) + 200, 600, 1);
  }
  [...all].forEach((v, i) => {
    const dest = topping(all, i),
      origin = topping(g.base, i);
    const moving = i >= g.base.length;
    const x = moving ? plateX(g.cursor) + offset(i - g.base.length, added.length) : origin.x;
    const y = moving ? 588 : origin.y;
    const u = serve ? fly : 1;
    renderFruit(v, x + (dest.x - x) * u, y + (dest.y - y) * u - (moving ? sin(PI * u) * 138 : 0), 68);
  });
  if (serve && fly === 1) {
    for (let i = 0; i < 60; i++) {
      const x = (i * 177 + sin(i + 5 * t) * 22) % 1280,
        y = ((i * 43 + g.elapsed * 238) % 810) - 20;
      c.save();
      c.translate(x, y);
      c.rotate(i + t * 6);
      c.fillStyle = ['#ffe697', '#ff7996', '#86ffde'][i % 3]!;
      c.fillRect(-4, -7, 8, 14);
      c.restore();
    }
    if (last) {
      c.save();
      c.translate(361, 666);
      tutu(c, p, t, 253, 'celebrate', g.elapsed - 0.81);
      c.restore();
    }
    for (let i = 0; i < g.round + 1; i++) star(c, 795 + (i - g.round / 2) * 98, 592 + sin(t * 5 + i) * 6, 39);
  }
  c.restore();
}
