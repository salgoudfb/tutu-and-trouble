import { chefTimes, type ChefLine } from './chef.ts';
const speech = {
  affe:1,esel:1,katze:1,zebra:1,apfel:1,erdbeere:1,kirsche:1,zitrone:1,sechs:1,sieben:1,acht:1,neun:1,zehn:1,fehlen:1,zuviel:1,
  hunger: 1,
  maus: 1,
  baer: 1,
  nase: 1,
  banane: 1,
  melone: 1,
  nuss: 1,
  hatschi: 1,
  lecker: 1,
  satt: 1,

  help: 1,
  eins: 1,
  zwei: 1,
  drei: 1,
  vier: 1,
  fuenf: 1,
  danke: 1,
};
const levels = {
  words:1, plink:1,
  ...speech,
  brook: 0.12,
  step: 0.36,
  wood: 0.3,
  jump: 0.42,
  find: 0.72,
};
type Cue = keyof typeof levels;
declare const embeddedSounds: Record<Cue, string> | undefined;
class ForestAudio {
  private ctx?: AudioContext;
  private clips = new Map<Cue, AudioBuffer>();
  private pendingJump = -Infinity;
  private muted = false;
  private brook?: GainNode;
  private music?: GainNode;
  private onMap=false;
  menu(on:boolean) {
    if(this.onMap===on)return;
    this.onMap=on;
    this.fadeMenu();
  }
  private fadeMenu(){
    if(!this.ctx||!this.music)return;
    const gain=this.music.gain, now=this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(this.onMap ? .31 : 0,now,this.onMap ? .38 : .075);
  }
  private nearWater = false;
  private started = 0;
  private speaking = 0;
  private localWords=new Map<number,AudioBuffer>();
  private nextVoice?:number;
  lesson = (kind:'note'|'voice'|'stop', value:number) => {
    if(kind==='stop')return this.stopLine();
    const ctx=this.ctx, bank=this.clips.get(kind==='note'?'plink':'words');
    if(kind==='voice')this.stopLine();
    if(!ctx||!this.master)return;
    if(!bank){
      if(kind==='voice')this.nextVoice=value;
      return;
    }
    const src=ctx.createBufferSource();
    const recording=kind==='voice'?this.localWords.get(value):undefined;
    src.buffer=recording??bank;
    src.connect(this.master);
    if(kind==='note'){
      src.playbackRate.value=[0.78,0.98,1.17,1.56][value]!;
      src.start();
    }else{
      this.line=src;
      this.started=ctx.currentTime-(recording?0:2*value);
      src.onended=()=>{if(this.line===src)this.line=undefined;};
      if(recording)src.start();
      else src.start(0,2*value,1.99);
    }
  };
  private shopAudio?:Promise<AudioBuffer>;
  sweets=(lines:number[])=>{
    this.stopLine();
    const id=this.dialogue, ctx=this.ctx, master=this.master;
    if(!ctx||!master)return;
    if(!lines.length){this.play('wood',.55);return;}
    this.shopAudio??=fetch('/woods/sweets.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b));
    void this.shopAudio.then(async bank=>{
      for(const i of lines){
        if(id!==this.dialogue||ctx.state!=='running')return;
        const src=ctx.createBufferSource();
        src.buffer=bank;
        src.connect(master);
        this.line=src;
        this.started=ctx.currentTime-2.5*i;
        await new Promise<void>(resolve=>{
          src.onended=()=>resolve();
          src.start(0,2.5*i,2.48);
        });
        if(this.line===src)this.line=undefined;
      }
    }).catch(()=>{this.shopAudio=undefined;console.warn('Dessert audio unavailable');});
  };
  private chefBank?: Promise<Map<ChefLine, AudioBuffer>>;
  private dialogue = 0;

  async chef(lines: ChefLine[]) {
    this.stopLine();
    const id = this.dialogue, ctx = this.ctx;
    if (!ctx || !this.master) return;
    // Load only on entering the bakery. A single decoded recording contains
    // isolated phrases, so a mixed order needs no additional network trips.
    this.chefBank ??= fetch('/woods/chef.mp3')
      .then(r => r.arrayBuffer())
      .then(data => ctx.decodeAudioData(data))
      .then(bank => {
        const clips = new Map<ChefLine, AudioBuffer>();
        for (const [name, [start, end]] of Object.entries(chefTimes)) {
          const from = Math.round(start * bank.sampleRate);
          const length = Math.round(end * bank.sampleRate) - from;
          const clip = ctx.createBuffer(1, length, bank.sampleRate);
          clip.copyToChannel(bank.getChannelData(0).subarray(from, from + length), 0);
          clips.set(name as ChefLine, clip);
        }
        return clips;
      });
    try {
      const clips = await this.chefBank;
      for (const name of lines) {
        const buffer = clips.get(name);
        if (!buffer || id !== this.dialogue || ctx.state !== 'running') return;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.master);
        this.line = src;
        this.started = ctx.currentTime;
        await new Promise<void>(resolve => {
          src.onended = () => resolve();
          src.start();
        });
        if (this.line === src) this.line = undefined;
      }
    } catch {
      this.chefBank = undefined;
      console.warn('Chef audio unavailable');
    }
  }
  stopLine() {
    this.nextVoice=undefined;
    this.dialogue++;
    this.line?.stop();
    this.line = undefined;
  }
  water(on: boolean) {
    this.nearWater = on;
    this.mix();
  }
  private mix() {
    if (!this.ctx || !this.brook) return;
    const gain = this.brook.gain,
      now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    if (!this.nearWater) gain.setValueAtTime(0, now);
    else gain.setTargetAtTime(levels.brook * (this.speaking ? 0.45 : 1), now, this.speaking ? 0.035 : 0.3);
  }
  get lineActive() { return !!this.line && this.ctx?.state === "running"; }
  // Sample an 80 ms window of the active recording at the audio clock.
  mouth() {
    const buffer = this.line?.buffer;
    if (!this.ctx || !buffer || this.ctx.state !== 'running') return 0;
    const samples = buffer.getChannelData(0),
      rate = buffer.sampleRate;
    const index = Math.floor((this.ctx.currentTime - this.started) * rate);
    let sum = 0,
      n = 0;
    for (
      let i = Math.max(0, index - Math.floor(rate * 0.045));
      i < Math.min(index + rate * 0.035, samples.length);
      i += 8
    ) {
      sum += samples[i]! ** 2;
      n++;
    }
    return Math.min(1, Math.sqrt(sum / Math.max(1, n)) * 12);
  }
  private line?: AudioBufferSourceNode;
  private master?: GainNode;
  private start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    if (!window.AudioContext) return;
    const ctx = (this.ctx = new AudioContext()),
      master = (this.master = ctx.createGain());
    master.connect(ctx.destination);
    const adjust = () =>
      master.gain.setTargetAtTime(this.muted || document.hidden ? 0 : 1, ctx.currentTime, 0.025);
    adjust();
    document.addEventListener('visibilitychange', adjust);
    const button = document.getElementById('sound');
    const label = () => {
      if (button) button.textContent = ctx.state === 'suspended' ? 'Enable sound' : this.muted ? 'Unmute' : 'Mute';
    };
    ctx.onstatechange = label;
    label();
    let unlocking = false;
    button?.addEventListener('pointerdown', () => {
      unlocking = ctx.state === 'suspended';
    });
    button?.addEventListener('click', () => {
      if (unlocking || ctx.state === 'suspended') {
        unlocking = false;
        void ctx.resume();
        return;
      }
      this.muted = !this.muted;
      button.textContent = this.muted ? 'Unmute' : 'Mute';
      adjust();
    });
    // One looping source across all menus. Master mute and visibility apply to it too.
    void fetch('/woods/menu.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
      const theme=ctx.createBufferSource();
      theme.buffer=buffer;
      theme.loop=true;
      this.music=ctx.createGain();
      this.music.gain.value=0;
      theme.connect(this.music).connect(master);
      theme.start();
      this.fadeMenu();
    }).catch(()=>console.warn('Menu theme unavailable'));
    if(location.pathname==='/tv'||location.pathname==='/tutu'){
      void fetch('/voices').then(r=>r.json()).then((indices:number[])=>{
        for(const i of indices){
          void fetch('/voices/'+i+'.wav').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
            .then(clip=>this.localWords.set(i,clip)).catch(()=>console.warn('Invalid voice clip',i));
        }
      }).catch(()=>{ /* The supplied prompts are always available. */ });
    }
    for (const cue of Object.keys(levels) as Cue[]) {
      const url = typeof embeddedSounds === 'undefined' ? '/woods/' + cue + '.mp3' : embeddedSounds[cue];
      void fetch(url)
        .then((r) => r.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((clip) => {
          this.clips.set(cue, clip);
          if(cue==='words' && this.nextVoice!==undefined)this.lesson('voice',this.nextVoice);
          if (cue === 'jump' && performance.now() - this.pendingJump < 220) this.play('jump');
          if (cue === 'brook') this.play(cue);
        })
        .catch(() => console.warn('Missing audio', cue));
    }
  }
  listen() {
    const start = () => this.start();
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);
    this.start();
  }
  play(cue: Cue, level = 1) {
    const ctx = this.ctx,
      buffer = this.clips.get(cue);
    if (!buffer && cue === 'jump') this.pendingJump = performance.now();
    if (!ctx || !buffer || !this.master || (ctx.state !== 'running' && cue !== 'brook')) return;
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = buffer;
    src.loop = cue === 'brook';
    gain.gain.value = levels[cue] * level;
    if (cue === 'brook') {
      this.brook = gain;
      gain.gain.value = 0;
      this.mix();
    } else if (cue in speech) {
      this.stopLine();
      this.line = src;
      this.started = ctx.currentTime;
      // Keep the stream quiet through overlapping lines, then ease it back in.
      if (++this.speaking === 1) this.mix();
      src.onended = () => {
        if (this.line === src) this.line = undefined;
        if (--this.speaking === 0) this.mix();
      };
    }
    if (cue === 'step' || cue === 'wood') src.playbackRate.value = 0.92 + Math.random() * 0.16;
    src.connect(gain);
    gain.connect(this.master);
    src.start();
  }
}
export const sound = new ForestAudio();
