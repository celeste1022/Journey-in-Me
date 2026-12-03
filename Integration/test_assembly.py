"""Check the combined release and preserve original demo source files."""
import sys
import html
import re
import tempfile
import json
import xml.etree.ElementTree as ET
from pathlib import Path
from assemble import assemble

main, personal = map(Path, sys.argv[1:])
original = (main/'Create-V1/dist/index.html').read_bytes()
with tempfile.TemporaryDirectory() as temp:
    out=Path(temp)/'site'
    assemble(main,personal,out)
    for route in ['home','practice','create','share','my','my-friend','connect-device','practice/create']:
        page=out/route/'index.html'
        assert page.is_file(),route
        assert ('journey-frame.js' if route!='practice/create' else 'journey-navigation.js') in page.read_text(),route
    home=(out/'home/content.html').read_text()
    assert 'sandbox="allow-scripts"' in home
    assert "channel:'journey-navigate'" in html.unescape(home)
    inner=html.unescape(re.search(r'srcdoc="([\s\S]*?)"\s*>',home).group(1))
    assert "el.setAttribute('role','link')" in inner
    assert "e.source!==f.contentWindow" in home
    for module in ['home','practice','create','share','my','my-friend','connect-device']:
        shell=(out/module/'index.html').read_text()
        assert shell.count('class="journey-phone"')==1,module
        assert shell.count('class="journey-nav"')==1,module
        assert (out/module/'content.html').is_file(),module
    assert 'grid-template-rows:var(--frame-status) minmax(0,1fr) var(--frame-nav)' in (out/'journey-frame.css').read_text()
    assert (out/'create/assets/mist-ambient.m4a').is_file()
    assert (out/'practice/create/assets/mist-ambient.m4a').is_file()
    assert (out/'my-friend/reminder-options/index.html').is_file()
    assert "location.replace(legacy?" in (out/'index.html').read_text()
    assert "location.assign('../home/')" in (out/'connect-device/app.mjs').read_text()
    assert "flow.goto('recovery')" in (out/'connect-device/app.mjs').read_text()
    assert "creativity:'../create/?from=my#/library'" in (out/'my/my.js').read_text()
    assert "journey-device" in (out/'my/my.js').read_text()
    # Theme content and phone chrome independently; My's content rules must
    # never pad the outer phone. The opaque Home needs an inline stylesheet.
    assert 'Quiet Sand 1.0' in inner
    for module in ['home','practice','share','my','my-friend','connect-device']:
        assert 'quiet-sand.css' in (out/module/'index.html').read_text(),module
        assert 'quiet-sand.css' in (out/module/'content.html').read_text(),module
        assert 'data-journey-module=' not in (out/module/'index.html').read_text(),module
    assert 'quiet-sand.css' not in (out/'create/content.html').read_text()
    scenes=json.loads((personal/'Practice/screens.js').read_text().removeprefix('const SCREENS=').rstrip(';\n'))
    for key,scene in scenes.items():
        root=ET.fromstring((out/'practice'/scene['file']).read_text())
        text_nodes=root.findall('.//{http://www.w3.org/1999/xhtml}div')
        assert [n.text or '' for n in text_nodes]==[n['text'] for n in scene['nodes'] if n['kind']=='text'],key
        assert root.get('viewBox')==f'{scene["x"]} {scene["y"]} {scene["w"]} {scene["h"]}',key
assert (main/'Create-V1/dist/index.html').read_bytes()==original
print('Integration: all 7 modules, legacy URLs, device handoff and original assets verified')
