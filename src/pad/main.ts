import {makePanel} from './keys.ts';
import { Wings, bindWings, easel, isPainting, butterfly } from '../shared/wings.ts';
import { bindTrace, isInk, Trace } from '../shared/trace.ts';
import { isTray, CLOSE, parseJson, type Paw, REPEAT_MS, type ToPad } from '../shared/protocol.ts';
import { type Control, Held } from './held.ts';

const KEY = 'tutu-pad';
const CONTROLS: Control[] = ['left', 'right', 'paw'];
const buttons = Object.fromEntries(CONTROLS.map((c) => [c, document.getElementById(c)!])) as Record<
  Control,
  HTMLElement
>;
const cover = document.getElementById('cover')!;
const held = new Held();

// Take the token out of the address straight away: it works once, and a reload should resume instead.
let token = location.hash.slice(1);
if (token) history.replaceState(null, '', '/pad');

let ws: WebSocket | undefined;
let joined = false;
let seq = 0;
let sent = '';
let delay = 300;
let ended = false;

function show(what: 'wait' | 'scan' | undefined) {
  cover.hidden = !what;
  if (what) {
    cover.dataset.show = what;
    held.clear();
    refresh();
  }
}

/** Sends at once when something changed, so a quick tap is never lost between repeats. */
function send(repeat = false) {
  const { x, act } = held;
  const state = `${x}${act}`;
  if (!joined || ws?.readyState !== WebSocket.OPEN || (!repeat && state === sent)) return;
  if (repeat && ws.bufferedAmount > 1_000) return;
  sent = state;
  ws.send(JSON.stringify({ seq: seq++, x, act }));
}

document.getElementById('home')!.addEventListener('click', () => {
  held.clear();
  refresh();
  if (joined && ws?.readyState === WebSocket.OPEN)
    ws.send(JSON.stringify({ seq: seq++, x: 0, act: false, home: true }));
});
function refresh() {
  for (const c of CONTROLS) buttons[c].classList.toggle('down', held.has(c));
  send();
}

setInterval(() => {
  if (held.x || held.act) send(true);
}, REPEAT_MS);

