"""Taebaek Paleozoic Museum: two staggered bars faced like limestone strata, above an entrance terrace.

python3 scripts/blender/gen_hero_eco_taebaek_paleozoic.py. Metres, +Y up, +Z front (down the slope to the road).
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import letters, on_wall, pane
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit, noise

STRATA = ['b9ad98', 'a3957e', 'c8bfad', '8f8574', 'b3a48b', 'd0c8b8', '9c9486']
FRAME, PAVE, WALL, ROOF = '4a5257', 'aaa598', '8d877b', '8b9092'
UPPER = 4.6  # entrance terrace, the second storey of the west bar


def strata(k, a, b, y0, y1, holes=(), seed=1):
    """Layered cladding from a to b (outside on the left) with openings (u0, u1, y0, y1) from the middle."""
    w = on_wall(k, a, b)
    rng, y = Random(seed), y0
    while y < y1 - .05:
        h = min(rng.choice((.34, .5, .62, .8, 1.0)), y1 - y)
        if y1 - y - h < .25:
            h = y1 - y
        out, color = rng.uniform(.02, .3), rng.choice(STRATA)
        cuts = sorted({-w / 2, w / 2} | {u for p in holes if p[2] < y + h - .02 and p[3] > y + .02 for u in p[:2]})
        for u, v in zip(cuts, cuts[1:]):
            mid = (u + v) / 2
            if any(p[0] < mid < p[1] and p[2] < y + h - .02 and p[3] > y + .02 for p in holes):
                continue
            n = max(1, round((v - u) / rng.uniform(5, 9)))
            for i in range(n):
                p, q = u + (v - u) * i / n, u + (v - u) * (i + 1) / n
                k.quad(color, [(p, y, out), (q, y, out), (q, y + h - .05, out), (p, y + h - .05, out)], vary=.09)
            k.quad(color, [(u, y + h - .05, out), (v, y + h - .05, out), (v, y + h, 0), (u, y + h, 0)], vary=.03)
            k.quad('5b5449', [(v, y, out), (u, y, out), (u, y, -.02), (v, y, -.02)], vary=.03)
        y += h
    for u0, u1, a0, a1 in holes:  # reveals
        for u, s in ((u0, 1), (u1, -1)):
            k.quad('6d675b', [(u, a0, .2), (u, a0, -.6), (u, a1, -.6), (u, a1, .2)][::s])
        k.quad('4f4a42', [(u0, a1, .2), (u0, a1, -.6), (u1, a1, -.6), (u1, a1, .2)])
        k.quad('c9c3b5', [(u0, a0, -.6), (u0, a0, .32), (u1, a0, .32), (u1, a0, -.6)])
    k.pop()


def curtain(k, a, b, holes, step=1.7, lit=4, transom=()):
    w = on_wall(k, a, b)
    for j, (u0, u1, y0, y1) in enumerate(holes):
        n = max(1, round((u1 - u0) / step))
        levels = [y0] + [t for t in transom if y0 + .5 < t < y1 - .5] + [y1]
        for i in range(n):
            p, q = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
            for m, (c, d) in enumerate(zip(levels, levels[1:])):
                on = (i * 3 + m * 2 + j) % lit == 1
                k.quad('ffd89a' if on else GLASS, [(p, c, -.5), (q, c, -.5), (q, d, -.5), (p, d, -.5)], glow=on, vary=.12)
            k.box(FRAME, p, y0, -.44, .09, y1 - y0, .16)
        for t in levels[1:-1]:
            k.box(FRAME, (u0 + u1) / 2, t - .07, -.43, u1 - u0, .14, .16, bottom=True)
    k.pop()


def bar(k, u0, u1, back, front, y0, top, holes, side_holes=(), seed=3, right=True):
    f = ((u0, front), (u1, front))
    strata(k, *f, y0, top, holes, seed)
    curtain(k, *f, holes, transom=(UPPER, 9.1))
    strata(k, (u0, back), (u0, front), y0, top, side_holes, seed + 1)
    curtain(k, (u0, back), (u0, front), side_holes, transom=(UPPER, 9.1))
    if right:
        strata(k, (u1, front), (u1, back), y0, top, side_holes, seed + 2)
        curtain(k, (u1, front), (u1, back), side_holes, transom=(UPPER, 9.1))
    k.quad(WALL, [(u1, 6, back), (u0, 6, back), (u0, top, back), (u1, top, back)])
    # Parapet, membrane roof and plant.
    m = (u0 + u1) / 2
    k.quad(ROOF, [(u0, top - .55, front), (u1, top - .55, front), (u1, top - .55, back), (u0, top - .55, back)])
    for z, s in ((front, 1), (back, -1)):
        k.box('5f666a', m, top - .6, z - s * .12, u1 - u0 + .9, .78, .9, bottom=True)
    for x, s in ((u0, 1), (u1, -1)):
        k.box('5f666a', x + s * .12, top - .6, (front + back) / 2, .9, .78, front - back, bottom=True)


def west(k):
    holes = [(-25, -10, 5.4, 12.2), (-6, 4, .9, 3.6), (7.5, 23, .3, 12.6), (-24, -20, .9, 3.6), (-17, -13, .9, 3.6), (-4.5, 3, 9.8, 11.8)]
    bar(k, -60.5, -3.3, -16.5, 24, 0, 14.6, holes, [(-8, 6, 5.6, 8.6)], 3)
    k.box('3f474b', -44.5, 12.72, 24.36, 17.4, 1.75, .3, bottom=True)
    letters(k, '태백고생대자연사박물관', -44.5, 12.97, 24.58, 1.28, 'f0eee4', depth=.18, weight=.13)
    # Ground floor door under a canopy.
    k.push(-16.6, 0, 24)
    k.box('5f666a', 0, 3.35, 1.7, 9, .32, 3.6, bottom=True)
    for x in (-4, 4):
        k.lathe(STEEL, x, 3.1, [(0, .11), (3.36, .11)], 8, caps=(False, False))
    k.box('ffe2ae', 0, 3.28, 1.6, 7.5, .06, .16, glow=True, bottom=True)
    k.pop()
    for x, z, w, d in ((-46, 2, 12, 6), (-24, -4, 9, 7)):
        k.box('9ba0a1', x, 14, z, w, 1.9, d)
        for i in range(int(w)):
            k.box('6f7679', x - w / 2 + .5 + i, 14.3, z + d / 2 + .03, .5, 1.2, .05)


def east(k):
    holes = [(-26.5, -15, UPPER + .1, 12.8), (-11, 8, 5.7, 7.9), (-6, 24, 9.9, 12.6), (12, 24, 5.7, 7.9)]
    k.push()
    bar(k, -3.3, 53.6, -18.5, 8, 0, 15.6, holes, [(-6, 5, 9.9, 12.6)], 17)
    k.pop()
    # Main entrance in the re-entrant corner, on the upper terrace.
    k.push(4.4, UPPER, 8)
    k.box('6f6353', 0, 3.9, 2.4, 13, .5, 5.6, bottom=True, vary=.02)
    k.box('ffe2ae', 0, 3.84, 2.4, 10, .06, .2, glow=True, bottom=True)
    for x in (-5.4, 0, 5.4):
        k.lathe('d9d6cc', x, 4.5, [(-.2, .24), (3.95, .24)], 10, caps=(False, False))
    for x in (-1.5, 1.5):
        k.box(FRAME, x, .1, -.3, 2.5, 2.7, .3)
        for s in (-.6, .6):
            k.quad('ffd89a', [(x + s - .5, .2, -.13), (x + s + .5, .2, -.13), (x + s + .5, 2.6, -.13), (x + s - .5, 2.6, -.13)], glow=True)
    k.pop()
    k.box('9ba0a1', 30, 15, -6, 14, 1.8, 8)
    # Saw-tooth roof lights over the galleries.
    for i in range(5):
        x = 4 + i * 4.2
        k.add('7d8486', [(x, 15, -12), (x, 15, 2), (x, 17, 2), (x, 17, -12), (x + 3.4, 15, -12), (x + 3.4, 15, 2)],
              [(3, 2, 5, 4), (1, 5, 2), (0, 3, 4)])
        k.quad('6f8fa0', [(x, 15.1, -12), (x, 15.1, 2), (x, 16.9, 2), (x, 16.9, -12)][::1])


def paving(k, x0, x1, z0, z1, y, step=3.4):
    nx, nz = round((x1 - x0) / step), max(1, round((z1 - z0) / step))
    for i in range(nx):
        for j in range(nz):
            a, b = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx
            c, d = z0 + (z1 - z0) * j / nz, z0 + (z1 - z0) * (j + 1) / nz
            k.quad(PAVE if (i + j) % 2 else '9f9a8c', [(a, y, c), (a, y, d), (b, y, d), (b, y, c)], vary=.05)


def grounds(k):
    # Lower forecourt and upper terrace, both on retaining walls of coursed limestone.
    paving(k, -62, -1, 24, 37, .02)
    paving(k, -1, 55, 8, 21, UPPER)
    for a, b, lo, hi in (((-62, 37), (-22, 37), -11, .3), ((-10, 37), (-1, 37), -11, .3), ((-22, 37), (-10, 37), -11, 0), ((-1, 37), (-1, 21), -9, .3),
                         ((-62, 12), (-62, 37), -8, .3), ((8, 21), (55, 21), -7, UPPER + .3), ((55, 21), (55, 4), -7, UPPER + .3), ((-1, 24), (-1, 21), 0, UPPER + .3)):
        w = on_wall(k, a, b)
        rows = max(1, round((hi - lo) / 1.5))
        for r in range(rows):
            y, h = lo + (hi - lo) * r / rows, (hi - lo) / rows
            n = max(1, round(w / 4))
            for i in range(n):
                p, q = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n
                k.quad(STRATA[(r * 3 + i) % 7], [(p, y, 0), (q, y, 0), (q, y + h, 0), (p, y + h, 0)], vary=.1)
        if hi:
            k.box('c9c3b5', 0, hi - .02, -.2, w, .14, .55)
        k.pop()
    k.rail(STEEL, [(-61.8, .4, 36.7), (-22, .4, 36.7)], 1.05, 2.4, rows=(1, .66, .33))
    k.rail(STEEL, [(-10, .4, 36.7), (-1.2, .4, 36.7), (-1.2, .4, 24.5)], 1.05, 2.4, rows=(1, .66, .33))
    k.rail(STEEL, [(8, UPPER + .4, 20.8), (54.8, UPPER + .4, 20.8), (54.8, UPPER + .4, 9)], 1.05, 2.4, rows=(1, .66, .33))
    # Stair between the two levels, and the flight down toward the road.
    k.steps('bdb7a9', (3.5, 0, 31), (3.5, UPPER, 21), 9, 23, skirt=7)
    paving(k, -1, 8, 31, 37, .02)
    k.box(WALL, 3.5, -10, 34, 9, 10, 6)
    for x in (-.8, 7.8):
        k.rail(STEEL, [(x, 0, 31), (x, UPPER, 21)], 1, 2.2, rows=(1, .55))
    k.steps('bdb7a9', (-16, -7.4, 54), (-16, 0, 37), 11.5, 37, skirt=4)
    for x in (-21.6, -16, -10.4):
        k.rail(STEEL, [(x, -7.4, 54), (x, 0, 37)], 1, 2.8, rows=(1, .55))
    # Loose blocks of bedded rock in planted strips, benches and lamp posts.
    for i, x in enumerate((-57, -51, -45, -38, 14, 23, 33, 44)):
        y, z = (.02, 34.2) if x < 0 else (UPPER, 18.4)
        k.box('5d6f43', x, y, z, 5, .28, 2, vary=.12)
        k.push(x, y + .2, z, .5 * i)
        for j in range(3 + i % 2):
            k.box(STRATA[(i + j * 2) % 7], .1 * j, j * .42, .06 * j, 2.1 - .38 * j, .42, 1.25 - .2 * j, yaw=.22 * noise(i, j), vary=.1)
        k.pop()
    for x, y, z in ((-60, 0, 30), (-30, 0, 35), (-3, 0, 33), (12, UPPER, 19.6), (30, UPPER, 19.6), (52, UPPER, 19.6)):
        k.lathe(FRAME, x, z, [(y, .12), (y + 4.2, .07)], 7)
        k.box(FRAME, x, y + 4.15, z, 1.3, .12, .3, bottom=True)
        k.box('ffe2ae', x, y + 4.1, z, 1.1, .05, .2, glow=True, bottom=True)
    for i, (x, z) in enumerate(((-58, 26.8), (28, 16), (41, 16.4), (50, 11.5))):
        k.pine(x, UPPER if x > 0 else 0, z, 5.4 + i % 3, i + 2, .05)
    for x in (-52, -47, 17, 25):
        y, z = (0, 29) if x < 0 else (UPPER, 15)
        k.box('8a6a48', x, y + .42, z, 1.9, .09, .5, bottom=True)
        for s in (-.7, .7):
            k.box('6f6a62', x + s, y, z, .16, .43, .42)
    # Buried foundations.
    k.box(WALL, -32, -11, 3.7, 56, 11, 40)
    k.box(WALL, 25, -9, -5.2, 56, 9.2, 26)


def build():
    k = Kit('eco-taebaek-paleozoic', 19)
    for part in (west, east, grounds):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
