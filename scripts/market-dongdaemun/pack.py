"""Puts the rendered tiles on three sheets, one for each part of the market: public/markets/dongdaemun/PART.webp and dongdaemun-sheet.js (places, sizes, heights).
Run: python pack.py TILES SIGNS OUT_DIR"""
import sys, os, base64, random, math, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont
from goods import TILES
from labels import face
G, S, OUT = sys.argv[1:4]
rng = np.random.default_rng(7)
def lane():
    """painted blocks laid on the slant, white here and coloured in the game"""
    im = Image.new('RGB', (384, 384), '#e9efe9'); d = ImageDraw.Draw(im)
    for k in range(-384, 800, 48): d.line([(k, 0), (k + 384, 384)], fill='#c2cdc6', width=3); d.line([(k, 384), (k + 384, 0)], fill='#c2cdc6', width=3)
    a = np.asarray(im, float); n = np.asarray(Image.fromarray((rng.random((24, 24)) * 255).astype('uint8')).resize((384, 384), Image.BICUBIC), float)[..., None] / 255; f = rng.random((384, 384, 1)); return Image.fromarray(np.clip(a * (.84 + .16 * n) * (.94 + .1 * f), 0, 255).astype('uint8')).resize((192, 192), Image.LANCZOS)
def floor():
    """ground stone chips, polished, 1.2 m with a brass joint"""
    im = Image.new('RGB', (768, 768), '#c9c2b2'); d = ImageDraw.Draw(im); r = random.Random(3)
    for _ in range(9000):
        x, y, s = r.random() * 768, r.random() * 768, r.uniform(2, 8); d.polygon([(x + s * math.cos(t + r.random()) * r.uniform(.5, 1), y + s * math.sin(t + r.random()) * r.uniform(.5, 1)) for t in (0, 1.2, 2.4, 3.7, 5)], fill=r.choice(['#a89f8d', '#e3ddcf', '#8f8573', '#d6cfc0', '#b7a98f', '#efeade', '#7d766a']))
    d.rectangle([0, 0, 767, 767], outline='#8d8260', width=4); return im.resize((192, 192), Image.LANCZOS)
def digits():
    """numbers for the plates of the stalls, navy on white, then 층, 지하 and the arrow"""
    im = Image.new('RGB', (384, 48), '#f4f2ea'); d = ImageDraw.Draw(im); f = face('GothicA1_800', 38)
    for i, t in enumerate('0123456789'): b = d.textbbox((0, 0), t, font=f); d.text((i * 28 + 14 - (b[0] + b[2]) / 2, 24 - (b[1] + b[3]) / 2), t, font=f, fill='#243c66')
    for x, w, t in ((280, 40, '층'), (320, 64, '지하')): f2 = face('GothicA1_800', 32); b = d.textbbox((0, 0), t, font=f2); d.text((x + w / 2 - (b[0] + b[2]) / 2, 24 - (b[1] + b[3]) / 2), t, font=f2, fill='#243c66')
    return im
