import {alphabetRows,colours} from '../shared/keys.ts';
import {disc,rounded,star,title} from './clearing.ts';
import {tutu} from './tutu.ts';
import type {Lesson} from './lessons.ts';

type C=CanvasRenderingContext2D;
function button(c:C,x:number,y:number,w:number,h:number,bg:string){
  c.beginPath();rounded(c,x-w/2,y-h/2,w,h,Math.min(20,h/3));
  c.fillStyle=bg;c.fill();c.strokeStyle='#ffe2a2';c.lineWidth=3;c.stroke();
}
function keyboard(draw:(s:string,x:number,y:number,w:number)=>void){
  alphabetRows.forEach((row,i)=>[...row].forEach((letter,j)=>draw(letter,640+(j-(row.length-1)/2)*87,355+86*i,81)));
  draw('hear',396,622,185);draw('erase',640,622,185);draw('check',884,622,185);
}
export function lessonHit(g:Lesson,x:number,y:number){
  if(g.kind==='echo'){
    if(Math.hypot(x-640,y-630)<55)return 'hear';
    if(y>215&&y<568&&x>80&&x<1200)return String(Math.floor((x-80)/280));
    return '';
  }
  let hit='';
  keyboard((s,a,b,w)=>{if(Math.abs(x-a)<w/2&&Math.abs(y-b)<40)hit=s;});
  return hit;
}
function repeat(c:C,x:number,y:number){
  c.save();c.translate(x,y);c.lineWidth=6;c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='#fff4c4';c.stroke(new Path2D('M18 -11 A22 22 0 1 0 22 2 M18 -25 V-9 H2'));c.restore();
}
// Keep the familiar stills as a fallback while the four sheets decode.
let singers: HTMLImageElement[] | undefined;
function singer(c:C,g:Lesson,p:HTMLImageElement[],i:number,lit:boolean,happy:boolean){
  singers??=['heart','star','moon','flower'].map(name=>{
    const sheet=new Image();
    sheet.src='/woods/'+name+'-singer.webp';
    return sheet;
  });
  const sheet=singers[i]!;
  const ready=sheet.complete&&sheet.naturalWidth===2432;
  const pulse=lit?Math.sin(Math.PI*Math.min(1,g.flash/.52)):0;
  const lift=happy?0:24*pulse;
  c.save();
  c.translate(220+280*i,529);
  c.beginPath();c.ellipse(0,0,96-12*pulse,18,0,0,Math.PI*2);c.fillStyle='#35142577';c.fill();
  if(lit||happy){
    c.shadowBlur=36;c.shadowColor=colours[i]!;
    disc(c,0,-141-lift,115,colours[i]+'99');
    c.shadowBlur=0;title(c,'♫',103,-239-lift,57);
  }
  if(ready){
    // Each solo goes from the resting pose to its own sung vowel and back.
    // On a win play the whole performance, without holding up the next round.
    const peak=[12,17,14,16][i]!;
    const frame=happy?Math.min(47,Math.floor(Math.max(0,2.2-g.wait)*48/2.2)):Math.round(pulse*peak);
    const floor=[449,447,448,439][i]!;
    c.drawImage(sheet,304*(frame%8),304*Math.floor(frame/8),304,304,-158,-316*floor/464-lift,316,316);
  }else c.drawImage(p[19]!,360*i,0,360,480,-111,-280-lift,222,296);
  c.restore();
}
export function showLesson(c:C,g:Lesson,p:HTMLImageElement[]){
  c.save();c.scale(c.canvas.width/1280,c.canvas.height/720);
  c.drawImage(p[18]!,0,0,1280,720);
  const happy=g.phase==='cheer',retry=g.phase==='retry',t=g.time;
  for(let i=0;i<36;i++)disc(c,60+(i*241)%1160+10*Math.sin(t+i),370-(i*87+t*12)%320,2+Math.sin(t*2+i),'#ffe099a0');
  if(g.kind==='spell'){
    title(c,happy?'Wunderbar!':'Zauberwörter',640,128,56);
    const sx=retry?Math.sin(34*t)*9:0;
    button(c,640+sx,217,720,113,happy?'#196b57':retry?'#7b4151':'#102f47');
    title(c,g.typed||'♪',640+sx,242,73);
    c.save();c.translate(143,565);tutu(c,p,t,255,happy?'celebrate':'idle',2.2-g.wait);c.restore();
    keyboard((s,x,y,w)=>{
      const action=s.length>1;
      button(c,x,y,w,74,s==='check'?'#157763':action?'#754677':'#fff0c9');
      if(s==='hear')repeat(c,x,y);
      else if(action){
        c.save();c.translate(x,y);c.lineWidth=6;c.strokeStyle='#fff4d3';c.lineCap='round';c.lineJoin='round';
        c.stroke(new Path2D(s==='check'?'M-23 0 L-7 16 L24 -18':'M-29 0 L-12 -17 H24 V17 H-12 Z M-4 -8 L12 8 M-4 8 L12 -8'));c.restore();
      }else{
        c.textAlign='center';c.font='bold 45px sans-serif';c.fillStyle='#15394b';c.fillText(s,x,y+16);
      }
    });
  }else{
    title(c,happy?'Bravo!':g.phase==='play'?'Du bist dran!':retry?'Noch einmal':'Hör gut zu!',640,128,55);
    g.notes.forEach((_,i)=>{
      const x=640+(i-(g.notes.length-1)/2)*70;
      disc(c,x,186,24,'#102b3c');
      if(i<g.entered)star(c,x,186,17);else disc(c,x,186,10,'#ffecb6');
    });
    for(let i=0;i<4;i++){
      const x=220+280*i,lit=g.active===i&&g.flash>0;
      singer(c,g,p,i,lit,happy);
      disc(c,x,565,24,colours[i]!);title(c,String(i+1),x,576,31);
    }
    button(c,640,630,116,76,'#20425a');repeat(c,640,630);
  }
  const gap=g.total>5?31:38;
  const mid=1072;
  button(c,mid,95,gap*g.total+22,58,'#123745');
  for(let i=0;i<g.total;i++){
    const x=mid+gap*(i-(g.total-1)/2);
    if(i<g.round+Number(happy))star(c,x,95,11);
    else disc(c,x,95,i===g.round?9:5,i===g.round?'#ffcd68':'#ffedc79c');
  }
  if(happy)for(let i=0;i<24;i++)star(c,50+i*51,710-((2.2-g.wait)*360+i*63)%720,7+i%6);
  c.restore();
}
