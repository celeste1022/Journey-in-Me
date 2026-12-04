// Expand the paper surface while both pages' contents keep their own scale.
const duration=400;
const easing='cubic-bezier(.2,0,0,1)';
const entrySelector='.create-overview .creation-entry,.create-overview .creation-links button';
let pendingSource=null,returnOrigin=null,active=null;

export function paperIntent(source){
 pendingSource=source?.closest?.(entrySelector)||null;
}

export function cancelPaperTransition(){active?.cancel()}

// Freeze the visible page before render replaces its DOM. Computed paint and
// layout values keep snapshots independent of route selectors and viewport rules.
const snapshotProperties=[
 'display','position','box-sizing','width','height','min-width','min-height','max-width','max-height',
 'top','right','bottom','left','margin','padding','gap','row-gap','column-gap',
 'flex-direction','flex-wrap','flex-grow','flex-shrink','flex-basis','align-items','align-self','justify-content',
 'grid-template-columns','grid-template-rows','grid-column','grid-row',
 'font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-transform','white-space',
 'color','background-color','background-image','background-size','background-position','background-repeat',
 'border','border-radius','box-shadow','opacity','overflow','object-fit','object-position',
 'fill','stroke','stroke-width','stroke-linecap','stroke-linejoin'
];
function snapshot(element){
 const copy=element.cloneNode(true);
 const originals=[element,...element.querySelectorAll('*')];
 const copies=[copy,...copy.querySelectorAll('*')];
 originals.forEach((node,index)=>{
  const target=copies[index],style=getComputedStyle(node);
  for(const property of snapshotProperties)target.style.setProperty(property,style.getPropertyValue(property));
  target.style.setProperty('transition','none','important');
  target.style.setProperty('animation','none','important');
  target.removeAttribute('id');target.removeAttribute('autofocus');
 });
 copy.setAttribute('aria-hidden','true');copy.inert=true;
 Object.assign(copy.style,{position:'absolute',top:'0',left:'0',right:'auto',bottom:'auto',margin:'0',opacity:'1',visibility:'visible',transform:'none',pointerEvents:'none'});
 const scrolls=originals.map((node,index)=>({index,top:node.scrollTop,left:node.scrollLeft})).filter(s=>s.top||s.left);
 return {element:copy,restoreScroll:()=>scrolls.forEach(s=>{copies[s.index].scrollTop=s.top;copies[s.index].scrollLeft=s.left})};
}
function contentOnly(card){
 // The moving paper owns its edge. Keep border widths for content alignment,
 // but prevent the fixed-size content copy from painting a second card frame.
 for(const [property,value] of Object.entries({
  'border-color':'transparent','background-color':'transparent',
  'background-image':'none','box-shadow':'none','outline':'none'
 }))card.element.style.setProperty(property,value,'important');
 return card;
}
function bounds(element,root){
 const rect=element.getBoundingClientRect(),parent=root.getBoundingClientRect();
 const left=Math.max(0,rect.left-parent.left),top=Math.max(0,rect.top-parent.top);
 const right=Math.min(parent.width,rect.right-parent.left),bottom=Math.min(parent.height,rect.bottom-parent.top);
 if(right<=left||bottom<=top)return null;
 return {left,top,right,bottom,width:right-left,height:bottom-top};
}
function originFor(element){
 return element.dataset.action?{attribute:'data-action',value:element.dataset.action}:{attribute:'data-go',value:element.dataset.go};
}
function findOrigin(root,origin){
 return [...root.querySelectorAll(entrySelector)].find(element=>element.getAttribute(origin.attribute)===origin.value);
}
function available(root){
 return typeof root.animate==='function'&&typeof CSS!=='undefined'&&CSS.supports('clip-path','inset(0px round 14px)');
}

export function capturePaperTransition(root,route,previousRoute,reduced){
 cancelPaperTransition();
 const source=pendingSource;pendingSource=null;
 if(route===previousRoute)return null;
 if(reduced||!available(root)){returnOrigin=null;return null}
 const view=root.querySelector('.view');
 if(!view)return null;
 if(previousRoute==='create'&&route!=='create'&&source?.isConnected&&root.contains(source)){
  const rect=bounds(source,root);if(!rect)return null;
  returnOrigin=originFor(source);
  return {kind:'open',rect,page:snapshot(view),card:snapshot(source)};
 }
 if(route==='create'&&previousRoute&&returnOrigin){
  const origin=returnOrigin;returnOrigin=null;
  return {kind:'close',origin,page:snapshot(view)};
 }
 return null;
}

function layer(root,className){
 const element=document.createElement('div');element.className=className;
 element.setAttribute('aria-hidden','true');element.inert=true;root.append(element);return element;
}
function clipping(rect){
 // calc() keeps the source attached to its real position when the shared host
 // hides/shows bottom navigation and changes the iframe's available height.
 return `inset(${rect.top}px calc(100% - ${rect.right}px) calc(100% - ${rect.bottom}px) ${rect.left}px round 14px)`;
}
const full='inset(0px 0px 0px 0px round 0px)';

