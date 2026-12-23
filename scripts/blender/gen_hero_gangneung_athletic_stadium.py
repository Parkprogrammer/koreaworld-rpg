"""Gangneung Stadium: roofed main stand on the west, an open horseshoe of terraces around the track.

python3 scripts/blender/gen_hero_gangneung_athletic_stadium.py
+X is east, +Z south, y 0 is the infield. The plan follows the map footprints of the main
stand and the horseshoe; tiers, roof, colours and masts are estimates.
"""
from math import atan2, cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_fport_gangneung_jumunjin import panes, text

CX, CZ, STRAIGHT = 4.0, -4.0, 42.2
CONC, WHITE, DARK = 'b7b4ab', 'e9ebe8', '3a454d'
SEATS = ('2f6fa8', '3f86bd', '2f6fa8', 'e2b13c')


def oval(r, n=16, start=0.0, end=tau):
    """Track shaped line, anticlockwise seen from above starting at the east."""
    pts = []
    for i in range(2 * n + 2):
        half = i <= n
        a = pi * (i if half else i - 1) / n
        pts.append((CX + r * cos(a), CZ + (STRAIGHT if half else -STRAIGHT) + r * sin(a)))
    return pts


def field(k):
    edge = oval(47.5)
    k.prism('6d6a62', edge, -3, -.5)
    n = 12
    for i in range(n):  # Mown bands on the pitch
        z0, z1 = CZ - 51.5 + 103 * i / n, CZ - 51.5 + 103 * (i + 1) / n
        k.quad('4f8443' if i % 2 else '5d9450', [(CX - 34, .16, z0), (CX - 34, .16, z1), (CX + 34, .16, z1), (CX + 34, .16, z0)], vary=.03)
    k.prism('58863f', oval(36.4), -.6, .0)
    for r, s in ((36.5 + 1.22 * i, 37.62 + 1.22 * i) for i in range(8)):  # Lanes; gaps read as painted lines
        a, b = oval(r, 8), oval(s, 8)
        for i in range(len(a)):
            j = (i + 1) % len(a)
            k.quad('a8442f', [(a[i][0], .02, a[i][1]), (b[i][0], .02, b[i][1]), (b[j][0], .02, b[j][1]), (a[j][0], .02, a[j][1])][::-1], vary=.02)
    a, b = oval(36.3, 10), oval(46.3, 10)
    for i in range(len(a)):
        j = (i + 1) % len(a)
        k.quad('e4d9d0', [(a[i][0], -.16, a[i][1]), (b[i][0], -.16, b[i][1]), (b[j][0], -.16, b[j][1]), (a[j][0], -.16, a[j][1])][::-1], vary=0)

    def line(x0, z0, x1, z1):
        w = .09
        dx, dz = (w, 0) if x0 == x1 else (0, w)
        k.quad('f4f5ef', [(CX + x0 - dx, .3, CZ + z0 - dz), (CX + x0 - dx, .3, CZ + z1 + dz), (CX + x1 + dx, .3, CZ + z1 + dz), (CX + x1 + dx, .3, CZ + z0 - dz)], vary=0)
    line(-34, 0, 34, 0)
    for s in (-1, 1):
        line(s * 34, -51.5, s * 34, 51.5)
        line(-34, s * 51.5, 34, s * 51.5)
        for w, d in ((20.15, 16.5), (9.16, 5.5)):
            lo, hi = sorted((s * 51.5, s * (51.5 - d)))
            line(-w, s * (51.5 - d), w, s * (51.5 - d))
            line(-w, lo, -w, hi)
            line(w, lo, w, hi)
        z = CZ + s * 51.6
        for x in (-3.66, 3.66):
            k.tube(WHITE, [(CX + x, 0, z), (CX + x, 2.44, z)], .07, 4)
        k.beam(WHITE, (CX - 3.7, 2.44, z), (CX + 3.7, 2.44, z), .12, .12)
        k.quad('c9cfce', [(CX - 3.66, 2.4, z), (CX + 3.66, 2.4, z), (CX + 3.66, .05, z + s * 1.8), (CX - 3.66, .05, z + s * 1.8)])
    ring = [(CX + 9.15 * cos(tau * i / 24), CZ + 9.15 * sin(tau * i / 24)) for i in range(25)]
    for p, q in zip(ring, ring[1:]):
        k.beam('f4f5ef', (p[0], .29, p[1]), (q[0], .29, q[1]), .16, .02, ends=False, vary=0)


