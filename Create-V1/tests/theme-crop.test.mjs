import test from 'node:test';
import assert from 'node:assert/strict';
import {createSquareCrop,panSquareCrop,zoomSquareCrop,squareCropSource} from '../dist/theme-crop.js';
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);

test('landscape and portrait start with a centered square that fills the viewport',()=>{
 assert.deepEqual(squareCropSource(createSquareCrop(1600,900)),{x:350,y:0,side:900});
 assert.deepEqual(squareCropSource(createSquareCrop(900,1600)),{x:0,y:350,side:900});
});
test('dragging stops at source edges and never reveals empty pixels',()=>{
 for(const [width,height] of [[1600,900],[900,1600],[900,900]]){
  for(const direction of [-1,1]){
   const state=panSquareCrop(zoomSquareCrop(createSquareCrop(width,height),2),direction*100,direction*100),box=squareCropSource(state);
   assert.ok(box.x>=0&&box.y>=0);assert.ok(box.x+box.side<=width+1e-8);assert.ok(box.y+box.side<=height+1e-8);
  }
 }
});
test('zooming at the pinch center keeps that source point under the fingers',()=>{
 const crop=zoomSquareCrop(createSquareCrop(1200,1200),2),next=zoomSquareCrop(crop,3,.15,-.1);
 const before=squareCropSource(crop),after=squareCropSource(next);
 near(before.x+(.5+.15)*before.side,after.x+(.5+.15)*after.side);
 near(before.y+(.5-.1)*before.side,after.y+(.5-.1)*after.side);
});
test('zoom limits and returning to the minimum restore a valid full-cover crop',()=>{
 let crop=zoomSquareCrop(createSquareCrop(1600,900),20);assert.equal(crop.zoom,4);
 crop=panSquareCrop(crop,100,-100);crop=zoomSquareCrop(crop,0);
 assert.equal(crop.zoom,1);const box=squareCropSource(crop);near(box.side,900);near(box.y,0);assert.ok(box.x>=0&&box.x<=700);
 assert.throws(()=>createSquareCrop(0,100));
});
