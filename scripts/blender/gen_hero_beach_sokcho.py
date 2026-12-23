"""Sokcho beach entrance: paved plaza with the direction compass, initial letters, sea frame,
white stair to the sky and dolphins. python3 scripts/blender/gen_hero_beach_sokcho.py

+Z faces the beach road, -Z the sea. y = 0 is the plaza level at the origin.
lamp, bench, sunshades, guard and photo_frame are shared by the Yangyang beach generators.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_beach_samcheok_maengbang import ground, guard_tower, parasol
from gen_hero_donghae_mukho_lighthouse import STEEL, Kit
from gen_hero_sokcho_jungang_market import STROKES, flat_text

WHITE, STONE, SEA, CORAL = 'f1f2ee', 'c2beb3', '2f86b5', 'e2694f'
SETS = (('2f86b5', 'f4f2ea'), ('e2694f', 'f4f2ea'), ('eec04a', 'f4f2ea'))


def lamp(k, x, y, z, h=4.6, color='4a5358'):
    k.lathe(color, x, z, [(y - .6, .16), (y + .5, .13), (y + .55, .07), (y + h, .05)], 6, caps=(False, False))
    k.beam(color, (x, y + h, z), (x, y + h + .1, z - 1.1), .08, .1)
    k.box('ffe6b8', x, y + h - .02, z - .85, .2, .07, .5, glow=True, bottom=True)
    k.box(color, x, y + h + .05, z - .85, .28, .09, .6)


def bench(k, x, y, z, yaw=0, wood='9a7650'):
    k.push(x, y, z, yaw)
    for s in (-.75, .75):
        k.box('8d8f8c', s, 0, 0, .16, .4, .5)
    for i in range(3):
        k.box(wood, 0, .4, -.18 + i * .18, 2.1, .07, .15, vary=.1)
    k.pop()


def sunshades(k, spots, level, sets=SETS):
    """Sunshades with towels on the sand; level(x, z) is the sand height."""
    for i, (x, z) in enumerate(spots):
        k.push(x, level(x, z) + .15, z, i * 1.3)
        c = sets[i % len(sets)]
        parasol(k, 0, 0, c, .1 if i % 2 else -.14)
        for s in (-1, 1):
            k.quad(c[0] if s > 0 else 'efe9da', [(s * .75 - .38, -.02, -.9), (s * .75 - .38, -.02, .95), (s * .75 + .38, -.02, .95), (s * .75 + .38, -.02, -.9)], vary=.05)
        k.pop()


def guard(k, x, y, z, yaw=pi):
    """The timber lifeguard tower, moved so that its foot stands at x, y, z."""
    k.push(x, y, z, yaw)
    k.push(18, -ground(-18, 17), -17)
    guard_tower(k)
    k.pop()
    k.pop()


def photo_frame(k, x, y, z, text, yaw=0, w=5.4, h=3.9, color=WHITE, ink=SEA):
    """Big picture frame that holds the horizon."""
    k.push(x, y, z, yaw)
    t = .46
    k.box('a9a69c', 0, -.5, 0, w + 1.6, .72, 1.5)
    for s in (-1, 1):
        k.box(color, s * (w - t) / 2, .22, 0, t, h, .42)
        k.quad('d3d8d6', [(s * (w / 2 - t - .06), .9, .215), (s * (w / 2 - t), .9, .215), (s * (w / 2 - t), h - .3, .215), (s * (w / 2 - t - .06), h - .3, .215)])
    k.box(color, 0, .22, 0, w - 2 * t, .8, .42)
    k.box(color, 0, .22 + h - t, 0, w - 2 * t, t, .42, bottom=True)
    flat_text(k, text, 0, .36, .22, .54, ink, .14)
    k.pop()


def level(x, z):
    """Sand below the plaza edge, relative to the plaza."""
    return -2.35 - .017 * max(0, -24 - z) + .012 * (x if x > 0 else 0)


def plaza(k):
    x0, x1, z0, z1 = -29, 21, -14, 10
    k.prism('a8a498', [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], -3.4, .12, top=False)
    n, m = 14, 7
    for i in range(n):
        for j in range(m):
            a, b, c, d = (x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * j / m, z0 + (z1 - z0) * (j + 1) / m)
            k.quad(('c9c4b7', 'b9b5aa', 'c2beb3')[(i + 2 * j) % 3], [(a, .12, c), (a, .12, d), (b, .12, d), (b, .12, c)], vary=.05)
    # Landward steps, part buried where the pavement meets them; seaward terrace steps to the sand.
    for i in range(5):
        k.box(STONE, (x0 + x1) / 2, -2.6, z1 + .2 + i * .42, x1 - x0, 2.5 - i * .24, .42, vary=.05)
    for i in range(10):
        k.box(STONE if i % 2 else 'cfcabd', (x0 + x1) / 2 + 1, -3.6, z0 - .25 - i * .5, x1 - x0 - 6, 3.48 - i * .235, .5, vary=.05)
    # Timber walk on the seaward edge.
    for i in range(25):
        a = x0 + i * 2
        k.quad('9a7650', [(a, .15, z0), (a, .15, z0 + 3), (a + 1.94, .15, z0 + 3), (a + 1.94, .15, z0)], vary=.16)
    for a, b in ((x0, x0 + 3.6), (x1 - 1.6, x1)):
        k.rail('e8ebe8', [(a, .15, z0 + .1), (b, .15, z0 + .1)], 1.1, 1.8, rows=(1, .55))
    for x in (x0, x1):
        k.rail('e8ebe8', [(x, .12, z0 + .1), (x, .12, z1)], 1.1, 3, rows=(1, .55))


def compass(k):
    """Rose set in the paving with arms toward far cities."""
    cx, cz, y = -4, -1.2, .14

    def ring(r0, r1, c, up=0, n=28):
        for i in range(n):
            a, b = tau * i / n, tau * (i + 1) / n
            k.quad(c if i % 7 else 'eec04a', [(cx + r0 * cos(a), y + up, cz + r0 * sin(a)), (cx + r0 * cos(b), y + up, cz + r0 * sin(b)),
                                             (cx + r1 * cos(b), y + up, cz + r1 * sin(b)), (cx + r1 * cos(a), y + up, cz + r1 * sin(a))], vary=.04)
    ring(4.9, 5.4, '2b5f80')
    ring(0, 4.9, 'e7e3d7')
    ring(3.0, 3.18, '2b5f80', .012)
    north = pi / 2 + .911  # true north in this turned frame
    for i in range(16):
        a, r = north + tau * i / 16, (4.7 if i % 4 == 0 else 3.6 if i % 2 == 0 else 2.6)
        w = .62 if i % 4 == 0 else .42
        tip = (cx + r * cos(a), y + .03, cz - r * sin(a))
        for s, c in ((1, CORAL if i == 0 else '2b5f80'), (-1, 'f0b3a4' if i == 0 else '7fb2cc')):
            b = a + s * pi / 8
            k.add(c, [(cx, y + .05, cz), (cx + w * 1.6 * cos(b), y + .03, cz - w * 1.6 * sin(b)), tip], [(0, 1, 2)], vary=.03)
    for i in range(8):
        a = north + tau * (i + .5) / 8
        k.lathe('6f7f86', cx + 5.95 * cos(a), cz - 5.95 * sin(a), [(.1, .22), (.75, .16), (.8, .24)], 7)


def initials(k):
    """The two first consonants of the city name, standing over the sea."""
    k.push(-19.5, .12, -8, .12)
    k.lathe('d9d5c9', 0, 0, [(0, 3.7), (.28, 3.7), (.28, 3.4), (.5, 3.4)], 24, smooth=False, sz=.42)
    for j, cx, c in (('ㅅ', -1.75, SEA), ('ㅊ', 1.75, CORAL)):
        for a, b, u, v in STROKES[j]:
            k.beam(c, (cx + (a - .5) * 3.1, .5 + (1 - b) * 3.3, 0), (cx + (u - .5) * 3.1, .5 + (1 - v) * 3.3, 0), .62, .5,
                   shade=lambda x, y, z: .74 + .1 * y)
    k.pop()


def sky_stair(k):
    """White steps that climb out over the sand and stop at the sky."""
    k.push(11.5, .12, -9.5, pi)
    n = 12
    for i in range(n):
        k.box(WHITE, 0, .24 * (i + 1) - .1, -3 + i * .36, 1.9, .1, .4, bottom=True, vary=.02)
    top = .24 * n
    k.box(WHITE, 0, top - .1, 2.1, 1.9, .12, 1.7, bottom=True)
    for s in (-1, 1):
        k.beam('dfe5e6', (s * .95, .02, -3.1), (s * .95, top - .12, 1.3), .1, .26)
        k.beam('dfe5e6', (s * .95, 1.05, -3.1), (s * .95, top + .95, 1.25), .07, .07)
        k.beam('dfe5e6', (s * .95, top + .95, 1.25), (s * .95, top + .95, 2.95), .07, .07)
        for i in range(0, n, 2):
            k.box('dfe5e6', s * .95, .24 * (i + 1), -3 + i * .36, .05, .92, .05)
        for z in (1.3, 2.9):
            k.box('cfd6d8', s * .95, 0, z, .14, top + 1.0, .14)
    k.beam('dfe5e6', (-.95, top + .95, 2.9), (.95, top + .95, 2.9), .07, .07)
    k.pop()


def dolphin(k, x, y, z, yaw, size=1, color='5b8ba6'):
    """Leaping dolphin lofted along an arc, paler underneath."""
    k.push(x, y, z, yaw)
    spine = [(-1.5, .55, .05), (-1.25, .98, .17), (-.75, 1.5, .34), (-.1, 1.8, .45), (.55, 1.72, .43), (1.05, 1.38, .31), (1.3, 1.08, .14), (1.52, .82, .07)]
    pts, n = [], 8
    for i, (a, b, r) in enumerate(spine):
        p, q = spine[max(0, i - 1)], spine[min(len(spine) - 1, i + 1)]
        dx, dy = q[0] - p[0], q[1] - p[1]
        m = (dx * dx + dy * dy) ** .5
        nx, ny = -dy / m, dx / m
        for j in range(n):
            t = tau * j / n
            pts.append(((a + nx * r * cos(t)) * size, (b + ny * r * cos(t)) * size, r * .82 * sin(t) * size))
    for i in range(len(spine) - 1):
        for j in range(n):
            v = (i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)
            k.add('dfe6e6' if j in (3, 4) else color, [pts[q] for q in v], [(0, 1, 2, 3)], smooth=True, vary=.02)
    f = [[(a * size, b * size, c * size) for a, b, c in t] for t in (
        [(-.2, 2.2, 0), (.35, 2.1, 0), (-.35, 2.68, 0)],
        [(-1.42, .6, 0), (-1.75, .2, .55), (-1.35, .3, .12)], [(-1.42, .6, 0), (-1.75, .2, -.55), (-1.35, .3, -.12)],
        [(.55, 1.5, .33), (.2, 1.42, .36), (.1, .95, .8)], [(.55, 1.5, -.33), (.2, 1.42, -.36), (.1, .95, -.8)])]
    for t in f:
        k.add(color, t, [(0, 1, 2)], vary=.02)
    k.pop()


def dolphins(k):
    x, z = 14.5, 2.2
    k.lathe('b9b5aa', x, z, [(.1, 2.5), (.5, 2.5), (.5, 2.25)], 20, smooth=False)
    for i in range(3):
        r = 2.1 - i * .55
        k.lathe(('3f93b8', '66adc8', 'e6f0f0')[i], x + .1 * i, z, [(.5 + i * .16, r), (.72 + i * .2, r * .8), (.66 + i * .2, r * .45)], 14, caps=(False, True), vary=.05)
    dolphin(k, x - .1, .55, z + .45, .15)
    dolphin(k, x + .4, .4, z - .65, -.25, .78, '6f9db4')


def shore(k):
    photo_frame(k, 1.5, .12, -11.2, '속초해수욕장')
    sunshades(k, [(-24, -26), (-17.5, -29), (-11, -25.5), (-4, -30), (2, -26), (15, -29), (22, -26), (-20, -35), (-8, -35), (9, -36)], level)
    guard(k, 9, level(9, -26) - .1, -25)
    for x in (-24, -11, 5, 17):
        lamp(k, x, .12, 8.6)
    for x, z, a in ((-22, 1.5, .4), (-14, 5, 0), (6, 5.5, 0), (19, -4, pi / 2)):
        bench(k, x, .12, z, a)
    for i, (x, z) in enumerate(((-26.5, 5), (-25, -4), (18.6, 7.5))):
        k.lathe('a59f92', x, z, [(.1, 1.1), (.5, 1.1), (.5, .95)], 10, smooth=False)
        k.pine(x, .3, z, 6.2 + i % 2, i + 2, .14)


def build():
    k = Kit('beach-sokcho', 23)
    for part in (plaza, compass, initials, sky_stair, dolphins, shore):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
