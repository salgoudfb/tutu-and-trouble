import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const CLIPS = ['idle', 'walk'] as const;
export type ClipName = (typeof CLIPS)[number];
export interface Clip { frames: number; problems: string[] }

/** Checks one folder of frames against docs/first-playable.md: 000.png onward, 512 x 512, with transparency. */
export function inspectClip(root: string, name: ClipName): Clip {
  const dir = join(root, 'tutu', name);
  let files: string[];
  try { files = readdirSync(dir).filter((f) => f.endsWith('.png')).sort(); } catch { files = []; }
  const problems: string[] = [];
  files.forEach((file, i) => {
    const expected = `${String(i).padStart(3, '0')}.png`;
    if (file !== expected) problems.push(`${file}: expected ${expected}`);
    const png = readFileSync(join(dir, file));
    if (png.length < 33 || png.readUInt32BE(0) !== 0x89504e47) { problems.push(`${file}: not a PNG`); return; }
    const [w, h, colour] = [png.readUInt32BE(16), png.readUInt32BE(20), png[25]];
    if (w !== 512 || h !== 512) problems.push(`${file}: ${w} x ${h}, expected 512 x 512`);
    if (colour !== 6 && colour !== 4) problems.push(`${file}: no alpha channel`);
  });
  return { frames: files.length, problems };
}

/** Frame counts for the TV. A clip that is missing or breaks the format counts as 0 and the placeholder is used. */
export function manifest(root: string): Record<ClipName, number> {
  const count = (name: ClipName) => {
    const clip = inspectClip(root, name);
    return clip.problems.length ? 0 : clip.frames;
  };
  return { idle: count('idle'), walk: count('walk') };
}
