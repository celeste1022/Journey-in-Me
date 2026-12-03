/* Author a self-contained Home review from the existing product's exact copy. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const input=fs.readFileSync(process.argv[2],'utf8');
const decode=s=>s.replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const embedded=/srcdoc="([\s\S]*?)"\s*>/.exec(input);
const inner=embedded?decode(embedded[1]):input;
const phone={innerHTML:''};
const context={root:{querySelector:()=>phone}};
vm.runInNewContext(inner.slice(inner.indexOf('const icon ='),inner.indexOf('const viewport=phone.querySelector')),context);
const library={};vm.runInNewContext(fs.readFileSync(path.join(root,'Create-V1/dist/assets/lucide.min.js'),'utf8'),library);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let content=phone.innerHTML.replace(/<i\b([^>]*data-lucide="([^"]+)"[^>]*)><\/i>/g,(_,attrs,name)=>{
 const key=name.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join('');
 const nodes=library.lucide.icons[key];if(!nodes)throw Error('Missing existing icon '+name);
 const className=/class="([^"]*)"/.exec(attrs)?.[1]||'';
 return '<svg class="'+className+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+nodes.map(([tag,a])=>'<'+tag+' '+Object.entries(a).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+'/>').join('')+'</svg>';
});
// Use the actual shared navigation's approved icons, without adding another set.
const frame=fs.readFileSync(path.join(root,'Integration/frame.py'),'utf8');
const paths={};for(const name of ['Home','Practice','Create','Share'])paths[name]=new RegExp(" '"+name+"':'([^']+)'",'m').exec(frame)[1];
content=content.replace(/(<div class="hj-nav-item">)[\s\S]*?(<span>(Home|Practice|Create|Share)<\/span><\/div>)/g,(_,open,close,name)=>open+'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>'+close);
// This is a visual review: internal controls are inert, outer controls are native CSS radios.
content=content.replace(/<button\b([^>]*)>/g,'<span $1>').replace(/<\/button>/g,'</span>');
content=content.replace(/\s(?:id|aria-describedby)="[^"]*"/g,'');
const template=fs.readFileSync(path.join(__dirname,'home-quiet-template.html'),'utf8').replace(/<!-- TEMPLATE-PREVIEW-GUARD -->[\s\S]*?<!-- \/TEMPLATE-PREVIEW-GUARD -->\n?/, '');
const license=fs.readFileSync(path.join(root,'Create-V1/dist/assets/lucide-LICENSE.txt'),'utf8');
const result=template.replaceAll('<!-- HOME -->',content).replace('<head>','<head>\n<!-- Inline Lucide icons\n'+license+'\n-->');
if(result.includes('<!-- HOME -->')||result.includes('<script'))throw Error('Review must stay self-contained and static');
fs.writeFileSync(path.join(__dirname,'home-quiet.html'),result);
fs.writeFileSync('/private/tmp/business-mockup-3.html',result);
console.log('Wrote Home comparison with original copy and inline product icons.');
