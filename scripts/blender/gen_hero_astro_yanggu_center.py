"""Gukto Jeongjungang observatory, Yanggu: a crescent building opening to the country's centre point.

python3 scripts/blender/gen_hero_astro_yanggu_center.py. Metres, +Y up, +Z front (south south east).
The plan follows the regional footprint. The facades and the relief map are estimates.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit, noise
from gen_hero_ferry_donghae_mukho import JAMO

STROKES = JAMO | {
    'ㄷ': [(.12, .12, .88, .12), (.12, .12, .12, .88), (.12, .88, .9, .88)],
    'ㅈ': [(.05, .12, .95, .12), (.5, .12, .08, .92), (.42, .45, .92, .92)],
    'ㅊ': [(.32, 0, .68, 0), (.05, .24, .95, .24), (.5, .24, .08, .95), (.42, .54, .92, .95)],
    'ㅔ': [(.85, 0, .85, 1), (.5, 0, .5, 1), (.05, .5, .5, .5)],
    'ㅑ': [(.4, 0, .4, 1), (.4, .33, .95, .33), (.4, .67, .95, .67)],
    'ㅘ': [(.32, .1, .32, .8), (0, .8, .66, .8), (.95, -1.2, .95, 1), (.95, -.1, 1.15, -.1)],
    'ㅠ': [(0, .2, 1, .2), (.3, .2, .3, .95), (.7, .2, .7, .95)]}

WALL, TRIM, STONE, PAVE = 'e3e4df', 'f1f1ec', '8f8c84', 'a8a498'
FLOOR, TWO, THREE = 1.5, 9.3, 12.3
LIT = 'ffd89a'


def on_wall(k, a, b, y=0):
    """Frame at the middle of a wall from a to b, +Z looking to the left of the walk."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    k.push((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, atan2(-dz, dx))
    return hypot(dx, dz)


