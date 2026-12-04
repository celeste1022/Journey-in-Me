const studies=[...document.querySelectorAll('.motion-study')];
const artStyle=document.querySelector('#art-style');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function updateMotionNote(){document.querySelector('#motion-note').textContent=reducedMotion.matches?'已遵循系统的减弱动态设置，当前显示静态构图。':'';}
function loadPreviews(){
 for(const study of studies){
  const iframe=study.querySelector('iframe'),mode=study.dataset.mode;
  study.querySelector('.replay').disabled=true;
  const query=new URLSearchParams({memory:'slips',art:artStyle.value,motion:mode,v:'memory-review-20261204-05'});
  iframe.src=`content.html?${query}#/memory`;
  study.querySelector('.open-preview').href=`./?${query}#/memory`;
 }
}
function replay(study){
 const iframe=study.querySelector('iframe');
 iframe.contentWindow?.postMessage({type:'journey-memory-replay',mode:study.dataset.mode},location.origin);
}
for(const study of studies){
 study.querySelector('.replay').addEventListener('click',()=>replay(study));
 study.querySelector('iframe').addEventListener('load',()=>{study.querySelector('.replay').disabled=false;});
}
document.querySelector('#replay-all').addEventListener('click',()=>studies.forEach(replay));
artStyle.addEventListener('change',loadPreviews);
reducedMotion.addEventListener('change',updateMotionNote);
updateMotionNote();loadPreviews();
