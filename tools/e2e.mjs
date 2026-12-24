/**
 * Plays the encounter in two real browsers: a 1920 x 1080 TV and a touch phone that reads the QR code from a TV screenshot.
 * Needs Playwright with Chromium installed on the machine. Screenshots go to shots/.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const jsQR = require('jsqr');
const PORT = 8791;
const base = `http://127.0.0.1:${PORT}`;
mkdirSync('shots', { recursive: true });

const server = spawn('node', ['dist/server.cjs'], { env: { ...process.env, PORT: String(PORT), PUBLIC_ORIGIN: base }, stdio: ['ignore', 'pipe', 'inherit'] });
let logs = '';
server.stdout.on('data', (d) => { logs += d; });
const browser = await chromium.launch();
const errors = [];
const watch = (page, name) => {
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
};
const step = (text) => console.log(`ok  ${text}`);

try {
  for (let i = 0; i < 50 && !logs; i++) await new Promise((r) => setTimeout(r, 100));
  const res = process.argv.includes('--720') ? '&res=720' : '';
  const tvContext = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const tv = await tvContext.newPage();
  watch(tv, 'tv');
  await tv.goto(`${base}/tv?stats${res}`);
  const world = () => tv.evaluate(() => ({ ...window.tutu, paw: window.tutu.paw }));
  const until = async (fn, arg) => {
    const deadline = Date.now()+60000;
    while (!(await tv.evaluate(fn, arg))) {
      if (Date.now()>deadline) throw Error('Timed out waiting for '+fn);
      await tv.waitForTimeout(35);
    }
  };

  const scan = async () => {
    await tv.waitForSelector('#join:not([hidden])');
    await tv.waitForTimeout(300);
    const shot = (await tv.locator('#code').screenshot()).toString('base64');
    const image = await tv.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d');
      c.drawImage(img, 0, 0);
      return { w: img.width, h: img.height, d: Array.from(c.getImageData(0, 0, img.width, img.height).data) };
    }, shot);
    const found = jsQR(new Uint8ClampedArray(image.d), image.w, image.h);
    assert.ok(found, 'QR code readable from the TV screenshot');
    return found.data;
  };

  const phone = async (url, viewport = { width: 844, height: 390 }) => {
    const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    watch(page, 'pad');
    await page.goto(url);
    const cdp = await context.newCDPSession(page);
    const points = new Map();
    const touch = async (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...points].map(([id, p]) => ({ id, ...p })) });
    const centre = async (sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    return {
      page, context,
      down: async (id, sel) => { points.set(id, await centre(sel)); await touch('touchStart'); },
      move: async (id, sel) => { points.set(id, await centre(sel)); await touch('touchMove'); },
      up: async (id) => { points.delete(id); await touch('touchEnd'); },
      cancel: async () => { points.clear(); await touch('touchCancel'); },
    };
  };

  const first = await scan();
  assert.ok(first.startsWith(`${base}/pad#`));
  await tv.waitForTimeout(700);
  await tv.screenshot({ path: 'shots/1-join.png' });
  const pad = await phone(first);
  await pad.page.waitForSelector('#cover', { state: 'hidden' });
  await tv.waitForSelector('#join', { state: 'hidden' });
  assert.equal(new URL(pad.page.url()).hash, '');
  step('phone pairs from the QR code on the TV');

  const late = await phone(first);
  await late.page.waitForSelector('#cover[data-show=scan]');
  await late.page.screenshot({ path: 'shots/pad-scan-again.png' });
  await late.context.close();
  step('the same code does not work twice');

  async function tap(p,id){
    await p.down(2,id);
    await tv.waitForTimeout(140);
    await p.up(2);
    await tv.waitForTimeout(140);
  }
  async function visit(p,index){
    await until(()=>window.tutu.paths?.location==='map');
    const start=await tv.evaluate(()=>window.tutu.paths.selected);
    for(let i=0;i<Math.abs(index-start);i++)await tap(p,index<start?'#left':'#right');
    assert.equal(await tv.evaluate(()=>window.tutu.paths.selected),index);
    await tap(p,'#paw');
    await until(i=>window.tutu.paths.location===['apples','tree','bridge','door'][i],index);
  }
  const shot=path=>tv.screenshot({path:'shots/'+path+'.png',style:'#stats,#sound{display:none!important}'});
  async function collect(controller) {
    await visit(controller,0);
    await until(()=>window.tutu.apples.count===1);
    await tv.waitForTimeout(1100);
    await tv.screenshot({path:'shots/apples.png',style:'#stats,#sound{display:none!important}'});
    while(await tv.evaluate(()=>window.tutu.apples.phase==='catch')){
      const {x,basket,count:n}= (await world()).apples;
      if(await tv.evaluate(()=>window.tutu.apples.final)){
        await tv.waitForTimeout(2100);await shot('choice');
      }
      await controller.down(4,x>basket?'#right':'#left');
      await until(n=>window.tutu.apples.count>n || Math.abs(window.tutu.apples.x-window.tutu.apples.basket)<65,n);
      await controller.up(4);
      await until(n=>window.tutu.apples.count>n,n);
    }
    await until(()=>window.tutu.paths.stars.has('apples')&&window.tutu.paths.location==='map');
    step('random target with grouped apples');
  }
  await tv.keyboard.press('Shift');
  await shot('paths');
  await visit(pad,3);
  const canvas=pad.page.locator('#trace');
  await canvas.waitFor({state:'visible'});
  await shot('door');
  const box=await canvas.boundingBox();
  const finger=await pad.context.newCDPSession(pad.page);
  for(const path of [[[70,338],[200,62],[330,338]],[[123,227],[277,227]]]){
    for(const [i,[x,y]] of path.entries()){
      await finger.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:box.x+x*box.width/400,y:box.y+y*box.height/400,id:3}]});
      await tv.waitForTimeout(150);
    }
    await finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    if(path.length===3){
      await until(()=>window.tutu.trace.beads.some(b=>b.lit));
      assert.equal(await tv.evaluate(()=>window.tutu.trace.done),false);
      await pad.page.reload();await canvas.waitFor({state:'visible'});
    }
  }
  await until(()=>window.tutu.trace.celebration>1);
  await shot('magic');
  await until(()=>window.tutu.paths.stars.has('door'));
  step('touch letter, resume halfway and open the magic door');
  await collect(pad);
  await visit(pad,2);
  await pad.down(4,'#left');
  await until(()=>window.tutu.x<300);
  await pad.up(4);
  await tv.waitForTimeout(350);
  let before = (await world()).x;
  await pad.down(1, '#right');
  await tv.waitForTimeout(900);
  assert.ok((await world()).x > before + 80);
  const walkingShot = tv.screenshot({ path: 'shots/2-walk.png' });
  await pad.move(1, '#left');
  await tv.waitForTimeout(500);
  assert.equal((await world()).facing, -1);
  await pad.down(2, '#right');
  await tv.waitForTimeout(400);
  assert.equal((await world()).facing, 1);
  await pad.down(3, '#paw');
  await until(() => window.tutu.hop > 0 && window.tutu.speed > 0);
  await pad.cancel();
  await walkingShot;
  await tv.waitForTimeout(400);
  assert.equal((await world()).speed, 0);
  step('hold, slide, reverse, two fingers with the paw, and cancelled touches');

  await pad.down(1, '#right');
  await tv.waitForTimeout(300);
  await pad.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await tv.waitForTimeout(400);
  assert.equal((await world()).speed, 0);
  await pad.up(1);
  step('losing focus stops Tutu');

  // Freeze the page mid-press: no release is sent, so only the TV's own timeout can stop her.
  await pad.down(1, '#right');
  await tv.waitForTimeout(400);
  assert.ok((await world()).speed > 0);
  const debug = await pad.context.newCDPSession(pad.page);
  await debug.send('Debugger.enable');
  await debug.send('Debugger.pause');
  void pad.page.evaluate(() => 0).catch(() => {});
  await tv.waitForTimeout(700);
  assert.equal((await world()).speed, 0);
  await debug.send('Debugger.resume').catch(() => {});
  await debug.send('Debugger.disable');
  await tv.waitForTimeout(300);
  await pad.up(1);
  await tv.waitForTimeout(400);
  step('a silent pad stops Tutu');

  await pad.down(1, '#right');
  await until(() => window.tutu.x > 1900);
  await tv.screenshot({ path: 'shots/3-bridge.png' });
  before = (await world()).x;
  await pad.context.close();
  const second = await scan();
  assert.notEqual(second, first);
  await tv.screenshot({ path: 'shots/4-rejoin.png' });
  assert.ok((await world()).x >= before);
  const pad2 = await phone(second, { width: 390, height: 844 });
  await pad2.page.waitForSelector('#cover', { state: 'hidden' });
  step('a lost pad brings a new code and the scene stays put');

  await pad2.page.reload();
  await pad2.page.waitForSelector('#cover', { state: 'hidden' });
  step('reloading the pad resumes without scanning');

  for (let round = 0; round < 2; round++) {
    if(round)await visit(pad2,2);
    const index=await tv.evaluate(()=>window.tutu.hide);
    const go=async goal=>{
      for(let attempt=0;attempt<3;attempt++){
      if(await tv.evaluate(x=>Math.abs(window.tutu.x-x)<310,goal))break;
      const dir=await tv.evaluate(x=>Math.sign(x-window.tutu.x),goal);
      if(dir){
        await pad2.down(1,dir===1?'#right':'#left');
        await until(([x,d])=>(x-window.tutu.x)*d<130,[goal,dir]);
        await pad2.up(1);await tv.waitForTimeout(320);
      }
      }
      const position=await tv.evaluate(()=>[window.tutu.paw,window.tutu.x,window.tutu.spot,window.tutu.paths.location,window.tutu.stage]);
      assert.equal(position[0],'find',JSON.stringify({goal,position}));
      await tap(pad2,'#paw');
    };
    if(!round){
      await shot('search');
      await go(index===0?2200:1000);
      assert.equal(await tv.evaluate(()=>window.tutu.inspected.size),1);
    }
    await go([1000,2200,3170][index]);
    await until(() => window.tutu.stage === 'found' && window.tutu.stageTime > 1.1);
    if (!round) await tv.screenshot({ path: 'shots/6-reveal.png' });
    await until(()=>window.tutu.paths.location==='map'&&window.tutu.paths.stars.has('bridge'));
  }
  step('crossing, reveal and replay, twice');
  await visit(pad2,1);
  for(let n=0;n<3;n++){
    await until(n=>window.tutu.tree.ready&&window.tutu.tree.round===n,n);
    await pad2.page.waitForSelector('#paw.lit');
    if(!n){
      await shot('oak');
      if(await tv.evaluate(()=>window.tutu.tree.correct))await tap(pad2,'#left');
      await tap(pad2,'#paw');
      await until(()=>window.tutu.tree.hint&&window.tutu.tree.ready);
    }
    const diff=await tv.evaluate(()=>window.tutu.tree.target.goal-window.tutu.tree.choice);
    for(let i=0;i<Math.abs(diff);i++)await tap(pad2,diff<0?'#left':'#right');
    assert.ok(await tv.evaluate(()=>window.tutu.tree.correct));
    await tap(pad2,'#paw');
  }
  await until(()=>window.tutu.paths.location==='map'&&window.tutu.paths.stars.size===4);
  await shot('stars');
  step('four paths completed including sneeze and retry');
  await tv.reload();
  await until(()=>window.tutu?.paths?.stars.size===4);
  await pad2.page.waitForSelector('#cover',{state:'hidden'});
  await visit(pad2,0);
  await tap(pad2,'#home');
  await until(()=>window.tutu.paths.location==='map');
  step('saved stars, replay, home and pad survive TV reload');
  await tv.bringToFront();
  await tv.keyboard.down('ArrowRight');
  await until(()=>window.tutu.paths.selected===1);
  await tv.keyboard.up('ArrowRight');
  step('desktop arrows work on the TV page');

  await tv.setViewportSize({ width: 1000, height: 900 });
  await pad2.context.close();
  await tv.waitForSelector('#join:not([hidden])');
  await tv.waitForTimeout(400);
  await tv.screenshot({ path: 'shots/8-letterbox.png' });
  const token = (u) => u.split('#')[1];
  assert.ok(!logs.includes(token(first)) && !logs.includes(token(second)));
  step('no token in the server log');
  assert.deepEqual(errors, []);
  step('no page errors');
  console.log(await tv.locator('#stats').textContent());
} catch (error) {
  console.error(logs, errors);
  throw error;
} finally {
  await browser.close();
  server.kill();
}
