import { type Tree } from './tree.ts';
const { sin, cos, PI } = Math;
const unit = (x: number) => Math.max(0, Math.min(1, x));

let brows: HTMLImageElement | undefined;

export function glade(
  c: CanvasRenderingContext2D,
  g: Tree,
  bg: HTMLImageElement,
  food: HTMLImageElement,
  paw: (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => void,
  smile: HTMLImageElement,
  voice: number,
  apple: HTMLImageElement,
  snacks: HTMLImageElement,
) {
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  const t = g.time,
    feeding = g.phase === 'feed',
    age = g.age;
  const sneeze = feeding && !g.correct ? unit((age - 0.9) / 0.65) : 0;
  const shake = sin(PI * sneeze) * sin(20 * sneeze) * 9;
  c.drawImage(smile, -12 + shake, -7, 1304, 734);
  // Feathered upper face only. Dialogue and bites own the lower face.
  if (!brows) {
    brows = new Image();
    brows.src = "/woods/oak-motion.webp";
  }
  if (brows.naturalWidth) {
    const beat = t % 5.7;
    const frame = Math.min(39, Math.floor(beat * 10));
    c.save();
    c.globalAlpha *= unit(Math.min(beat, 4 - beat) * 5);
    c.drawImage(brows, frame % 5 * 660, Math.floor(frame / 5) * 256, 660, 256,
      -12 + shake + 310 * 1304 / 1280, -7, 660 * 1304 / 1280, 256 * 734 / 720);
    c.restore();
  }
  // Reveal the original mouth inside the closed smile. The moustache stays put.
  const bite = feeding ? unit(1 - Math.abs(age - 0.63) * 2.8) : 0;
  const open = Math.max(voice, bite);
  if (open > 0.035) {
    c.save();
    c.translate(shake, 0);
    c.beginPath();
    c.moveTo(537, 299);
    c.quadraticCurveTo(638, 375 - open * 139, 743, 299);
    c.bezierCurveTo(719, 360 + open * 89, 568, 360 + open * 89, 537, 299);
    c.clip();
    c.drawImage(bg, -12, -7, 1304, 734);
    c.restore();
  }
  function disk(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.fillStyle = color;
    c.fill();
  }
  function badge(x: number, y: number, r: number, letter: string, lit: boolean) {
    disk(x, y + 5, r + 2, '#43220cb0');
    disk(x, y, r + 2, '#743e20');
    disk(x, y, r, '#ffdb85');
    disk(x, y, r - 5, lit ? '#00756a' : '#173e42');
    c.fillStyle = '#fff4cc';
    c.font = 'bold ' + r * 1.27 + 'px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(letter, x, y + r * 0.08);
  }
  function item(i: number, x: number, y: number, size: number, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const index = g.menu[i]!;
    if (index === 3) c.drawImage(apple, 385, 0, 490, 530, -size / 2, -size / 2, size, size);
    else {
      const sheet = index < 3 ? food : snacks;
      const cell = sheet.width / 3;
      c.drawImage(
        sheet,
        (index < 3 ? index : index - 4) * cell,
        0,
        cell,
        sheet.height,
        -size / 2,
        -size / 2,
        size,
        size,
      );
    }
    c.restore();
  }
  for (let i = 0; i < 32; i++)
    disk((i * 179 + sin(t + i) * 20) % 1280, 510 - ((i * 41 + t * 15) % 520), 1.8 + 1.3 * sin(t + i), '#ffed9aab');
  // Three little acorn-coloured lights record how many bites he has eaten.
  const bites = g.round + Number(feeding && g.correct && age > 0.7);
  for (let i = 0; i < 3; i++) {
    const x = 1064 + 48 * i;
    disk(x, 65, 19, '#ffdc90');
    disk(x, 65, 16, '#123f41');
    if (i < bites) paw(c, x, 65, 15, '#ffdd83');
  }
  if (g.phase !== 'intro') {
    const y = 125 + 5 * sin(t * 2);
    for (let j = 0; j < 3; j++) disk(425 - 46 * j, y + 135 - 35 * j, 9 + j * 4, '#fff0c6');
    badge(260, y, 80 + 3 * sin(t * 3), g.target.letter, true);
  }
  for (let i = 0; i < 3; i++) {
    const x = 323 + i * 317,
      selected = g.choice === i,
      y = 558 - (selected ? 13 : 0);
    if (selected) {
      c.save();
      c.shadowColor = '#ffe46e';
      c.shadowBlur = 26;
      disk(x, y, 108 + 4 * sin(5 * t), '#ffc962');
      c.restore();
    }
    disk(x, y + 6, 103, '#51260eac');
    disk(x, y, 102, '#854426');
    disk(x, y, 98, '#ffcf7e');
    disk(x, y, 92, '#ffedbd');
    if (!feeding || !selected) item(i, x, y - 6 + (selected ? sin(4 * t) * 5 : 0), selected ? 162 : 142);

    if (g.ready && selected) {
      disk(x + 83, y - 68, 32, '#fff1c6');
      disk(x + 83, y - 68, 28, '#e95786');
      paw(c, x + 83, y - 68, 25 + sin(t * 5) * 2, 'white');
    }
  }
  if (g.ready) {
    for (const d of [-1, 1]) {
      if (g.choice>=0 && (g.choice + d < 0 || g.choice + d > 2)) continue;
      c.save();
      c.translate(323 + 317 * (g.choice<0?1:g.choice) + d * (156 + sin(t * 4) * 6), 545);
      c.scale(d, 1);
      c.beginPath();
      c.moveTo(-9, -17);
      c.lineTo(9, 0);
      c.lineTo(-9, 17);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = 19;
      c.strokeStyle = '#174247';
      c.stroke();
      c.lineWidth = 11;
      c.strokeStyle = '#ffdf86';
      c.stroke();
      c.restore();
    }
  }
  if (feeding) {
    const a = unit(age / 0.65),
      b = unit((age - 1.08) / 0.88);
    const u = 1 - a + b;
    if (age < 0.65 || (!g.correct && age >= 1.08))
      item(g.choice, 640 + (g.choice - 1) * 317 * u, 345 + 194 * u - 115 * sin(PI * u), 68 + 94 * u, b * PI * 2);
    const k = unit((age - (g.correct ? 0.65 : 1.04)) / 0.95);
    if (k > 0 && k < 1)
      for (let i = 0; i < 32; i++) {
        const x = 640 + cos(i * 13) * k * (145 + i * 5),
          y = 340 + sin(i * 13) * k * 155 + 160 * k * k;
        disk(x, y, 8 * (1 - k), g.correct ? ['#ffcd57', '#8ad08c', '#fff0ad'][i % 3]! : '#fffcdecc');
      }
  }
  const fade = Math.max(1 - unit(t / 0.36), feeding && g.round === 2 && g.correct ? unit((age - 3.34) / 0.36) : 0);
  if (fade) {
    c.fillStyle = 'rgba(37,34,21,' + fade + ')';
    c.fillRect(0, 0, 1280, 720);
  }
  c.restore();
}
