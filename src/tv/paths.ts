export const stops = ['apples', 'tree', 'bridge'] as const;
type Stop = (typeof stops)[number];
export const progressKey = 'tutu.woods.stars.v1';
export class Paths {
  location: Stop | 'map' = 'map';
  selected = 1;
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
    if (this.travel > 0) {
      this.travel += dt;
      if (this.travel >= 1) {
        this.location = this.selectedStop;
        this.travel = 0;
        return this.location;
      }
    } else {
      if (dir && dir !== this.lastDir) this.selected = Math.min(2, Math.max(0, this.selected + Math.sign(dir)));
      if (press) this.travel = 0.001;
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
