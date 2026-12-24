const speech = {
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
  ...speech,
  brook: 0.3,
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
  private speaking = 0;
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
    for (const cue of Object.keys(levels) as Cue[]) {
      const url = typeof embeddedSounds === 'undefined' ? '/woods/' + cue + '.mp3' : embeddedSounds[cue];
      void fetch(url)
        .then((r) => r.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((clip) => {
          this.clips.set(cue, clip);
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
      if (this.speaking) gain.gain.value = levels.brook * 0.6;
    } else if (cue in speech) {
      this.line?.stop();
      this.line = src;
      // Keep the stream quiet through overlapping lines, then ease it back in.
      if (++this.speaking === 1) this.brook?.gain.setTargetAtTime(levels.brook * 0.6, ctx.currentTime, 0.035);
      src.onended = () => {
        if (this.line === src) this.line = undefined;
        if (--this.speaking === 0) this.brook?.gain.setTargetAtTime(levels.brook, ctx.currentTime, 0.32);
      };
    }
    if (cue === 'step' || cue === 'wood') src.playbackRate.value = 0.92 + Math.random() * 0.16;
    src.connect(gain);
    gain.connect(this.master);
    src.start();
  }
}
export const sound = new ForestAudio();
