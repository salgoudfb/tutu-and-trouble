// One half of the design. Each character carries two three-bit palette entries.
const colours = ['#ffefc2', '#f54277', '#ff9627', '#ffe241', '#42d783', '#13c6de', '#5349da', '#bc50df'];
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export type Painting = `wings:${string}`;
export function isPainting(v: unknown): v is Painting {
  return typeof v === 'string' && v.length === 1927 && /^wings:[01][A-Za-z0-9_-]{1920}$/.test(v);
}
export class Wings {
  pixels = new Uint8Array(48 * 80);
  colour = 1;
  flying = false;
  time = 0;
  flight = 0;
  private cache?: Painting;
  private history: Uint8Array[] = [];
  get painted() {
    return this.pixels.some(Boolean);
  }
  get code(): Painting {
    if (!this.cache) {
      let data = '';
      for (let i = 0; i < this.pixels.length; i += 2)
        data += alphabet[this.pixels[i]! * 8 + this.pixels[i + 1]!]!;
      this.cache = `wings:${Number(this.flying)}${data}`;
    }
    return this.cache;
  }
  receive(code: Painting) {
    if (this.flying || this.code === code) return;
    for (let i = 7; i < code.length; i++) {
      const pair = alphabet.indexOf(code[i]!);
      this.pixels[(i - 7) * 2] = pair >> 3;
      this.pixels[(i - 7) * 2 + 1] = pair & 7;
    }
    this.history = [];
    this.cache = undefined;
    if (code[6] === '1') this.launch();
  }
  launch() {
    if (!this.painted || this.flying) return;
    this.flying = true;
    this.cache = undefined;
  }
  begin() {
    this.history.push(this.pixels.slice());
    if (this.history.length > 32) this.history.shift();
  }
  undo() {
    if (this.flying) return;
    const previous = this.history.pop();
    if (previous) {
      this.pixels.set(previous);
      this.cache = undefined;
    }
  }
  dab(x: number, y: number) {
    if (this.flying) return;
    const a = Math.abs(x) / 5,
      b = (y + 200) / 5;
    for (let j = Math.max(0, Math.floor(b - 4)); j < Math.min(80, b + 4); j++)
      for (let i = Math.max(0, Math.floor(a - 4)); i < Math.min(48, a + 4); i++) {
        if ((i + 0.5 - a) ** 2 + (j + 0.5 - b) ** 2 < 15) {
          this.pixels[j * 48 + i] = this.colour;
          this.cache = undefined;
        }
      }
  }
}
type C = CanvasRenderingContext2D;
const outline =
  'M8 -19 C45 -131 172 -210 216 -176 C250 -145 202 -18 133 6 C211 32 180 131 111 164 C42 199 20 106 8 40 Z';
function disk(c: C, x: number, y: number, r: number, col: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = col;
  c.fill();
}
const textures = new WeakMap<Wings, { code: string; canvas: HTMLCanvasElement }>();
function texture(g: Wings) {
  let t = textures.get(g);
  if (!t) {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 80;
    t = { canvas, code: '' };
    textures.set(g, t);
  }
  if (t.code !== g.code) {
    const ctx = t.canvas.getContext('2d')!;
    g.pixels.forEach((v, i) => {
      ctx.fillStyle = colours[v]!;
      ctx.fillRect(i % 48, Math.floor(i / 48), 1, 1);
    });
    t.code = g.code;
  }
  return t.canvas;
}
export function butterfly(c: C, g: Wings, fold = 1) {
  const wing = new Path2D(outline);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d * fold, 1);
    c.save();
    c.clip(wing);
    c.drawImage(texture(g), 0, -200, 240, 400);
    const sheen = c.createLinearGradient(10, -180, 110, 175);
    sheen.addColorStop(0, '#ffffff68');
    sheen.addColorStop(0.55, '#ffffff00');
    sheen.addColorStop(1, '#ed68302e');
    c.fillStyle = sheen;
    c.fillRect(0, -200, 240, 400);
    c.restore();
    c.strokeStyle = '#422349';
    c.lineWidth = 15;
    c.stroke(wing);
    c.strokeStyle = '#ffd371';
    c.lineWidth = 6;
    c.stroke(wing);
    c.strokeStyle = '#753e5b55';
    c.lineWidth = 3;
    c.stroke(new Path2D('M11 5 Q76 -87 184 -147 M11 5 Q92 -30 133 6 M11 17 Q109 43 112 139'));
    for (const [x, y, r] of [
      [195, -154, 9],
      [201, -126, 6],
      [193, -101, 4],
      [119, 133, 8],
      [143, 111, 5],
      [154, 89, 4],
    ] as const)
      disk(c, x, y, r, '#fff8cc');
    c.restore();
    c.save();
    c.scale(d, 1);
    c.strokeStyle = '#40223e';
    c.lineWidth = 6;
    c.stroke(new Path2D('M5 -31 Q23 -94 49 -82'));
    disk(c, 49, -82, 8, '#ffb541');
    c.restore();
  }
  for (let i = 4; i >= 0; i--) disk(c, 0, i * 17, 17 - i * 1.5, i % 2 ? '#8f4958' : '#512244');
  disk(c, 0, -24, 24, '#46203e');
  for (const d of [-1, 1]) disk(c, d * 9, -28, 4, '#fff1c6');
  c.restore();
}
export const boardX = 510,
  boardY = 87;
