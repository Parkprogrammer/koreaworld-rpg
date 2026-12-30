"""The picture sheet of Gwangjang Market: rendered goods (gwangjang_pictures.py), boards, round signs, menus, cloth and surfaces on 2048 x 1024 points.

  python scripts/blender/gwangjang_sheet.py PICTURES_DIR FONT_DIR OUT.webp PLACES.json      (pip install pillow numpy)

FONT_DIR: BlackHanSans, Jua, DoHyeon, EastSeaDokdo, YeonSung, BagelFatOne, GothicA1, NanumPenScript, SongMyung, NanumMyeongjo, Gugi (SIL OFL 1.1,
https://github.com/google/fonts/tree/main/ofl). Boards name goods only: no shop, no brand, no telephone number. Which board hangs where is an estimate.
"""
import json, math, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

PICS, FONTS, OUT, PLACES = sys.argv[1:5]
W, H, G = 2048, 1024, 2
R = random.Random(5); N = np.random.default_rng(5)
F = dict(heavy='BlackHanSans-Regular', round='Jua-Regular', square='DoHyeon-Regular', brush='EastSeaDokdo-Regular', wave='YeonSung-Regular', fat='BagelFatOne-Regular', black='GothicA1-Black', bold='GothicA1-Bold', plain='GothicA1-Medium',
         pen='NanumPenScript-Regular', serif='SongMyung-Regular', old='NanumMyeongjo-ExtraBold', tech='Gugi-Regular')
S = 3  # drawn three times as large
tiles = {}


def font(n, px): return ImageFont.truetype(f'{FONTS}/{F[n]}.ttf', max(4, int(px)))
def pic(n): im = Image.open(f'{PICS}/{n}.png').convert('RGB'); return ImageEnhance.Color(im).enhance(.5) if n == 'packs' else im


def words(im, text, cx, cy, h, wide, face, ink, edge=None, ew=0, edge2=None, ew2=0, slant=0, spread=0):
    """One line, its letters `h` high at most and `wide` long at most, with up to two outlines"""
    f = font(face, h * 1.12); d = ImageDraw.Draw(im); L = d.textlength(text, f) + spread * (len(text) - 1)
    if L > wide: f = font(face, h * 1.12 * wide / L); L = d.textlength(text, f) + spread * (len(text) - 1)
    m = Image.new('RGBA', (int(L + h * 2), int(h * 2.4)), (0, 0, 0, 0)); q = ImageDraw.Draw(m)
    for w, c in ((ew + ew2, edge2), (ew, edge), (0, ink)):
        if c is None: continue
        x = h
        for ch in (text if spread else [text]): q.text((x, h * 1.2), ch, c, f, 'lm', stroke_width=int(w), stroke_fill=c); x += d.textlength(ch, f) + spread
    if slant: m = m.transform(m.size, Image.AFFINE, (1, slant, -slant * h * 1.2, 0, 1, 0), Image.BICUBIC)
    im.paste(m, (int(cx - m.width / 2), int(cy - m.height / 2)), m)


