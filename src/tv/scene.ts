import { counterHit } from './counter.ts';
import { lessonHit } from './concert.ts';
import { sound } from './sound.ts';
import {bindWings} from '../shared/wings.ts';
import {tapMenu} from './clearing.ts';
import {bindTrace} from '../shared/trace.ts';
import { Woods, files } from './woods.ts';
import Phaser from 'phaser';
import type { Paw } from '../shared/protocol.ts';
import * as art from './art.ts';
import type { PadGate } from './input.ts';
import { FADE_SECONDS, HOP_SECONDS, STRIDE, TUTU_SCALE, WORLD, World, groundY, slope } from './world.ts';

export const STAGE = { width: 1920, height: 1080 };
const FRAME = 512;
const ROOT_Y = 464 / FRAME;
const IDLE_FPS = 8;

export interface SceneOptions {
  /** Texture pixels per logical pixel. */
  scale: number;
  /** Frame counts of real clips. 0 means use the placeholder. */
  clips: { idle: number; walk: number };
  placeholderFrames: number;
  gate: PadGate;
  onPaw(paw: Paw): void;
}

export class Bridge extends Phaser.Scene {
  private tapped=false;
  private plate?:number;
  private woods?: Woods;
  private surface?: Phaser.Textures.CanvasTexture;
  readonly world = new World();
  private options: SceneOptions;
  private last: number | undefined;
  private lastPaw: Paw | undefined;
  private keys!: Record<'left' | 'right' | 'a' | 'd' | 'space' | 'enter', Phaser.Input.Keyboard.Key>;
  private clips!: Record<'idle' | 'walk', string[]>;
  private tutu!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Image;
  private baby!: Phaser.GameObjects.Image;
  private tuft!: Phaser.GameObjects.Image;
  private log!: Phaser.GameObjects.Image;
  private hedgehog!: Phaser.GameObjects.Image;
  private apple!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Image;
  private fade!: Phaser.GameObjects.Rectangle;
  private tracks: Phaser.GameObjects.Image[] = [];
  private pollen: { image: Phaser.GameObjects.Image; x: number; y: number; drift: number }[] = [];
  private hearts: Phaser.GameObjects.Image[] = [];

  constructor(options: SceneOptions) {
    super('bridge');
    this.options = options;
  }

  preload() {
    if (!location.search.includes('classic')) {
      for (const file of files) this.load.image(file, '/woods/' + file);
      return;
    }
    this.load.on('loaderror', () => { /* create() falls back to the placeholder */ });
    for (const name of ['idle', 'walk'] as const) {
      for (let i = 0; i < this.options.clips[name]; i++) this.load.image(`real-${name}-${i}`, `/assets/tutu/${name}/${String(i).padStart(3, '0')}.png`);
    }
  }

