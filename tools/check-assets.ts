import { CLIPS, inspectClip } from '../src/server/clips.ts';

let bad = false;
for (const name of CLIPS) {
  const { frames, problems } = inspectClip('assets', name);
  console.log(`${name}: ${frames ? `${frames} frames` : 'none yet, the placeholder is used'}`);
  for (const problem of problems) { bad = true; console.log(`  ${problem}`); }
}
process.exitCode = bad ? 1 : 0;