def letters(k, text, x, y, z, size, color, *, depth=.1, weight=.12, glow=False):
    """Standing Korean letters facing +Z, centred on x with their feet at y."""
    lead, vowel, tail = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
    x -= (len(text) - 1) * size * 1.12 / 2 + size / 2
    for ch in text:
        if ch != ' ':
            n = ord(ch) - 0xac00
            a, v, t = lead[n // 588], vowel[n % 588 // 28], tail[n % 28]
            h = .56 if t != ' ' else 1
            cells = [(a, 0, 0, .56, h), (v, .62, 0, .38, h)] if v in 'ㅏㅐㅑㅓㅔㅕㅣ' else [(a, .15, 0, .7, h * .55), (v, 0, h * .55, 1, h * .45)]
            if t != ' ':
                cells.append((t, .15, .64, .75, .36))
            for j, cx, cy, cw, high in cells:
                for x0, y0, x1, y1 in STROKES[j]:
                    k.beam(color, (x + (cx + x0 * cw) * size, y + (1 - cy - y0 * high) * size, z), (x + (cx + x1 * cw) * size, y + (1 - cy - y1 * high) * size, z),
                           depth, weight * size, ends=False, glow=glow, vary=0)
        x += size * 1.12


def pane(k, x, y, w, h, lit=False, sill=True, mull=1, frame='c9ced0', back=.03, glass=GLASS):
    """Window on the current wall: pane, mullions, transom and sill, no hidden faces."""
    k.quad(LIT if lit else glass, [(x - w / 2, y, back), (x + w / 2, y, back), (x + w / 2, y + h, back), (x - w / 2, y + h, back)],
           glow=lit, vary=.1)
    for i in range(mull + 1 if mull else 0):
        u = x - w / 2 + w * i / mull
        k.quad(frame, [(u - .04, y, back + .05), (u + .04, y, back + .05), (u + .04, y + h, back + .05), (u - .04, y + h, back + .05)])
    if sill:
        k.box(frame, x, y - .1, back + .06, w + .16, .1, .18)
        k.box(frame, x, y + h, back + .06, w + .16, .1, .18, bottom=True)


def panels(k, w, y0, y1, color, step=1.5, rows=2, gap=.03, z=0, vary=.05):
    """Cladding sheets with dark joints."""
    n = max(1, round(w / step))
    k.quad('6c7274', [(-w / 2, y0, z), (w / 2, y0, z), (w / 2, y1, z), (-w / 2, y1, z)], vary=0)
    for i in range(n):
        for j in range(rows):
            a, b = -w / 2 + w * i / n + gap, -w / 2 + w * (i + 1) / n - gap
            c, d = y0 + (y1 - y0) * j / rows + gap, y0 + (y1 - y0) * (j + 1) / rows - gap
            k.quad(color, [(a, c, z + .03), (b, c, z + .03), (b, d, z + .03), (a, d, z + .03)], vary=vary)


# Inner curve of the crescent, west to east, then the east tip and the back.
def inner(t):
    a = pi * (1.19 + .66 * t)
    return -2.0 + 18.8 * cos(a), 20.2 + 18.8 * sin(a)


INNER = [inner(i / 18) for i in range(19)]
SPLIT = 9
TIP = [(18.6, 11.4), (21.9, 9.2)]
BACK = [(20.0, 4.6), (16.6, .1), (12.3, -4.0), (7.4, -6.6), (2.2, -7.4), (-1.6, -7.2)]
WEST = [(-3.6, -16.6), (-5.6, -18.0), (-8.0, -17.0), (-23.0, -6.8), (-24.3, -4.4), (-23.9, -1.6), (-20.6, 13.2)]


def shell(k):
    """Closed walls run with the outside on the left of the walk."""
    for i, (a, b) in enumerate(zip(INNER, INNER[1:])):
        west = i < SPLIT
        top = THREE if west else TWO
        w = on_wall(k, a, b)
        k.quad(STONE, [(-w / 2, -3, 0), (w / 2, -3, 0), (w / 2, FLOOR + .35, 0), (-w / 2, FLOOR + .35, 0)])
        door = i in (8, 9)
        for level, (y, h) in enumerate(((FLOOR + (.1 if door else .5), 3.1 if door else 2.7), (FLOOR + 4.3, 2.8), (THREE - 2.65, 1.75))):
            if level == 2 and not west:
                continue
            pane(k, 0, y, w - .04, h, lit=(i * 5 + level * 3) % 7 in (0, 3) and not (level == 1 and 5 < i < 12), sill=False, mull=2, frame='dfe2e1', back=.0)
        for y0, y1 in ((FLOOR + 3.2, FLOOR + 4.3), (FLOOR + 7.1, TWO)) + (((TWO, THREE - 2.65), (THREE - .9, THREE)) if west else ()):
            k.quad(WALL, [(-w / 2, y0, .1), (w / 2, y0, .1), (w / 2, y1, .1), (-w / 2, y1, .1)], vary=.03)
            k.quad(WALL, [(-w / 2, y0, -.02), (w / 2, y0, -.02), (w / 2, y0, .1), (-w / 2, y0, .1)], shade=lambda *_: .5)
            k.quad(TRIM, [(-w / 2, y0 + .06, .13), (w / 2, y0 + .06, .13), (w / 2, y0 + .16, .13), (-w / 2, y0 + .16, .13)])
        # Fins break the long glass wall into bays, deeper every second one.
        k.box(TRIM, -w / 2, FLOOR, .14, .18, top - FLOOR, .5 if i % 2 else .24)
        k.pop()
    outer = [INNER[-1]] + TIP + BACK
    for i, (a, b) in enumerate(zip(outer, outer[1:])):
        w = on_wall(k, a, b)
        k.quad(STONE, [(-w / 2, -3, 0), (w / 2, -3, 0), (w / 2, FLOOR + .6, 0), (-w / 2, FLOOR + .6, 0)])
        panels(k, w, FLOOR + .6, TWO, WALL, 1.6, 4)
        if i > 1:
            for y in (FLOOR + 1.3, FLOOR + 4.9):
                pane(k, 0, y, min(2.4, w * .55), 1.5, lit=(i + int(y)) % 3 == 0, mull=2, back=.06)
        k.pop()
    back = [BACK[-1]] + WEST + [INNER[0]]
    for i, (a, b) in enumerate(zip(back, back[1:])):
        w = on_wall(k, a, b)
        k.quad(STONE, [(-w / 2, -4.5, 0), (w / 2, -4.5, 0), (w / 2, FLOOR + .6, 0), (-w / 2, FLOOR + .6, 0)], shade=lambda x, y, z: .8 if y < 0 else 1)
        panels(k, w, FLOOR + .6, THREE, WALL if w > 4 else 'b9c2c6', 1.7, 6)
        if w > 8:
            n = round(w / 4.4)
            for j in range(n):
                for y in (FLOOR + 1.3, FLOOR + 4.9):
                    pane(k, -w / 2 + w * (j + .5) / n, y, 2.0, 1.6, lit=(j * 2 + int(y) + i) % 5 == 0, mull=2, back=.06)
            if i == 6:  # basement doors where the ground falls to the west
                pane(k, 2, -1.7, 3.2, 2.3, mull=4, back=.05)
        k.pop()
    wing = INNER[SPLIT:] + TIP + BACK
    block = INNER[:SPLIT + 1] + [BACK[-1]] + WEST
    for plan, top in ((wing, TWO), (block, THREE)):
        k.prism('8e9290', plan, top - .02, top, vary=0)
        for a, b in zip(plan, plan[1:] + plan[:1]):
            k.beam(TRIM, (a[0], top + .12, a[1]), (b[0], top + .12, b[1]), .5, .55, ends=False)
    # Wall of the taller part above the wing roof.
    w = on_wall(k, INNER[SPLIT], BACK[-1])
    panels(k, w, TWO, THREE, WALL, 1.6, 2)
    pane(k, -1.6, TWO + .1, 1.0, 2.1, mull=1, back=.06)
    k.pop()


def dome(k, x, z, r, base, top, n=28):
    """Turning dome on a panelled drum. The slit faces south."""
    ring = [(x + (r + .45) * cos(tau * i / n), z + (r + .45) * sin(tau * i / n)) for i in range(n)]
    for i in range(n):
        a, b = ring[(i + 1) % n], ring[i]
        w = on_wall(k, a, b)
        k.quad(WALL if i % 2 else 'd5d8d5', [(-w / 2, base, 0), (w / 2, base, 0), (w / 2, top - .5, 0), (-w / 2, top - .5, 0)], vary=.02)
        k.quad('5e686c', [(-w / 2, top - .5, -.06), (w / 2, top - .5, -.06), (w / 2, top + .1, -.06), (-w / 2, top + .1, -.06)])
        if i % 4 == 1:
            pane(k, 0, base + .35, w * .7, .75, lit=i % 8 == 1, sill=False, back=.03)
        k.pop()
    k.lathe('aeb5b7', x, z, [(top - .02, r + .6), (top + .22, r + .6), (top + .3, r + .02)], n, caps=(False, False), smooth=False)
    # Half sphere of metal gores.
    rows = 7
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        pts = [(x + r * cos(pi / 2 * j / rows) * cos(t), top + .25 + r * sin(pi / 2 * j / rows), z + r * cos(pi / 2 * j / rows) * sin(t))
               for j in range(rows + 1) for t in (a, b)]
        k.add(('dfe3e4', 'cdd3d5')[i % 2], pts, [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(rows)], vary=.025)
    # Shutter rails and the closed twin leaves over the crown.
    half, up = .17 * r, 9
    arc = [(top + .25 + (r + .1) * sin(t), z + (r + .1) * cos(t)) for t in (pi * .64 * i / up for i in range(up + 1))]
    for (y0, z0), (y1, z1) in zip(arc, arc[1:]):
        for lo, hi, c in ((-half, -.06, 'b8c0c3'), (-.06, .06, '3f484c'), (.06, half, 'b8c0c3')):
            k.quad(c, [(x + lo, y0, z0), (x + hi, y0, z0), (x + hi, y1, z1), (x + lo, y1, z1)], vary=.02)
    for s in (-1, 1):
        k.tube('8b9598', [(x + s * half, y, q) for y, q in arc], .09, 4)


def roofs(k):
    # Main 800 mm telescope dome over the thick western part.
    dome(k, -11.6, -5.0, 4.4, THREE, THREE + 1.85)


def observing_deck(k):
    """Small telescopes on the wing roof under a roof that slides along two rails."""
    for x, z in ((6, 1.2), (9.2, 1.0), (12.2, 3.0)):
        k.lathe('4a5256', x, z, [(TWO, .28), (TWO + .9, .16)], 7)
        k.tube('e9ebea', [(x - .3, TWO + .95, z - .45), (x + .35, TWO + 1.45, z + .55)], .17, 8)
    k.push(2.6, TWO, -3.6, -.12)
    for w0, y, h, dz in ((7.4, 0, 2.2, 4.8),):
        k.box('c5cbcc', 0, y, 0, w0, h, dz)
        for i in range(8):
            for s in (-1, 1):
                k.box('9ba4a7', -w0 / 2 + .5 + i * .92, y, s * dz / 2, .07, h, .07)
        for s in (-1, 1):
            k.add('dbdfdf', [(-w0 / 2 - .2, h, s * (dz / 2 + .3)), (w0 / 2 + .2, h, s * (dz / 2 + .3)), (w0 / 2 + .2, h + .9, 0), (-w0 / 2 - .2, h + .9, 0)],
                  [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)])
            k.add('c5cbcc', [(s * w0 / 2, h, -dz / 2), (s * w0 / 2, h, dz / 2), (s * w0 / 2, h + .85, 0)], [(0, 1, 2)])
            k.beam(STEEL, (-w0 / 2, h - .05, s * (dz / 2 + .12)), (w0 / 2 + 5.2, h - .05, s * (dz / 2 + .12)), .14, .16)
            k.box(STEEL, w0 / 2 + 5, 0, s * (dz / 2 + .12), .14, h - .1, .14)
    k.pop()
    edge = [(x, TWO + .35, z) for x, z in [(p[0] * .985, p[1] - .35) for p in INNER[SPLIT + 1:]] + [(18.3, 10.6), (21.2, 8.9)] + [(x - .35, z + .3) for x, z in BACK[:5]]]
    k.rail('c7cdcf', edge, 1.05, 1.9, rows=(1, .62, .3), t=.045)


