const collagePrompts=[['What stayed','with you?'],['How do','you feel?'],['What lit','a spark?'],['Who feels','like home?'],['What changed','for you?'],['A note for','later?']];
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
export function memorySlipMarkup(themes,escape,{illustrated=false,illustrationVersion='v1',layout='grid'}={}){
 return `<header class="memory-slip-heading"><h1>Memory</h1></header>
 <div class="memory-slip-overview ${layout==='collage'?'is-collage':''}" aria-label="Choose a memory direction">${themes.map((theme,index)=>{
  const cue=cues[index]||{lines:['What would','you like to keep?'],paths:cues[0].paths};
  const lines=layout==='collage'?(collagePrompts[index]||cue.lines):cue.lines;
  return `${layout==='collage'&&index===6?'</div><div class="memory-slip-overview memory-slip-extra" aria-label="Your memory themes">':''}<button type="button" class="memory-slip-option" data-action="memory-theme" data-index="${index}">
   <span class="memory-slip-theme">${escape(theme.title)}</span>
   ${illustrated&&memoryIllustrations[index]?`<img class="memory-slip-mark memory-slip-illustration" src="${new URL(`assets/memory-illustrations/${memoryIllustrations[index]}-${['v1','v2','v3'].includes(illustrationVersion)?illustrationVersion:'v1'}.png`,import.meta.url).href}" alt="" width="52" height="52" decoding="async">`:`<svg class="memory-slip-mark" viewBox="0 0 132 120" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${cue.paths}</svg>`}
   <span class="memory-slip-prompt">${lines.map(escape).join('<br>')}</span>
  </button>`;
 }).join('')}</div>
 <button type="button" class="memory-slip-own" data-action="custom-theme">Create my own theme</button>`;
}

// Move the actual paper button, including its edge and shadow. The baseline
// CSS stays visible if motion is unavailable, cancelled, or reduced.
const activeDrops=new WeakMap();
export function animateMemoryCards(root,mode,{delay=0}={}){
 for(const animation of activeDrops.get(root)||[])animation.cancel();
 activeDrops.delete(root);
 if(!memoryMotionModes.includes(mode)||matchMedia('(prefers-reduced-motion: reduce)').matches)return [];
 const animations=[...root.querySelectorAll('.memory-slip-option')].map((card,index)=>{
  const style=getComputedStyle(card),baseY=parseFloat(style.getPropertyValue('--slip-offset'))||0,baseAngle=parseFloat(style.getPropertyValue('--slip-rotation'))||0;
  const side=index%2===0?-1:1,row=Math.floor(index/2),height=mode==='drift'?112:88+row*16;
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
  const animation=card.animate(frames,{duration:mode==='drop'?560:mode==='spring'?820:1120,delay:delay+row*65+(index%2)*40,fill:'backwards',easing:'linear'});
  animation.finished.then(()=>animation.cancel(),()=>{});
  return animation;
 });
 activeDrops.set(root,animations);
 return animations;
}
