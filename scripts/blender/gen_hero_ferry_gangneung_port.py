"""Gangneung port passenger terminal on the outer pier with the Ulleung ferry at its berth.

python3 scripts/blender/gen_hero_ferry_gangneung_port.py
+Z faces the harbour basin (south). Terminal plan from the map footprint; elevations are estimates.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_ferry_donghae_mukho import ferry
from gen_hero_fport_gangneung_jumunjin import panes, text

WHITE, NAVY, SAND, DARK = 'ebeeec', '23598a', 'cdb893', '35424b'
QUAY = 41.2


def terminal(k):
    k.push(0, 0, 0, -.05)
    w, d = 39.5, 11.2
    k.box('918f88', 0, -5, .6, w + 6, 5.45, d + 8)
    for i in range(23):
        for j in range(2):
            k.quad('b4b1a7' if (i + j) % 2 else 'a5a299', [(-22.7 + i * 1.98, .47, 5.7 + j * 2.2), (-22.7 + i * 1.98, .47, 7.9 + j * 2.2), (-20.72 + i * 1.98, .47, 7.9 + j * 2.2), (-20.72 + i * 1.98, .47, 5.7 + j * 2.2)], vary=.05)
    k.steps('b4b1a7', (0, -.5, 11.8), (0, .45, 10.1), 14, 4, skirt=1)
    k.box(WHITE, 0, .45, 0, w, 8.4, d)
    k.box(SAND, -14.4, .45, .1, 10.9, 8.9, d + .5)  # Stone clad stair tower at the west end
    for y in (4.3, 8.3):
        k.box(NAVY, 5.5, y, 0, w - 10.6, .36, d + .24, bottom=True)
    # Ground floor waiting room opens to the quay, offices above.
    panes(k, -8.6, -2.6, .6, 3.8, 5.66, 1.5, lit=3, sill=False)
    panes(k, 5.4, 19.2, .6, 3.8, 5.66, 1.55, lit=3, seed=1, sill=False)
    panes(k, -8.6, 19.2, 5.3, 7.6, 5.66, 1.75, lit=5, seed=2)
    panes(k, -18.6, -16.0, 1.0, 8.4, 5.98, 1.3, lit=2)
    k.push(0, 0, 0, pi)
    panes(k, -19, 8, 5.3, 7.6, 5.66, 2.25, lit=4)
    panes(k, -19, 8, 1.2, 3.6, 5.66, 2.7, lit=5, seed=2)
    k.pop()
    for s in (-1, 1):
        k.push(s * w / 2, 0, 0, s * pi / 2)
        if s > 0:
            panes(k, -4.4, 4.4, 5.3, 7.6, .06, 2.2, lit=2)
            panes(k, -4.4, 4.4, 1.0, 3.7, .06, 2.2, lit=3)
        k.pop()
    # Entrance bay, canopy and name.
    k.box(DARK, 1.4, .45, 6.0, 7.2, 3.7, .9)
    panes(k, -1.9, 4.7, .6, 3.7, 6.5, 1.65, lit=2, sill=False)
    k.box(WHITE, 5, 4.0, 7.9, 28, .32, 4.6, bottom=True)
    k.box(NAVY, 5, 3.96, 10.2, 28.1, .42, .12, bottom=True)
    for i in range(6):
        x = -8 + i * 5.2
        k.tube(STEEL, [(x, .45, 9.6), (x, 4.0, 9.6)], .1, 7)
    k.box('fff0cc', 5, 3.92, 8.2, 24, .06, .25, glow=True, bottom=True)
    # A roof that lifts toward the sea like a sail, on slim raking props.
    n = 20

    def lift(x):
        t = (x + 21.5) / 43
        return 9.3 + 2.9 * t * t
    for i in range(n):
        a, b = -21.5 + 43 * i / n, -21.5 + 43 * (i + 1) / n
        ya, yb = lift(a), lift(b)
        c = 'e4e9ea' if i % 2 else 'd2dadd'
        k.quad(c, [(a, ya, -7.4), (a, ya, 7.6), (b, yb, 7.6), (b, yb, -7.4)], vary=.02)
        k.quad('b4bcbf', [(a, ya - .4, -7.4), (a, ya - .4, 7.6), (b, yb - .4, 7.6), (b, yb - .4, -7.4)], shade=lambda *_: .65)
        for z in (-7.4, 7.6):
            k.quad(NAVY, [(a, ya - .42, z), (b, yb - .42, z), (b, yb + .06, z), (a, ya + .06, z)])
        k.beam('b9c2c5', (a, ya + .04, -7.3), (a, ya + .04, 7.5), .07, .08, ends=False)
        if i % 3 == 0 and a > -8:
            for z in (-5.2, 5.2):
                k.beam(STEEL, (a, 8.7, z), (a, ya - .3, z * 1.2), .16, .16, ends=False)
    for x in (-21.5, 21.5):
        k.quad(NAVY, [(x, lift(x) - .42, -7.4), (x, lift(x) + .06, -7.4), (x, lift(x) + .06, 7.6), (x, lift(x) - .42, 7.6)])
    k.box(DARK, 11.6, 8.8, 5.9, 13.2, 1.3, .14)
    text(k, '강릉항 여객터미널', 11.6, 8.92, 6.0, 1.05, 'eaf6ff', glow=True, weight=.14)
    for x in (-17, -10.5, 12, 18):
        k.box('8b867b', x, .45, 8.6, 2.4, .5, 1.0)
        for e in (-.6, .6):
            k.box('4c6f40', x + e, .9, 8.6, 1.0, .7, .8, top=.65, vary=.15)
    k.pop()


def quay(k):
    """Boarding strip, bollards, fenders and the covered walk to the berth."""
    k.box('97948b', -2, -6, QUAY - 4, 92, 6.2, 8.4, shade=lambda x, y, z: .62 if y < -1.5 else .96)
    for i in range(18):
        for j in range(2):
            k.quad('a19e95', [(-47.8 + i * 5.1, .23, QUAY - 8 + j * 3.6), (-47.8 + i * 5.1, .23, QUAY - 4.5 + j * 3.6), (-42.8 + i * 5.1, .23, QUAY - 4.5 + j * 3.6), (-42.8 + i * 5.1, .23, QUAY - 8 + j * 3.6)], vary=.1)
        k.box('d1a336' if i % 2 else 'd9d7cc', -45.4 + i * 5.1, .2, QUAY - .1, 5.0, .3, .5)
        if i % 2:
            k.lathe('2f3437', -45.4 + i * 5.1, QUAY + .35, [(-3.2, .5), (-.3, .5)], 7, sz=.5)
        if i % 3 == 0:
            k.lathe('3b4348', -43 + i * 5.1, QUAY - 1.4, [(.2, .28), (.7, .2), (.75, .38), (.95, .34)], 8, smooth=False)
    z0, z1 = 12.6, QUAY - 7
    n = 7
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        for s in (-1.5, 1.5):
            k.box(WHITE, -5 + s, -1, z, .14, 3.9, .14)
        k.beam(WHITE, (-6.5, 2.85, z), (-3.5, 2.85, z), .12, .16)
        if i < n:
            e = z0 + (z1 - z0) * (i + 1) / n
            k.quad('8fb3c4' if i % 2 else 'a5c4d1', [(-7, 2.95, z), (-7, 2.95, e), (-5, 3.35, e), (-5, 3.35, z)])
            k.quad('8fb3c4' if i % 2 else 'a5c4d1', [(-5, 3.35, z), (-5, 3.35, e), (-3, 2.95, e), (-3, 2.95, z)])
            k.box('fff0cc', -5, 3.0, (z + e) / 2, .12, .06, 1.4, glow=True, bottom=True)
    k.box('a7a49b', -5, -1.5, (z0 + z1) / 2, 4.2, 1.72, z1 - z0 + 1)
    k.box('9a978e', 6, -.6, QUAY - 1.6, 4, 1.65, 3)  # Boarding step under the gangway
    for x in (-36, -14, 26, 40):
        k.tube('55626a', [(x, .2, QUAY - 6.6), (x, 7, QUAY - 6.6), (x, 7.5, QUAY - 5.4)], .1, 6)
        k.box('fff0cc', x, 7.42, QUAY - 5.1, .4, .12, 1.0, glow=True, bottom=True)


def berth(k):
    k.push(53, 1, QUAY - 24.4, pi)
    ferry(k)
    k.pop()


def build():
    k = Kit('ferry-gangneung-port', 39)
    for part in (terminal, quay, berth):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
