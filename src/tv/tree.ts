export const foods = ['banane', 'melone', 'nuss'] as const;
export const letters = ['B', 'M', 'N'] as const;
const rounds = [
  { goal: 1, ask: 'maus', length: 4.5 },
  { goal: 0, ask: 'baer', length: 4.2 },
  { goal: 2, ask: 'nase', length: 4.2 },
] as const;
export type TreeCue =
  (typeof foods)[number] | (typeof rounds)[number]['ask'] | 'hunger' | 'hatschi' | 'lecker' | 'satt';

export class Tree {
  private order = [...rounds];
  shuffle() {
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j]!, this.order[i]!];
    }
  }
  phase: 'trail' | 'intro' | 'listen' | 'choose' | 'feed' | 'done' = 'trail';
  round = 0;
  choice = 1;
  age = 0;
  time = 0;
  hint = false;
  private lastDir = 0;
  private repeat = 0;
  get active() {
    return this.phase !== 'trail' && this.phase !== 'done';
  }
  get target() {
    return this.order[this.round]!;
  }
  get correct() {
    return this.choice === this.target.goal;
  }
  get ready() {
    return this.phase === 'choose';
  }
  private enter(phase: Tree['phase']) {
    this.phase = phase;
    this.age = 0;
  }
  start() {
    if (this.phase === 'trail') this.enter('intro');
  }
  private ask() {
    this.enter('listen');
    return this.target.ask;
  }
  advance(seconds: number, dir: number, press: boolean): TreeCue | undefined {
    if (!this.active) return;
    const dt = Math.max(0, Math.min(seconds, 0.25));
    const prev = this.age;
    this.age += dt;
    this.time += dt;
    const moved = dir !== 0 && dir !== this.lastDir;
    this.lastDir = dir;
    if (this.phase === 'intro' && this.age >= 2.7) return this.ask();
    if (this.phase === 'listen' && this.age >= this.target.length) {
      this.enter('choose');
      this.repeat = 11;
      return foods[this.choice];
    }
    if (this.ready) {
      if (moved) this.choice = Math.max(0, Math.min(2, this.choice + dir));
      if (press) {
        this.enter('feed');
        return;
      }
      if (moved) {
        this.repeat = this.age + 11;
        return foods[this.choice];
      }
      if (this.age >= this.repeat) {
        this.repeat = this.age + 13;
        return this.target.ask;
      }
    }
    if (this.phase === 'feed') {
      if (prev < 0.65 && this.age >= 0.65) return !this.correct ? 'hatschi' : this.round === 2 ? 'satt' : 'lecker';
      if (this.age >= (this.correct && this.round === 2 ? 3.7 : 2.2)) {
        if (!this.correct) {
          this.hint = true;
          return this.ask();
        }
        if (this.round === 2) {
          this.enter('done');
          return;
        }
        this.round++;
        this.choice = 1;
        this.hint = false;
        return this.ask();
      }
    }
  }
}
