"""Naksan beach entrance: pine grove, name arch, sloping path, swing deck and terrace steps to the sand.

python3 scripts/blender/gen_hero_beach_yangyang_naksan.py. +Z faces the beach road, -Z the sea.
"""
from math import cos, floor, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_sokcho import WHITE, bench, guard, lamp, sunshades
from gen_hero_donghae_mukho_lighthouse import Kit, noise
from gen_hero_sokcho_jungang_market import flat_text

WOOD, DARKWOOD, PALE, SEA = '9a7650', '6f5439', 'b8966a', '2b7f9e'
# Game ground every 10 m, x -40..40 and z -50..30, relative to the origin.
GROUND = (
    (-3.7, -3.6, -3.6, -3.6, -3.6, -3.7, -3.6, -3.6, -3.6),
    (-3.4, -3.4, -3.4, -3.4, -3.4, -3.4, -3.4, -3.4, -3.4),
    (-3.1, -3.1, -2.8, -1.8, -3.1, -3.2, -3.1, -3.1, -3.1),
    (-2.8, -2.9, -0.4, -0.9, -1.5, -2.7, -0.3, -2.2, -2.9),
    (-2.5, 0.3, 0.3, -0.3, -0.6, -0.4, -0.3, 0.5, -0.9),
    (0.0, 1.5, 1.2, 0.5, 0.0, 0.0, 0.0, 0.5, 1.4),
    (1.5, 1.5, 1.5, 1.3, 1.0, 0.8, 0.9, 1.2, 2.0),
    (1.5, 1.5, 1.6, 1.8, 1.8, 1.7, 1.8, 2.1, 2.6),
    (1.7, 1.5, 1.7, 2.2, 2.3, 2.4, 2.4, 2.5, 2.9),
)
DECK = .5


def terrain(grid, x0, z0, x, z):
    u, v = (x - x0) / 10, (z - z0) / 10
    i, j = max(0, min(len(grid[0]) - 2, floor(u))), max(0, min(len(grid) - 2, floor(v)))
    u, v = max(0, min(1, u - i)), max(0, min(1, v - j))
    return ((grid[j][i] * (1 - u) + grid[j][i + 1] * u) * (1 - v) + (grid[j + 1][i] * (1 - u) + grid[j + 1][i + 1] * u) * v)


def level(x, z):
    return terrain(GROUND, -40, -50, x, z)


def path(z):
    return DECK + .078 * z


def walk(k):
    """Paved slope from the road to the deck, kerbed and planted."""
    for i in range(16):
        z0, z1 = 1 + i * 1.5, 2.5 + i * 1.5
        for j in range(4):
            a = -4 + j * 2
            k.quad('b9b4a8' if (i + j) % 2 else 'cac5b8', [(a, path(z0), z0), (a, path(z1), z1), (a + 2, path(z1), z1), (a + 2, path(z0), z0)], vary=.05)
    for s in (-1, 1):
        for i in range(6):
            z0, z1 = 1 + i * 4, 5 + i * 4
            k.beam('8f8a7e', (s * 4.15, path(z0) - .3, z0), (s * 4.15, path(z1) - .3, z1), .3, .9)
        for i in range(5):
            z = 4 + i * 4.4
            if i % 2:
                lamp(k, s * 4.9, path(z) - .2, z, 3.6)
            for j in range(3):
                x, zz = s * (5 + .5 * noise(i, j)), z + 1 + j * .9
                k.lathe('4f6b38' if j % 2 else '6b8044', x, zz, [(path(zz) - .5, .5), (path(zz) + .2, .62), (path(zz) + .55, .2)], 6, smooth=False, vary=.15)


def arch(k):
    """Twin timber masts with a wave shaped name beam."""
    z = 21
    y = path(z)
    for s in (-1, 1):
        k.box('8f8a7e', s * 5.4, y - 2, z, 1.5, 2.5, 1.5)
        k.box(PALE, s * 5.4, y + .5, z, .55, 5.3, .55, vary=.08)
        k.box(WHITE, s * 5.4, y + 5.8, z, .75, .25, .75)
        for h in (1.2, 4.6):
            k.box('4a5358', s * 5.4, y + h, z, .62, .16, .62)
    n = 14
    wave = [(-5.1 + 10.2 * i / n, .22 * sin(i / n * 4 * pi)) for i in range(n + 1)]
    for (a, p), (b, q) in zip(wave, wave[1:]):
        k.add(SEA, [(a, y + 3.95 + p, z + .16), (b, y + 3.95 + q, z + .16), (b, y + 5.35 + q, z + .16), (a, y + 5.35 + p, z + .16),
                    (a, y + 3.95 + p, z - .16), (b, y + 3.95 + q, z - .16), (b, y + 5.35 + q, z - .16), (a, y + 5.35 + p, z - .16)],
              [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (4, 5, 1, 0)], vary=.02)
        for d in (.18, -.18):
            k.quad('e9f3f3', [(a, y + 3.95 + p, z + d), (b, y + 3.95 + q, z + d), (b, y + 4.12 + q, z + d), (a, y + 4.12 + p, z + d)], vary=0)
    for yaw in (0, pi):
        k.push(0, y, z, yaw)
        flat_text(k, '낙산해수욕장', 0, 4.2, .19, 1.0, 'fbf6e6', .13, glow=True)
        k.pop()