def photo(im, name, x0, x1, side, zoom=1.25, dy=0, round_=False):
    """A food picture let into the board, its inner edge fading (or a round plate with a white rim)"""
    a = pic(name); w, h = int(x1 - x0), im.height
    if round_: w = h = int(im.height * .86)
    k = max(w / a.width, h / a.height) * zoom; a = a.resize((int(a.width * k), int(a.height * k)), Image.LANCZOS); a = a.crop(((a.width - w) // 2, int((a.height - h) / 2 + dy * h), (a.width - w) // 2 + w, int((a.height - h) / 2 + dy * h) + h)); a = ImageEnhance.Brightness(ImageEnhance.Contrast(a).enhance(1.1)).enhance(1.12)
    m = Image.new('L', (w, h), 255)
    if round_:
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).ellipse((0, 0, w - 1, h - 1), fill=255); x = int((x0 + x1) / 2 - w / 2); y = int(im.height * .07); ImageDraw.Draw(im).ellipse((x - 5, y - 5, x + w + 4, y + h + 4), fill='#ffffff'); im.paste(a, (x, y), m); return
    e = np.asarray(m).astype(float); r = np.linspace(0, 1, w); f = np.clip((r if side > 0 else 1 - r) / .28, 0, 1); im.paste(a, (int(x0), 0), Image.fromarray((e * f[None, :]).astype('uint8')))


def age(im, years, lit=True):
    """Light of the tubes behind the sheet, dirt from the top and the joints, faded colour"""
    a = np.asarray(im.convert('RGB')).astype(float) / 255; h, w = a.shape[:2]; y = np.linspace(0, 1, h)[:, None, None]; g = a.mean(2, keepdims=True); a = a + (g - a) * .10 * years + .035 * years
    n = np.asarray(Image.fromarray((N.random((6, 24)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float)[..., None] / 255; run = np.asarray(Image.fromarray((N.random((3, w // 11)) ** 9 * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float)[..., None] / 255
    if lit: a *= .93 + .1 * np.exp(-((y - .32) / .16) ** 2) + .1 * np.exp(-((y - .7) / .16) ** 2)
    d = years * (.10 * n + .26 * run * (1 - y) ** .6 + .20 * np.exp(-y * 16) + .16 * np.exp(-(1 - y) * 20)); a = a * (1 - np.clip(d, 0, .6)) + np.array([.28, .25, .2]) * np.clip(d, 0, .6) * .35
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))


def frame(im, c, w): ImageDraw.Draw(im).rectangle((0, 0, im.width - 1, im.height - 1), outline=c, width=int(w))


def grad(w, h, a, b, across=False):
    a, b = [np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) for c in (a, b)]; t = np.linspace(0, 1, w if across else h); t = t[None, :, None] if across else t[:, None, None]; return Image.fromarray(np.broadcast_to(a + (b - a) * t, (h, w, 3)).astype('uint8').copy())


# ---------------------------------------------------------------- long boards. (words, second line, face, ground, ground 2, ink, outline, outline 2, picture, side of it, more)
BW, BH = 292, 60
BANDS = [
    ('yukhoe0', '육회 육사시미', '당일 도축 한우  포장됩니다', 'heavy', '#c81e1e', '#a81216', '#ffffff', None, None, 'beef', 1, {}),
    ('yukhoe1', '육회 탕탕이', '산낙지  간 천엽', 'brush', '#f7f3ea', '#efe8d8', '#b3151b', None, None, 'beef', -1, {'k': 1.35}),
    ('yukhoe2', '한우 육회', '육회비빔밥  육회물회', 'old', '#1d1b1c', '#2a2624', '#e9c676', None, None, 'beef', 1, {'round': 1}),
    ('yukhoe3', '육회골목', '원조 육회', 'wave', '#8a1418', '#6d0e12', '#fff3d8', None, None, None, 0, {}),
    ('pancake0', '녹두빈대떡', '맷돌로 갈아 부칩니다', 'round', '#d8231c', '#c01a16', '#fff4d4', '#7a0c0c', None, 'cakes', 1, {}),
    ('pancake1', '원조 빈대떡', '고기완자  해물파전  막걸리', 'brush', '#f2c21a', '#eab40e', '#3a1a0c', None, None, 'cakes', -1, {'k': 1.3}),
    ('pancake2', '빈대떡 모둠전', 'Mung Bean Pancake', 'square', '#1c5a3c', '#16492f', '#ffffff', None, None, 'cakes', 1, {'round': 1}),
    ('gimbap0', '꼬마김밥', '떡볶이  순대  어묵', 'fat', '#d9261e', '#c41c18', '#ffffff', '#5e0d0b', None, 'gimbap', 1, {}),
    ('gimbap1', '손칼국수 손만두', '잔치국수  비빔냉면  수제비', 'square', '#12513a', '#0f4330', '#ffffff', None, None, 'noodle', -1, {}),
    ('gimbap2', '김밥 떡볶이', '포장 주문 환영', 'heavy', '#f6f4ee', '#ebe7dc', '#cf2a1a', None, None, 'gimbap', -1, {}),
    ('banchan0', '반찬 젓갈', '김치  장아찌  게장', 'square', '#14614a', '#0f4d3a', '#fff6cf', None, None, 'banchan', 1, {}),
    ('banchan1', '전통 젓갈 김치', '전국 택배 됩니다', 'black', '#f4f2ea', '#e8e4d8', '#9c1b16', None, None, 'banchan', -1, {}),
    ('dried0', '건어물 견과류', '김  멸치  황태  다시마', 'black', '#f4f4f0', '#e6e7e4', '#1a3f86', None, None, 'nuts', 1, {}),
    ('dried1', '돌김 멸치 황태', '도매  소매', 'heavy', '#1b3f7c', '#153265', '#ffffff', None, None, 'nuts', -1, {}),
    ('candy0', '전병 한과 약과', '수제 전통 과자', 'wave', '#5e3a1e', '#4a2c16', '#f8e6bd', None, None, 'snacks', 1, {}),
    ('candy1', '사탕 견과류', '젤리  강정  옛날과자', 'round', '#1f6fae', '#195c93', '#ffffff', '#0e355a', None, 'snacks', -1, {}),
    ('fruit0', '과일 생과일주스', '제철 과일  선물세트', 'square', '#0f6a58', '#0b5647', '#ffffff', None, None, 'fruit', 1, {}),
    ('silk0', '주단 한복', '혼수  예단  맞춤', 'serif', '#5a2350', '#471a3f', '#f6e9ee', None, None, None, 0, {'line': '#c9a45c'}),
    ('silk1', '한복 맞춤 대여', '돌  결혼  회갑', 'wave', '#f8f2ec', '#efe5dd', '#a23258', None, None, 'gowns', 1, {}),
    ('silk2', '비단 주단', '생활한복  수의', 'old', '#1f2f55', '#182544', '#e6cf96', None, None, None, 0, {'line': '#e6cf96'}),
    ('silk3', '아동 한복', '백일  돌잔치  명절', 'round', '#f4d9de', '#efc9d2', '#8e2b52', '#ffffff', None, 'gowns', -1, {}),
    ('fabric0', '원단 도매', '면  마  모직  니트', 'black', '#f6f6f3', '#e9eae7', '#20539a', None, None, None, 0, {'bar': '#20539a'}),
    ('fabric1', '광목 린넨 자연섬유', '재단  소매 환영', 'bold', '#d9ceb6', '#cbbfa4', '#4a3524', None, None, 'rolls', 1, {}),
    ('fabric2', '양장지 포목', '도매  소매', 'heavy', '#2b2d30', '#212326', '#f1f1ee', None, None, None, 0, {}),
    ('bedding0', '이불 침구', '차렵이불  베개  요', 'heavy', '#f7f5f0', '#ebe7df', '#b0212b', None, None, 'quilts', 1, {}),
    ('bedding1', '누비이불 예단', '맞춤 제작', 'serif', '#7d2338', '#661a2c', '#fbeee6', None, None, None, 0, {}),
    ('curtain0', '커텐 블라인드', '맞춤 시공  출장 견적', 'square', '#4f9a2c', '#418423', '#ffffff', '#24500f', None, 'drapes', 1, {}),
    ('vintage0', '수입구제', '의류  신발  가방', 'heavy', '#b5201c', '#9c1815', '#ffdf3a', '#1a1210', None, None, 0, {}),
    ('vintage1', '빈티지 구제', 'VINTAGE', 'tech', '#1a1a1c', '#121214', '#f2f0ea', None, None, 'shirts', 1, {}),
    ('vintage2', '구제 청바지', '셔츠  자켓  원피스', 'square', '#f0c418', '#e4b60e', '#1b1a18', None, None, None, 0, {}),
    ('trim0', '단추 레이스', '지퍼  리본  부자재', 'bold', '#f5f3ee', '#e8e5dd', '#2d3568', None, None, 'buttons', -1, {}),
]
for name, t, sub, face, a, b, ink, e1, e2, ph, side, o in BANDS:
    w, h = BW * S, BH * S; im = grad(w, h, a, b); x0, x1 = 0, w
    if ph:
        pw = w * .3
        if o.get('round'): photo(im, ph, w - h * 1.06, w - 4, side, 1.1, round_=True); x1 = w - h
        elif side > 0: photo(im, ph, w - pw, w, 1); x1 = w - pw * .84
        else: photo(im, ph, 0, pw, -1); x0 = pw * .84
    if o.get('bar'): ImageDraw.Draw(im).rectangle((0, h * .8, w, h), fill=o['bar'])
    if o.get('line'): ImageDraw.Draw(im).rectangle((h * .07, h * .07, w - h * .07, h * .93), outline=o['line'], width=3)
    c = (x0 + x1) / 2; words(im, t, c, h * .40, h * .5 * o.get('k', 1), (x1 - x0) * .9, face, ink, e1, h * .03 if e1 else 0)
    words(im, sub, c, h * (.895 if o.get('bar') else .82), h * .15, (x1 - x0) * .86, 'bold', '#ffffff' if o.get('bar') else ink)
    frame(im, '#8d9194' if R.random() < .6 else '#4c4f52', S * 1.3); tiles['band_' + name] = age(im, R.choice([.5, .8, 1.1, 1.5])).resize((BW, BH), Image.LANCZOS)
# the long yellow board of the doughnut stand with its red end panel
w, h = 420 * S, 64 * S; im = grad(w, h, '#f8cf1e', '#f3c312'); ImageDraw.Draw(im).rectangle((w * .74, 0, w, h), fill='#cf1f1c'); words(im, '찹쌀꽈배기', w * .37, h * .38, h * .5, w * .66, 'fat', '#d8281c', '#ffffff', h * .03, '#2a0d08', h * .02)
words(im, '갓 튀긴 찹쌀도너츠  팥도너츠  핫도그', w * .37, h * .84, h * .14, w * .6, 'bold', '#3a1a0c'); ImageDraw.Draw(im).ellipse((w * .755, h * .1, w * .865, h * .9), fill='#ffffff', outline='#f3c312', width=5); words(im, '매일 아침', w * .81, h * .38, h * .15, w * .09, 'round', '#b3151b'); words(im, '직접 반죽', w * .81, h * .6, h * .15, w * .09, 'round', '#b3151b')
q = pic('donut').resize((int(w * .115), int(h * .76)), Image.LANCZOS); im.paste(q, (int(w * .875), int(h * .12))); frame(im, '#9b8a50', S * 1.3); tiles['band_donut0'] = age(im, .7).resize((420, 64), Image.LANCZOS)

# ---------------------------------------------------------------- round light boxes, 2 lines
RD = 72
ROUNDS = [('yukhoe', '육회', '전문', '#ffffff', '#b3151b', '#b3151b', 'heavy'), ('yukhoe', '육회', '탕탕이', '#b81a1c', '#ffffff', '#ffffff', 'round'), ('pancake', '녹두', '빈대떡', '#ffffff', '#1c1a18', '#cf2a1a', 'brush'), ('pancake', '빈대떡', '', '#f2c21a', '#3a1a0c', '#3a1a0c', 'round'),
          ('gimbap', '꼬마', '김밥', '#ffffff', '#1c5a3c', '#1c5a3c', 'fat'), ('gimbap', '손칼', '국수', '#14523a', '#ffffff', '#ffffff', 'square'), ('donut', '찹쌀', '꽈배기', '#ffffff', '#c3201c', '#f3c312', 'fat'), ('banchan', '반찬', '젓갈', '#176048', '#fff3c8', '#fff3c8', 'square'),
          ('dried', '건어물', '', '#ffffff', '#1b3f7c', '#1b3f7c', 'black'), ('candy', '한과', '약과', '#5e3a1e', '#f8e6bd', '#f8e6bd', 'wave'), ('fruit', '과일', '', '#ffffff', '#2b7a34', '#2b7a34', 'round'), ('silk', '한복', '', '#ffffff', '#a23258', '#a23258', 'wave'), ('silk', '주단', '비단', '#3f2350', '#f0dfc0', '#e6cf96', 'serif'),
          ('fabric', '원단', '', '#1f4f94', '#ffffff', '#ffffff', 'black'), ('bedding', '이불', '예단', '#ffffff', '#b0212b', '#b0212b', 'square'), ('curtain', '커텐', '', '#4f9a2c', '#ffffff', '#ffffff', 'square'), ('vintage', '수입', '구제', '#1a1a1c', '#ffd93a', '#ffd93a', 'heavy'), ('trim', '단추', '레이스', '#ffffff', '#2d3568', '#2d3568', 'bold')]
for i, (k, t, u, bg, ink, rim, face) in enumerate(ROUNDS):
    z = RD * S; im = Image.new('RGB', (z, z), bg); d = ImageDraw.Draw(im); d.ellipse((z * .06, z * .06, z * .94, z * .94), outline=rim, width=int(z * .035)); K = 1.25 if face in ('brush', 'wave') else 1
    if u: words(im, t, z / 2, z * .36, z * .25 * K, z * .66, face, ink); words(im, u, z / 2, z * .65, z * .25 * K, z * .7, face, ink)
    else: words(im, t, z / 2, z * .5, z * .32 * K, z * .74, face, ink)
    tiles[f'round_{k}{sum(1 for r in ROUNDS[:i] if r[0] == k)}'] = age(im, .7, False).resize((RD, RD), Image.LANCZOS)

# ---------------------------------------------------------------- plates that hang over the stalls, sheets of paper, printed cloths
def plate(name, lines, bg, ink, w, h, face='square', n=1.0, border=True, sizes=None, ph=None):
    im = Image.new('RGB', (w * S, h * S), bg); hh = h * S; top = 0
    if ph: a = pic(ph); k = w * S / a.width; a = a.resize((w * S, int(a.height * k)), Image.LANCZOS); im.paste(a.crop((0, 0, w * S, int(hh * .5))), (0, 0)); top = hh * .5
    if border: frame(im, ink, S * 1.2)
    row = (hh - top) / len(lines)
    for i, t in enumerate(lines): words(im, t, w * S / 2, top + row * (i + .5), row * (.72 if not sizes else sizes[i]), w * S * .86, face, ink)
    tiles[name] = age(im, n, False).resize((w, h), Image.LANCZOS)
plate('hang0', ['쌀  밥', '보리밥'], '#0f4a32', '#f4f6f0', 88, 60); plate('hang1', ['손칼국수', '칼만두', '냉면'], '#0f3f2c', '#f4f6f0', 88, 78); plate('hang2', ['녹두', '빈대떡'], '#ffffff', '#b3151b', 88, 60, 'heavy'); plate('hang3', ['순대', '떡볶이'], '#ffffff', '#12513a', 88, 60, 'square')
plate('hang4', ['잔치국수', '수제비'], '#12513a', '#ffffff', 88, 60, 'black'); plate('hang5', ['비빔밥'], '#f3c61c', '#1d1a17', 88, 34, 'heavy'); plate('hang6', ['모둠회', '산낙지'], '#1b3f7c', '#ffffff', 88, 60, 'square'); plate('hang7', ['마약김밥'.replace('마약', '꼬마')], '#c81e1e', '#ffffff', 88, 34, 'round')
plate('cloth0', ['비빔냉면', 'Spicy Cold Noodles', '7,000'], '#fbf9f4', '#8f1a16', 96, 120, 'heavy', .5, False, [.62, .3, .5], 'noodle'); plate('cloth1', ['육회', 'Raw Beef', '20,000'], '#fbf9f4', '#8f1a16', 96, 120, 'heavy', .5, False, [.66, .3, .5], 'beef'); plate('cloth2', ['빈대떡', 'Mung Bean Pancake', '6,000'], '#fdf6da', '#6a2a10', 96, 120, 'heavy', .5, False, [.62, .3, .5], 'cakes')
plate('cloth3', ['꼬마김밥', 'Mini Gimbap', '3,000'], '#fbf9f4', '#1c5a3c', 96, 120, 'heavy', .5, False, [.62, .3, .5], 'gimbap')
def paper(name, title, rows, w=70, h=94, face='pen', bg='#f7f4ea', ink='#1d1b22', head='#b3151b'):
    im = Image.new('RGB', (w * S, h * S), bg); words(im, title, w * S / 2, h * S * .11, h * S * .13, w * S * .8, face, head)
    for i, (a, b) in enumerate(rows):
        y = h * S * (.27 + i * .7 / len(rows)); s = h * S * min(.13, .6 / len(rows)) * (.62 if face == 'bold' else .88); f = font(face, s * 1.15); d = ImageDraw.Draw(im); d.text((w * S * .08, y), a, ink, f, 'lm'); d.text((w * S * .93, y), b, ink, f, 'rm')
    tiles[name] = age(im, .9, False).resize((w, h), Image.LANCZOS)
paper('paper0', '차림표', [('손칼국수', '7,000'), ('칼만두', '8,000'), ('잔치국수', '6,000'), ('비빔냉면', '7,000'), ('보리밥', '7,000')]); paper('paper1', '메뉴', [('녹두빈대떡', '6,000'), ('고기완자', '4,000'), ('해물파전', '12,000'), ('막걸리', '5,000')], bg='#fffdf6'); paper('paper2', '가격표', [('떡볶이', '4,000'), ('순대', '6,000'), ('김밥', '3,000'), ('어묵', '1,000')], bg='#fbf3cf')
paper('paper3', '육회', [('육회', '20,000'), ('탕탕이', '30,000'), ('간 천엽', '15,000'), ('비빔밥', '10,000')], face='bold', bg='#ffffff')
im = Image.new('RGB', (70 * S, 40 * S), '#e2552a'); words(im, '선불입니다', 35 * S, 13 * S, 13 * S, 62 * S, 'heavy', '#ffffff'); words(im, '카드 됩니다', 35 * S, 28 * S, 10 * S, 60 * S, 'bold', '#fff3c0'); tiles['note'] = age(im, .8, False).resize((70, 40), Image.LANCZOS)
im = Image.new('RGB', (56 * S, 34 * S), '#0c8a4e'); d = ImageDraw.Draw(im); d.rectangle((33 * S, 4 * S, 52 * S, 30 * S), fill='#f4fff8'); d.ellipse((17 * S, 4 * S, 22 * S, 9 * S), fill='#f4fff8'); d.line([(18 * S, 11 * S), (16 * S, 20 * S), (10 * S, 28 * S)], '#f4fff8', 9); d.line([(16 * S, 20 * S), (24 * S, 22 * S), (24 * S, 30 * S)], '#f4fff8', 9); d.line([(10 * S, 16 * S), (18 * S, 12 * S), (26 * S, 15 * S)], '#f4fff8', 8); tiles['exit'] = im.resize((56, 34), Image.LANCZOS)
im = grad(150 * S, 60 * S, '#f8cf1e', '#f0bd10'); words(im, '찹쌀꽈배기', 75 * S, 20 * S, 22 * S, 136 * S, 'fat', '#d8281c', '#ffffff', 5); ImageDraw.Draw(im).rectangle((0, 38 * S, 150 * S, 60 * S), fill='#cf1f1c'); words(im, '한 개 1,500원', 75 * S, 49 * S, 13 * S, 130 * S, 'round', '#ffffff'); tiles['front_donut'] = age(im, .8, False).resize((150, 60), Image.LANCZOS)
# the gates: blue plates with a number, a printed cloth, the letters (white with grey sides are shapes, this is the Latin line of one gate)
for i, (t, e) in enumerate([('북1문', 'North 1st Gate'), ('북2문', 'North 2nd Gate'), ('동문', 'East Gate'), ('남1문', 'South 1st Gate'), ('남2문', 'South 2nd Gate'), ('남3문', 'South 3rd Gate')]):
    im = Image.new('RGB', (72 * S, 40 * S), '#1763ae'); frame(im, '#e8f0f6', 3); words(im, t, 36 * S, 15 * S, 17 * S, 60 * S, 'bold', '#ffffff'); words(im, e, 36 * S, 31 * S, 7.5 * S, 64 * S, 'bold', '#ffffff'); tiles[f'gate{i}'] = age(im, .7, False).resize((72, 40), Image.LANCZOS)
w, h = 380, 54; im = grad(w * S, h * S, '#f7f2f6', '#ece4ec'); words(im, '광장시장에 오신 것을 환영합니다', w * S * .54, h * S * .36, h * S * .36, w * S * .8, 'round', '#8a3a86'); words(im, '반갑게 맞이하고 정직하게 팔겠습니다', w * S * .54, h * S * .76, h * S * .2, w * S * .7, 'bold', '#2a2a2c'); words(im, 'Welcome', w * S * .065, h * S * .5, h * S * .22, w * S * .1, 'bold', '#2a2a2c'); tiles['welcome'] = age(im, .8, False).resize((w, h), Image.LANCZOS)
im = Image.new('RGB', (256 * S, 30 * S), '#8b9297'); words(im, 'Kwangjang Market', 128 * S, 15 * S, 19 * S, 230 * S, 'bold', '#f2f3f3'); tiles['latin'] = im.resize((256, 30), Image.LANCZOS)

# ---------------------------------------------------------------- rendered goods
for n, w, h in [('silks', 384, 288), ('rolls', 352, 264), ('gowns', 384, 288), ('quilts', 352, 264), ('drapes', 224, 168), ('shirts', 352, 220), ('rail', 352, 176), ('buttons', 224, 168), ('packs', 256, 128), ('banchan', 288, 125), ('nuts', 288, 125), ('snacks', 280, 140), ('fruit', 224, 97), ('griddle', 256, 128), ('donut', 160, 120), ('gimbap', 176, 132), ('beef', 120, 90)]: k = .9 if w > 200 else 1; tiles[n] = pic(n).resize((round(w * k), round(h * k)), Image.LANCZOS)

# ---------------------------------------------------------------- surfaces and cloth
def surf(name, w, h, col, f):
    a = np.ones((h, w, 3)) * np.array([int(col[i:i + 2], 16) for i in (1, 3, 5)]) / 255; y, x = np.mgrid[0:h, 0:w]; tiles[name] = Image.fromarray((np.clip(f(a, x / w, y / h), 0, 1) * 255).astype('uint8'))
def blur(w, h, nx, ny, p=1): return np.asarray(Image.fromarray((N.random((ny, nx)) ** p * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float)[..., None] / 255
surf('tarp', 128, 128, '#dcdcd4', lambda a, x, y: a * (.80 + .16 * blur(128, 128, 7, 6) + .08 * blur(128, 128, 30, 5) - .10 * (np.abs(x - .5) < .012)[..., None]))
surf('card', 128, 96, '#a87f4e', lambda a, x, y: a * (.86 + .16 * blur(128, 96, 9, 3) - .35 * ((np.abs(x - .37) < .008) | (np.abs(y - .55) < .010))[..., None]))
im = tiles['card'].resize((384, 288)); words(im, '밀가루 20kg', 96, 80, 34, 150, 'black', '#7a2418'); words(im, '파손주의', 270, 220, 44, 170, 'heavy', '#5a3a1e'); tiles['card'] = im.resize((128, 96), Image.LANCZOS)
surf('ribbed', 96, 64, '#a3a8a6', lambda a, x, y: a * (.78 + .24 * np.sin(x * 2 * np.pi * 8)[..., None] ** 2 - .18 * blur(96, 64, 14, 3, 3) * (1 - y[..., None])))
surf('slats', 96, 96, '#d3d7d6', lambda a, x, y: a * (.86 + .3 * ((y * 16) % 1)[..., None] - .16 * blur(96, 96, 18, 2, 5) * y[..., None]) + np.array([.10, .02, -.02]) * blur(96, 96, 12, 8, 6))
surf('louvre', 48, 48, '#55595a', lambda a, x, y: a * (.4 + 1.0 * ((y * 7) % 1)[..., None]))
surf('steel', 96, 48, '#b9bec1', lambda a, x, y: a * (.86 + .1 * blur(96, 48, 4, 24) + .12 * blur(96, 48, 5, 3)))
surf('wood', 96, 32, '#a5743f', lambda a, x, y: a * (.76 + .22 * blur(96, 32, 4, 14) + .1 * blur(96, 32, 8, 3) - .3 * (np.abs((y * 2) % 1 - .02) < .05)[..., None]))
surf('pane', 192, 96, '#e2e8e4', lambda a, x, y: a * (.93 + .07 * blur(192, 96, 10, 5) - .14 * blur(192, 96, 22, 3, 3) - .30 * (((y * 4) % 1) < .06)[..., None] - .12 * (((x * 3) % 1) < .02)[..., None]))
surf('white', 32, 32, '#ffffff', lambda a, x, y: a); surf('paint', 96, 64, '#eceded', lambda a, x, y: a * (.93 + .07 * blur(96, 64, 6, 6) - .20 * blur(96, 64, 26, 2, 7)) - np.array([.02, .10, .16]) * blur(96, 64, 16, 7, 9))
surf('tiles', 64, 64, '#e9ebe8', lambda a, x, y: a * (.9 + .1 * blur(64, 64, 8, 8) - .35 * ((((x * 8) % 1) < .12) | (((y * 8) % 1) < .12))[..., None]))
surf('dark', 48, 48, '#2a2723', lambda a, x, y: a * (.5 + .5 * blur(48, 48, 5, 5)))
yy, xx = np.mgrid[0:96, 0:96] / 96
def flower(col, sep, n, r):
    im = Image.new('RGB', (288, 288), col); d = ImageDraw.Draw(im); q = random.Random(n)
    for i in range(n):
        x, y, s, c = q.random() * 288, q.random() * 288, r * (.7 + q.random() * .6), q.choice(sep)
        for dx in (-288, 0, 288):
            for dy in (-288, 0, 288):
                for k in range(5): a = k * 1.257 + i; d.ellipse((x + dx + math.cos(a) * s - s * .7, y + dy + math.sin(a) * s - s * .7, x + dx + math.cos(a) * s + s * .7, y + dy + math.sin(a) * s + s * .7), fill=c)
                d.ellipse((x + dx - s * .4, y + dy - s * .4, x + dx + s * .4, y + dy + s * .4), fill='#fff2c0')
    return im.resize((96, 96), Image.LANCZOS)
tiles['brocade'] = flower('#c9c9c9', ['#ffffff', '#efefef'], 26, 13); tiles['floral'] = flower('#6a1f2c', ['#d8586a', '#e8a0a8', '#3f6a3a', '#e9c86a'], 34, 11)
tiles['gauze'] = Image.fromarray((np.clip(.86 + .09 * np.sin(xx * 2 * np.pi * 12)[..., None] + .05 * blur(96, 96, 12, 12), 0, 1) * np.ones(3) * 255).astype('uint8'))
tiles['saek'] = Image.new('RGB', (96, 32)); d = ImageDraw.Draw(tiles['saek']); [d.rectangle((i * 8, 0, i * 8 + 7, 31), fill=['#b52a38', '#e2b832', '#27609e', '#efeae0', '#348a50', '#d8708f'][i % 6]) for i in range(12)]

# ---------------------------------------------------------------- laid out from the top, each where it comes to lie highest; G points round each tile repeat its edge
print('share', sum((t.width + 4) * (t.height + 4) for t in tiles.values()) / W / H); sheet = Image.new('RGB', (W, H), '#8a8a86'); places = {}; sky = np.zeros(W, int)
for n in sorted(tiles, key=lambda n: (-tiles[n].height, -tiles[n].width, n)):
    t = tiles[n]; w, h = t.width + 2 * G, t.height + 2 * G; top = np.lib.stride_tricks.sliding_window_view(sky, w).max(1); fx = int(top.argmin()); fy = int(top[fx])
    if fy + h > H: sys.exit(f'the sheet is full at {n}: {fy + h} of {H}')
    sky[fx:fx + w] = fy + h; e = Image.new('RGB', (w, h)); e.paste(t.resize((w, h), Image.NEAREST)); e.paste(t, (G, G)); sheet.paste(e, (fx, fy)); places[n] = [fx + G, fy + G, t.width, t.height]
print('used rows', sky.max(), 'mean', int(sky.mean()), 'of', H, len(places), 'pictures'); sheet.save(OUT, quality=88, method=6); json.dump({'w': W, 'h': H, 'at': places}, open(PLACES, 'w'))
