import { stops, type Paths } from './paths.ts';
const { sin, cos, PI } = Math;
// Follow the turns of each illustrated path from the same foreground clearing.
const routes = [
  [
    [640, 610],
    [553, 536],
    [440, 449],
    [351, 408],
    [236, 365],
    [205, 306],
  ],
  [
    [640, 610],
    [601, 512],
    [579, 439],
    [597, 378],
    [634, 312],
    [632, 276],
  ],
  [
    [640, 610],
    [724, 530],
    [792, 455],
    [869, 419],
    [904, 355],
    [973, 310],
  ],
];
export function clearing(
  c: CanvasRenderingContext2D,
  p: Paths,
  pics: HTMLImageElement[],
  paw: (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => void,
) {
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  c.drawImage(pics[p.page === 1 ? 13 : 11]!, 0, 0, 1280, 720);
  const t = p.time,
    u = p.travel;
  function circle(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, PI * 2);
    c.fill();
  }
  function point(q: number) {
    const route = routes[p.slot]!,
      k = Math.min(4, Math.floor(q * 5)),
      f = q * 5 - k;
    return [0, 1].map((i) => route[k]![i]! * (1 - f) + route[k + 1]![i]! * f) as [number, number];
  }
  for (let i = 0; i < 36; i++)
    circle((i * 179 + 13 * sin(i + t)) % 1280, 650 - ((i * 87 + t * 10) % 650), 1.8 + sin(t + i), '#fffbb0bd');
  for (let i = 1; i <= 13; i++) {
    const [x, y] = point(i / 14);
    c.save();
    c.translate(x, y);
    c.rotate((p.slot - 1) * 0.86);
    c.shadowBlur = 9;
    c.shadowColor = '#ea8d16';
    paw(c, i % 2 ? 7 : -7, 0, 10 + 3 * sin(i - t * 6), '#fff7bd');
    c.restore();
  }
  for (let n = 0; n < p.size; n++) {
    const i = p.size === 1 ? 1 : n;
    const stop = p.visible[n]!;
    const [x, y] = routes[i]![5]!;
    const active = i === p.slot;
    c.save();
    c.translate(x!, y! - 47 + (active ? sin(t * 4) * 5 : 0));
    const s = active ? 1.12 : 0.87;
    c.scale(s, s);
    c.shadowColor = active ? '#fff39c' : '#341404aa';
    c.shadowBlur = active ? 24 : 9;
    c.shadowOffsetY = 6;
    circle(0, 0, 74, active ? '#ffeb91' : '#633314');
    c.shadowColor = 'transparent';
    circle(0, 0, 69, active ? '#fffbe0' : '#edb863');
    circle(0, 0, 64, active ? '#167972' : '#194344');
    c.save();
    c.beginPath();
    c.arc(0, 0, 60, 0, 7);
    c.clip();
    if (stop === 'apples') c.drawImage(pics[8]!, 385, 0, 490, 530, -49, -54, 98, 106);
    if (stop === 'tree') c.drawImage(pics[12]!, 469, 0, 738, 738, -66, -61, 132, 132);
    if (stop === 'door') {
      c.fillStyle = '#ffed93';
      c.font = 'bold 88px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('A', 0, 30);
    }
    if (stop === 'bridge') c.drawImage(pics[2]!, -59, -57, 118, 118);
    c.restore();
    if (p.stars.has(stop)) {
      c.save();
      c.translate(-51, -51);
      circle(0, 0, 30, '#104338');
      c.beginPath();
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? 13 : 25;
        c.lineTo(sin((j * PI) / 5) * r, -cos((j * PI) / 5) * r);
      }
      c.closePath();
      c.lineJoin = 'round';
      c.lineWidth = 3;
      c.strokeStyle = '#fff3b7';
      c.stroke();
      c.fillStyle = '#ffbf26';
      c.fill();
      c.restore();
    }
    if (active && !u) {
      circle(48, 49, 32, '#fff6d0');
      circle(48, 49, 28, '#eb5381');
      paw(c, 48, 49, 25 + sin(t * 5) * 2, 'white');
    }
    c.restore();
  }
  const [x, y] = p.slide ? [640 - p.slide * 740, 610] : point(u * 0.94);
  c.save();
  c.translate(x, y);
  c.scale((p.slide ? Math.sign(p.slide) : p.slot === 0 ? -1 : 1) * (1 - u * 0.48), 1 - u * 0.48);
  c.fillStyle = '#39130c55';
  c.beginPath();
  c.ellipse(0, 1, 62, 12, 0, 0, 7);
  c.fill();
  const frame = p.slide
    ? Math.floor(Math.abs(p.slide) * 25) % 15
    : u
      ? Math.floor(u * 26) % 13
      : Math.floor(t * 8) % 32;
  c.drawImage(
    pics[p.slide ? 5 : u ? 3 : 4]!,
    (frame % 4) * 512,
    Math.floor(frame / 4) * 512,
    512,
    512,
    -120,
    -217,
    240,
    240,
  );
  c.restore();
  if (!u)
    for (const d of [-1, 1]) {
      if (p.selected + d < 0 || p.selected + d >= stops.length) continue;
      c.save();
      c.translate(640 + d * (149 + sin(t * 4) * 5), 564);
      c.scale(d, 1);
      if (Math.floor((p.selected + d) / 3) !== p.page) {
        circle(0, 0, 42 + 3 * sin(t * 4), '#ffdf86');
        c.save();
        c.translate(66, 0);
        c.scale(d, 1);
        c.fillStyle = '#fff5cf';
        c.font = 'bold 42px Georgia,serif';
        c.textAlign = 'center';
        circle(0, 0, 28, '#175454');
        c.fillStyle = '#ffe898';
        if (d > 0) c.fillText('A', 0, 14); else paw(c,0,0,23,'#ffe898');
        c.restore();
      }
      circle(0, 0, 35, '#193d3bdb');
      c.beginPath();
      c.moveTo(-7, -16);
      c.lineTo(10, 0);
      c.lineTo(-7, 16);
      c.lineWidth = 10;
      c.strokeStyle = '#ffdf86';
      c.lineJoin = c.lineCap = 'round';
      c.stroke();
      c.restore();
    }
  const pages = Math.ceil(stops.length / 3);
  for (let j = 0; j < pages; j++)
    circle(640 + (j - (pages - 1) / 2) * 28, 667, j === p.page ? 10 : 7, j === p.page ? '#ffeb98' : '#144844');
  if (u > 0.75) {
    c.globalAlpha = (u - 0.75) * 4;
    c.fillStyle = '#242215';
    c.fillRect(0, 0, 1280, 720);
  }
  c.restore();
}