def horseshoe(k):
    """Ten concrete rows with coloured seats, banked against the hillside."""
    path = []
    n = 13
    for i in range(n + 1):
        a = pi * .87 - (pi * .87) * i / n
        path.append((CX, CZ + STRAIGHT, a))
    path = path[:-1]
    for i in range(9):
        path.append((CX, CZ + STRAIGHT - 2 * STRAIGHT * i / 8, 0))
    for i in range(1, n + 1):
        path.append((CX, CZ - STRAIGHT, -pi * .87 * i / n))

    def at(i, r, y):
        x, z, a = path[i]
        return x + r * cos(a), y, z + r * sin(a)
    rows, r0, y0 = 10, 49.5, 1.6
    prof = [(r0, y0)]
    for j in range(rows):
        prof += [(r0 + j * 1.3, y0 + .55 * (j + 1)), (r0 + (j + 1) * 1.3, y0 + .55 * (j + 1))]
    rim, crest = prof[-1]
    total = len(path) - 1
    for i in range(total):
        k.quad('8f8c83', [at(i, r0 - .02, -2), at(i + 1, r0 - .02, -2), at(i + 1, r0 - .02, y0 + .9), at(i, r0 - .02, y0 + .9)], shade=lambda x, y, z: .7 if y < 0 else 1)
        aisle = i % 4 == 0
        color = CONC if aisle else SEATS[(i // 4) % 4]
        for j in range(rows):
            (a, ya), (b, yb) = prof[2 * j + 1], prof[2 * j + 2]
            k.quad(color, [at(i, a, ya - .55), at(i + 1, a, ya - .55), at(i + 1, a, ya), at(i, a, ya)], shade=lambda *_: .78)
            k.quad(color, [at(i, a, ya), at(i + 1, a, ya), at(i + 1, b, yb), at(i, b, yb)], vary=.07)
        # Rear promenade, parapet and grassed bank.
        k.quad('c6c2b7', [at(i, rim, crest), at(i + 1, rim, crest), at(i + 1, rim + 4, crest), at(i, rim + 4, crest)], vary=.05)
        k.quad(WHITE, [at(i, rim + 4, crest), at(i + 1, rim + 4, crest), at(i + 1, rim + 4, crest + 1.1), at(i, rim + 4, crest + 1.1)])
        k.quad('cdd0cb', [at(i, rim + 4, crest + 1.1), at(i + 1, rim + 4, crest + 1.1), at(i + 1, rim + 4.3, crest + 1.1), at(i, rim + 4.3, crest + 1.1)])
        k.quad('8b8a7e', [at(i, rim + 4.3, crest + 1.1), at(i + 1, rim + 4.3, crest + 1.1), at(i + 1, rim + 4.4, crest - 1), at(i, rim + 4.4, crest - 1)])
        k.quad('6d7f48', [at(i, rim + 4.4, crest - 1), at(i + 1, rim + 4.4, crest - 1), at(i + 1, rim + 14, -18), at(i, rim + 14, -18)], vary=.12)
        if i % 3 == 1:  # Buttress ribs
            k.beam('9b988e', at(i, rim + 4.6, crest + .8), at(i, rim + 9.5, crest - 13), .5, .5, ends=False)
    for i in (0, total):  # Close the two ends
        pts = [at(i, r, y) for r, y in prof] + [at(i, rim + 4.3, crest), at(i, rim + 14, -18), at(i, r0, -18)]
        k.add('a29f95', pts, [tuple(range(len(pts)))])
    return at, total, rim, crest


def main_stand(k):
    """Three storey block with terraces towards the field under a cantilevered roof."""
    k.push(-57, 0, -2.8, -.02)
    long = 109
    depth = [(-i * 1.34, 1.6 + i * .92) for i in range(12)]
    for i in range(18):
        z0, z1 = -long / 2 + long * i / 18, -long / 2 + long * (i + 1) / 18
        if i % 3 == 0:
            z1 = z0 + 2.0
            k.quad(CONC, [(depth[-1][0], depth[-1][1], z0), (depth[0][0], depth[0][1], z0), (depth[0][0], depth[0][1], z1), (depth[-1][0], depth[-1][1], z1)])
            z0, z1 = z1, -long / 2 + long * (i + 1) / 18
        for j, ((x, y), (u, v)) in enumerate(zip(depth, depth[1:])):
            c = ('e9ebe4', '2f6fa8')[i in (8, 9)] if i in (8, 9) and j > 5 else SEATS[(i // 3) % 4]
            k.quad(c, [(x, y, z0), (x, y, z1), (x, v, z1), (x, v, z0)], shade=lambda *_: .8)
            k.quad(c, [(x, v, z0), (x, v, z1), (u, v, z1), (u, v, z0)], vary=.06)
    k.box('8f8c83', -.1, -3, 0, .3, 5.6, long, shade=lambda x, y, z: .7 if y < 0 else 1)
    for z in range(-2, 3):  # Vomitory mouths
        k.box(DARK, -5.6, 3.6, z * 20.5 + 6, .5, 2.4, 2.4)
    # Rear block and its west front.
    back, top = -14.74, 12.6
    k.box('dcd9cf', back - 6, -16, 0, 12, top + 16, long, shade=lambda x, y, z: .8 if y < -5 else 1)
    k.box('b9b5aa', back - 6, top, 0, 12.6, .35, long + .6, bottom=True)
    k.push(back - 12, 0, 0, -pi / 2)
    for i in range(16):
        x = -long / 2 + .5 + i * (long - 1) / 15
        k.box('c9c4b6', x, -16, .35, .8, top + 16.2, .75, shade=lambda x, y, z: .8 if y < -5 else 1)
    for y0, y1, seed in ((-10.6, -7.8, 1), (-5.2, -2.4, 3), (.2, 3.0, 2), (5.6, 8.4, 0)):
        for i in range(15):
            if y0 < -6 and (i % 2 == 0 or abs(i - 7) < 2):
                continue
            a = -long / 2 + 1.3 + i * (long - 1) / 15
            panes(k, a, a + 5.7, y0, y1, .06, 2.85, lit=5, seed=seed + i, sill=False)
    k.box('dfe2df', 0, -7.0, 3, 30, .5, 6.4, bottom=True)
    for x in (-14, -7, 7, 14):
        k.box('c9c4b6', x, -16, 5.4, .7, 9.0, .7)
    panes(k, -13.5, 13.5, -11.6, -7.4, .5, 2.25, lit=2, sill=False)
    k.box('2b6799', 0, 9.3, .8, 40, 2.6, .3)
    text(k, '강릉종합운동장', 0, 9.62, .97, 2.0, 'fff6df', glow=True, weight=.14)
    k.steps('a9a59b', (0, -14.4, 11), (0, -11.8, 5.6), 26, 8, skirt=2)
    k.box('a9a59b', 0, -16, 2.8, 30, 4.2, 5.8)
    k.pop()
    for s in (-1, 1):  # End walls under the terraces
        k.quad('b5b1a6', [(0, -14, s * long / 2), (back, -14, s * long / 2), (back, 11.7, s * long / 2), (0, 1.6, s * long / 2)])
    # Cantilever roof: raking masts, deep ribs, thin white shell with a lifted nose.
    ribs = 13
    under = [(-15.5, 14.2), (-9, 15.6), (-2, 17.2), (5.5, 19.2)]
    for i in range(ribs):
        z = -long / 2 + 1.5 + i * (long - 3) / (ribs - 1)
        k.beam('c6cac9', (back + .3, 9, z), (-15.5, 14.0, z), .6, .8)
        for (a, ya), (b, yb), d in zip(under, under[1:], (1.3, 1.0, .6)):
            k.beam('c6cac9', (a, ya - d / 2, z), (b, yb - d / 2 + .1, z), .28, d, ends=False)
        k.tube('c6cac9', [(back - 5.5, top, z), (-9, 15.2, z)], .16, 3)
    for i in range(20):
        z0, z1 = -long / 2 + long * i / 20, -long / 2 + long * (i + 1) / 20
        for (a, ya), (b, yb) in zip(under, under[1:]):
            k.quad('e6e9e7' if i % 2 else 'd9dedd', [(a, ya + .22, z0), (a, ya + .22, z1), (b, yb + .22, z1), (b, yb + .22, z0)], vary=.02)
        k.quad('b9c0c0', [(-15.5, 14.16, z0), (5.5, 19.16, z0), (5.5, 19.16, z1), (-15.5, 14.16, z1)], shade=lambda *_: .62)
    k.box('2b6799', 5.55, 18.95, 0, .2, .6, long, bottom=True)
    for s in (-1, 1):
        for (a, ya), (b, yb) in zip(under, under[1:]):
            k.beam('2b6799', (a, ya, s * long / 2), (b, yb, s * long / 2), .16, .6)
    for i in range(12):
        k.box('fff3d6', 3.6, 17.95, -48 + i * 8.7, .5, .12, 2.2, glow=True, bottom=True)
    k.box(DARK, -13.4, 11.4, 0, 1.8, 2.1, 30)  # Press and control boxes
    for i in range(14):
        k.quad('ffdca0' if i % 3 == 0 else GLASS, [(-12.45, 11.9, -14.8 + i * 2.12), (-12.45, 11.9, -12.9 + i * 2.12), (-12.45, 13.2, -12.9 + i * 2.12), (-12.45, 13.2, -14.8 + i * 2.12)], glow=i % 3 == 0)
    k.pop()


def fittings(k, at, total, rim, crest):
    masts = [(at(5, rim + 6, 0), at(5, 0, 0)), (at(total - 5, rim + 6, 0), at(total - 5, 0, 0)), ((-58, 0, 64), (0, 0, 10)), ((-58, 0, -70), (0, 0, -20))]
    for (x, _, z), (u, _, v) in masts:
        yaw = atan2(u - x, v - z)
        k.lathe('c3c9ca', x, z, [(-18, .85), (12, .5), (33, .32)], 8)
        k.push(x, 0, z, yaw)
        k.box('8d979b', 0, 31, .4, 7, 5.6, .5, bottom=True)
        for r in range(4):
            for c in range(3):
                k.box('fff6e2', -2.3 + c * 2.3, 31.35 + r * 1.32, .74, 1.8, .85, .2, glow=True, bottom=True)
        k.pop()
    # Scoreboard over the north curve and a plain torch column on the south one.
    i = total - 9
    x, y, z = at(i, rim + 1.6, crest)
    k.push(x, y, z, atan2(CX - x, CZ - z))
    for s in (-7, -2.4, 2.4, 7):
        k.box('8d979b', s, 0, 0, .5, 4, .6)
    k.box('46525a', 0, 3.4, 0, 18, 7.6, 1.2, bottom=True)
    k.quad('1b242a', [(-8.4, 4.0, .62), (8.4, 4.0, .62), (8.4, 9.6, .62), (-8.4, 9.6, .62)])
    text(k, '강릉', -4.6, 7.2, .66, 1.7, 'ffd890', glow=True)
    for i in range(6):
        k.quad('ffd890', [(2 + i % 3 * 2.2, 4.8 + i // 3 * 2.4, .66), (3.4 + i % 3 * 2.2, 4.8 + i // 3 * 2.4, .66), (3.4 + i % 3 * 2.2, 6.3 + i // 3 * 2.4, .66), (2 + i % 3 * 2.2, 6.3 + i // 3 * 2.4, .66)], glow=True, vary=0)
    k.pop()
    x, y, z = at(9, rim + 2, crest)
    k.lathe('d7d4ca', x, z, [(y, 1.3), (y + 7, .8), (y + 7.4, 2.1), (y + 8.3, 2.4), (y + 8.3, 1.9), (y + 7.8, .2)], 12, caps=(False, False), smooth=False)


def build():
    k = Kit('gangneung-athletic-stadium', 84)
    field(k)
    print('field', k.tris())
    parts = horseshoe(k)
    print('horseshoe', k.tris())
    main_stand(k)
    print('main stand', k.tris())
    fittings(k, *parts)
    return k


if __name__ == '__main__':
    build().export()
