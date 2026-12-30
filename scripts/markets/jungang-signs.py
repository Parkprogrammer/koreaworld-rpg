# Draws the signs of Seoul Jungang market into a picture sheet of the market kit (1024 x 1024, cells of 256 x 192, see public/markets/kit/sheets.js).
# The words say what is sold; no real shop, phone number or picture is copied. Typefaces: Google Fonts, Open Font License, only used to draw.
#   python3 scripts/markets/jungang-signs.py FONTDIR      (pip install pillow numpy)
import math, os, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
fonts = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/markets/sheets'); R = random.Random(7); K = 4
F = lambda n, s: ImageFont.truetype(f'{fonts}/{n}.ttf', int(s * K))
sheet = Image.new('RGBA', (1024, 1024), (128, 128, 126, 255)); out = {}
def text(im, xy, s, f, fill, w=None, h=None, stroke=0, ink=None, skew=0, turn=0, gap=0):
    """a line set to fill w x h around the middle xy, all in fractions of the picture's height"""
    W, H = im.size; q = ImageFont.truetype(f.path, 400); b = q.getbbox(s); pad = 60; t = Image.new('L', (b[2] - b[0] + pad * 2 + gap * len(s), b[3] - b[1] + pad * 2)); d = ImageDraw.Draw(t); o = t.copy(); e = ImageDraw.Draw(o); x = pad - b[0]
    for c in (s if gap else [s]): d.text((x, pad - b[1]), c, 255, q); e.text((x, pad - b[1]), c, 255, q, stroke_width=stroke); x += q.getlength(c) + gap
    k = min((w or 9e9) * W / (t.width - pad * 2), (h or 9e9) * H / (t.height - pad * 2)); size = (max(1, round(t.width * k)), max(1, round(t.height * k)))
    for m, col in ((o, ink), (t, fill)):
        if col is None: continue
        m = m.resize(size, Image.LANCZOS)
        if skew: m = m.transform(m.size, Image.AFFINE, (1, skew, -skew * m.height / 2, 0, 1, 0), Image.BICUBIC)
        if turn: m = m.rotate(turn, expand=True, resample=Image.BICUBIC)
        im.paste(col, (round(xy[0] * W - m.width / 2), round(xy[1] * H - m.height / 2)), m)
def tall(im, x, s, f, fill, y0, y1, w, ink=None, stroke=0):
    n = len(s); [text(im, (x, y0 + (i + .5) * (y1 - y0) / n), c, f, fill, w, (y1 - y0) / n * .84, stroke, ink) for i, c in enumerate(s)]
