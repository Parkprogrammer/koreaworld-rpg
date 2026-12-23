"""Daegwallyeong Sky Ranch: visitor cafe, dairy barn with Harvestore silos, sheep house, paddocks and the tractor wagon stop.

python3 scripts/blender/gen_hero_ranch_pyeongchang_sky.py
node scripts/regional-landmarks/gangwon/finish.mjs ranch-pyeongchang-sky

Metres, +Y up, downhill towards the road is +Z. Building plans are the mapped footprints, elevations are estimates.
"""
from math import cos, floor, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_rest_hoengseong import Kit, seams, sign, tint  # noqa: E402
from gen_hero_gangneung_ktx_station import mix  # noqa: E402

BASE = 812
# Terrain in the model frame, every 10 m from x -60, z -30.
GROUND = [
    [824.2, 825.3, 825.9, 825.8, 825.1, 824.0, 823.2, 822.6, 821.3, 819.9, 818.8, 817.3, 815.7, 814.7],
    [819.9, 820.4, 821.0, 821.4, 821.4, 820.9, 820.5, 820.1, 819.2, 818.0, 817.0, 815.8, 814.3, 813.4],
    [816.2, 816.4, 816.6, 817.0, 817.5, 817.8, 818.2, 818.2, 817.6, 816.9, 816.0, 814.9, 813.5, 812.5],
    [813.0, 813.1, 812.8, 813.0, 813.5, 814.4, 815.8, 816.5, 816.3, 815.9, 815.2, 813.9, 812.6, 811.5],
    [810.3, 810.1, 809.7, 809.7, 810.5, 811.8, 813.3, 814.5, 814.6, 814.3, 813.5, 812.3, 811.1, 810.0],
    [808.3, 808.1, 807.7, 807.6, 808.6, 810.0, 811.0, 812.0, 812.6, 812.2, 811.6, 810.8, 809.7, 808.4],
    [807.1, 807.1, 807.0, 807.1, 807.3, 808.1, 809.3, 810.4, 811.0, 810.5, 810.0, 809.4, 808.3, 807.0],
    [806.3, 806.4, 806.6, 806.7, 806.4, 806.8, 808.3, 809.5, 809.7, 809.2, 808.7, 808.0, 806.8, 805.5],
    [805.9, 805.8, 805.8, 805.9, 805.8, 806.4, 807.8, 808.4, 808.3, 808.3, 807.9, 807.0, 805.7, 804.4],
    [806.0, 805.4, 805.0, 805.2, 805.6, 806.3, 807.2, 807.8, 807.9, 807.9, 807.5, 806.5, 805.2, 803.8],
]
TIMBER, CREAM, BLUE, STEEL = '9b7049', 'd9d3c3', '3f6f96', '8d979b'


def lie(x, z):
    u, v = min(12.99, max(0, (x + 60) / 10)), min(8.99, max(0, (z + 30) / 10))
    i, j = floor(u), floor(v)
    u, v = u - i, v - j
    g = GROUND
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v - BASE


def gable(k, x0, x1, z0, z1, eave, ridge, color, over=.8, soffit='8d6a48'):
    """Ridge along x with two seamed slopes."""
    m = (z0 + z1) / 2
    drop = (ridge - eave) * over / ((z1 - z0) / 2)
    seams(k, x0 - over, x1 + over, m, ridge, z1 + over, eave - drop, color, 1.5, .22, soffit=soffit)
    seams(k, x0 - over, x1 + over, m, ridge, z0 - over, eave - drop, color, 1.5, .22, soffit=soffit)
    k.beam((x0 - over, ridge + .06, m), (x1 + over, ridge + .06, m), .5, .12, tint(color, 1.15))
    for z, s in ((z1 + over, 1), (z0 - over, -1)):
        k.face([(x0 - over, eave - drop - .22, z), (x1 + over, eave - drop - .22, z), (x1 + over, eave - drop, z), (x0 - over, eave - drop, z)],
               tint(color, 1.2), (0, 0, s))


