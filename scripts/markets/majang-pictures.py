"""Puts the pictures of Majang market on two sheets: python scripts/markets/majang-pictures.py RENDERS
   pictures.webp (colour): what scripts/blender/majang_meat.py and majang_rooms.py rendered into RENDERS, a painted meadow and the picture wall
   letters.webp (grey): distance fields of the words on the boards, in the game's own sign letters (public/data/sign-fonts)
   sheet.json: where everything lies. Words are general ones, no shop of the market is named (names, telephone numbers and prices are left out on purpose).
   Needs pillow, numpy, scipy, fonttools, brotli."""
import io, json, math, random, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import distance_transform_edt
from fontTools.ttLib import TTFont
ROOT = Path(__file__).resolve().parents[2]; SRC = Path(sys.argv[1]); OUT = ROOT / 'public/markets/majang'; OUT.mkdir(exist_ok=True); R = random.Random(5); N = np.random.default_rng(5)

# ---- letters
WORDS = {  # key: (font, text). Boards use the plain bold gothic most, as seen in the market
  'hanu': ('gothic', '한우전문'), 'chuk': ('gothic', '축산도매'), 'head': ('gothic', '소머리전문'), 'bu': ('gothic', '부산물도매'), 'don': ('gothic', '돼지고기'), 'yut': ('gothic', '축산유통'),
  'jok': ('gothic', '우족 사골'), 'gop': ('heavy', '곱창 대창'), 'la': ('gothic', 'LA갈비'), 'hanu2': ('heavy', '한우'), 'jeong': ('heavy', '정육점'), 'pyeon': ('square', '족발 편육'), 'grill': ('heavy', '한우숯불구이'),
  'suip': ('square', '수입육 도매'), 'yuk': ('heavy', '육회'), 'food': ('square', '식육식당'), 'market': ('brush', '마장축산물시장'), 'gam': ('gothic', '축산물 가공'), 'cow': ('square', '암소한우'), 'dwae': ('round', '암돼지전문'), 'sobu': ('gothic', '소 부산물'), 'saeng': ('square', '생고기'), 'gopc': ('gothic', '한우곱창'), 'dongb': ('heavy', '돼지부산물'), 'sago': ('square', '한우사골'),
  's1': ('gothic', '한우 돼지 도매 소매'), 's2': ('gothic', '선물세트 전국택배'), 's3': ('gothic', '등심 안심 채끝 갈비'), 's4': ('gothic', '사골 우족 꼬리 도가니'), 's5': ('gothic', '곱창 대창 양 막창'), 's6': ('gothic', '식당 납품 전문'), 'two': ('gothic', '2층'),
}
for i, t in enumerate(['서 4', '서 7', '서 10', '동 3', '동 6', '남 5', '남 9', '남 12']): WORDS[f'n{i}'] = ('gothic', t)
DOWN = {'v1': ('heavy', '한우전문'), 'v2': ('gothic', '소머리전문'), 'v3': ('square', '축산도매')}
def face(name, size):
    t = TTFont(ROOT / f'public/data/sign-fonts/{name}.woff2'); t.flavor = None; b = io.BytesIO(); t.save(b); b.seek(0); return ImageFont.truetype(b, size)
K, PAD, W = 6, 7, 1024
def field(font, text, h, down=False):
    f = face(font, h * K); tr = 0
    if down:
        L = [f.getbbox(c) for c in text]; w = max(b[2] - b[0] for b in L); step = int(h * K * 1.02); im = Image.new('L', (w + 2 * PAD * K, step * len(text) + 2 * PAD * K)); d = ImageDraw.Draw(im)
        for i, (c, b) in enumerate(zip(text, L)): d.text((PAD * K + (w - b[2] + b[0]) / 2 - b[0], PAD * K + i * step - b[1] + (step - b[3] + b[1]) / 2), c, 255, f)
    else:   # word by word: some of the fonts have no space
        L = [(w, f.getbbox(w)) for w in text.split()]; gap = int(h * K * .3); top = min(b[1] for _, b in L); low = max(b[3] for _, b in L); im = Image.new('L', (sum(b[2] - b[0] for _, b in L) + gap * (len(L) - 1) + 2 * PAD * K, low - top + 2 * PAD * K)); x = PAD * K
        for w, b in L: ImageDraw.Draw(im).text((x - b[0], PAD * K - top), w, 255, f); x += b[2] - b[0] + gap
    a = np.asarray(im) > 127; s = distance_transform_edt(a) - distance_transform_edt(~a); w, h2 = im.width // K, im.height // K
    s = s[:h2 * K, :w * K].reshape(h2, K, w, K).mean((1, 3)) / K; return np.clip(127.5 + s / PAD * 127.5, 0, 255).astype(np.uint8)
