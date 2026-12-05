import {defaultThemeIllustration,createSquareCrop,panSquareCrop,zoomSquareCrop,squareCropSource} from './theme-crop.js?v=20261205-theme-editor';
import {themeTextIssue} from './memory-card-rules.js?v=20261205-card-rules';

export function mountThemeEditor(dialog,{onSave,onCancel}){
 let alive=true,photo='',applied=null,pending=null,gesture=null,busy=false;
 const pointers=new Map(),events=new AbortController(),listen=(el,type,handler,options={})=>el.addEventListener(type,handler,{...options,signal:events.signal});
 dialog.classList.add('theme-editor-dialog');
 dialog.setAttribute('aria-labelledby','theme-editor-title');
 dialog.innerHTML=`<section class="theme-editor-main">
  <header class="theme-dialog-heading"><h2 id="theme-editor-title">Create a theme</h2></header>
  <form id="theme-editor-form" class="theme-editor-body" novalidate>
   <label class="field"><span id="theme-name-label">Theme name</span><input name="theme-name" maxlength="20" autocomplete="off" placeholder="e.g. Our little rituals" required aria-labelledby="theme-name-label" aria-describedby="theme-name-hint theme-editor-error"><small class="theme-field-hint" id="theme-name-hint">Max. 20 English / 10 Chinese</small></label>
   <label class="field"><span id="theme-description-label">Theme description <small>Optional</small></span><input name="theme-description" maxlength="18" placeholder="e.g. Our quiet mornings" aria-labelledby="theme-description-label" aria-describedby="theme-description-hint theme-editor-error"><small class="theme-field-hint" id="theme-description-hint">Max. 18 English / 9 Chinese</small></label>
   <div class="theme-photo-field"><p class="theme-photo-label">Theme image <small>Optional</small></p>
    <div class="theme-photo-row"><button type="button" class="theme-image-preview" data-theme-action="preview" aria-label="Choose a theme image"><img src="${defaultThemeIllustration}" alt="Default theme illustration" width="80" height="80"></button>
     <div class="theme-photo-controls"><button type="button" class="secondary-button" data-theme-action="choose">Add photo</button><div class="theme-photo-links"><button type="button" class="text-button" data-theme-action="adjust" hidden>Adjust crop</button><button type="button" class="text-button" data-theme-action="remove" hidden>Use default</button></div></div>
    </div><p class="theme-support">Your photo is cropped to a square.</p>
    <input type="file" id="theme-image-file" accept="image/*" hidden>
   </div><p id="theme-editor-error" class="theme-editor-error" role="alert"></p>
  </form>
  <footer class="theme-dialog-actions"><button type="submit" form="theme-editor-form" class="primary">Create theme</button><button type="button" class="secondary-button" data-theme-action="cancel">Cancel</button></footer>
 </section>
 <section class="theme-crop-panel" hidden>
  <header class="theme-dialog-heading"><h2 id="theme-crop-title">Crop your photo</h2></header>
  <div class="theme-editor-body theme-crop-body"><div class="theme-crop-viewport" tabindex="0" role="group" aria-label="Square photo crop. Use arrow keys to move the photo." aria-describedby="theme-crop-help"><img alt="Photo being cropped" draggable="false"></div>
   <p id="theme-crop-help" class="theme-support">Drag to move. Pinch or use the slider to zoom.</p>
   <div class="theme-crop-zoom"><button type="button" class="icon-button" data-theme-action="zoom-out" aria-label="Zoom out">−</button><input type="range" min="1" max="4" step=".01" value="1" aria-label="Photo zoom"><button type="button" class="icon-button" data-theme-action="zoom-in" aria-label="Zoom in">+</button><output aria-live="off">100%</output></div>
   <p class="theme-crop-error theme-editor-error" role="alert"></p>
  </div><footer class="theme-dialog-actions"><button type="button" class="primary" data-theme-action="apply">Use photo</button><button type="button" class="secondary-button" data-theme-action="crop-cancel">Cancel</button></footer>
 </section>`;
 const $=selector=>dialog.querySelector(selector),main=$('.theme-editor-main'),cropPanel=$('.theme-crop-panel'),form=$('#theme-editor-form'),file=$('#theme-image-file'),preview=$('.theme-image-preview'),error=$('#theme-editor-error'),viewport=$('.theme-crop-viewport'),cropImage=viewport.querySelector('img'),zoom=$('.theme-crop-zoom input'),zoomOutput=$('.theme-crop-zoom output');
 const button=action=>$(`[data-theme-action="${action}"]`);
 function clearError(){error.textContent='';form.elements['theme-name'].removeAttribute('aria-invalid');form.elements['theme-description'].removeAttribute('aria-invalid');}
 function report(message,field,focus=true){error.textContent=message;const input=field==='name'?form.elements['theme-name']:field==='description'?form.elements['theme-description']:null;if(input){input.setAttribute('aria-invalid','true');if(focus)input.focus();}}
 function renderPhoto(){
  const img=preview.querySelector('img');img.src=photo||defaultThemeIllustration;img.alt=photo?'Your cropped theme image':'Default theme illustration';preview.classList.toggle('has-photo',!!photo);preview.setAttribute('aria-label',photo?'Adjust the theme image':'Choose a theme image');
  button('choose').textContent=photo?'Change photo':busy?'Opening photo…':'Add photo';
  button('adjust').hidden=!photo;button('remove').hidden=!photo;preview.disabled=busy;$('[form="theme-editor-form"]').disabled=busy;
 }
 function drawCrop(){
  if(!pending||!alive||cropPanel.hidden)return;
  const {state,img}=pending,size=viewport.clientWidth,scale=Math.max(1/state.width,1/state.height)*state.zoom;
  const width=img.naturalWidth*scale*size,height=img.naturalHeight*scale*size;
  Object.assign(cropImage.style,{width:width+'px',height:height+'px',left:((size-width)/2+state.x*size)+'px',top:((size-height)/2+state.y*size)+'px'});
  zoom.value=String(state.zoom);zoomOutput.value=Math.round(state.zoom*100)+'%';
  button('zoom-out').disabled=state.zoom<=1;button('zoom-in').disabled=state.zoom>=4;
 }
 function showMain(){main.hidden=false;cropPanel.hidden=true;dialog.setAttribute('aria-labelledby','theme-editor-title');pointers.clear();gesture=null;button('choose').focus({preventScroll:true});}
 function openCrop(source){pending={...source,state:{...source.state}};main.hidden=true;cropPanel.hidden=false;$('.theme-crop-error').textContent='';dialog.setAttribute('aria-labelledby','theme-crop-title');cropImage.src=source.url;drawCrop();viewport.focus({preventScroll:true});}
 function discardPending(){if(pending&&pending.url!==applied?.url)URL.revokeObjectURL(pending.url);pending=null;showMain();}
 async function chooseFile(imageFile){
  if(!imageFile||busy)return;
  clearError();busy=true;button('choose').disabled=true;renderPhoto();
  const url=URL.createObjectURL(imageFile),img=new Image();
  try{
   img.src=url;await img.decode();if(!alive){URL.revokeObjectURL(url);return;}
   if(!img.naturalWidth||!img.naturalHeight)throw new Error('empty image');
   openCrop({url,img,state:createSquareCrop(img.naturalWidth,img.naturalHeight)});
  }catch{URL.revokeObjectURL(url);if(alive)report('This photo could not be opened. Try a JPG, PNG or another image.');}
  finally{busy=false;if(alive){button('choose').disabled=false;renderPhoto();}file.value='';}
 }
 function applyPhoto(){
  if(!pending)return;
  try{
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
   const context=canvas.getContext('2d');if(!context)throw new Error('canvas unavailable');
   const box=squareCropSource(pending.state);context.fillStyle='#FBF6ED';context.fillRect(0,0,512,512);context.drawImage(pending.img,box.x,box.y,box.side,box.side,0,0,512,512);
   const value=canvas.toDataURL('image/jpeg',.9);
   if(applied&&applied.url!==pending.url)URL.revokeObjectURL(applied.url);
   applied=pending;pending=null;photo=value;renderPhoto();showMain();
  }catch{$('.theme-crop-error').textContent='The photo could not be cropped. Try choosing it again.';}
 }
 function beginGesture(){
  const points=[...pointers.values()];if(!points.length||!pending){gesture=null;return;}
  const rect=viewport.getBoundingClientRect();
  gesture={state:{...pending.state},points,rect};
 }
 listen(viewport,'pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;event.preventDefault();viewport.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});beginGesture();});
 listen(viewport,'pointermove',event=>{
  if(!pointers.has(event.pointerId)||!gesture||!pending)return;event.preventDefault();pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  const now=[...pointers.values()],start=gesture.points,{width,left,top}=gesture.rect;
  if(now.length>1&&start.length>1){
   const midpoint=points=>({x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2}),a=midpoint(start),b=midpoint(now),distance=points=>Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);
   const state=zoomSquareCrop(gesture.state,gesture.state.zoom*distance(now)/Math.max(1,distance(start)),(a.x-left)/width-.5,(a.y-top)/width-.5);
   pending.state=panSquareCrop(state,(b.x-a.x)/width,(b.y-a.y)/width);
  }else pending.state=panSquareCrop(gesture.state,(now[0].x-start[0].x)/width,(now[0].y-start[0].y)/width);
  drawCrop();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(viewport,type,event=>{pointers.delete(event.pointerId);beginGesture();});
 listen(viewport,'keydown',event=>{if(!pending||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const amount=event.shiftKey ? .1 : .025;pending.state=panSquareCrop(pending.state,event.key==='ArrowLeft'?-amount:event.key==='ArrowRight'?amount:0,event.key==='ArrowUp'?-amount:event.key==='ArrowDown'?amount:0);drawCrop();});
 listen(viewport,'wheel',event=>{if(!pending)return;event.preventDefault();const rect=viewport.getBoundingClientRect();pending.state=zoomSquareCrop(pending.state,pending.state.zoom*Math.exp(-event.deltaY*.002),(event.clientX-rect.left)/rect.width-.5,(event.clientY-rect.top)/rect.width-.5);drawCrop();},{passive:false});
 listen(zoom,'input',()=>{if(pending){pending.state=zoomSquareCrop(pending.state,Number(zoom.value));drawCrop();}});
 listen(file,'change',()=>chooseFile(file.files?.[0]));
 listen(form,'input',event=>{clearError();if(event.isComposing)return;const issue=themeTextIssue(form.elements['theme-name'].value,form.elements['theme-description'].value,{required:false});if(issue)report(issue.error,issue.field,false);});
 listen(dialog,'click',event=>{
  const target=event.target.closest('[data-theme-action]');if(!target||target.disabled)return;
  switch(target.dataset.themeAction){
   case 'choose':file.click();break;
   case 'preview':if(applied)openCrop(applied);else file.click();break;
   case 'adjust':if(applied)openCrop(applied);break;
   case 'remove':if(applied)URL.revokeObjectURL(applied.url);applied=null;photo='';renderPhoto();break;
   case 'cancel':onCancel();break;
   case 'crop-cancel':discardPending();break;
   case 'apply':applyPhoto();break;
   case 'zoom-in':case 'zoom-out':if(pending){pending.state=zoomSquareCrop(pending.state,pending.state.zoom+(target.dataset.themeAction==='zoom-in'?.2:-.2));drawCrop();}break;
  }
 });
 listen(dialog,'cancel',event=>{event.preventDefault();if(!cropPanel.hidden)discardPending();else onCancel();});
 listen(form,'submit',async event=>{
  event.preventDefault();if(busy)return;clearError();
  const title=form.elements['theme-name'].value.trim().replace(/\s+/g,' '),description=form.elements['theme-description'].value.trim();
  const issue=themeTextIssue(title,description);if(issue){report(issue.error,issue.field);return;}
  const submit=$('[form="theme-editor-form"]');busy=true;submit.disabled=true;submit.textContent='Creating theme…';
  try{const result=await onSave({title,description,photo});if(alive&&result?.error)report(result.error,result.field);}
  catch{if(alive)report('The theme could not be saved. Your details are still here. Try again.');}
  finally{busy=false;if(alive){submit.disabled=false;submit.textContent='Create theme';}}
 });
 const observer=new ResizeObserver(drawCrop);observer.observe(viewport);
 return {
  focus(){form.elements['theme-name'].focus({preventScroll:true});},
  loadFile:chooseFile,
  destroy(){alive=false;events.abort();observer.disconnect();for(const url of new Set([applied?.url,pending?.url].filter(Boolean)))URL.revokeObjectURL(url);dialog.classList.remove('theme-editor-dialog');}
 };
}
