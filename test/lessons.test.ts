import test from 'node:test';
import assert from 'node:assert/strict';
import {Lesson} from '../src/tv/lessons.ts';
import {words} from '../src/tv/words.ts';
import {asInput,asTvMessage} from '../src/shared/protocol.ts';
import {PadGate} from '../src/tv/input.ts';

const silent=()=>{};
test('each spoken prompt accepts every listed variant, including repeated letters',()=>{
  for(const [index,choices] of words.entries())for(const word of choices){
    const game=new Lesson('spell');
    game.word=index;
    game.tick(.3,silent);
    assert.equal(game.panel,'spell:');
    for(const key of word)game.key(key,silent);
    assert.equal(game.phase,'cheer');
    assert.notEqual(new Lesson('spell',index).word,index);
  }
});
test('a mistake preserves the correct prefix without supplying the next letter',()=>{
  const game=new Lesson('spell');
  game.word=0;
  game.tick(.3,silent);
  for(const key of ['M','A','X','check'])game.key(key,silent);
  assert.equal(game.phase,'retry');
  game.tick(2,silent);
  assert.equal(game.typed,'MA');
  game.key('erase',silent);
  assert.equal(game.typed,'M');
});
test('a wrong tap repeats the same phrase and each round adds one beat',()=>{
  const g=new Lesson('echo');
  const first=g.notes.slice();
  function listen(){
    for(let i=0;i<60&&g.phase!=='play';i++)g.tick(.2,silent);
    assert.equal(g.phase,'play');
  }
  g.key('0',silent);
  assert.equal(g.entered,0);
  listen();
  g.key(String((first[0]!+1)%4),silent);
  assert.equal(g.phase,'retry');
  for(let n=2;n<=4;n++){
    listen();
    assert.deepEqual(g.notes.slice(0,2),first);
    assert.equal(g.notes.length,n);
    for(const note of g.notes)g.key(String(note),silent);
    assert.equal(g.phase,'cheer');
    assert.equal(g.tick(2.3,silent),n===4);
  }
});
test('protocol bounds letter input, preserves fast taps and rejects duplicate packets',()=>{
  const gate=new PadGate();
  for(const seq of [1,1,2])gate.receive(asInput({seq,x:0,act:false,key:'M'})!,100);
  assert.deepEqual(gate.keys,['M','M']);
  gate.reset();
  assert.equal(gate.keys.length,0);
  assert.equal(asInput({seq:3,x:0,act:false,key:'XX'})!.key,undefined);
  assert.ok(asTvMessage({t:'paw',paw:'echo:p4'}));
  assert.equal(asTvMessage({t:'paw',paw:'spell:AAAAAAAAA'}),undefined);
});