def entrance(k):
    # Drum shaped canopy over the doors in the hollow of the crescent.
    x, z = -2, 3.4
    plan = [(x + 4.4 * cos(a), z + .4 + 2.6 * sin(a)) for a in [pi * i / 12 for i in range(13)]] + [(x - 4.4, 1), (x + 4.4, 1)]
    k.prism('f2f2ee', plan, FLOOR + 3.35, FLOOR + 3.85, bottom=True)
    k.quad(LIT, [(x - 2.6, FLOOR + 3.32, z + .4), (x - 2.6, FLOOR + 3.32, z + .9), (x + 2.6, FLOOR + 3.32, z + .9), (x + 2.6, FLOOR + 3.32, z + .4)][::-1], glow=True)
    for s in (-1, 1):
        k.lathe('d3d7d7', x + s * 3.3, z + 1.5, [(FLOOR, .2), (FLOOR + 3.4, .2)], 10, caps=(False, False))
        k.box('6b7376', x + s * .95, FLOOR + 1.0, 1.72, .06, .5, .12)
    k.box(STEEL, -2, FLOOR + 3.85, 5.2, 7.4, .2, .08)
    letters(k, '국토정중앙천문대', -2, FLOOR + 4.12, 5.2, .82, 'f7f7f2', depth=.12, weight=.14)


