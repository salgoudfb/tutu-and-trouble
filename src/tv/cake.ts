import type { Tray } from '../shared/protocol.ts';
const random = (n: number) => Math.floor(Math.random() * n);
export class Cake {
  round = 0;
  time = 0;
  elapsed = 0;
  phase: 'pick' | 'oops' | 'serve' | 'done' = 'pick';
  cursor = 1;
  lastDir = 0;
  plates: string[] = [];
  base = '';
  order = '';
  first = '';
  constructor(previous = '') {
    this.deal(previous);
    this.first = this.order;
  }
  private deal(previous: string) {
    const fruit = ['0', '1', '2'].filter((f) => f !== previous[0]);
    const a = fruit[random(fruit.length)]!;
    const b = String((Number(a) + 1 + random(2)) % 3);
    const mixed = this.round > 0;
    this.base = a.repeat(1 + random(2)) + (this.round === 2 ? b.repeat(1 + random(2)) : '');
    const k = 1 + random(mixed ? 2 : 3),
      m = mixed ? 1 + random(2) : 0;
    const missing = a.repeat(k) + b.repeat(m);
    this.order = [...(this.base + missing)].sort().join('');
    const other = mixed
      ? [a.repeat(3 - k) + b.repeat(m), a.repeat(k) + b.repeat(3 - m)]
      : [a, a + a, a + a + a].filter((x) => x !== missing);
    if (random(2)) other.reverse();
    other.splice(random(3), 0, missing);
    this.plates = other;
    this.phase = 'pick';
    this.cursor = 1;
    this.elapsed = 0;
  }
  // The chef reads the whole order, never the missing pieces on the plates.
  get totals() {
    return [...new Set(this.order)].map((fruit) => ({
      fruit,
      count: [...this.order].filter((f) => f === fruit).length,
    }));
  }
  get answer() {
    return this.plates.findIndex((x) => [...(this.base + x)].sort().join('') === this.order);
  }
  get tray(): Tray {
    return `cake:${this.phase === 'pick' ? 'p' : 'w'}${this.round}:${this.plates.join(':')}`;
  }
  advance(dt: number, dir: number, press: boolean, plate?: number) {
    this.time += dt;
    this.elapsed += dt;
    const move = dir && dir !== this.lastDir;
    this.lastDir = dir;
    if (this.phase === 'oops') {
      if (this.elapsed > 0.7) {
        this.phase = 'pick';
        this.elapsed = 0;
      }
      return;
    }
    if (this.phase === 'serve') {
      if (this.elapsed > (this.round === 2 ? 3.8 : 2.1)) {
        if (this.round === 2) this.phase = 'done';
        else {
          this.round++;
          this.deal(this.order);
        }
      }
      return;
    }
    if (this.phase !== 'pick') return;
    if (move) this.cursor = Math.max(0, Math.min(2, this.cursor + Math.sign(dir)));
    if (plate !== undefined && this.plates[plate]) this.cursor = plate;
    else if (!press) return;
    this.elapsed = 0;
    this.phase = this.cursor === this.answer ? 'serve' : 'oops';
    return this.phase === 'serve' ? 'find' : 'wood';
  }
}
