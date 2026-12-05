export const defaultThemeIllustration=new URL('assets/memory-illustrations/custom-theme-v1.png',import.meta.url).href;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

// Positions use viewport-width units, so resizing the square keeps the same crop.
export function createSquareCrop(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new Error('This image has no usable size.');
 return {width,height,zoom:1,x:0,y:0};
}
export function constrainCrop(crop){
 const zoom=clamp(crop.zoom,1,4),scale=Math.max(1/crop.width,1/crop.height)*zoom;
 const limitX=(crop.width*scale-1)/2,limitY=(crop.height*scale-1)/2;
 return {...crop,zoom,x:clamp(crop.x,-limitX,limitX),y:clamp(crop.y,-limitY,limitY)};
}
export function panSquareCrop(crop,dx,dy){return constrainCrop({...crop,x:crop.x+dx,y:crop.y+dy});}
export function zoomSquareCrop(crop,zoom,focusX=0,focusY=0){
 const next=clamp(zoom,1,4),ratio=next/crop.zoom;
 return constrainCrop({...crop,zoom:next,x:focusX-(focusX-crop.x)*ratio,y:focusY-(focusY-crop.y)*ratio});
}
export function squareCropSource(crop){
 const value=constrainCrop(crop),scale=Math.max(1/value.width,1/value.height)*value.zoom,side=1/scale;
 return {x:clamp((value.width-side)/2-value.x/scale,0,value.width-side),y:clamp((value.height-side)/2-value.y/scale,0,value.height-side),side};
}
