import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import WebSocket from 'ws';
import { inspectClip, manifest } from '../src/server/clips.ts';
import { readConfig } from '../src/server/config.ts';
import { createGame, qrSvg } from '../src/server/server.ts';
import { CLOSE } from '../src/shared/protocol.ts';

const assets = mkdtempSync(join(tmpdir(), 'tutu-'));
const logs: string[] = [];
const config = { port: 0, origin: 'http://192.0.2.10:8090', hosts: new Set<string>() };
const server = createGame({ config, publicDir: 'public', assetsDir: assets, log: (line) => logs.push(line), qr: (url) => url });
let base = '';

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  config.hosts.add(host);
  base = `http://${host}`;
});
after(() => server.close());

function connect(origin = base) {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/ws`, { origin });
  const messages: any[] = [];
  ws.on('message', (data) => messages.push(JSON.parse(data.toString())));
  ws.on('error', () => {});
  const until = async (t: string, count = 1) => {
    for (let i = 0; i < 300; i++) {
      const found = messages.filter((m) => m.t === t);
      if (found.length >= count) return found[count - 1];
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error(`no ${t} message`);
  };
  return {
    ws, messages, until,
    opened: new Promise((r) => ws.on('open', r)),
    closed: new Promise<number>((r) => ws.on('close', r)),
    send: (m: unknown) => ws.send(JSON.stringify(m)),
  };
}

test('pages, headers and unknown paths', async () => {
  for (const path of ['/tv', '/pad', '/health']) {
    const res = await fetch(base + path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('content-security-policy')!, /default-src 'none'/);
  }
  for (const path of ['/nope', '/../package.json', '/%2e%2e/package.json', '/assets/tutu/walk/../../../package.json', '/assets/tutu/walk/000.png']) {
    assert.equal((await fetch(base + path)).status, 404, path);
  }
  assert.equal((await fetch(`${base}/tv`, { method: 'POST' })).status, 405);
});

test('pages from elsewhere cannot open a socket', async () => {
  assert.equal(await connect('http://evil.example').closed, 1006);
});

test('nonsense and unknown tokens are turned away', async () => {
  const odd = connect();
  await odd.opened;
  odd.ws.send('hello');
  assert.equal(await odd.closed, CLOSE.badMessage);
  const guess = connect();
  await guess.opened;
  guess.send({ t: 'join', token: 'A'.repeat(22) });
  assert.equal(await guess.closed, CLOSE.scanAgain);
});

test('a pad joins, plays and returns, bad input is dropped, and logs hold no secrets', async () => {
  const tv = connect();
  await tv.opened;
  tv.send({ t: 'tv' });
  const url = (await tv.until('qr')).svg;
  assert.match(url, /^http:\/\/192\.0\.2\.10:8090\/pad#[\w-]{22}$/);
  assert.match(qrSvg(url), /^<svg/);
  const token = url.split('#')[1];

  const pad = connect();
  await pad.opened;
  pad.send({ t: 'join', token });
  const { key } = await pad.until('joined');
  tv.send({ t: 'paw', paw: 'find' });
  assert.equal((await pad.until('paw', 2)).paw, 'find');
  pad.send({ seq: 1, x: 50, act: false });
  pad.send({ seq: 2, x: 1, act: false, worldX: 3000 });
  assert.deepEqual(await tv.until('input'), { t: 'input', seq: 2, x: 1, act: false });

  pad.ws.terminate();
  assert.notEqual((await tv.until('qr', 2)).svg, url);
  const back = connect();
  await back.opened;
  back.send({ t: 'resume', key });
  await back.until('joined');
  assert.equal((await tv.until('pad', 4)).on, true);

  for (const secret of [token, key, (await tv.until('room')).key]) assert.ok(!logs.join('\n').includes(secret));
  back.ws.close();
  tv.ws.close();
});

test('configuration', () => {
  assert.throws(() => readConfig({ NODE_ENV: 'production' }), /PUBLIC_ORIGIN/);
  assert.throws(() => readConfig({ PUBLIC_ORIGIN: 'http://192.0.2.10/pad' }), /only http/);
  assert.throws(() => readConfig({ PORT: 'x' }), /PORT/);
  const auto = readConfig({}, ['192.0.2.20']);
  assert.equal(auto.origin, 'http://192.0.2.20:8080');
  assert.ok(auto.hosts.has('localhost:8080'));
  assert.ok(readConfig({ PUBLIC_ORIGIN: 'http://192.0.2.10:8090' }).hosts.has('192.0.2.10:8090'));
});

test('clips are used only when they follow the agreed format', () => {
  const png = (w: number, h: number, colour: number) => {
    const b = Buffer.alloc(33);
    b.writeUInt32BE(0x89504e47, 0);
    b.writeUInt32BE(w, 16);
    b.writeUInt32BE(h, 20);
    b[25] = colour;
    return b;
  };
  const dir = join(assets, 'tutu', 'walk');
  mkdirSync(dir, { recursive: true });
  assert.deepEqual(manifest(assets), { idle: 0, walk: 0 });
  writeFileSync(join(dir, '000.png'), png(512, 512, 6));
  writeFileSync(join(dir, '001.png'), png(512, 512, 6));
  assert.deepEqual(manifest(assets), { idle: 0, walk: 2 });
  writeFileSync(join(dir, '003.png'), png(500, 512, 2));
  assert.equal(manifest(assets).walk, 0);
  assert.equal(inspectClip(assets, 'walk').problems.length, 3);
});

test('only numbered home word recordings are served',async()=>{
  mkdirSync(join(assets,'voices'),{recursive:true});
  for(const name of ['0.wav','13.wav','private.wav'])writeFileSync(join(assets,'voices',name),'audio');
  assert.deepEqual(await (await fetch(base+'/voices')).json(),[0]);
  assert.equal(await (await fetch(base+'/voices/0.wav')).text(),'audio');
  for(const name of ['13.wav','private.wav'])assert.equal((await fetch(base+'/voices/'+name)).status,404);
});
