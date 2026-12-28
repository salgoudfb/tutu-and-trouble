import {alphabetRows,colours,isPanel} from '../shared/keys.ts';
import type {Paw} from '../shared/protocol.ts';

export function makePanel(send:(key:string)=>void){
  const panel=document.querySelector<HTMLElement>('#keys')!;
  const line=document.createElement('div');
  line.className='display';
  function row(){
    const el=document.createElement('div');
    el.className='row';
    panel.append(el);
    return el;
  }
  function button(parent:HTMLElement,key:string,label:string){
    const b=document.createElement('button');
    b.dataset.key=key;
    b.setAttribute('aria-label',label);
    b.textContent=label;
    b.onpointerdown=e=>{if(e.isPrimary&&!b.disabled)send(key);};
    parent.append(b);
    return b;
  }
  let mode='';
  return (paw:Paw)=>{
    panel.hidden=!isPanel(paw);
    if(!isPanel(paw)){mode='';return false;}
    const [kind,payload='']=paw.split(':');
    if(mode!==kind){
      mode=kind!;
      panel.className=mode;
      panel.replaceChildren(line);
      if(kind==='spell'){
        for(const letters of alphabetRows){
          const r=row();
          for(const s of letters)button(r,s,s);
        }
        const actions=row();
        button(actions,'hear','↻');
        button(actions,'erase','⌫');
        button(actions,'check','✓');
      }else{
        const r=row();
        colours.forEach((colour,i)=>{
          const b=button(r,String(i),String(i+1));
          b.style.backgroundColor=colour;
          const singer=document.createElement('span');
          singer.style.backgroundPosition=i*100/3+'% center';
          b.prepend(singer);
        });
        button(row(),'hear','↻');
      }
    }
    if(kind==='spell')line.textContent=payload||'♪';
    else{
      line.textContent=payload[0]==='p'?'Du bist dran!':'♪  ♫  ♪';
      panel.querySelectorAll<HTMLButtonElement>('button').forEach(b=>{
        b.disabled=b.dataset.key!=='hear'&&payload[0]!=='p';
        b.classList.toggle('singing',payload[1]===b.dataset.key);
      });
    }
    return true;
  };
}
