import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryCardLayout,memoryCaptions,themeTextIssue,themeTextLength} from '../dist/memory-card-rules.js';

test('new cards extend the same composition without moving the earlier cards',()=>{
 const initial=memoryCardLayout(6),expanded=memoryCardLayout(18);
 assert.deepEqual(expanded.slots.slice(0,6),initial.slots);
 assert.equal(expanded.slots.length,18);
 for(const column of [0,1]){
  const cards=expanded.slots.filter(card=>card.column===column);
  for(let i=1;i<cards.length;i++)assert.ok(cards[i].top>=cards[i-1].top+cards[i-1].height+12);
 }
 for(const card of expanded.slots){assert.ok(card.top+card.height<=expanded.height);assert.ok(Math.abs(card.angle)<3);}
});
test('new cards choose the shorter column and keep the finite size set',()=>{
 for(let count=7;count<=30;count++){
  const before=memoryCardLayout(count-1),after=memoryCardLayout(count),last=after.slots.at(-1);
  const bottom=column=>Math.max(...before.slots.filter(card=>card.column===column).map(card=>card.top+card.height));
  assert.equal(last.column,bottom(0)<=bottom(1)?0:1);
  assert.ok([154,160,164,172,180].includes(last.height));
 }
});
test('title and caption budgets cover English, Chinese and mixed text',()=>{
 assert.equal(themeTextLength('我们的晨间仪式'),14);
 assert.equal(themeTextLength('Sunday 的茶'),11);
 assert.equal(themeTextIssue('A'.repeat(20),'B'.repeat(18)),null);
 assert.equal(themeTextIssue('中'.repeat(10),'文'.repeat(9)),null);
 assert.equal(themeTextIssue('中'.repeat(11),'')?.field,'name');
 assert.equal(themeTextIssue('My theme','A'.repeat(19))?.field,'description');
 assert.equal(themeTextIssue('','')?.field,'name');
 assert.equal(themeTextIssue('','',{required:false}),null);
 assert.ok(memoryCaptions.every(caption=>themeTextLength(caption)<=18));
});
