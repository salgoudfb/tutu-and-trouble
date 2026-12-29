import {prepareGesture} from './tutu.ts';
import { Shop } from './shop.ts';
import { counter } from './counter.ts';
import { Lesson } from './lessons.ts';
import { showLesson } from './concert.ts';
import { words } from './words.ts';
import { readOrder } from './chef.ts';
import { Wings } from '../shared/wings.ts';
import { meadow } from './meadow.ts';
import { Cake } from './cake.ts';
import { bakery, islands } from './kingdom.ts';
import { Puzzle } from './puzzles.ts';
import { door } from './door.ts';
import { Trace, alphabet } from '../shared/trace.ts';
import { Paths, progressKey } from './paths.ts';
import { clearing, playBoard } from './clearing.ts';
import { glade } from './glade.ts';
import { river } from './river.ts';
import { sound } from './sound.ts';
import { World } from './world.ts';
type Ctx = CanvasRenderingContext2D;
type Pic = HTMLImageElement;
export const files = [
  'friends.png',
  'walk.webp',
  'idle.webp',
  'run.webp',
  'river.png',
  'apples.png',
  'tree.png',
  'fruit.png',
  'paths.webp',
  'smile.webp',
  'door.webp',
  'snacks.webp',
  'jump.png',
  'islands.webp',
  'bakery.webp',
  'cake.webp',
  'meadow.webp',
  'chef.webp',
  'concert.webp',
  'singers.webp',
  'plaza.webp','gelato.webp','chocolate.webp','guests.webp','treats.webp',
];
function paw(c: Ctx, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 0.27, 0.54, 0.39, 0, 0, 7);
  c.fill();
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.ellipse((j - 1.5) * 0.39, j === 0 || j === 3 ? -0.17 : -0.45, 0.145, 0.2, (j - 1.5) * 0.28, 0, 7);
    c.fill();
  }
  c.restore();
}
export class Woods {
  private previousQuestions: string[] = [];
  private previousFruit = { pairs: -1, pattern: -1 };
  private previous = {spell:-1,echo:-1};
  private lastShop = {ice:-1,balance:-1};
  private previousOrder = '';
  private previousTarget = 0;
  private previousLetter = '';
  private pics: Pic[];
  constructor(pics: Pic[]) {
    this.pics = pics;
  }
  init(w: World) {
    let saved = '';
    try {
      saved = localStorage.getItem(progressKey) ?? '';
    } catch {}
    w.paths = new Paths(saved);
    w.paths.location = 'islands';
  }
  back(w: World, dir: number, won: boolean) {
    const paths = w.paths!;
    if (won) paths.finish(dir);
    else paths.back(dir, false);
    if (won)
      try {
        localStorage.setItem(progressKey, [...paths.stars].join(','));
      } catch {}
    sound.water(false);
    sound.stopLine();
    Object.assign(w, new World(), { paths });
  }
  advance(w: World, dt: number, dir: number, press: boolean, plate?: number) {
    const p = w.paths!;
    sound.menu(p.location==='islands'||p.location==='map');
    dt = Math.min(0.25, dt);
    let replay = false;
    if (p.finished) {
      const choice = p.decide(dt, dir, press);
      if (!choice) return;
      if (choice === 'home') return this.back(w, dir, false);
      replay = true;
      p.finished = false;
    }
    if (p.location === 'islands') {
      p.time += dt;
      if (dir && dir !== p.lastDir) p.island = dir > 0 ? 1 : 0;
      p.lastDir = dir;
      p.crossing += Math.sign(p.island - p.crossing) * Math.min(dt * 1.6, Math.abs(p.island - p.crossing));
      if (!press) return;
      p.crossing = p.island;
      p.time = 0;
      p.openMap();
      return;
    }
    if(w.shop){
      if(w.shop.tick(dt,sound.sweets))this.back(w,dir,true);
      return;
    }
    if (w.cake) {
      const cake = w.cake!;
      const round = cake.round;
      const cue = cake.advance(dt, dir, press, plate);
      if (cake.round !== round) void sound.chef(readOrder(cake));
      if (cue) {
        sound.play(cue, 0.45);
        void sound.chef([cue === 'wood' ? 'oops' : round === 0 ? 'great' : round === 1 ? 'tasty' : 'finish']);
      }
      if (w.cake!.phase === 'done') this.back(w, dir, true);
      return;
    }
    if (p.location === 'map' || replay) {
      const stop = replay ? p.selectedStop : p.choose(dt, dir, press);
      if (!stop) return;
      prepareGesture('curtsy');
      if(stop==='door'||stop==='cake'||stop==='spell')prepareGesture('celebrate');
      sound.water(stop === 'apples');
      if(stop==='cake'){
        w.cake = new Cake(this.previousOrder);
        this.previousOrder = w.cake.first;
        void sound.chef(readOrder(w.cake));
      }
      if(stop==='ice'||stop==='balance'){
        const g=w.shop=new Shop(stop,this.lastShop[stop]);
        this.lastShop[stop]=g.kind==='ice'?g.order[0]!:g.goal;
        sound.sweets(g.script);
      }
      if(stop==='spell'||stop==='echo'){
        const g=w.lesson=new Lesson(stop,this.previous[stop]);
        this.previous[stop]=stop==='spell'?g.word:g.notes[0]!;
        if(stop==='echo')sound.lesson('voice',words.length);
      }
      if (stop === 'butterfly') w.wings = new Wings();
      if (stop === 'door') {
        const pool = this.previousLetter ? alphabet.replace(this.previousLetter, '') : 'A';
        this.previousLetter = pool[Math.floor(Math.random() * pool.length)]!;
        w.trace = new Trace(this.previousLetter);
      }
      if (stop === 'pattern' || stop === 'pairs') {
        w.puzzle = new Puzzle(stop, this.previousFruit[stop]);
        this.previousFruit[stop] = (stop === 'pairs' ? w.puzzle.cards : w.puzzle.row)[0]!;
      }
      if (stop === 'tree') {
        w.tree.shuffle(this.previousQuestions);
        this.previousQuestions = w.tree.questions;
        w.tree.start();
        sound.play('hunger');
      } else if (stop === 'apples') {
        w.apples.start(this.previousTarget);
        this.previousTarget = w.apples.target;
        sound.play('help');
      }
      return;
    }
    if(w.lesson){
      const finished=w.lesson.tick(dt,sound.lesson);
      if(w.lesson.kind==='spell')this.previous.spell=w.lesson.word;
      if(finished)this.back(w,dir,true);
      return;
    }
    if (w.wings) {
      const g = w.wings;
      g.time += dt;
      if (press) g.launch();
      if (g.flying) {
        if (!g.flight) sound.play('jump', 0.65);
        if (g.flight < 5.1 && g.flight + dt >= 5.1) sound.play('find');
        g.flight += dt;
        if (g.flight >= 8.4) this.back(w, dir, true);
      }
      return;
    }
    if (p.location === 'door') {
      w.trace.time += dt;
      if (w.trace.done) {
        if (!w.trace.celebration) sound.play('find');
        w.trace.celebration += dt;
        if (w.trace.celebration > 3.5) this.back(w, dir, true);
      }
      return;
    }
    if (p.location === 'tree') {
      const cue = w.tree.advance(dt, dir, press);
      if (cue) sound.play(cue);
      if (!w.tree.active) this.back(w, dir, true);
      return;
    }
    if (p.location === 'apples') {
      const cue = w.apples.advance(dt, dir);
      if (cue) sound.play(cue);
      if (!w.apples.active) this.back(w, dir, true);
      return;
    }
    if (w.puzzle) {
      const q = w.puzzle;
      const before = q.wait;
      q.advance(dt, dir, press);
      if (!before && q.wait && (q.kind === 'pattern' ? q.cursor === q.answer : q.matched.has(q.cursor)))
        sound.play('find');
      if (q.done) this.back(w, dir, true);
    }
  }
  draw(c: Ctx, w: World, _dt: number) {
    if (w.paths?.location === 'islands') return islands(c, w.paths, this.pics, paw);
    if(w.shop)return counter(c,w.shop,this.pics);
    if(w.lesson)return showLesson(c,w.lesson,this.pics);
    if (w.wings) return meadow(c, w.wings, this.pics);
    if (w.cake) return bakery(c, w.cake, this.pics, paw, sound.mouth(), sound.lineActive);
    if (w.paths?.finished || w.paths?.location === 'map') return clearing(c, w.paths, this.pics, paw);
    if (w.puzzle) return playBoard(c, w.puzzle, this.pics, paw);
    if (w.paths?.location === 'door') return door(c, w.trace, this.pics);
    if (w.tree.active)
      return glade(
        c,
        w.tree,
        this.pics[6]!,
        this.pics[7]!,
        paw,
        this.pics[9]!,
        sound.mouth(),
        this.pics[5]!,
        this.pics[11]!,
      );
    if (w.apples.active) {
      c.fillStyle = '#242215';
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
      return river(c, w.apples, this.pics[4]!, this.pics[5]!, this.pics[0]!);
    }
  }
}