def pent(k, x, z0, z1, y0, eave, ridge, color, s, boards=0):
    """Gable end wall at x, facing s."""
    m = (z0 + z1) / 2
    k.face([(x, y0, z0), (x, y0, z1), (x, eave, z1), (x, ridge, m), (x, eave, z0)], [tint(color, .75)] * 2 + [color] * 3, (s, 0, 0))
    for i in range(boards):
        z = z0 + (z1 - z0) * (i + .5) / boards
        top = eave + (ridge - eave) * (1 - abs(z - m) / (z1 - m))
        k.box(min(x, x + s * .05), max(x, x + s * .05), y0, top - .1, z - .04, z + .04, tint(color, .82), 'bt')


def window(k, x, y, z, w, h, frame='efece2', lit=True):
    k.box(x - w / 2 - .09, x + w / 2 + .09, y - .09, y + h + .09, z, z + .07, frame, 'bn')
    k.face([(x - w / 2, y, z + .08), (x + w / 2, y, z + .08), (x + w / 2, y + h, z + .08), (x - w / 2, y + h, z + .08)], ['2a3c46', '2a3c46', '5b7888', '5b7888'])
    if lit:
        k.face([(x - w / 2 + .08, y + h * .45, z + .1), (x + w / 2 - .08, y + h * .45, z + .1), (x + w / 2 - .08, y + h - .08, z + .1),
                (x - w / 2 + .08, y + h - .08, z + .1)], 'b39b68', glow=True)
    k.box(x - .03, x + .03, y, y + h, z + .08, z + .13, frame, 'btn')
    k.box(x - w / 2, x + w / 2, y + h * .42 - .025, y + h * .42 + .025, z + .08, z + .13, frame, 'nwe')


def cafe(k):
    # Visitor hall: cafe, store and rest room behind a timber terrace.
    f = -.6
    x0, x1, z0, z1 = -32.8, -9, -5.7, 7
    k.box(x0, x1, -7, f, z0, z1, '8a857b', 'bt', vary=.04)
    k.box(x0, x1, f, 4.1, z0, z1, CREAM, 'btwe', foot='b3ac9c')
    for x, s in ((x0, -1), (x1, 1)):
        pent(k, x, z0, z1, f, 4.1, 7.6, CREAM, s, 9)
    gable(k, x0, x1, z0, z1, 4.1, 7.6, '56616a')
    # Timber boards on the front with six windows and two doors.
    k.box(x0, x1, f + .7, 4, z1, z1 + .06, TIMBER, 'bnt', foot=tint(TIMBER, .8))
    for i in range(5):
        k.box(x0, x1, f + 1.2 + i * .62, f + 1.24 + i * .62, z1 + .06, z1 + .09, tint(TIMBER, .7), 'nb')
    for x in (-30.4, -27.2, -20.2, -17, -13.8, -10.8):
        window(k, x, .5, z1 + .08, 1.9, 2)
    for x in (-23.9,):
        k.box(x - 1.7, x + 1.7, f, 2.7, z1 + .06, z1 + .12, 'efece2', 'bn')
        for s in (-.8, .8):
            k.face([(x + s - .72, f + .1, z1 + .14), (x + s + .72, f + .1, z1 + .14), (x + s + .72, 2.5, z1 + .14), (x + s - .72, 2.5, z1 + .14)], ['37505d'] * 2 + ['6c8a99'] * 2)
            k.face([(x + s - .6, 1.2, z1 + .16), (x + s + .6, 1.2, z1 + .16), (x + s + .6, 2.4, z1 + .16), (x + s - .6, 2.4, z1 + .16)], 'b8a06c', glow=True)
    # Cross gable over the entrance with the name.
    x, w = -23.9, 3.6
    for s in (-1, 1):
        k.face([(x + s * w, 4.2, z1 + 2.8), (x, 7, z1 + 2.8), (x, 7, 1), (x + s * w, 4.2, 3)], '5c676f', (s * .6, 1, 0))
        k.beam((x + s * (w + .1), 4.12, z1 + 2.9), (x, 7, z1 + 2.9), .16, .3, 'efece2')
        k.box(x + s * 3.2 - .14, x + s * 3.2 + .14, f, 4.4, z1 + 2.4, z1 + 2.68, tint(TIMBER, .85), 'bt')
    k.face([(x - w, 4.2, z1 + 2.7), (x + w, 4.2, z1 + 2.7), (x, 6.95, z1 + 2.7)], TIMBER, (0, 0, 1))
    k.face([(x - w, 4.2, z1 + 2.7), (x + w, 4.2, z1 + 2.7), (x + w, 4.2, z1), (x - w, 4.2, z1)], tint(TIMBER, .8), (0, -1, 0))
    sign(k, '하늘목장', x, 4.42, z1 + 2.74, .92, 'f3efe2', True, 1.12, .12)
    # Terrace on posts with rail, steps and benches.
    k.box(x0, x1, f - .2, f, z1, z1 + 4.4, 'a5805a', 'n', top='b08b64')
    for i in range(12):
        a = x0 + (x1 - x0) * i / 11
        k.box(a - .1, a + .1, lie(a, 11) - .6, f - .2, z1 + 4, z1 + 4.2, '6d5339', 'bt')
    k.rail([(x0, f, z1 + 4.3), (-25.9, f, z1 + 4.3)], 'c9b592', 1, 1.7, 3, .07)
    k.rail([(-21.9, f, z1 + 4.3), (x1, f, z1 + 4.3)], 'c9b592', 1, 1.7, 3, .07)
    k.steps(-25.8, -22, z1 + 4.4, z1 + 7.4, lie(-24, 14.4) - .1, f, 9, 'a5805a')
    for a in (-31, -28.6, -19.4, -16.6, -13.8, -11):
        k.box(a - .7, a + .7, f + .7, f + .76, z1 + 1.9, z1 + 2.7, 'c39a69', '')
        k.box(a - .05, a + .05, f, f + .7, z1 + 2.1, z1 + 2.5, '4a4e50', 'bt')
        for s in (-.75, .75):
            k.box(a - .7, a + .7, f + .4, f + .46, z1 + 2.3 + s - .15, z1 + 2.3 + s + .15, 'c39a69', '')
            k.box(a - .5, a + .5, f, f + .4, z1 + 2.28 + s, z1 + 2.32 + s, '4a4e50', 'bt')
    k.box(-14, -13, 5, 8.6, -2, -1.1, '9a5a45', 'b', vary=.05)
    k.box(-14.1, -12.9, 8.6, 8.8, -2.1, -1, '6c6a65', '')


