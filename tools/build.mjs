import { build } from 'esbuild';
import { cp, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await cp('public', 'dist/public', { recursive: true });
const common = { bundle: true, minify: true, logLevel: 'warning' };
// chrome80 covers the older WebViews still found on Android TV boxes.
await build({ ...common, entryPoints: { tv: 'src/tv/main.ts', pad: 'src/pad/main.ts' }, outdir: 'dist/public', format: 'iife', target: ['chrome80', 'safari14'], supported: { destructuring: true } });
// Self-contained, so the container image needs no node_modules.
await build({ ...common, minify: false, entryPoints: ['src/server/main.ts'], outfile: 'dist/server.cjs', platform: 'node', target: 'node22', format: 'cjs' });
console.log('Built dist/');
