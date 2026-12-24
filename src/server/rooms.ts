import { randomBytes } from 'node:crypto';
import { CLOSE, type PadHello, type PadInput, type Paw, type ToPad, type ToTv } from '../shared/protocol.ts';

/** The part of a socket a room needs, so tests can use plain objects. */
export interface Peer<Out> { send(message: Out): void; close(code: number): void }
export type TvPeer = Peer<ToTv>;
export type PadPeer = Peer<ToPad>;

export const TOKEN_TTL_MS = 120_000;
/** A fresh code appears well before the old one dies, so a scan made just before the change still works. */
export const TOKEN_REFRESH_MS = 60_000;
export const ROOM_GRACE_MS = 60_000;
export const MAX_ROOMS = 8;

const secret = () => randomBytes(16).toString('base64url');

/** One TV and at most one pad. */
export class Room {
  readonly key = secret();
  tv: TvPeer | undefined;
  pad: PadPeer | undefined;
  paw: Paw = 'off';
  /** Lets the same pad return after a Wi-Fi blip. Pairing another pad replaces it. */
  padKey: string | undefined;
  tokens = new Map<string, number>();
  nextToken = 0;
  tvLeftAt = 0;
}

export class Rooms {
  private rooms = new Map<string, Room>();
  private now: () => number;
  private qr: (token: string) => string;

  constructor(qr: (token: string) => string, now: () => number = Date.now) {
    this.qr = qr;
    this.now = now;
  }

  get size() { return this.rooms.size; }

  /** Opens a room, or returns a reconnecting TV to the one it had. */
  openTv(tv: TvPeer, key?: string): Room | undefined {
    let room = key ? this.rooms.get(key) : undefined;
    if (!room) {
      if (this.rooms.size >= MAX_ROOMS) { tv.close(CLOSE.busy); return; }
      room = new Room();
      this.rooms.set(room.key, room);
    }
    const old = room.tv;
    room.tv = tv;
    old?.close(CLOSE.replaced);
    tv.send({ t: 'room', key: room.key });
    tv.send({ t: 'pad', on: !!room.pad });
    if (room.pad) room.pad.send({ t: 'tv', on: true });
    else this.issue(room);
    return room;
  }

  openPad(pad: PadPeer, hello: PadHello): Room | undefined {
    const room = hello.t === 'join' ? this.redeem(hello.token) : this.resume(hello.key);
    if (!room) { pad.close(CLOSE.scanAgain); return; }
    if (hello.t === 'join') room.padKey = secret();
    const old = room.pad;
    room.pad = pad;
    old?.close(CLOSE.replaced);
    room.tokens.clear();
    pad.send({ t: 'joined', key: room.padKey! });
    pad.send({ t: 'paw', paw: room.paw });
    pad.send({ t: 'tv', on: !!room.tv });
    room.tv?.send({ t: 'pad', on: true });
    return room;
  }

  input(room: Room, pad: PadPeer, input: PadInput) {
    if (room.pad === pad) room.tv?.send({ t: 'input', ...input });
  }

  setPaw(room: Room, tv: TvPeer, paw: Paw) {
    if (room.tv !== tv || room.paw === paw) return;
    room.paw = paw;
    room.pad?.send({ t: 'paw', paw });
  }

  closeTv(room: Room, tv: TvPeer) {
    if (room.tv !== tv) return;
    room.tv = undefined;
    room.tvLeftAt = this.now();
    room.tokens.clear();
    room.pad?.send({ t: 'tv', on: false });
  }

  closePad(room: Room, pad: PadPeer) {
    if (room.pad !== pad) return;
    room.pad = undefined;
    room.tv?.send({ t: 'pad', on: false });
    if (room.tv) this.issue(room);
  }

  /** Call about once a second: renews codes and forgets rooms whose TV has gone. */
  tick() {
    const now = this.now();
    for (const room of this.rooms.values()) {
      for (const [token, expires] of room.tokens) if (expires <= now) room.tokens.delete(token);
      if (room.tv && !room.pad && now >= room.nextToken) this.issue(room);
      if (!room.tv && now - room.tvLeftAt >= ROOM_GRACE_MS) {
        this.rooms.delete(room.key);
        room.pad?.close(CLOSE.scanAgain);
      }
    }
  }

  private issue(room: Room) {
    const token = secret();
    room.tokens.set(token, this.now() + TOKEN_TTL_MS);
    room.nextToken = this.now() + TOKEN_REFRESH_MS;
    room.tv?.send({ t: 'qr', svg: this.qr(token) });
  }

  private redeem(token: string): Room | undefined {
    for (const room of this.rooms.values()) {
      const expires = room.tokens.get(token);
      if (expires !== undefined) return expires > this.now() ? room : undefined;
    }
  }

  private resume(key: string): Room | undefined {
    for (const room of this.rooms.values()) if (room.padKey === key) return room;
  }
}
