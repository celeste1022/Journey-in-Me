const studies=[...document.querySelectorAll('.motion-study')];
const artStyle=document.querySelector('#art-style');
const layoutStyle=document.querySelector('#layout-style');
const replayAll=document.querySelector('#replay-all');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const playbackTimers=new WeakMap();
function updateMotionNote(){document.querySelector('#motion-note').textContent=reducedMotion.matches?'已遵循系统的减弱动态设置，当前显示静态构图。':'';}
function syncReady(){
 const ready=studies.every(study=>study.dataset.ready==='true');
 replayAll.disabled=!ready;replayAll.textContent=ready?'同时重播三种动画':'正在加载动画…';
}
function loadPreviews(){
 for(const study of studies){
  clearTimeout(playbackTimers.get(study));
  const iframe=study.querySelector('iframe'),mode=study.dataset.mode;
  study.dataset.ready='false';study.querySelector('.replay').disabled=true;
  study.querySelector('.playback-state').textContent='正在加载…';
  const query=new URLSearchParams({memory:'slips',art:artStyle.value,layout:layoutStyle.value,motion:mode,v:'memory-review-20261204-07'});
  iframe.src=`content.html?${query}#/memory`;
  study.querySelector('.open-preview').href=`./?${query}#/memory`;
 }
 syncReady();
}
function replay(study){
 if(study.dataset.ready!=='true')return;
 clearTimeout(playbackTimers.get(study));
 const iframe=study.querySelector('iframe'),state=study.querySelector('.playback-state');
 iframe.contentWindow?.postMessage({type:'journey-memory-replay',mode:study.dataset.mode},location.origin);
 state.textContent=reducedMotion.matches?'已减弱动态':'播放中…';
 playbackTimers.set(study,setTimeout(()=>{state.textContent=reducedMotion.matches?'已减弱动态':'可重播';},1500));
}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.data?.type!=='journey-memory-ready')return;
 const study=studies.find(study=>study.querySelector('iframe').contentWindow===event.source);
 if(!study)return;
 study.dataset.ready='true';study.querySelector('.replay').disabled=false;
 study.querySelector('.playback-state').textContent=reducedMotion.matches?'已减弱动态':'可重播';
 syncReady();
});
for(const study of studies)study.querySelector('.replay').addEventListener('click',()=>replay(study));
replayAll.addEventListener('click',()=>studies.forEach(replay));
artStyle.addEventListener('change',loadPreviews);
layoutStyle.addEventListener('change',loadPreviews);
reducedMotion.addEventListener('change',updateMotionNote);
updateMotionNote();loadPreviews();
