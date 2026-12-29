import { butterfly, Wings } from '../shared/wings.ts';
import { tutu } from './tutu.ts';
import type { Stop, Paths } from './paths.ts';
import type { Puzzle } from './puzzles.ts';
type C = CanvasRenderingContext2D;
type Pics = HTMLImageElement[];
export type Paw = (c: C, x: number, y: number, r: number, color: string) => void;
const { sin, cos, PI } = Math;
export function rounded(c: C, x: number, y: number, w: number, h: number, r: number) {
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
export function disc(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
export function star(c: C, x: number, y: number, r: number) {
  c.beginPath();
  for (let j = 0; j < 10; j++) {
    const s = j % 2 ? r * 0.52 : r;
    c.lineTo(x + sin((j * PI) / 5) * s, y - cos((j * PI) / 5) * s);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = 5;
  c.strokeStyle = '#fff7bd';
  c.stroke();
  c.fillStyle = '#ffbb28';
  c.fill();
}
function background(c: C, pics: Pics, t: number, index = 8) {
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  c.drawImage(pics[index]!, 0, 0, 1280, 720);
  c.fillStyle = index===20 ? '#63233630' : '#10292e36';
  c.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 50; i++)
    disc(
      c,
      (i * 179 + 13 * sin(i + t)) % 1280,
      690 - ((i * 87 + t * 10) % 660),
      2 + 1.5 * sin(t + i),
      '#fffbb0bd',
    );
}
export function fruit(c: C, p: Pics, i: number, x: number, y: number, s: number) {
  if (i === 3) c.drawImage(p[5]!, 385, 0, 490, 530, x - s / 2, y - s / 2, s, s);
  else {
    const sheet = p[i < 3 ? 7 : 11]!,
      w = sheet.width / 3;
    c.drawImage(sheet, (i < 3 ? i : i - 4) * w, 0, w, sheet.height, x - s / 2, y - s / 2, s, s);
  }
}
function medal(c: C, x: number, y: number, r: number, lit: boolean, color = '#fff0c4') {
  c.save();
  c.shadowColor = lit ? '#fff092' : '#230e07aa';
  c.shadowBlur = lit ? 28 : 10;
  c.shadowOffsetY = 6;
  disc(c, x, y, r + 3, '#6e391c');
  c.restore();
  disc(c, x, y, r, lit ? '#fff7bd' : '#efb966');
  disc(c, x, y, r - 5, lit ? '#ffbf35' : '#95502a');
  disc(c, x, y, r - 9, color);
}
export function pawBadge(c: C, x: number, y: number, paw: Paw, t: number) {
  disc(c, x, y, 32, '#fff6d0');
  disc(c, x, y, 28, '#eb5381');
  paw(c, x, y, 25 + sin(t * 5) * 2, 'white');
}
export function arrow(c: C, x: number, y: number, d: number) {
  c.save();
  c.translate(x, y);
  c.scale(d, 1);
  c.beginPath();
  c.moveTo(-8, -16);
  c.lineTo(9, 0);
  c.lineTo(-8, 16);
  c.lineJoin = c.lineCap = 'round';
  c.lineWidth = 18;
  c.strokeStyle = '#103a3d';
  c.stroke();
  c.lineWidth = 9;
  c.strokeStyle = '#ffe19a';
  c.stroke();
  c.restore();
}
export function title(c: C, s: string, x: number, y: number, size: number) {
  c.textAlign = 'center';
  c.font = 'bold ' + size + 'px Georgia,serif';
  c.fillStyle = '#fff6d0';
  c.shadowColor = '#172520';
  c.shadowBlur = 8;
  c.shadowOffsetY = 3;
  c.fillText(s, x, y);
  c.shadowColor = 'transparent';
}
const sample = new Wings();
for (let j = 0; j < 80; j++)
  for (let i = 0; i < 48; i++)
    sample.pixels[j * 48 + i] = [2, 1, 7, 6, 5][Math.floor(Math.hypot(i - 34, j - 12) / 9) % 5]!;
function icon(c: C, p: Pics, stop: Stop) {
  if(stop==='cake')c.drawImage(p[15]!, -112,-74,224,149);
  if(stop==='ice'){
    c.drawImage(p[24]!,0,360,360,360,-56,-19,112,112);
    c.drawImage(p[24]!,0,0,360,360,-53,-75,106,106);
  }
  if(stop==='balance'){
    c.drawImage(p[24]!,720,360,360,360,-61,-78,122,122);
    title(c,'1 + 2',0,57,38);
  }
  if(stop==='echo'){
    c.drawImage(p[19]!,0,0,360,480,-81,-77,118,158);
    title(c,'♫',42,14,55);
  }
  if(stop==='spell') {
    title(c,'ABC',0,9,47);
    for(let n=0;n<10;n++){
      c.fillStyle='#ffdc8a';
      c.fillRect((n%5-2)*19-7,25+Math.floor(n/5)*17,14,12);
    }
  }
  if (stop === 'tree') c.drawImage(p[9]!, 469, 0, 738, 738, -94, -89, 188, 188);
  if (stop === 'apples') {
    fruit(c, p, 3, 0, -12, 134);
    title(c, '123', 0, 65, 41);
  }
  if (stop === 'door') {
    title(c, 'A', -6, 32, 115);
    for (let j = 0; j < 8; j++) disc(c, 14 + j * 6, 39 - j * 10, 4, '#ffe579');
    star(c, 58, -39, 12);
  }
  if (stop === 'pattern') {
    fruit(c, p, 4, -42, -23, 60);
    fruit(c, p, 6, 0, -23, 60);
    fruit(c, p, 4, 42, -23, 60);
    title(c, '?', 0, 57, 56);
  }
  if (stop === 'butterfly') {
    c.save();
    c.scale(0.31, 0.31);
    butterfly(c, sample);
    c.restore();
  }
  if (stop === 'pairs') {
    for (const d of [-1, 1]) {
      c.save();
      c.translate(31 * d, 0);
      c.rotate(0.19 * d);
      c.fillStyle = '#fff1bd';
      c.beginPath();
      rounded(c, -29, -43, 58, 86, 10);
      c.fill();
      fruit(c, p, 5, 0, 0, 53);
      c.restore();
    }
  }
}
function layout(p:Paths){
  const visible=p.routes.length;
  return {visible,centre:(visible-1)/2,spacing:1152/visible};
}
export function tapMenu(p: Paths, x: number, y: number) {
  if (p.location === 'islands') {
    if (Math.abs(x - 640) < 60) return false;
    p.island = x > 640 ? 1 : 0;
    return true;
  }
  if (p.location === 'map' && x < 155 && y > 568 && !p.travel) {
    p.location = 'islands';
    p.time = 0;
    return false;
  }
  if (p.finished) {
    if (Math.hypot(Math.abs(x - 640) - 157, y - 367) > 120) return false;
    p.replay = x < 640;
    return true;
  }
  if (p.location !== 'map' || p.travel) return false;
  const {visible,centre,spacing}=layout(p);
  const n = Math.round((x - 640) / spacing + centre);
  if (n < 0 || n >= visible || Math.hypot(x - 640 - (n - centre) * spacing, y - 228) > spacing/2) return false;
  p.selected = n;
  return true;
}
export function clearing(c: C, p: Paths, pics: Pics, paw: Paw) {
  const t = p.time,
    u = p.travel;
  background(c,pics,t,p.island?20:8);
  if(p.island&&!p.finished&&!u)title(c,'Tortenreich',640,83,56);
  if (p.finished && p.location === 'cake') c.drawImage(pics[14]!, 0, 0, 1280, 720);
  if (p.finished) {
    c.fillStyle = '#06282a70';
    c.fillRect(0, 0, 1280, 720);
    c.save();
    c.translate(185,566);
    tutu(c,pics,t,318,'curtsy',t);
    c.restore();
    star(c, 640, 127, 73 + 4 * sin(4 * t));
    for (const d of [-1, 1]) {
      const x = 640 + d * 157,
        y = 367,
        lit = p.replay === d < 0;
      medal(c, x, y, lit ? 112 : 91, lit, lit ? '#137a70' : '#174447');
      c.save();
      c.translate(x, y);
      c.scale(lit ? 1 : 0.8, lit ? 1 : 0.8);
      c.strokeStyle = c.fillStyle = '#fff1bd';
      c.lineCap = c.lineJoin = 'round';
      c.lineWidth = 14;
      if (d < 0) {
        c.stroke(new Path2D('M43 -21 A48 48 0 1 0 48 6 M45 -55 V-20 H10'));
      } else c.fill(new Path2D('M-65 -3 L0 -60 L65 -3 H49 V48 H14 V10 H-14 V48 H-49 V-3Z'));
      c.restore();
      if (lit) pawBadge(c, x + 76, y + 72, paw, t);
      title(c, d < 0 ? 'Nochmal' : 'Zurück', x, 545, 40);
      if (!lit) arrow(c, 640, 367, d);
    }
    c.restore();
    return;
  }
  if (!u) {
    c.save();
    c.beginPath();
    c.arc(76, 639, 54, 0, 7);
    c.clip();
    c.drawImage(pics[13]!, 22, 585, 108, 108);
    c.restore();
    c.strokeStyle = '#ffeca5';
    c.lineWidth = 5;
    c.stroke();
  }
  const {visible,centre,spacing}=layout(p);
  const xAt = (i: number) => 640 + (i - centre) * spacing;
  for (let i = 0; i < visible; i++) {
    const active = i === p.selected,
      x = xAt(i),
      y = 228 + (active ? sin(t * 4) * 4 : 0),
      r = active ? 96 : 82;
    c.save();
    c.translate(x, y);
    medal(c, 0, 0, r, active, active ? '#0c7973' : '#18474a');
    c.save();
    c.beginPath();
    c.arc(0, 0, r - 9, 0, 7);
    c.clip();
    c.scale((r - 9) / 85, (r - 9) / 85);
    icon(c, pics, p.routes[i]!);
    c.restore();
    if (p.stars.has(p.routes[i]!)) {
      disc(c, -r * 0.68, -r * 0.68, 30, '#124244');
      star(c, -r * 0.68, -r * 0.68, 24);
    }
    if (active && !u) pawBadge(c, 72, 72, paw, t);
    c.restore();
  }
  const x = xAt(p.position),
    y = 628;
  if (!u)
    for (const d of [-1, 1]) if (p.routes[p.selected + d]) arrow(c, x + d * (119 + sin(t * 4) * 6), 525, d);
  c.save();
  c.translate(x, y);
  const moving = p.position !== p.selected;
  c.scale(p.position > p.selected || (!moving && p.selected > centre) ? -1 : 1, 1);
  tutu(c, pics, t, 280, u ? 'jump' : moving ? 'run' : 'idle', u, 1);
  c.restore();
  if (u > 0.75) {
    c.globalAlpha = (u - 0.75) * 4;
    c.fillStyle = '#102323';
    c.fillRect(0, 0, 1280, 720);
  }
  c.restore();
}
export function playBoard(c: C, q: Puzzle, p: Pics, paw: Paw) {
  const pairs = q.kind === 'pairs',
    t = q.time;
  background(c,p,t,pairs?22:21);
  c.fillStyle='#45203442';c.fillRect(0,0,1280,720);
  const correct = q.wait && q.cursor === q.answer;
  for (let i = 0; i < 3; i++) {
    const x = 550 + i * 90;
    disc(c, x, 82, 30, '#153f3d');
    star(c, x, 82, i < (pairs ? q.matched.size / 2 : q.round + Number(!!correct)) ? 24 : 8);
  }
  if (!pairs) {
    for (let i = 0; i < 6; i++) {
      const x = 190 + i * 180;
      medal(c, x, 245, 80, i === 5, i === 5 && !correct ? '#176359' : '#fff4d0');
      if (i !== 5 || correct) fruit(c, p, q.row[i]!, x, 245, 112);
      else title(c, '?', x, 271, 80);
    }
  }
  if (q.preview) {
    c.fillStyle = '#ffe599';
    c.fillRect(180, 515, 920 * (1 - t / 3), 8);
  }
  q.cards.forEach((value, i) => {
    const lit = q.cursor === i && !q.preview,
      matched = q.matched.has(i);
    const x = 640 + (i - (q.cards.length - 1) / 2) * (pairs ? 198 : 292),
      y = (pairs ? 338 : 517) - (lit ? 12 : 0);
    const face = !pairs || q.preview || q.first === i || q.second === i || matched;
    const r = pairs ? 86 : 100;
    c.save();
    c.translate(x, y);
    if (lit && q.wait && !pairs && !correct) c.translate(8 * sin(q.wait * 32), 0);
    if (pairs) {
      c.fillStyle = lit ? '#fffab9' : '#ac673a';
      c.beginPath();
      rounded(c, -91, -123, 182, 246, 25);
      c.fill();
      c.fillStyle = matched ? '#87d197' : lit ? '#ffbe40' : '#edb75c';
      c.beginPath();
      rounded(c, -86, -118, 172, 236, 21);
      c.fill();
      c.fillStyle = face ? '#fff3cf' : lit ? '#177f7c' : '#153c50';
      c.beginPath();
      rounded(c, -81, -113, 162, 226, 18);
      c.fill();
      if (!face) {
        star(c, 0, 0, 37);
        for (const d of [-1, 1]) disc(c, 0, d * 80, 6, '#efca78');
      }
    } else medal(c, 0, 0, r, lit);
    if (face) fruit(c, p, value, 0, 0, pairs ? 142 : 148);
    if (matched) star(c, -58, -86, 21);
    if (lit && q.ready && !matched && q.first !== i) pawBadge(c, r - 24, pairs ? -100 : -75, paw, t);
    c.restore();
  });
  if (!q.preview) {
    if (q.cursor > 0) arrow(c, pairs ? 42 : 145, pairs ? 340 : 517, -1);
    if (q.cursor < q.cards.length - 1) arrow(c, pairs ? 1238 : 1135, pairs ? 340 : 517, 1);
  }
  c.restore();
}
