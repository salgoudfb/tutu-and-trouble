import type { Apples } from './apples.ts';
const { sin, cos, PI } = Math;
export function river(
  c: CanvasRenderingContext2D,
  a: Apples,
  bg: HTMLImageElement,
  fruit: HTMLImageElement,
  friend: HTMLImageElement,
) {
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  const t = a.time,
    happy = a.phase === 'thanks';
  c.globalAlpha = Math.min(1, t * 3, happy ? (3.3 - a.age) * 3 : 1);
  c.drawImage(bg, 0, 0, 1280, 720);
  function oval(x: number, y: number, w: number, h: number, color: string, stroke = false) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, PI * 2);
    if (stroke) {
      c.lineWidth = 2;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function apple(x: number, y: number, r: number) {
    c.drawImage(fruit, 385, 0, 490, 530, x - r, y - r * 1.08, 2 * r, 2.16 * r);
  }
  for (let i = 0; i < 42; i++) {
    const y = 274 + ((i * 137 + t * 29) % 400);
    oval(167 + ((i * 317) % 950) + sin(i + t) * 10, y, 10 + sin(t * 3 + i) * 8, 1.3, '#fffac84a');
  }
  const bob = sin(3 * t) * 4;
  c.drawImage(
    friend,
    t % 3.8 < 0.14 ? 1077 : 204,
    18,
    462,
    408,
    153,
    99 + bob - (happy ? 25 * Math.abs(sin(t * 6)) : 0),
    150,
    132,
  );
  const slot = (i: number) => 640 + 86 * (i - (a.target - 1) / 2);
  for (let i = 0; i < a.target; i++) {
    const x = slot(i),
      y = 67;
    oval(x, y + 3, 39, 39, '#49240988');
    oval(x, y, 39, 39, '#ffdf95');
    oval(x, y, 35, 35, i < a.count ? '#fff5cf' : '#143a3b');
    if (i < a.count) apple(x, y, 31 + (i === a.count - 1 ? 10 * Math.max(0, 1 - a.age * 3) : 0));
    else {
      c.fillStyle = '#ffedc3';
      c.font = 'bold 38px Georgia, serif';
      c.textAlign = 'center';
      c.fillText(String(i + 1), x, y + 13);
    }
  }
  const bx = a.basket,
    by = 569 + bob;
  oval(bx, by + 70, 157, 24, '#073d4655');
  oval(bx, by + 70, 169, 28, '#fffacf80', true);
  c.drawImage(fruit, 112, 690, 1030, 557, bx - 160, by - 58, 320, 173);
  const p = a.progress,
    x = a.x + sin(t * 3) * 6 * (1 - p),
    y = 254 + 274 * p + bob;
  function group(cx: number, cy: number, n: number) {
    const r = (28 + 26 * p) * (n === 1 ? 1 : 0.76);
    oval(cx, cy + r * 0.8, r * n, 9, '#0e454c66');
    oval(cx, cy + r * 0.84, r * n + 6, 10, '#fffad8ba', true);
    for (let i = 0; i < n; i++) apple(cx + (i - (n - 1) / 2) * r * 1.78, cy, r);
  }
  if (!happy && (!a.count || a.age >= 0.99)) {
    group(x, y, a.bunch);
    if (a.final) {
      group(a.other, y - 125 * sin(PI * Math.min(1, (3 - a.retry) * 0.95)), a.alternative);
    }
    if (a.count && (!a.final || a.hint) && Math.abs(a.x - bx) > 110) {
      const d = Math.sign(a.x - bx);
      c.save();
      c.translate(bx + d * (184 + sin(5 * t) * 8), by);
      c.scale(d, 1);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-10, -19);
      c.lineTo(10, 0);
      c.lineTo(-10, 19);
      c.strokeStyle = '#145053';
      c.lineWidth = 18;
      c.stroke();
      c.strokeStyle = '#ffe792';
      c.lineWidth = 11;
      c.stroke();
      c.restore();
    }
  }
  if (a.count) {
    for (let j = 0; j < a.last; j++) {
      const u = Math.min(1, Math.max(0, (a.age - j * 0.12) * 1.6));
      if (u < 1)
        apple(bx + (slot(a.count - a.last + j) - bx) * u, by - 36 - 466 * u - 100 * sin(u * PI), 46 - 15 * u);
    }
    for (let i = 0; i < 24; i++) {
      const k = (a.age + i * 0.013) % (happy ? 1.2 : 2);
      if (k > 0.85 || (!happy && a.age > 1)) continue;
      oval(
        bx + sin(i * 15) * k * 220,
        by - 40 - 410 * k + 420 * k * k + cos(i) * 80 * k,
        5 * (1 - k),
        8 * (1 - k),
        ['#ffd462', '#fffbd3', '#ff9571'][i % 3]!,
      );
    }
  }
  c.restore();
}
