import type {Panel} from '../shared/keys.ts';
import {words} from './words.ts';

export type Play = (name:'voice'|'note'|'stop', value:number)=>void;
const random = (n:number)=>Math.floor(Math.random()*n);
export class Lesson {
  kind:'spell'|'echo';
  time=0;
  phase:'listen'|'play'|'retry'|'cheer'='listen';
  wait=0.25;
  round=0;
  flash=0;
  active=-1;
  cursor=0;
  entered=0;
  notes:number[]=[];
  typed='';
  word=0;
  constructor(kind:'spell'|'echo', previous=-1){
    this.kind=kind;
    if(kind==='spell'){
      this.wait=0;
      this.word=previous<0?random(words.length): (previous+1+random(words.length-1))%words.length;
    }else{
      const first=previous<0?random(4):(previous+1+random(3))%4;
      this.notes=[first,(first+1+random(3))%4];
      this.wait=1.95;
    }
  }
  get panel():Panel {
    if(this.kind==='spell')return `spell:${this.typed}`;
    return `echo:${this.phase==='play'?'p':'w'}${this.flash>0?this.active:4}`;
  }
  private ring(i:number,play:Play){
    this.active=i;
    this.flash=0.52;
    play('note',i);
  }
  private listen(){
    this.phase='listen';
    this.entered=this.cursor=this.flash=0;
    this.wait=0.45;
  }
  key(key:string,play:Play){
    if(this.phase==='cheer')return;
    if(key==='hear'){
      if(this.kind==='echo')this.listen();
      else play('voice',this.word);
      return;
    }
    if(this.phase!=='play')return;
    if(this.kind==='spell'){
      if(key==='erase'){this.typed=this.typed.slice(0,-1);return;}
      if(/^[A-Z]$/.test(key)&&this.typed.length<8)this.typed+=key;
      if(!this.typed)return;
      if(!words[this.word]!.includes(this.typed)){
        if(key==='check'){
          this.phase='retry';
          this.wait=1.8;
          play('voice',words.length+4);
        }
        return;
      }
    }else{
      if(!/^[0-3]$/.test(key))return;
      this.ring(Number(key),play);
      if(Number(key)!==this.notes[this.entered]){
        this.phase='retry';
        this.wait=0.85;
        return;
      }
      if(++this.entered<this.notes.length)return;
    }
    this.phase='cheer';
    this.wait=2.2;
    play('stop',0);
    if(this.kind==='spell'||this.round===2)play('voice',words.length+3);
  }
  tick(dt:number,play:Play){
    this.time+=dt;
    this.flash=Math.max(0,this.flash-dt);
    this.wait-=dt;
    if(this.wait>0 || this.phase==='play')return false;
    if(this.phase==='cheer'){
      if(this.kind==='spell'||this.round===2)return true;
      this.notes.push(random(4));
      this.round++;
      this.listen();
    }else if(this.phase==='retry'){
      if(this.kind==='echo')this.listen();
      else {
        const choices=words[this.word]!;
        while(this.typed&&!choices.some(s=>s.startsWith(this.typed)))this.typed=this.typed.slice(0,-1);
        this.phase='play';
        play('voice',this.word);
      }
    }else if(this.kind==='spell'){
      this.phase='play';
      play('voice',this.word);
    }else if(this.cursor<this.notes.length){
      this.ring(this.notes[this.cursor++]!,play);
      this.wait=0.9;
    }else{
      this.phase='play';
      play('voice',words.length+1);
    }
    return false;
  }
}