def barn(k):
    # Dairy barn: block wall, white boards, gambrel roof in blue sheet.
    f = 3
    x0, x1, z0, z1, m = -5, 12, -7.9, 2.6, -2.65
    k.box(x0, x1, -4, f + 1.2, z0, z1, '9d978b', 'bt', vary=.05)
    k.box(x0, x1, f + 1.2, 8.4, z0, z1, 'dcdad1', 'btwe', foot='bdb9ad')
    prof = [(z0 - .5, 8.1), (z0 + 1.7, 11.4), (m, 13), (z1 - 1.7, 11.4), (z1 + .5, 8.1)]
    for (za, ya), (zb, yb) in zip(prof, prof[1:]):
        for i in range(15):
            a, b = x0 - .7 + 18.4 * i / 15, x0 - .7 + 18.4 * (i + 1) / 15
            k.face([(a, ya, za), (b, ya, za), (b, yb, zb), (a, yb, zb)], BLUE, (0, 1, (za + zb) / 2 - m), vary=.05)
            if i:
                k.beam((a, ya + .04, za), (a, yb + .04, zb), .07, .1, tint(BLUE, 1.2), ends=False)
        k.face([(x0 - .7, ya - .2, za), (x1 + .7, ya - .2, za), (x1 + .7, yb - .2, zb), (x0 - .7, yb - .2, zb)], '7d6a55', (0, -1, m - (za + zb) / 2))
        for x, s in ((x0 - .7, -1), (x1 + .7, 1)):
            k.face([(x, ya - .2, za), (x, yb - .2, zb), (x, yb + .05, zb), (x, ya + .05, za)], 'eceae2', (s, 0, 0))
    k.beam((x0 - .7, 13.08, m), (x1 + .7, 13.08, m), .5, .14, tint(BLUE, 1.2))
    for x, s in ((x0, -1), (x1, 1)):
        k.face([(x, f + 1.2, z0), (x, f + 1.2, z1), (x, 8.4, z1), (x, 11.3, z1 - 1.7), (x, 12.8, m), (x, 11.3, z0 + 1.7), (x, 8.4, z0)],
               ['bdb9ad'] * 2 + ['dcdad1'] * 5, (s, 0, 0))
        for i in range(12):
            z = z0 + .5 + i * .86
            k.box(min(x, x + s * .05), max(x, x + s * .05), f + 1.2, 8.3, z - .04, z + .04, 'c0bcb0', 'bt')
    # Big sliding doors with crossed braces, louvres and a hay door.
    for x in (-.2, 7.2):
        k.box(x - 1.9, x + 1.9, f - .3, 7, z1, z1 + .12, '6d4a33', 'bn', foot='553926')
        for a, b in (((x - 1.8, f), (x + 1.8, 6.9)), ((x + 1.8, f), (x - 1.8, 6.9))):
            k.beam((a[0], a[1], z1 + .15), (b[0], b[1], z1 + .15), .06, .22, 'e6e2d6', ends=False)
        for y in (f + .1, 6.85):
            k.box(x - 1.9, x + 1.9, y - .1, y + .1, z1 + .12, z1 + .2, 'e6e2d6', 'n')
        for s in (-1.85, 1.85):
            k.box(x + s - .1, x + s + .1, f, 6.9, z1 + .12, z1 + .2, 'e6e2d6', 'btn')
        k.box(x - 2.2, x + 2.2, 7.1, 7.25, z1, z1 + .25, '4d5357', 'nb')
    for x in (3.5, 11, -4):
        k.box(x - .35, x + .35, 5.2, 6.8, z1, z1 + .1, '4b5a62', 'bn')
    for x in (0, 7):
        k.lathe([(.32, 12.7), (.32, 13.6), (.62, 13.6), (.62, 13.75), (0, 14.3)], 'a9b1b3', 10, x, m)
    k.box(3.3, 3.8, 7.4, 7.6, z1, z1 + .5, 'ece0bd', 'n', glow=True)


