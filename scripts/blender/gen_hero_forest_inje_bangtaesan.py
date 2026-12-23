"""Bangtaesan forest lodge, Inje: three staggered two storey guest units above the Jeokgari stream.

python3 scripts/blender/gen_hero_forest_inje_bangtaesan.py. Metres, +Y up, +Z front (towards the stream).
The stepped plan follows the regional footprint. Facades, roofs and the yard are estimates.
"""
from math import cos, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import letters, on_wall, pane
from gen_hero_donghae_mukho_lighthouse import Kit

LOG, DARKLOG, POST, STONE, ROOF = 'a8794c', '7b5434', '6a4a30', '8b8578', '5d4038'
FLOOR, EAVE = .7, 6.2
# x0, x1, back, front, ridge height
UNITS = [(-13.6, -7.4, -6.3, 2.7, 9.4), (-7.4, 3.2, -4.0, 5.8, 10.0), (3.2, 13.3, -2.4, 7.1, 9.7)]


def logs(k, w, y0, y1, skip=()):
    """Half round wall logs as two tilted faces each. skip holds (x0, x1, y0, y1) openings."""
    n = round((y1 - y0) / .3)
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        m = (a + b) / 2
        spans, x = [], -w / 2
        for u, v, lo, hi in sorted(skip):
            if lo < m < hi:
                spans.append((x, u))
                x = v
        spans.append((x, w / 2))
        for u, v in spans:
            if v - u > .05:
                k.add(LOG, [(u, a, 0), (v, a, 0), (v, m, .1), (u, m, .1), (v, b, 0), (u, b, 0)], [(0, 1, 2, 3), (3, 2, 4, 5)], vary=.12,
                      shade=lambda px, py, pz: (1 if pz > .05 else .62) * (.72 if py > y1 - .5 else 1))


def stone(k, w, y0, y1, low=-1.2):
    """Random coursed stone facing on the plinth."""
    k.quad('5f5b52', [(-w / 2, y0, 0), (w / 2, y0, 0), (w / 2, y1, 0), (-w / 2, y1, 0)])
    y = max(y0, low)
    row = 0
    while y < y1 - .1:
        h = min(.42, y1 - y)
        x = -w / 2 - (row % 2) * .35
        while x < w / 2:
            d = k.rng.uniform(.6, 1.25)
            a, b = max(-w / 2, x + .03), min(w / 2, x + d - .03)
            if b - a > .1:
                k.quad(k.rng.choice(('8b8578', '9a9384', '777267', '938771')), [(a, y + .03, .05), (b, y + .03, .05), (b, y + h - .03, .05), (a, y + h - .03, .05)], vary=.12)
            x += d
        y += h
        row += 1