def deck(k):
    x0, x1, z0, z1 = -14, 20, -16, 1
    k.prism(DARKWOOD, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], -4, DECK, top=False, shade=lambda x, y, z: .6 if y < 0 else 1)
    for i in range(34):
        a = x0 + i
        for b, c in ((z0, -7.5), (-7.5, z1)):
            k.quad(WOOD, [(a, DECK, b), (a, DECK, c), (a + .96, DECK, c), (a + .96, DECK, b)], vary=.17)
    k.quad('5a4330', [(x0, DECK - .03, z0), (x0, DECK - .03, z1), (x1, DECK - .03, z1), (x1, DECK - .03, z0)])
    # Terrace steps to the sand in the middle, railings either side.
    for i in range(12):
        k.box(PALE if i % 2 else WOOD, 3, -4.6, z0 - .28 - i * .56, 18, 4.6 + DECK - .27 * (i + 1), .56, vary=.08)
    for a, b in ((x0, -6), (12, x1)):
        k.rail(PALE, [(a, DECK, z0 + .1), (b, DECK, z0 + .1)], 1.1, 2, rows=(1, .7, .4), t=.08)
    for x in (x0, x1):
        k.rail(PALE, [(x, DECK, z0 + .1), (x, DECK, z1)], 1.1, 2.4, rows=(1, .7, .4), t=.08)
    # Bench swings looking out to sea.
    for x in (-9.8, 15.8):
        k.push(x, DECK, -10.5)
        for s in (-1.6, 1.6):
            for d in (-.95, .95):
                k.beam(WHITE, (s, 0, d), (s, 2.6, 0), .13, .13)
            k.beam(WHITE, (s, .9, -.62), (s, .9, .62), .08, .08)
        k.beam(WHITE, (-1.85, 2.62, 0), (1.85, 2.62, 0), .16, .16)
        for s in (-1.05, 1.05):
            for d in (-.24, .26):
                k.beam('6c7579', (s, 2.55, 0), (s, .62, d), .03, .03, ends=False)
        for i in range(3):
            k.box(PALE, 0, .55, -.22 + i * .2, 2.2, .06, .17, vary=.1)
            k.box(PALE, 0, .72 + i * .17, .33, 2.2, .12, .05, bottom=True, vary=.1)
        k.pop()
    for x, z in ((-8, -4), (1, -13), (7, -13), (14, -3.5)):
        bench(k, x, DECK, z)
    for x in (-6.2, 12.2):
        lamp(k, x, DECK, z0 + .8, 4.2)


def grove(k):
    """Tall red pines on both sides of the path."""
    spots = ((-9, 6), (-13, 12), (-8.5, 15), (-17, 5), (-19, 14), (-24, 9), (-27, 17), (-22, 21), (-13, 21), (-19, -3),
             (9, 7), (13, 13), (8.5, 16.5), (18, 7), (20, 16), (26, 11), (14, 22), (25.5, 1))
    for i, (x, z) in enumerate(spots):
        h = 8.5 + 3 * abs(noise(i * 1.7, 3))
        y, a = level(x, z), i * 2.4
        tip = (x + .7 * cos(a), y + h * .8, z + .7 * sin(a))
        k.tube('8a5a42', [(x, y - .8, z), (x + .25 * cos(a), y + h * .45, z + .25 * sin(a)), tip], .17, 5, vary=.1)
        for j in range(4):
            t, r = a + j * 2.1, 2.0 - .28 * j
            cx, cy, cz = tip[0] + cos(t) * 1.15 * (j < 3), y + h * (.7 + .085 * j), tip[2] + sin(t) * 1.15 * (j < 3)
            k.lathe(('3c5735', '45613a', '385233')[(i + j) % 3], cx, cz, [(cy - .3, r * .35), (cy, r), (cy + .5, r * .75), (cy + .85, r * .2)], 7, caps=(True, True), start=t, smooth=False, vary=.13)


def shore(k):
    spots = [(-24 + 7 * i + 3 * (j % 2), -31 - j * 6 - .8 * (i % 2)) for j in range(3) for i in range(7)]
    sunshades(k, spots, level, (('e2694f', 'f4f2ea'), ('2b7f9e', 'f4f2ea'), ('eec04a', 'f4f2ea'), ('3f9a78', 'f4f2ea')))
    guard(k, 21.5, level(21.5, -25) - .1, -25)


def build():
    k = Kit('beach-yangyang-naksan', 37)
    for part in (walk, arch, deck, grove, shore):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
