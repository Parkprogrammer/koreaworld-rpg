"""Sokcho tourist fish market: the long two-storey hall, its stall fronts and the covered lane.

python3 scripts/blender/gen_hero_sokcho_jungang_market.py. +Z is the south gable, +X the covered lane.
flat_text and the extra letter strokes are shared by the other Sokcho and Yangyang beach generators.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_ferry_donghae_mukho import JAMO

STROKES = {
    **JAMO,
    'ㄷ': [(.9, .12, .12, .12), (.12, .12, .12, .88), (.12, .88, .92, .88)],
    'ㅈ': [(.08, .12, .92, .12), (.5, .12, .08, .9), (.46, .4, .92, .9)],
    'ㅊ': [(.32, .02, .68, .02), (.08, .24, .92, .24), (.5, .24, .08, .92), (.46, .5, .92, .92)],
    'ㅍ': [(.05, .1, .95, .1), (.05, .9, .95, .9), (.3, .1, .3, .9), (.7, .1, .7, .9)],
    'ㅑ': [(.4, 0, .4, 1), (.4, .33, .95, .33), (.4, .67, .95, .67)],
    'ㅔ': [(.45, 0, .45, 1), (.05, .5, .45, .5), (.9, 0, .9, 1)],
    'ㅘ': [(.0, .86, .78, .86), (.38, .25, .38, .86), (.98, -1.15, .98, 1), (.98, -.1, 1.2, -.1)],
    'ㅛ': [(0, .85, 1, .85), (.3, .1, .3, .85), (.7, .1, .7, .85)], 'ㅡ': [(0, .5, 1, .5)],
    'ㄺ': [(.02, .1, .42, .1), (.42, .1, .42, .5), (.42, .5, .02, .5), (.02, .5, .02, .9), (.02, .9, .46, .9), (.58, .12, .98, .12), (.98, .12, .92, .92)],
}
LEAD, VOWEL, TAIL = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'


def strokes(text, size):
    """Bars (x0, y0, x1, y1) of a line of Korean, centred on 0 with its feet at 0."""
    x, out = -len(text) * size * 1.12 / 2, []
    for ch in text:
        if ch != ' ':
            n = ord(ch) - 0xac00
            a, v, t = LEAD[n // 588], VOWEL[n % 588 // 28], TAIL[n % 28]
            h = .56 if t != ' ' else 1
            cells = [(a, 0, 0, .56, h), (v, .62, 0, .38, h)] if v in 'ㅏㅐㅑㅓㅔㅕㅣ' else [(a, .15, 0, .7, h * .55), (v, 0, h * .55, 1, h * .45)]
            if t != ' ':
                cells.append((t, .15, .64, .75, .36))
            for j, cx, cy, cw, chh in cells:
                out += [(x + (cx + a * cw) * size, (1 - cy - b * chh) * size, x + (cx + c * cw) * size, (1 - cy - d * chh) * size)
                        for a, b, c, d in STROKES[j]]
        x += size * 1.12
    return out


def flat_text(k, text, x, y, z, size, color, weight=.11, glow=False):
    """Painted letters facing +Z, two triangles a stroke."""
    w = weight * size / 2
    for a, b, c, d in strokes(text, size):
        n = max(1e-6, ((c - a) ** 2 + (d - b) ** 2) ** .5)
        u, v = (c - a) / n * w, (d - b) / n * w
        k.quad(color, [(x + a - u + v, y + b - v - u, z), (x + c + u + v, y + d + v - u, z), (x + c + u - v, y + d + v + u, z), (x + a - u - v, y + b - v + u, z)],
               glow=glow, vary=0)


PLAN = [(11.8, -67.1), (23.9, -48.5), (23.8, 53.5), (4.5, 53.5), (4.5, 59.5), (-18.4, 59.5), (-18.4, -67.0)]
WALL, TRIM, BLUE, TOP = 'ded8ca', 'c3bcae', '1f6d9c', 9.4
AWN = ('2d7fb0', 'c8463a', '3a8c62', 'd98a2b', '2d7fb0', '7a5a9a')
CATCH = ('d8683f', 'b9c4c8', 'd99a4a', '8fa3ab', 'c14f36', 'cfc7a8')


def rise(z, west=False):
    """Lane level along the hall: about .8 m higher half way and on the upper north-west side."""
    return .8 * max(.55 if west and z < 0 else 0, 1 - (z / 56) ** 2)


def bay(k, i, w, floor):
    """One stall front of width w on a wall at z = 0, facing +Z."""
    f = floor
    lit = i % 3 != 2
    k.quad('ffd08a' if lit else '3a3f42', [(-w * .44, f + .1, .03), (w * .44, f + .1, .03), (w * .44, f + 2.75, .03), (-w * .44, f + 2.75, .03)], glow=lit, vary=.12)
    k.box(TRIM, -w / 2, -.6, .14, .5, TOP + .3, .34)
    # Goods inside, silhouetted against the light.
    for u in (-.27, .06, .3):
        a, b, t = w * (u - .08), w * (u + .08), f + 1.3 + .5 * ((i + u * 10) % 1)
        k.quad('5b4a3a' if u < 0 else '6b7478', [(a, f + .1, .08), (b, f + .1, .08), (b, t, .08), (a, t, .08)], vary=.15)
    c = AWN[i % 6]
    y0, y1 = f + 3.1, f + 2.55
    for j in range(4):
        a, b = -w * .46 + w * .23 * j, -w * .46 + w * .23 * (j + 1)
        col = c if j % 2 == 0 else 'ece8dc'
        k.quad(col, [(a, y1, 1.7), (b, y1, 1.7), (b, y0, .1), (a, y0, .1)], vary=.03)
        k.quad(col, [(a, y1 - .28, 1.72), (b, y1 - .28, 1.72), (b, y1, 1.7), (a, y1, 1.7)], vary=.03)
    k.quad((BLUE, 'f0ece0', '8c2f2a', '2f5a46')[i % 4], [(-w * .46, f + 3.2, .2), (w * .46, f + 3.2, .2), (w * .46, f + 4.0, .2), (-w * .46, f + 4.0, .2)], vary=.1)
    # Ice trays or glass tanks out on the pavement.
    if i % 3 == 1:
        k.box('5f9fb4', 0, f + .55, 1.0, w * .8, .6, .9)
        k.box('8d979a', 0, f - .5, 1.0, w * .84, 1.05, .95)
    else:
        for s in (-1, 1):
            k.add(CATCH[(i * 2 + s) % 6], [(s * w * .21 - w * .19, f + .62, 1.5), (s * w * .21 + w * .19, f + .62, 1.5), (s * w * .21 + w * .19, f + 1.0, .7), (s * w * .21 - w * .19, f + 1.0, .7)], [(0, 1, 2, 3)], vary=.15)
            k.box('e2e4e0', s * w * .21, f - .5, 1.05, w * .4, 1.1, .8)
    # Upper floor window with frame and sill.
    k.quad('ffdca0' if i % 5 == 0 else GLASS, [(-w * .36, 5.9, .04), (w * .36, 5.9, .04), (w * .36, 7.6, .04), (-w * .36, 7.6, .04)], glow=i % 5 == 0, vary=.1)
    k.quad('f1efe8', [(-w * .4, 5.88, .02), (-w * .4, 5.88, .32), (w * .4, 5.88, .32), (w * .4, 5.88, .02)])
    k.quad('d5d2c8', [(-w * .4, 5.7, .32), (w * .4, 5.7, .32), (w * .4, 5.88, .32), (-w * .4, 5.88, .32)])
    for u in (-.36, 0, .36):
        k.quad('eeede7', [(w * u - .06, 5.88, .1), (w * u + .06, 5.88, .1), (w * u + .06, 7.65, .1), (w * u - .06, 7.65, .1)])


def hall(k):
    k.prism(WALL, PLAN[::-1], -3, TOP, top=False, shade=lambda x, y, z: .7 if y < 0 else 1)
    k.prism('9fa09a', [(x * .985, z * .995) for x, z in PLAN][::-1], TOP - .7, TOP - .69)
    for a, b in zip(PLAN, PLAN[1:] + PLAN[:1]):
        for y, h, t, c in ((TOP - .15, .3, .75, 'efeae0'), (4.75, .55, .5, BLUE), (8.15, .16, .5, TRIM)):
            k.beam(c, (a[0], y, a[1]), (b[0], y, b[1]), t, h, vary=.02)
    w = 6.0
    for i in range(1, 18):
        z = 56.4 - i * w
        k.push(23.9, 0, z, pi / 2)
        bay(k, i, w, rise(z))
        k.pop()
    for i in range(21):
        z = 56.4 - i * w
        k.push(-18.4, 0, z, -pi / 2)
        bay(k, i + 2, w, rise(z, True))
        k.pop()
    # Glazed barrel over the central aisle.
    r, m = 4.2, 6
    arc = [(2.7 + r * cos(pi * j / m), TOP + .5 + 1.9 * sin(pi * j / m)) for j in range(m + 1)]
    k.box('b7b6ae', 2.7, TOP - .7, -2, 9, 1.25, 108)
    for i in range(18):
        z0, z1 = -56 + i * 6, -50 + i * 6
        for (xa, ya), (xb, yb) in zip(arc, arc[1:]):
            k.quad('a9c4cc' if i % 2 else '9dbac4', [(xa, ya, z0), (xb, yb, z0), (xb, yb, z1), (xa, ya, z1)], vary=.07)
            if i % 2 == 0:
                k.beam('e9ebe8', (xa, ya, z0), (xb, yb, z0), .16, .14, ends=False)
    for z in (-56, 52):
        k.add('8fb0bc', [(x, y, z) for x, y in arc], [tuple(range(m + 1))])
    for i, (x, z) in enumerate(((-12, -50), (-12, -30), (-11, -4), (-12, 22), (-12, 44), (15, -36), (15, -8), (15, 16), (15, 40))):
        k.box('c9ccc8', x, TOP - .7, z, 2.6, 1.5, 1.7)
        k.box('5d666a', x, TOP + .8, z, 1.5, .12, 1.2)
        if i % 4 == 1:
            k.lathe('d8b23c', x, z + 4, [(TOP - .7, 1.0), (TOP + 1.0, 1.0), (TOP + 1.3, .4)], 9)


def gable(k, sign_y, half):
    """Open market mouth on an end wall at z = 0, facing +Z, with a big lit name board."""
    k.quad('26292c', [(-3.4, 0, .04), (3.4, 0, .04), (3.4, 4.3, .04), (-3.4, 4.3, .04)])
    # Aisle seen through the mouth: lit stalls on both sides closing in to the far end.
    for s in (-1, 1):
        for j in range(4):
            a, b = 3.3 - j * .62, 3.3 - (j + 1) * .62
            k.quad('ffcf86' if j % 2 == 0 else 'ffb85e', [(s * a, .15 + j * .1, .06), (s * b, .25 + j * .1, .06), (s * b, 2.9 - j * .16, .06), (s * a, 3.1 - j * .16, .06)][::s], glow=True, vary=.1)
            k.quad(CATCH[j], [(s * a, .02, .08), (s * b, .1 + j * .05, .08), (s * b, .8 - j * .03, .08), (s * a, .95 - j * .03, .08)][::s])
    for x in (-3.7, 3.7):
        k.box('e9e6dc', x, -1, .7, .7, 5.6, 1.5)
        k.box(BLUE, x, 0, 1.47, .5, 3.6, .06)
    k.box(BLUE, 0, 4.4, 1.0, 9.4, .5, 2.4, bottom=True)
    k.box('ffe2ae', 0, 4.32, 1.4, 6, .07, .3, glow=True, bottom=True)
    # Board on standoffs above the canopy.
    k.box('f3f1ea', 0, sign_y, .75, half * 2, 2.7, .35, bottom=True)
    k.beam(BLUE, (-half, sign_y + .12, .95), (half, sign_y + .12, .95), .1, .24)
    k.beam('d8493a', (-half, sign_y + 2.58, .95), (half, sign_y + 2.58, .95), .1, .24)
    flat_text(k, '속초관광수산시장', .1, sign_y + 1.32 - .1 * half, .96, .193 * half, '1c5f92', .13, glow=False)
    for i in range(6):
        x = -half + (i + .5) * half / 3
        k.beam(STEEL, (x, sign_y + 2.7, .8), (x, sign_y + 3.1, 1.9), .06, .06, ends=False)
        k.box('ffe9c0', x, sign_y + 3.0, 1.9, .5, .1, .28, glow=True, bottom=True)


def ends(k):
    for z, yaw, mid, half in ((59.5, 0, -3, 7.2), (-67.05, pi, -4.3, 8.4)):
        k.push(mid, 0, z, yaw)
        gable(k, 5.6, half)
        k.pop()
        for j, x in enumerate([-15, 3.2, 8.8] if z < 0 else [-13.6]):
            k.push(x, 0, z, yaw)
            bay(k, j * 2 + 1, 5.2, 0)
            k.pop()
    for t in (.17, .39, .61, .83):
        k.push(11.8 + 12.1 * t, 0, -67.1 + 18.6 * t, pi - .994)
        bay(k, int(t * 9), 5.2, 0)
        k.pop()


def lane(k):
    """Arched canopy over the lane on the +X side, sprung from the hall and from posts by the shops."""
    x0, x1, z0, z1, n, m = 24.4, 33.2, -29, 45, 11, 6
    arc = [((x0 + x1) / 2 - (x1 - x0) / 2 * cos(pi * j / m), 6.0 + 2.5 * sin(pi * j / m)) for j in range(m + 1)]
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        for (xa, ya), (xb, yb) in zip(arc, arc[1:]):
            k.beam('dfe5e6', (xa, ya, z), (xb, yb, z), .2, .22, ends=False)
        k.beam('dfe5e6', (x0, 6.0, z), (x1, 6.0, z), .1, .1, ends=False)
        k.tube('dfe5e6', [(x1, -.8, z), (x1, 6.0, z)], .12, 5)
        if i == n:
            break
        zb = z + (z1 - z0) / n
        for j, ((xa, ya), (xb, yb)) in enumerate(zip(arc, arc[1:])):
            k.quad('c4d8dc' if (i + j) % 2 else 'b4ccd3', [(xa, ya + .13, z), (xb, yb + .13, z), (xb, yb + .13, zb), (xa, ya + .13, zb)], vary=.05)
        k.box('ffe4b4', (x0 + x1) / 2, 6.0, (z + zb) / 2, .3, .1, 2.6, glow=True, bottom=True)
    for z, yaw in ((z1 + .2, 0), (z0 - .2, pi)):
        k.push((x0 + x1) / 2, 0, z, yaw)
        k.add('eef0ec', [(-3.9, 6.05, 0), (3.9, 6.05, 0), (3.1, 7.6, 0), (1.4, 8.4, 0), (-1.4, 8.4, 0), (-3.1, 7.6, 0)], [(0, 1, 2, 3, 4, 5)], vary=0)
        k.beam('c8463a', (-4.4, 6.0, .05), (4.4, 6.0, .05), .2, .3)
        flat_text(k, '닭전골목', 0, 6.3, .07, 1.15, 'b8322a', .14)
        k.pop()


def build():
    k = Kit('sokcho-jungang-market', 11)
    for part in (hall, ends, lane):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
