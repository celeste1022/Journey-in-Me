/* Responsive Practice landing. Existing state and destinations stay authoritative. */
function home(){
 scene.innerHTML='';scene.dataset.qsNative='true';scene.style.height='auto';
 const page=el('div','qs-practice-home');scene.append(page);
 const title=el('h1');title.textContent='Practice';page.append(title);
 const appointment=JSON.parse(localStorage.getItem('practice-appointment')||'null');
 const minutes=appointment?(new Date(appointment.startsAt)-Date.now())/60000:0;
 if(appointment?.state==='accepted'&&minutes>0&&minutes<=30){
  const reminder=el('button','qs-reminder');reminder.textContent=(appointment.cardName||'Practice together')+' · In '+Math.ceil(minutes)+' min';reminder.onclick=()=>together('details');page.append(reminder);
 }
 const courses=el('section','qs-course-list');courses.setAttribute('aria-label','Practices');
 for(const name of ['Evening calm','Quiet mind','Morning pause','Breathwork','Rest','Slow down','Feel at home','Be here','Soft mornings']){
  const button=el('button','qs-course-card');button.type='button';
  const artwork=el('img','qs-course-art');artwork.src='../quiet-sand-landscape.svg';artwork.alt='';button.append(artwork);
  const heading=el('h2');heading.textContent=name;
  const detail=el('span','qs-course-meta');detail.textContent=(name==='Quiet mind'?6:name==='Morning pause'?5:8)+' sessions';
  button.append(heading,detail);button.onclick=()=>{activeAlbum={name,author:name==='Quiet mind'?'Alex':name==='Morning pause'?'Noah':name==='Evening calm'?'Mia':'O’ ease',sessions:name==='Quiet mind'?6:name==='Morning pause'?5:8};show('base-07-1-0')};courses.append(button);
 }
 page.append(courses);
 const mates=el('button','secondary');mates.textContent='Practice mates';mates.onclick=()=>show('base-02-2-0');page.append(mates);
 calendar();const cal=scene.querySelector('.calendar');page.append(cal);
 const focus=el('button','qs-focus');const label=el('span','qs-course-meta');label.textContent='Today’s focus';const focusTitle=el('strong');focusTitle.textContent=localStorage.getItem('practice-focus')||'Letting go';focus.append(label,focusTitle);focus.onclick=()=>show('base-06-1-0');page.append(focus);
 const section=el('section','qs-reflection');section.id='today-reflection';
 const eyebrow=el('p','qs-reflection-label');eyebrow.textContent='Today’s reflection';
 const prompt=el('h2','qs-reflection-question');prompt.textContent=question;
 const saved=records.find(r=>r.id==='today');
 section.append(eyebrow,prompt);
 if(saved){const result=el('p','qs-saved-reflection');result.textContent=saved.text||'Voice reflection · '+fmt(saved.duration);section.append(result)}
 const write=el('button','primary');write.textContent=saved?'Edit reflection':'Write a reflection';write.onclick=()=>{prepareToday();show(draft.voice?'02-voice-1':'01a-writing-0')};
 const voice=el('button','secondary');voice.textContent='Use voice';voice.onclick=()=>{prepareToday();show('02a-ready-0')};
 const all=el('button','qs-text-action');all.textContent='All reflections';all.onclick=openLibrary;
 section.append(write,voice,all);page.append(section);
}
