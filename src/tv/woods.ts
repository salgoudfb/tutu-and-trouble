import { door } from './door.ts';
import { Trace, alphabet } from '../shared/trace.ts';
import { Paths, progressKey } from './paths.ts';
import { clearing } from './clearing.ts';
import { glade } from './glade.ts';
import { river } from './river.ts';
const path =
  'M105 476 L129 269 Q121 214 136 205 Q155 191 194 193 Q330 119 444 112 Q445 94 462 94 L466 50 C470 32 566 38 578 57 L572 117 Q586 130 582 148 Q639 163 705 202 Q707 173 720 173 Q760 168 811 193 L803 234 Q820 250 805 272 L795 269 L779 440 L745 520 H671 L693 394 L678 388 L693 271 Q614 230 558 213 L539 423 Q500 432 431 418 L438 307 L445 195 Q434 189 440 178 Q347 184 240 247 L230 276 L207 469 Q195 489 105 476 Z';
import { sound } from './sound.ts';
import { World, HOP_SECONDS } from './world.ts';
type Ctx = CanvasRenderingContext2D;
type Pic = HTMLImageElement;
const sin = Math.sin,
  clamp = (n: number) => Math.max(0, Math.min(1, n));
const deck = [
  [0, 700],
  [350, 706],
  [515, 683],
  [670, 637],
  [790, 584],
  [930, 552],
  [1030, 550],
  [1110, 556],
  [1230, 565],
  [1480, 528],
];
function floor(x: number) {
  const i = deck.findIndex((p) => p[0]! > x),
    a = deck[i - 1]!,
    b = deck[i]!;
  return a[1]! + ((b[1]! - a[1]!) * (x - a[0]!)) / (b[0]! - a[0]!);
}
export const files = [
  'woods.png',
  'friends.png',
  'baby.png',
  'walk.webp',
  'idle.webp',
  'run.webp',
  'jump.png',
  'river.png',
  'apples.png',
  'tree.png',
  'fruit.png',
  'paths.webp',
  'smile.webp',
  'door.webp',
  'snacks.webp',
];
function paw(c: Ctx, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 0.27, 0.54, 0.39, 0, 0, 7);
  c.fill();
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.ellipse((j - 1.5) * 0.39, j === 0 || j === 3 ? -0.17 : -0.45, 0.145, 0.2, (j - 1.5) * 0.28, 0, 7);
    c.fill();
  }
  c.restore();
}
export class Woods {
  private rail = new Path2D(path);

