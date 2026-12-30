#!/usr/bin/env python3
"""Packs the seafood renders and draws signs, boards and boxes of the fish market.

  python3 scripts/blender/gen_noryangjin_sheet.py RENDER_DIR FONT_DIR

RENDER_DIR is what gen_noryangjin_seafood.py wrote. FONT_DIR holds BlackHanSans, DoHyeon, Jua, NanumPenScript, NanumBrushScript,
GothicA1-Black, GothicA1-Bold (SIL OFL 1.1, from Google Fonts); only drawn letters end up in the picture. Writes
public/markets/sheets/seafood.webp + .js (shared by all markets) and public/markets/noryangjin/sheet.webp + sheet.js.
Words are kinds of goods, not names of real shops, and there are no telephone numbers.
"""
import base64, json, math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
SRC, FD = sys.argv[1:3]; R = random.Random(4); N = np.random.default_rng(4)
F = dict(black='BlackHanSans-Regular', do='DoHyeon-Regular', jua='Jua-Regular', pen='NanumPenScript-Regular', brush='NanumBrushScript-Regular', goth='GothicA1-Black', bold='GothicA1-Bold')
font = lambda f, s: ImageFont.truetype(f'{FD}/{F[f]}.ttf', int(s))

def lively(im, g=1.22, c=1.08, s=1.06): a = np.asarray(im.convert('RGB'), float) / 255; im = Image.fromarray((np.clip(a, 0, 1) ** (1 / g) * 255).astype('uint8')); return ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(c)).enhance(s).filter(ImageFilter.UnsharpMask(1, 60, 2))
def grain(im, k=4, blot=6):
    w, h = im.size; a = np.asarray(im.convert('RGB'), float); b = np.asarray(Image.fromarray((N.random((max(2, h // 12), max(2, w // 12))) * 255).astype('uint8')).resize((w, h), 3), float) / 255 - .5; return Image.fromarray(np.clip(a + N.normal(0, k, (h, w, 1)) + b[..., None] * 2 * blot, 0, 255).astype('uint8'))
def text(im, box, s, f, ink, grow=1., edge=None, ew=0, turn=0, hold=None):
    """fills the box with the words"""
    x0, y0, x1, y1 = box; k = 4; W, H = int((x1 - x0) * k), int((y1 - y0) * k); size = H * 1.2 * grow
    while True:
        q = font(f, size); b = q.getbbox(s, stroke_width=ew * k)
        if b[2] - b[0] <= W and b[3] - b[1] <= H or size < 12: break
        size *= .95
    L = Image.new('L', (W, H), 0); E = Image.new('L', (W, H), 0); at = ((W - b[2] - b[0]) / 2, (H - b[3] - b[1]) / 2); ImageDraw.Draw(L).text(at, s, font=q, fill=255)
    if edge: ImageDraw.Draw(E).text(at, s, font=q, fill=255, stroke_width=ew * k)
    for m, c in ((E, edge), (L, ink)):
        if c:
            if turn: m = m.rotate(turn, 3)
            im.paste(Image.new('RGB', (W // k, H // k), c), (int(x0), int(y0)), m.resize((W // k, H // k), 1))

# ---- seafood, 20 cells and a strip of materials
CELLS = 'mackerel croaker bream hairtail salmon ice conch clam oyster scallop abalone razor squirt squid octopus shrimp bluecrab kingcrab flattop rocktop'.split()
S = Image.new('RGB', (1024, 1024), '#808080'); out = {}
for i, n in enumerate(CELLS):
    S.paste(lively(Image.open(f'{SRC}/{n}.png')), (i % 4 * 256, i // 4 * 192)); g = np.array(json.load(open(f'{SRC}/{n}.json'))); g = np.pad(g, 1, mode='edge'); g = sum(g[a:a + 13, b:b + 17] * (4 if a == b == 1 else 1) for a in range(3) for b in range(3)) / 12; g -= g.min(); up = float(g.max()); out[n] = dict(at=i, w=.56, d=.42, up=round(up, 3), view='top', h=base64.b64encode((g / max(up, 1e-6) * 255).round().astype('uint8').tobytes()).decode())
def foam(w, h, lid=True):
    im = Image.new('RGB', (w, h), '#e9ecea'); d = ImageDraw.Draw(im)
    for _ in range(w * h // 9): x, y = R.random() * w, R.random() * h; d.ellipse((x, y, x + 2.4, y + 2.4), outline=R.choice(('#dfe3e1', '#f6f8f7', '#e3e6e4')))
    if lid: d.line((0, h * .27, w, h * .27), fill='#aeb6b6', width=1); d.line((0, h * .27 + 1, w, h * .27 + 1), fill='#f8faf9', width=1)
    d.line((0, h - 1, w, h - 1), fill='#b5bcbc'); return grain(im, 2, 4)
def basket(w, h, c, dark):
    im = Image.new('RGB', (w, h), c); d = ImageDraw.Draw(im)
    for x in range(3, w - 2, 5):
        for y in range(int(h * .24), h - 5, 7): d.rectangle((x, y, x + 2, y + 4), fill=dark)
    d.rectangle((0, 0, w, h * .13), fill=tuple(min(255, int(v * 1.18) + 14) for v in Image.new('RGB', (1, 1), c).getpixel((0, 0)))); return grain(im, 3, 7)
def carton(w, h):
    im = Image.new('RGB', (w, h), '#b48a58'); d = ImageDraw.Draw(im); d.rectangle((w * .44, 0, w * .56, h), fill='#c9a878'); d.line((0, h * .5, w * .4, h * .5), fill='#9b7446'); d.rectangle((w * .08, h * .2, w * .34, h * .42), outline='#7c5a34'); text(im, (w * .62, h * .3, w * .94, h * .66), '냉동', 'goth', '#5b3f6e'); return grain(im, 4, 8)
def sack(w, h, bg, net, src='clam'):
    im = lively(Image.open(f'{SRC}/{src}.png')).crop((0, 0, w, h)); d = ImageDraw.Draw(im)
    for i in range(-h, w + h, 5): d.line((i, 0, i + h, h), fill=net); d.line((i + h, 0, i, h), fill=net)
    return Image.blend(im, Image.new('RGB', (w, h), bg), .18)
def steel(w, h): im = Image.new('RGB', (w, h), '#aeb6ba'); a = np.asarray(im, float) + N.normal(0, 7, (1, w, 1)) + np.linspace(14, -20, h)[:, None, None]; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
PLAIN = [('foam', foam(128, 64)), ('foam2', foam(128, 64, False)), ('basket-red', basket(128, 64, '#c22a2c', '#6e1013')), ('basket-brown', basket(128, 64, '#6b3a26', '#2f170d')), ('crate-blue', basket(128, 64, '#2358a8', '#0e2c60')), ('sack', sack(128, 64, '#3a1c18', '#a8322a')), ('carton', carton(128, 64)), ('steel', steel(128, 64))]; plain = {}
for i, (n, im) in enumerate(PLAIN): S.paste(im, (i * 128, 960)); plain[n] = [i * 128, 960, 128, 64]
S.save('public/markets/sheets/seafood.webp', quality=86, method=6)
open('public/markets/sheets/seafood.js', 'w').write('// Seafood seen from above, made by scripts/blender/gen_noryangjin_seafood.py and gen_noryangjin_sheet.py. at: cell of 256 x 192 in seafood.webp,\n// w, d: metres, up: height of the relief, h: 17 x 13 bytes from the far edge, 255 = up\nexport default {\n' + ''.join(f"  {k}: {{ at: {v['at']}, w: {v['w']}, d: {v['d']}, up: {v['up']}, view: 'top', h: '{v['h']}' }},\n" for k, v in out.items()) + '};\n// boxes and baskets from the side: x, y, width, height in pixels\nexport const plain = ' + json.dumps(plain) + ';\n')

# ---- the market's own sheet
W, H = 1024, 768; O = Image.new('RGB', (W, H), '#777777'); cells = {}; X = Y = ROW = 0
def add(n, im):
    global X, Y, ROW
    w, h = im.size
    if X + w > W: X, Y, ROW = 0, Y + ROW, 0
    assert Y + h <= H, (n, Y, h); O.paste(im, (X, Y)); cells[n] = [X, Y, w, h]; X += w; ROW = max(ROW, h)
for n in ('sidemix', 'sidebig', 'sideflat', 'sidecrab'): im = Image.open(f'{SRC}/{n}.png').convert('RGB').resize((256, 128), 1).crop((0, 12, 256, 116)); a = np.asarray(lively(im, 1.35), float); a *= np.linspace(1.25, .82, 104)[:, None, None]; add(n, Image.fromarray(np.clip(a, 0, 255).astype('uint8')))
# lit panels under the number: blue for live fish, magenta for the others, letters with an edge as on the real ones
def panel(s, sub, bg, ink, edge):
    im = Image.new('RGB', (100, 72), bg); a = np.asarray(im, float); yy, xx = np.mgrid[0:72, 0:100]; a *= (.78 + .42 * np.exp(-(((xx - 50) / 52) ** 2 + ((yy - 34) / 36) ** 2)))[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); text(im, (5, 6, 95, 47), s, R.choice(('black', 'goth', 'do', 'black')), ink, 1, edge, 1.2); text(im, (12, 51, 88, 66), sub, 'goth', '#f4f6ff'); d = ImageDraw.Draw(im); d.rectangle((0, 0, 99, 71), outline='#0a0b12'); return im
SUB = ['회 떠 드립니다', '당일 입하', '손질 포장', '택배 됩니다', '도매 소매']
for i, s in enumerate(['활어', '자연산', '광어 우럭', '참돔 농어', '대방어', '모둠회', '킹크랩', '제철 활어', '산지직송', '횟감 활어']): add(f'live{i}', panel(s, SUB[i % 5], ['#1722d0', '#1a30c8', '#0f1cb4'][i % 3], ['#fff3a0', '#ffffff', '#a8f4ff', '#fff3a0'][i % 4], '#07104a'))
for i, s in enumerate(['선어', '전복 소라', '낙지 문어', '왕새우', '갈치', '꽃게', '패류', '젓갈', '오징어', '냉동 수산']): add(f'other{i}', panel(s, SUB[(i + 2) % 5], ['#b41cb8', '#a016a8', '#c0249c'][i % 3], '#ffffff', '#4a0650'))
for k, s in (('live', '활어'), ('fresh', '선어'), ('shell', '패류'), ('frozen', '냉동'), ('dried', '건어물'), ('salted', '젓갈'), ('knife', '칼'), ('fried', '튀김')): im = Image.new('RGB', (48, 28), '#000000'); text(im, (2, 3, 46, 25), s, 'goth', '#ffffff'); add('t-' + k, im)
for c in '0123456789-ABCDE': im = Image.new('RGB', (18, 28), '#000000'); text(im, (1, 3, 17, 25) if c != '-' else (4, 9, 14, 19), c, 'goth', '#ffffff'); add('dash' if c == '-' else 'd' + c if c.isdigit() else 'L' + c, im)
im = Image.new('RGB', (28, 28), '#000000'); text(im, (1, 2, 27, 26), '남', 'goth', '#ffffff'); add('nam', im); add('plain', Image.new('RGB', (8, 8), '#ffffff'))
for n in (1, 2, 3): im = Image.new('RGB', (64, 28), '#1d3f78'); text(im, (4, 3, 60, 25), f'남{n}문', 'goth', '#ffffff'); add(f'south{n}', im)
def row():
    global X, Y, ROW
    X, Y, ROW = 0, Y + ROW, 0
def simple(n, s, w, h, bg, ink, f='goth', pad=5, frame=None): im = Image.new('RGB', (w, h), bg); text(im, (pad, pad - 1, w - pad, h - pad + 1), s, f, ink); d = ImageDraw.Draw(im); frame and d.rectangle((1, 1, w - 2, h - 2), outline=frame); add(n, grain(im, 2, 3))
simple('nosmoke', '금연구역', 64, 28, '#f3f4f2', '#c4252b', 'goth', 5, '#c4252b')
row()
# boards of white foam with a marker, written by hand
for i, (a, b) in enumerate([('자연산 광어', '도다리'), ('산낙지', '낙지 문어'), ('활전복', '참소라'), ('대방어', '부위별'), ('제철 꽃게', '암 수'), ('참돔', '농어'), ('생물 고등어', '손질 해 드림'), ('은갈치', '국내산'), ('생새우', '왕새우'), ('회 떠 드립니다', '포장')]):
    im = foam(102, 48, False); d = ImageDraw.Draw(im); c = ('#1c3f9c', '#b3262a', '#20242c')[i % 3]; text(im, (5, 2, 97, 30), a, ('pen', 'brush')[i % 2], c, 1, c, .35, R.uniform(-2, 2)); text(im, (22, 29, 80, 46), b, 'pen', '#c23a2c' if i % 3 != 1 else '#1c3f9c', 1, None, 0, R.uniform(-3, 3)); add(f'hand{i}', im)
row()
# printed boards, red with yellow letters and yellow with red ones, tied to the stands
for i, (s, bg, ink) in enumerate([('살아있는 꽃게', '#b8141c', '#ffe23a'), ('랍스터 킹크랩', '#ffd91e', '#c0141c'), ('완도 전복', '#c01820', '#ffffff'), ('낙지 문어', '#ffdc28', '#1a1a1a'), ('참소라 골뱅이', '#17348c', '#ffffff'), ('제철 대방어', '#1a3fa0', '#ffe23a'), ('생물 오징어', '#f4f4ee', '#c0141c'), ('노르웨이 연어', '#f2f2ee', '#17348c')]): im = Image.new('RGB', (128, 40), bg); text(im, (6, 4, 122, 36), s, ('black', 'do', 'black', 'jua')[i % 4], ink); add(f'red{i}', grain(im, 3, 9))
row()
for i, (s, bg, ink) in enumerate([('킹크랩대게', '#c4161c', '#ffffff'), ('살아있는꽃게', '#f7d81e', '#c4161c'), ('자연산활어', '#f1f2ee', '#16348c'), ('산낙지전복', '#1b3a96', '#ffe23a')]):
    im = Image.new('RGB', (40, 176), bg); n = len(s)
    for k, c in enumerate(s): text(im, (4, 5 + k * 167 / n, 36, 3 + (k + 1) * 167 / n), c, 'black', ink)
    add(f'tall{i}', grain(im, 3, 9))
Y0 = Y; X0 = X; y = 0
def at(n, im, x, yy): O.paste(im, (int(x), int(yy))); cells[n] = [int(x), int(yy), *im.size]
# signs of the restaurants upstairs
RS = ['너울식당', '한강횟집', '새벽식당', '해물마을', '파도식당', '물보라식당', '등댓불식당', '조약돌식당', '갯마을', '초장집', '매운탕집', '그물식당', '아침배식당', '물결식당', '은빛식당', '포구식당', '섬마을', '해돋이식당']
for i, s in enumerate(RS):
    bg, ink = [('#f1efe8', '#1c2a5a'), ('#23262b', '#f4f1e6'), ('#f3f1ea', '#a81f22'), ('#14366e', '#ffffff'), ('#efe9da', '#2a2320'), ('#7c1c1e', '#f7ecd0')][(i * 5 + i // 6) % 6]; im = Image.new('RGB', (112, 32), bg); text(im, (8, 4, 104, 29), s, ('black', 'do', 'brush', 'goth', 'jua', 'brush')[(i * 7 + i // 5) % 6], ink); at(f'r{i}', grain(im, 2, 6), X0 + i % 6 * 112, Y0 + i // 6 * 32)
# small price cards standing in the goods: how it is sold, no made up price
for i, s in enumerate(['국내산', '1kg', '한 마리', '생물', '한 상자', '자연산', '제철', '수입산', '활', '손질', '특', '당일', '한 접시', '양식']): im = Image.new('RGB', (48, 32), '#f8f9f7'); d = ImageDraw.Draw(im); d.rectangle((0, 0, 47, 8), fill=('#1d55b0', '#c4252b', '#1f8a4a')[i % 3]); text(im, (4, 11, 44, 30), s, ('goth', 'jua')[i % 2], '#16181c'); at(f'tag{i}', im, X0 + i * 48, Y0 + 96)
for i, (n, s, bg, ink) in enumerate([('up2', '2층 식당가', '#17335f', '#ffffff'), ('sale', '경매장', '#17335f', '#ffffff'), ('fee', '상차림 5,000원', '#f6eeda', '#a81f22'), ('gate', '수산시장 입구', '#e9e0c4', '#1d4f8f'), ('menu0', '모둠회 매운탕', '#f4f1ea', '#23262b'), ('menu1', '초밥 회덮밥', '#a81f22', '#f7f1e2')]): im = Image.new('RGB', (112, 28), bg); text(im, (7, 4, 105, 25), s, ('goth', 'goth', 'do', 'goth', 'do', 'jua')[i], ink); at(n, grain(im, 2, 3), X0 + i * 112, Y0 + 128)
for i, (n, s, bg, ink) in enumerate([('banner1', '노량진수산시장은', '#2f8fd0', '#ffffff'), ('banner2', '살아 숨쉬는 바다입니다', '#2a86c8', '#0d2c5c')]): im = Image.new('RGB', (224, 20 * 1), bg); text(im, (6, 1, 218, 19), s, 'goth', ink); at(n, im, X0 + i * 224, Y0 + 156)
X, Y, ROW = 0, Y0 + 176, 0
# big pictures of the void: lit posters of the sea, a banner about scales, a screen with a lake
def sea(w, h, top, low, waves=True):
    a = np.zeros((h, w, 3)); t, b = (np.array(Image.new('RGB', (1, 1), c).getpixel((0, 0)), float) for c in (top, low))
    for y in range(h): a[y] = t + (b - t) * (y / h) ** .8
    if waves:
        for k in range(7): y0 = h * (.52 + .07 * k); f = [N.uniform(.02, .07), N.uniform(0, 6)]; yy, xx = np.mgrid[0:h, 0:w]; e = yy - y0 - 5 * np.sin(xx * f[0] + f[1]) - 2 * np.sin(xx * .11 + k); a += (np.exp(-(e / 1.2) ** 2) * 46 - (e > 0) * 5)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
im = sea(256, 100, '#d6f0fb', '#4fa6dc'); text(im, (14, 12, 170, 44), '오늘 바다의 맛', 'do', '#123c78'); text(im, (14, 50, 150, 68), '고르고, 흥정하고, 위층에서 먹기', 'bold', '#0f3568'); m = Image.open(f'{SRC}/sashimi.png').convert('RGB').resize((112, 56), 1); k = Image.new('L', m.size, 0); ImageDraw.Draw(k).ellipse((8, 4, 104, 52), fill=255); im.paste(lively(m), (136, 38), k.filter(ImageFilter.GaussianBlur(1))); add('poster0', im)
im = sea(256, 100, '#eef7fc', '#b8def2', False); d = ImageDraw.Draw(im); d.rectangle((2, 2, 253, 97), outline='#16348c', width=3); text(im, (12, 9, 244, 42), '저울 눈금, 함께 확인해요', 'black', '#1d4fb0', 1, '#ffffff', 1); text(im, (12, 46, 244, 68), '바구니 무게를 빼고 달아 드립니다', 'do', '#1a1d24'); text(im, (60, 73, 196, 91), '노량진수산시장', 'goth', '#c0252b'); add('poster1', im)
a = np.zeros((100, 180, 3)); yy, xx = np.mgrid[0:100, 0:180]; ridge = 30 - 9 * np.sin(xx * .045) - 6 * np.sin(xx * .1 + 1) - 2 * np.sin(xx * .4); m = np.where(yy < 50, yy, 100 - yy); a[:] = np.stack([70 + m * 2.0, 130 + m * 1.9, 200 + m * .7], -1); land = m > ridge; col = np.stack([96 + 40 * np.sin(xx * .21), 74 + 14 * np.sin(xx * .33), 34 + 0 * xx], -1) + N.normal(0, 14, (100, 180, 1)); a[land] = col[land]; a[yy > 50] = a[yy > 50] * .8 + 14; add('screen', Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)))
for n in ('sashimi',): add(n, lively(Image.open(f'{SRC}/{n}.png').convert('RGB'), 1.1))
x, y = 948, Y; at('notice', (lambda q: (text(q, (4, 3, 44, 14), '주차 제한', 'goth', '#c4252b'), [ImageDraw.Draw(q).line((5, 20 + 6 * i, 43 - 9 * (i % 2), 20 + 6 * i), fill='#8894a8', width=2) for i in range(6)], ImageDraw.Draw(q).rectangle((0, 0, 47, 63), outline='#2b5fb0'), q)[-1])(Image.new('RGB', (48, 64), '#f4f7fb')), x, y)
X, Y, ROW = 0, Y + 128, 0
add('sides', lively(Image.open(f'{SRC}/sides.png').convert('RGB'), 1.1)); 
print('own sheet used to', Y + 96, 'X', X)
def noise_cell(n, w, h, bg, inks, k, r0, r1, line=False):
    im = Image.new('RGB', (w * 2, h * 2), bg); d = ImageDraw.Draw(im)
    for _ in range(k):
        x, y, t, r = R.random() * w * 2, R.random() * h * 2, R.random() * 6.3, R.uniform(r0, r1) * 2; c = R.choice(inks)
        d.line((x, y, x + math.cos(t) * r * 2, y + math.sin(t) * r * 2), fill=c, width=5) if line else d.ellipse((x - r, y - r * .8, x + r, y + r * .8), fill=c)
    add(n, grain(im.resize((w, h), 1), 4, 6))
add('soup', lively(Image.open(f'{SRC}/soup.png').convert('RGB'), 1.05).resize((96, 96), 1)); noise_cell('dry', 80, 64, '#7c5c34', ['#c9a56a', '#a8844c', '#e0c48c', '#6d4f2c'], 150, 4, 7, True); noise_cell('jar', 80, 64, '#7c1f12', ['#b8341c', '#d9582c', '#e8a07a', '#5e140a'], 260, 1.5, 4); noise_cell('fry', 64, 64, '#a8691f', ['#d99a48', '#8a5218', '#ecbd72', '#c4822e'], 170, 2, 5)
im = Image.new('RGB', (96, 64), '#4a3a2e'); d = ImageDraw.Draw(im)
for i in range(7): x = 6 + i * 13; d.polygon([(x, 4), (x + 8, 4), (x + 8, 40), (x + 1, 34)], fill='#cfd6da'); d.line((x + 1, 34, x + 8, 40), fill='#f4f8fa'); d.rectangle((x + 2, 40, x + 7, 60), fill='#1b1613')
add('blade', im)
im = Image.new('RGB', (32, 24), '#f1e4dc'); d = ImageDraw.Draw(im); [d.line((0, 3 + i * 5, 32, 1 + i * 5), fill=('#e9bfb2', '#fbf5f0')[i % 2], width=2) for i in range(5)]; add('slice', im.filter(ImageFilter.GaussianBlur(.5)))
for n, w in (('bare', 192), ('steamed', 128)): add(n, lively(Image.open(f'{SRC}/{n}.png').convert('RGB'), 1.1).resize((w, 96), 1))
O.save('public/markets/noryangjin/sheet.webp', quality=88, method=6)
open('public/markets/noryangjin/sheet.js', 'w').write('// Cells of sheet.webp: x, y, width, height in pixels. Made by scripts/blender/gen_noryangjin_sheet.py\nexport const SIZE = [%d, %d];\nexport default {\n' % (W, H) + ''.join(f"  '{k}': {json.dumps(v)},\n" for k, v in cells.items()) + '};\n')
S.save('/tmp/sea/S.png'); O.save('/tmp/sea/O.png')
