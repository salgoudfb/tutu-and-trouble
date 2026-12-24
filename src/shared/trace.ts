// The same guide in a 400-unit square on both screens. Only lit beads cross the wire.
export const alphabet = 'AEMNZK';
export type Ink = `ink:${string}`;
export function isInk(v: unknown): v is Ink {
  return typeof v === 'string' && /^ink:[AEMNZK]:[01]{1,140}$/.test(v);
}
const guides: Record<string, number[][]> = {
  A: [
    [70, 338, 200, 62, 330, 338],
    [123, 227, 277, 227],
  ],
  E: [
    [302, 65, 98, 65, 98, 335, 302, 335],
    [98, 200, 260, 200],
  ],
  M: [[56, 335, 56, 65, 200, 247, 344, 65, 344, 335]],
  N: [[83, 335, 83, 65, 317, 335, 317, 65]],
  Z: [[75, 65, 325, 65, 75, 335, 325, 335]],
  K: [
    [100, 65, 100, 335],
    [306, 65, 100, 218, 312, 335],
  ],
};
export class Trace {
  letter: string;
  beads: { x: number; y: number; lit: boolean; part: number }[] = [];
  time = 0;
  celebration = 0;
  constructor(letter = 'A') {
    this.letter = letter;
    for (const [part, path] of guides[letter]!.entries()) {
      for (let j = 2; j < path.length; j += 2) {
        const x = path[j - 2]!,
          y = path[j - 1]!,
          dx = path[j]! - x,
          dy = path[j + 1]! - y;
        const steps = Math.ceil(Math.hypot(dx, dy) / 13);
        for (let i = j === 2 ? 0 : 1; i <= steps; i++)
          this.beads.push({ x: x + (dx * i) / steps, y: y + (dy * i) / steps, part, lit: false });
      }
    }
  }
  get code(): Ink {
    return `ink:${this.letter}:${this.beads.map((b) => (b.lit ? '1' : '0')).join('')}`;
  }
  merge(value: Ink) {
    const [, letter, bits] = value.split(':');
    if (letter !== this.letter || bits?.length !== this.beads.length) return;
    this.beads.forEach((b, i) => {
      if (bits[i] === '1') b.lit = true;
    });
  }
  get done() {
    return guides[this.letter]!.every((_, i) => {
      const part = this.beads.filter((b) => b.part === i);
      return part.filter((b) => b.lit).length >= part.length * 0.82;
    });
  }
  mark(x: number, y: number) {
    for (const b of this.beads) if (Math.hypot(b.x - x, b.y - y) < 35) b.lit = true;
  }
  paint(c: CanvasRenderingContext2D) {
    c.save();
    const next = this.beads.find((b) => !b.lit);
    for (const b of this.beads) {
      c.fillStyle = '#ffe0a2';
      c.beginPath();
      c.arc(b.x, b.y, 18, 0, 7);
      c.fill();
    }
    for (const b of this.beads) {
      c.fillStyle = '#236068';
      c.beginPath();
      c.arc(b.x, b.y, 15, 0, 7);
      c.fill();
    }
    for (const b of this.beads) {
      c.fillStyle = b.lit ? '#70fff1' : '#fff4c9';
      c.beginPath();
      c.arc(b.x, b.y, b.lit ? 13 : 3, 0, 7);
      c.fill();
    }
    if (next && !this.done) {
      c.shadowBlur = 15;
      c.shadowColor = '#ffad17';
      c.fillStyle = '#ffd260';
      c.beginPath();
      c.arc(next.x, next.y, 10 + 3 * Math.sin(this.time * 5), 0, 7);
      c.fill();
    }
    c.restore();
  }
}

export function bindTrace(canvas: HTMLCanvasElement, current: () => Trace | undefined, tv = false) {
  let last: { x: number; y: number; id: number } | undefined;
  function mark(e: PointerEvent) {
    const trace = current();
    if (!trace) return;
    const box = canvas.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * (tv ? 1280 : 400) - (tv ? 440 : 0);
    const y = ((e.clientY - box.top) / box.height) * (tv ? 720 : 400) - (tv ? 155 : 0);
    if (last) {
      const steps = Math.min(50, Math.ceil(Math.hypot(x - last.x, y - last.y) / 10));
      for (let j = 1; j < steps; j++)
        trace.mark(last.x + ((x - last.x) * j) / steps, last.y + ((y - last.y) * j) / steps);
    }
    trace.mark(x, y);
    last = { x, y, id: e.pointerId };
  }
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    if (!current() || !e.isPrimary) return;
    last = undefined;
    canvas.setPointerCapture(e.pointerId);
    mark(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === last?.id) mark(e);
  });
  canvas.addEventListener('lostpointercapture', () => {
    last = undefined;
  });
}
