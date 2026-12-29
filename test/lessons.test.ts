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
test('a wrong tap repeats the same phrase and ten levels grow from two to six beats',()=>{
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
  for(let n=0;n<10;n++){
    listen();
    if(n===0)assert.deepEqual(g.notes,first);
    assert.equal(g.notes.length,2+Math.floor(n/2));
    for(const note of g.notes)g.key(String(note),silent);
    assert.equal(g.phase,'cheer');
    assert.equal(g.tick(2.3,silent),n===9);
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

test('spelling celebrates five different words before the replay menu',()=>{
  for(let run=0;run<50;run++){
    const game=new Lesson('spell');
    game.tick(.3,silent);
    const seen=new Set<number>();
    for(let i=0;i<5;i++){
      assert.equal(game.round,i);
      assert.equal(game.typed,'');
      seen.add(game.word);
      for(const key of words[game.word]![0]!)game.key(key,silent);
      assert.equal(game.tick(2.3,silent),i===4);
    }
    assert.equal(seen.size,5);
  }
});