def unit(k, i):
    x0, x1, z0, z1, ridge = UNITS[i]
    w, d, cx = x1 - x0, z1 - z0, (x0 + x1) / 2
    front, back = z1 - 1.7, z0
    # Front wall behind the balcony.
    k.push(cx, 0, front)
    k.quad('5f5b52', [(-w / 2, -7, 0), (w / 2, -7, 0), (w / 2, FLOOR, 0), (-w / 2, FLOOR, 0)])
    n = 2 if w < 8 else 3
    holes = []
    for j in range(n):
        x = -w / 2 + w * (j + .5) / n
        for y in (FLOOR, 3.55):
            holes.append((x - 1.05, x + 1.05, y, y + 2.25))
            pane(k, x, y + .05, 2.1, 2.2, lit=(i + j + (y > 1)) % 3 == 0, mull=2, sill=False, back=.02, frame='6a4a30', glass='33454a')
            for s in (-1, 1):
                k.box(POST, x + s * 1.1, y, .08, .14, 2.3, .2)
            k.box(POST, x, y + 2.25, .08, 2.34, .16, .22, bottom=True)
    logs(k, w, FLOOR, EAVE + .1, holes)
    k.pop()
    # Balcony floor, posts and turned rail.
    k.box(DARKLOG, cx, 3.2, front + .95, w - .1, .22, 1.9, bottom=True)
    k.box('9b948a', cx, -7, front + .95, w - .1, FLOOR + 7 - .06, 1.9)
    k.push(cx, 0, z1 + .24)
    stone(k, w - .1, -7, FLOOR - .1, (-4.4, -3.4, -1.8)[i])
    k.pop()
    m = 24 if w > 8 else 14
    for j in range(m):
        a, b = x0 + .05 + (w - .1) * j / m, x0 + .05 + (w - .1) * (j + 1) / m - .02
        for y in (FLOOR - .02, 3.44):
            k.quad(LOG, [(a, y, front + .1), (a, y, z1 + .1), (b, y, z1 + .1), (b, y, front + .1)], vary=.14)
    posts = [x0 + .2 + (w - .4) * j / n for j in range(n + 1)]
    for x in posts:
        k.lathe(POST, x, z1 - .05, [(FLOOR, .14), (EAVE + .2, .12)], 7, caps=(False, False))
        for s in (-1, 1):
            if x0 + .3 < x + s * .6 < x1 - .3:
                k.beam(POST, (x, 5.5, z1 - .05), (x + s * .6, EAVE + .1, z1 - .05), .1, .12, ends=False)
    k.beam(POST, (x0 + .1, EAVE + .15, z1 - .05), (x1 - .1, EAVE + .15, z1 - .05), .2, .24)
    for a, b in zip(posts, posts[1:]):
        k.beam(DARKLOG, (a, 4.45, z1 - .05), (b, 4.45, z1 - .05), .12, .1, ends=False)
        k.beam(DARKLOG, (a, 3.62, z1 - .05), (b, 3.62, z1 - .05), .08, .08, ends=False)
        c = round((b - a) / .26)
        for q in range(1, c):
            k.box(LOG, a + (b - a) * q / c, 3.62, z1 - .05, .07, .8, .05)
    # Side walls only where they stand clear of the next unit, and the back wall.
    right = front if i == 2 else UNITS[i + 1][2]
    left = back if i == 0 else UNITS[i - 1][3] - 1.7
    for a, b in (((x1, right), (x1, back)), ((x1, back), (x0, back)), ((x0, left), (x0, front))):
        width = on_wall(k, a, b)
        stone(k, width, -7, FLOOR, -3.6 if i == 0 and a[0] == b[0] else -.6)
        side = a[0] == b[0]
        holes = []
        for x in ((() if width < 4 else (0,)) if side else [-width / 2 + width * (j + .5) / n for j in range(n)]):
            for y in (FLOOR + .95, 4.35):
                holes.append((x - .6, x + .6, y, y + 1.15))
                pane(k, x, y, 1.2, 1.15, lit=(i * 2 + int(y) + int(x)) % 5 == 0, mull=2, back=.03, frame='6a4a30', glass='33454a')
        logs(k, width, FLOOR, EAVE + .1, holes)
        k.pop()
        for p in (a, b):
            k.box(POST, p[0], -.2, p[1], .28, EAVE + .4, .28)
    roof(k, x0 - (1.0 if i == 0 else .45), x1 + (1.0 if i == 2 else .45), z0 - 1.0, z1 + .95, ridge, x0, x1, z0, z1)


