"""Run with python3 scripts/project-atlas/render.py after npm ci and Playwright Chromium setup.

Render the 531-model project snapshot in registry order by latitude. The two
WebPs and the labels must be replaced together. No game server is needed.
"""
import base64
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PROJECT = ROOT / 'public/project'


def local_file(route):
    url = urlsplit(route.request.url)
    if url.netloc != 'atlas.invalid':
        return route.abort()
    path = url.path.lstrip('/')
    if path in ('render.html', 'procedural.mjs'):
        base = HERE
    elif path.startswith('node_modules/three/'):
        base = (ROOT / 'node_modules/three').resolve()
        path = path.removeprefix('node_modules/three/')
    elif path.startswith('src/'):
        base = ROOT
    else:
        base = ROOT / 'public'
    target = (base / path).resolve()
    if not target.is_relative_to(base) or not target.is_file():
        return route.abort()
    mime = 'text/javascript' if target.suffix in ('.js', '.mjs') else None
    route.fulfill(path=target, content_type=mime)


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page()
    page.route('**/*', local_file)
    page.on('pageerror', lambda error: print(error, flush=True))
    page.on('console', lambda msg: print(msg.text, flush=True) if msg.type == 'log' else None)
    page.goto('https://atlas.invalid/render.html')
    page.wait_for_function('window.run !== undefined')
    data = page.evaluate('run()')
    browser.close()

names = data['names']
assert len(names) == 531 and all(names)
script = PROJECT / 'atlas.js'
translations = json.loads((ROOT / 'public/i18n/en.json').read_text())
translations.update(json.loads((HERE / 'labels.json').read_text()))
english = [translations[n] for n in names]
encode = lambda values: json.dumps(values, ensure_ascii=False, separators=(',', ':'))
labels = 'english ? ' + encode(english) + ' : ' + encode(names)

updated, count = re.subn(r'const names = .*?;\n', lambda _: 'const names = ' + labels + ';\n', script.read_text())
assert count == 1
for key, name in [('atlas', 'landmarks-full'), ('thumb', 'landmarks')]:
    assert data[key].startswith('data:image/webp;base64,')
    (PROJECT / 'img' / (name + '.webp')).write_bytes(base64.b64decode(data[key].split(',')[1]))
script.write_text(updated)