cells = [(k, field(f, t, 22 if k[0] == 'n' else 30 if k[0] == 's' and k[1].isdigit() else 42)) for k, (f, t) in WORDS.items()] + [(k, field(f, t, 34, True)) for k, (f, t) in DOWN.items()]
cells.sort(key=lambda c: -c[1].shape[0]); sheet = np.zeros((768, W), np.uint8); rects = {}; x = y = row = 0; free = []
for k, a in cells:
    h, w = a.shape; hole = next((q for q in free if q[2] - q[0] >= w and q[3] - q[1] >= h), None)
    if hole: px, py = hole[0], hole[1]; hole[0] += w
    else:
        if x + w > W: free.append([x, y, W, y + row]); x = 0; y += row; row = 0
        px, py = x, y; x += w
        if not row: row = h
        elif row - h > 40: free.append([px, py + h, px + w, py + row])
    assert py + h <= 768, k; sheet[py:py + h, px:px + w] = a; rects[k] = [px, py, w, h]
used = max(r[1] + r[3] for r in rects.values()); H = math.ceil(used / 32) * 32; Image.fromarray(sheet[:H]).save(OUT / 'letters.webp', lossless=True, method=6); print('letters', W, H)

# ---- pictures
def noise(w, h, s, seed=0, oct=5):
    g = np.random.default_rng(seed); a = np.zeros((h, w)); k = 1.
    for o in range(oct): q = max(1, int(s / 2 ** o)); small = Image.fromarray((g.random((h // q + 3, w // q + 3)) * 255).astype(np.uint8)); a += k * np.asarray(small.resize((w, h), Image.BICUBIC), float) / 255; k *= .5
    return (a - a.min()) / (a.max() - a.min())
def cattle(im, spots, s, tones):
    """cows on a far meadow: body, neck, head, legs, a light belly and a shadow"""
    for (x, y) in spots:
        k = s * (.7 + .6 * (y / im.height)); t = R.choice(tones); q = R.choice([-1, 1]); L = Image.new('RGBA', (int(k * 6), int(k * 5))); d = ImageDraw.Draw(L); c = L.width / 2; b = L.height * .5; dark = tuple(int(v * .6) for v in t); X = lambda v: c + q * v * k
        def el(x0, y0, x1, y1, f): d.ellipse((min(X(x0), X(x1)), b + y0 * k, max(X(x0), X(x1)), b + y1 * k), f)
        el(-1.7, 1.12, 1.6, 1.45, (30, 50, 20, 110))
        for u in (-1.05, -.8, .75, 1.0): d.polygon([(X(u - .11), b + .2 * k), (X(u + .13), b + .2 * k), (X(u + .07), b + 1.25 * k), (X(u - .07), b + 1.25 * k)], dark)
        el(-1.35, -.62, 1.2, .52, t); el(.6, -.75, 1.45, .3, t); graze = R.random() < .6; el(1.15, -.1 if graze else -1.0, 1.85, .75 if graze else -.35, t); d.line([(X(-1.3), b - .3 * k), (X(-1.5), b + .6 * k)], dark, max(1, int(k * .12))); el(-1.0, -.6, .9, -.25, tuple(min(255, int(v * 1.25)) for v in t))
        L = L.filter(ImageFilter.GaussianBlur(max(.4, k * .05))); im.paste(L, (int(x - c), int(y - b - k)), L)
def meadow(w, h, seed, n, s, fade=0.):
    S = 2; W2, H2 = w * S, h * S; sky = np.linspace(0, 1, H2)[:, None]; n1 = noise(W2, H2, H2 / 2, seed); a = np.zeros((H2, W2, 3)); cloud = np.clip((n1 - .45) * 3, 0, 1)[..., None]; a[:] = (1 - sky[..., None]) * np.array([112, 160, 206]) + sky[..., None] * np.array([205, 222, 228]); a = a * (1 - cloud * .7) + 246 * cloud * .7
    xs = np.arange(W2)
    for i, (y, c, r) in enumerate([(.36, (96, 124, 112), .1), (.46, (70, 104, 62), .07), (.56, (112, 150, 62), .03)]):
        l = H2 * (y + r * (np.interp(xs, np.linspace(0, W2, 9), np.random.default_rng(seed + i).random(9)) - .5) * 2); m = np.arange(H2)[:, None] > l[None]; t = noise(W2, H2, 14 + i * 10, seed + 9 + i)[..., None] * .5 + .72; a = np.where(m[..., None], np.array(c) * t, a)
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); cattle(im, sorted([(R.uniform(.04, .96) * W2, R.uniform(.66, .97) * H2) for _ in range(n)], key=lambda p: p[1]), s * S, [(134, 74, 36), (150, 88, 44), (112, 60, 30)]); im = im.resize((w, h), Image.LANCZOS)
    if fade: a = np.asarray(im, float); g = a.mean(2, keepdims=True); a = a * (1 - fade) + (g * .72 + np.array([92, 62, 70])) * fade; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return im
def wall(w, h):
    """the picture wall: grey plaster, broken open at two places onto a meadow, and old framed photographs"""
    a = 158 + (noise(w, h, 60, 3)[..., None] - .5) * 40 + (noise(w, h, 5, 4, 3)[..., None] - .5) * 16 + np.array([-4, 0, 8]); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for x, ww in ((40, 170), (590, 200)):
        y, hh = 14, h - 34
        for i in range(-1, hh // 7 + 2):
            for j in range(-1, ww // 15 + 2):
                e = i < 1 or i > hh // 7 - 1 or j < 1 or j > ww // 15 - 1
                if e and R.random() < .86: c = R.choice([(156, 74, 52), (138, 60, 44), (176, 98, 74), (120, 52, 40)]); X = x + j * 15 + (i % 2) * 7; Y = y + i * 7; d.rectangle((X, Y, X + 13, Y + 5), c); d.line((X, Y + 6, X + 13, Y + 6), (84, 60, 54))
        m = meadow(ww - 26, hh - 14, x, 5, 7); im.paste(m, (x + 15, y + 8)); d.line((x + 15, y + 8, x + ww - 12, y + 8), (50, 40, 36), 2)
    for x, y, ww, hh in ((250, 22, 130, 84), (420, 30, 120, 70), (840, 24, 140, 82)):
        d.rectangle((x + 4, y + 5, x + ww + 5, y + hh + 6), (118, 120, 126)); d.rectangle((x, y, x + ww, y + hh), (104, 66, 34)); d.rectangle((x + 3, y + 3, x + ww - 3, y + hh - 3), (150, 104, 58)); m = meadow(ww - 14, hh - 14, x, 9, 6).convert('L'); g = np.asarray(m, float) * .75 + 20 + N.normal(0, 7, (hh - 14, ww - 14)); im.paste(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).convert('RGB'), (x + 7, y + 7))
    return im
W2, H2 = 1024, 864; S = Image.new('RGB', (W2, H2), (120, 120, 120)); P = {}
def put(k, im, x, y, w, h): S.paste(im.convert('RGB').resize((w, h), Image.LANCZOS), (x, y)); P[k] = [x, y, w, h]
LIFT = {'bright': 1.75, 'white': 1.75, 'glazed': 1.5, 'passage': 1.3, 'offal': 1.05}   # the rooms came out darker than the tubes in the market make them
get = lambda k: Image.open(SRC / (k + '.png')).convert('RGB').point([min(255, round(255 * (1 - (1 - v / 255) ** LIFT.get(k, 1)))) for v in range(256)] * 3)
put('beef', get('beef'), 0, 0, 512, 96); put('pork', get('pork'), 512, 0, 512, 96); put('loose', get('loose'), 0, 96, 512, 96); put('heap', get('heap').crop((10, 10, 512, 338)), 512, 96, 256, 168); put('offal', get('offal').crop((10, 10, 512, 338)), 768, 96, 256, 168)
def screen(w, h):
    """the lit price list on a case: small pictures of cuts, lines under them that cannot be read"""
    im = Image.new('RGB', (w * 2, h * 2), (244, 244, 240)); d = ImageDraw.Draw(im); b = get('beef'); p = get('pork'); d.rectangle((0, 0, w * 2, 12), (170, 26, 32)); n = 6; c = w * 2 / n
    for i in range(n):
        src = (b if i % 2 else p); q = src.crop((int((.5 + i) * 127) - 54, 12, int((.5 + i) * 127) + 54, 160)); im.paste(q.resize((int(c - 14), 62)), (int(i * c + 7), 20))
        for k in range(3): ww = R.uniform(.4, .8) * (c - 14); d.rectangle((i * c + 7, 92 + k * 15, i * c + 7 + ww, 99 + k * 15), (190, 30, 34) if k == 1 else (70, 70, 74))
    return im
put('screen', screen(256, 72), 0, 192, 256, 72); put('field', meadow(256, 72, 21, 7, 7, .55), 256, 192, 256, 72)
for i, k in enumerate(['bright', 'white', 'glazed', 'passage']): put(k, get(k), i % 2 * 512, 264 + i // 2 * 236, 512, 236)
put('wall', wall(1024, 160), 0, 736, 1024, 128); S = S.crop((0, 0, W2, H2)); S.save(OUT / 'pictures.webp', quality=86, method=6)
json.dump({'pictures': {'size': [W2, H2], **P}, 'letters': {'size': [W, H], 'spread': PAD, **rects}}, open(OUT / 'sheet.json', 'w'), separators=(',', ':')); print({f.name: f.stat().st_size for f in OUT.iterdir()})
