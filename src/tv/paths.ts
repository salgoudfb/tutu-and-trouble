export const stops = ['apples', 'tree', 'door', 'butterfly', 'echo', 'spell'] as const;
export const desserts = ['pattern', 'pairs', 'cake', 'ice', 'balance'] as const;
export type Stop = (typeof stops)[number] | (typeof desserts)[number];
export const progressKey = 'tutu.woods.stars.v1';
export class Paths {
  island = 0;
  crossing = 0;
  location: Stop | 'islands' | 'map' = 'map';
  selected = 2;
  position = this.selected;
  finished = false;
  replay = true;
  finish(dir: number) {
    if (this.location === 'map' || this.location === 'islands') return;
    this.stars.add(this.location);
    this.finished = true;
    this.replay = true;
    this.lastDir = dir;
    this.time = 0;
  }
  decide(dt: number, dir: number, press: boolean) {
    this.time += dt;
    if (dir && dir !== this.lastDir) this.replay = dir < 0;
    this.lastDir = dir;
    if (press && this.time > 0.2) return this.replay ? 'replay' : 'home';
  }
  time = 0;
  travel = 0;
  lastDir = 0;
  stars = new Set<Stop>();
  constructor(saved = '') {
    for (const stop of [...stops, ...desserts] as const) if (saved.split(',').includes(stop)) this.stars.add(stop);
  }
  get routes():readonly Stop[]{return this.island ? desserts : stops;}
  openMap(){
    this.location='map';
    this.position=this.selected=2;
    this.travel=this.time=0;
  }
  get selectedStop() {
    return this.routes[this.selected]!;
  }
  choose(dt: number, dir: number, press: boolean) {
    this.time += dt;
    this.position +=
      Math.sign(this.selected - this.position) * Math.min(dt * 5, Math.abs(this.selected - this.position));
    if (this.travel > 0) {
      this.travel += dt;
      if (this.travel >= 1) {
        this.location = this.selectedStop;
        this.travel = 0;
        return this.location;
      }
    } else {
      if (dir && dir !== this.lastDir) {
        this.selected = Math.min(this.routes.length - 1, Math.max(0, this.selected + Math.sign(dir)));
      }
      if (press) {
        this.travel = 0.001;
        this.position = this.selected;
      }
    }
    this.lastDir = dir;
  }
  back(dir: number, won: boolean) {
    if (won && this.location !== 'map' && this.location !== 'islands') this.stars.add(this.location);
    this.finished = false;
    this.location =
      this.location === 'map' || this.location === 'islands' ? 'islands' : 'map';
    this.travel = 0;
    this.time = 0;
    this.lastDir = dir;
  }
}
