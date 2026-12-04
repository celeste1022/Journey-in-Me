const cues=[
 {question:'What small moment has stayed with you?',paths:'<path d="M36 76c-10-28 12-48 37-43 24 5 31 31 17 47-10 12-25 16-38 9-9-5-14-15-9-25 6-12 24-16 36-8"/><path class="slip-mark-faint" d="M29 71c-5-23 14-47 42-45 20 1 38 17 37 36"/>'},
 {question:'What are you carrying with you today?',paths:'<path d="M25 75c16-21 27-23 42-6 14 16 26 13 38-5M28 59c15-17 28-17 41-3 14 15 25 15 39 1"/><path class="slip-mark-faint" d="M23 90c20-15 30-11 42-1 12 9 24 8 38-2"/>'},
 {question:'Which thought would you like to return to?',paths:'<path d="M35 88c8-31 18-45 34-45 17 0 24 20 11 29-12 8-26-2-23-14M73 38l8-12M91 49l14-5"/><path class="slip-mark-faint" d="M26 88c3-18 11-36 24-44M89 78l12 6"/><circle cx="67" cy="31" r="1.2" fill="currentColor" stroke="none"/>'},
 {question:'Whose presence stays with you?',paths:'<path d="M57 87C29 93 21 62 36 46c12-13 29-6 33 10 5 21-7 37-25 37M72 40c19-9 37 9 32 26-4 16-21 24-34 15"/><path class="slip-mark-faint" d="M50 38c20-10 40 3 39 20 0 17-13 29-29 30"/>'},
 {question:'What changed something in you?',paths:'<path d="M30 87c18 0 27-4 31-18 6-20-4-34 8-40 11-5 22 4 18 15-4 12-20 17-23 30-2 11 9 17 24 14"/><path class="slip-mark-faint" d="M23 95c17 2 34-3 41-15M85 67c8-6 16-8 24-5"/>'},
 {question:'What would you like to leave for later?',paths:'<path d="M31 83c-3-24 11-44 34-44 20 0 34 15 32 33M43 83c-1-16 8-29 22-29 13 0 22 10 21 23"/><path class="slip-mark-faint" d="M22 77c0-29 20-50 46-48 18 1 34 11 41 28"/><path d="M56 86h1m8 2h1m8-2h1"/>'}
];
export function memorySlipIndex(value,count){return ((Math.trunc(Number(value)||0)%count)+count)%count}
export function memorySlipMarkup(themes,value,icon,escape){
 const index=memorySlipIndex(value,themes.length),theme=themes[index];
 const cue=cues[index]||{question:'What would you like to keep?',paths:cues[0].paths};
 return `<p class="memory-slip-lead">Let a memory find you.</p>
 <div class="memory-slip-stack" aria-label="Memory inspiration cards">
  <div class="memory-slip-sheet memory-slip-back memory-slip-back-far" aria-hidden="true"></div>
  <div class="memory-slip-sheet memory-slip-back memory-slip-back-near" aria-hidden="true"></div>
  <article class="memory-slip-sheet memory-slip-front" aria-labelledby="memory-slip-question">
   <p class="memory-slip-theme">${escape(theme.title)}</p>
   <svg class="memory-slip-mark" viewBox="0 0 132 120" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${cue.paths}</svg>
   <h1 class="memory-slip-question" id="memory-slip-question">${escape(cue.question)}</h1>
   <span class="memory-slip-end" aria-hidden="true"></span>
  </article>
 </div>
 <nav class="memory-slip-controls" aria-label="Browse memory cues">
  <button class="memory-slip-control" type="button" data-action="memory-slip-prev" aria-label="Previous memory cue">${icon('chevron-left')}</button>
  <span class="memory-slip-count" aria-label="Memory cue ${index+1} of ${themes.length}">${String(index+1).padStart(2,'0')} <span>/</span> ${String(themes.length).padStart(2,'0')}</span>
  <button class="memory-slip-control" type="button" data-action="memory-slip-next" aria-label="Next memory cue">${icon('chevron-right')}</button>
 </nav><p class="memory-slip-hint">Swipe to find a starting point.</p>`;
}
export function copyMemorySlip(root){
 const copy=root.querySelector('.memory-slip-front:not(.memory-slip-leaving)')?.cloneNode(true);
 if(copy){copy.removeAttribute('aria-labelledby');copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));copy.setAttribute('aria-hidden','true');copy.inert=true}
 return copy;
}
export function animateMemorySlip(root,previous,direction){
 const stack=root.querySelector('.memory-slip-stack'),front=stack?.querySelector('.memory-slip-front');
 if(!front)return;
 let announcement=document.getElementById('memory-slip-announcement');
 if(!announcement){announcement=document.createElement('div');announcement.id='memory-slip-announcement';announcement.className='memory-slip-announcement';announcement.setAttribute('role','status');announcement.setAttribute('aria-live','polite');announcement.setAttribute('aria-atomic','true');document.body.append(announcement)}
 announcement.textContent='';
 requestAnimationFrame(()=>{if(front.isConnected)announcement.textContent=front.querySelector('h1').textContent});
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const easing='cubic-bezier(.2,0,0,1)';
 if(previous){
  previous.classList.add('memory-slip-leaving');stack.append(previous);
  previous.animate([{opacity:1,transform:'translateX(0) rotate(0deg)'},{opacity:0,transform:`translateX(${-direction*48}px) rotate(${-direction*3}deg)`}],{duration:240,easing}).finished.then(()=>previous.remove(),()=>previous.remove());
 }
 front.animate([{opacity:0,transform:`translateX(${direction*24}px) rotate(${direction*2}deg)`},{opacity:1,transform:'translateX(0) rotate(0deg)'}],{duration:340,easing});
}
export function installMemorySlipInput(root){
 let pointer=null;
 const change=direction=>root.querySelector('[data-action="memory-slip-'+(direction>0?'next':'prev')+'"]')?.click();
 root.addEventListener('pointerdown',event=>{
  const stack=event.target.closest('.memory-slip-stack');
  if(!stack||!event.isPrimary||event.button!==0)return;
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY,stack};stack.setPointerCapture(event.pointerId);
 });
 root.addEventListener('pointerup',event=>{
  if(!pointer||pointer.id!==event.pointerId)return;
  const start=pointer;pointer=null;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  if(start.stack.isConnected&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))change(dx<0?1:-1);
 });
 root.addEventListener('pointercancel',()=>{pointer=null});
 root.addEventListener('keydown',event=>{
  if(!event.target.closest('.memory-slip-control')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();change(event.key==='ArrowRight'?1:-1);
 });
}
