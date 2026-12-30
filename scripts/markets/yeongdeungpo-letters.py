#!/usr/bin/env python3
"""The letter sheet of Yeongdeungpo market: one byte a pixel, the distance to the edge of the letter, so that letters stay sharp from close by.

Usage: python3 scripts/markets/yeongdeungpo-letters.py      (pip install fonttools brotli pillow numpy scipy)
Fonts: public/data/sign-fonts/ (SIL OFL 1.1, already in the repository). Words: public/markets/yeongdeungpo-plan.js.
Writes public/markets/yeongdeungpo/letters.webp and letters.json: { face: { letter: [column, row, advance in share of the letter size] } }.
"""
import json, os, subprocess, tempfile
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
OUT = os.path.join(ROOT, 'public/markets/yeongdeungpo')
W, H, CELL, SIZE, SPREAD, UP = 1024, 308, 44, 33, 5, 6      # pixels; UP: how much larger the letter is drawn first
words = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import { WORDS, TEXT } from './public/markets/yeongdeungpo-plan.js'; const f = o => typeof o === 'string' ? [o] : Object.values(o).flatMap(f); console.log(JSON.stringify([f(WORDS), f(TEXT)]))"], cwd=ROOT))
FACES = {'b': ('black', ''.join(words[0] + words[1]) + '0123456789원,'), 'r': ('round', '영등포순대국머리고기술국왕순대포장')}
sheet, table, n = np.zeros((H, W), np.uint8), {}, 0
for face, (name, text) in FACES.items():
    f = TTFont(f'{ROOT}/public/data/sign-fonts/{name}.woff2'); cmap = f.getBestCmap(); f.flavor = None
    with tempfile.NamedTemporaryFile(suffix='.ttf') as t:
        f.save(t.name); font = ImageFont.truetype(t.name, SIZE * UP); table[face] = {}
        for c in sorted(set(text) - {' '}):
            if ord(c) not in cmap:
                print(name, 'has no', c); continue
            im = Image.new('L', (CELL * UP, CELL * UP)); ImageDraw.Draw(im).text((CELL * UP / 2, CELL * UP / 2 + SIZE * UP * .36), c, font=font, fill=255, anchor='ms')
            a = np.asarray(im) > 127; d = (edt(a) - edt(~a)) / UP
            d = d.reshape(CELL, UP, CELL, UP).mean((1, 3)); x, y = n % (W // CELL), n // (W // CELL)
            assert y < H // CELL, 'the sheet is full'
            sheet[y * CELL:(y + 1) * CELL, x * CELL:(x + 1) * CELL] = np.clip(128 + d / SPREAD * 127, 0, 255)
            table[face][c] = [x, y, round(font.getlength(c) / (SIZE * UP), 3)]; n += 1
os.makedirs(OUT, exist_ok=True)
Image.fromarray(sheet).save(f'{OUT}/letters.webp', lossless=True, method=6)
json.dump({'w': W, 'h': H, 'cell': CELL, 'size': SIZE, 'faces': table}, open(f'{OUT}/letters.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(n, 'letters of', (W // CELL) * (H // CELL), os.path.getsize(f'{OUT}/letters.webp'), 'bytes')
