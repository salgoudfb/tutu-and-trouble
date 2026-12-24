import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_ROOMS, ROOM_GRACE_MS, Rooms, TOKEN_REFRESH_MS, TOKEN_TTL_MS } from '../src/server/rooms.ts';
import { CLOSE } from '../src/shared/protocol.ts';

function setup() {
  let time = 1_000_000;
  const rooms = new Rooms((token) => token, () => time);
  const peer = () => {
    const sent: any[] = [];
    const closed: number[] = [];
    return { sent, closed, send: (m: any) => void sent.push(m), close: (c: number) => void closed.push(c), last: (t: string) => sent.filter((m) => m.t === t).pop() };
  };
  return { rooms, peer, wait: (ms: number) => { time += ms; rooms.tick(); } };
}

test('a token works once and is tied to one pad', () => {
  const { rooms, peer } = setup();
  const [tv, pad, second] = [peer(), peer(), peer()];
  const room = rooms.openTv(tv)!;
  const token = tv.last('qr').svg;
  assert.match(token, /^[\w-]{22}$/);
  assert.equal(rooms.openPad(pad, { t: 'join', token }), room);
  assert.equal(tv.last('pad').on, true);
  assert.equal(rooms.openPad(second, { t: 'join', token }), undefined);
  assert.deepEqual(second.closed, [CLOSE.scanAgain]);
  assert.deepEqual(pad.closed, []);
});

test('tokens refresh with an overlap, then expire', () => {
  const { rooms, peer, wait } = setup();
  const tv = peer();
  rooms.openTv(tv);
  const first = tv.last('qr').svg;
  wait(TOKEN_REFRESH_MS);
  assert.notEqual(tv.last('qr').svg, first);
  wait(TOKEN_TTL_MS - TOKEN_REFRESH_MS);
  assert.equal(rooms.openPad(peer(), { t: 'join', token: first }), undefined);
  assert.ok(rooms.openPad(peer(), { t: 'join', token: tv.last('qr').svg }));
});

test('losing the pad shows a new code, and either the same or another pad may join', () => {
  const { rooms, peer } = setup();
  const [tv, pad] = [peer(), peer()];
  const room = rooms.openTv(tv)!;
  const first = tv.last('qr').svg;
  rooms.openPad(pad, { t: 'join', token: first });
  const { key } = pad.last('joined');
  rooms.closePad(room, pad);
  const second = tv.last('qr').svg;
  assert.notEqual(second, first);
  assert.equal(tv.last('pad').on, false);

  const back = peer();
  assert.equal(rooms.openPad(back, { t: 'resume', key }), room);
  assert.equal(rooms.openPad(peer(), { t: 'join', token: second }), undefined, 'the code is withdrawn once a pad is back');

  rooms.closePad(room, back);
  assert.ok(rooms.openPad(peer(), { t: 'join', token: tv.last('qr').svg }));
  const old = peer();
  assert.equal(rooms.openPad(old, { t: 'resume', key }), undefined, 'a newly paired pad replaces the old one');
});

test('input goes only from the current pad to its own TV', () => {
  const { rooms, peer } = setup();
  const [tvA, tvB, pad, back] = [peer(), peer(), peer(), peer()];
  const room = rooms.openTv(tvA)!;
  rooms.openTv(tvB);
  rooms.openPad(pad, { t: 'join', token: tvA.last('qr').svg });
  rooms.openPad(back, { t: 'resume', key: pad.last('joined').key });
  assert.deepEqual(pad.closed, [CLOSE.replaced]);
  rooms.closePad(room, pad);
  rooms.input(room, pad, { seq: 1, x: 1, act: false });
  assert.equal(tvA.last('input'), undefined);
  rooms.input(room, back, { seq: 2, x: 1, act: false });
  assert.equal(tvA.last('input').seq, 2);
  assert.equal(tvB.last('input'), undefined);
});

test('the paw state reaches the pad, including one that joins later', () => {
  const { rooms, peer } = setup();
  const [tv, pad] = [peer(), peer()];
  const room = rooms.openTv(tv)!;
  rooms.setPaw(room, tv, 'find');
  rooms.openPad(pad, { t: 'join', token: tv.last('qr').svg });
  assert.equal(pad.last('paw').paw, 'find');
  rooms.setPaw(room, tv, 'off');
  assert.equal(pad.last('paw').paw, 'off');
});

test('a TV can return to its room, and an abandoned room is forgotten', () => {
  const { rooms, peer, wait } = setup();
  const [tv, pad, again] = [peer(), peer(), peer()];
  const room = rooms.openTv(tv)!;
  rooms.openPad(pad, { t: 'join', token: tv.last('qr').svg });
  rooms.closeTv(room, tv);
  assert.equal(pad.last('tv').on, false);
  wait(ROOM_GRACE_MS - 1);
  assert.equal(rooms.openTv(again, room.key), room);
  assert.equal(pad.last('tv').on, true);
  rooms.closeTv(room, again);
  wait(ROOM_GRACE_MS);
  assert.equal(rooms.size, 0);
  assert.deepEqual(pad.closed, [CLOSE.scanAgain]);
});

test('rooms are limited', () => {
  const { rooms, peer } = setup();
  for (let i = 0; i < MAX_ROOMS; i++) rooms.openTv(peer());
  const extra = peer();
  assert.equal(rooms.openTv(extra), undefined);
  assert.deepEqual(extra.closed, [CLOSE.busy]);
});
