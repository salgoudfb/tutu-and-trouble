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
      if(kind==='ice'||kind==='balance'){
        const ice=kind==='ice';
        const r=row();
        for(let i=0;i<(ice?4:3);i++){
          const label=ice?['Erdbeere','Vanille','Schokolade','Kirsche'][i]!:'+'+(i+1);
          const b=button(r,String(i),label);
          b.textContent='';
          const group=document.createElement('span');
          for(let j=0;j<(ice?1:i+1);j++){
            const item=document.createElement('i');
            const slot=ice?(i===3?4:i):5;
            item.style.backgroundPosition=(slot%3*50)+'% '+(slot>=3?100:0)+'%';
            group.append(item);
          }
          b.append(group);
          if(!ice)b.append(label);
        }
        const actions=row();
        button(actions,'hear','↻');
        button(actions,'erase','⌫');
        button(actions,'check','✓');
      }else if(kind==='spell'){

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
    if(kind==='ice'||kind==='balance'){
      const digits=payload.slice(1);
      if(kind==='balance')line.textContent=String([...digits].reduce((s,n)=>s+Number(n)+1,0));
      else {
        // Only animate newly landed scoops, even when the TV resends state.
        if(!line.querySelector('.cone')){
          const cone=document.createElement('span');
          cone.className='cone';
          line.replaceChildren(cone);
        }
        const cone=line.firstElementChild!;
        const parts='4'+digits;
        while(cone.children.length>parts.length)cone.lastElementChild!.remove();
        [...parts].forEach((n,j)=>{
          if(cone.children[j]?.getAttribute('data-part')===n)return;
          const part=document.createElement('i');
          part.dataset.part=n;
          const slot=n==='4'?3:n==='3'?4:Number(n);
          part.style.backgroundPosition=slot%3*50+'% '+(slot>=3?100:0)+'%';
          if(j)part.style.bottom=(32+14*(j-1)+(n==='3'?3:0))+'%';
          if(cone.children[j])cone.children[j]!.replaceWith(part);
          else cone.append(part);
        });
      }
      panel.querySelectorAll('button').forEach(b=>b.disabled=payload[0]==='w');
    }else if(kind==='spell')line.textContent=payload||'♪';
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
