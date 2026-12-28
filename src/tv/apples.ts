export const numbers = [
  'eins',
  'zwei',
  'drei',
  'vier',
  'fuenf',
  'sechs',
  'sieben',
  'acht',
  'neun',
  'zehn',
] as const;
export type Line = (typeof numbers)[number] | 'help' | 'danke' | 'fehlen' | 'zuviel';
export class Apples {
  phase: 'trail' | 'catch' | 'thanks' | 'done' = 'trail';
  target = 7;
  count = 0;
  basket = 640;
  x = 640;
  bunch = 1;
  alternative = 3;
  last = 0;
  age = 0;
  time = 0;
  retry = 0;
  hint = false;
  private released = false;
  private tried = false;
  private ask = false;
  get active() {
    return this.phase === 'catch' || this.phase === 'thanks';
  }
  get final() {
    return this.count > 0 && this.target - this.count <= 3;
  }
  get other() {
    return 1280 - this.x;
  }
  get progress() {
    return Math.min(1, Math.max(0, (this.age - (this.count === 0 ? 1.8 : 1)) / 2.7));
  }
  start(previous = 0) {
    if (this.phase !== 'trail') return;
    const targets = [5, 6, 7, 8, 9, 10].filter((n) => n !== previous);
    this.target = targets[Math.floor(Math.random() * targets.length)]!;
    this.phase = 'catch';
  }
  advance(seconds: number, dir: number): Line | undefined {
    if (!this.active) return;
    const dt = Math.max(0, Math.min(seconds, 0.25)),
      before = this.age;
    this.age += dt;
    this.time += dt;
    if (this.phase === 'thanks') {
      if (this.age >= 3.6) this.phase = 'done';
      if (before < 1.6 && this.age >= 1.6) return 'danke';
      return;
    }
    if (!dir) this.released = true;
    if (this.retry > 0) {
      this.retry = Math.max(0, this.retry - dt);
      if (!this.retry) {
        this.basket = 640;
        this.age = 0.98;
        this.tried = false;
        this.hint = true;
      }
      return;
    }
    if (this.ask && this.age >= 1.33) {
      this.ask = false;
      return 'fehlen';
    }
    if (this.count && (this.released || this.age > 1)) {
      if (dir) this.tried = true;
      this.basket = Math.max(195, Math.min(1085, this.basket + dir * dt * 375));
    }
    if (this.final) {
      if (this.age > 10) this.hint = true;
      if (this.tried && this.progress === 1 && Math.abs(this.basket - this.other) <= 110) {
        if (this.alternative > this.bunch) {
          this.retry = 3;
          return 'zuviel';
        }
        this.bunch = this.alternative;
        this.x = this.other;
      }
    } else if (this.tried && this.age > 6) {
      this.x += Math.sign(this.basket - this.x) * Math.min(Math.abs(this.basket - this.x), dt * 85);
    }
    if (this.progress === 1 && (!this.count || this.tried) && Math.abs(this.basket - this.x) <= 110) {
      this.hint = false;
      this.last = this.bunch;
      this.count += this.bunch;
      this.tried = false;
      this.age = 0;
      const left = this.target - this.count;
      if (!left) this.phase = 'thanks';
      else if (this.final) {
        this.bunch = left;
        this.alternative =
          left === 3 ? 1 + Math.floor(Math.random() * 2) : left === 2 ? 3 : 2 + Math.floor(Math.random() * 2);
        this.x = Math.random() < 0.5 ? 350 : 930;
        this.ask = true;
        this.basket = 640;
      } else {
        this.bunch = 1 + Math.floor(Math.random() * Math.min(3, left - 1));
        const lanes = [300, 500, 780, 980].filter((n) => Math.abs(n - this.basket) > 195);
        this.x = lanes[Math.floor(Math.random() * lanes.length)]!;
      }
      return numbers[this.count - 1];
    }
  }
}
