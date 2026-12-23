"""Gossi Cave, Yeongwol: the mouth in the river cliff, its landing and the long footbridge over the Namhan River.

python3 scripts/blender/gen_hero_cave_yeongwol_gossi.py. Metres, +Y up, +Z from the cave toward the road.
Y 0 is the bridge deck at the cave. SLOPE holds terrain samples relative to it.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import STROKES, letters
from gen_hero_cave_samcheok_hwanseongul import cave_mouth
from gen_hero_donghae_mukho_lighthouse import STEEL, Kit, noise

STROKES['ㅆ'] = [(.28, .1, .02, .9), (.24, .4, .5, .9), (.74, .1, .5, .9), (.72, .4, .98, .9)]
CONCRETE, GIRDER, RAILING, DECK = 'b3b0a7', '3f7f86', 'e4e8e6', 'a79f92'
START, END, FACE = 26.0, 196.0, 13.0
# Rows z = -50 .. 40 step 10, columns x = -50 .. 50 step 10.
SLOPE = [(44.8, 43.5, 42.4, 41.3, 40.4, 39.5, 39.1, 39.4, 40.3, 42.2, 44.7), (39.4, 37.7, 35.9, 34.4, 32.6, 31.3, 31.2, 31.9, 33.5, 36.1, 38.5),
         (33.9, 32, 30.1, 27.9, 25.8, 24.3, 23.7, 24.3, 26, 28.6, 31.6), (27.1, 25.1, 23.2, 21, 19.2, 17.4, 16.4, 16.7, 18, 20.5, 24),
         (20.3, 17.4, 15.4, 13.8, 12.2, 10.5, 9.2, 9.1, 10, 12.1, 15.9), (14.2, 10.6, 8.4, 6.7, 4.8, 3.2, 2.1, 1.6, 1.8, 3.6, 7.4),
         (8.6, 4.9, 2.5, .4, -1.6, -3.6, -4.9, -5.5, -6.1, -4.4, -.9), (2.4, -1, -2.9, -4.7, -6.7, -8.6, -10, -10.9, -11.6, -11, -8.6),
         (-3.4, -5.6, -7.3, -9, -10.6, -12.2, -13.3, -14.5, -15.3, -15.6, -14.6), (-7.5, -8.6, -10, -11.5, -12.8, -14, -15.1, -16.5, -17.4, -18.5, -18.8)]


def ground(x, z):
    u, v = min(9.99, max(0, (x + 50) / 10)), min(8.99, max(0, (z + 50) / 10))
    i, j = int(u), int(v)
    u, v = u - i, v - j
    a, b = SLOPE[j], SLOPE[j + 1]
    return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (b[i] * (1 - u) + b[i + 1] * u) * v


def deck_y(z):
    """The deck falls a little toward the road, with a slight camber."""
    t = min(1, max(0, (z - START) / (END - START)))
    return -1.0 * t + 1.1 * sin(pi * t)


def bridge(k):
    n = 40
    zs = [START + (END - START) * i / n for i in range(n + 1)]
    half = 1.75
    for i, (a, b) in enumerate(zip(zs, zs[1:])):
        ya, yb = deck_y(a), deck_y(b)
        for p, q in ((a, (a + b) / 2), ((a + b) / 2, b)):
            k.quad(DECK, [(-half, deck_y(p), p), (-half, deck_y(q), q), (half, deck_y(q), q), (half, deck_y(p), p)], vary=.1)
        k.quad('5a5f5d', [(half, ya - .35, a), (half, yb - .35, b), (-half, yb - .35, b), (-half, ya - .35, a)])
        for s in (-1, 1):
            k.quad(CONCRETE, [(s * half, ya - .4, a), (s * half, yb - .4, b), (s * half, yb + .12, b), (s * half, ya + .12, a)][::-s])
            # Plate girder with a bottom flange and stiffeners, one side of the web is enough.
            x = s * 1.15
            k.quad(GIRDER, [(x, ya - 1.5, a), (x, yb - 1.5, b), (x, yb - .35, b), (x, ya - .35, a)][::-s], vary=.05)
            k.beam(GIRDER, (x, ya - 1.5, a), (x, yb - 1.5, b), .55, .1, ends=False, vary=.03)
            if i % 2:
                k.box(GIRDER, x + s * .12, ya - 1.5, a, .2, 1.1, .08)
            r = s * (half - .08)
            k.beam(RAILING, (r, ya + 1.25, a), (r, yb + 1.25, b), .1, .1, ends=False, vary=.02)
            for h in (.92, .64, .36):
                k.quad(RAILING, [(r, ya + h - .03, a), (r, yb + h - .03, b), (r, yb + h + .03, b), (r, ya + h + .03, a)], vary=.02)
            k.box('3f6f78', r, ya, a, .11, 1.3, .11)
        if i % 4 == 0:
            k.beam(GIRDER, (-1, ya - 1, a), (1, ya - 1, a), .12, .5, ends=False)
    # River piers with cutwaters and hammerheads.
    for z in (48, 72, 96, 120, 144, 170):
        y, low = deck_y(z), -19.5 if z < 150 else -14
        for k0, w, d, y0, y1 in (('9d9a91', 2.0, 1.5, low, y - 3.0), ('8a877e', 3.4, 3.0, low, -15.2 if z < 150 else -9.8)):
            plan = [(-w / 2 - d * .45, z), (-w / 2, z - d / 2), (w / 2, z - d / 2), (w / 2 + d * .45, z), (w / 2, z + d / 2), (-w / 2, z + d / 2)]
            k.prism(k0, plan, y0, y1, shade=lambda x, yy, zz: .6 if yy < -12 else 1)
        k.add(CONCRETE, [(-1.3, y - 3, z - .75), (1.3, y - 3, z - .75), (1.3, y - 3, z + .75), (-1.3, y - 3, z + .75),
                         (-1.95, y - 2.1, z - .8), (1.95, y - 2.1, z - .8), (1.95, y - 2.1, z + .8), (-1.95, y - 2.1, z + .8)],
              [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], convex=True)
        k.box(CONCRETE, 0, y - 2.1, z, 3.9, .45, 1.6, bottom=True)
    for z in range(38, 190, 25):
        s = 1 if z % 2 else -1
        y = deck_y(z)
        k.tube('dfe3e2', [(s * 1.9, y - .2, z), (s * 1.9, y + 3.6, z), (s * 1.4, y + 4.0, z), (s * .8, y + 4.05, z)], .06, 5)
        k.box('ffe2ae', s * .9, y + 3.93, z, .6, .07, .24, glow=True, bottom=True)


# z, height (None: above the terrain) and offset of each bed from the bank upward.
BEDS = [(18.5, None, -4.5), (16.6, -4, 0), (15.2, 0, 0), (14.6, 2.6, 0), (12.8, 3.3, 0), (12.3, 7.4, 0), (10.2, 8.3, 0), (9.6, 12.6, 0),
        (6.4, 13.6, 0), (5.7, 17.2, 0), (0, 18.6, 0), (-1.2, 21.5, 0), (-9, None, 7.5), (-10, None, 10.5), (-19, None, 5), (-20, None, 7.5), (-33, None, -3)]
PINES = ((-38, 2), (-29, -14), (-21, 1), (-13, -13), (-7, 2), (13, 1), (22, -13), (31, 0), (40, -12))


def cliff(k, ground=ground, steps=BEDS, hole=(4.3, -9, 6), pines=PINES, seed=0, nx=33, half=48):
    """One bedded limestone face: every column climbs from the river bank to the wooded slope behind.

    hole: half width, foot and head of the opening left for the cave mouth.
    """
    grid = []
    for i in range(nx + 1):
        x = -half + 2 * half * i / nx
        edge = min(1, (half - abs(x)) / 14)
        row = []
        for j, (z, y, up) in enumerate(steps):
            push = 2.6 * noise(x * .13 + seed, j * .22, 3) + 1.3 * noise(x * .43, j * .5, 8)
            zz = z + push * min(1, max(0, (abs(x) - 3) / 4)) - (1 - edge) * 5 + max(0, abs(x) - 20) * .12
            low = ground(x, zz)
            yy = low + up if y is None else y + 1.6 * noise(x * .1, j * .3, 5)
            row.append((x + .8 * noise(x, j), low - 2 + (max(yy, low - 1.5) - low + 2) * edge if j else low - 4, zz))
        grid.append(row)
    for i in range(nx):
        for j in range(len(steps) - 1):
            p = grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]
            mid = [sum(v[a] for v in p) / 4 for a in range(3)]
            if abs(mid[0]) < hole[0] and hole[1] < mid[1] < hole[2] and mid[2] > 5:
                continue
            face = abs(p[0][1] - p[3][1]) > .8 * abs(p[0][2] - p[3][2])
            color = ('a5a196', '949086', 'b0aca0')[(j // 2 + i // 5) % 3] if face else ('7c8060', '8f8c7c', '6d7753')[(i * 3 + j) % 3]
            tone = (.86 if face else 1) * (1 + .22 * noise(mid[0] * .5, mid[1] * .3, 1))
            for t in ((0, 1, 2), (0, 2, 3)):
                k.add(color, [p[v] for v in t], [(0, 1, 2)], vary=.07, shade=lambda *_, t=tone: t)
    for i, (x, z) in enumerate(pines):
        k.pine(x, max(ground(x, z) + 4, 0) + (6 if z > 0 else 3), z, 6 + i % 4, i, .12)


def landing(k):
    # Platform cut into the bank, on a coursed retaining wall.
    for x0, x1, z0, z1 in ((-8.5, 8.5, FACE - 4, START),):
        k.quad('a8a295', [(x0, .02, z0), (x0, .02, z1), (x1, .02, z1), (x1, .02, z0)])
        for r in range(9):
            y = -13.5 + r * 1.5
            for i in range(7):
                a, b = x0 + (x1 - x0) * i / 7, x0 + (x1 - x0) * (i + 1) / 7
                k.quad('918c80' if (i + r) % 3 else 'a39e92', [(a, y, z1), (b, y, z1), (b, y + 1.44, z1), (a, y + 1.44, z1)], vary=.12)
        for x, s in ((x0, -1), (x1, 1)):
            k.quad('8c877b', [(x, -13.5, z0), (x, -13.5, z1), (x, .02, z1), (x, .02, z0)][::-s])
            k.rail(RAILING, [(x, 0, 17), (x, 0, z1 - .2), (s * 1.9, 0, z1 - .2)], 1.25, 1.8, rows=(1, .68, .4), post='3f6f78')
    for i in range(6):
        for j in range(7):
            if (i + j) % 2:
                x, z = -8.4 + i * 2.8, FACE + .8 + j * 1.75
                k.quad('b5afa2', [(x, .035, z), (x, .035, z + 1.75), (x + 2.8, .035, z + 1.75), (x + 2.8, .035, z)])
    # Natural arch in the wall, closed by an iron gate leaf standing open.
    k.push(0, .05, FACE)
    cave_mouth(k, 5.4, 4.6, 8, seed=7, spread=1.05)
    for a, b, c, d in ((-8, -3.6, 0, 8), (3.6, 8, 0, 8), (-3.6, 3.6, 5.4, 8)):  # rock behind the lip
        k.quad('57534a', [(a, c, -2.3), (b, c, -2.3), (b, d, -2.3), (a, d, -2.3)])
    k.box('6c675d', 0, 0, .5, 3.4, .16, .9)
    for i in range(7):
        k.box('3d4548', 2.35, .1, .4 + i * .3, .05, 2.6, .05)
    for y in (.2, 1.4, 2.6):
        k.box('3d4548', 2.35, y, 1.3, .07, .08, 2.0)
    for s in (-1, 1):
        for z in (-2.5, -5.5):
            k.box('ffc877', s * 1.75, .5, z, .18, .24, .18, glow=True)
        k.rail(STEEL, [(s * 1.5, .1, 1.2), (s * 1.3, .15, -7)], 1.05, 2, rows=(1, .55))
    k.pop()
    # Helmet and ticket check booth beside the mouth.
    k.push(-6.1, 0, 19.4, .5)
    k.box('d9d2c0', 0, 0, 0, 3.4, 2.7, 2.8)
    k.box('7a5c3e', 0, 0, 0, 3.46, .7, 2.86)
    k.quad('ffd89a', [(-1.2, 1.05, 1.44), (.7, 1.05, 1.44), (.7, 2.15, 1.44), (-1.2, 2.15, 1.44)], glow=True)
    k.quad('4b4038', [(.9, .05, 1.45), (1.55, .05, 1.45), (1.55, 2.1, 1.45), (.9, 2.1, 1.45)])
    k.box('7a5c3e', -.25, .95, 1.6, 2.1, .08, .45, bottom=True)
    k.box('4d5a5e', 0, 2.7, .3, 4.2, .16, 4.0, bottom=True)
    k.box('4d5a5e', 0, 2.86, .3, 3.6, .5, 3.2, top=.35)
    k.pop()
    # Geology panel.
    k.push(6.2, 0, 20, -.55)
    for x in (-1, 1):
        k.box('6a5138', x, 0, 0, .14, 2.1, .14)
    k.box('e8e4d6', 0, .9, .06, 2.1, 1.15, .08)
    for i, c in enumerate(('8fae9b', 'b49a72', '7d93a5')):
        k.box(c, -.68 + i * .68, 1.12, .12, .58, .7, .03)
    k.box('6a5138', 0, 2.1, 0, 2.5, .12, .7, bottom=True)
    k.pop()


def road_end(k):
    """Approach slab, stone gate posts and the name over the bridge head."""
    y = deck_y(END)
    k.box('8d877a', 0, -9, END + 6, 9, 9 + y - .02, 13)
    for i in range(3):
        for j in range(4):
            k.quad('b5afa2' if (i + j) % 2 else 'a8a295', [(-4.5 + i * 3, y + .01, END - .5 + j * 3.25), (-4.5 + i * 3, y + .01, END + 2.75 + j * 3.25), (-1.5 + i * 3, y + .01, END + 2.75 + j * 3.25), (-1.5 + i * 3, y + .01, END - .5 + j * 3.25)])
    for s in (-1, 1):
        for r in range(6):
            k.box('98948a', s * 2.9, y + r * .75, END + .6, 1.35 - r * .03, .73, 1.35 - r * .03, vary=.13)
        k.box('c0bbaf', s * 2.9, y + 4.5, END + .6, 1.6, .22, 1.6, bottom=True)
        k.rail(RAILING, [(s * 4.4, y, END + .8), (s * 4.4, y, END + 12)], 1.25, 1.9, rows=(1, .68, .4), post='3f6f78')
    k.box('6a5138', 0, y + 4.72, END + .6, 8.2, .3, 1.1, bottom=True)
    k.box('6a5138', 0, y + 5.02, END + .6, 6.6, 1.55, .4)
    for face, r in ((1, 0), (-1, pi)):
        k.push(0, y, END + .6, r)
        letters(k, '고씨굴', 0, 5.2, .25, 1.12, 'f3efe0', depth=.1, weight=.13)
        k.pop()
    for i in range(6):  # weathered shingle cap
        k.box('5a4a3a', -3.1 + i * 1.24, y + 6.57, END + .6, 1.2, .14, 1.5, bottom=True, vary=.15)
    for s in (-1, 1):
        k.box('ffe2ae', s * 1.6, y + 4.66, END + .6, 1.3, .06, .2, glow=True, bottom=True)
    # Sign board with a cave map by the approach.
    k.push(-3.4, y, END + 8, .9)
    for x in (-1.2, 1.2):
        k.box('6a5138', x, 0, 0, .16, 2.4, .16)
    k.box('e8e4d6', 0, .95, .07, 2.5, 1.35, .08)
    k.tube('a2805a', [(-1, 1.3, .13), (-.5, 1.7, .13), (.1, 1.5, .13), (.5, 1.95, .13), (1, 1.6, .13)], .05, 4)
    k.box('6a5138', 0, 2.4, 0, 3, .12, .8, bottom=True)
    k.pop()


def build():
    k = Kit('cave-yeongwol-gossi', 23)
    for part in (landing, cliff, bridge, road_end):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