def korea_map(k):
    """Low relief of the peninsula in front of the building with the centre point picked out."""
    # Coast, x east and y north, unit 9.6 m.
    pts = [(-.30, .77), (-.17, .86), (-.02, .93), (.08, .95), (.16, 1.03), (.30, 1.08), (.38, 1.0), (.27, .9), (.27, .8), (.14, .72), (.02, .66), (.07, .56),
           (.16, .48), (.25, .36), (.27, .22), (.29, .13), (.2, .06), (.08, .03), (-.03, .0), (-.13, .01), (-.13, .13), (-.08, .24), (-.14, .3), (-.1, .38), (-.18, .44),
           (-.32, .44), (-.24, .54), (-.25, .63), (-.34, .7)]
    k.push(-1.5, FLOOR, 17.6)
    k.lathe('77746c', 0, 0, [(-5, 6.6), (.32, 6.6), (.42, 6.45), (.42, 6.1)], 28, caps=(False, False), smooth=False)
    k.add('4f6f82', [(6.15 * cos(tau * i / 28), .37, 6.15 * sin(tau * i / 28)) for i in range(28)][::-1], [tuple(range(28))])
    s = 9.6
    plan = [((x + .02) * s, (.53 - y) * s) for x, y in pts]
    k.prism('b9b2a1', plan, .3, lambda x, z: .72 + .16 * noise(x * .5 + 3, z * .5), vary=.02)
    # Main ridge down the east side.
    ridge = [(.1, .9), (.17, .78), (.05, .68), (.14, .56), (.22, .42), (.18, .3), (.05, .2), (.02, .1)]
    for (ax, ay), (bx, by) in zip(ridge, ridge[1:]):
        k.beam('8d9a72', ((ax + .02) * s, .78, (.53 - ay) * s), ((bx + .02) * s, .78, (.53 - by) * s), .55, .34)
    cx, cz = .11 * s, (.53 - .53) * s
    k.lathe('b23b2e', cx, cz, [(.7, .34), (.9, .34), (.98, .14), (1.9, .07)], 10)
    k.lathe('ffb27a', cx, cz, [(1.9, .05), (2.05, .17), (2.2, .05)], 8, glow=True)
    k.pop()


