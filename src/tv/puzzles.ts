export type PuzzleKind = 'pattern' | 'pairs';
function shuffle(a: number[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export class Puzzle {
  time = 0;
  round = 0;
  cursor = 0;
  lastDir = 0;
  wait = 0;
  first = -1;
  second = -1;
  matched = new Set<number>();
  cards: number[] = [];
  row: number[] = [];
  hint = false;
  done = false;
  readonly kind: PuzzleKind;
  constructor(kind: PuzzleKind, previous = -1) {
    this.kind = kind;
    this.deal(previous);
  }
  private deal(previous: number) {
    const pool = shuffle([0, 1, 2, 3, 4, 5, 6]);
    if (pool[0] === previous) pool.reverse();
    const [a, b, c] = pool as [number, number, number];
    if (this.kind === 'pairs') {
      this.cards = shuffle([a, b, c, a, b, c]);
      if (this.cards[0] === previous)
        this.cards.push(
          ...this.cards.splice(
            0,
            this.cards.findIndex((x) => x !== previous),
          ),
        );
    } else {
      this.row = [
        [a, b, a, b, a, b],
        [a, a, b, a, a, b],
        [a, b, c, a, b, c],
      ][this.round]!;
      this.cards = shuffle([a, b, c]);
      this.cursor = 1;
      this.hint = false;
    }
  }
  get answer() {
    return this.cards.indexOf(this.row[5]!);
  }
  get preview() {
    return this.kind === 'pairs' && this.time < 3;
  }
  get ready() {
    return !this.preview && !this.done && !this.wait;
  }
  advance(dt: number, dir: number, press: boolean) {
    this.time += dt;
    const move = dir && dir !== this.lastDir;
    this.lastDir = dir;
    if (this.wait) {
      this.wait = Math.max(0, this.wait - dt);
      if (!this.wait) {
        if (this.kind === 'pairs') {
          this.first = this.second = -1;
          this.done = this.matched.size === 6;
        } else if (this.cursor === this.answer) {
          if (++this.round === 3) this.done = true;
          else this.deal(this.row[0]!);
        } else this.hint = true;
      }
      return;
    }
    if (!this.ready) return;
    if (move) this.cursor = Math.max(0, Math.min(this.cards.length - 1, this.cursor + dir));
    if (!press) return;
    if (this.kind === 'pattern') {
      this.wait = this.cursor === this.answer ? 1.35 : 0.55;
    } else if (!this.matched.has(this.cursor) && this.first !== this.cursor) {
      if (this.first < 0) this.first = this.cursor;
      else {
        this.second = this.cursor;
        if (this.cards[this.first] === this.cards[this.second]) {
          this.matched.add(this.first);
          this.matched.add(this.second);
        }
        this.wait = 1.35;
      }
    }
  }
}
