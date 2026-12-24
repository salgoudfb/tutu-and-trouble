const numbers = ['eins', 'zwei', 'drei', 'vier', 'fuenf'] as const;
const lanes = [640, 345, 920, 445, 830];
export type Line = (typeof numbers)[number] | 'help' | 'danke';

export class Apples {
  phase: 'trail' | 'catch' | 'thanks' | 'done' = 'trail';
  count = 0;
  basket = 640;
  x = 640;
  age = 0;
  time = 0;
  private released = false;
  private tried = false;
  get active() {
    return this.phase === 'catch' || this.phase === 'thanks';
  }
  get progress() {
    return Math.min(1, Math.max(0, (this.age - (this.count === 0 ? 1.8 : 0.65)) / 2.7));
  }
  start() {
    if (this.phase === 'trail') this.phase = 'catch';
  }
  advance(seconds: number, dir: number): Line | undefined {
    if (!this.active) return;
    const dt = Math.max(0, Math.min(seconds, 0.25));
    const before = this.age;
    this.age += dt;
    this.time += dt;
    if (this.phase === 'thanks') {
      if (this.age >= 3.3) this.phase = 'done';
      if (before < 1.2 && this.age >= 1.2) return 'danke';
      return;
    }
    if (!dir) this.released = true;
    // A held arrow from the trail cannot spoil the demonstration.
    if (this.count && (this.released || this.age > 1)) {
      if (dir) this.tried = true;
      this.basket = Math.max(195, Math.min(1085, this.basket + dir * dt * 375));
    }
    if (this.tried && this.age > 6) {
      // The current gently brings a stranded apple back towards the basket.
      this.x += Math.sign(this.basket - this.x) * Math.min(Math.abs(this.basket - this.x), dt * 85);
    }
    if (this.progress === 1 && Math.abs(this.basket - this.x) <= 108) {
      const line = numbers[this.count++];
      this.tried = false;
      this.age = 0;
      if (this.count === numbers.length) this.phase = 'thanks';
      else this.x = lanes[this.count]!;
      return line;
    }
  }
}