def silo(k, x, z, r, h):
    """Glass-lined steel tower: dark blue bolted sheets, white dome, caged ladder."""
    y0 = lie(x, z) - .1
    k.lathe([(r + .5, y0 - 3), (r + .5, y0 + .5), (r, y0 + .5)], '9b968b', 20, x, z)
    n, rows = 20, 10
    top = y0 + h
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        for j in range(rows):
            u, v = y0 + .5 + (h - .5) * j / rows, y0 + .5 + (h - .5) * (j + 1) / rows
            c = tint('23456f', .9 + .1 * ((i * 3 + j * 5) % 4))
            k.face([(x + r * sin(a), u, z + r * cos(a)), (x + r * sin(b), u, z + r * cos(b)), (x + r * sin(b), v, z + r * cos(b)),
                    (x + r * sin(a), v, z + r * cos(a))], 'e4e6e3' if j == rows - 1 else c)
    for j in range(1, rows):
        y = y0 + .5 + (h - .5) * j / rows
        k.lathe([(r + .04, y - .05), (r + .04, y + .05)], '16304f', n, x, z)
    k.lathe([(r + .12, top), (r + .12, top + .2), (r * .8, top + r * .32), (r * .4, top + r * .5), (0, top + r * .55)], 'dfe2df', n, x, z)
    # Ladder on the side facing the barn yard, with hoops.
    a = -.7
    with k.at(x + r * sin(a), z + r * cos(a), a):
        for s in (-.22, .22):
            k.box(s - .03, s + .03, y0 + .5, top + 1, .16, .22, 'c9cfcf', 'bt')
        for i in range(int(h / .9)):
            k.box(-.2, .2, y0 + .8 + i * .9, y0 + .85 + i * .9, .17, .2, 'c9cfcf', 'nbwe')
        for i in range(int(h / 1.6) - 1):
            y = y0 + 3 + i * 1.6
            pts = [(-.35, .2), (-.35, .75), (.35, .75), (.35, .2)]
            for p, q in zip(pts, pts[1:]):
                k.beam((p[0], y, p[1]), (q[0], y, q[1]), .04, .06, 'c9cfcf', ends=False)
        for s in (-.35, .35):
            k.box(s - .02, s + .02, y0 + 3, top, .73, .77, 'c9cfcf', 'bt')


