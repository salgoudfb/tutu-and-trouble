import { disc, rounded, star, title } from './clearing.ts';
import type { Shop } from './shop.ts';

type C=CanvasRenderingContext2D;
type Pics=HTMLImageElement[];
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const gold='#ffda79';
function sweet(c:C,p:Pics,i:number,x:number,y:number,d:number){
  c.drawImage(p[24]!,360*(i%3),360*Math.floor(i/3),360,360,x-d/2,y-d/2,d,d);
}
function box(c:C,x:number,y:number,w:number,h:number,bg:string){
  c.beginPath();rounded(c,x-w/2,y-h/2,w,h,Math.min(33,h/2));
  c.fillStyle=bg;c.fill();c.strokeStyle=gold;c.lineWidth=5;c.stroke();
}
function controls(g:Shop){
  return g.kind==='ice'?['hear','0','1','2','3','erase','check']:['hear','0','1','2','erase','check'];
}
export function counterHit(g:Shop,x:number,y:number){
  const step=g.kind==='ice'?158:181, mid=(controls(g).length-1)/2;
  const i=Math.round((x-640)/step+mid);
  return Math.abs(y-617)<75&&Math.abs(x-(640+(i-mid)*step))<step*.46?controls(g)[i]??'':'';
}
// Keep only the current customer's pair of sheets resident on the TV.
function portrait(name:string){
  const sheet=new Image();
  sheet.src='/woods/'+name+'.webp';
  return sheet;
}
const names=['pink','mint','violet'] as const;
let pair:{guest:number,waiting:HTMLImageElement,yum:HTMLImageElement}|undefined;
function ice(c:C,g:Shop,p:Pics){
  if(pair?.guest!==g.guest){
    const name=names[g.guest]!;
    pair={guest:g.guest,waiting:portrait(name==='pink'?name:name+'-waiting'),yum:portrait(name+'-yum')};
  }
  const {waiting,yum}=pair;
  const serving=g.phase==='serve';
  // Keep the portrait anchored. The filmed performance supplies all its movement.
  const x=230,y=355;
  c.save();
  c.beginPath();
  c.rect(0,0,1280,508);
  c.clip();
  c.translate(x,y);
  function draw(sheet:HTMLImageElement,n:number){
    const size=sheet.naturalWidth/8;
    c.drawImage(sheet,size*(n%8),size*Math.floor(n/8),size,size,-219,-219,438,438);
  }
  // Lead into each filmed bite just before the cone reaches the mouth.
  const bite=g.guest===1?.93:g.guest===2?1.06:.99;
  if(serving&&g.age>=bite&&yum.complete&&yum.naturalWidth){
    draw(yum,Math.min(47,Math.floor((g.age-bite)*15)));
  }else if(waiting.complete&&waiting.naturalWidth){
    const clock=((g.time-(serving?g.age:0))*12)%68;
    const frame=Math.min(47,Math.floor(clock));
    const neutral=Math.max(serving?clamp(g.age*4):0,clamp((clock-47)/3));
    if(neutral<1)draw(waiting,frame);
    if(neutral>0){c.globalAlpha=neutral;draw(waiting,0);}
  }else c.drawImage(p[23]!,450*g.guest,0,450,450,-219,-219,438,438);
  c.restore();
  c.drawImage(p[21]!,0,571.5,1440,238.5,0,508,1280,212);
  c.save();
  c.translate(x,510);
  c.scale(1,.08);
  const shade=c.createRadialGradient(0,0,0,0,0,164);
  shade.addColorStop(0,'#742b3666');shade.addColorStop(1,'#742b3600');
  c.fillStyle=shade;c.fillRect(-165,-165,330,330);
  c.restore();
  const mouthX=x+[16,9,-7][g.guest]!;
  const mouthY=y+54;
  // A thought bubble and the finished cone read in the same bottom-to-top order.
  for(const [a,b,r] of [[359,202,9],[389,177,14],[424,144,20]] as const)disc(c,a,b,r,'#fff8df');
  box(c,545,222,193,371,'#fff9e9');
  sweet(c,p,3,545,337,121);
  if(g.preview||serving){
    const tall=g.order.length===5;
    g.order.forEach((v,i)=>sweet(c,p,v===3?4:v,545,266-i*(tall?47:57),v===3?66:tall?84:98));
  }else{
    title(c,'?',545,194,110);
  }
  const wobble=g.phase==='retry'?11*Math.sin(32*g.age):0;
  const flight=serving?clamp((g.age-.4)/.7):0;
  const eat=serving?clamp((g.age-1.08)/.38):0;
  c.save();
  c.translate(909+wobble+(mouthX-909)*flight,427+(mouthY-427)*flight-126*Math.sin(Math.PI*flight));
  const scale=(1-.66*flight)*(1-eat);
  c.scale(scale,scale);
  c.rotate(-.43*flight);
  sweet(c,p,3,0,0,197);
  g.stack.forEach((v,i)=>{
    const fall=i===g.stack.length-1?g.drop/.27:0;
    const tall=g.stack.length>=4;
    sweet(c,p,v===3?4:v,0,-115-(tall?61:82)*i-(i===4?12:48)*fall*fall,v===3?88:tall?132:157);
  });
  c.restore();
  if(eat>0&&g.age<2.8){
    if(eat<1)for(let i=0;i<8;i++){
      const a=i*Math.PI/4, r=55+80*eat;
      star(c,mouthX+r*Math.cos(a),mouthY+r*Math.sin(a),7);
    }
    for(let i=0;i<3;i++){
      const u=clamp((g.age-1.38-i*.17)/.84);
      if(!u||u===1)continue;
      c.save();c.translate(x+147+i*18+10*Math.sin(6*u),y-62-121*u);
      const size=Math.sin(Math.PI*u)*(.75+i*.14);
      c.scale(size,size);c.rotate(.19);
      const heart=new Path2D('M0 16 C-38 -8 -10 -27 0 -12 C10 -27 38 -8 0 16Z');
      c.lineWidth=4;c.strokeStyle='#fff4c6';c.stroke(heart);c.fillStyle='#ed4671';c.fill(heart);c.restore();
    }
  }
}
function goldLine(c:C,points:number[][],width:number){
  c.beginPath();for(const point of points)c.lineTo(point[0]!,point[1]!);
  c.lineWidth=width+4;c.strokeStyle='#723217';c.stroke();
  c.lineWidth=width;c.strokeStyle=gold;c.stroke();
}
function balance(c:C,g:Shop,p:Pics){
  const beam=c.createLinearGradient(596,0,684,0);
  ['#733515','#ffd671','#fff0ad','#ae551f','#f3ab43'].forEach((col,i)=>beam.addColorStop(i/4,col));
  c.fillStyle=beam;
  c.beginPath();c.moveTo(604,478);c.lineTo(629,154);c.lineTo(651,154);c.lineTo(676,478);c.fill();
  c.beginPath();c.ellipse(640,479,114,24,0,0,7);c.fill();
  const dx=311*Math.cos(g.angle),dy=311*Math.sin(g.angle);
  goldLine(c,[[640-dx,187-dy],[640,187],[640+dx,187+dy]],14);
  disc(c,640,187,38,gold);disc(c,640,187,31,'#64321c');star(c,640,187,21);
  const wobble=g.phase==='retry'?5*Math.sin(33*g.age):0;
  for(const side of [-1,1]){
    const x=640+side*dx+(side===1?wobble:0), y=187+side*dy;
    const count=side<0?g.goal:g.weight;
    goldLine(c,[[x-153,y+203],[x,y],[x+153,y+203]],4);
    disc(c,x,y,15,gold);
    box(c,x,y-54,93,66,side<0?'#693453':'#105960');title(c,String(count),x,y-38,44);
    const tray=c.createLinearGradient(0,y+198,0,y+245);
    tray.addColorStop(0,'#ffec99');tray.addColorStop(.4,'#b76016');tray.addColorStop(1,'#ffce4d');
    c.fillStyle=tray;c.beginPath();c.moveTo(x-159,y+200);
    c.bezierCurveTo(x-139,y+266,x+139,y+266,x+159,y+200);c.fill();
    goldLine(c,[[x-161,y+201],[x+161,y+201]],7);
    for(let i=0;i<count;i++){
      const row=Math.floor(i/5), columns=Math.min(5,count-row*5);
      const fall=side>0&&i>=count-(g.stack[g.stack.length-1]??0)-1?g.drop/.27:0;
      sweet(c,p,5,x+(i%5-(columns-1)/2)*51,y+176-row*47-65*fall*fall,62);
    }
  }
  box(c,640,341,93,86,g.phase==='serve'?'#08725a':'#693453');
  title(c,g.weight===g.goal?'=':g.weight<g.goal?'>':'<',640,365,60);
}
export function counter(c:C,g:Shop,p:Pics){
  c.save();c.scale(c.canvas.width/1280,c.canvas.height/720);
  const cold=g.kind==='ice';
  c.drawImage(p[cold?21:22]!,0,0,1280,720);
  if(cold)ice(c,g,p);else balance(c,g,p);
  box(c,cold?208:640,62,272,62,'#43243ae8');
  for(let i=0;i<5;i++){
    const x=(cold?208:640)+(i-2)*49;
    if(i<g.round+Number(g.phase==='serve'))star(c,x,62,17);
    else disc(c,x,62,9,'#ffeabd85');
  }
  controls(g).forEach((key,i)=>{
    const x=640+(i-(cold?3:2.5))*(cold?158:181);
    const item=/^[0-3]$/.test(key);
    box(c,x,617,cold?144:159,133,item?'#fff5d8':key==='check'?'#197566':'#532b50');
    if(item){
      const n=Number(key);
      if(cold)sweet(c,p,n===3?4:n,x,617,113);
      else{
        for(let j=0;j<=n;j++)sweet(c,p,5,x+(j-n/2)*45,599,55);
        c.shadowBlur=0;c.fillStyle='#55271b';c.font='bold 36px sans-serif';c.textAlign='center';c.fillText('+'+(n+1),x,663);
      }
    }else{
      c.save();c.translate(x,617);c.strokeStyle='#fff7d6';c.lineWidth=8;c.lineJoin=c.lineCap='round';
      c.stroke(new Path2D(key==='hear'?'M24 -13 A28 28 0 1 0 28 2 M24 -32 V-11 H2':
        key==='erase'?'M-33 0 L-12 -22 H31 V22 H-12 Z M-2 -9 L16 9 M-2 9 L16 -9':'M-29 1 L-9 22 L30 -24'));
      c.restore();
    }
  });
  if(g.phase==='serve'&&(!cold||g.age<2.65))for(let i=0;i<28;i++)star(c,33+i*45,720-(g.age*363+i*97)%720,6+i%6);
  c.restore();
}
