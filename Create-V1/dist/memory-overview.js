import {defaultThemeIllustration} from './theme-crop.js?v=20261205-theme-editor';
import {memoryCardLayout,memoryCaptions} from './memory-card-rules.js?v=20261205-card-rules';
const cues=[
 {lines:["What stayed", "with you?"],paths:'<path d="M36 76c-10-28 12-48 37-43 24 5 31 31 17 47-10 12-25 16-38 9-9-5-14-15-9-25 6-12 24-16 36-8"/><path class="slip-mark-faint" d="M29 71c-5-23 14-47 42-45 20 1 38 17 37 36"/>'},
 {lines:["What’s here,", "within you?"],paths:'<path d="M25 75c16-21 27-23 42-6 14 16 26 13 38-5M28 59c15-17 28-17 41-3 14 15 25 15 39 1"/><path class="slip-mark-faint" d="M23 90c20-15 30-11 42-1 12 9 24 8 38-2"/>'},
 {lines:["What wants", "to take shape?"],paths:'<path d="M35 88c8-31 18-45 34-45 17 0 24 20 11 29-12 8-26-2-23-14M73 38l8-12M91 49l14-5"/><path class="slip-mark-faint" d="M26 88c3-18 11-36 24-44M89 78l12 6"/><circle cx="67" cy="31" r="1.2" fill="currentColor" stroke="none"/>'},
 {lines:["Who feels", "close to you?"],paths:'<path d="M57 87C29 93 21 62 36 46c12-13 29-6 33 10 5 21-7 37-25 37M72 40c19-9 37 9 32 26-4 16-21 24-34 15"/><path class="slip-mark-faint" d="M50 38c20-10 40 3 39 20 0 17-13 29-29 30"/>'},
 {lines:["What changed", "your path?"],paths:'<path d="M30 87c18 0 27-4 31-18 6-20-4-34 8-40 11-5 22 4 18 15-4 12-20 17-23 30-2 11 9 17 24 14"/><path class="slip-mark-faint" d="M23 95c17 2 34-3 41-15M85 67c8-6 16-8 24-5"/>'},
 {lines:["What would", "you keep?"],paths:'<path d="M31 83c-3-24 11-44 34-44 20 0 34 15 32 33M43 83c-1-16 8-29 22-29 13 0 22 10 21 23"/><path class="slip-mark-faint" d="M22 77c0-29 20-50 46-48 18 1 34 11 41 28"/><path d="M56 86h1m8 2h1m8-2h1"/>'}
];
export const memoryIllustrations=['moment','feeling','spark','connection','milestone','future'];
export const memoryMotionModes=['drop','spring','drift'];
export function memorySlipMarkup(themes,escape,{illustrated=true,illustrationVersion='v3',layout='collage'}={}){
 const arrangement=memoryCardLayout(themes.length),collage=layout==='collage';
 return `<header class="memory-slip-heading"><h1>Memory</h1></header>
 <div class="memory-slip-overview ${collage?'is-collage':''}" ${collage?`style="--collage-height:${arrangement.height}"`:''} aria-label="Choose a memory direction">${themes.map((theme,index)=>{
  const cue=cues[index]||{lines:['Your own','memory'],paths:cues[0].paths},slot=arrangement.slots[index];
  const caption=theme.custom?escape(theme.description||'Your own memory'):collage?escape(memoryCaptions[index]||'Your own memory'):cue.lines.map(escape).join('<br>');
  const image=theme.custom?`<img class="memory-slip-mark ${theme.photo?'memory-slip-photo':'memory-slip-illustration'}" src="${escape(theme.photo||defaultThemeIllustration)}" alt="" width="58" height="58" decoding="async">`:null;
  const position=collage?`style="--card-left:${slot.left}%;--card-width:${slot.width}%;--card-top:${slot.top};--card-height:${slot.height};--slip-rotation:${slot.angle}deg"`:'';
  return `<button type="button" class="memory-slip-option ${theme.custom?'is-personal':''}" data-action="memory-theme" data-index="${index}" ${position}>
   <span class="memory-slip-theme" title="${escape(theme.title)}">${escape(theme.title)}</span>
   ${image||(illustrated&&memoryIllustrations[index]?`<img class="memory-slip-mark memory-slip-illustration" src="${new URL(`assets/memory-illustrations/${memoryIllustrations[index]}-${['v1','v2','v3'].includes(illustrationVersion)?illustrationVersion:'v1'}.png`,import.meta.url).href}" alt="" width="58" height="58" decoding="async">`:`<svg class="memory-slip-mark" viewBox="0 0 132 120" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${cue.paths}</svg>`)}
   <span class="memory-slip-prompt">${caption}</span>
  </button>`;
 }).join('')}</div>
 <button type="button" class="memory-slip-own" data-action="custom-theme">Create my own theme</button>`;
}

