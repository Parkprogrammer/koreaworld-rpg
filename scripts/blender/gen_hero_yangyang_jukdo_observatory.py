"""Jukdo observatory: the white lookout with a spiral stair on the pine headland beside the surf beach.

python3 scripts/blender/gen_hero_yangyang_jukdo_observatory.py. +Z faces the village path.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_sokcho import bench
from gen_hero_donghae_mukho_lighthouse import Kit

WHITE, SHADE, PALE, WOOD = 'f3f4f1', 'dde1e0', 'cfd5d5', '9a7650'
TOP, R, TURNS, N = 14.4, 2.55, 3.5, 77
START = pi / 2 + .5


def spiral(k):
    """Open treads wound round the core between two helical strings."""
    k.lathe(WHITE, 0, 0, [(-3, .62), (.1, .62), (.15, .5), (TOP + .2, .5)], 14, caps=(False, False))
    outer, inner = [], []
    for i in range(N + 1):
        a, y = START + TURNS * tau * i / N, TOP * i / N
        outer.append((a, y))
        if i == N:
            break
        b = a + TURNS * tau / N * 1.12
        y += TOP / N
        p = [(.5 * cos(a), y, .5 * sin(a)), (R * cos(a), y, R * sin(a)), (R * cos(b), y, R * sin(b)), (.5 * cos(b), y, .5 * sin(b))]
        k.quad(PALE, p[::-1], vary=.05)
        k.quad(SHADE, [p[0], p[1], (p[1][0], y - .19, p[1][2]), (p[0][0], y - .19, p[0][2])], shade=lambda *_: .8)
    for lo, hi, r, c in ((-.3, .12, R + .03, WHITE), (.98, 1.08, R + .03, WHITE), (.52, .57, R + .03, PALE)):
        for (a, y), (b, v) in zip(outer[::2], outer[2::2] + [outer[-1]]):
            if a == b:
                continue
            k.quad(c, [(r * cos(a), y + lo, r * sin(a)), (r * cos(a), y + hi, r * sin(a)), (r * cos(b), v + hi, r * sin(b)), (r * cos(b), v + lo, r * sin(b))], vary=.02)
    for a, y in outer[::2]:
        k.beam(WHITE, (R * cos(a), y, R * sin(a)), (R * cos(a), y + 1.05, R * sin(a)), .045, .045, ends=False)


def frame(k):
    """Four outer masts tied by rings carry the two viewing decks."""
    masts = [(3.05 * cos(pi / 4 + i * pi / 2), 3.05 * sin(pi / 4 + i * pi / 2)) for i in range(4)]
    for x, z in masts:
        k.tube(WHITE, [(x, -3, z), (x, TOP + 3.3, z)], .17, 10)
        k.lathe(SHADE, x, z, [(-.5, .42), (.18, .42), (.3, .22)], 8)
    for y in (4.8, 9.6):
        for i in range(16):
            a, b = tau * i / 16, tau * (i + 1) / 16
            k.beam(WHITE, (3.05 * cos(a), y, 3.05 * sin(a)), (3.05 * cos(b), y, 3.05 * sin(b)), .13, .2, ends=False)


def deck(k):
    n, r = 24, 4.1
    end = START + TURNS * tau
    ring = [(cos(tau * i / n), sin(tau * i / n)) for i in range(n + 1)]
    for (a, b), (c, d) in zip(ring, ring[1:]):
        for r0, r1, col in ((R + .1, r, PALE),):
            k.quad(col, [(a * r0, TOP, b * r0), (c * r0, TOP, d * r0), (c * r1, TOP, d * r1), (a * r1, TOP, b * r1)], vary=.05)
            k.quad(SHADE, [(a * r0, TOP - .3, b * r0), (a * r1, TOP - .3, b * r1), (c * r1, TOP - .3, d * r1), (c * r0, TOP - .3, d * r0)], shade=lambda *_: .6)
        k.quad(WHITE, [(a * r, TOP - .34, b * r), (a * r, TOP + .16, b * r), (c * r, TOP + .16, d * r), (c * r, TOP - .34, d * r)], vary=.02)
        k.quad(WHITE, [(a * R, TOP - .3, b * R), (a * R, TOP, b * R), (c * R, TOP, d * R), (c * R, TOP - .3, d * R)], vary=.02)
        for h, t in ((1.15, .09), (.85, .035), (.55, .035), (.28, .035)):
            k.beam(WHITE, (a * r, TOP + h, b * r), (c * r, TOP + h, d * r), t, t, ends=False)
        k.box(WHITE, a * r, TOP, b * r, .07, 1.15, .07)
        # Inner guard, open where the stair arrives.
        m = tau * ((ring.index((a, b))) + .5) / n
        if cos(m - end) < .8:
            k.beam(WHITE, (a * R, TOP + 1.05, b * R), (c * R, TOP + 1.05, d * R), .06, .06, ends=False)
            k.box(WHITE, a * R, TOP, b * R, .05, 1.05, .05)
    for i in range(8):
        a = tau * i / 8
        k.beam(WHITE, (.5 * cos(a), TOP - 1.7, .5 * sin(a)), (3.9 * cos(a), TOP - .36, 3.9 * sin(a)), .12, .22, ends=False)
    # Flat round canopy with a light ring.
    k.lathe(WHITE, 0, 0, [(TOP + 3.2, 3.5), (TOP + 3.25, 3.75), (TOP + 3.45, 3.75), (TOP + 3.62, 2.2), (TOP + 3.7, .5)], 24, caps=(True, True), smooth=False)
    k.lathe('ffe8bd', 0, 0, [(TOP + 3.17, 2.6), (TOP + 3.17, 2.35)], 20, caps=(False, False), glow=True)
    k.tube(WHITE, [(0, TOP + .2, 0), (0, TOP + 3.3, 0)], .2, 8)
    k.tube(PALE, [(0, TOP + 3.6, 0), (0, TOP + 5.6, 0)], .04, 5)
    # Two fixed viewers.
    for a in (.4, 3.3):
        x, z = 3.6 * cos(a), 3.6 * sin(a)
        k.tube('4a5358', [(x, TOP, z), (x, TOP + 1.05, z)], .06, 6)
        k.push(x, TOP + 1.05, z, -a)
        k.box('4a5358', 0, 0, 0, .5, .2, .26, bottom=True)
        k.pop()


def base(k):
    """Round paved foot, timber landing and benches among low rocks."""
    k.lathe('b4afa3', 0, 0, [(-3, 5.4), (.02, 5.4), (.02, 0)], 28, caps=(False, False), smooth=False)
    for i in range(28):
        a, b = tau * i / 28, tau * (i + 1) / 28
        for r0, r1 in ((.6, 2.9), (2.9, 5.2)):
            k.quad('c8c3b6' if (i + (r0 > 1)) % 2 else 'bcb7aa', [(r0 * cos(a), .06, r0 * sin(a)), (r0 * cos(b), .06, r0 * sin(b)), (r1 * cos(b), .06, r1 * sin(b)), (r1 * cos(a), .06, r1 * sin(a))], vary=.05)
    k.prism('6f5439', [(-2.2, 4.4), (2.2, 4.4), (2.2, 10), (-2.2, 10)], -3.5, .02, top=False)
    for i in range(14):
        k.quad(WOOD, [(-2.2, .1, 4.4 + i * .4), (-2.2, .1, 4.77 + i * .4), (2.2, .1, 4.77 + i * .4), (2.2, .1, 4.4 + i * .4)], vary=.17)
    k.steps(WOOD, (0, -1.5, 12.4), (0, .1, 10), 3.6, 7, skirt=1.2)
    for s in (-1, 1):
        k.rail(WHITE, [(s * 2.2, .1, 5.2), (s * 2.2, .1, 10)], 1.05, 1.6, rows=(1, .7, .4))
        bench(k, s * 3.9, .06, 2.4, -s * .9)
    for i, (x, z, r) in enumerate(((-6.4, -2.5, 1.5), (-5.6, 3.6, 1.0), (6.3, -3, 1.7), (1.5, -6.6, 1.3), (6.6, 3.4, .9))):
        k.rock('a39c8c', x, z, [(-2.5, r * 1.3), (.1, r), (r * .55, r * .6)], 8, seed=i)


def build():
    k = Kit('yangyang-jukdo-observatory', 43)
    for part in (spiral, frame, deck, base):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
