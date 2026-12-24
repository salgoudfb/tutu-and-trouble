import {sound} from './sound.ts'; sound.listen();
import Phaser from 'phaser';
import { type FrameReport, summarise } from './frames.ts';
import { PadGate } from './input.ts';
import { Link } from './link.ts';
import { Bridge, footCreep, STAGE } from './scene.ts';

const query = new URLSearchParams(location.search);
const height = query.get('res') === '720' ? 720 : query.get('res') === '540' ? 540 : 1080;
const scale = height / STAGE.height;
const placeholderFrames = query.get('frames') === '24' ? 24 : 12;
const card = document.getElementById('join')!;
const code = document.getElementById('code') as HTMLImageElement;
const gate = new PadGate();
window.addEventListener('keydown',e=>{if(e.key==='Escape')gate.home()});

const preview = location.pathname.endsWith('/tv.html');
const pair = document.getElementById('pair')!;
const button = document.getElementById('pairButton')!;
const help = document.getElementById('help')!;
button.onclick = () => {
  help.hidden = !help.hidden;
  button.setAttribute('aria-expanded', String(!help.hidden));
  button.blur();
};
if (!preview) {
  button.textContent = 'Connecting to controller server…';
  help.textContent = 'Check that Ghostwater is running and open the TV at the configured home address. The scan code will appear automatically.';
}
pair.hidden = false;
let scene: Bridge | undefined;
Object.assign(window, { tutuBack() {
  if (!help.hidden) { button.click(); return true; }
  const paths = scene?.world.paths;
  if (!paths || paths.location === 'islands') return false;
  gate.home();
  return true;
} });

async function start() {
  const clips = await fetch('/assets/manifest.json').then((r) => r.json()).catch(() => ({ idle: 0, walk: 0 }));
  const link = preview ? undefined : new Link({
    message(m) {
      if (m.t === 'input') gate.receive(m, performance.now());
      if (m.t === 'qr') {
        pair.hidden = true;
        code.src = `data:image/svg+xml,${encodeURIComponent(m.svg)}`;
        card.hidden = false;
      }
      if (m.t === 'pad') {
        gate.reset();
        if (m.on) { card.hidden = true; pair.hidden = true; }
      }
    },
    down(final) {
      pair.hidden = false;
      button.textContent = final ? 'Session moved · Reload to reconnect' : 'Reconnecting controller…';
      if (final) button.onclick = () => location.reload();
      // The code on screen belongs to a lost connection, so do not invite anyone to scan it.
      gate.reset();
      card.hidden = true;
    },
  });
  scene = new Bridge({ scale, clips, placeholderFrames, gate, onPaw: (paw) => link?.setPaw(paw) });
  const game = new Phaser.Game({
    type: query.has('classic') ? Phaser.AUTO : Phaser.CANVAS,
    parent: 'stage',
    width: STAGE.width * scale,
    height: STAGE.height * scale,
    backgroundColor: '#2b2440',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    audio: { noAudio: true },
    banner: false,
    scene,
  });
  if (query.has('stats')) stats(scene, game);
}

/** ?stats shows one minute of frame timings on screen, because a TV has no console to read. */
function stats(scene: Bridge, game: Phaser.Game) {
  const box = document.getElementById('stats')!;
  box.hidden = false;
  let intervals: number[] = [];
  let sum = 0;
  let last = 0;
  let shown = 0;
  let minute: FrameReport | undefined;
  const text = (r: FrameReport) => `${r.fps} fps over ${r.seconds} s   median ${r.p50}  p95 ${r.p95}  p99 ${r.p99}  worst ${r.worst} ms   over 33 ms: ${r.over33}%`;
  const tick = (now: number) => {
    // Skip the first three seconds, when textures are still being painted.
    if (last && now > 3_000 && !document.hidden) { intervals.push(now - last); sum += now - last; }
    last = now;
    if (sum >= 60_000) { minute = summarise(intervals); intervals = []; sum = 0; }
    if (now - shown > 1_000) {
      shown = now;
      const renderer = game.renderer?.type === Phaser.WEBGL ? 'WebGL' : 'Canvas';
      box.textContent = `${renderer} ${STAGE.width * scale} x ${height}${query.has("classic") ? ", foot creep up to " + footCreep(placeholderFrames).toFixed(1) + " px":""}\nNow: ${text(summarise(intervals))}\nLast full minute: ${minute ? text(minute) : 'measuring'}`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // For automated checks only.
  Object.assign(window, { tutu: scene.world });
}

void start();
