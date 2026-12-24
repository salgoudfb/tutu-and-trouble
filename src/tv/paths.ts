export const stops = ['apples', 'tree', 'bridge', 'door'] as const;
type Stop = (typeof stops)[number];
export const progressKey = 'tutu.woods.stars.v1';
export class Paths {
  location: Stop | 'map' = 'map';
  selected = 1;
  slide = 0;
  get page() {
    return Math.floor(this.selected / 3);
  }
  get size() {
    return Math.min(3, stops.length - 3 * this.page);
  }
  get slot() {
    return this.size === 1 ? 1 : this.selected % 3;
  }
  get visible() {
    return stops.slice(this.page * 3, this.page * 3 + 3);
  }

  time = 0;
  travel = 0;
  lastDir = 0;
  stars = new Set<Stop>();
  constructor(saved = '') {
    for (const stop of stops) if (saved.split(',').includes(stop)) this.stars.add(stop);
  }
  get selectedStop() {
    return stops[this.selected]!;
  }
  choose(dt: number, dir: number, press: boolean) {
    this.time += dt;
    if (this.slide) this.slide = Math.sign(this.slide) * Math.max(0, Math.abs(this.slide) - dt * 1.35);
    if (this.travel > 0) {
      this.travel += dt;
      if (this.travel >= 1) {
        this.location = this.selectedStop;
        this.travel = 0;
        return this.location;
      }
    } else {
      if (dir && dir !== this.lastDir) {
        const previous = this.page;
        this.selected = Math.min(stops.length - 1, Math.max(0, this.selected + Math.sign(dir)));
        if (this.page !== previous) this.slide = this.page - previous;
      }
      if (press) {
        this.travel = 0.001;
        this.slide = 0;
      }
    }
    this.lastDir = dir;
  }
  back(dir: number, won: boolean) {
    if (won && this.location !== 'map') this.stars.add(this.location);
    this.location = 'map';
    this.travel = 0;
    this.time = 0;
    this.lastDir = dir;
  }
}
