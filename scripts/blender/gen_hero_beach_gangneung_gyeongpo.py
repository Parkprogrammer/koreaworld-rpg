"""Gyeongpo beach: the paved square before the sand, swing benches, letters and watch tower.

python3 scripts/blender/gen_hero_beach_gangneung_gyeongpo.py. +Z faces the sea.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_samcheok_maengbang import lounger, parasol
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit, noise
from gen_hero_fport_gangneung_jumunjin import panes, text

WOOD, PALE, WHITE = '94714b', 'b8966a', 'f0f0ea'
PROFILE = [(-60, 1.9), (-30, 1.0), (-15, .55), (0, .1), (15, -.2), (30, -1.1), (45, -2.2), (60, -4)]


def ground(z):
    for (a, h), (b, q) in zip(PROFILE, PROFILE[1:]):
        if z <= b:
            return h + (q - h) * max(0, z - a) / (b - a)
    return PROFILE[-1][1]


def sand(x, z):
    """Terrain sampled across the parasol rows, relative to the origin."""
    rows = {22: (-.8, -.9, -1.4, -.2), 30: (-1.0, -1.0, -2.3, -2.2)}
    i = min(2, max(0, int((x + 15) // 15)))
    u, v = (x + 15) / 15 - i, (z - 22) / 8
    a, b = (r[i] + (r[i + 1] - r[i]) * u for r in rows.values())
    return a + (b - a) * v


def square(k):
    """Fan of paving around a compass of darker stone, stepping down to the sand."""
    y = .95
    rim = [(24 * cos(pi * i / 24), 13 * sin(pi * i / 24)) for i in range(25)]
    plan = [(24, -22)] + rim + [(-24, -22)]
    k.prism('8f8b82', plan, -4, y - .02)
    rings = [0, 3, 6, 9.5, 13, 17, 21, 24]
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(24):
            a, b = pi * i / 24, pi * (i + 1) / 24
            q = [(r1 * cos(a), y, r1 * 13 / 24 * sin(a)), (r0 * cos(a), y, r0 * 13 / 24 * sin(a)), (r0 * cos(b), y, r0 * 13 / 24 * sin(b)), (r1 * cos(b), y, r1 * 13 / 24 * sin(b))]
            c = 'cbbfa6' if (i + rings.index(r0)) % 2 else 'b7a88d'
            k.quad('77818a' if r0 in (6, 17) else c, q, vary=.06)
    for i in range(16):
        for j in range(7):
            k.quad(('c3b69c', 'b1a288', '8c9296')[(i + 2 * j) % 5 // 2], [(-24 + i * 3, y, -22 + j * 22 / 7), (-24 + i * 3, y, -22 + (j + 1) * 22 / 7), (-21 + i * 3, y, -22 + (j + 1) * 22 / 7), (-21 + i * 3, y, -22 + j * 22 / 7)], vary=.06)
    # Curved terrace steps, also used as seats.
    for s in range(3):
        a0 = 24 + s * .9
        ring = lambda e: [((a0 + e) * cos(pi * i / 24), (13 + s * .9 + e) * sin(pi * i / 24)) for i in range(25)]
        inner, outer = ring(0), ring(.9)
        top = y - .36 * (s + 1)
        for p, q, u, v in zip(inner, inner[1:], outer, outer[1:]):
            k.quad('d2c7b0', [(u[0], top, u[1]), (p[0], top, p[1]), (q[0], top, q[1]), (v[0], top, v[1])], vary=.07)
            k.quad('a89c86', [(u[0], top - .36, u[1]), (u[0], top, u[1]), (v[0], top, v[1]), (v[0], top - .36, v[1])], vary=.05)
    for s in (-1, 1):
        for i in range(4):
            x = s * 21.5
            z = -20 + i * 6
            k.box('9b9486', x, y, z, 2.6, .5, 1.3)
            k.box(PALE, x, y + .5, z, 2.7, .1, .6, bottom=True)
    for s in (-1, 1):
        k.tube('4f5a60', [(s * 22.6, y, 1.5), (s * 22.6, y + 5.6, 1.5), (s * 21.4, y + 6.1, 1.5)], .1, 6)
        k.box('fff0cc', s * 21.1, y + 6.02, 1.5, .9, .1, .36, glow=True, bottom=True)


def letters(k):
    """Standing white letters on a stone plinth, read from the square with the sea behind."""
    k.push(0, .95, 3.6, pi)
    k.box('8b9196', 0, 0, 0, 10.6, .5, 1.5)
    for d, c in ((-.18, 'b9c4c8'), (.18, WHITE)):
        text(k, '경포해변', 0, .55, d, 2.1, c, weight=.17)
    for i in range(8):  # Tie bars give the flat strokes their depth
        x = -4.35 + i * 1.24
        k.box('c8d0d2', x, .5, 0, .14, .28, .34)
    k.box('fff0cc', 0, .5, .62, 9.6, .07, .12, glow=True)
    k.pop()


def boardwalk(k):
    """Deck along the edge of the pines, with swing benches facing the waves."""
    for s in (-1, 1):
        for i in range(34):
            x = s * (24.2 + i * .9)
            z = -9 - .0025 * (abs(x) - 24) ** 2
            k.quad(WOOD, [(x - .43, .98, z - 1.8), (x - .43, .98, z + 1.8), (x + .43, .98, z + 1.8), (x + .43, .98, z - 1.8)], vary=.17)
        for e in (-1.8, 1.8):
            for i in range(5):
                x0, x1 = 23.8 + i * 6.2, 23.8 + (i + 1) * 6.2
                z0, z1 = -9 - .0025 * (x0 - 24) ** 2 + e, -9 - .0025 * (x1 - 24) ** 2 + e
                k.quad('6b5236', [(s * x0, -.9, z0), (s * x1, -.9, z1), (s * x1, .98, z1), (s * x0, .98, z0)])
        for i in range(3):
            swing(k, s * (29 + i * 9), -6.4 - i * .9, i + (s > 0) * 3)


def swing(k, x, z, seed):
    k.push(x, 0, z)
    for s in (-1.35, 1.35):
        for d in (-1.0, 1.0):
            k.beam(WHITE, (s, -.8, d), (s, 2.65, 0), .11, .11, ends=False)
        k.beam(WHITE, (s, .75, -.55), (s, .75, .55), .08, .08, ends=False)
    k.beam(WHITE, (-1.6, 2.65, 0), (1.6, 2.65, 0), .13, .13)
    k.quad('3f8fb5' if seed % 2 else 'e8b43c', [(-1.55, 2.62, 1.0), (1.55, 2.62, 1.0), (1.55, 2.95, 0), (-1.55, 2.95, 0)])
    k.quad('3f8fb5' if seed % 2 else 'e8b43c', [(-1.55, 2.62, -1.0), (1.55, 2.62, -1.0), (1.55, 2.95, 0), (-1.55, 2.95, 0)])
    for j in range(4):
        k.box(PALE, 0, .88, -.22 + j * .15, 2.1, .04, .12, bottom=True)
    for j in range(3):
        k.beam(PALE, (-1.05, 1.08 + j * .17, -.33 - j * .05), (1.05, 1.08 + j * .17, -.33 - j * .05), .04, .12)
    for s in (-1.05, 1.05):
        k.beam('8b9398', (s, .9, .2), (s, 2.6, 0), .025, .025, ends=False)
        k.beam('8b9398', (s, 1.4, -.4), (s, 2.6, 0), .025, .025, ends=False)
    k.pop()


def tower(k):
    """Rescue watch tower on the sand: a cabin on splayed legs under a hipped roof."""
    k.push(-21, ground(27), 27)
    legs = [(-1.4, -1.4), (1.4, -1.4), (1.4, 1.4), (-1.4, 1.4)]
    for x, z in legs:
        k.beam(WHITE, (x * 1.35, -1.5, z * 1.35), (x, 4.0, z), .22, .22, ends=False)
    for a, b in zip(legs, legs[1:] + legs[:1]):
        k.beam(STEEL, (a[0] * 1.3, .4, a[1] * 1.3), (b[0] * 1.03, 3.7, b[1] * 1.03), .08, .08, ends=False)
        k.beam(STEEL, (b[0] * 1.3, .4, b[1] * 1.3), (a[0] * 1.03, 3.7, a[1] * 1.03), .08, .08, ends=False)
    k.box('9aa4a8', 0, 3.95, 0, 4.8, .18, 4.6, bottom=True)
    k.box('d8452f', 0, 4.13, -.2, 3.0, .95, 2.9)
    k.box(GLASS, 0, 5.08, -.2, 2.86, 1.2, 2.76)
    for x in (-1.45, 0, 1.45):
        for z in (-1.6, 1.2):
            k.box(WHITE, x, 5.05, z, .12, 1.25, .12)
    k.box(WHITE, 0, 6.28, -.2, 4.3, .16, 4.2, bottom=True)
    k.box('d8452f', 0, 6.44, -.2, 4.1, .85, 4.0, top=.2)
    k.rail(WHITE, [(-2.3, 4.13, -2.2), (-2.3, 4.13, 2.2), (2.3, 4.13, 2.2), (2.3, 4.13, -2.2)], 1.05, 1.5, rows=(1, .5))
    k.box('ffe2ae', 0, 6.18, 1.5, .9, .1, .2, glow=True, bottom=True)
    for i in range(9):
        k.beam(WOOD, (-.5, .1 + i * .45, -4.1 + i * .22), (.5, .1 + i * .45, -4.1 + i * .22), .22, .06)
    for s in (-.55, .55):
        k.beam(WHITE, (s, -.4, -4.3), (s, 4.1, -2.1), .09, .16, ends=False)
    k.tube(STEEL, [(1.5, 6.4, 1.2), (1.5, 9.2, 1.2)], .05, 5)
    k.quad('e8b43a', [(1.5, 9.1, 1.2), (1.5, 8.2, 1.2), (2.9, 8.3, 1.3), (2.9, 9.0, 1.3)])
    k.pop()


def service(k):
    """Low changing and shower building at the back edge of the square."""
    k.push(-31, 1.2, -19)
    k.box('8d877b', 0, -4, 0, 13, 4.1, 7.6)
    k.box('ece8dd', 0, .1, -.4, 11.6, 3.2, 5.6)
    panes(k, -5.2, -.6, 1.9, 2.8, 2.44, .95, lit=2)
    panes(k, .9, 5.2, .15, 2.7, 2.44, 1.05, lit=3, sill=False)
    for i in range(24):
        k.beam(PALE, (-6.2 + i * .54, 3.42, -3.6), (-6.2 + i * .54, 3.42, 3.7), .3, .1, ends=i in (0, 23), vary=.12)
    k.box('dfe3df', 0, 3.48, -.2, 12.7, .2, 7.2, bottom=True)
    for x in (-6, -2, 2, 6):
        k.box(PALE, x, 0, 3.4, .18, 3.35, .18)
    k.pop()


def beach(k):
    colors = (('e2522f', 'f6f1e2'), ('2e86b4', 'f6f1e2'), ('f0b93a', 'f6f1e2'))
    for row, z in enumerate((22.5, 28)):
        for i in range(8):
            x = -12 + i * 6.2 + row * 1.8
            k.push(0, sand(x, z) + .1, 0)
            parasol(k, x, z, colors[(i + row) % 3], .1 * (-1) ** i)
            if i % 2 == row:
                for s in (-1, 1):
                    lounger(k, x + s * .85, z + .3, 'ece7da' if s > 0 else colors[(i + row) % 3][0])
            k.pop()
    for i in range(12):
        x = -46 + i * 8.4 + noise(i, 2)
        z = -17 - 4 * abs(noise(i * 1.7)) - (3 if i % 2 else 0)
        if abs(x) > 26 and not -39 < x < -24:
            k.pine(x, ground(z) - .1, z, 8.5 + i % 4, i, .08)


def build():
    k = Kit('beach-gangneung-gyeongpo', 71)
    for part in (square, letters, boardwalk, tower, service, beach):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
