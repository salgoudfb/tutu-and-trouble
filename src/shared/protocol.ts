/** Messages between the TV, the server and the pad. The pad only ever describes buttons, never positions. */

import { isPanel, isKey, type Panel } from './keys.ts';
import { isPainting, type Painting } from './wings.ts';
import { isInk, type Ink } from './trace.ts';
export type Tray = `cake:${string}`;
export function isTray(v: unknown): v is Tray {
  return typeof v === 'string' && /^cake:[pw][012](:[012]{1,4}){3}$/.test(v);
}
export type Paw = Panel | Painting | Tray | Ink | 'off' | 'find' | 'again';

/** What the pad sends, e.g. {"seq":42,"x":1,"act":false}. */
export interface PadInput {
  seq: number;
  x: number;
  act: boolean;
  home?: boolean;
  painting?: Painting;
  ink?: Ink;
  key?: string;
  plate?: number;
}

export type PadHello = { t: 'join'; token: string } | { t: 'resume'; key: string };
export type TvHello = { t: 'tv'; key?: string };
export type TvToServer = { t: 'paw'; paw: Paw };

export type ToPad = { t: 'joined'; key: string } | { t: 'paw'; paw: Paw } | { t: 'tv'; on: boolean };
export type ToTv =
  | { t: 'room'; key: string }
  | { t: 'qr'; svg: string }
  | { t: 'pad'; on: boolean }
  | ({ t: 'input' } & PadInput);

export const REPEAT_MS = 50;
export const INPUT_TIMEOUT_MS = 250;

/** WebSocket close codes. After any of these the client must not reconnect by itself. */
export const CLOSE = { scanAgain: 4001, replaced: 4002, busy: 4003, badMessage: 4004 } as const;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isSecret = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{22}$/.test(v);

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function asInput(v: unknown): PadInput | undefined {
  if (!isObject(v)) return;
  const { seq, x, act } = v;
  if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0) return;
  if (typeof x !== 'number' || !(x >= -1 && x <= 1) || typeof act !== 'boolean') return;
  if (isKey(v.key)) return {seq,x:0,act:false,key:v.key};
  if (isPainting(v.painting)) return { seq, x: 0, act: false, painting: v.painting };
  if (v.plate === 0 || v.plate === 1 || v.plate === 2) return { seq, x: 0, act: false, plate: v.plate };
  if (isInk(v.ink)) return { seq, x: 0, act: false, ink: v.ink };
  return v.home === true ? { seq, x: 0, act: false, home: true } : { seq, x, act };
}

export function asPadHello(v: unknown): PadHello | undefined {
  if (!isObject(v)) return;
  if (v.t === 'join' && isSecret(v.token)) return { t: 'join', token: v.token };
  if (v.t === 'resume' && isSecret(v.key)) return { t: 'resume', key: v.key };
}

export function asTvHello(v: unknown): TvHello | undefined {
  if (!isObject(v) || v.t !== 'tv') return;
  return isSecret(v.key) ? { t: 'tv', key: v.key } : { t: 'tv' };
}

export function asTvMessage(v: unknown): TvToServer | undefined {
  if (
    isObject(v) &&
    v.t === 'paw' &&
    (isPanel(v.paw) || isPainting(v.paw) ||
      isTray(v.paw) ||
      isInk(v.paw) ||
      v.paw === 'off' ||
      v.paw === 'find' ||
      v.paw === 'again')
  )
    return { t: 'paw', paw: v.paw };
}