// A long collection animates in the same small staggered groups when its cards
// enter view. Each real button carries its paper, border and contents together.
const activeDrops=new WeakMap();
export function cancelMemoryCardMotion(root){
 const active=activeDrops.get(root);if(!active)return;
 active.observer?.disconnect();for(const animation of active.animations)animation.cancel();activeDrops.delete(root);
}
export function animateMemoryCards(root,mode,{delay=0}={}){
 cancelMemoryCardMotion(root);
 if(!memoryMotionModes.includes(mode)||matchMedia('(prefers-reduced-motion: reduce)').matches)return [];
 const cards=[...root.querySelectorAll('.memory-slip-option')],animations=[],played=new Set(),content=root.querySelector('.content');
 const active={animations,observer:null};activeDrops.set(root,active);
 function play(card,index,initial=false){
  if(played.has(card))return;played.add(card);
  const style=getComputedStyle(card),baseY=parseFloat(style.getPropertyValue('--slip-offset'))||0,baseAngle=parseFloat(style.getPropertyValue('--slip-rotation'))||0;
  const order=index%6,side=order%2===0?-1:1,row=Math.floor(order/2),height=mode==='drift'?112:88+row*16;
  const frames=Array.from({length:61},(_,step)=>{
   const t=step/60;let y,angle,x;
   if(mode==='drop'){
    const fall=Math.min(t/.84,1);y=-height*(1-fall*fall);x=side*3*(1-t);angle=side*2.5*(1-t)*(1-t);
   }else if(mode==='spring'){
    const impact=.48;
    if(t<impact){const fall=t/impact;y=-height*(1-fall*fall);angle=side*4*(1-fall);}
    else{const settle=(t-impact)/(1-impact);y=-height*.18*Math.abs(Math.sin(settle*Math.PI*2))*Math.exp(-settle*3.5);angle=-side*2*Math.sin(settle*Math.PI*3)*Math.exp(-settle*4);}
    x=side*4*(1-t)*(1-t);
   }else{
    y=-height*(1-t)*(1-t);x=side*12*Math.sin((1-t)*Math.PI*1.35)*(1-t);angle=side*7*Math.sin((1-t)*Math.PI*1.6)*(1-t);
   }
   return {offset:t,opacity:Math.min(1,t/.14),transform:`translate(${x}px,${baseY+y}px) rotate(${baseAngle+angle}deg)`};
  });
  const animation=card.animate(frames,{duration:mode==='drop'?560:mode==='spring'?820:1120,delay:(initial?delay:0)+row*65+(order%2)*40,fill:'backwards',easing:'linear'});
  animation.finished.then(()=>animation.cancel(),()=>{});animations.push(animation);
 }
 const bounds=content?.getBoundingClientRect()||{top:0,bottom:innerHeight};
 cards.forEach((card,index)=>{const rect=card.getBoundingClientRect();if(rect.bottom>bounds.top&&rect.top<bounds.bottom)play(card,index,true);});
 if(typeof IntersectionObserver==='function'){
  active.observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){play(entry.target,cards.indexOf(entry.target));active.observer.unobserve(entry.target);}},{root:content,threshold:.04});
  cards.forEach(card=>{if(!played.has(card))active.observer.observe(card);});
 }else cards.forEach((card,index)=>play(card,index,true));
 return animations;
}