MADE = {'lane': (lane, 1.2, 1.2), 'floor': (floor, 1.2, 1.2), 'digits': (digits, 1.6, .2)}
sign = lambda part, n: [f'sign-{part}-{i}' for i in range(n)]
PARTS = {
 'toys': (2048, dict(shelf=512, pens=512, hang=384, cards=384, packs=384, boxes=384, mixed=384, balls=384, cartons=384, plush=384, bags=384, capsule=128, box1=128, awn0=192, awn1=192, awn2=192, awn3=192, awn4=192, shutter=192, tarp=192, lane=192), sign('toys', 24) + sign('banner', 1)),
 'cloth': (2048, dict(bolts=512, rolls=384, drapes=384, swatch=384, tubes=384, beads=384, strings=320, charms=320, yarn=320, ribbon=320, beds=384, cartons=320, box1=128, awn3=192, awn4=192, shutter=192, tarp=192, floor=192, digits=384), sign('cloth', 12)),
 'shoes': (2048, dict(shoes=512, shoebox=384, front=512, nameA=1024, nameB=1024, nameC=1024, nameD=1024, cartons=256, box1=128, awn0=192, awn4=192, awn5=192, shutter=192, tarp=192), sign('shoes', 6)),
}
PAD = 4
def grade(im, k): return ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.86)).enhance(k)
js = {}
for part, (W, goods, signs) in PARTS.items():
    L = []
    for n, w in goods.items():
        if n in MADE: im = MADE[n][0](); size = MADE[n][1:]
        else: im = Image.open(f'{G}/{n}.png').convert('RGB'); size = TILES[n][1:3]; im = grade(im, 1 if n.startswith('awn') else .96)
        L.append((n, im.resize((w, round(w * im.height / im.width / 4) * 4), Image.LANCZOS) if im.width != w else im, size))
    for n in signs: im = grade(Image.open(f'{S}/{n}.png').convert('RGB'), 1); L.append((n[5:], im.resize((1024, 256) if 'banner' in n else (512, 128), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)), (3.6, .9)))
    # highest first, each into the lowest gap that takes it (skyline)
    def lay(order):
        sky = [0] * (W // 4); put = []
        for n, im, size in order:
            w, h = -(-(im.width + 2 * PAD) // 4), -(-(im.height + 2 * PAD) // 4); y, x = min((max(sky[i:i + w]), i) for i in range(0, len(sky) - w + 1)); sky[x:x + w] = [y + h] * w; put.append((n, im, size, x * 4 + PAD, y * 4 + PAD))
        return max(sky), put, sky
    # the best of many orders: tall first, shuffled a little
    L.sort(key=lambda t: (-t[1].height, -t[1].width)); best = lay(L); dice = random.Random(5)
    for k in range(400): o = sorted(L, key=lambda t: -(t[1].height ** 1.0) * (1 + dice.random() * (.2 + k % 5 * .3))); t = lay(o); best = min(best, t, key=lambda v: v[0])
    _, put, sky = best
    H = -(-max(sky) * 4 // 128) * 128; sheet = Image.new('RGB', (W, H), '#8a857b'); cells = {}
    for n, im, size, x, y in put:
        e = np.pad(np.asarray(im), ((PAD, PAD), (PAD, PAD), (0, 0)), 'edge'); sheet.paste(Image.fromarray(e), (x - PAD, y - PAD)); c = [x, y, im.width, im.height, *size]; f = f'{G}/{n}.npy'
        if os.path.exists(f): a = np.load(f); up = float(a.max()); c += [a.shape[1], a.shape[0], round(up, 3), base64.b64encode(np.clip(a / up * 255, 0, 255).round().astype('uint8').tobytes()).decode()]
        if size == (3.6, .9): p = np.median(np.asarray(im)[2:-2, -10:-3].reshape(-1, 3), 0); c.append('#%02x%02x%02x' % tuple(int(v) for v in p)) # colour of its ground, for the wall behind
        cells[n] = c
    os.makedirs(f'{OUT}/dongdaemun', exist_ok=True); sheet.save(f'{OUT}/dongdaemun/{part}.webp', quality=84, method=6); js[part] = (W, H, cells); print(part, W, H, os.path.getsize(f'{OUT}/dongdaemun/{part}.webp'), f'{sum(i.width * i.height for _, i, *_ in L) / W / H:.2f}')
q = lambda v: "'" + v + "'" if isinstance(v, str) else repr(v)
with open(f'{OUT}/dongdaemun-sheet.js', 'w') as f:
    f.write('// Written by scripts/market-dongdaemun/pack.py. name: [x, y, width, height in pixels from the top left, metres across, metres up, then for things seen from above: columns, rows, highest point, heights]\nexport const SHEETS = {\n')
    for p, (w, h, c) in js.items(): f.write(f'  {p}: {{ w: {w}, h: {h}, cells: {{\n' + ''.join(f"    '{n}': [{', '.join(map(q, v))}],\n" for n, v in c.items()) + '  } },\n')
    f.write('};\n')
