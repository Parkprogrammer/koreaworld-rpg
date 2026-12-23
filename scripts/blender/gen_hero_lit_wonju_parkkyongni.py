"""Park Kyongni Literature Park, Wonju: the writer's old house and garden, the round
two storey book cafe and the five storey House of Literature by the car park.

python3 scripts/blender/gen_hero_lit_wonju_parkkyongni.py
node scripts/regional-landmarks/gangwon/finish.mjs lit-wonju-parkkyongni

+Z is south. Plans, positions and yaw follow the regional footprints. Storeys, the round
cafe, pond, vegetable plot and pale rock are documented; finishes are estimates.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import JAMO, Kit, letters, tint  # noqa: E402

# Two compound vowels wrapped under the leading consonant.
JAMO.setdefault('ㅢ', [[(-1.45, -.03), (.35, -.03)], [(.8, 1), (.8, -.06)]])
JAMO.setdefault('ㅝ', [[(-1.5, -.02), (.25, -.02)], [(-.6, -.02), (-.6, -.17)], [(.8, 1), (.8, -.12)], [(.2, .3), (.8, .3)]])

# Terrain relative to the house yard, rows z -70..60 and columns x -60..80 every 10 m.
DEM = [[156.6, 156.3, 155.6, 155.0, 154.8, 155.1, 155.9, 156.4, 156.6, 156.6, 156.6, 156.5, 155.8, 154.7, 153.8],
       [156.9, 156.7, 155.9, 155.3, 155.0, 155.3, 156.0, 156.7, 157.1, 157.2, 157.2, 157.2, 156.5, 155.2, 153.9],
       [157.0, 157.0, 156.7, 156.0, 155.7, 156.1, 156.8, 157.0, 157.2, 157.8, 158.0, 157.8, 157.2, 155.9, 154.7],
       [157.5, 157.2, 156.7, 156.6, 156.9, 157.3, 157.5, 157.7, 158.3, 159.0, 159.3, 159.0, 158.3, 157.0, 155.9],
       [158.2, 157.7, 157.2, 157.4, 158.0, 158.3, 158.4, 159.0, 159.8, 160.2, 160.3, 160.2, 159.8, 158.6, 157.3],
       [158.9, 158.8, 158.8, 158.8, 158.8, 159.0, 159.7, 160.4, 160.9, 160.9, 160.9, 160.9, 160.9, 159.9, 158.4],
       [160.0, 160.2, 160.1, 160.2, 160.1, 160.0, 160.4, 161.1, 161.8, 162.1, 161.8, 161.5, 161.2, 160.2, 158.7],
       [161.3, 161.5, 161.4, 161.4, 161.5, 161.4, 161.4, 161.8, 162.5, 163.1, 162.8, 162.1, 161.1, 160.0, 158.6],
       [162.8, 162.7, 162.8, 162.8, 162.8, 162.8, 162.7, 162.8, 162.9, 163.0, 163.1, 162.6, 161.3, 160.0, 158.5],
       [164.1, 164.1, 164.2, 164.2, 164.0, 163.5, 163.2, 163.1, 163.0, 162.9, 163.2, 162.9, 161.5, 159.8, 158.0],
       [165.3, 165.3, 165.4, 165.2, 164.6, 163.8, 163.1, 162.9, 163.0, 163.0, 163.0, 162.6, 161.2, 159.4, 157.6],
       [165.9, 166.0, 165.8, 165.1, 164.5, 163.8, 163.1, 162.9, 163.0, 163.0, 162.7, 161.8, 160.5, 159.1, 157.6],
       [166.1, 165.8, 165.2, 164.6, 164.0, 163.3, 162.7, 162.7, 163.2, 163.1, 162.6, 161.6, 160.3, 158.9, 157.6],
       [165.8, 165.4, 164.7, 163.9, 163.1, 162.3, 161.9, 162.4, 163.0, 162.9, 162.5, 161.7, 160.3, 159.1, 157.8]]
BASE = 163.0
PLASTER, STONE, TILE, WOOD = 'e3dccb', '9a9083', '6d4a3c', '7a5539'
GLASS, WARM = '40525a', 'ffdca0'
CONCRETE, DARK, SLAT = 'bdbbb4', '4b4d4d', '8d6a4b'


def ground(x, z):
    u, v = min(13.99, max(0, (x + 60) / 10)), min(12.99, max(0, (z + 70) / 10))
    i, j = int(u), int(v)
    a, b = u - i, v - j
    top = DEM[j][i] * (1 - a) + DEM[j][i + 1] * a
    low = DEM[j + 1][i] * (1 - a) + DEM[j + 1][i + 1] * a
    return top * (1 - b) + low * b - BASE


def ribbon(k, path, width, color, lift=.14, slabs=False):
    """Walk draped over the terrain, with a kerb skirt on both sides."""
    pts = []
    for (ax, az), (bx, bz) in zip(path, path[1:]):
        n = max(1, round(hypot(bx - ax, bz - az) / 3.2))
        pts += [(ax + (bx - ax) * i / n, az + (bz - az) * i / n) for i in range(n)]
    pts.append(path[-1])
    rows = []
    for i, (x, z) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        d = hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = -(b[1] - a[1]) / d * width / 2, (b[0] - a[0]) / d * width / 2
        l, r = (x + nx, z + nz), (x - nx, z - nz)
        y = max(ground(*l), ground(*r), ground(x, z)) + lift
        rows.append(((l[0], y, l[1]), (r[0], y, r[1])))
    for (a, b), (c, d) in zip(rows, rows[1:]):
        k.face([a, b, d, c], color, (0, 1, 0), vary=.05)
        for p, q, s in ((a, c, 1), (b, d, -1)):
            out = ((a[0] - b[0]) * s, 0, (a[2] - b[2]) * s)
            k.face([(p[0], p[1] - .7, p[2]), (q[0], q[1] - .7, q[2]), q, p], tint(color, .72), out)


def window(k, x, y, w, h, mullions=1, lit=False, sill=True, frame='6b4a33', d=0):
    k.box(x - w / 2 - .09, x + w / 2 + .09, y - .09, y + h + .09, d, d + .07, frame, 'nb')
    g = ['c9a66c', 'c9a66c', 'efd39a', 'efd39a'] if lit else [tint(GLASS, .85)] * 2 + [tint(GLASS, 1.35)] * 2
    k.face([(x - w / 2, y, d + .085), (x + w / 2, y, d + .085), (x + w / 2, y + h, d + .085), (x - w / 2, y + h, d + .085)], g, glow=lit)
    for i in range(1, mullions + 1):
        a = x - w / 2 + w * i / (mullions + 1)
        k.box(a - .035, a + .035, y, y + h, d + .08, d + .12, frame, 'nbt')
    if h > 1.7:
        k.box(x - w / 2, x + w / 2, y + h * .7, y + h * .7 + .06, d + .08, d + .12, frame, 'n')
    if sill:
        k.box(x - w / 2 - .18, x + w / 2 + .18, y - .2, y - .09, d, d + .22, 'cfc7b8', 'n')


def hip(k, x0, x1, z0, z1, y, rise, over=.75, color=TILE, courses=7):
    """Hipped tile roof in stepped courses, with fascia, gutter and ridge caps."""
    x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over
    half = (z1 - z0) / 2
    k.box(x0, x1, y - .24, y, z0, z1, 'd8d0c0', 't')
    k.box(x0 - .1, x1 + .1, y - .12, y + .05, z0 - .1, z1 + .1, tint(color, .6), 't')
    for i in range(courses):
        a, b = half * i / courses, half * (i + 1) / courses
        ya, yb = y + .05 + rise * i / courses, y + .05 + rise * (i + 1) / courses
        c = tint(color, k.rng.uniform(.9, 1.12))
        lo, hi = (x0 + a, x1 - a, z0 + a, z1 - a), (x0 + b, x1 - b, z0 + b, z1 - b)
        for s in range(4):
            n = 3 if s < 2 else 2
            for j in range(n):
                t, u = j / n, (j + 1) / n
                if s < 2:
                    za, zb = (lo[3], hi[3]) if s == 0 else (lo[2], hi[2])
                    q = [(lo[0] + (lo[1] - lo[0]) * t, ya, za), (lo[0] + (lo[1] - lo[0]) * u, ya, za),
                         (hi[0] + (hi[1] - hi[0]) * u, yb, zb), (hi[0] + (hi[1] - hi[0]) * t, yb, zb)]
                else:
                    xa, xb = (lo[1], hi[1]) if s == 2 else (lo[0], hi[0])
                    q = [(xa, ya, lo[2] + (lo[3] - lo[2]) * t), (xa, ya, lo[2] + (lo[3] - lo[2]) * u),
                         (xb, yb, hi[2] + (hi[3] - hi[2]) * u), (xb, yb, hi[2] + (hi[3] - hi[2]) * t)]
                k.face(q, [tint(c, .74)] * 2 + [tint(c, 1.1)] * 2, (0, 1, 0), vary=.05)
    top = y + rise + .04
    k.beam((x0 + half, top, (z0 + z1) / 2), (x1 - half, top, (z0 + z1) / 2), .34, .26, tint(color, .75))
    for sx, ex in ((x0, x0 + half), (x1, x1 - half)):
        for sz in (z0, z1):
            k.beam((sx, y + .1, sz), (ex, top, (z0 + z1) / 2), .26, .2, tint(color, .78), ends=False)


def house(k):
    """The two storey brick and plaster house where Toji was finished."""
    with k.at(-5.6, 10.3, .207):
        w, d = 8.6, 5.2
        k.box(-w - .2, w + .2, -1.8, .55, -d - .2, d + .2, STONE, 'b', foot=tint(STONE, .6))
        for i in range(18):
            a = -w - .2 + i * (2 * w + .4) / 18
            for r in range(2):
                off = .33 * (r % 2)
                k.box(max(-w - .2, a - off), a + .87 - off, .02 + .26 * r, .24 + .26 * r, d + .2, d + .25, STONE, 'nb', vary=.16)
        k.box(-w, w, .55, 3.5, -d, d, PLASTER, 'b', foot=tint(PLASTER, .85))
        # Brick dado and corner piers on the ground floor.
        for a, b in ((-w - .06, -w + .5), (w - .5, w + .06)):
            k.box(a, b, .55, 3.42, d - .5, d + .06, '8f5643', 'nbt')
        for i in range(9):
            y = .55 + .1 * i
            k.box(-w, w, y, y + .085, d, d + .05, '95594a', 'nb', vary=.12)
        # Upper storey is set back on the east side and leaves a roof terrace.
        u0, u1 = -w, 3.2
        k.box(u0, u1, 3.5, 6.3, -d, d - 1.3, PLASTER, 'b', foot=tint(PLASTER, .82))
        hip(k, u0, u1, -d, d - 1.3, 6.35, 2.05)
        k.box(-w - .5, w + .5, 3.38, 3.62, -d - .4, d + .75, 'cbc2b1', '')
        k.box(-w - .55, w + .55, 3.62, 3.72, -d - .45, d + .8, tint(TILE, .85), '')
        # Balcony balustrade of turned posts.
        run = [(-w - .3, d + .55), (w + .3, d + .55), (w + .3, -d - .2), (u1 + .1, -d - .2)]
        for (ax, az), (bx, bz) in zip(run, run[1:]):
            k.beam((ax, 4.62, az), (bx, 4.62, bz), .2, .13, 'e9e3d6')
            n = round(hypot(bx - ax, bz - az) / .95)
            for i in range(n + 1):
                x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n
                k.box(x - .07, x + .07, 3.72, 4.56, z - .07, z + .07, 'ded7c8', 'bt')
        with k.at(0, d):
            for x, ww, m, lit in ((-6.2, 2.6, 2, True), (-2.6, 1.8, 1, False), (5.6, 3.4, 3, True)):
                window(k, x, 1.25 if x < 5 else .85, ww, 1.75 if x < 5 else 2.15, m, lit)
            # Porch: steps, slab canopy on two posts, timber door.
            k.box(.2, 3.2, .55, .62, 0, 2.2, 'aaa194', 'n')
            k.steps(.5, 2.9, 2.2, 3.4, 0, .58, 4, 'b1a898', -1)
            k.box(.2, 3.2, -1, .55, 0, 2.2, STONE, 'nb')
            for x in (.45, 2.95):
                k.box(x - .13, x + .13, .62, 3.4, 1.75, 2.01, 'e5dece', 'bt')
            k.box(1.0, 2.4, .62, 2.85, .02, .1, WOOD, 'nb')
            for i in range(4):
                k.box(1.08 + .34 * i, 1.36 + .34 * i, .75, 2.7, .1, .13, tint(WOOD, 1.2), 'nb', vary=.1)
            k.box(1.9, 2.3, 2.95, 3.2, .05, .2, WARM, 'n', glow=True)
        with k.at(0, d - 1.3):
            for x, ww, lit in ((-6.3, 2.4, False), (-2.7, 2.4, True), (1.3, 1.5, False)):
                window(k, x, 4.0 if x < 0 else 3.85, ww, 1.75 if x < 0 else 2.1, 1, lit)
        with k.at(0, -d, pi):
            for y in (1.4, 4.1):
                for x in ((-5.6, -1.5, 2, 6) if y < 2 else (-1.2, 2, 6)):
                    window(k, x, y, 1.4, 1.3, 1, x == 2)
        for sx, a in ((-w, -pi / 2), (w, pi / 2)):
            with k.at(sx, 0, a):
                window(k, 1.5, 1.3, 1.8, 1.5, 1)
                if sx < 0:
                    window(k, -1.2, 4.1, 1.6, 1.5, 1)
        with k.at(u1, 0, pi / 2):
            window(k, 1.2, 3.75, 1.2, 2.1, 0, frame=WOOD, sill=False)
        k.box(-6.4, -5.6, 7.1, 9.0, -3.2, -2.4, '8f5643', 'b', vary=.05)
        k.box(-6.5, -5.5, 9.0, 9.15, -3.3, -2.3, 'b8b0a2', '')


def cafe(k):
    """Round two storey book cafe with a drum of timber slats and a flat eaves ring."""
    with k.at(33.8, -19.3, -.163, -2.35):
        r = 6.6
        k.lathe([(r + .9, -2.6), (r + .9, .12), (r - .3, .14)], 'a7a298', 24)
        n = 32
        for f, (y0, y1) in enumerate(((.14, 3.35), (3.75, 6.7))):
            for i in range(n):
                a, b = tau * i / n, tau * (i + 1) / n
                door = f == 0 and i in (0, 31, 1, 30)
                solid = not door and (i % 8 in (4, 5) or 13 <= i <= 18)
                p = [(sin(t) * (r - .05), cos(t) * (r - .05)) for t in (a + .025, b - .025)]
                if solid:
                    k.face([(p[0][0], y0, p[0][1]), (p[1][0], y0, p[1][1]), (p[1][0], y1, p[1][1]), (p[0][0], y1, p[0][1])],
                           [tint(CONCRETE, .88)] * 2 + [CONCRETE] * 2, vary=.04)
                else:
                    lit = (i * 5 + f * 3) % 7 < 4 or door
                    g = ['c8a468', 'c8a468', 'f3d9a4', 'f3d9a4'] if lit else ['35464d', '35464d', '6d858d', '6d858d']
                    k.face([(p[0][0], y0 + (.05 if door else .55), p[0][1]), (p[1][0], y0 + (.05 if door else .55), p[1][1]),
                            (p[1][0], y1 - .3, p[1][1]), (p[0][0], y1 - .3, p[0][1])], g, glow=lit)
                with k.at(0, 0, a):
                    k.box(-.06, .06, y0, y1, r - .12, r + .1, DARK, 'nbt')
                    if f == 1:
                        for j in range(2):
                            x = .32 + .62 * j
                            k.box(x - .05, x + .05, y0 - .2, y1 + .05, r + .02, r + .22, SLAT, 'nbt', vary=.12)
        for y, e in ((3.35, .45), (6.7, 1.05)):
            k.lathe([(r - .3, y), (r + e, y + .05, 'aaa69c'), (r + e, y + .4), (r - .3, y + .46)], 'd7d3c8', 24)
        k.lathe([(r - .3, 7.14), (r - .6, 7.4), (0, 7.55)], '7d807c', 24)
        k.lathe([(1.5, 7.5), (1.5, 8.1), (0, 8.35)], '9fb0b4', 12)
        k.box(-1.5, 1.5, 2.75, 2.92, r - .1, r + 1.9, DARK, 'n')
        letters(k, '북카페', 0, 3.42, r + .5, .34, 'f3e6c4', True, .13)
        # Slow post box beside the door.
        k.box(2.2, 2.75, .12, 1.35, r + .1, r + .55, 'a8362e', 'b')
        k.box(2.25, 2.7, 1.0, 1.06, r + .55, r + .57, '2f2f2f', 'nb')


def literature_house(k):
    """Five storeys; the top seminar room looks south over the garden to the old house."""
    with k.at(17.6, -51, -.392, -5.35):
        w, d, h = 8.1, 8.5, 18.6
        k.box(-w - .6, w + .6, -3, .1, -d - .6, d + .6, 'a29d92', 'b')
        k.box(-w, w, .1, 3.7, -d, d, DARK, 'bt', foot='333535')
        k.box(-w, w, 3.7, h, -d, d, CONCRETE, 'b', foot=tint(CONCRETE, .9), top='8b8d89')
        for s, (yaw, ox, oz, half) in enumerate(((0, 0, d, w), (pi / 2, w, 0, d), (pi, 0, -d, w), (-pi / 2, -w, 0, d))):
            with k.at(ox, oz, yaw):
                # Board-marked panels with joints and form-tie dots.
                for f in range(4):
                    y = 3.7 + f * 3.72
                    m = 6
                    for i in range(m):
                        a = -half + 2 * half * i / m
                        k.face([(a + .03, y + .03, .02), (a + 2 * half / m - .03, y + .03, .02),
                                (a + 2 * half / m - .03, y + 3.69, .02), (a + .03, y + 3.69, .02)],
                               [tint(CONCRETE, .93)] * 2 + [tint(CONCRETE, 1.03)] * 2, vary=.045)
                k.box(-half - .12, half + .12, h - .1, h + .75, -.3, .14, 'cdcbc4', 'b')
                k.box(-half - .05, half + .05, 3.55, 3.8, 0, .12, 'd3d0c8', 'n')
                if s in (0, 2):
                    # Glazed slot with galleries, timber fins on the exhibition floors.
                    k.box(-5.4, 2.2, 3.9, h - .6, .02, .1, '39464c', 'nb')
                    for f in range(4):
                        y = 4.0 + f * 3.62
                        for i in range(5):
                            a = -5.3 + i * 1.5
                            lit = (i * 3 + f * 5 + s) % 4 != 0
                            k.face([(a, y, .12), (a + 1.4, y, .12), (a + 1.4, y + 3.1, .12), (a, y + 3.1, .12)],
                                   ['b99a68', 'b99a68', 'ecd19c', 'ecd19c'] if lit else ['41545c', '41545c', '7c949c', '7c949c'], glow=lit)
                        k.box(-5.4, 2.2, y - .3, y - .06, .1, .3, 'd8d5cc', 'n')
                        if f in (0, 1):
                            for i in range(16):
                                a = -5.3 + i * .49
                                k.box(a, a + .11, y - .06, y + 3.32, .16, .42, SLAT, 'nbt', vary=.12)
                    for y in (5.2, 8.9, 12.6, 16.2):
                        window(k, 5.3, y, 1.3, 1.5, 0, s == 0 and y in (8.9, 16.2), False, DARK)
                    # Entrance recess, doors, slab canopy and steps.
                    k.face([(-5.4, .15, .05), (2.2, .15, .05), (2.2, 3.3, .05), (-5.4, 3.3, .05)], ['a88c60', 'a88c60', 'efd6a6', 'efd6a6'], glow=True)
                    for i in range(7):
                        a = -5.4 + i * 7.6 / 6
                        k.box(a - .06, a + .06, .1, 3.35, .05, .18, '2f3434', 'nbt')
                    k.box(-5.4, 2.2, 2.45, 2.55, .06, .16, '2f3434', 'n')
                    k.box(-5.9, 2.7, 3.3, 3.52, 0, 2.4, 'cbc8bf', 'n')
                    k.steps(-5.4, 2.2, 1.6, 3, -.35, .12, 3, 'aaa599', -2.4)
                    k.box(-5.4, 2.2, -2.4, .12, 0, 1.6, 'aaa599', 'nb')
                else:
                    for f in range(4):
                        for x in (-5, 0, 5):
                            window(k, x, 4.9 + f * 3.65, 1.0 if x else 2.6, 1.9, 1 if x == 0 else 0, (f * 3 + x + s) % 4 == 0, False, DARK)
                    for x in (-4.5, 4.5):
                        window(k, x, 1.4, 2.4, 1.2, 1, x < 0, False, '6b7070')
        letters(k, '박경리문학의집', 4.95, 3.86, d + .14, .5, 'f6ead0', True, .12)
        # Roof: stair head, plant and terrace rail.
        k.box(3, 7, h, h + 2.7, -6, -1, 'aeaca5', 'b', top='7d7f7b')
        k.box(-5, -1.5, h, h + 1.2, -5.5, -3, '8a9192', 'b')
        for i in range(5):
            k.box(-4.8 + i * .62, -4.5 + i * .62, h + .15, h + 1.05, -3, -2.96, '5b6263', 'nb')


def garden(k):
    # Flat lawn of the yard, with a bank down to the natural slope.
    lawn = [(-13, 17.8), (5.6, 14), (9, 3), (27, 1), (37, 8), (38, 26), (34, 42), (20, 51), (-2, 50), (-12, 42)]
    y = .3
    cx, cz = 13, 27
    for i, (a, b) in enumerate(zip(lawn, lawn[1:] + lawn[:1])):
        rings = [(1.05, y - 2.2), (1, y), (.6, y + .04), (0, y + .06)]
        for (ka, ya), (kb, yb) in zip(rings, rings[1:]):
            pts = [(cx + (p[0] - cx) * s, yy, cz + (p[1] - cz) * s) for p, s, yy in ((a, ka, ya), (b, ka, ya), (b, kb, yb), (a, kb, yb))]
            if kb == 0:
                pts = pts[:3]
            g = k.rng.choice(['6f8848', '78904e', '688044'])
            k.face(pts, tint(g, .7) if ya < 0 else g, (0, 1, 0), vary=.07)
        n = max(2, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.9))
        for j in range(n):
            # Low field-stone kerb around the yard.
            t = (j + .5) / n
            x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            if i in (0, 1) or (i == 2 and .15 < t < .4):
                continue
            s = k.rng.uniform(.42, .72)
            stone(k, x, y + .02, z, s * 1.15, s * .8, k.rng.choice(['8d867a', 'a29a8c', '7b766d']), 5)
    # Stepping stones from the park walk to the porch and round to the pond.
    for i in range(15):
        t = i / 14
        x, z = 26 - 28.4 * t, 5 + 14 * sin(t * pi * .62) + 2.2 * t
        k.lathe([(.5, y - .05), (.46, y + .13), (0, y + .15)], 'b5ada0', 6, x, z, a0=t * 4, a1=t * 4 + tau, vary=.1)
    # Pond with a rock rim, lily pads and a small spill.
    px, pz = 21, 32
    rim = [(px + 4.6 * cos(a) * (1 + .13 * sin(3 * a)), pz + 3.1 * sin(a) * (1 + .1 * cos(2 * a))) for a in (tau * i / 18 for i in range(18))]
    k.face([(x, y + .15, z) for x, z in rim], ['3d5a57', '48675f'] * 9, (0, 1, 0))
    for x, z in rim:
        s = k.rng.uniform(.48, .8)
        stone(k, x, y - .05, z, s, s * .9, k.rng.choice(['938c80', '7d786e', 'aaa295', '6f6b62']), 7)
    for i in range(9):
        a, r = i * 2.4, .55 + .28 * i
        k.lathe([(.32, y + .18), (0, y + .2)], k.rng.choice(['5c8a45', '6d9a4e']), 7, px + r * cos(a) * 1.1, pz + r * sin(a) * .75)
    # The broad pale rock of the front garden and a hoe laid beside it.
    stone(k, 5, y - .1, 24.5, 1.9, .85, 'd6d1c4', 11)
    stone(k, 6.6, y - .1, 25.3, .9, .5, 'cbc5b8', 8)
    k.beam((3.3, y + .13, 26.6), (3.9, y + .13, 27.1), .05, .05, '8a6237')
    k.face([(3.9, y + .15, 27.0), (4.16, y + .15, 27.08), (4.02, y + .15, 27.34)], '4a4c4e', (0, 1, 0))
    # Vegetable plot: hoed ridges with rows of greens.
    k.box(-9.8, 1.8, y - .3, y + .1, 33.4, 44.6, '6b5440', 'b')
    for r in range(8):
        z = 34.4 + r * 1.35
        a, b, c = (-9.5, z - .45), (-9.5, z + .45), y + .42
        for z0, z1, s in ((a[1], z, -1), (b[1], z, 1)):
            k.face([(-9.5, y + .1, z0), (1.5, y + .1, z0), (1.5, c, z1), (-9.5, c, z1)], '7c6149', (0, .6, s), vary=.06)
        for i in range(9):
            x = -8.9 + i * 1.22 + .2 * (r % 2)
            tall = (.26, .4, .22, .5)[r % 4] * k.rng.uniform(.8, 1.2)
            g = ('5f8a3c', '4d7a37', '86a34b', '557f3f')[r % 4]
            a0 = k.rng.uniform(0, 1.5)
            for j in range(4):
                # Four drooping leaves around the stalk.
                t = a0 + j * tau / 4
                k.face([(x, c - .02, z), (x + .34 * sin(t + .5), c + tall, z + .34 * cos(t + .5)), (x + .2 * sin(t - .3), c + tall * .9, z + .2 * cos(t - .3))],
                       [tint(g, .6), tint(g, 1.15), g], (0, 1, 0), vary=.14)
    # Earthenware jars on a low stone stand behind the kitchen side.
    k.box(-19.4, -15.4, -.9, .45, 9.6, 13, STONE, 'b', vary=.05)
    for i in range(9):
        s = (.42, .34, .5)[i % 3]
        x, z = -18.8 + 1.3 * (i % 3) + .1 * (i // 3), 10.3 + 1.0 * (i // 3)
        k.lathe([(s * .6, .45), (s, .45 + s * 1.1), (s * .72, .45 + s * 2), (s * .8, .45 + s * 2.05), (s * .74, .45 + s * 2.2), (0, .45 + s * 2.4)],
                '5a3b2b', 7, x, z, vary=.12)
    walk = 'b9ab95'
    ribbon(k, [(18.4, -37.6), (22, -31), (23.6, -24), (22.4, -14), (17, -6), (11, 1), (8.6, 5)], 2.8, walk)
    ribbon(k, [(23.6, -24), (26.4, -23)], 2.4, walk)
    ribbon(k, [(35, -10.6), (31, -7), (25, -2), (24.4, 4)], 2.4, walk)
    # Benches and garden lamps along the walk.
    for x, z, a in ((25.8, -12, -1.4), (13, -8.2, .8), (31, 20, -1.57), (10.5, 41, 3.0)):
        g = max(ground(x, z), .33 if z > 2 else -9)
        with k.at(x, z, a, g):
            for sx in (-.7, .7):
                k.box(sx - .09, sx + .09, -.4, .42, -.22, .22, '8d877c', 'b')
            for i in range(4):
                k.box(-.95, .95, .42, .48, -.25 + .13 * i, -.15 + .13 * i, WOOD, '', vary=.1)
    for x, z in ((20.2, -30), (20.4, -18), (13.4, -5.4), (30, -4.2), (9.4, 18.5), (15.4, 40.5), (30.5, 28)):
        g = max(ground(x, z), .33 if z > 2 else -9)
        k.box(x - .07, x + .07, g - .4, g + 2.5, z - .07, z + .07, DARK, 'b')
        k.box(x - .13, x + .13, g + 2.5, g + 2.85, z - .13, z + .13, WARM, '', glow=True)
        k.box(x - .2, x + .2, g + 2.85, g + 2.93, z - .2, z + .2, DARK, '')
    # Name stone at the approach from the car park.
    with k.at(27.4, -34, 2.75, ground(27.4, -34)):
        k.box(-1.7, 1.7, -.8, .3, -.4, .4, 'a49c8e', 'b')
        k.face([(-1.5, .3, .22), (1.5, .3, .22), (1.35, 1.75, .16), (.3, 2.0, .15), (-1.25, 1.65, .16)], ['8f887b', '8f887b', 'b4ac9d', 'bcb4a5', 'b0a899'])
        k.face([(1.5, .3, -.22), (-1.5, .3, -.22), (-1.25, 1.65, -.16), (.3, 2.0, -.15), (1.35, 1.75, -.16)], '9a9285')
        for p, q in (((-1.5, .3), (-1.25, 1.65)), ((-1.25, 1.65), (.3, 2.0)), ((.3, 2.0), (1.35, 1.75)), ((1.35, 1.75), (1.5, .3))):
            k.face([(p[0], p[1], .19), (q[0], q[1], .16), (q[0], q[1], -.16), (p[0], p[1], -.19)], 'a29a8c')
        letters(k, '박경리문학공원', 0, .9, .235, .33, '33302a', False, .13)
    for x, z, h, s in ((13.5, 9.5, 8.2, 3), (31, 13, 9, 5), (-8, 27.5, 7.4, 8)):
        k.pine(x, z, h, (.5 - s * .1, .4), 1, s, y=.25)


def stone(k, x, y, z, r, h, color, n):
    """Weathered boulder: an uneven waist and a crowned top."""
    p = k.rng.uniform(0, 1)
    ring = [[(x + r * m * k.rng.uniform(.8, 1.15) * cos(tau * (i + p) / n), y + h * u * k.rng.uniform(.85, 1.12),
              z + r * .8 * m * k.rng.uniform(.8, 1.15) * sin(tau * (i + p) / n)) for i in range(n)] for m, u in ((1, .12), (.74, .82))]
    for i in range(n):
        j = (i + 1) % n
        out = (ring[0][i][0] - x, .3, ring[0][i][2] - z)
        k.face([ring[0][i], ring[0][j], ring[1][j], ring[1][i]], [tint(color, .66)] * 2 + [color] * 2, out, vary=.08)
        k.face([ring[1][i], ring[1][j], (x, y + h, z)], [color, color, tint(color, 1.1)], (0, 1, 0), vary=.05)


if __name__ == '__main__':
    kit = Kit('Wonju Literature Park', (.95, .74, .46), .82, .02, 23)
    garden(kit)
    house(kit)
    cafe(kit)
    literature_house(kit)
    kit.save('lit-wonju-parkkyongni')
