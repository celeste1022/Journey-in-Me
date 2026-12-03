"""Apply canonical Quiet Sand styles to assembled output, never upstream sources."""
from pathlib import Path
import html
import re
from practice_surfaces import apply_practice_surfaces

RELEASE = 'quiet-sand-20261203'


def version_assets(content):
    def replace(match):
        url = match[2]
        if url.startswith(('http:', 'https:', '//', 'data:', 'blob:')):
            return match[0]
        if not re.search(r'\.(?:css|m?js)(?:\?|$)', url):
            return match[0]
        return match[1]+url+('&' if '?' in url else '?')+'design='+RELEASE+match[3]
    return re.sub(r'''(<(?:script|link)\b[^>]*?\b(?:src|href)=["'])([^"']+)(["'])''', replace, content)


def apply_design_system(target, integration):
    target, integration = Path(target), Path(integration)
    css = (integration/'design-system/quiet-sand.css').read_text() + '\n' + (integration/'design-system/modules.css').read_text()
    (target/'quiet-sand.css').write_text(css)
    (target/'quiet-sand-landscape.svg').write_bytes((integration/'design-system/landscape.svg').read_bytes())
    for page in target.rglob('*.html'):
        # Create already has the approved implementation, including its overrides.
        if page.relative_to(target).parts[0] == 'create' or 'practice/create' in page.relative_to(target).as_posix():
            page.write_text(version_assets(page.read_text()))
            continue
        content = page.read_text()
        # Home's isolated document only permits inline assets.
        match = re.search(r'srcdoc="([\s\S]*?)"\s*>', content)
        if match:
            inner = html.unescape(match.group(1))
            # The Home fragment deliberately omits head/body closing tags.
            style = '<style>'+css+'</style>'
            inner = inner.replace('</body>', style+'</body>') if '</body>' in inner else inner+style
            content = content[:match.start(1)] + html.escape(inner, quote=True) + content[match.end(1):]
        prefix = '../' * len(page.relative_to(target).parts[:-1])
        style = '<link rel="stylesheet" href="'+prefix+'quiet-sand.css">'
        if '</head>' in content:
            content = content.replace('</head>', style+'</head>')
        else:
            content += style
        # Some original prototypes omit the html element altogether.
        module = page.relative_to(target).parts[0]
        if module in ['my', 'my-friend', 'share', 'practice', 'connect-device'] and 'data-journey-module=' not in content and 'class="journey-phone"' not in content:
            content = content.replace('<html', '<html data-journey-module="'+module+'"', 1)
        page.write_text(version_assets(content))
    # Preserve all existing reflection persistence, voice handoff and save behavior.
    app = target/'practice/app.js'
    code = app.read_text()
    start = code.index('function writing(){')
    end = code.index('\nfunction ', start+1)
    code = code[:start]+'''function writing(){
 scene.innerHTML='';scene.dataset.qsNative='true';scene.style.height='auto';
 const backButton=el('button','qs-reflection-back');backButton.textContent='Back';backButton.onclick=back;scene.append(backButton);
 const card=el('section','qs-reflection');
 const label=el('p','qs-reflection-label');label.textContent='Today’s reflection';
 const questionEl=el('h1','qs-reflection-question');questionEl.id='reflection-question';questionEl.textContent=draft.q||question;
 const input=el('textarea');input.value=draft.text||'';input.placeholder='A moment of thought, just for you…';input.setAttribute('aria-labelledby','reflection-question');
 const save=el('button','primary');save.textContent='Save';save.disabled=!input.value.trim()&&!draft.voice;save.onclick=()=>saveRecord();
 input.oninput=()=>{draft.text=input.value;persist();save.disabled=!input.value.trim()&&!draft.voice};
 const voice=el('button','secondary');voice.textContent='Use voice';voice.onclick=()=>show('02a-ready-0');
 card.append(label,questionEl,input,save,voice);scene.append(card);
}''' + code[end:]
    # Reset auto height when leaving the rebuilt responsive writing screen.
    # Remove the old absolute question overlay; native heading already uses draft.q.
    code=code.replace("writing();if(draft.q!==question)replace(24,148,342,104,draft.q,{fontFamily:'Georgia',fontSize:'25px'});", "writing();")
    code=code.replace("current=key;document.querySelector", "current=key;delete scene.dataset.qsNative;document.querySelector")
    code=code.replace("function applyLayout(){", "function applyLayout(){if(scene.dataset.qsNative)return;")
    code=code.replace("view.scrollTop=1180;toast('Saved to reflections')", "document.getElementById('today-reflection')?.scrollIntoView({block:'nearest'});toast('Saved to reflections')")
    code=code.replace("home();hit('Use voice',()=>{prepareToday();show('02a-ready-0')})", "home();")
    start=code.index('function home(){')
    end=code.index('\nfunction ',start+1)
    code=code[:start]+(integration/'design-system/practice-home.js').read_text()+code[end:]
    app.write_text(code)
    apply_practice_surfaces(target/'practice')