  // Coordinates use the unscaled woodland plate. Holes follow the two stones under
  // the arch, the left bank, centre boulder and rock on the right.
  private stream = new Path2D(
    'M790 724 Q862 648 884 650 L946 654 Q963 640 985 647 L1006 656 Q983 682 982 723 L1030 735 L1042 728 L1089 735 L1095 749 L1218 761 Q1199 767 1188 785 L1269 796 L1269 809 L1058 799 L997 792 Q953 775 894 771 L814 776 L782 761 L784 757 L917 752 Q912 706 848 717 L814 726 Z',
  );
  private falls = [
    new Path2D('M1001 801 Q1060 803 1189 816 L1223 823 Q1203 841 1195 908 L1110 905 L998 898 Q1028 817 1001 801Z'),
    new Path2D('M1232 861 Q1245 845 1271 838 L1267 883 L1224 899Z'),
    new Path2D(
      'M1121 324 L1149 319 L1133 339 Q1111 346 1112 392 L1095 394 Q1104 342 1121 324 Z M1063 409 L1103 403 L1078 423 L1060 430 L1039 426 Z M1176 243 L1190 243 L1174 305 L1160 310 Z',
    ),
  ];
  private hollow = new Path2D(
    'M1304 338 Q1323 283 1432 275 Q1508 287 1548 348 L1546 428 Q1534 468 1518 486 L1482 496 L1474 493 L1465 501 L1446 499 L1441 505 L1422 500 L1414 507 L1401 500 L1393 503 L1380 496 L1369 502 L1353 494 L1347 500 L1336 492 L1326 500 L1308 490 Z',
  );
  private scurry = 0;
  private prevX = 0;
  private lastHop = 0;
  private seen = false;
  private dust: { x: number; y: number; t: number; d: number }[] = [];
  private stamp = -1;
  private touched = new Map<number, number>();
  private cam = 0;
  private elapsed = 0;
  private foot = 0;
  private wait = 0;
  private previousTarget = 0;
  private previousLetter = '';
  private pics: Pic[];
  constructor(pics: Pic[]) {
    this.pics = pics;
  }
  init(w: World) {
    let saved = '';
    try {
      saved = localStorage.getItem(progressKey) ?? '';
    } catch {}
    w.paths = new Paths(saved);
  }
  back(w: World, dir: number, won: boolean) {
    const paths = w.paths!;
    paths.back(dir, won);
    if (won)
      try {
        localStorage.setItem(progressKey, [...paths.stars].join(','));
      } catch {}
    sound.water(false);
    sound.stopLine();
    Object.assign(w, new World(), { paths });
    this.elapsed = 0;
  }
  advance(w: World, dt: number, dir: number, press: boolean) {
    const p = w.paths!;
    dt = Math.min(0.25, dt);
    if (p.location === 'map') {
      const stop = p.choose(dt, dir, press);
      if (!stop) return;
      sound.water(stop === 'bridge' || stop === 'apples');
      if (stop === 'door') {
        const pool = this.previousLetter ? alphabet.replace(this.previousLetter, '') : 'A';
        this.previousLetter = pool[Math.floor(Math.random() * pool.length)]!;
        w.trace = new Trace(this.previousLetter);
      }
      if (stop === 'bridge') w.hide = Math.floor(Math.random() * 3);
      if (stop === 'tree') {
        w.tree.shuffle();
        w.tree.start();
        sound.play('hunger');
      } else if (stop === 'apples') {
        w.apples.start(this.previousTarget);
        this.previousTarget = w.apples.target;
        sound.play('help');
      }
      return;
    }
    if (p.location === 'door') {
      w.trace.time += dt;
      if (w.trace.done) {
        if (!w.trace.celebration) sound.play('find');
        w.trace.celebration += dt;
        if (w.trace.celebration > 3.5) this.back(w, dir, true);
      }
      return;
    }
    if (p.location === 'tree') {
      const cue = w.tree.advance(dt, dir, press);
      if (cue) sound.play(cue);
      if (!w.tree.active) this.back(w, dir, true);
      return;
    }
    if (p.location === 'apples') {
      const cue = w.apples.advance(dt, dir);
      if (cue) sound.play(cue);
      if (!w.apples.active) this.back(w, dir, true);
      return;
    }
    this.elapsed = dir && dir === w.facing ? this.elapsed + Math.min(dt, 0.25) : 0;
    const boost =
      clamp((this.elapsed - 0.18) / 0.24) * (dir > 0 ? clamp((3000 - w.x) / 470) : clamp((w.x - 180) / 450));
    // Brake promptly on release so a lit search spot stays in reach.
    if (!dir && w.spot >= 0) w.speed = 0;
    w.update(dt, dir, press, 1.76 + boost * 2.99);
    if (w.stage === 'again') this.back(w, dir, true);
  }
  draw(c: Ctx, w: World, dt: number) {
    if (w.paths?.location === 'map') return clearing(c, w.paths, this.pics, paw);
    if (w.paths?.location === 'door') return door(c, w.trace, this.pics);
    if (w.tree.active)
      return glade(
        c,
        w.tree,
        this.pics[9]!,
        this.pics[10]!,
        paw,
        this.pics[12]!,
        sound.mouth(),
        this.pics[8]!,
        this.pics[14]!,
      );
    if (w.apples.active) {
      c.fillStyle = '#242215';
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
      return river(c, w.apples, this.pics[7]!, this.pics[8]!, this.pics[1]!);
    }
    const bg = this.pics[0]!,
      sheet = this.pics[1]!,
      baby = this.pics[2]!,
      t = w.time;
    const x = 164 + (w.x - 150) * 0.348,
      y = floor(x),
      found = w.stage !== 'hiding';
    if (t < dt + 0.01) {
      this.touched.clear();
      this.dust = [];
      this.cam = 0;
    }
    const zoom = 1.145;
    this.cam += (clamp((x - 310) / 850) * (1671 - 1671 / zoom) - this.cam) * (1 - Math.exp(-3.2 * dt));
    c.save();
    c.scale((c.canvas.width / 1671) * zoom, (c.canvas.height / 941) * zoom);
    c.translate(-this.cam, -49 + 2 * sin(t * 0.58));
    c.drawImage(bg, 0, 0);
    c.save();
    c.clip(this.stream);

    for (let j = 642; j < 810; j += 3)
      c.drawImage(bg, 770, j, 500, 3, 770 + 2 * sin(j * 0.28 - t * 4.2), j, 500, 3);
    for (let i = 0; i < 34; i++) {
      const a = Math.max(0, sin(t * 3 + i * 8)) ** 8;
      c.fillStyle = '#fffbda';
      c.beginPath();
      c.ellipse(822 + ((i * 79) % 394), 674 + ((i * 41) % 130) + sin(t + i) * 2, a * 5, a * 1.6, 0, 0, 7);
      c.fill();
    }
    c.restore();
    // Running highlights stay inside the falling curtains of water.
    for (let i = 0; i < this.falls.length; i++) {
      c.save();
      c.clip(this.falls[i]!);
      const far = i === 2,
        top = far ? 238 : 797,
        bot = far ? 432 : 911;
      const left = far ? 1020 : 995;
      for (let j = top; j < bot; j += 3) {
        const off = sin(j * 0.145 - t * (far ? 9 : 17));
        c.drawImage(bg, left, j, 290, 3, left + off, j + 2.6 * off, 290, 5);
      }
      c.globalCompositeOperation = 'screen';
      c.lineCap = 'round';
      for (let k = 0; k < (far ? 55 : 82); k++) {
        const py = top + ((t * (far ? 85 : 165) + k * 47) % (bot - top)),
          px = left + ((k * 71) % 286);
        c.strokeStyle = far ? '#bcdeff48' : '#c3eeff85';
        c.lineWidth = 1 + (k % 3);
        c.beginPath();
        c.moveTo(px, py);
        c.quadraticCurveTo(px - 4, py + 5, px - 6, py + 10 + (k % 15));
        c.stroke();
      }
      c.restore();
    }
    c.save();
    c.clip(new Path2D('M1005 901 Q1135 905 1186 916 L1135 930 L996 920Z'));
    for (let i = 0; i < 60; i++) {
      const age = (i * 0.217 + t * 1.48) % 1;
      c.globalAlpha = 0.6 * (1 - age);
      dot(1007 + ((i * 47) % 165), 908 + sin(i) * 5 - 11 * sin(age * 3.14), 1 + 2 * age, '#eeffff');
    }
    c.restore();
    function dot(px: number, py: number, r: number, color: string | CanvasGradient) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(px, py, r, 0, 7);
      c.fill();
    }
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(410 + i * 68, 70);
      c.rotate(-0.64 + 0.047 * sin(t * 0.38 + i));
      const g = c.createLinearGradient(-65, 0, 65, 0);
      g.addColorStop(0, '#ffecad00');
      g.addColorStop(0.5, '#ffecad26');
      g.addColorStop(1, '#ffecad00');
      c.fillStyle = g;
      c.fillRect(-65, -100, 130, 760);
      c.restore();
    }
    c.restore();
    function sprite(
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      px: number,
      py: number,
      width: number,
      height: number,
      angle = 0,
    ) {
      c.save();
      c.translate(px, py);
      c.rotate(angle);
      c.drawImage(sheet, sx, sy, sw, sh, -width / 2, -height, width, height);
      c.restore();
    }
    function shadow(px: number, py: number, r: number) {
      c.save();
      c.translate(px, py);
      c.scale(1, 0.17);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, '#3b1a08a6');
      g.addColorStop(1, '#30180700');
      dot(0, 0, r, g);
      c.restore();
    }

    // The hedgehog hurries to the verge and watches Tutu pass.
    if (t <= dt + 0.01) {
      this.scurry = 0;
      this.seen = false;
      this.lastHop = 0;
      this.prevX = x;
      this.elapsed = 0;
      this.foot = 0;
      this.stamp = -1;
    }
    const was = this.scurry;
    this.scurry = clamp(was + dt * (x > 333 ? 1.95 : -0.76));
    const s = this.scurry,
      p = s * s * (3 - 2 * s),
      moving = s > 0 && s < 1;
    const hed = 461 - 119 * p,
      hy = 683 + 79 * p,
      bob = moving ? Math.abs(sin(s * 13)) * 8 : 0;
    shadow(hed, hy, 65);
    c.save();
    c.translate(hed, hy - bob);
    c.scale(moving && s > was ? -1 : 1, 1);
    sprite(
      t % 3.81 < 0.14 ? 1077 : 204,
      18,
      462,
      408,
      0,
      4,
      125,
      110 + sin(t * 3) * 2,
      moving ? 0.09 * sin(s * 24) : 0.03 * sin(t * 2),
    );
    c.restore();
    const peek = clamp(0.53 + 0.62 * sin(t * 1.72)) * w.tuft;
    const age = w.stage === 'found' ? w.stageTime : 100;
    const pop = found ? clamp(age / 0.72) : 0;
    const bx =
        w.hide === 2
          ? 1412 - 24 * pop
          : (w.hide === 0 ? 468 : 1000) + pop * (x < (w.hide === 0 ? 468 : 1000) ? 152 : -152),
      by =
        (w.hide === 2 ? 459 - 77 * peek - 117 * pop : 697 - 38 * sin(t * 3) - 210 * pop) -
        99 * sin(Math.PI * pop) -
        (pop === 1 ? 10 * Math.abs(sin(4 * t)) : 0);
    if (found && !this.seen) {
      sound.play('find');
      this.seen = true;
    }
    if (w.hide === 2) {
      c.save();
      if (pop < 0.4) c.clip(this.hollow);
      else shadow(1388, 534, 70 * pop);
      c.translate(bx, by + 100);
      c.rotate(0.06 * sin(t * 3));
      c.drawImage(baby, -98, -100, 196, 196);
      c.restore();
    }
    if (found) {
      for (let i = 0; i < 11; i++) {
        let p = clamp((age - i * 0.12) / 1.5);
        if (!p || p === 1) continue;
        c.save();
        c.translate(bx + (i % 2 ? 1 : -1) * p * (60 + i * 7), by + 45 - 225 * p);
        c.scale(1 - p * 0.6, 1 - p * 0.6);
        c.fillStyle = i % 2 ? '#ff6484' : '#ffce50';
        c.beginPath();
        c.moveTo(0, 14);
        c.bezierCurveTo(-40, -9, -9, -22, 0, -9);
        c.bezierCurveTo(9, -22, 40, -9, 0, 14);
        c.fill();
        c.restore();
      }
    }
    for (let i = 0; i < 11; i++) {
      const px = 530 + i * 69,
        py = floor(px) + (i % 2 ? 8 : -4);
      if (Math.abs(x - px) < 29 && !this.touched.has(i)) this.touched.set(i, t);
      const a = t - (this.touched.get(i) ?? Infinity);
      if (a > 0.64) continue;
      c.save();
      c.globalAlpha = a < 0 ? 0.77 + 0.19 * sin(i - t * 4) : 1 - a / 0.64;
      c.shadowBlur = 14;
      c.shadowColor = '#ffad09';
      paw(c, px, py, 15 + (a >= 0 ? a * 24 : 0), '#fff7b2');
      c.restore();
    }

    const jumping = w.hop > 0;
    const phase = clamp(1 - w.hop / HOP_SECONDS);
    const flight = clamp((phase - 0.14) / 0.72);
    const hop = 4 * flight * (1 - flight) * 113;
    if (w.hop > this.lastHop && !found) sound.play('jump');
    if (!found && this.lastHop > 0.14 * HOP_SECONDS && w.hop <= 0.14 * HOP_SECONDS)
      sound.play(x > 500 && x < 1250 ? 'wood' : 'step', 1.18);
    this.lastHop = w.hop;

    const run = Math.abs(w.speed) > 672;
    // Match travel to shoe motion in the atlas, after camera-independent scaling.
    this.foot += Math.abs(x - this.prevX) / (run ? 300 : 188);
    this.prevX = x;
    this.wait = w.walking ? 0 : this.wait + dt;
    const frame = w.walking
      ? Math.floor(this.foot * (run ? 15 : 13)) % (run ? 15 : 13)
      : Math.floor(this.wait * 8) % 32;
    if (w.walking && this.stamp !== Math.floor(this.foot * 2)) {
      this.stamp = Math.floor(this.foot * 2);
      if (!jumping) sound.play(x > 500 && x < 1250 ? 'wood' : 'step', run ? 0.8 : 0.66);
      if (!jumping && (x < 453 || x > 1294))
        for (let i = 0; i < 5; i++)
          this.dust.push({
            x: x - w.facing * (25 + Math.random() * 12),
            y: y - 4,
            t: t + Math.random() * 0.06,
            d: w.facing * (13 + Math.random() * 25),
          });
    }
    this.dust = this.dust.filter((p) => t - p.t < 0.51);
    for (const p of this.dust) {
      const q = (t - p.t) / 0.51;
      if (q < 0) continue;
      c.globalAlpha = 0.31 * (1 - q);
      dot(p.x - p.d * q, p.y - 22 * q, 3 + q * 10, '#ffdea5');
    }
    c.globalAlpha = 1;
    shadow(x, y + 3, 84 - hop * 0.4);
    c.save();
    c.translate(x, y - hop);
    c.rotate(Math.atan((floor(x + 10) - floor(x - 10)) / 20) * 0.4);
    c.scale(w.facing, 1);
    if (jumping) {
      const pose = phase < 0.14 || phase >= 0.86 ? 0 : phase < 0.34 ? 1 : phase < 0.68 ? 2 : 3;
      const left = [124, 747, 102, 718][pose]!,
        top = pose < 2 ? 0 : 618;
      const end = [581, 573, 1104, 1222][pose]!;
      const anchor = [334, 933, 329, 920][pose]!;
      const size = [0.55, 0.6, 0.565, 0.56][pose]!;
      const h = end - top + 6,
        width = 440;
      // Anchor by centre of mass in flight and by soles on the ground.
      const offset = pose === 2 ? -59 : 0;
      c.drawImage(
        this.pics[6]!,
        left,
        top,
        width,
        h,
        (left - anchor) * size,
        offset - (end - top) * size,
        width * size,
        h * size,
      );
    } else
      c.drawImage(
        this.pics[w.walking ? (run ? 5 : 3) : 4]!,
        (frame % 4) * 512,
        Math.floor(frame / 4) * 512,
        512,
        512,
        -181,
        -328,
        362,
        362,
      );
    c.restore();
    c.save();
    c.translate(840, 410);
    c.scale(0.5, 0.5);
    c.clip(this.rail);
    c.drawImage(bg, -1680, -820, 3342, 1882);
    c.restore();
    for (let i = 0; i < 2; i++) {
      const u = t * 0.65 + i * 3.1,
        fx = 740 + 520 * sin(u * 0.56 + i) + 80 * sin(u * 1.6),
        fy = 350 + 105 * sin(u * 1.83) + 20 * sin(u * 5);
      sprite(
        1050,
        455,
        545,
        400,
        fx,
        fy,
        (15 + 37 * Math.abs(sin(t * 11 + i))) * (1 - 0.32 * i),
        37 - i * 10,
        sin(u * 3) * 0.52,
      );
    }
    for (const [i, xx] of [468, 1000, 1377].entries()) {
      if (i < 2) {
        if (w.hide === i) {
          c.save();
          c.translate(bx, by + 20);
          c.rotate(0.09 * sin(t * 3));
          c.drawImage(baby, -89, -89, 178, 178);
          c.restore();
        }
        sprite(205, 460, 505, 410, xx, 859, 259, 205, 0.035 * sin(t * 2 + i));
      }
      if (!found && !w.inspected.has(i)) {
        const yy = (i === 2 ? 320 : 586) + 7 * sin(t * 3 + i);
        dot(xx, yy, 32, '#ffe294');
        dot(xx, yy, 28, '#17464b');
        c.save();
        c.textAlign = 'center';
        c.font = 'bold 42px Georgia, serif';
        c.fillStyle = '#fff3c1';
        c.fillText('?', xx, yy + 14);
        c.restore();
      }
      if (w.inspected.has(i))
        sprite(
          1050,
          455,
          545,
          400,
          xx + 55 * sin(t * 2),
          (i === 2 ? 320 : 586) + 28 * sin(3 * t),
          55,
          50,
          0.15 * sin(t * 6),
        );
    }
    sprite(205, 460, 505, 410, 238 - this.cam * 0.08, 852, 176, 145, 0.046 * sin(t * 1.8));
    sprite(205, 460, 505, 410, 1360 - this.cam * 0.1, 774, 140, 110, 0.06 * sin(t * 1.65 + 1));
    for (let i = 0; i < 54; i++) {
      const xx = (i * 127 + t * (9 + (i % 9))) % 1700,
        yy = 140 + ((i * 87) % 623) + 32 * sin(t * 0.61 + i);
      c.globalAlpha = 0.4 + 0.34 * sin(t * 1.5 + i);
      dot(xx, yy, 1 + (i % 3) * 0.7, '#fff6b8');
    }
    c.globalAlpha = 1;
    if (w.paw !== 'off') {
      const marker = [468, 1000, 1377][w.spot] ?? 1377;
      const yy = (w.spot === 2 ? 320 : 586) + 7 * sin(t * 3 + w.spot);
      c.save();
      c.shadowColor = '#773900';
      c.shadowBlur = 14;
      dot(marker, yy, 43 + 3 * sin(t * 5), '#fff4c4');
      c.restore();
      dot(marker, yy, 37, '#e97449');
      paw(c, marker, yy, 35, '#fff8df');
    }
    c.restore();

    if (w.stage === 'leaving') {
      c.fillStyle = 'rgba(25,33,37,' + clamp(w.stageTime / 0.6) + ')';
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    }
  }
}