  create() {
    const camera = this.cameras.main;
    camera.setOrigin(0, 0).setZoom(this.options.scale);
    if (files.every(f => this.textures.exists(f))) {
      this.woods = new Woods(files.map(f => this.textures.get(f).getSourceImage() as HTMLImageElement));
      this.woods.init(this.world);
      const canvas=this.game.canvas;
      window.addEventListener('keydown',e=>{
        if(this.world.shop&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
          const key=e.key==='Backspace'?'erase':e.key==='Enter'?'check':e.key===' '?'hear':
            /^[1-4]$/.test(e.key)?String(Number(e.key)-1):'';
          if(key){e.preventDefault();this.world.shop.key(key,sound.sweets);}
          return;
        }
        const g=this.world.lesson;
        if(!g||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
        const key=e.key==='Backspace'?'erase':e.key==='Enter'?'check':e.key===' '?'hear':
          g.kind==='spell'&&/^[a-z]$/i.test(e.key)?e.key.toUpperCase():
          g.kind==='echo'&&/^[1-4]$/.test(e.key)?String(Number(e.key)-1):'';
        if(key){e.preventDefault();g.key(key,sound.lesson);}
      });
      canvas.addEventListener('pointerdown',e=>{
        if(!e.isPrimary || e.button!==0)return;
        const b=canvas.getBoundingClientRect();
        if(this.world.shop){
          const g=this.world.shop;
          g.key(counterHit(g,1280*(e.clientX-b.left)/b.width,720*(e.clientY-b.top)/b.height),sound.sweets);
          return;
        }
        if(this.world.puzzle){
          const q=this.world.puzzle, pairs=q.kind==='pairs';
          const x=1280*(e.clientX-b.left)/b.width,y=720*(e.clientY-b.top)/b.height;
          const i=Math.round((x-640)/(pairs?198:292)+(q.cards.length-1)/2);
          if(q.ready&&i>=0&&i<q.cards.length&&Math.abs(y-(pairs?338:517))<120){
            q.cursor=i;this.tapped=true;
          }
          return;
        }
        if(this.world.lesson){
          const g=this.world.lesson;
          g.key(lessonHit(g,1280*(e.clientX-b.left)/b.width,720*(e.clientY-b.top)/b.height),sound.lesson);
          return;
        }
        if(this.world.cake){
          const x=1280*(e.clientX-b.left)/b.width,y=720*(e.clientY-b.top)/b.height;
          const i=Math.round((x-640)/405)+1;
          if(i>=0&&i<3&&Math.abs(x-235-i*405)<174&&Math.abs(y-605)<110)this.plate=i;
          return;
        }
        this.tapped=tapMenu(this.world.paths!,1280*(e.clientX-b.left)/b.width,720*(e.clientY-b.top)/b.height);
      });
      bindWings(canvas,()=>this.world.wings,true);
      bindTrace(this.game.canvas,()=>this.world.paths?.location==='door'&&!this.world.paths.finished?this.world.trace:undefined,true);
      this.surface = this.textures.createCanvas('woodland', STAGE.width*this.options.scale,STAGE.height*this.options.scale)!;
      this.add.image(0,0,'woodland').setOrigin(0).setScale(1/this.options.scale);
      this.controls();
      return;
    }
    this.clips = { idle: this.clip('idle'), walk: this.clip('walk') };

    // Always full size: a part-filled last column would show once stretched across the screen.
    this.paint('sky', 32, STAGE.height, (c) => art.sky(c, 32, STAGE.height), 1);
    this.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(STAGE.width, STAGE.height).setScrollFactor(0);
    this.layer('village', 370, 430, 0.25, art.village);
    this.layer('trees', 230, 590, 0.55, art.trees);

    const { from, to } = WORLD.bridge;
    this.paint('stream', to - from + 40, 270, (c) => art.stream(c, to - from + 40, 270));
    this.put('stream', from - 20, 810);
    this.paint('bank-left', from + 60, 320, (c) => art.bank(c, from + 60, 320, 3));
    this.put('bank-left', -40, WORLD.bankY - 40);
    this.paint('bank-right', WORLD.width - to + 60, 320, (c) => art.bank(c, WORLD.width - to + 60, 320, 7));
    this.put('bank-right', to - 20, WORLD.bankY - 40);
    this.paint('deck', art.DECK.w, art.DECK.h, art.deck);
    this.put('deck', art.DECK.x, WORLD.bankY - art.DECK.line);

    this.paint('track', 80, 56, art.track);
    for (let x = 900, i = 0; x < WORLD.log - 200; x += 125, i++) {
      this.tracks.push(this.put('track', x, groundY(x) + (i % 2 ? 24 : 2), 0.5, 0.5).setRotation(slope(x)));
    }

    this.paint('shadow', 200, 50, art.shadow);
    this.put('shadow', WORLD.hedgehog, WORLD.bankY + 2, 0.5, 0.5);
    this.paint('hedgehog', 210, 200, art.hedgehog);
    this.hedgehog = this.put('hedgehog', WORLD.hedgehog, WORLD.bankY + 2, 0.5, 1);
    this.paint('apple', 80, 90, art.apple);
    this.apple = this.put('apple', WORLD.hedgehog + 76, WORLD.bankY - 70, 0.5, 0.5);

    this.paint('baby', 260, 300, art.baby);
    this.baby = this.put('baby', WORLD.log, WORLD.bankY, 0.5, 1).setVisible(false);
    this.paint('tuft', 180, 130, art.tuft);
    this.tuft = this.put('tuft', WORLD.log, WORLD.bankY - 130, 0.5, 1);
    this.paint('log', 620, 300, art.log);
    this.log = this.put('log', WORLD.log, WORLD.bankY + 30, 0.5, 250 / 300);
    this.paint('moss', 620, 130, art.moss);
    this.put('moss', WORLD.log, WORLD.bankY - 190, 0.5, 0);

    this.shadow = this.put('shadow', 0, 0, 0.5, 0.5);
    this.tutu = this.add.image(0, 0, this.clips.idle[0]!).setOrigin(0.5, ROOT_Y).setScale(TUTU_SCALE);

    this.paint('railing', art.DECK.w, art.DECK.h, art.railing);
    this.put('railing', art.DECK.x, WORLD.bankY - art.DECK.line);

    this.paint('paw', 160, 160, art.pawIcon);
    this.hint = this.put('paw', 0, 0, 0.5, 0.5).setVisible(false);
    this.paint('heart', 64, 64, art.heart);
    for (let i = 0; i < 6; i++) this.hearts.push(this.put('heart', 0, 0, 0.5, 0.5).setVisible(false));

    this.paint('fern', 420, 300, art.fern);
    const random = art.scatter(77);
    for (let x = 0; x < WORLD.width * 1.25; x += 420 + random() * 420) {
      this.put('fern', x, STAGE.height + 60, 0.5, 1).setScrollFactor(1.2, 1);
    }
    this.paint('pollen', 32, 32, art.pollen);
    for (let i = 0; i < 26; i++) {
      this.pollen.push({ image: this.put('pollen', 0, 0, 0.5, 0.5).setScrollFactor(0), x: random() * 2000, y: 120 + random() * 780, drift: 12 + random() * 26 });
    }
    this.fade = this.add.rectangle(0, 0, STAGE.width, STAGE.height, 0x2b2440).setOrigin(0).setScrollFactor(0);

    this.controls();
    camera.scrollX = this.cameraTarget();
  }

  private controls() {
    const codes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard!.addKeys({ left: codes.LEFT, right: codes.RIGHT, a: codes.A, d: codes.D, space: codes.SPACE, enter: codes.ENTER }) as typeof this.keys;
  }

  override update(time: number) {
    // Own clock: Phaser smooths its delta, which would make distance depend on frame rate.
    const elapsed = this.last === undefined ? 0 : (time - this.last) / 1000;
    this.last = time;
    const { gate } = this.options;
    const { left, right, a, d, space, enter } = this.keys;
    const keyed = Number(right.isDown || d.isDown) - Number(left.isDown || a.isDown);
    const keyPress = [space, enter].filter((key) => Phaser.Input.Keyboard.JustDown(key)).length > 0;
    const pressed = gate.takePress() || keyPress || this.tapped;
    this.tapped=false;
    const dir = keyed || gate.direction(performance.now());
    if (this.woods) {
      if(gate.painting){this.world.wings?.receive(gate.painting);gate.painting=undefined;}
      if(gate.ink){
        if(this.world.paths?.location==='door')this.world.trace.merge(gate.ink);
        gate.ink=undefined;
      }
      for(const key of gate.keys){this.world.lesson?.key(key,sound.lesson);this.world.shop?.key(key,sound.sweets);}
      gate.keys.length=0;
      if(gate.takeHome())this.woods.back(this.world,dir,false);
      else this.woods.advance(this.world,elapsed,dir,pressed,this.plate??gate.plate);
      this.plate=gate.plate=undefined;
    }
    else this.world.update(elapsed, dir, pressed);

    if (this.world.paw !== this.lastPaw) this.options.onPaw((this.lastPaw = this.world.paw));
    if (this.woods && this.surface) {
      this.woods.draw(this.surface.getContext(), this.world, Math.min(elapsed,.25));
      this.surface.refresh();
      return;
    }
    this.draw(Math.min(elapsed, 0.25));
  }

  private draw(elapsed: number) {
    const w = this.world;
    const camera = this.cameras.main;
    const target = this.cameraTarget();
    if (w.time < 0.05) camera.scrollX = target;
    else camera.scrollX += (target - camera.scrollX) * (1 - Math.exp(-3.5 * elapsed));

    const ground = groundY(w.x);
    const hop = Math.sin((1 - w.hop / HOP_SECONDS) * Math.PI) * (w.hop > 0 ? 90 : 0);
    const clip = w.walking ? this.clips.walk : this.clips.idle;
    const frame = w.walking ? Math.floor(w.stride * clip.length) : Math.floor(w.time * IDLE_FPS);
    this.tutu.setTexture(clip[frame % clip.length]!).setPosition(w.x, ground - hop).setFlipX(w.facing < 0).setRotation(slope(w.x) * 0.6);
    this.shadow.setPosition(w.x, ground + 2).setRotation(slope(w.x)).setAlpha(1 - hop / 180);

    // The apple is offered when Tutu is close
    const greeting = Math.abs(w.x - WORLD.hedgehog) < 330 ? Math.abs(Math.sin(w.time * 5)) : 0;
    this.hedgehog.y = WORLD.bankY + 2 - greeting * 14;
    this.apple.y = WORLD.bankY - 70 - greeting * 40;

    this.tracks.forEach((track, i) => track.setAlpha(0.55 + 0.4 * Math.sin(w.time * 3 - i * 0.7)));

    // Ducked, the tuft is still too enormous to hide, and it trembles when Tutu is within reach
    const hiding = w.stage === 'hiding';
    const tremble = hiding && w.inReach ? Math.sin(w.time * 38) * 3 : 0;
    this.tuft.setVisible(hiding).setPosition(WORLD.log + tremble, WORLD.bankY - 84 - w.tuft * 95).setRotation(Math.sin(w.time * 2.2) * 0.06 * w.tuft);
    this.log.setRotation(hiding && w.inReach ? Math.sin(w.time * 19) * 0.004 : 0);

    this.baby.setVisible(!hiding);
    if (!hiding) {
      const seen = w.stage === 'found' ? w.stageTime : 10;
      const pop = Phaser.Math.Easing.Back.Out(Math.min(1, seen / 0.45));
      const bounce = seen > 0.45 ? Math.abs(Math.sin((w.time * TAU) / 1.5)) : 0;
      const height = w.stage === 'found' ? 100 : 36;
      this.baby.setPosition(WORLD.log, WORLD.bankY + 60 - pop * 190 - bounce * height).setRotation(Math.sin(w.time * 4.2) * 0.07);
    }
    this.hearts.forEach((heart, i) => {
      const t = w.stage === 'found' ? w.stageTime - 0.4 - i * 0.28 : -1;
      heart.setVisible(t > 0 && t < 1.6);
      if (heart.visible) heart.setPosition(WORLD.log - 150 + i * 60 + Math.sin(t * 5 + i) * 16, WORLD.bankY - 330 - t * 170).setAlpha(1 - t / 1.6);
    });

    this.hint.setVisible(w.paw !== 'off');
    if (w.paw !== 'off') this.hint.setPosition(WORLD.log, WORLD.bankY - (hiding ? 300 : 470)).setScale((0.8 + 0.08 * Math.sin(w.time * 6)) / this.options.scale);

    for (const p of this.pollen) {
      const span = STAGE.width + 100;
      const x = (((p.x + w.time * p.drift - camera.scrollX * 0.8) % span) + span) % span;
      p.image.setPosition(x - 50, p.y + Math.sin(w.time * 0.7 + p.x) * 26);
    }
    this.fade.setAlpha(w.stage === 'leaving' ? w.stageTime / FADE_SECONDS : Math.max(0, 1 - w.time / FADE_SECONDS));
    this.fade.setVisible(this.fade.alpha > 0);
  }

  private cameraTarget() {
    return Phaser.Math.Clamp(this.world.x - STAGE.width * 0.42, 0, WORLD.width - STAGE.width);
  }

  /** Paints a texture at the stage's own resolution, so the low setting also saves memory. */
  private paint(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, scale = this.options.scale) {
    const texture = this.textures.createCanvas(key, Math.ceil(w * scale), Math.ceil(h * scale))!;
    const c = texture.getContext();
    c.scale(scale, scale);
    draw(c);
    texture.refresh();
  }

  private put(key: string, x: number, y: number, originX = 0, originY = 0) {
    return this.add.image(x, y, key).setOrigin(originX, originY).setScale(1 / this.options.scale);
  }

  /** A background strip just wide enough for its parallax. */
  private layer(key: string, y: number, h: number, factor: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
    const w = STAGE.width + (WORLD.width - STAGE.width) * factor;
    this.paint(key, w, h, (c) => draw(c, w, h));
    this.put(key, 0, y).setScrollFactor(factor, 1);
  }

  private clip(name: 'idle' | 'walk'): string[] {
    const real = Array.from({ length: this.options.clips[name] }, (_, i) => `real-${name}-${i}`);
    if (real.length && real.every((key) => this.textures.exists(key))) return real;
    const count = this.options.placeholderFrames;
    return Array.from({ length: count }, (_, i) => {
      const key = `placeholder-${name}-${i}`;
      this.paint(key, FRAME, FRAME, (c) => art.tutu(c, i / count, name === 'walk'), 1);
      return key;
    });
  }
}

const TAU = Math.PI * 2;
/** How far a planted foot can creep before the next frame corrects it. */
export const footCreep = (frames: number) => STRIDE / frames;