export function playPaperTransition(root,view,transition){
 if(!transition||!view)return false;
 const closing=transition.kind==='close';
 const target=closing?findOrigin(root,transition.origin):null;
 const rect=closing&&target?bounds(target,root):transition.rect;
 if(!rect)return false;
 const card=closing?null:transition.card;
 const pageStyle=getComputedStyle(root.querySelector('.content')||root);
 const paper=pageStyle.backgroundColor;
 const targetStyle=target?getComputedStyle(target):null;
 const cardPaper=closing?(target.classList.contains('creation-entry')?targetStyle.backgroundColor:paper):'var(--card, #FBF6ED)';
 const stage=layer(root,'paper-motion-stage');
 const ghost=layer(root,'paper-motion-ghost');
 const old=transition.page.element;
 stage.append(old);transition.page.restoreScroll();
 if(card){ghost.append(card.element);card.restoreScroll()}
 Object.assign(ghost.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
 const previous={style:view.getAttribute('style'),inert:view.inert,targetVisibility:target?.style.visibility};
 const animations=[];
 let finished=false,startFrame=0;
 view.inert=true;root.classList.add('paper-motion-running');
 function animate(element,keyframes,options={}){
  const animation=element.animate(keyframes,{duration,easing,fill:'both',...options});animations.push(animation);return animation;
 }
 function cleanup(focus=false){
  if(finished)return;finished=true;
  cancelAnimationFrame(startFrame);
  animations.forEach(animation=>animation.cancel());stage.remove();ghost.remove();
  if(previous.style===null)view.removeAttribute('style');else view.setAttribute('style',previous.style);
  view.inert=previous.inert;
  if(target)target.style.visibility=previous.targetVisibility;
  root.classList.remove('paper-motion-running');
  if(active?.cancel===cancel)active=null;
  if(focus&&root.querySelector('.view')===view){
   const destination=closing?target:view.querySelector('h1,h2');
   if(destination){if(!closing)destination.tabIndex=-1;destination.focus({preventScroll:true})}
  }
 }
 const cancel=()=>cleanup(false);
 active={cancel};
 function start(){try{
  if(closing){
   // The host restores bottom navigation on hashchange. Measure after that
   // layout so compact-height cards receive the correct return destination.
   const content=view.querySelector('.content');if(content)content.scrollTop=transition.scrollTop||0;
   const destination=bounds(target,root);
   if(!destination){cleanup(true);return}
   const targetCard=contentOnly(snapshot(target));ghost.append(targetCard.element);targetCard.restoreScroll();
   Object.assign(ghost.style,{left:destination.left+'px',top:destination.top+'px',width:destination.width+'px',height:destination.height+'px'});
   const borderWidth=targetStyle.borderTopWidth;
   Object.assign(stage.style,{right:'auto',bottom:'auto',width:'100%',height:'100%',boxSizing:'border-box',borderStyle:'solid',borderWidth});
   // Resize the paper itself, including its border and corner radius. A clip
   // mask plus a framed destination copy made those edges move independently.
   animate(stage,[
    {left:'0px',top:'0px',width:'100%',height:'100%',borderRadius:'0px',backgroundColor:paper,borderColor:'transparent',boxShadow:'none'},
    {left:destination.left+'px',top:destination.top+'px',width:destination.width+'px',height:destination.height+'px',borderRadius:targetStyle.borderRadius,backgroundColor:cardPaper,borderColor:targetStyle.borderTopColor,boxShadow:targetStyle.boxShadow}
   ]);
   // The old page fades in place while the enclosing paper changes bounds.
   Object.assign(old.style,{left:'-'+borderWidth,top:'-'+borderWidth});
   animate(old,[{transform:'translate(0px,0px)'},{transform:`translate(${-destination.left}px,${-destination.top}px)`}]);
   animate(old,[{opacity:1},{opacity:0}],{duration:160,easing:'ease-out'});
   animate(view,[{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'});
   animate(ghost,[{opacity:0,offset:0},{opacity:0,offset:.38},{opacity:1,offset:.85},{opacity:1,offset:1}]);
  }else{
   Object.assign(view.style,{position:'relative',zIndex:'31',backgroundColor:paper});
   animate(view,[{clipPath:clipping(rect),backgroundColor:'var(--card, #FBF6ED)'},{clipPath:full,backgroundColor:paper}]);
   animate(stage,[{opacity:1},{opacity:0}],{duration:220,easing:'ease-out'});
   animate(ghost,[{opacity:1,offset:0},{opacity:1,offset:.1},{opacity:0,offset:.36},{opacity:0,offset:1}]);
   for(const child of view.children)animate(child,[{opacity:0,transform:'translateY(5px)',offset:0},{opacity:0,transform:'translateY(5px)',offset:.28},{opacity:1,transform:'translateY(0)',offset:.88},{opacity:1,transform:'translateY(0)',offset:1}]);
  }
  Promise.all(animations.map(animation=>animation.finished)).then(()=>cleanup(true),()=>cleanup(false));
 }catch{cleanup(true)}}
 if(closing){
  target.style.visibility='hidden';ghost.style.opacity='0';
  stage.style.zIndex='31';stage.style.backgroundColor=paper;
  let frames=0;
  function waitForHost(){
   // The shared phone changes its iframe height asynchronously on hashchange.
   // Keep the outgoing paper visible until navigation has actually returned.
   let waiting=false;
   try{waiting=window.frameElement?.closest('.journey-phone')?.classList.contains('journey-immersive')||false}catch{}
   if(waiting&&frames++<8){startFrame=requestAnimationFrame(waitForHost);return}
   start();
  }
  startFrame=requestAnimationFrame(waitForHost);
 }else start();
 return true;
}
