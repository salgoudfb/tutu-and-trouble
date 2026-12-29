import test from 'node:test';
import assert from 'node:assert/strict';
import {Shop} from '../src/tv/shop.ts';
import {Paths,stops,desserts} from '../src/tv/paths.ts';
import {isPanel} from '../src/shared/keys.ts';
const quiet=()=>{};
test('five ice orders: an incorrect scoop leaves the valid prefix and no hint',()=>{
 for(let run=0;run<50;run++){
  const g=new Shop('ice');
  for(let n=0;n<5;n++){
    assert.equal(g.round,n);
    assert.ok(g.script.every(i=>i>=4&&i<16));
    const prefix=g.order.slice(0,-1);
    for(const i of prefix)g.key(String(i),quiet);
    assert.equal(g.preview,n===0);
    g.key("hear",quiet);
    assert.ok(g.preview);
    g.key(String((g.order[g.order.length-1]!+1)%4),quiet);
    assert.equal(g.phase,'pick');
    g.key('check',quiet);
    assert.equal(g.phase,'retry');
    g.tick(.9,quiet);
    assert.deepEqual(g.stack,prefix);
    g.key(String(g.order[g.order.length-1]),quiet);
    assert.equal(g.phase,'pick');
    assert.ok(isPanel(g.panel));
    g.key('check',quiet);
    assert.equal(g.phase,'serve');
    assert.ok(isPanel(g.panel));
    assert.equal(g.tick(3,quiet),false);
    assert.equal(g.tick(1.4,quiet),n===4);
  }
 }
});
test('all scale targets accept different combinations and support undo after overshooting',()=>{
 for(const size of [1,2,3]){
  const g=new Shop('balance');
  for(let n=0;n<5;n++){
    for(let i=0;i<g.goal-1;i++)g.key('0',quiet);
    g.key('2',quiet);
    assert.equal(g.phase,'retry');
    g.tick(1.7,quiet);
    assert.ok(g.angle>0);
    const before=g.weight;g.key("2",quiet);assert.equal(g.weight,before);
    while(g.stack.length)g.key('erase',quiet);
    while(g.weight<g.goal)g.key(String(Math.min(size,g.goal-g.weight)-1),quiet);
    assert.equal(g.phase,'serve');
    assert.equal(g.tick(3,quiet),n===4);
    assert.ok(isPanel(g.panel));
  }
 }
});
test('old stars survive both maps, including both moved games',()=>{
 const p=new Paths('pairs,pattern,cake,spell');
 assert.equal(new Set([...stops,...desserts]).size,11);
 assert.equal(p.stars.size,4);
 for(const island of [1,0,1]){
  p.island=island;p.openMap();
  for(let i=0;i<p.routes.length;i++){
    p.selected=i;
    p.choose(.1,0,true);p.choose(1,0,false);
    assert.equal(p.location,p.routes[i]);
    p.back(0,false);
    assert.equal(p.location,'map');
  }
  p.back(0,false);assert.equal(p.location,'islands');
 }
});
test('a finished cone waits for service, allows undo and only takes a cherry on top',()=>{
  const g=new Shop('ice');
  g.key('3',quiet);
  assert.deepEqual(g.stack,[]);
  for(const n of g.order)g.key(String(n),quiet);
  g.tick(30,quiet);
  assert.equal(g.phase,'pick');
  g.key('3',quiet);
  g.key('0',quiet);
  assert.deepEqual(g.stack,[...g.order,3]);
  g.key('erase',quiet);
  g.key('check',quiet);
  assert.equal(g.phase,'serve');
  assert.ok(isPanel('ice:p01203'));
  assert.ok(!isPanel('ice:p01230'));
});
