"""Jukdo surf beach: name boards, surf hut with its roof deck, board racks, lesson boards on the sand.

python3 scripts/blender/gen_hero_beach_yangyang_jukdo.py. +Z is the village side, -Z the sea.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_sokcho import guard, sunshades
from gen_hero_beach_yangyang_naksan import terrain
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_sokcho_jungang_market import flat_text

WOOD, DARKWOOD, PALE, WHITE = '9a7650', '6f5439', 'b8966a', 'f1f2ee'
BOARDS = ('e8b83c', '2f86b5', 'e2694f', 'f1efe6', '58b3a4', 'e98f3f', '8fc4dc', 'd9546a')
# Game ground every 10 m, x -40..60 and z -60..30, relative to the origin.
GROUND = (
    (0.5, -1.1, -1.4, -1.6, -1.8, -2.0, -2.0, -2.0, -2.0, -1.9, -1.8),
    (0.5, -0.9, -1.1, -1.4, -1.6, -1.6, -1.7, -1.7, -1.6, -1.5, -1.4),
    (1.0, 0.1, -0.9, -1.1, -1.3, -1.3, -1.3, -1.3, -1.1, -1.0, -0.9),
    (1.3, 1.0, -0.7, -0.9, -0.9, -1.0, -1.0, -0.9, -0.8, -0.6, -0.4),
    (1.3, 1.0, -0.4, -0.6, -0.7, -0.7, -0.6, -0.5, -0.4, -0.2, 0.1),
    (1.7, 1.2, 0.1, -0.2, -0.3, -0.4, -0.3, -0.2, 0.1, 0.3, 0.6),
    (1.9, 1.2, 0.6, 0.1, 0, 0, 0.1, 0.2, 0.5, 0.7, 1.0),
    (2.0, 1.5, 0.8, 0.4, 0.3, 0.2, 0.4, 0.6, 0.8, 1.1, 1.5),
    (2.1, 1.9, 1.5, 1.1, 1.0, 0.9, 0.9, 0.9, 0.9, 0.8, 0.7),
    (2.6, 2.1, 1.8, 1.7, 1.7, 1.7, 1.6, 1.1, 0.6, 0.0, -0.3),
)


def level(x, z):
    return terrain(GROUND, -40, -60, x, z)


def board(k, color, foot, tip, across, width=.56, thick=.07, stripe=None):
    """Surfboard from foot to tip; across is the unit vector of its width."""
    axis = [b - a for a, b in zip(foot, tip)]
    length = sum(v * v for v in axis) ** .5
    up = [v / length for v in axis]
    n = [across[1] * up[2] - across[2] * up[1], across[2] * up[0] - across[0] * up[2], across[0] * up[1] - across[1] * up[0]]
    shape = [(0, .17), (.05, .32), (.25, .47), (.5, .5), (.75, .42), (.92, .22), (1, 0), (.92, -.22), (.75, -.42), (.5, -.5), (.25, -.47), (.05, -.32), (0, -.17)]

    def at(t, u, d):
        return tuple(a + x * t + across[i] * u * width + n[i] * d for i, (a, x) in enumerate(zip(foot, axis)))
    m = len(shape)
    pts = [at(t, u, thick / 2) for t, u in shape] + [at(t, u, -thick / 2) for t, u in shape]
    k.add(color, pts, [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))], vary=.03)
    k.add('f4f2ea', pts, [(i, i + m, (i + 1) % m + m, (i + 1) % m) for i in range(m)], vary=.02)
    if stripe:
        for d in (thick / 2 + .006, -thick / 2 - .006):
            k.quad(stripe, [at(.04, -.05, d), at(.97, -.03, d), at(.97, .03, d), at(.04, .05, d)], vary=0)


def name_boards(k):
    """Four tall boards, one syllable each, for the photo in front of the sea."""
    y = level(0, -2)
    k.box('8f8a7e', 0, y - 1, -2, 9.4, 1.35, 2.2)
    for i in range(16):
        k.quad(WOOD, [(-4.8 + i * .6, y + .37, -3.15), (-4.8 + i * .6, y + .37, -.85), (-4.24 + i * .6, y + .37, -.85), (-4.24 + i * .6, y + .37, -3.15)], vary=.16)
    for i, (ch, c, s) in enumerate(zip('죽도해변', ('2f86b5', 'e8b83c', '58b3a4', 'e2694f'), ('f4f2ea',) * 4)):
        x = -3.3 + i * 2.2
        lean = (.1, -.06, .05, -.1)[i]
        board(k, c, (x, y + .25, -2), (x + lean, y + 5.0 + .35 * (i % 2), -2.1), (1, 0, 0), 1.75, .2)
        k.beam(STEEL, (x, y + .4, -2.9), (x + lean * .5, y + 2.6, -2.12), .09, .09)
        k.box(DARKWOOD, x, y + .35, -2, 1.2, .3, .6)
        for yaw in (0, pi):
            k.push(x + lean * .55, 0, -2.05, yaw)
            flat_text(k, ch, .06, y + 2.15, .13, 1.12, 'fbfaf4' if i != 1 else '31444c', .13)
            k.pop()


def hut(k):
    """Surf school hut: two joined cabins, roof deck with sails, open rinse corner."""
    x, z = -19, 6
    y = level(x, z) + .35
    k.push(x, y, z)
    k.prism(DARKWOOD, [(-9, -5), (9, -5), (9, 6), (-9, 6)], -2.4, 0, top=False)
    for i in range(24):
        a = -9 + i * .75
        k.quad(WOOD, [(a, 0, -5), (a, 0, 6), (a + .7, 0, 6), (a + .7, 0, -5)], vary=.16)
    k.steps(WOOD, (0, -.9, 8.0), (0, 0, 6.0), 6, 4)
    k.steps(WOOD, (0, -1.5, -7.4), (0, 0, -5.0), 8, 5)
    for cx, w, c in ((-3.6, 7.2, '2f7f98'), (3.7, 5.6, 'e9e4d6')):
        k.box(c, cx, 0, 0, w, 2.9, 4.6)
        for s in (-1, 1):
            n = int(w / .36)
            for i in range(n):  # corrugated cladding
                a = cx - w / 2 + (i + .25) * w / n
                k.quad(c, [(a, .1, s * 2.33), (a + .16, .1, s * 2.33), (a + .16, 2.8, s * 2.33), (a, 2.8, s * 2.33)], shade=lambda *_: .8, vary=.02)
        k.beam('e6e8e4', (cx - w / 2, 2.9, 2.36), (cx + w / 2, 2.9, 2.36), .14, .22)
        k.beam('e6e8e4', (cx - w / 2, 2.9, -2.36), (cx + w / 2, 2.9, -2.36), .14, .22)
    # Rental counter and folding glass front, on both faces.
    for s in (1, -1):
        k.push(0, 0, 0, 0 if s > 0 else pi)
        a = -5.6 if s > 0 else 1.6
        k.quad('ffd69a', [(a, .95, 2.36), (a + 4, .95, 2.36), (a + 4, 2.25, 2.36), (a, 2.25, 2.36)], glow=True)
        k.box(PALE, a + 2, .85, 2.6, 4.3, .1, .55, bottom=True)
        for i in range(6):
            k.quad(('f4f2ea', 'e2694f')[i % 2], [(a - .1 + i * .7, 2.2, 3.7), (a + .6 + i * .7, 2.2, 3.7), (a + .6 + i * .7, 2.62, 2.4), (a - .1 + i * .7, 2.62, 2.4)])
        b = 1.5 if s > 0 else -5.9
        for i in range(3):
            k.quad(GLASS if i != 1 else 'ffd69a', [(b + i * 1.45, .12, 2.37), (b + 1.35 + i * 1.45, .12, 2.37), (b + 1.35 + i * 1.45, 2.4, 2.37), (b + i * 1.45, 2.4, 2.37)], glow=i == 1)
            for d in (0, 1.35):
                k.quad('343c40', [(b + i * 1.45 + d - .04, .1, 2.39), (b + i * 1.45 + d + .04, .1, 2.39), (b + i * 1.45 + d + .04, 2.45, 2.39), (b + i * 1.45 + d - .04, 2.45, 2.39)])
        k.pop()
    k.box(PALE, 3.7, 3.02, 0, 5.4, .1, 4.4, bottom=True)
    k.rail('e6e8e4', [(1, 3.1, 2.1), (6.3, 3.1, 2.1), (6.3, 3.1, -2.1), (1, 3.1, -2.1), (1, 3.1, 2.1)], 1.05, 1.8, rows=(1, .5))
    for px, pz in ((1.2, 2), (6.2, 2), (6.2, -2), (1.2, -2)):
        k.tube(DARKWOOD, [(px, 3.1, pz), (px, 5.6 + (.5 if px * pz > 0 else 0), pz)], .06, 5)
    k.add('f4efe0', [(1.1, 6.05, 2.1), (6.3, 6.05, 2.1), (6.3, 5.6, -2.1), (1.1, 5.6, -2.1), (3.7, 5.35, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], vary=.05)
    k.box(DARKWOOD, -3.6, 3.0, 2.2, 6.2, 1.15, .12, bottom=True)
    flat_text(k, '서핑', -4.9, 3.18, 2.28, .85, 'f6ead0', .13, glow=True)
    board(k, 'e8b83c', (-3.3, 3.55, 2.33), (-.75, 3.75, 2.33), (-.08, 1, 0), .5, .08, 'e2694f')
    # Open showers and wetsuits drying on a rail.
    for i in range(3):
        k.tube(STEEL, [(7.4 + i * .6, 0, -3), (7.4 + i * .6, 2.3, -3), (7.4 + i * .6, 2.32, -2.6)], .035, 5)
    k.beam(DARKWOOD, (-8.4, 1.95, -4), (-3.4, 1.95, -4), .08, .08)
    for s in (-8.4, -3.4):
        k.box(DARKWOOD, s, 0, -4, .1, 2, .1)
    for i in range(7):
        a = -8.05 + i * .68
        k.add(('23282c', '2a3138', '1f3b4d')[i % 3], [(a - .27, 1.9, -4), (a + .27, 1.9, -4), (a + .2, 1.1, -3.95), (a + .16, .45, -3.95), (a, 1.0, -3.95), (a - .16, .45, -3.95), (a - .2, 1.1, -3.95)], [(0, 6, 5, 4, 3, 2, 1)], vary=.1)
    k.pop()


def rack(k, x, z, n, seed, yaw=0):
    """Boards standing in a two bar rack."""
    y = level(x, z)
    k.push(x, y, z, yaw)
    w = n * .62
    for s in (-1, 1):
        k.box(DARKWOOD, s * w / 2, -.7, 0, .12, 2.2, .12)
        k.beam(DARKWOOD, (s * w / 2, .1, -.6), (s * w / 2, 1.2, 0), .09, .09)
    for h, d in ((.35, .12), (1.35, .1)):
        k.beam(PALE, (-w / 2, h, d - .2), (w / 2, h, d - .2), .08, .1)
    for i in range(n):
        a, h = -w / 2 + .32 + i * .62, 2.35 + .32 * ((i * 5 + seed) % 4) / 2
        c = BOARDS[(i * 3 + seed) % 8]
        board(k, c, (a, -.05, .35), (a + .03 * ((i % 3) - 1), h, -.2), (1, 0, 0), .54, .06, BOARDS[(i * 3 + seed + 3) % 8] if i % 2 else None)
    k.pop()


def lesson(k):
    """Foam boards laid out in rows on the sand for a class."""
    for row in range(3):
        for i in range(7):
            x, z = 8 + i * 2.6 + row * .6, -20 - row * 4.2
            y = level(x, z) + .1
            a = .08 * ((i * 7 + row) % 3 - 1)
            board(k, ('4fa3cf', '4fa3cf', 'f0c44a')[row], (x, y, z), (x + 2.6 * sin(a), y + .03, z - 2.6 * cos(a)), (cos(a), 0, sin(a)), .6, .09, 'f4f2ea')


def camp(k):
    """Pallet seats round a fire bowl under light strings, and a few tents."""
    cx, cz = 17, 6
    y = level(cx, cz)
    posts = [(cx + 5.4 * cos(tau * i / 5), cz + 5.0 * sin(tau * i / 5)) for i in range(5)]
    for i, (x, z) in enumerate(posts):
        k.tube(DARKWOOD, [(x, y - 1, z), (x, y + 3.4, z)], .07, 5)
        u, v = posts[(i + 2) % 5]
        line = [(x + (u - x) * t / 8, y + 3.35 - 1.1 * sin(pi * t / 8) * .6, z + (v - z) * t / 8) for t in range(9)]
        k.tube('3a3f42', line, .015, 3)
        for p in line[1:-1]:
            k.box('ffe0a0', p[0], p[1] - .15, p[2], .1, .13, .1, glow=True, bottom=True)
    k.lathe('4a4f50', cx, cz, [(y, .3), (y + .35, .6), (y + .38, .5), (y + .25, .3)], 10, smooth=False)
    k.lathe('ff9a45', cx, cz, [(y + .3, .4), (y + .55, .22), (y + .85, .03)], 6, glow=True, smooth=False)
    for i in range(6):
        a = tau * i / 6 + .3
        k.push(cx + 2.7 * cos(a), y, cz + 2.7 * sin(a), pi / 2 - a)
        k.box(PALE, 0, 0, 0, 1.7, .38, .8, vary=.12)
        k.box(('e8dfc8', '5f97a8', 'd98a5a')[i % 3], 0, .38, 0, 1.6, .12, .72)
        k.box(PALE, 0, .3, .42, 1.7, .6, .12)
        k.pop()
    for i, (x, z, a, c) in enumerate(((33, 5, .3, 'd9a441'), (39, 10, -.2, '6d8f5a'), (45, 4, .15, 'c9c3b0'), (36, 15, .1, '3f7f96'))):
        k.push(x, level(x, z), z, a)
        arc = [(1.7 * cos(pi * j / 8), 1.75 * sin(pi * j / 8) ** .8) for j in range(9)]
        for q, (za, zb, s1, s2) in enumerate(((-2.2, -1.0, .55, 1), (-1.0, 1.0, 1, 1), (1.0, 2.2, 1, .7))):
            for (xa, ya), (xb, yb) in zip(arc, arc[1:]):
                k.quad(c, [(xa * s1, ya * s1 - .1, za), (xb * s1, yb * s1 - .1, za), (xb * s2, yb * s2 - .1, zb), (xa * s2, ya * s2 - .1, zb)], vary=.05)
        k.add('3a3c3c', [(xa * .7, ya * .7 - .1, 2.19) for xa, ya in arc], [tuple(range(9))])
        k.add(c, [(xa * .55, ya * .55 - .1, -2.2) for xa, ya in arc], [tuple(range(9))])
        k.beam('f4f2ea', (-.02, .2, 2.23), (-.02, 1.1, 2.23), .05, .03)
        k.pop()


def shore(k):
    for x, z, n, s, a in ((-8.5, -7, 8, 0, .12), (9.5, -4, 8, 3, -.15), (-30, -1, 7, 5, .3)):
        rack(k, x, z, n, s, a)
    guard(k, -14, level(-14, -26) - .1, -25)
    sunshades(k, [(-28, -22), (-22, -30), (-6, -31), (-1, -24), (30, -24), (34, -31)], level)
    # Surf warning flags.
    for i, x in enumerate((-4, 28)):
        z = -38
        y = level(x, z)
        k.tube('e9ecea', [(x, y - .8, z), (x, y + 3.6, z)], .035, 5)
        k.quad(('e8b83c', 'd9493a')[i], [(x, y + 2.7, z), (x + 1.3, y + 2.75, z + .15), (x + 1.3, y + 3.5, z + .15), (x, y + 3.55, z)])


def build():
    k = Kit('beach-yangyang-jukdo', 41)
    for part in (name_boards, hut, lesson, camp, shore):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
