export const foods = ['banane', 'melone', 'nuss', 'apfel', 'erdbeere', 'kirsche', 'zitrone'] as const;
export const letters = ['B', 'M', 'N', 'A', 'E', 'K', 'Z'] as const;
const rounds = [
  { goal: 1, ask: 'maus', length: 4.5 },
  { goal: 0, ask: 'baer', length: 4.2 },
  { goal: 2, ask: 'nase', length: 4.2 },
  { goal: 3, ask: 'affe', length: 4.2 },
  { goal: 4, ask: 'esel', length: 4.2 },
  { goal: 5, ask: 'katze', length: 4.2 },
  { goal: 6, ask: 'zebra', length: 4.2 },
] as const;
export type TreeCue =
  (typeof foods)[number] | (typeof rounds)[number]['ask'] | 'hunger' | 'hatschi' | 'lecker' | 'satt';

export class Tree {
  private order = [...rounds];
  private menus = [
    [0, 1, 2],
    [0, 1, 2],
    [0, 1, 2],
  ];
  get menu() {
    return this.menus[this.round]!;
  }
  shuffle(previous: readonly string[] = []) {
    function mix<T>(a: T[]) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    }
    this.order = mix(rounds.filter((r) => !previous.includes(letters[r.goal]))).slice(0, 3);
    this.menus = this.order.map(({ goal }) => {
      const other = mix(foods.map((_, i) => i).filter((i) => i !== goal));
      return mix([goal, ...other.slice(0, 2)]);
    });
  }
  get questions() {
    return this.order.map((r) => letters[r.goal]);
  }
  phase: 'trail' | 'intro' | 'listen' | 'choose' | 'feed' | 'done' = 'trail';
  round = 0;
  choice = -1;
  age = 0;
  time = 0;
  hint = false;
  private lastDir = 0;
  private repeat = 0;
  get active() {
    return this.phase !== 'trail' && this.phase !== 'done';
  }
  get target() {
    const r = this.order[this.round]!;
    return { ...r, letter: letters[r.goal], goal: this.menu.indexOf(r.goal) };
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
    this.choice = -1;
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
      return;
    }
    if (this.ready) {
      if (moved)
        this.choice = this.choice < 0 ? (dir < 0 ? 0 : 2) : Math.max(0, Math.min(2, this.choice + dir));
      if (press && !moved && this.choice >= 0) {
        this.enter('feed');
        return;
      }
      if (moved) {
        this.repeat = this.age + 11;
        return foods[this.menu[this.choice]!];
      }
      if (this.age >= this.repeat) {
        this.repeat = this.age + 13;
        return this.target.ask;
      }
    }
    if (this.phase === 'feed') {
      if (prev < 0.65 && this.age >= 0.65)
        return !this.correct ? 'hatschi' : this.round === 2 ? 'satt' : 'lecker';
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
        this.choice = -1;
        this.hint = false;
        return this.ask();
      }
    }
  }
}
