export const themeTextLimits={title:20,description:18};
export const memoryCaptions=['Which moment?','How do you feel?','What sparked?','Who feels close?','What changed?','For another day'];

// Latin letters/spaces use one unit; full-width characters and emoji use two.
// This gives a 20-English / 10-Chinese title and 18-English / 9-Chinese caption.
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
export function themeTextLength(text){
 const parts=segmenter?[...segmenter.segment(text)].map(part=>part.segment):Array.from(text);
 return parts.reduce((sum,part)=>sum+(/^[\u0020-\u024f]+$/u.test(part)?1:2),0);
}
export function themeTextIssue(title,description,{required=true}={}){
 if(required&&!title.trim())return {field:'name',error:'Enter a theme name to continue.'};
 if(themeTextLength(title)>themeTextLimits.title)return {field:'name',error:'Use up to 20 English or 10 Chinese characters for the theme name.'};
 if(themeTextLength(description)>themeTextLimits.description)return {field:'description',error:'Use up to 18 English or 9 Chinese characters for the description.'};
 return null;
}

const patterns=[
 {column:0,height:172,angle:-2.2},{column:1,height:154,angle:2.3},
 {column:0,height:154,angle:1.2},{column:1,height:180,angle:-2.1},
 {column:0,height:164,angle:-1.3},{column:1,height:160,angle:2.5}
];
export function memoryCardLayout(count){
 const bottoms=[0,12],slots=[];
 for(let index=0;index<count;index++){
  const pattern=patterns[index%patterns.length],column=index<6?pattern.column:bottoms[0]<=bottoms[1]?0:1;
  const top=bottoms[column];
  slots.push({left:column===0?0:55,width:column===0?55.5:45,top,height:pattern.height,angle:pattern.angle,column});
  bottoms[column]=top+pattern.height+12;
 }
 return {height:Math.max(0,...bottoms)-12,slots};
}