def sheep_house(k):
    f = 3.5
    x0, x1, z0, z1 = 12.4, 31.8, -3.7, 3.8
    k.box(x0, x1, -3, f + .9, z0, z1, '9d978b', 'bt', vary=.05)
    k.box(x0, x1, f + .9, 6.1, z0, z1, TIMBER, 'btwes', foot=tint(TIMBER, .8))
    k.box(x0 + .2, x1 - .2, f + .9, 6.1, z0 + .3, z1 - 1.2, '3b2f26', 'btnwe')
    for x, s in ((x0, -1), (x1, 1)):
        pent(k, x, z0, z1, f + .9, 6.1, 8, TIMBER, s, 7)
    gable(k, x0, x1, z0, z1, 6.1, 8, '8c4a3a', .7)
    for i in range(8):
        a = x0 + .15 + i * (x1 - x0 - .3) / 7
        k.box(a - .11, a + .11, f + .9, 6.05, z1 - .25, z1, '6d5339', 'bt')
    for i in range(7):
        a = x0 + (x1 - x0) * (i + .5) / 7
        k.box(a - .5, a + .5, f + .9, f + 1.5, z1 - .7, z1 - .45, 'c9ad62', 'b', vary=.1)
        if i % 2:
            k.box(a - .3, a + .3, 5.6, 5.7, z1 - .9, z1 - .7, 'eedfb4', 't', glow=True)


def fence(k, path, color='e4e1d6', step=3.3, gate=()):
    """Post and three rails following the ground."""
    n = 0
    for a, b in zip(path, path[1:]):
        m = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step))
        pts = [(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m) for i in range(m + 1)]
        for p, q in zip(pts, pts[1:]):
            n += 1
            y, w = lie(*p), lie(*q)
            k.box(p[0] - .07, p[0] + .07, y - .5, y + 1.25, p[1] - .07, p[1] + .07, color, 'b', vary=.05)
            if n in gate:
                continue
            for h in (.4, .75, 1.1):
                k.beam((p[0], y + h, p[1]), (q[0], w + h, q[1]), .045, .13, color, ends=False)


def sheep(k, x, z, yaw, s=1, graze=False):
    with k.at(x, z, yaw, lie(x, z)):
        wool, face = tint('d8d0bb', k.rng.uniform(.9, 1.05)), '3c342d'
        rows = [(-.6, .12), (-.45, .34), (0, .42), (.4, .36), (.6, .14)]
        ring = [[(r * .85 * cos(tau * j / 7) * s, (.68 + r * sin(tau * j / 7)) * s, d * s) for j in range(7)] for d, r in rows]
        for p, q in zip(ring, ring[1:]):
            for j in range(7):
                i = (j + 1) % 7
                cx, cy = p[j][0] + p[i][0], p[j][1] + p[i][1] - 1.36 * s
                k.face([p[j], p[i], q[i], q[j]], tint(wool, 1 + .25 * max(-.9, cy)), (cx, cy, 0))
        k.face(ring[0], wool, (0, 0, -1))
        k.face(ring[-1], wool, (0, 0, 1))
        hy, hz = (.28, .82) if graze else (1.0, .74)
        k.beam((0, .8 * s, .5 * s), (0, hy * s + .05, (hz - .06) * s), .2 * s, .24 * s, wool)
        k.box(-.1 * s, .1 * s, (hy - .12) * s, (hy + .14) * s, (hz - .08) * s, (hz + .28) * s, face, '')
        for e in (-1, 1):
            k.box((e * .16 - .07) * s, (e * .16 + .07) * s, (hy + .04) * s, (hy + .1) * s, (hz - .06) * s, (hz + .02) * s, face, '')
            for d in (-.34, .32):
                k.box((e * .18 - .05) * s, (e * .18 + .05) * s, -.05, .45 * s, (d - .05) * s, (d + .05) * s, face, 'bt')


