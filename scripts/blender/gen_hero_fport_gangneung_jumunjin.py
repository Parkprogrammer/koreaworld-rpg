"""Jumunjin harbour: the two linked open fish halls on the quay and a squid boat.

python3 scripts/blender/gen_hero_fport_gangneung_jumunjin.py
+X is east (the water), +Z south. The V plan follows the map footprint; the elevations are estimates.
The lettering and window helpers are shared with the other Gangneung town generators.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_ferry_donghae_mukho import JAMO

STROKES = dict(JAMO)
STROKES.update({
    'ㅇ': [(.5 + .4 * cos(tau * i / 8), .5 + .4 * sin(tau * i / 8), .5 + .4 * cos(tau * (i + 1) / 8), .5 + .4 * sin(tau * (i + 1) / 8)) for i in range(8)],
    'ㅈ': [(.08, .12, .92, .12), (.5, .12, .08, .9), (.5, .4, .92, .9)],
    'ㄷ': [(.12, .12, .9, .12), (.12, .12, .12, .88), (.12, .88, .92, .88)],
    'ㅍ': [(.08, .12, .92, .12), (.32, .12, .32, .86), (.68, .12, .68, .86), (.05, .86, .95, .86)],
    'ㅡ': [(0, .5, 1, .5)],
    'ㅚ': [(.35, .1, .35, .75), (0, .78, .7, .78), (.96, -1.0, .96, 1)],
    'ㅔ': [(.35, 0, .35, 1), (-.05, .5, .35, .5), (.85, 0, .85, 1)],
    'ㅘ': [(.35, .1, .35, .75), (0, .78, .7, .78), (.92, -1.0, .92, 1), (.92, 0, 1.2, 0)],
})


def text(k, words, x, y, z, size, color, *, glow=False, weight=.13):
    """Flat Korean letters facing +Z, centred on x with their feet at y."""
    lead, vowel, tail = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
    x -= (len(words) * 1.14 - .14) * size / 2
    for ch in words:
        if ch != ' ':
            n = ord(ch) - 0xac00
            a, v, t = lead[n // 588], vowel[n % 588 // 28], tail[n % 28]
            h = .56 if t != ' ' else 1
            cells = [(a, 0, 0, .56, h), (v, .62, 0, .38, h)] if v in 'ㅏㅐㅓㅔㅕㅣ' else [(a, .15, 0, .7, h * .55), (v, 0, h * .58, 1, h * .42)]
            if t != ' ':
                cells.append((t, .15, .66, .75, .34))
            for j, cx, cy, cw, chh in cells:
                for x0, y0, x1, y1 in STROKES[j]:
                    p, q = [(x + (cx + u * cw) * size, y + (1 - cy - w * chh) * size) for u, w in ((x0, y0), (x1, y1))]
                    dx, dy = q[0] - p[0], q[1] - p[1]
                    m = weight * size / 2 / (dx * dx + dy * dy) ** .5
                    ex, ey, sx, sy = dx * m * .9, dy * m * .9, -dy * m, dx * m
                    k.quad(color, [(p[0] - ex - sx, p[1] - ey - sy, z), (q[0] + ex - sx, q[1] + ey - sy, z),
                                   (q[0] + ex + sx, q[1] + ey + sy, z), (p[0] - ex + sx, p[1] - ey + sy, z)], glow=glow, vary=0)
        x += size * 1.14


def panes(k, x0, x1, y0, y1, z, step, *, lit=4, seed=0, frame='dfe3e2', sill=True):
    """A run of framed panes facing +Z."""
    n = max(1, round((x1 - x0) / step))
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        on = lit and (i * 5 + seed) % lit == 0
        k.quad('ffdca0' if on else GLASS, [(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)], glow=bool(on), vary=.12)
    for i in range(n + 1):
        a = x0 + (x1 - x0) * i / n
        k.quad(frame, [(a - .06, y0, z + .05), (a + .06, y0, z + .05), (a + .06, y1, z + .05), (a - .06, y1, z + .05)])
    k.box(frame, (x0 + x1) / 2, y1, z + .04, x1 - x0 + .14, .1, .14)
    if sill:
        k.box(frame, (x0 + x1) / 2, y0 - .1, z + .08, x1 - x0 + .2, .1, .24)


FLOOR, EAVE, RIDGE, HALF = 1.3, 6.5, 9.0, 9.4
ROOF, WHITE, CONC, DARK = '2c678c', 'e6e8e3', '9d9c95', '36424a'
AWNING = (('c8432f', 'efeadf'), ('2a6f9f', 'efeadf'), ('d8962c', 'efeadf'), ('37805a', 'efeadf'))


def hall(k, length, front, seed, words):
    """One long shed centred on local x. front is +1 or -1, the side with the market stalls."""
    k.box(CONC, 0, -5, 0, length, 5 + FLOOR, 2 * HALF + 2, shade=lambda x, y, z: .62 if y < 0 else 1)
    k.quad('83857f', [(-length / 2, FLOOR + .01, front * 10.35 - .16), (-length / 2, FLOOR + .01, front * 10.35 + .16), (length / 2, FLOOR + .01, front * 10.35 + .16), (length / 2, FLOOR + .01, front * 10.35 - .16)])
    n, back = round(length / 6.6), -front
    w = length / n
    over = HALF + 1.7

    def lift(z):
        t = abs(z) / over
        return RIDGE - (RIDGE - EAVE + .15) * (.8 * t + .2 * t * t)
    zs = [-over, -5.6, 0, 5.6, over]
    ribs = n * 2
    for i in range(ribs):  # Profiled sheet with alternating pans
        a, b = -length / 2 + length * i / ribs, -length / 2 + length * (i + 1) / ribs
        rise = .1 if i % 2 else 0
        for p, q in zip(zs, zs[1:]):
            k.quad(ROOF, [(a, lift(p) + rise, p), (a, lift(q) + rise, q), (b, lift(q) + rise, q), (b, lift(p) + rise, p)], vary=.09)
    for p, q in zip(zs, zs[1:]):
        k.quad('aab0ac', [(-length / 2, lift(p) - .28, p), (length / 2, lift(p) - .28, p), (length / 2, lift(q) - .28, q), (-length / 2, lift(q) - .28, q)], shade=lambda *_: .55)
        for s in (-1, 1):
            k.beam(WHITE, (s * length / 2, lift(p) - .1, p), (s * length / 2, lift(q) - .1, q), .12, .42)
    for s in (-1, 1):
        k.box(WHITE, 0, lift(over) - .32, s * over, length + .1, .42, .14, bottom=True)
        k.beam('b9bfbc', (-length / 2, EAVE - .3, s * HALF), (length / 2, EAVE - .3, s * HALF), .3, .5, ends=False)
        # Clerestory monitor along the ridge.
        k.quad('9db4bd', [(-length / 2 + 4, RIDGE - .1, s * 1.5), (length / 2 - 4, RIDGE - .1, s * 1.5), (length / 2 - 4, RIDGE + .75, s * 1.5), (-length / 2 + 4, RIDGE + .75, s * 1.5)], vary=0)
        k.quad(ROOF, [(-length / 2 + 3.6, RIDGE + .7, s * 2.0), (length / 2 - 3.6, RIDGE + .7, s * 2.0), (length / 2 - 3.6, RIDGE + 1.1, 0), (-length / 2 + 3.6, RIDGE + 1.1, 0)], shade=lambda *_: 1.12)
        k.quad(WHITE, [(s * (length / 2 - 4), RIDGE - .1, -1.5), (s * (length / 2 - 4), RIDGE - .1, 1.5), (s * (length / 2 - 4), RIDGE + .7, 1.5), (s * (length / 2 - 4), RIDGE + 1.05, 0), (s * (length / 2 - 4), RIDGE + .7, -1.5)])
    for i in range(n + 1):
        x = -length / 2 + .2 + (length - .4) * i / n
        for s in (-1, 1):
            k.box(STEEL, x, FLOOR, s * HALF, .3, EAVE - FLOOR - .1, .34)
            if s == back:
                k.box('d3a62f', x, FLOOR, s * HALF, .36, 1.0, .4)
            k.beam(STEEL, (x, EAVE - .35, s * HALF), (x, RIDGE - .5, 0), .16, .34, ends=False)
    for i in range(n):
        x = -length / 2 + w * (i + .5)
        # Auction side: roller shutters, half of them raised.
        k.box('d8dbd4', x, 5.0, back * (HALF - .05), w - .3, 1.3, .2)
        if (i + seed) % 3 == 0:
            for j in range(4):
                k.quad('8fa0a6' if j % 2 else '9dadb2', [(x - w / 2 + .3, FLOOR + .925 * j, back * HALF), (x + w / 2 - .3, FLOOR + .925 * j, back * HALF), (x + w / 2 - .3, FLOOR + .925 * j + .925, back * HALF), (x - w / 2 + .3, FLOOR + .925 * j + .925, back * HALF)], vary=.02)
        k.box('fff0cc', x, EAVE - .75, -2 * back, w * .55, .08, .22, glow=True, bottom=True)
        # Market side: a striped awning over live tanks, tubs and crates.
        colors = AWNING[(i + seed) % 4]
        z = front * HALF
        for j in range(5):
            a, b = x - w / 2 + .25 + (w - .5) * j / 5, x - w / 2 + .25 + (w - .5) * (j + 1) / 5
            c = colors[j % 2]
            k.quad(c, [(a, 4.25, z + front * 1.75), (b, 4.25, z + front * 1.75), (b, 5.0, z + front * .15), (a, 5.0, z + front * .15)])
            k.quad(c, [(a, 3.98, z + front * 1.76), (b, 3.98, z + front * 1.76), (b, 4.25, z + front * 1.75), (a, 4.25, z + front * 1.75)], shade=lambda *_: .85)
        k.box('f2efe4', x, 5.08, z + front * .1, w - .4, .95, .14)
        k.push(0, 0, z + front * .18, 0 if front > 0 else pi)
        if i % 2 == 0:
            text(k, words[i // 2 % len(words)], x * front, 5.22, 0, .62, ('b8372a', '1f5b86', '2c6a4a')[(i + seed) % 3], weight=.15)
        k.pop()
        tz = z - front * .9
        k.box('5c6d73', x, FLOOR, tz, w - 1.4, .5, 1.1)
        k.quad(('64c2cf', '54afc4')[i % 2], [(x - w / 2 + .75, FLOOR + .5, tz + front * .54), (x + w / 2 - .75, FLOOR + .5, tz + front * .54), (x + w / 2 - .75, FLOOR + 1.2, tz + front * .54), (x - w / 2 + .75, FLOOR + 1.2, tz + front * .54)], glow=True)
        k.box('8fa3a8', x, FLOOR + 1.2, tz, w - 1.4, .1, 1.12)
        for j in range(2):
            c = ('c4502f', '2f77a8', 'd8a43a', 'e8ebea')[(i + j + seed) % 4]
            k.box(c, x - 1.5 + j * 2.4, FLOOR, z + front * .55, .95, .42 + .3 * ((i + j) % 2), .7, vary=.08)


def corner(k):
    """Two storey block where the halls meet, glazed towards the yard and the basin."""
    plan = [(25.5, 5), (36.5, -12.3), (46.7, -5), (45, 39), (25.5, 38.4)]
    top = 11.4
    k.prism(CONC, [(x + (.5 if x > 30 else 0), z) for x, z in plan], -5, FLOOR, shade=lambda x, y, z: .62 if y < 0 else 1)
    k.prism(WHITE, plan, FLOOR, top)
    k.prism(ROOF, [((x - 36) * 1.05 + 36, (z - 13) * 1.04 + 13) for x, z in plan], top - .5, top - .05, bottom=True, vary=.02)
    k.prism('b3b7b2', [((x - 36) * .96 + 36, (z - 13) * .97 + 13) for x, z in plan], top - .1, top + .02)
    k.push(25.5, 0, 21.7, -pi / 2)  # Yard side between the two halls
    k.box(DARK, -10.6, 7.5, .1, 10.6, 2.4, .2)
    text(k, '주문진항', -10.6, 7.8, .22, 1.85, 'fff2cc', glow=True, weight=.14)
    panes(k, -15.8, -5.4, 1.4, 5.0, .04, 1.75, lit=3)
    k.box(ROOF, -10.6, 5.3, 1.2, 11, .2, 2.4, bottom=True)
    k.pop()
    k.push(45.87, 0, 17, pi / 2 - .0386)
    panes(k, -20, 20, 7.6, 10.2, .1, 2.1, lit=5, seed=2)
    for i in range(6):
        x = -17.5 + i * 7
        k.box('8fa0a6' if i % 2 else '52707e', x, FLOOR, .06, 5.2, 3.9, .12)
        for j in range(4):
            y = FLOOR + .7 + j * .85
            k.quad('62757e', [(x - 2.6, y, .13), (x + 2.6, y, .13), (x + 2.6, y + .1, .13), (x - 2.6, y + .1, .13)])
        k.box('fff0cc', x, 5.55, .35, 1.1, .12, .35, glow=True, bottom=True)
    k.box(ROOF, 0, 5.8, 1.5, 42, .2, 3.2, bottom=True)
    k.box(DARK, 0, 6.0, 2.9, 10.4, 1.75, .16)
    text(k, '주문진항', 0, 6.18, 3.0, 1.4, 'fff2cc', glow=True, weight=.14)
    for i in range(7):
        k.beam(WHITE, (-21 + i * 7, 7.2, .1), (-21 + i * 7, 6.0, 2.9), .09, .09, ends=False)
    k.pop()
    for x, z in ((31, 10), (38, 25)):
        k.box('9aa3a4', x, top, z, 3, 1.4, 2.2)
        k.lathe('6f7a7c', x, z, [(top + 1.4, .7), (top + 1.6, .7)], 8)


def apron(k):
    """Unloading strip on the basin side, a step down from the halls."""
    k.box('8c8d87', 54, -8, 14, 17, 5.9, 62, shade=lambda x, y, z: .6 if y < -4 else 1)
    k.steps('a5a49c', (54.5, -2.1, -8), (47.2, FLOOR, -8), 5, 10, skirt=3)
    k.steps('a5a49c', (54.5, -2.1, 34), (46.2, FLOOR, 34), 5, 10, skirt=3)
    for i in range(6):
        for j in range(3):
            k.quad('97988f', [(49.6 + j * 4.2, -2.07, -13.6 + i * 9.4), (49.6 + j * 4.2, -2.07, -4.6 + i * 9.4), (53.6 + j * 4.2, -2.07, -4.6 + i * 9.4), (53.6 + j * 4.2, -2.07, -13.6 + i * 9.4)], vary=.1)
    for i in range(8):
        k.box('c9c9c0', 62, -2.1, -13 + i * 7.7, .8, .35, 6.4)
    for i in range(9):  # Stacked fish crates and heaped nets
        z = -4 + i * 5
        for j in range(1 + i % 3):
            k.box(('3b77a6', 'e4e8e8', 'c9642f')[(i + j) % 3], 57 + (i * 7 % 4), -2.1 + j * .4, z, 1.2, .38, .8, vary=.05)
        if i % 3 == 1:
            k.lathe(('2f6d5e', '3a5f86', '7a4a33')[i % 3], 51.5, z + 2, [(-2.1, 1.4), (-1.6, 1.1), (-1.2, .4)], 8, smooth=False, vary=.2)
    for z in (-14, 3, 20, 42):
        k.tube('55626a', [(61, -2.1, z), (61, 5.4, z), (59.4, 5.9, z)], .09, 5)
        k.box('ffeecb', 59.1, 5.8, z, .9, .1, .35, glow=True, bottom=True)
    # Steps from the yard into the halls and timber racks where squid is dried.
    k.steps('a5a49c', (22, -1.2, 5), (19, FLOOR, 15.2), 5, 7, skirt=2)
    k.steps('a5a49c', (-30, 0, 9.5), (-30, FLOOR, 14.9), 6, 5, skirt=2)
    for i in range(3):
        x, z = -34 + i * 9, -13 + i * 3.4
        g = 1.2 - i * .75
        for s in (-3, 0, 3):
            for d in (-.8, .8):
                k.beam('8a6b48', (x + s, g - 1.2, z + d), (x + s, g + 2.3, z), .08, .08, ends=False)
        for y in (1.25, 1.75, 2.25):
            k.beam('b89a6a', (x - 3.3, g + y, z), (x + 3.3, g + y, z), .06, .06, ends=False)
            for j in range(6):
                u = x - 2.8 + j * 1.1
                k.add('d9b79a', [(u - .15, g + y, z + .04), (u + .15, g + y, z + .04), (u + .12, g + y - .3, z + .04), (u, g + y - .46, z + .04), (u - .12, g + y - .3, z + .04)], [(0, 1, 2, 3, 4)], vary=.1)


def boat(k, x, z, yaw, water, hull):
    """Squid jigger: raked hull, aft wheelhouse and two rows of fishing lamps."""
    k.push(x, water, z, yaw)
    rows = []
    for i in range(9):
        t = i / 8
        u = -9 + 18 * t
        w = 2.35 * (1 - max(0, (t - .55) / .45) ** 2 * .94) * (.86 + .14 * min(1, t * 4))
        y = 1.35 + 1.5 * max(0, t - .35) ** 1.5 * 1.6
        rake = 1.7 * max(0, t - .6)
        rows.append([(u - .2, -.7, 0), (u, 0, -w * .82), (u + rake, y, -w), (u + rake, y, w), (u, 0, w * .82)])
    for a, b in zip(rows, rows[1:]):
        for j, c in ((0, '8c3a2e'), (1, hull), (3, hull), (4, '8c3a2e')):
            p, q = a[j], a[(j + 1) % 5]
            r, s = b[(j + 1) % 5], b[j]
            k.quad(c, [p, s, r, q], vary=.03)
        k.quad('8d8a7c', [(a[2][0], a[2][1] - .55, a[2][2] * .97), (a[3][0], a[3][1] - .55, a[3][2] * .97), (b[3][0], b[3][1] - .55, b[3][2] * .97), (b[2][0], b[2][1] - .55, b[2][2] * .97)])
        for j in (2, 3):
            k.beam('f1efe6', a[j], b[j], .2, .16, ends=False)
    k.add(hull, rows[0], [(0, 1, 2, 3, 4)])
    k.box('f1f1ec', -4.6, .8, 0, 5.4, 2.3, 3.2)
    k.box('f1f1ec', -3.9, 3.1, 0, 3.4, 1.9, 2.7)
    k.box('2a6f9f', -3.9, 5.0, 0, 4.0, .16, 3.2, bottom=True)
    for s in (-1, 1):
        k.quad(GLASS, [(-5.2, 3.8, s * 1.37), (-2.6, 3.8, s * 1.37), (-2.6, 4.7, s * 1.37), (-5.2, 4.7, s * 1.37)])
        k.quad(GLASS, [(-6.6, 1.7, s * 1.62), (-3, 1.7, s * 1.62), (-3, 2.5, s * 1.62), (-6.6, 2.5, s * 1.62)])
    k.quad('ffe2ae', [(-2.18, 3.8, 1.1), (-2.18, 3.8, -1.1), (-2.18, 4.7, -1.1), (-2.18, 4.7, 1.1)], glow=True)
    for u, h in ((-5.2, 8.3), (6.6, 5.8)):
        k.tube('e9e6da', [(u, 1.4, 0), (u, h, 0)], .09, 5)
    for s in (-1, 1):
        k.beam(STEEL, (-1.6, 4.4, s * 1.0), (6.9, 4.4, s * .7), .06, .06, ends=False)
        for i in range(7):
            u = -1.2 + i * 1.28
            k.box('f5e6b4', u, 3.9, s * (1.0 - i * .03), .24, .42, .24, top=.6, glow=True, bottom=True)
        for i in range(4):
            u = -.4 + i * 2.1
            k.box('4e6570', u, 1.35, s * 2.2, .7, 1.0, .5)
    k.tube('d6d1be', [(-5.2, 8.2, 0), (6.6, 5.7, 0), (9.4, 3.1, 0)], .03, 3)
    k.pop()


def build():
    k = Kit('fport-gangneung-jumunjin', 83)
    k.push(1.5, 0, -23.3, -.605)
    hall(k, 66, 1, 0, ('활어', '오징어', '생선', '대게'))
    k.pop()
    k.push(-15.8, 0, 26.6, -.028)
    hall(k, 83, -1, 2, ('건어물', '오징어', '문어', '생선', '수산시장'))
    k.pop()
    corner(k)
    apron(k)
    boat(k, 93.5, 52, pi / 2, -6.4, '2f6f93')
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris(), 'triangles')
    kit.export()
