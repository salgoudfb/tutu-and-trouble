import { readFileSync, existsSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { join } from 'node:path';
import QRCode from 'qrcode';
import { WebSocketServer, type WebSocket } from 'ws';
import { asInput, asPadHello, asTvHello, asTvMessage, CLOSE, parseJson } from '../shared/protocol.ts';
import { manifest } from './clips.ts';
import type { Config } from './config.ts';
import { Rooms, type Peer } from './rooms.ts';

const HELLO_MS = 5_000;
const PING_MS = 3_000;
const MAX_SOCKETS = 32;
const MAX_MESSAGES_PER_SECOND = 80;
/** Beyond this the TV is not keeping up. Old input is worthless, so drop it instead of queueing. */
const MAX_BACKLOG_BYTES = 4_096;

const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-cache',
};

export function qrSvg(url: string): string {
  let svg = '';
  // Given a callback, qrcode's string renderer runs synchronously.
  QRCode.toString(url, { type: 'svg', margin: 3, errorCorrectionLevel: 'M' }, (error, out) => {
    if (error) throw error;
    svg = out;
  });
  return svg;
}

export interface Options { config: Config; publicDir: string; assetsDir: string; log?: (line: string) => void; qr?: (url: string) => string }

export function createGame({ config, publicDir, assetsDir, log = () => {}, qr = qrSvg }: Options): Server {
  const pages: Record<string, [file: string, type: string]> = {
    '/tv': ['tv.html', 'text/html; charset=utf-8'],
    '/pad': ['pad.html', 'text/html; charset=utf-8'],
    '/tv.js': ['tv.js', 'text/javascript; charset=utf-8'],
    '/pad.js': ['pad.js', 'text/javascript; charset=utf-8'],
  };

  const server = createServer((req, res) => {
    const reply = (status: number, type: string, body: string | Buffer) => {
      res.writeHead(status, { ...HEADERS, 'Content-Type': type });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(405, 'text/plain', 'Method not allowed');
    const path = (req.url ?? '/').split('?')[0]!;
    try {
      if (path === '/') { res.writeHead(302, { ...HEADERS, Location: '/tv' }); return void res.end(); }
      // Optional home recordings. Only expose the numbered prompt files on the game LAN.
      const voices=join(assetsDir,'voices');
      if(path==='/voices'){
        const ids=Array.from({length:13},(_,i)=>i).filter(i=>existsSync(join(voices,i+'.wav')));
        return reply(200,'application/json',JSON.stringify(ids));
      }
      const voice=/^\/voices\/([0-9]|1[0-2])\.wav$/.exec(path);
      if(voice)return reply(200,'audio/wav',readFileSync(join(voices,voice[1]+'.wav')));
      if (path === '/health') return reply(200, 'application/json', '{"ok":true}');
      if (path === '/assets/manifest.json') return reply(200, 'application/json', JSON.stringify(manifest(assetsDir)));
      if (['menu','sweets','words','plink','chef','brook','jump','wood','step','find','help','eins','zwei','drei','vier','fuenf','danke','hunger','maus','baer','nase','banane','melone','nuss','hatschi','lecker','satt','affe','esel','katze','zebra','apfel','erdbeere','kirsche','zitrone','sechs','sieben','acht','neun','zehn','fehlen','zuviel'].some(n=>path==='/woods/'+n+'.mp3')) return reply(200,'audio/mpeg',readFileSync(join(publicDir,path)));
      if (/^\/woods\/(?:(?:woods|friends|baby|jump|river|apples|tree|fruit)\.png|(?:walk|run|idle|paths|smile|door|meadow|snacks|cake|bakery|chef|plaza|gelato|chocolate|guests|tutu-wave|tutu-curtsy|tutu-celebrate|pink|mint-waiting|violet-waiting|pink-yum|mint-yum|violet-yum|treats|concert|singers|chef-motion|oak-motion|heart-singer|star-singer|moon-singer|flower-singer|islands)\.webp)$/.test(path)) {
        return reply(200, path.endsWith('.png') ? 'image/png' : 'image/webp', readFileSync(join(publicDir, path)));
      }
      const page = pages[path];
      if (page) return reply(200, page[1], readFileSync(join(publicDir, page[0])));
      const frame = /^\/assets\/tutu\/(idle|walk)\/(\d{3}\.png)$/.exec(path);
      if (frame) return reply(200, 'image/png', readFileSync(join(assetsDir, 'tutu', frame[1]!, frame[2]!)));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        log('Could not serve a file');
        return reply(500, 'text/plain', 'Error');
      }
    }
    reply(404, 'text/plain', 'Not found');
  });

  // The token sits after #, which browsers never send in a request, so it stays out of any HTTP log.
  const rooms = new Rooms((token) => qr(`${config.origin}/pad#${token}`));
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 2048 });
  const alive = new WeakSet<WebSocket>();

  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    if (req.url !== '/ws' || !sameSite(req, config.hosts) || sockets.clients.size >= MAX_SOCKETS) {
      if (req.url === '/ws') log('Refused a connection: open the game at the configured address');
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    sockets.handleUpgrade(req, socket, head, accept);
  });

  function accept(ws: WebSocket) {
    alive.add(ws);
    ws.on('pong', () => alive.add(ws));
    ws.on('error', () => ws.terminate());
    const peer: Peer<{ t: string }> = {
      send(message) {
        if (ws.readyState !== ws.OPEN) return;
        if (message.t === 'input' && ws.bufferedAmount > MAX_BACKLOG_BYTES) return;
        ws.send(JSON.stringify(message));
      },
      close: (code) => ws.close(code),
    };
    const helloTimer = setTimeout(() => ws.close(CLOSE.badMessage), HELLO_MS);
    let windowStart = 0;
    let count = 0;
    let receive = hello;

    ws.on('message', (data, binary) => {
      const now = Date.now();
      if (now - windowStart >= 1_000) { windowStart = now; count = 0; }
      if (++count > MAX_MESSAGES_PER_SECOND || binary || ws.readyState !== ws.OPEN) return;
      receive(parseJson(data.toString()));
    });

    function hello(message: unknown) {
      clearTimeout(helloTimer);
      const tv = asTvHello(message);
      const pad = asPadHello(message);
      if (tv) {
        const room = rooms.openTv(peer, tv.key);
        if (!room) return log('Refused a TV: too many rooms');
        log('TV connected');
        receive = (m) => { const paw = asTvMessage(m); if (paw) rooms.setPaw(room, peer, paw.paw); };
        ws.on('close', () => { rooms.closeTv(room, peer); log('TV disconnected'); });
      } else if (pad) {
        const room = rooms.openPad(peer, pad);
        if (!room) return log('Refused a pad: code expired or already used');
        log(pad.t === 'join' ? 'Pad paired' : 'Pad returned');
        receive = (m) => { const input = asInput(m); if (input) rooms.input(room, peer, input); };
        ws.on('close', () => { rooms.closePad(room, peer); log('Pad disconnected'); });
      } else ws.close(CLOSE.badMessage);
    }
  }

  const tick = setInterval(() => rooms.tick(), 1_000);
  const ping = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!alive.delete(ws)) ws.terminate();
      else ws.ping();
    }
  }, PING_MS);
  server.on('close', () => { clearInterval(tick); clearInterval(ping); });
  // Node waits for upgraded sockets before 'close', so end them when shutdown is asked for.
  const close = server.close.bind(server);
  server.close = (done) => { for (const ws of sockets.clients) ws.terminate(); return close(done); };
  return server;
}

/** Only pages this server delivered, at a known address, may open a socket. */
function sameSite(req: IncomingMessage, hosts: Set<string>): boolean {
  const { host, origin } = req.headers;
  if (!host || !origin || !hosts.has(host)) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}