const paletteX = (i: number) => 48 + 65 * i;
export function easel(c: C, g: Wings) {
  c.save();
  c.save();
  c.translate(300, 228);
  c.shadowBlur = 15;
  c.shadowColor = '#38203280';
  c.shadowOffsetY = 6;
  butterfly(c, g);
  c.restore();
  for (let i = 1; i <= 7; i++) {
    const x = paletteX(i - 1),
      y = 488;
    disk(c, x, y, 31, '#412544');
    disk(c, x, y, 28, g.colour === i ? '#fffbd9' : '#bd8041');
    disk(c, x, y, 23, colours[i]!);
    disk(c, x - 7, y - 8, 5, '#ffffff80');
    if (i === g.colour) {
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x, y, 31, 0, 7);
      c.stroke();
    }
  }
  disk(c, 503, 488, 30, '#164957');
  c.strokeStyle = '#ffefc4';
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = 5;
  c.stroke(new Path2D('M491 484 A14 14 0 1 1 494 499 M490 474 L490 485 L501 485'));
  disk(c, 572, 488, 31, '#ffe79d');
  disk(c, 572, 488, 27, g.painted ? '#008760' : '#83777b');
  c.strokeStyle = '#fff';
  c.lineWidth = 6;
  c.stroke(new Path2D('M559 488 L569 498 L586 477'));
  c.restore();
}
export function bindWings(canvas: HTMLCanvasElement, current: () => Wings | undefined, tv = false) {
  const hit = document.createElement('canvas').getContext('2d')!;
  const wing = new Path2D(outline);
  let last: { x: number; y: number; id: number; g: Wings } | undefined;
  function pointer(e: PointerEvent, down: boolean) {
    const g = current();
    if (!g || g.flying || !e.isPrimary || (!down && last?.id !== e.pointerId)) return;
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * (tv ? 1280 : 620) - (tv ? boardX : 0);
    const y = ((e.clientY - r.top) / r.height) * (tv ? 720 : 540) - (tv ? boardY : 0);
    if (down) {
      last = undefined;
      if (y > 441) {
        if (Math.abs(y - 488) > 44) return;
        if (x >= 538) g.launch();
        else if (x >= 466) g.undo();
        else g.colour = Math.max(1, Math.min(7, Math.round((x - 48) / 65) + 1));
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      g.begin();
    }
    const prev = last?.g === g ? last : { x, y };
    const n = Math.min(120, Math.max(1, Math.ceil(Math.hypot(x - prev.x, y - prev.y) / 6)));
    for (let j = 1; j <= n; j++) {
      const u = prev.x + ((x - prev.x) * j) / n - 300,
        v = prev.y + ((y - prev.y) * j) / n - 228;
      if (hit.isPointInPath(wing, Math.abs(u), v)) g.dab(u, v);
    }
    last = { x, y, id: e.pointerId, g };
  }
  canvas.addEventListener('pointerdown', (e) => pointer(e, true));
  canvas.addEventListener('pointermove', (e) => pointer(e, false));
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, () => {
      last = undefined;
    });
}
