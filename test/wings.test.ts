import test from 'node:test';
import assert from 'node:assert/strict';
import { Wings, isPainting } from '../src/shared/wings.ts';
import { asInput, asTvMessage } from '../src/shared/protocol.ts';
test('each colour and mirrored stroke survives the controller round trip', () => {
  const g = new Wings();
  for (let i = 1; i <= 7; i++) {
    g.colour = i;
    g.dab(i * 25, -88);
  }
  const other = new Wings();
  other.receive(g.code);
  assert.deepEqual(other.pixels, g.pixels);
  for (let i = 1; i <= 7; i++) assert.ok(other.pixels.includes(i));
  other.colour = 2;
  g.colour = 2;
  other.dab(-74, 101);
  g.dab(74, 101);
  assert.equal(g.code, other.code);
});
test('undo restores the previous painting and a launched butterfly cannot be repainted', () => {
  const g = new Wings();
  g.launch();
  assert.ok(!g.flying);
  g.begin();
  g.dab(160, -100);
  const design = g.code;
  g.begin();
  g.colour = 4;
  g.dab(145, -80);
  g.undo();
  assert.equal(g.code, design);
  g.launch();
  assert.ok(g.flying);
  const end = g.code;
  g.undo();
  g.receive(new Wings().code);
  g.dab(20, 0);
  assert.equal(g.code, end);
});
test('only a fixed size palette crosses the wire', () => {
  const code = new Wings().code;
  assert.ok(asTvMessage({ t: 'paw', paw: code }));
  const input = { seq: Number.MAX_SAFE_INTEGER, x: 0, act: false, painting: code };
  assert.ok(JSON.stringify({ t: 'input', ...input }).length < 2048);
  assert.equal(asInput(input)?.painting, code);
  for (const bad of [code + 'a', code.slice(1), code.replace('0', '9'), code.slice(0, -1) + '!']) {
    assert.ok(!isPainting(bad));
    assert.equal(asInput({ ...input, painting: bad })?.painting, undefined);
  }
});