def roof(k, x0, x1, z0, z1, ridge, wx0, wx1, wz0, wz1):
    """Gable with the ridge along X, shingle courses and exposed rafter ends."""
    mid = (z0 + z1) / 2
    low = EAVE + .12
    n = 9
    for s, z in ((1, z1), (-1, z0)):
        rows = [(z + (mid - z) * j / n, low + (ridge - low) * j / n) for j in range(n + 1)]
        for j, ((za, ya), (zb, yb)) in enumerate(zip(rows, rows[1:])):
            cuts = max(4, round((x1 - x0) / 3.4))
            for c in range(cuts):
                a, b = x0 + (x1 - x0) * c / cuts, x0 + (x1 - x0) * (c + 1) / cuts
                q = [(a, ya + .1, za), (b, ya + .1, za), (b, yb + .03, zb), (a, yb + .03, zb)]
                k.quad(ROOF, q if s > 0 else q[::-1], vary=.13)
            q = [(x0, ya, za), (x1, ya, za), (x1, ya + .1, za), (x0, ya + .1, za)]
            k.quad('39271f', q if s > 0 else q[::-1], vary=.05)
        under = [(x0, low - .08, z), (x1, low - .08, z), (x1, ridge - .1, mid), (x0, ridge - .1, mid)]
        k.quad(DARKLOG, under[::-1] if s > 0 else under, shade=lambda *_: .5)
        k.beam(POST, (x0, low - .02, z), (x1, low - .02, z), .08, .26)
        slope = (ridge - low) / abs(mid - z)
        for r in range(round((x1 - x0) / .85) + 1):
            x = x0 + .15 + (x1 - x0 - .3) * r / round((x1 - x0) / .85)
            k.beam(LOG, (x, low - .16, z - s * .02), (x, low - .16 + slope * 1.25, z - s * 1.25), .1, .14)
        for x in (x0, x1):
            k.beam('8a5c3a', (x, low + .02, z), (x, ridge + .05, mid), .1, .34)
    k.beam('4a332c', (x0 - .05, ridge + .08, mid), (x1 + .05, ridge + .08, mid), .4, .16)
    # Boarded gable ends with a small vent.
    for x, s in ((wx0, -1), (wx1, 1)):
        def height(z):
            return low + (ridge - low) * (1 - abs(z - mid) / (z1 - mid)) - .12
        m = 12
        for j in range(m):
            a, b = wz0 + (wz1 - wz0) * j / m, wz0 + (wz1 - wz0) * (j + 1) / m
            q = [(x + s * .05, EAVE - .1, a), (x + s * .05, EAVE - .1, b - .03), (x + s * .05, height(b), b - .03), (x + s * .05, height(a), a)]
            k.quad('946a42', q if s < 0 else q[::-1], vary=.12)
        k.box('3a2a20', x + s * .08, ridge - 1.5, mid, .1, .55, .8)


def entrance(k):
    # Open stair hall between the middle and east units, with a porch and steps.
    x = 3.2
    k.box('b1a998', x, FLOOR - .14, 9.0, 4.5, .14, 4.0)
    for a, b in (((x - 2.2, 7.1), (x - 2.2, 10.95)), ((x - 2.2, 10.95), (x + 2.2, 10.95)), ((x + 2.2, 10.95), (x + 2.2, 7.1))):
        width = on_wall(k, a, b)
        stone(k, width, -7, FLOOR - .14, -2.4)
        k.pop()
    k.steps('a59e90', (x, -2.4, 15.7), (x, FLOOR, 10.9), 3.2, 16, skirt=2)
    for s in (-1, 1):
        # Stone cheeks beside the flight.
        for i in range(6):
            t = (i + .5) / 6
            top = FLOOR + .25 - 3.1 * t
            k.box('857f72', x + s * 1.75, -5, 10.95 + 4.75 * t, .34, top + 5, .82, vary=.1)
    for s in (-1, 1):
        for z in (7.4, 10.5):
            k.lathe(POST, x + s * 1.9, z, [(FLOOR, .15), (3.4, .13)], 8, caps=(False, False))
        k.beam(POST, (x + s * 1.9, 3.45, 6.8), (x + s * 1.9, 3.45, 11.0), .18, .22)
        q = [(x + s * 2.4, 3.4, 6.9), (x + s * 2.4, 3.4, 11.3), (x, 4.75, 11.3), (x, 4.75, 6.9)]
        for j in range(5):
            t, u = j / 5, (j + 1) / 5
            p = [(x + s * 2.4 * (1 - t), 3.5 + 1.35 * t, 6.9), (x + s * 2.4 * (1 - t), 3.5 + 1.35 * t, 11.3), (x + s * 2.4 * (1 - u), 3.44 + 1.35 * u, 11.3), (x + s * 2.4 * (1 - u), 3.44 + 1.35 * u, 6.9)]
            k.quad(ROOF, p if s < 0 else p[::-1], vary=.1)
        k.quad(DARKLOG, q[::-1] if s < 0 else q, shade=lambda *_: .55)
        k.beam('8a5c3a', (x + s * 2.42, 3.42, 11.3), (x, 4.82, 11.3), .1, .28)
        k.rail(DARKLOG, [(x + s * 2.0, FLOOR, 7.6), (x + s * 2.0, FLOOR, 10.6)], .95, 1.5, rows=(1, .5), t=.08)
        k.rail(POST, [(x + s * 1.7, FLOOR, 11.0), (x + s * 1.75, -2.35, 15.6)], .9, 1.4, rows=(1,), t=.07)
    k.beam(POST, (x - 2, 3.5, 10.9), (x + 2, 3.5, 10.9), .2, .26)
    k.box('c39a63', x, 3.72, 11.32, 1.5, .5, .08)
    letters(k, '휴양관', x, 3.79, 11.38, .36, '33251a', depth=.05, weight=.13)
    k.box('ffd89a', x, 3.2, 9, .3, .16, .3, glow=True, bottom=True)


