import type {Panel} from '../shared/keys.ts';
import {words} from './words.ts';

export type Play = (name:'voice'|'note'|'stop', value:number)=>void;
const random = (n:number)=>Math.floor(Math.random()*n);
// Alternate growing an echo with playing a fresh tune of the same length.
export const lengths = [2,2,3,3,4,4,5,5,6,6];
export class Lesson {
  private remaining:number[]=[];
  get total(){return this.kind==='spell'?Math.min(5,words.length):lengths.length;}
  get last(){return this.round+1===this.total;}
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
      this.remaining=words.map((_,i)=>i);
      this.word=previous<0?random(words.length): (previous+1+random(words.length-1))%words.length;
    }else{
      const first=previous<0?random(4):(previous+1+random(3))%4;
      this.notes=[first,(first+1+random(3))%4];
      this.wait=2.1;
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
    if(this.last)play('voice',words.length+3);
    else if(this.kind==='spell')play('note',3);
  }
  tick(dt:number,play:Play){
    this.time+=dt;
    this.flash=Math.max(0,this.flash-dt);
    this.wait-=dt;
    if(this.wait>0 || this.phase==='play')return false;
    if(this.phase==='cheer'){
      if(this.last)return true;
      this.round++;
      if(this.kind==='spell'){
        this.remaining=this.remaining.filter(i=>i!==this.word);
        this.word=this.remaining[random(this.remaining.length)]!;
        this.typed='';
        this.phase='play';
        play('voice',this.word);
      }else{
        const size=lengths[this.round]!;
        if(size===this.notes.length){
          const first=(this.notes[0]!+1+random(3))%4;
          this.notes=[first,(first+1+random(3))%4];
        }
        while(this.notes.length<size){
          const end=this.notes.length-1;
          const prev=this.notes[end]!;
          this.notes.push(prev===this.notes[end-1]?(prev+1+random(3))%4:random(4));
        }
        this.listen();
      }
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
