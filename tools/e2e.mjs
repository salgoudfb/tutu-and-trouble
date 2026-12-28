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
    await until(i=>window.tutu.paths.location===['apples','tree','door','pattern','pairs','butterfly'][i],index);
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
    await finish(controller);
    step('random target with grouped apples');
  }
  await tv.keyboard.press('Shift');
  await until(()=>window.tutu.paths?.location==='islands');
  await shot('islands');
  await tap(pad,'#right');
  await tap(pad,'#paw');
  await until(()=>!!window.tutu.cake);
  const dishes=pad.page.locator('#plates button');
  await dishes.first().waitFor({state:'visible'});
  const firstOrder=await tv.evaluate(()=>window.tutu.cake.first);
  for(let n=0;n<3;n++){
    await until(n=>window.tutu.cake.round===n&&window.tutu.cake.phase==='pick',n);
    if(n===1){
      await pad.page.reload();
      await pad.page.waitForSelector('#cover',{state:'hidden'});
      await dishes.first().waitFor({state:'visible'});
    }
    await tv.waitForTimeout(360);
    await shot('cake'+n);
    await pad.page.screenshot({path:'shots/tray'+n+'.png'});
    const {plates,answer}=await tv.evaluate(()=>({plates:window.tutu.cake.plates,answer:window.tutu.cake.answer}));
    const read=()=>dishes.evaluateAll(ds=>ds.map(d=>Array.from(d.children,x=>parseFloat(x.style.backgroundPosition)/50).join('')));
    assert.deepEqual(await read(),plates);
    if(!n){
      await tap(pad,'#plates button:nth-child('+((answer+1)%3+1)+')');
      await until(()=>window.tutu.cake.phase==='oops');
      await until(()=>window.tutu.cake.phase==='pick');
      assert.deepEqual(await read(),plates);
      await tv.waitForTimeout(150);
    }
    await tap(pad,'#plates button:nth-child('+(answer+1)+')');
    await until(()=>window.tutu.cake.phase==='serve');
  }
  await until(()=>window.tutu.cake.elapsed>1.18);
  await shot('party');
  await until(()=>window.tutu.paths.finished);
  await tv.waitForTimeout(350);
  await tap(pad,'#paw');
  await until(old=>window.tutu.cake?.first && window.tutu.cake.first!==old,firstOrder);
  await tap(pad,'#home');
  await until(()=>window.tutu.paths.location==='islands');
  await tap(pad,'#left');
  await tap(pad,'#paw');
  await until(()=>window.tutu.paths.location==='map');
  step('bakery, wrong plate, phone reload, party, replay and return to woods');
  await shot('paths');
  await visit(pad,5);
  const paint=pad.page.locator('#paint');
  await paint.waitFor({state:'visible'});
  const brush=await pad.context.newCDPSession(pad.page);
  async function stroke(points){
    const rect=await paint.boundingBox();
    for(const [i,[x,y]] of points.entries()){
      await brush.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:rect.x+x*rect.width/620,y:rect.y+y*rect.height/540,id:7}]});
    }
    await brush.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await tv.waitForTimeout(230);
  }
  await stroke([[572,488]]);
  assert.equal(await tv.evaluate(()=>window.tutu.wings.flying),false);
  await stroke([[113,488]]);
  await stroke([[130,95],[183,129],[219,187]]);
  await until(()=>window.tutu.wings.painted);
  const design=await tv.evaluate(()=>window.tutu.wings.code);
  await stroke([[433,116],[400,125]]);
  await stroke([[503,488]]);
  await until(d=>window.tutu.wings.code===d,design);
  await pad.page.reload();await paint.waitFor({state:'visible'});
  await stroke([[308,488]]);
  await stroke([[379,300],[418,329],[432,284]]);
  await until(()=>window.tutu.wings.pixels.includes(5));
  assert.ok(await tv.evaluate(()=>window.tutu.wings.pixels.includes(2)));
  await pad.page.screenshot({path:'shots/easel.png'});
  await stroke([[572,488]]);
  await until(()=>window.tutu.wings?.flight>5.3);
  await shot('perch');
  await finish(pad);
  assert.ok(await tv.evaluate(()=>window.tutu.paths.stars.has('butterfly')&&!window.tutu.wings));
  step('paint wings, undo, resume, launch and land');
  await visit(pad,2);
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
  async function finish(controller){
    await until(()=>window.tutu.paths.finished);
    await tv.waitForTimeout(360);
    await tap(controller,'#right');
    await tap(controller,'#paw');
    await until(()=>window.tutu.paths.location==='map');
  }
  await shot('again');
  await tv.waitForTimeout(300);
  await tap(pad,'#paw');
  await until(()=>!window.tutu.paths.finished && window.tutu.trace.letter!=='A');
  await tap(pad,'#home');
  await collect(pad);
  await visit(pad,3);
  const before=await tv.evaluate(()=>window.tutu.puzzle.row);
  await pad.context.close();
  const second = await scan();
  assert.notEqual(second, first);
  await tv.screenshot({ path: 'shots/4-rejoin.png' });
  assert.deepEqual(await tv.evaluate(()=>window.tutu.puzzle.row),before);
  const pad2 = await phone(second, { width: 390, height: 844 });
  await pad2.page.waitForSelector('#cover', { state: 'hidden' });
  step('a lost pad brings a new code and the scene stays put');

  await pad2.page.reload();
  await pad2.page.waitForSelector('#cover', { state: 'hidden' });
  step('reloading the pad resumes without scanning');

  async function pick(index){
    const diff=index-await tv.evaluate(()=>window.tutu.puzzle.cursor);
    for(let i=0;i<Math.abs(diff);i++)await tap(pad2,diff<0?'#left':'#right');
    await tap(pad2,'#paw');
  }
  await shot('pattern');
  await pick(await tv.evaluate(()=>(window.tutu.puzzle.answer+1)%3));
  await until(()=>window.tutu.puzzle.ready);
  assert.ok(await tv.evaluate(()=>window.tutu.puzzle.round===0 && window.tutu.puzzle.cursor!==window.tutu.puzzle.answer));
  await shot('pattern-retry');
  for(let i=0;i<3;i++){
    await until(n=>window.tutu.puzzle.round===n&&window.tutu.puzzle.ready,i);
    await pick(await tv.evaluate(()=>window.tutu.puzzle.answer));
  }
  await finish(pad2);
  await visit(pad2,4);
  const cards=await tv.evaluate(()=>window.tutu.puzzle.cards);
  await until(()=>window.tutu.puzzle.ready);
  await pick(0);
  await pick(cards.findIndex(x=>x!==cards[0]));
  await until(()=>window.tutu.puzzle.ready);
  for(const x of new Set(cards)){
    await until(()=>window.tutu.puzzle.ready);
    await pick(cards.indexOf(x));
    await shot('pairs');
    await pick(cards.lastIndexOf(x));
  }
  await finish(pad2);
  step('patterns and memory with mistakes');
  await visit(pad2,1);
  for(let n=0;n<3;n++){
    await until(n=>window.tutu.tree.ready&&window.tutu.tree.round===n,n);
    assert.equal(await tv.evaluate(()=>window.tutu.tree.choice),-1);
    if(!n){
      await shot('oak');
      await tap(pad2,await tv.evaluate(()=>window.tutu.tree.target.goal===0)?'#right':'#left');
      await tap(pad2,'#paw');
      await until(()=>window.tutu.tree.ready && window.tutu.tree.choice===-1);
      await shot('oak-retry');
    }
    await tap(pad2,"#left");
    const diff=await tv.evaluate(()=>window.tutu.tree.target.goal-window.tutu.tree.choice);
    for(let i=0;i<Math.abs(diff);i++)await tap(pad2,diff<0?'#left':'#right');
    assert.ok(await tv.evaluate(()=>window.tutu.tree.correct));
    await tap(pad2,'#paw');
  }
  await finish(pad2);
  assert.equal(await tv.evaluate(()=>window.tutu.paths.stars.size),7);
  await shot('stars');
  step('seven games completed including sneeze and retry');
  await tv.reload();
  await until(()=>window.tutu?.paths?.stars.size===7);
  await pad2.page.waitForSelector('#cover',{state:'hidden'});
  await tap(pad2,'#paw');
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
