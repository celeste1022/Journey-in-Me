"""Rebuild legacy Practice artwork from its editable scene metadata.

Text in the old exports was outlined, so CSS could not theme it. The scene
metadata retains text, shapes and coordinates. Keep that coordinate contract
with app.js while rendering Quiet Sand type, surfaces and chamfered actions.
"""
import html
import json
from pathlib import Path

COLORS = {
    '#ffffff': '#F3EBDD', '#fff': '#F3EBDD', '#fbf6eb': '#F3EBDD',
    '#f6f6f2': '#F3EBDD', '#303d35': '#363A32', '#303730': '#363A32',
    '#344e41': '#4F6557', '#526d48': '#4F6557', '#657065': '#68675B',
    '#60685e': '#68675B', '#dce1d8': '#D9CDBB', '#f3f5ef': '#FBF6ED',
    '#dde6d6': '#E7E4D5', '#dfe6d9': '#E7E4D5', '#eceeea': '#E3DBCE',
    '#a4aaa1': '#79766D', '#a85849': '#974E43',
}
ACTION_LABELS = {
    'Save', 'Start recording', 'Resume', 'Stop recording', 'Use voice',
    'Write instead', 'Make voice into Card', 'Create Card', 'View Card',
    'Done', 'Try again', 'Reflect today', 'Edit reflection', 'Keep reflection',
    'Delete reflection', 'Delete record', 'Remove recording', 'Practice together',
    'Discover', 'Set as focus', 'Choose a session', 'Allow', 'Not now',
    'Open Settings', 'Keep editing', 'Back to editing', 'Continue editing',
    'Save draft & leave', 'Keep draft & leave', 'Keep recording', 'Record again',
    'Keep this recording', 'Try recording again', 'Resume recording',
    'Finish with this recording', 'Keep record', 'Cancel', 'Listen',
}


def color(value):
    return COLORS.get(str(value).lower(), value)


def contains(box, node):
    return (box['x'] <= node['x'] < box['x'] + box['w']
            and box['y'] <= node['y'] < box['y'] + box['h'])


def chamfer(x, y, width, height, cut=6):
    return ' '.join(f'{px:g},{py:g}' for px, py in [
        (x+cut,y),(x+width-cut,y),(x+width,y+cut),
        (x+width,y+height-cut),(x+width-cut,y+height),
        (x+cut,y+height),(x,y+height-cut),(x,y+cut)])


def render_scene(scene):
    nodes = scene['nodes']
    actions = []
    for node in nodes:
        if node['kind'] != 'text' or node['text'] not in ACTION_LABELS:
            continue
        boxes = [r for r in nodes if r['kind'] == 'rect' and r['w'] > 65
                 and 32 <= r['h'] <= 76 and contains(r, node)]
        if boxes:
            box = min(boxes, key=lambda r: r['w'] * r['h'])
            if box not in actions:
                actions.append(box)
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{scene["w"]}" '
             f'height="{scene["h"]}" viewBox="{scene["x"]} {scene["y"]} {scene["w"]} {scene["h"]}">',
             f'<rect x="{scene["x"]}" y="{scene["y"]}" width="{scene["w"]}" height="{scene["h"]}" fill="#F3EBDD"/>']
    for node in nodes:
        kind = node['kind']
        if kind == 'rect':
            x,y,w,h = (node[k] for k in ['x','y','w','h'])
            fill,stroke = color(node.get('fill','none')),color(node.get('stroke','none'))
            if node in actions:
                primary = node.get('fill','').lower() in ['#dde6d6','#344e41','#526d48']
                fill = '#4F6557' if primary else '#FBF6ED'
                stroke = '#4F6557'
                parts.append(f'<polygon points="{chamfer(x+.5,y+.5,w-1,h-1)}" fill="{fill}" stroke="{stroke}"/>')
            else:
                radius = node.get('radius',0)
                if w > 90 and 60 < h < scene['h']-80 and radius:
                    radius = 16
                parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke}" stroke-width="{node.get("strokeWidth",1)}"/>')
        elif kind == 'path':
            points = node.get('points',[])
            if not points:
                continue
            d = 'M' + ' L'.join(f'{p[0]} {p[1]}' for p in points)
            parts.append(f'<path d="{d}" fill="none" stroke="{color(node.get("color","#363A32"))}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>')
        elif kind == 'text':
            text = node['text']
            size = node.get('size',17)
            action = next((r for r in actions if contains(r,node)), None)
            primary = action and action.get('fill','').lower() in ['#dde6d6','#344e41','#526d48']
            if action:
                size,line,weight = 17,24,600
            elif size >= 28:
                size,line,weight = 28,36,400
            elif size >= 21:
                size,line,weight = 22,32,400
            elif size >= 16:
                size,line,weight = 17,24,500 if node.get('bold') else 400
            elif size >= 13:
                size,line,weight = 15,22,400
            else:
                size,line,weight = 13,20,400
            serif = node.get('serif') and not action
            family = "ui-serif, 'New York', 'FangSong', 'Songti SC', serif" if serif else "-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif"
            ink = '#FBF6ED' if primary else '#4F6557' if action else color(node.get('color','#363A32'))
            x,y,w,h = (node[k] for k in ['x','y','w','h'])
            if action:
                x,y,w,h = (action[k] for k in ['x','y','w','h'])
                align = 'center'
            else:
                h = max(h, line * (text.count('\n')+1))
                align = node.get('align','left')
            style = (f'font:{weight} {size}px/{line}px {family};color:{ink};'
                     f'text-align:{align};white-space:pre-wrap;overflow-wrap:anywhere;'
                     'height:100%;box-sizing:border-box;')
            if action:
                style += 'display:flex;align-items:center;justify-content:center;padding:0 12px;'
            parts.append(f'<foreignObject x="{x}" y="{y}" width="{w}" height="{h+2}"><div xmlns="http://www.w3.org/1999/xhtml" style="{html.escape(style,quote=True)}">{html.escape(text)}</div></foreignObject>')
    parts.append('</svg>')
    return '\n'.join(parts)


def apply_practice_surfaces(practice):
    practice = Path(practice)
    text = (practice/'screens.js').read_text()
    scenes = json.loads(text.removeprefix('const SCREENS=').rstrip(';\n'))
    for scene in scenes.values():
        (practice/scene['file']).write_text(render_scene(scene))
        scene['file'] += '?design=quiet-sand-20261203'
    (practice/'screens.js').write_text('const SCREENS='+json.dumps(scenes,ensure_ascii=False)+';')
