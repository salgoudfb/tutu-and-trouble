import { tutu } from './tutu.ts';
import type { Trace } from '../shared/trace.ts';
export function door(c: CanvasRenderingContext2D, g: Trace, pics: HTMLImageElement[]) {
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  c.drawImage(pics[10]!, 0, 0, 1280, 720);
  const u = Math.min(1, g.celebration / 1.1);
  if (!u) {
    c.save();
    c.translate(440, 155);
    g.paint(c);
    c.restore();
  } else {
    c.save();
    c.beginPath();
    c.moveTo(405, 598);
    c.lineTo(405, 305);
    c.bezierCurveTo(405, -11, 875, -11, 875, 305);
    c.lineTo(875, 598);
    c.closePath();
    c.clip();
    c.beginPath();
    c.rect(640 - 240 * u, 0, 480 * u, 600);
    c.clip();
    c.drawImage(pics[8]!, 110, 60, 1060, 546);
    // Wait until the opening is wide enough for her outstretched arms.
    c.save();
    c.translate(640, 577);
    const age = g.celebration - 0.89;
    tutu(c, pics, g.time, 369, 'jump', age < 1.17 ? age : age - 1.17);
    c.restore();
    c.fillStyle = 'rgba(255,244,154,' + (1 - u) + ')';
    c.fillRect(400, 0, 480, 600);
    c.restore();
  }
  for (let i = 0; i < 48; i++) {
    c.fillStyle = i % 2 ? '#ffeb9c' : '#bafff6';
    c.beginPath();
    c.arc(
      (i * 177 + 15 * Math.sin(i + g.time)) % 1280,
      680 - ((i * 71 + g.time * 30) % 670),
      1.8 + Math.sin(g.time * 3 + i) + u * 3,
      0,
      7,
    );
    c.fill();
  }
  c.restore();
}