def ground(x, z):
    """Plane through the terrain samples, which fall to the west and towards the stream."""
    return -.7 + .24 * x - .13 * z


def yard(k):
    # Timber deck with tables on the west side, facing the stream.
    y = .1
    for i in range(26):
        x = -13.4 + i * .36
        k.box('9c7650', x, y, 8.2, .33, .1, 5.6, vary=.15)
    for x in (-13.2, -9, -4.7):
        for z in (5.8, 10.7):
            k.box(POST, x, -7, z, .22, 7.1, .22)
    k.beam(POST, (-13.5, y - .05, 10.95), (-4.5, y - .05, 10.95), .1, .26)
    k.rail(DARKLOG, [(-13.4, y + .1, 5.7), (-13.4, y + .1, 10.9), (-4.6, y + .1, 10.9)], 1, 1.45, rows=(1, .7, .4), t=.08)
    for x in (-11, -7.2):
        k.box('b08a5c', x, y + .78, 8.3, 1.7, .08, .85, bottom=True)
        for s in (-1, 1):
            k.box('b08a5c', x, y + .5, 8.3 + s * .8, 1.7, .07, .3, bottom=True)
            k.beam(POST, (x + s * .6, y + .1, 7.5), (x + s * .6, y + .8, 8.6), .08, .08, ends=False)
            k.beam(POST, (x + s * .6, y + .1, 9.1), (x + s * .6, y + .8, 8.0), .08, .08, ends=False)
    # Entrance board on two logs, set on the way up from the stream road.
    k.push(9.5, ground(9.5, 13.5) + .1, 13.5, -.18)
    for s in (-1, 1):
        k.lathe(POST, s * 2.5, 0, [(-3, .17), (2.75, .15)], 8)
        k.rock('8b8578', s * 2.6, .1, [(-1.2, .7), (-.1, .6), (.15, .3)], 7, seed=5 + s)
    k.box('8a6038', 0, 1.1, 0, 5.2, 1.15, .16, bottom=True)
    letters(k, '방태산자연휴양림', 0, 1.39, .1, .52, 'f3ead2', depth=.06, weight=.14)
    for s in (-1, 1):
        q = [(-3, 2.5, s * .6), (3, 2.5, s * .6), (3, 2.95, 0), (-3, 2.95, 0)]
        k.quad(ROOF, q if s > 0 else q[::-1])
    k.pop()
    for x, z in ((-1.2, 14.6), (6.6, 16.0), (-15, 12.6)):
        g = ground(x, z)
        k.box(POST, x, g - 1, z, .16, 3.4, .16)
        k.box('ffe0a8', x, g + 2.4, z, .24, .3, .24, glow=True)
        k.box(DARKLOG, x, g + 2.7, z, .5, .1, .5, top=.4, bottom=True)
    # Split firewood under the west gable and boulders along the terrace.
    for r in range(4):
        for i in range(7):
            k.box('b98d5c', -14.1, .2 + r * .24, -4.6 + i * .27, .7, .2, .22, vary=.2)
    for i in range(8):
        a = i * 2.3
        x, z = -17 + i * 4.3, 14.5 + 1.6 * sin(a)
        if abs(x - 3.2) < 2.5:
            continue
        k.rock('7d786c', x, z, [(ground(x, z) - 1.4, 1.1), (ground(x, z) - .25, .9), (ground(x, z) + .2 + .2 * cos(a), .4)], 6, seed=i, dark=.7)


def build():
    k = Kit('forest-inje-bangtaesan', 1443)
    for i in range(3):
        unit(k, i)
    print('units', k.tris())
    for part in (entrance, yard):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