def wheel(k, x, y, z, r, w, hub='d0a23a', n=14):
    """Tyre with its axle along x."""
    for s in (-1, 1):
        ring = [(x + s * w / 2, y + r * sin(tau * i / n), z + r * cos(tau * i / n)) for i in range(n)]
        rim = [(x + s * (w / 2 + .01), y + r * .55 * sin(tau * i / n), z + r * .55 * cos(tau * i / n)) for i in range(n)]
        k.face(ring, '1d1d1e', (s, 0, 0))
        k.face(rim, hub, (s, 0, 0))
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        k.face([(x - w / 2, y + r * sin(a), z + r * cos(a)), (x + w / 2, y + r * sin(a), z + r * cos(a)),
                (x + w / 2, y + r * sin(b), z + r * cos(b)), (x - w / 2, y + r * sin(b), z + r * cos(b))], '2a2a2b' if i % 2 else '191919',
               (0, sin(a + .2), cos(a + .2)))


def wagon_stop(k):
    # Tractor with a long covered passenger wagon, standing at a platform beside the ranch road.
    x, z, yaw = 21, 42.4, pi / 2
    slope = (lie(28, 42) - lie(12, 42)) / 16
    y = lie(x, z) - .1
    with k.at(x, z, yaw, y):
        # Wagon, nose along local +Z.
        def lift(d):
            return slope * d
        red = 'a93a2f'
        for i in range(4):
            a, b = -5 + i * 2.4, -5 + (i + 1) * 2.4
            h = lift((a + b) / 2)
            k.box(-1.2, 1.2, .95 + h, 1.12 + h, a, b, '55585a', '')
            for s in (-1, 1):
                k.box(s * 1.2 - .04, s * 1.2 + .04, 1.1 + h, 1.95 + h, a + .06, b - .06, red, '', foot=tint(red, .8))
                k.box(s * 1.24 - .02, s * 1.24 + .02, 1.5 + h, 1.62 + h, a + .06, b - .06, 'e9e4d4', 'btns')
                k.box(s * 1.2 - .04, s * 1.2 + .04, 1.95 + h, 3.05 + h, a - .05, a + .05, 'e6e6e0', 'bt')
            for d in (.5, 1.6):
                k.box(-1.05, 1.05, 1.5 + h, 1.58 + h, a + d - .2, a + d + .2, 'b98d5c', '')
                k.box(-1.05, 1.05, 1.58 + h, 2.05 + h, a + d - .24, a + d - .18, 'b98d5c', '')
        h0, h1 = lift(-5), lift(4.6)
        for s in (-1, 1):
            k.box(s * 1.2 - .04, s * 1.2 + .04, 1.95 + h1, 3.05 + h1, 4.55, 4.65, 'e6e6e0', 'bt')
            k.face([(0, 3.5 + h0, -5.3), (0, 3.5 + h1, 4.9), (s * 1.4, 3.05 + h1, 4.9), (s * 1.4, 3.05 + h0, -5.3)], ['e3e1d6', 'e3e1d6', 'cfccc0', 'cfccc0'], (s, 1, 0))
            k.face([(0, 3.44 + h0, -5.3), (0, 3.44 + h1, 4.9), (s * 1.4, 3.0 + h1, 4.9), (s * 1.4, 3.0 + h0, -5.3)], '8f8b80', (-s, -1, 0))
            k.beam((s * 1.4, 3.0 + h0, -5.3), (s * 1.4, 3.0 + h1, 4.9), .06, .14, red)
            for d in (-3.6, -2.4, 3.2):
                wheel(k, s * .95, .48 + lift(d), d, .5, .3, 'd8d6cc', 12)
        # Tow bar and tractor.
        k.beam((0, .8 + h1, 4.6), (0, .7 + lift(6.2), 6.3), .14, .14, '3b3d3f')
        h = lift(8)
        green = '2f5f8d'
        k.box(-.42, .42, .8 + h, 1.75 + h, 8, 10.3, green, '', top=tint(green, 1.2), foot=tint(green, .7))
        k.box(-.36, .36, .95 + h, 1.62 + h, 10.3, 10.36, '23282b', 'n')
        for s in (-.26, .26):
            k.box(s - .08, s + .08, 1.38 + h, 1.54 + h, 10.36, 10.4, 'f0e6c4', 'n', glow=True)
        k.box(-.5, .5, .7 + h, 1.3 + h, 6.2, 8, '2c3033', '')
        k.box(-.78, .78, 1.3 + h, 1.75 + h, 6.4, 7.9, green, '')
        for s in (-1, 1):
            k.face([(s * .74, 1.75 + h, 6.45), (s * .74, 1.75 + h, 7.85), (s * .68, 2.85 + h, 7.6), (s * .68, 2.85 + h, 6.55)], ['31424c'] * 2 + ['5e7a88'] * 2, (s, 0, 0))
            k.box(min(s * .8, s * 1.3), max(s * .8, s * 1.3), 1.72 + h, 1.8 + h, 6.1, 7.7, green, '')
            wheel(k, s * 1.03, .85 + h, 6.9, .86, .46)
            wheel(k, s * .86, .55 + h, 9.6, .56, .34)
        for d, o in ((6.45, -1), (7.85, 1)):
            e = d + (.1 if o < 0 else -.25)
            k.face([(-.74, 1.75 + h, d), (.74, 1.75 + h, d), (.68, 2.85 + h, e), (-.68, 2.85 + h, e)], ['31424c'] * 2 + ['5e7a88'] * 2, (0, 0, o))
        k.box(-.82, .82, 2.85 + h, 3.02 + h, 6.35, 7.85, 'e6e4da', '')
        k.post(.5, 9.4, .05, 1.7 + h, 2.9 + h, '3a3c3e', 6)
    # Boarding platform and shelter on the uphill side.
    y = lie(20, 37) + .55
    k.box(12, 27.5, y - 3, y, 36, 40.4, 'a08560', 'b', top='b3946b', foot='6e5a40')
    for i in range(15):
        k.box(12.5 + i, 12.53 + i, y, y + .008, 36, 40.4, '7f6646', 'bns')
    for a in (12.4, 17.4, 22.4, 27.1):
        for b in (36.3, 39.6):
            k.box(a - .1, a + .1, y, y + 2.9, b - .1, b + .1, '7a5c3e', 'bt')
        k.beam((a, y + 2.95, 35.8), (a, y + 2.95, 40.5), .14, .2, '7a5c3e')
    seams(k, 11.6, 27.9, 35.4, y + 2.95, 40.8, y + 3.6, '56616a', 1.15, .16, soffit='a5805a')
    k.box(14, 25.4, y + 3.05, y + 3.85, 40.8, 40.92, TIMBER, '')
    sign(k, '중앙역', 19.7, y + 3.12, 40.95, .62, 'f3efe2', True, 1.25, .12)
    k.rail([(12.1, y, 36.1), (27.4, y, 36.1)], 'c9b592', 1.05, 1.9, 2, .07)
    k.steps(9.6, 11.95, 36.6, 39.8, y, y, 1, 'a08560')
    for a in (15, 20, 25):
        k.box(a - 1.1, a + 1.1, y + .42, y + .5, 36.7, 37.2, 'c39a69', '')
        k.box(a - .9, a + .9, y, y + .42, 36.9, 37, '6d5339', 'bt')