def forecourt(k):
    # Paving in rings and rays inside the arms of the crescent, retained where the slope falls away.
    c = (-2.0, 20.2)
    rings = [0, 6.8, 9.6, 12.6, 15.6, 18.9]
    n = 32
    for j, (r0, r1) in enumerate(zip(rings, rings[1:])):
        for i in range(n):
            a, b = tau * i / n, tau * (i + 1) / n
            if j > 2 and sin((a + b) / 2) > sin(3 * pi / 16):
                continue
            q = [(c[0] + r * cos(t), FLOOR + .02, c[1] + r * sin(t)) for r, t in ((r0, a), (r0, b), (r1, b), (r1, a))]
            k.quad(('b3aea2', 'a19c90', 'bab5a8')[(i + j) % 3] if i % 8 else 'd1cdc2', q[::-1], vary=.05)
    edge = [(c[0] + r * cos(t), c[1] + r * sin(t)) for r, t in [(18.9, pi * 1.19), (18.9, pi * 17 / 16)] + [(18.9, pi - i * pi / 16) for i in range(4)] + [(12.6, pi * 13 / 16 - i * pi / 16) for i in range(11)] + [(18.9, pi * 3 / 16 - i * pi / 16) for i in range(4)] + [(18.9, -pi / 8)]]
    for a, b in zip(edge, edge[1:]):
        k.add('8b877d', [(a[0], -5, a[1]), (b[0], -5, b[1]), (b[0], FLOOR + .02, b[1]), (a[0], FLOOR + .02, a[1])], [(0, 1, 2, 3)], vary=.08)
        k.beam('c9c5ba', (a[0], FLOOR + .1, a[1]), (b[0], FLOOR + .1, b[1]), .4, .26, ends=False)
    k.steps('b5b1a6', (-2, -1.6, 38.3), (-2, FLOOR, 32.6), 7, 16, skirt=3)
    for s in (-1, 1):
        k.rail(STEEL, [(-2 + s * 3.4, FLOOR + .1, 32.8), (-2 + s * 3.4, -1.5, 38.2)], .95, 2, rows=(1,))
        for z in (13, 22, 28):
            x = -2 + s * (15 if z < 25 else 10.6)
            z2 = z if z < 25 else 26.6
            k.tube('545d61', [(x, FLOOR, z2), (x, FLOOR + 3.4, z2)], .06, 6)
            k.lathe('ffe0a8', x, z2, [(FLOOR + 3.4, .16), (FLOOR + 3.75, .2)], 8, glow=True)
            k.lathe('545d61', x, z2, [(FLOOR + 3.75, .3), (FLOOR + 3.85, .1)], 8)
        # Benches facing the relief map.
        k.box('8c6f51', -2 + s * 9.4, FLOOR + .4, 14.4, .5, .09, 2.6, yaw=s * .5)
        k.box('7a7c79', -2 + s * 9.4, FLOOR, 14.4, .3, .4, 1.9, yaw=s * .5)


def build():
    k = Kit('astro-yanggu-center', 38)
    for part in (shell, roofs, observing_deck, entrance, korea_map, forecourt):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
