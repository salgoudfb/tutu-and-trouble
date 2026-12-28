import { boardX, boardY, butterfly, easel, type Wings } from '../shared/wings.ts';
import { disc, rounded } from './clearing.ts';
import { tutu } from './tutu.ts';
const { sin, cos, PI } = Math;
const ease = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};
export function meadow(c: CanvasRenderingContext2D, g: Wings, pics: HTMLImageElement[]) {
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  const f = g.flight,
    t = g.time,
    z = ease((f - 2.1) / 2.4);
  c.drawImage(pics[16]!, -125 * z, -45 * z, 1280 + 310 * z, 720 + 185 * z);
  for (let i = 0; i < 45; i++)
    disc(
      c,
      (i * 187 + sin(t + i) * 17) % 1280,
      700 - ((i * 51 + 14 * t) % 660),
      1.9 + 1.6 * sin(i + 3 * t),
      '#fff4adb9',
    );
  const x = 260 + 216 * z,
    y = 590 + 357 * z + z * 4 * sin(f * 3),
    size = 464 + 570 * z;
  c.save();
  c.translate(x, y);
  // Hold the nose steady once the butterfly is close.
  tutu(c, pics, z === 1 ? 0 : t, size, 'idle');
  c.restore();
  if (!g.flying) {
    c.save();
    c.translate(boardX, boardY);
    c.beginPath();
    rounded(c, 0, 0, 620, 540, 62);
    c.fillStyle = '#15394bba';
    c.fill();
    c.strokeStyle = '#ffe9a8';
    c.lineWidth = 5;
    c.stroke();
    easel(c, g);
    c.restore();
  } else {
    const settle = ease((f - 3.65) / 1.45);
    const noseX = x + size * 0.134,
      noseY = y - size * 0.56;
    const route = (s: number) => {
      const a = ease(s / 5.1);
      return [
        boardX + 300 + (noseX - boardX - 300) * a + sin(2 * PI * a) * 299,
        boardY + 228 + (noseY - boardY - 228) * a + sin(PI * a) * sin(3 * PI * a + 0.55) * 191,
      ] as const;
    };
    const [bx, by] = route(f);
    if (f < 5.9)
      for (let i = 1; i < 34; i++) {
        const [px, py] = route(Math.max(0, f - i * 0.025));
        c.globalAlpha = (1 - i / 34) * (1 - ease((f - 4.9) / 0.95));
        disc(c, px + cos(i * 13) * 14, py + sin(i * 7) * 14, 2 + (i % 4), '#fff3a1');
      }
    c.globalAlpha = 1;
    const scale = 1 - 0.56 * ease(f / 1.1) - 0.27 * ease((f - 2.5) / 2.6);
    c.translate(bx, by - 12 * settle);
    c.rotate(0.39 * sin(f * 3) * (1 - settle) + 0.05 * settle);
    c.scale(scale, scale);
    butterfly(c, g, 1 - (0.79 - 0.38 * settle) * Math.sin(f * 9.5 - settle * (f - 5.1) * 7) ** 2);
  }
  c.restore();
}