def grounds(k):
    # Ticket booth and name stone at the lower gate.
    x, z = -24, 33
    y = lie(x, z)
    k.box(x - 2.2, x + 2.2, y - 1.5, y + 3, z - 1.7, z + 1.7, CREAM, 'bt', foot='b3ac9c')
    k.box(x - 2.22, x + 2.22, y - .5, y + 1, z - 1.72, z + 1.72, TIMBER, 'bt')
    for s in (-1.05, 1.05):
        window(k, x + s, y + 1.15, z + 1.72, 1.5, 1.15)
    k.box(x - 2.3, x + 2.3, y + 1, y + 1.08, z + 1.72, z + 2.15, 'c9c4b6', '')
    with k.at(x, z, 0, 0):
        gable(k, -2.2, 2.2, -1.7, 1.7, y + 3.1, y + 4.4, '56616a', .5)
        k.box(-1.5, 1.5, y + 2.36, y + 2.88, 1.7, 1.86, BLUE, '')
        sign(k, '매표소', 0, y + 2.42, 1.88, .4, 'f3efe2', True, 1.3, .12)
    # Rough name stone.
    x, z = -40, 40
    y = lie(x, z)
    ring = [[(x + r * w * cos(tau * i / 9) * (1 + .1 * sin(i * 2.3 + h)), y + h, z + r * .42 * sin(tau * i / 9)) for i in range(9)]
            for h, r, w in ((-.6, 1.5, 1.7), (.6, 1.45, 1.75), (1.7, 1.25, 1.7), (2.5, .7, 1.7))]
    for p, q in zip(ring, ring[1:]):
        for i in range(9):
            j = (i + 1) % 9
            k.face([p[i], p[j], q[j], q[i]], '9b9689', (p[i][0] + p[j][0] - 2 * x, 0, p[i][2] + p[j][2] - 2 * z), vary=.09)
    k.face(ring[-1], 'aaa597', (0, 1, 0))
    k.box(x - 1.75, x + 1.75, y + .72, y + 1.58, z + .55, z + .68, '7d7a70', 'n')
    sign(k, '하늘목장', x, y + .82, z + .7, .66, 'f1eee4', False, 1.18, .13)
    # Paddocks downhill of the barns.
    fence(k, [(-6, 10.5), (33, 10.5), (33, 31), (9, 31), (-6, 28), (-6, 10.5)], gate=(3,))
    fence(k, [(-56, 13), (-37, 13), (-37, 30), (-56, 30), (-56, 13)], '9d8260', gate=(4,))
    fence(k, [(33, 10.5), (50, 6), (52, 28), (33, 31)])
    for i in range(9):
        a, b = k.rng.uniform(-3, 31), k.rng.uniform(13, 27)
        sheep(k, a, b, k.rng.uniform(0, tau), k.rng.uniform(.8, 1.1), i % 3 != 0)
    for i in range(3):
        sheep(k, k.rng.uniform(37, 48), k.rng.uniform(12, 26), k.rng.uniform(0, tau), .95, i % 2 == 0)
    # Feed trough, round bales wrapped white and loose straw bales.
    y = lie(6, 14)
    k.box(3, 9, y - .3, y + .5, 13.4, 14.2, '7a5c3e', 'b', top='c9ad62')
    for i, (a, b) in enumerate([(35.5, -9), (37.2, -9.2), (38.9, -9), (36.3, -7.2), (52, 1), (53.8, .6)]):
        y = lie(a, b) + .72
        for s in (-1, 1):
            k.face([(a + .78 * cos(tau * t / 12), y + .78 * sin(tau * t / 12), b + s * .62) for t in range(12)], 'dcdcd4', (0, 0, s))
        for t in range(12):
            u, v = tau * t / 12, tau * (t + 1) / 12
            c = mix('b8b8b0', 'e6e6df', .5 + .5 * sin(u))
            k.face([(a + .78 * cos(u), y + .78 * sin(u), b + .62), (a + .78 * cos(v), y + .78 * sin(v), b + .62),
                    (a + .78 * cos(v), y + .78 * sin(v), b - .62), (a + .78 * cos(u), y + .78 * sin(u), b - .62)], c, (cos(u + .2), sin(u + .2), 0))
    for a, b, h in ((13.5, 6.2, 0), (14.7, 6.3, 0), (14.1, 6.2, .5), (16.4, 6.4, 0)):
        y = lie(a, b) - .05 + h
        k.box(a - .5, a + .5, y, y + .48, b - .28, b + .28, 'c4a558', 'b', vary=.08)


if __name__ == '__main__':
    kit = Kit('Sky Ranch', (.95, .76, .46), seed=31)
    cafe(kit)
    barn(kit)
    silo(kit, 38.6, -3, 3.2, 17)
    silo(kit, 46.2, -4.2, 3.2, 14.5)
    sheep_house(kit)
    wagon_stop(kit)
    grounds(kit)
    kit.save('ranch-pyeongchang-sky')