function connect() {
  const key = sessionStorage.getItem(KEY);
  if (!token && !key) return show('scan');
  const socket = (ws = new WebSocket(
    `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
  ));
  socket.onopen = () => socket.send(JSON.stringify(token ? { t: 'join', token } : { t: 'resume', key }));
  socket.onmessage = (event) => {
    const m = parseJson(event.data) as ToPad;
    if (m.t === 'joined') {
      sessionStorage.setItem(KEY, m.key);
      token = '';
      joined = true;
      seq = 0;
      sent = '';
      delay = 300;
      send();
    }
    if (m.t === 'paw') light(m.paw);
    if (m.t === 'tv') {
      show(m.on ? undefined : 'wait');
      // A reconnecting TV needs the current button state before the next paw press.
      if (m.on) send(true);
    }
  };
  socket.onclose = ({ code }) => {
    joined = false;
    if (code === CLOSE.scanAgain || code === CLOSE.replaced) {
      ended = true;
      sessionStorage.removeItem(KEY);
      return show('scan');
    }
    show('wait');
    setTimeout(connect, delay);
    delay = Math.min(delay * 2, 3_000);
  };
}

const board = document.querySelector<HTMLCanvasElement>('#trace')!;
const pad = document.getElementById('pad')!;
let guide: Trace | undefined;
let confirmed = '';
let lastInk = 0;
bindTrace(board, () => guide);
setInterval(() => {
  if (!guide) return;
  const ctx = board.getContext('2d')!;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 400, 400);
  guide.time += 0.05;
  guide.paint(ctx);
  const ink = guide.code;
  if (
    ink !== confirmed &&
    joined &&
    ws?.readyState === WebSocket.OPEN &&
    ws.bufferedAmount < 1000 &&
    performance.now() - lastInk > 48
  ) {
    lastInk = performance.now();
    ws.send(JSON.stringify({ seq: seq++, x: 0, act: false, ink }));
  }
}, 50);
const plates = document.getElementById('plates')!;
const dishes = Array.from(plates.querySelectorAll('button'));
dishes.forEach((dish, plate) =>
  dish.addEventListener('pointerdown', (e) => {
    if (e.isPrimary && !dish.disabled && joined && ws?.readyState === WebSocket.OPEN)
      ws.send(JSON.stringify({ seq: seq++, x: 0, act: false, plate }));
  }),
);
const paint = document.querySelector<HTMLCanvasElement>('#paint')!;
let wings: Wings | undefined;
let lastSent = '',
  ack = '',
  sentAt = 0;
bindWings(paint, () => wings);
setInterval(() => {
  if (!wings) return;
  const ctx = paint.getContext('2d')!;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 620, 540);
  if (wings.flying) {
    ctx.save();
    ctx.translate(310, 270 + 22 * Math.sin(performance.now() * 0.003));
    butterfly(ctx, wings, 0.65 + 0.34 * Math.cos(performance.now() * 0.01));
    ctx.restore();
  } else easel(ctx, wings);
  if (
    wings.code !== ack &&
    (wings.code !== lastSent || performance.now() - sentAt > 300) &&
    joined &&
    ws?.readyState === WebSocket.OPEN &&
    ws.bufferedAmount < 2048
  ) {
    lastSent = wings.code;
    sentAt = performance.now();
    ws.send(JSON.stringify({ seq: seq++, x: 0, act: false, painting: lastSent }));
  }
}, 70);
const showKeys=makePanel(key=>{
  if(joined&&ws?.readyState===WebSocket.OPEN)
    ws.send(JSON.stringify({seq:seq++,x:0,act:false,key}));
});
function light(paw: Paw) {
  if(showKeys(paw)){
    if(pad.style.display!=='none'){held.clear();refresh();}
    guide=undefined;
    wings=undefined;
    paint.hidden=board.hidden=plates.hidden=true;
    pad.style.display='none';
    return;
  }
  paint.hidden = !isPainting(paw);
  if (isPainting(paw)) {
    const previousAck = ack;
    ack = paw;
    if (!wings) {
      held.clear();
      refresh();
      guide = undefined;
      board.hidden = plates.hidden = true;
      pad.style.display = 'none';
      wings = new Wings();
      wings.receive(paw);
      lastSent = wings.code;
    } else if (paw[6] === '1' || (wings.code === lastSent && lastSent === previousAck)) {
      wings.receive(paw);
      lastSent = wings.code;
    }
    return;
  }
  if (wings) {
    ack = lastSent = '';
    paint.getContext('2d')!.clearRect(0, 0, paint.width, paint.height);
  }
  wings = undefined;
  plates.hidden = !isTray(paw);
  if (isTray(paw)) {
    held.clear();
    refresh();
    guide = undefined;
    board.hidden = true;
    pad.style.display = 'none';
    const order = paw.split(':');
    dishes.forEach((dish, i) => {
      dish.disabled = paw[5] === 'w';
      dish.textContent = '';
      const items = [...order[i + 2]!];
      dish.setAttribute(
        'aria-label',
        items.map((v) => ['Erdbeere', 'Kirsche', 'Zitrone'][Number(v)]).join(', '),
      );
      for (const v of items) {
        const piece = document.createElement('span');
        piece.style.backgroundPosition = Number(v) * 50 + '% center';
        dish.appendChild(piece);
      }
    });
    return;
  }
  if (isInk(paw)) {
    if (!guide || guide.letter !== paw[4]) {
      held.clear();
      refresh();
      guide = new Trace(paw[4]!);
    }
    confirmed = paw;
    guide.merge(paw);
    board.hidden = false;
    pad.style.display = 'none';
    return;
  }
  guide = undefined;
  board.hidden = true;
  pad.style.display = '';
  buttons.paw.classList.toggle('lit', paw !== 'off');
  buttons.paw.classList.toggle('again', paw === 'again');
}

const at = (e: PointerEvent): Control | undefined => {
  const target = document.elementFromPoint(e.clientX, e.clientY);
  return CONTROLS.find((c) => buttons[c].contains(target));
};

addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const control = at(e);
  if (control) {
    held.press(e.pointerId, control);
    refresh();
  }
});
addEventListener('pointermove', (e) => {
  held.slide(e.pointerId, at(e));
  refresh();
});
for (const type of ['pointerup', 'pointercancel'] as const) {
  addEventListener(type, (e) => {
    held.release(e.pointerId);
    refresh();
  });
}

const letGo = () => {
  held.clear();
  refresh();
};
addEventListener('blur', letGo);
addEventListener('pagehide', letGo);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) letGo();
});
for (const type of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart'])
  addEventListener(type, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

// Desktop testing: arrows and space, as extra fingers.
const KEYS: Record<string, Control> = { ArrowLeft: 'left', ArrowRight: 'right', Space: 'paw' };
const finger = (c: Control) => -10 - CONTROLS.indexOf(c);
addEventListener('keydown', (e) => {
  const control = KEYS[e.code];
  if (!control) return;
  e.preventDefault();
  if (!e.repeat) {
    held.press(finger(control), control);
    refresh();
  }
});
addEventListener('keyup', (e) => {
  const control = KEYS[e.code];
  if (control) {
    held.release(finger(control));
    refresh();
  }
});

// Scanning again in the same tab only changes the hash, which does not reload the page.
addEventListener('hashchange', () => {
  if (!location.hash) return;
  token = location.hash.slice(1);
  history.replaceState(null, '', '/pad');
  if (ended) {
    ended = false;
    show('wait');
    connect();
  } else ws?.close();
});

connect();