def worn(im, dirt=.5, lamp=.14, seed=1):
    """sun, dust from the top edge, streaks of rain and grime, a lamp above"""
    W, H = im.size; g = np.random.default_rng(seed); a = np.asarray(im.convert('RGB')).astype(float); up = lambda n, m, s: np.asarray(Image.fromarray((g.random((n, m)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)) / 255 * s
    y = np.linspace(0, 1, H)[:, None]; x = np.linspace(-1, 1, W)[None]; streak = up(3, 90, 1) ** 3; blot = up(6, 14, .5) + up(20, 50, .3) + up(90, 200, .2)
    a *= (1 + lamp * (1 - y * 1.6) - .06 * x * x)[..., None]; a = a * (1 - .10 * dirt * blot[..., None]) ; m = (dirt * (.16 * streak * (1 - y * .5) + .14 * np.exp(-y * 14) + .10 * np.exp(-(1 - y) * 16)))[..., None]; a = a * (1 - m) + np.array([92, 82, 68]) * m; lum = a.mean(2, keepdims=True); a = lum + (a - lum) * (1 - .10 * dirt); a += g.normal(0, 2.2, a.shape)
    r = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGBA')
    if im.mode == 'RGBA': r.putalpha(im.getchannel('A'))
    return r
def frame(im, col=(178, 180, 180), w=.02):
    W, H = im.size; t = max(2, round(w * H)); d = ImageDraw.Draw(im)
    for i in range(t): k = i / t; c = tuple(int(v * (.7 + .5 * math.sin(k * math.pi))) for v in col); d.rectangle((i, i, W - 1 - i, H - 1 - i), outline=c)
    return im
def put(name, im, at, across, w, d, **more):
    c = im.resize((round(256 * across), 192), Image.LANCZOS); c = Image.merge('RGBA', (*c.convert('RGB').filter(ImageFilter.UnsharpMask(1, 50, 2)).split(), c.getchannel('A') if im.mode == 'RGBA' else Image.new('L', c.size, 255))); sheet.paste(c, (round(at % 4 * 256), at_row(at) * 192)); out[name] = dict(at=at, across=across, w=w, d=d, **more)
at_row = lambda at: int(at // 4)
def board(w, h, bg): return Image.new('RGB', (round(w * 420), round(h * 420)), bg)
def grad(im, a, b, box=None, vert=False):
    W, H = im.size; x0, y0, x1, y1 = box or (0, 0, 1, 1); w, h = round((x1 - x0) * W), round((y1 - y0) * H); t = np.linspace(0, 1, h if vert else w)[:, None] if vert else np.linspace(0, 1, w)[None]; t = np.broadcast_to(t, (h, w))[..., None]; im.paste(Image.fromarray((np.array(a) * (1 - t) + np.array(b) * t).astype('uint8')), (round(x0 * W), round(y0 * H)))
def heap(im, src, box, soft=.12):
    """a render of our own goods let into a board, soft at its left edge"""
    p = Image.open(f'{here}/jungang.webp').convert('RGB'); n = ORDER.index(src); c = p.crop((n % 4 * 256 + 3, n // 4 * 192 + 3, n % 4 * 256 + 253, n // 4 * 192 + 189)); W, H = im.size; x0, y0, x1, y1 = [round(v * s) for v, s in zip(box, (W, H, W, H))]; w, h = x1 - x0, y1 - y0; k = max(w / c.width, h / c.height); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS).crop((0, 0, w, h)); m = Image.fromarray((np.clip(np.broadcast_to(np.linspace(0, 1 / soft, w)[None], (h, w)), 0, 1) * 255).astype('uint8')); im.paste(c, (x0, y0), m)
ORDER = ['chicken', 'giblets', 'feet', 'trotters', 'dryfish', 'flatfish', 'gopchang', 'corn', 'chestnuts', 'beans', 'rice', 'yams', 'greens', 'twist']
BH, DH, JUA, GUGI, NAN, BRUSH, PEN, SANS, SONG, YEON, STY = [F(n, 40) for n in ('BlackHanSans-Regular', 'DoHyeon-Regular', 'Jua-Regular', 'Gugi-Regular', 'GothicA1-Bold', 'EastSeaDokdo-Regular', 'NanumPenScript-Regular', 'GothicA1-Black', 'SongMyung-Regular', 'YeonSung-Regular', 'Gugi-Regular')]
clear = lambda w, h, c: Image.new('RGBA', (round(w * 420), round(h * 420)), (*c, 0))

# ---- the two gates: raised letters, cut out
g = clear(4.8, .95, (206, 30, 40)); text(g, (.5, .52), '서울중앙시장', SANS, (206, 30, 40, 255), .97, .8, gap=26); put('gate', worn(g, .35, .1, 2), 0, 3, 4.8, .95)
g = clear(2.4, 1.2, (226, 222, 206)); text(g, (.5, .5), '천천히', SANS, (214, 208, 188, 255), .94, .86); a = np.asarray(g).copy(); q = np.random.default_rng(3); wear = np.asarray(Image.fromarray((q.random((48, 96)) * 255).astype('uint8')).resize(g.size, Image.BICUBIC)).astype(float) + q.normal(0, 26, (g.size[1], g.size[0])); a[..., 3] = np.where(wear > 82, a[..., 3], 0); put('slow', Image.fromarray(a).filter(ImageFilter.GaussianBlur(1)), 3, 1, 2.4, 1.6)
# ---- the way down: orange and blue box, lit
s = board(3.4, .95, (238, 118, 32)); d = ImageDraw.Draw(s); W, H = s.size; grad(s, (243, 134, 40), (232, 98, 26)); d.polygon([(W * .60, H), (W * .69, 0), (W, 0), (W, H)], fill=(24, 104, 176)); d.ellipse((W * .27, -H * .5, W * .64, H * .52), outline=(250, 170, 90), width=5); d.polygon([(W * .60, H), (W * .69, 0), (W * .70, 0), (W * .61, H)], fill=(250, 240, 226))
text(s, (.31, .50), '신당창작아케이드', STY, (62, 32, 16), .54, .36); text(s, (.17, .84), 'SINDANG CREATIVE ARCADE', NAN, (92, 48, 22), .28, .08); text(s, (.845, .40), '신당지하쇼핑센터', NAN, (255, 255, 255), .27, .2); text(s, (.845, .70), '내려가는 곳', DH, (186, 222, 250), .17, .16); put('under', worn(frame(s, (200, 200, 198), .03), .5, .1, 4), 4, 2, 3.4, .95)
g = clear(2.9, .55, (218, 220, 218)); text(g, (.5, .5), '신당지하상가', NAN, (222, 224, 222, 255), .95, .84, gap=30); put('gate2', worn(g, .5, .1, 5), 6, 1, 2.9, .55)
s = board(3.2, .3, (40, 42, 45)); text(s, (.5, .5), 'SEOUL CENTRAL MARKET', DH, (232, 230, 220), .9, .56, gap=22); put('gate3', worn(s, .5, .05, 6), 7, 1, 3.2, .3)
# ---- fascia boards, printed canvas
s = board(3.4, .9, (250, 248, 242)); d = ImageDraw.Draw(s); W, H = s.size; pts = [(0, H * .72)] + [(x * W / 40, H * (.72 + .07 * math.sin(x / 40 * 4.2 + .4))) for x in range(41)] + [(W, H), (0, H)]; heap(s, 'dryfish', (.70, 0, 1, 1), .3); d.polygon(pts, fill=(196, 32, 48)); text(s, (.39, .37), '반건조 생선', BRUSH, (26, 22, 22), .60, .62, 5, (26, 22, 22)); text(s, (.38, .87), '민어 장대 서대 우럭 조기 가자미 갑오징어', NAN, (255, 250, 240), .66, .13); d.rounded_rectangle((W * .02, H * .12, W * .085, H * .5), 14, outline=(196, 32, 48), width=9); text(s, (.0525, .22), '목포', SONG, (196, 32, 48), .045, .13); text(s, (.0525, .39), '직송', SONG, (196, 32, 48), .045, .13); put('s_dry', worn(frame(s), .45, .16, 7), 8, 2, 3.4, .9)
s = board(3.4, .9, (252, 206, 30)); d = ImageDraw.Draw(s); W, H = s.size; heap(s, 'chicken', (0, 0, .27, 1), .01); grad(s, (252, 214, 40), (250, 192, 20), (.25, 0, 1, 1)); d.rectangle((W * .25, H * .74, W, H), fill=(26, 74, 44)); text(s, (.55, .40), '생닭 오리', BH, (206, 22, 30), .5, .56, 16, (255, 255, 255)); text(s, (.89, .38), '도매\n소매'.split('\n')[0], DH, (30, 30, 30), .14, .22); text(s, (.89, .60), '소매', DH, (30, 30, 30), .14, .18); text(s, (.62, .87), '닭발 근위 닭다리 볶음탕용 손질해 드립니다', NAN, (252, 240, 200), .66, .13); put('s_hen', worn(frame(s), .55, .14, 8), 10, 2, 3.4, .9)
def row(at, name, bg, f, s, col, sub, subc, ink=None, stroke=0, strip=None, pic=None, w=2.6, band=None):
    b = board(w, .85, bg); d = ImageDraw.Draw(b); W, H = b.size; x = .5
    if band: d.rectangle((0, 0, W, H * .12), fill=band); d.rectangle((0, H * .88, W, H), fill=band)
    if strip: d.rectangle((0, H * .72, W, H), fill=strip)
    if pic: heap(b, pic, (.68, 0, 1, .72 if strip else 1), .3); x = .36
    text(b, (x, .39 if sub else .5), s, f, col, .64 if pic else .86, .5, stroke, ink); sub and text(b, (.5, .86 if strip else .8), sub, NAN, subc, .86, .13 if strip else .11); put(name, worn(frame(b, w=.026), .5, .15, at + 20), at, 1, w, .85)
row(12, 's_jok', (122, 20, 26), SANS, '왕족발', (252, 222, 92), '앞발 뒷발 미니족 냉채', (255, 238, 210), (60, 6, 8), 14, (70, 10, 14), 'trotters')
row(13, 's_rice', (246, 242, 232), YEON, '떡 방앗간', (92, 44, 28), '인절미 송편 꿀떡 가래떡 참기름', (246, 236, 214), None, 0, (112, 74, 44), 'rice')
row(14, 's_gop', (34, 34, 36), JUA, '곱창 막창', (255, 255, 255), '소곱창 돼지곱창 순대 볶음', (244, 170, 60), None, 0, None, None, 2.6, (206, 40, 40))
row(15, 's_off', (20, 104, 72), DH, '순대 머리고기', (255, 255, 255), '국밥 포장 도매 전국 택배', (20, 70, 48), None, 0, (238, 232, 90))
# ---- signs that hang out over the aisle
def hang(at, name, s, bg, col, f, sub=None, subc=None, edge=None, ink=None, stroke=0):
    b = board(.62, 1.55, bg); d = ImageDraw.Draw(b); W, H = b.size
    if edge: d.rounded_rectangle((W * .045, H * .018, W * .955, H * .982), 20, outline=edge, width=12)
    tall(b, .5, s, f, col, .05, .80 if sub else .95, .74, ink, stroke)
    if sub: text(b, (.5, .885), sub, NAN, subc, .78, .07)
    put(name, worn(frame(b, w=.012), .4, .08, int(at * 9)), at, .25, .62, 1.55)
hang(16, 'h_jok', '왕족발', (250, 212, 24), (204, 24, 30), SONG, '포장 배달', (30, 30, 30), (204, 24, 30)); hang(16.25, 'h_hen', '생닭', (206, 26, 32), (255, 240, 90), BH, '도매 소매', (255, 255, 255), (255, 240, 90)); hang(16.5, 'h_noo', '손칼국수', (252, 250, 244), (24, 62, 130), JUA, '콩국수', (200, 40, 40), (24, 62, 130)); hang(16.75, 'h_gop', '곱창', (246, 128, 32), (255, 255, 255), SANS, '야채 순대', (60, 24, 10), None, (120, 30, 10), 16)
def round_(at, name, s, bg, rim, col, top, f, topc):
    n = 600; b = Image.new('RGBA', (n, n), (*rim, 0)); d = ImageDraw.Draw(b); d.ellipse((4, 4, n - 4, n - 4), fill=(*rim, 255)); d.ellipse((58, 58, n - 58, n - 58), fill=(*bg, 255)); d.ellipse((74, 74, n - 74, n - 74), outline=(*col, 255), width=6)
    text(b, (.5, .33), top, NAN, (*topc, 255), .42, .10); text(b, (.5, .55), s, f, (*col, 255), .68, .30, 10, (255, 255, 255, 255))
    for i in range(34): a = i / 34 * 6.2832; x, y = n / 2 + math.cos(a) * 268, n / 2 + math.sin(a) * 268; d.ellipse((x - 15, y - 15, x + 15, y + 15), fill=(196, 150, 60, 255)); d.ellipse((x - 11, y - 11, x + 11, y + 11), fill=(255, 246, 206, 255))
    put(name, worn(b, .3, .06, int(at * 7)), at, .75, .95, .95)
round_(17, 'r_jok', '족발', (252, 216, 30), (26, 60, 150), (208, 24, 30), '옛날 맛 그대로', SANS, (30, 30, 30)); round_(17.75, 'r_hen', '닭집', (252, 250, 240), (20, 110, 62), (20, 92, 52), '아침에 잡은', JUA, (200, 40, 40))
# number plates of the blocks, the corn seller's card
def plate(at, n, a, b_):
    b = board(.62, 1.24, (96, 22, 34)); text(b, (.5, .27), n, NAN, (255, 255, 255), .72, .36); d = ImageDraw.Draw(b); W, H = b.size; d.rectangle((0, H * .52, W, H), fill=(238, 234, 224)); text(b, (.5, .64), a, NAN, (60, 34, 30), .8, .13); text(b, (.5, .84), b_, NAN, (60, 34, 30), .8, .13); put('n' + n, worn(b, .5, .1, int(at * 5)), at, .375, .62, 1.24)
plate(18.5, '05', '축산 닭', '순대 곱창'); plate(18.875, '06', '족발 건어물', '야채')
b = board(.6, .62, (253, 226, 20)); d = ImageDraw.Draw(b); W, H = b.size; text(b, (.5, .13), '쫀득 쫀득', NAN, (30, 30, 30), .5, .1); text(b, (.5, .41), '찰옥수수', BH, (206, 20, 110), .9, .32, 8, (255, 255, 255)); text(b, (.5, .66), '한 봉지 2개', NAN, (30, 30, 30), .7, .13); text(b, (.5, .86), '3,000', SANS, (206, 24, 30), .62, .17); put('c_corn', worn(b, .25, .05, 90), 19.25, .75, .6, .62)
# ---- letters on the lime green band over the shops: eight strips of 192 x 64 px, turned a quarter, in the two free cells of the goods sheet
goods = Image.open(f'{here}/jungang.webp').convert('RGB'); LIME = (143, 174, 46); names = []
for i, (t, f, bg, ink, edge) in enumerate([('건어물 도매', SANS, LIME, (255, 255, 255), (60, 80, 20)), ('닭 오리 부속', BH, (250, 214, 40), (190, 24, 30), None), ('반찬 나물', JUA, LIME, (40, 30, 20), None), ('참기름 고춧가루', NAN, (250, 250, 244), (170, 30, 30), None), ('수산물', BRUSH, LIME, (255, 255, 255), (50, 70, 20)), ('축산 정육', SONG, (150, 24, 30), (255, 246, 220), None), ('그릇 주방용품', DH, (28, 74, 138), (255, 255, 255), None), ('야채 과일', YEON, LIME, (255, 250, 200), (40, 70, 20))]):
    b = Image.new('RGB', (960, 320), bg); text(b, (.5, .5), t, f, ink, .9, .66, 12 if edge else 0, edge); b = worn(b if bg == LIME else frame(b, w=.03), .55, .12, 60 + i).convert('RGB').resize((192, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 70, 2)); goods.paste(b.rotate(90, expand=True), (512 + i * 64, 768))
goods.save(f'{here}/jungang.webp', quality=88, method=6)
sheet.save(f'{here}/jungang-signs.webp', quality=90, method=6)
q = lambda v: "'%s'" % v if isinstance(v, str) else ('%g' % v)
open(f'{here}/jungang-signs.js', 'w').write('// Signs of Seoul Jungang market, drawn by scripts/markets/jungang-signs.py. The words say what is sold, no shop of the real market is named.\nexport default {\n' + ''.join("  %s: { %s, view: 'front' },\n" % (n, ', '.join(f'{k}: {q(v)}' for k, v in c.items())) for n, c in out.items()) + '};\n')
