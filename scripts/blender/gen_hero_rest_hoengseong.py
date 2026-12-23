"""Hoengseong Service Area, Gangneung bound: long food hall, stall front, restroom wing and car park.

python3 scripts/blender/gen_hero_rest_hoengseong.py
node scripts/regional-landmarks/gangwon/finish.mjs rest-hoengseong

Metres, +Y up, the car park faces +Z. The plan is the mapped footprint, the elevations are estimates.
The car, sign and glazing helpers are shared by the other Pyeongchang road and rail sites.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_gangneung_ktx_station as station  # noqa: E402
from gen_hero_gangneung_ktx_station import LEADS, TAILS, VOWELS, Kit, tint  # noqa: E402

SPLIT = {'ㅚ': ('ㅗ', 'ㅣ'), 'ㅟ': ('ㅜ', 'ㅣ'), 'ㅘ': ('ㅗ', 'ㅏ'), 'ㅢ': ('ㅡ', 'ㅣ')}

VOWEL = {'ㅛ': [[(0, 0), (1, 0)], [(.33, 1), (.33, 0)], [(.67, 1), (.67, 0)]], 'ㅑ': [[(.4, 1), (.4, 0)], [(.4, .66), (1, .66)], [(.4, .34), (1, .34)]]}


def stroke(k, a, b, z, w, color, glow, deep):
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = (dx * dx + dy * dy) ** .5 or 1
    ux, uy = dx / d * w / 2, dy / d * w / 2
    p = [(a[0] - ux + uy, a[1] - uy - ux), (b[0] + ux + uy, b[1] + uy - ux),
         (b[0] + ux - uy, b[1] + uy + ux), (a[0] - ux - uy, a[1] - uy + ux)]
    k.face([(x, y, z) for x, y in p], color, (0, 0, 1), glow)
    if deep:
        for i, j in ((0, 1), (2, 3)):
            k.face([(*p[i], z - deep), (*p[j], z - deep), (*p[j], z), (*p[i], z)], tint(color, .6))


def sign(k, text, x, y, z, size, color, glow=True, gap=1.1, weight=.1, deep=0):
    """Hangul, Latin capitals and digits as raised strokes, centred on x with the baseline at y."""
    n = len(text)
    for i, ch in enumerate(text):
        cx = x + (i - (n - 1) / 2) * size * gap
        code = ord(ch) - 0xAC00
        if ch == ' ':
            continue
        if not 0 <= code < 11172:
            for path in station.JAMO.get(ch) or LATIN[ch]:
                q = [(cx + (u - .5) * size * .62, y + v * size * .9) for u, v in path]
                for a, b in zip(q, q[1:]):
                    stroke(k, a, b, z, weight * size, color, glow, deep)
            continue
        lead, vowel, tail = LEADS[code // 588], VOWELS[code % 588 // 28], TAILS[code % 28].strip()
        low, top = (.36, .95) if tail else (.03, .95)
        parts = []
        if vowel in SPLIT:
            a, b = SPLIT[vowel]
            mid = low + (top - low) * .42
            parts = [(lead, .08, mid + .04, .5, top - mid - .04), (a, .02, low, .64, mid - low - .02), (b, .7, low, .3, top - low)]
        elif vowel in 'ㅗㅜㅡㅠㅛ':
            mid = low + (top - low) * .44
            parts = [(lead, .2, mid + .06, .6, top - mid - .06), (vowel, .03, low, .94, mid - low - .04)]
        else:
            parts = [(lead, .04, low + .05, .46, top - low - .08), (vowel, .56, low, .4, top - low + .03)]
        if tail:
            parts.append((tail, .24, .0, .58, .28))
        for jamo, px, py, w, h in parts:
            for path in {**VOWEL, **station.JAMO}[jamo]:
                if path == 'O':
                    s = .78 if jamo == 'ㅎ' else 1
                    q = [(px + w / 2 + w / 2 * sin(2 * pi * t / 10), py + h * s / 2 * (1 + cos(2 * pi * t / 10))) for t in range(11)]
                else:
                    q = [(px + u * w, py + v * h) for u, v in path]
                q = [(cx + (u - .5) * size, y + v * size) for u, v in q]
                for a, b in zip(q, q[1:]):
                    stroke(k, a, b, z, weight * size, color, glow, 0 if path == 'O' else deep)


LATIN = {
    'H': [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .5), (1, .5)]], 'A': [[(0, 0), (.5, 1), (1, 0)], [(.2, .36), (.8, .36)]],
    'P': [[(0, 0), (0, 1), (.85, 1), (1, .9), (1, .6), (.85, .5), (0, .5)]], 'Y': [[(0, 1), (.5, .5), (1, 1)], [(.5, .5), (.5, 0)]],
    'O': [[(.2, 0), (.8, 0), (1, .2), (1, .8), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0)]],
    'N': [[(0, 0), (0, 1), (1, 0), (1, 1)]], 'G': [[(1, .85), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0), (1, 0), (1, .5), (.55, .5)]],
    'E': [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, .5), (.8, .5)]], 'C': [[(1, .85), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0), (.8, 0), (1, .15)]],
    '7': [[(0, 1), (1, 1), (.4, 0)]], '0': [[(.2, 0), (.8, 0), (1, .2), (1, .8), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0)]],
    'W': [[(0, 1), (.25, 0), (.5, .7), (.75, 0), (1, 1)]], 'I': [[(.5, 0), (.5, 1)]],
}


def glazing(k, x0, x1, y0, y1, z, n, rows=(), frame='59646b', lit=.5, room='6f7f84', transom=None):
    """Glass bay seen from +Z: dark foot, sky tint above, mullions with returns, a few lit panes."""
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + i * w, x0 + (i + 1) * w
        t = ['34505f', '3b5868', '304a5a'][(i * 7 + int(y0 * 3)) % 3]
        k.face([(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)], [tint(t, .6)] * 2 + [tint(t, 1.45)] * 2)
        if k.rng.random() < lit:
            h = y0 + (y1 - y0) * .52
            k.face([(a + .12, h, z + .02), (b - .12, h, z + .02), (b - .12, y1 - .2, z + .02), (a + .12, y1 - .2, z + .02)],
                   tint(room, k.rng.uniform(.85, 1.15)), glow=True)
    for i in range(n + 1):
        a = x0 + i * w
        k.box(a - .045, a + .045, y0, y1, z, z + .14, frame, 'btn')
    for y in rows:
        k.box(x0, x1, y - .045, y + .045, z, z + .11, frame, 'nwe')


def car(k, x, z, yaw, color, y=0, long=4.6, tall=1.45):
    """Parked saloon or van, nose towards local +Z."""
    with k.at(x, z, yaw, y):
        h, w = long / 2, .9
        for s in (-1, 1):
            for e in (-1, 1):
                k.box(s * w - .1, s * w + .1, 0, .62, e * h * .6 - .31, e * h * .6 + .31, '17181a', 'bt' + ('e' if s < 0 else 'w'))
        k.box(-w, w, .26, .86, -h, h, color, '', top=tint(color, 1.08), foot=tint(color, .7))
        a, b = -h * .82, h * .42
        lo = [(-w + .06, .86, a), (w - .06, .86, a), (w - .06, .86, b), (-w + .06, .86, b)]
        hi = [(-w + .2, tall, a + .42), (w - .2, tall, a + .42), (w - .2, tall, b - .75), (-w + .2, tall, b - .75)]
        for i in range(4):
            j = (i + 1) % 4
            cx, cz = (lo[i][0] + lo[j][0]) / 2, (lo[i][2] + lo[j][2]) / 2 - (a + b) / 2
            k.face([lo[i], lo[j], hi[j], hi[i]], ['20292f', '20292f', '4c5d68', '4c5d68'], (cx, 0, cz))
        k.face(hi, tint(color, 1.12), (0, 1, 0))
        k.face([(-.78, .55, h + .01), (.78, .55, h + .01), (.78, .72, h + .01), (-.78, .72, h + .01)], 'b9bfc0', (0, 0, 1))
        k.face([(-.78, .6, -h - .01), (.78, .6, -h - .01), (.78, .74, -h - .01), (-.78, .74, -h - .01)], '6f1d1b', (0, 0, -1))


PAINT = ['d9dad7', '8f9498', '2a2c30', 'e4e3de', '3b4f6b', '6c6f72', '7a2b2a', 'c9c7bf', '1f2226']


def bays(k, x0, x1, z, d, y=0, step=2.5, fill=.6, yaw=0, long=4.6):
    """A row of painted parking bays with cars in some of them."""
    n = int((x1 - x0) / step)
    for i in range(n + 1):
        a = x0 + i * step
        k.face([(a - .06, y + .02, z), (a + .06, y + .02, z), (a + .06, y + .02, z - d), (a - .06, y + .02, z - d)], 'd9d9d2', (0, 1, 0))
        if i < n and k.rng.random() < fill:
            car(k, a + step / 2 + k.rng.uniform(-.1, .1), z - d / 2 + k.rng.uniform(-.15, .15), yaw + (pi if k.rng.random() < .25 else 0),
                k.rng.choice(PAINT), y, long, k.rng.choice([1.45, 1.45, 1.68, 1.85]))


def slab(k, x0, x1, z0, z1, y, color, cells=(6, 3), deep=3, vary=.05):
    """Paving with slightly uneven tone and a buried skirt."""
    nx, nz = cells
    for i in range(nx):
        for j in range(nz):
            a, b = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx
            c, d = z0 + (z1 - z0) * j / nz, z0 + (z1 - z0) * (j + 1) / nz
            k.face([(a, y, d), (b, y, d), (b, y, c), (a, y, c)], color, vary=vary)
    k.box(x0, x1, y - deep, y, z0, z1, tint(color, .8), 'bt')


def lamp(k, x, z, y=0, h=8, arm=1.6, yaw=0):
    with k.at(x, z, yaw, y):
        k.box(-.3, .3, 0, .4, -.3, .3, '8c8d88')
        k.post(0, 0, .09, .4, h, '6d757a', 6, False, r1=.06)
        k.box(-.06, .06, h - .1, h, -.05, arm, '6d757a', '')
        k.box(-.16, .16, h - .16, h - .06, arm - .5, arm + .2, 'e9e4d2', 't', glow=True)


def seams(k, x0, x1, z0, y0, z1, y1, color, step=1.2, thick=.3, out=(0, 1, 0), soffit='cbbda6'):
    """Sloped sheet roof between a front line (z1, y1) and a back line (z0, y0) with standing seams."""
    n = max(1, round((x1 - x0) / step))
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        k.face([(a, y1, z1), (b, y1, z1), (b, y0, z0), (a, y0, z0)], [color, color, tint(color, .9), tint(color, .9)], out, vary=.04)
        if i:
            k.beam((a, y1 + .05, z1), (a, y0 + .05, z0), .07, .12, tint(color, 1.12), ends=False)
    k.face([(x0, y1 - thick, z1), (x1, y1 - thick, z1), (x1, y0 - thick, z0), (x0, y0 - thick, z0)], soffit, (0, -1, 0))
    for x, o in ((x0, -1), (x1, 1)):
        k.face([(x, y1 - thick, z1), (x, y0 - thick, z0), (x, y0, z0), (x, y1, z1)], tint(color, 1.1), (o, 0, 0))


ROOF, WHITE, WOOD, STONE = '69757c', 'dcdcd6', '99714c', 'a69f93'


def stall(k, x, w, z, board, awning):
    """Open snack counter: hatch, shelf, menu light and striped awning."""
    a, b = x - w / 2, x + w / 2
    k.box(a, b, 0, 1.02, z, z + .55, '8a6545', 'bn', top='c9c6bd', foot='5d4632')
    for i in range(4):
        u = a + (b - a) * (i + .5) / 4
        k.box(u - .28, u + .28, 1.02, 1.3, z + .08, z + .42, ['b9793a', 'c9a35a', 'd6d0c0', '8e4a2c'][i], 'bn')
    k.face([(a, 1.02, z + .03), (b, 1.02, z + .03), (b, 2.6, z + .03), (a, 2.6, z + .03)], ['3a2f28', '3a2f28', '6b5842', '6b5842'])
    k.face([(a + .1, 2.05, z + .06), (b - .1, 2.05, z + .06), (b - .1, 2.55, z + .06), (a + .1, 2.55, z + .06)], 'd8c79a', glow=True)
    n = max(4, round(w / .45))
    for i in range(n):
        u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        c = awning if i % 2 else 'e6e3da'
        k.face([(u, 2.62, z + 1.5), (v, 2.62, z + 1.5), (v, 3.1, z + .05), (u, 3.1, z + .05)], c, (0, 1, .3))
        k.face([(u, 2.4, z + 1.5), (v, 2.4, z + 1.5), (v, 2.62, z + 1.5), (u, 2.62, z + 1.5)], tint(c, .9))
    k.box(a, b, 3.18, 3.86, z, z + .16, board, 'bn')
    k.face([(a + .3, 3.32, z + .18), (b - .3, 3.32, z + .18), (b - .3, 3.7, z + .18), (a + .3, 3.7, z + .18)], tint(board, 1.7), glow=True)
    m = max(2, int(w / .75))
    for i in range(m):
        u = a + .55 + (w - 1.1) * i / (m - 1)
        k.box(u - .16, u + .16, 3.4, 3.62, z + .18, z + .21, 'f2efe4', 'bnt')


def table(k, x, z, y=0):
    k.box(x - .75, x + .75, y + .68, y + .74, z - .4, z + .4, 'a7825a', '')
    k.box(x - .05, x + .05, y, y + .68, z - .3, z + .3, '4d5256', 'bt')
    for s in (-1, 1):
        k.box(x - .75, x + .75, y + .4, y + .46, z + s * .78 - .16, z + s * .78 + .16, 'a7825a', '')
        k.box(x - .5, x + .5, y, y + .4, z + s * .78 - .04, z + s * .78 + .04, '4d5256', 'bt')


def hall(k):
    # Main hall on the mapped outline, a taller glazed food court in the middle.
    k.box(-40.3, 46, -6, .3, -16.6, 7, '8d877c', 'bt')
    k.face([(-40.3, .3, 7), (46, .3, 7), (46, .3, -16.6), (-40.3, .3, -16.6)], '9b978d', (0, 1, 0))
    for x0, x1, h in ((-40.3, -13, 5.3), (15, 46, 5.3), (-13, 15, 8.6)):
        k.box(x0, x1, .3, h, -16.4, 6.6, WHITE, 'bts' + ('e' if x0 < -20 else 'w' if x0 == 15 else ''), foot='b9b6ac')
        n = round((x1 - x0) / 3.4)
        for i in range(n):
            a = x0 + (x1 - x0) * (i + .5) / n
            k.box(a - .9, a + .9, 2.4, 3.7, -16.5, -16.4, '46565f', 'bts')
            k.box(a - 1, a + 1, 2.28, 2.4, -16.6, -16.4, '9a978d', 's')
    # Wings: roof falling to the back, deep front eave over the covered walk.
    for x0, x1 in ((-41.2, -13), (15, 47)):
        seams(k, x0, x1, -17.4, 5.25, 11, 6.5, ROOF, 1.3)
        k.box(x0, x1, 5.72, 6.56, 11, 11.14, 'c8cbc9', '', top=WHITE)
        k.box(x0, x1, 5.72, 5.8, 11.14, 11.18, 'f3dfae', 'n', glow=True)
        k.box(x0, x1, 4.2, 5.7, 6.4, 6.6, WOOD, 'nb')
        for i in range(int((x1 - x0) / .5)):
            a = x0 + .25 + i * .5
            k.box(a - .05, a + .05, 4.25, 5.6, 6.6, 6.72, tint(WOOD, .78), 'btn')
    # Food court roof, floating on V columns.
    seams(k, -14.2, 16.2, -17.6, 8.5, 12.4, 10.6, ROOF, 1.2, .4)
    k.box(-14.2, 16.2, 9.2, 10.75, 12.4, 12.6, 'cfd2cf', '', top=WHITE, foot='b6bab8')
    k.box(-14.2, 16.2, 9.12, 9.2, 12.3, 12.62, 'f3dfae', 'n', glow=True)
    for i in range(16):
        a = -13.4 + i * 1.92
        k.box(a - .07, a + .07, 9.0, 9.3, 6.8, 12.3, 'b98e60', 'tn')
    sign(k, '횡성휴게소', 1, 9.36, 12.63, 1.2, '1d4b84', True, 1.35, .13)
    for x in (-11.4, -3.2, 5.2, 13.4):
        for s in (-1, 1):
            k.beam((x, .3, 10.6), (x + s * 1.5, 9.1, 10.9), .2, .26, 'c9ccca', ends=False)
        k.box(x - .45, x + .45, 0, .55, 10.2, 11, '918d84', 'b')
    # Glass front in two tiers with a vestibule.
    glazing(k, -13, 15, .3, 3.7, 6.6, 16, (2.5,), lit=.75, room='8d8266')
    k.box(-13, 15, 3.7, 4.3, 6.5, 6.75, 'bfc3c1', 'n')
    glazing(k, -13, 15, 4.3, 8.8, 6.6, 12, (6.6,), lit=.45)
    for x in (-5, 6.5):
        k.box(x - 2.4, x + 2.4, .3, 3.1, 6.6, 9, '3f5a69', 'bts', foot='263842')
        glazing(k, x - 2.4, x + 2.4, .3, 2.7, 9, 4, (1.2,), lit=1, room='a99868')
        k.box(x - 2.6, x + 2.6, 2.7, 3.2, 6.6, 9.35, 'd0d2ce', 'n', top='a9adab', foot='c0c2be')
        for s in (-.18, .18):
            k.box(x + s - .03, x + s + .03, 1, 1.9, 9.14, 9.24, 'dfe2e0', 'n')
    # Snack stalls along the west wing, shop windows on the other side.
    k.face([(-40.3, .3, 6.5), (-13, .3, 6.5), (-13, 5.6, 6.5), (-40.3, 5.6, 6.5)], ['8f8a7f', '8f8a7f', '6d685f', '6d685f'])
    boards = ['9b3b2a', '2f6a4d', 'b5812c', '34548a', '8a4a6a', '2e6f78']
    for i in range(6):
        stall(k, -38 + i * 4.5, 4.1, 6.6, boards[i], boards[i])
    glazing(k, 15.2, 20.2, .3, 4.1, 6.6, 4, (2.6,), lit=.8, room='9a8f70')
    for x in (-40.6, -34, -27.2, -20.4, -13.8, 17.6):
        k.box(x - .13, x + .13, .1, 5.75, 10.3, 10.56, 'bcc0be', 'bt')
        k.box(x - .24, x + .24, 0, .35, 10.18, 10.68, '8a867d', 'b')
    # Plant on the roof.
    for x, w in ((-30, 3), (-22, 2.2), (27, 3), (37, 2.4)):
        k.box(x - w / 2, x + w / 2, 5.4, 7.2, -13, -10.6, 'b3b7b6', 'b', vary=.06)
        for j in range(3):
            k.box(x - w / 2 + .2, x + w / 2 - .2, 5.95 + j * .35, 6.1 + j * .35, -10.6, -10.55, '5b6266', 'btn')


def restrooms(k):
    # The low block in front of the west wing.
    x0, x1, z0, z1 = 20.2, 46, 7, 16.4
    k.box(x0, x1, -6, .3, z0, z1, '8d877c', 'btn')
    k.box(x0, x1, .3, 4.3, z0, z1, STONE, 'btn', foot='857e73')
    for i in range(9):
        for j in range(4):
            a, b, y = x0 + (x1 - x0) * i / 9, x0 + (x1 - x0) * (i + 1) / 9, .3 + j
            off = .02 if (i + j) % 2 else .05
            k.face([(a + .03, y + .03, z1 + off), (b - .03, y + .03, z1 + off), (b - .03, y + .97, z1 + off), (a + .03, y + .97, z1 + off)], STONE, vary=.12)
    k.box(x0 - .8, x1 + .8, 4.3, 4.9, z0 - .2, z1 + 1.6, 'cfd2cf', '', top='8d9496', foot='a9adab')
    k.box(x0 - .8, x1 + .8, 4.24, 4.3, z1 + 1.2, z1 + 1.4, 'f3dfae', 't', glow=True)
    for x, c in ((26, '2c5b94'), (33.2, '7a7f82'), (40.4, 'a9414a')):
        w = 2.3 if x != 33.2 else 1.1
        k.box(x - w, x + w, .3, 3.2, z1 - .2, z1 + .08, '2c2a28', 'bn', foot='1b1a19')
        k.box(x - w, x - w + .7, .3, 3, z1 + .02, z1 + .3, c, 'bn')
        k.box(x - w - .15, x + w + .15, 3.2, 3.95, z1 + .05, z1 + .22, c, 'bn')
        # Plain standing figure on each entrance board.
        k.box(x - .1, x + .1, 3.32, 3.62, z1 + .22, z1 + .26, 'f3f2ea', 'bn', glow=True)
        k.lathe([(.001, 3.68), (.075, 3.75), (.001, 3.83)], 'f3f2ea', 6, x, z1 + .25, glow=True)
    for i in range(6):
        a = x0 + 2.4 + i * 4.2
        k.box(a - .8, a + .8, 3.3, 3.9, z1 + .02, z1 + .06, '596b75', 'bn') if i not in (1, 3, 5) else None


def forecourt(k):
    slab(k, -41, 62, 7, 18.4, .14, 'aca79c', (17, 3), 4)
    # Tactile strip and kerb, then asphalt with bays facing the hall.
    k.box(-41, 62, .02, .2, 18.4, 18.7, 'c5c2b8', 'b')
    slab(k, -24, 62, 18.7, 53, .06, '4a4c4e', (12, 5), 3, .07)
    bays(k, -22, 60, 24, 5, .06, fill=.62, yaw=pi)
    bays(k, -14, 56, 36, 5, .06, fill=.45, yaw=pi)
    bays(k, -14, 56, 41.1, 5, .06, fill=.4)
    for x in (-8, 20, 48):
        lamp(k, x, 36.05, .06, 9)
    for x in (12, 42):
        k.face([(x - .12, .09, 26), (x + .12, .09, 26), (x + .12, .09, 29), (x - .12, .09, 29)], 'd9d9d2', (0, 1, 0))
        k.face([(x - .5, .09, 29), (x + .5, .09, 29), (x, .09, 30.4)], 'd9d9d2', (0, 1, 0))
    # Crossing to the doors.
    for i in range(7):
        a = -1.6 + i * .8
        k.face([(a, .09, 24.6), (a + .45, .09, 24.6), (a + .45, .09, 31), (a, .09, 31)], 'd9d9d2', (0, 1, 0))
    for x in (-36, -30, -24, -18):
        table(k, x, 14.6, .14)
        k.post(x, 14.6, .03, .8, 2.9, 'd8d8d2', 5, False)
        k.lathe([(1.7, 2.45), (.02, 3.05)], ['b5523c', '3f7a5b', 'cfa548', '4a6b93'][int((x + 36) / 6)], 8, x, 14.6)
        k.lathe([(.02, 3.0), (1.7, 2.42)], '6b655a', 8, x, 14.6)
    for x in range(-12, 18, 4):
        k.post(x, 17.9, .07, .14, .95, 'c9b24a', 6)
    # Totem at the entry side.
    k.box(56, 57, .1, 9, 13.5, 16.5, '2b4f7d', 'b', top='c9ccca', foot='22405f')
    with k.at(56.5, 16.52, 0):
        for i, ch in enumerate('횡성'):
            sign(k, ch, 0, 7.4 - i * 1.0, 0, .8, 'f0f0ea', True)
    with k.at(57.02, 15, pi / 2):
        for i, ch in enumerate('횡성휴게소'):
            sign(k, ch, 0, 7.2 - i * 1.35, 0, 1.15, 'f0f0ea', True)
    with k.at(55.98, 15, -pi / 2):
        for i, ch in enumerate('횡성휴게소'):
            sign(k, ch, 0, 7.2 - i * 1.35, 0, 1.15, 'f0f0ea', True)
    # Service huts behind the hall.
    k.box(-39.8, -9.3, -5, 3.4, -21.5, -18, 'b1aca0', 'bt', vary=.03)
    seams(k, -40.2, -8.9, -21.9, 3.3, -17.6, 3.9, '5d686e', 2)
    k.box(33.6, 40.2, -5, 3.6, -19.7, -16.4, 'b7b2a6', 'bn', top='82888a')


if __name__ == '__main__':
    kit = Kit('Hoengseong Service Area', (.95, .76, .46), seed=17)
    hall(kit)
    restrooms(kit)
    forecourt(kit)
    kit.save('rest-hoengseong')
