import test from 'node:test';
import assert from 'node:assert/strict';
import { jumpPose } from '../src/tv/tutu.ts';
test('grounded anticipation, tuck at the apex, reach down and absorb the landing', () => {
  assert.deepEqual(
    [-0.1, 0.1, 0.2, 0.47, 0.74, 0.8, 1].map((t) => jumpPose(t).frame),
    [-1, 0, 1, 2, 3, 0, -1],
  );
  assert.equal(jumpPose(0.47).lift, 1);
  assert.equal(jumpPose(0.1).lift, 0);
  assert.equal(jumpPose(0.8).lift, 0);
});
