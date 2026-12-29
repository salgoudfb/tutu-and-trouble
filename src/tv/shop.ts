import type { Panel } from '../shared/keys.ts';

export type ShopKind = 'ice' | 'balance';
export type Say = (lines: number[]) => void;
const pick = (n: number) => Math.floor(Math.random()*n);
const other = (i: number) => i < 0 ? pick(3) : (i+1+pick(2))%3;

export class Shop {
  kind: ShopKind;
  round=0;
  time=0;
  age=0;
  phase:'pick'|'retry'|'serve'='pick';
  order:number[]=[];
  stack:number[]=[];
  goal=0;
  angle=0;
  velocity=0;
  drop=0;
  preview=true;
  guest=pick(3);
  constructor(kind:ShopKind, previous=-1){
    this.kind=kind;
    this.deal(previous);
  }
  private deal(previous:number){
    this.phase='pick';
    this.age=this.drop=0;
    this.preview=true;
    this.stack=[];
    if(this.kind==='ice'){
      const a=other(previous), b=other(a);
      const c=other(b);
      this.order=[[a,b],[a,b,3],[a,a,b],[a,b,c,...(pick(2)?[3]:[])],[a,b,c,other(c),3]][this.round]!;
    }else{
      const low=3+this.round;
      this.goal=low+pick(3);
      if(this.goal===previous)this.goal=low+(this.goal-low+1)%3;
      this.angle=-.21;
      this.velocity=0;
    }
  }
  get script(){
    if(this.kind==='balance')return [9];
    const lines:number[]=[];
    for(let i=0;i<this.order.length;i++){
      const n=this.order[i]!;
      if(n===3)lines.push(4);
      else if(n===this.order[i+1]){lines.push(13+n);i++;}
      else lines.push(6+n);
    }
    return lines;
  }
  get weight(){return this.stack.reduce((sum,n)=>sum+n+1,0);}
  get panel():Panel{
    const code=(this.phase==='pick'?'p':'w')+this.stack.join('');
    return this.kind==='ice'?`ice:${code}`:`balance:${code}`;
  }
  key(key:string,say:Say){
    if(this.phase!=='pick')return;
    if(key==='hear'){this.preview=true;say(this.script);return;}
    if(key==='erase'){this.stack.pop();this.drop=0;return;}
    const ice=this.kind==='ice';
    if(key!=='check'){
      if(!/^[0-3]$/.test(key)||(!ice&&key==='3'))return;
      if(ice){
        const cherry=key==='3';
        if(this.stack.includes(3)||(cherry ? !this.stack.length : this.stack.length>=4))return;
        this.preview=this.round===0;
      }else if(this.weight>=this.goal)return;
      this.stack.push(Number(key));
      this.drop=.27;
      if(ice)return;
      if(!ice&&this.weight<this.goal)return;
    }
    if(ice&&!this.stack.length)return;
    this.age=0;
    if(ice?this.stack.join('')===this.order.join(''):this.weight===this.goal){
      this.phase='serve';
      say([ice?5:12]);
    }else{
      this.phase='retry';
      say(ice?[]:[this.weight>this.goal?11:10]);
    }
  }
  tick(dt:number,say:Say){
    this.time+=dt;
    this.age+=dt;
    this.drop=Math.max(0,this.drop-dt);
    if(this.kind==='balance'){
      const angle=Math.max(-.21,Math.min(.21,(this.weight-this.goal)*.075));
      // Damped beam, small substeps keep it stable on slower TVs.
      for(let t=dt;t>0;t-=.01){
        const h=Math.min(t,.01);
        this.velocity+=((angle-this.angle)*76-this.velocity*12)*h;
        this.angle+=this.velocity*h;
      }
    }
    if(this.phase==='retry'&&this.age>(this.kind==='ice'?.78:1.55)){
      if(this.kind==='ice'){
        const wrong=this.stack.findIndex((v,i)=>v!==this.order[i]);
        if(wrong>=0)this.stack.length=wrong;
        this.preview=true;
        say(this.script);
      }
      this.phase='pick';
    }
    if(this.phase==='serve'&&this.age>(this.kind==='ice'?4.3:2.65)){
      if(this.round===4)return true;
      this.round++;
      this.time=0;
      this.guest=(this.guest+1)%3;
      this.deal(this.kind==='ice'?this.order[0]!:this.goal);
      say(this.script);
    }
    return false;
  }
}
