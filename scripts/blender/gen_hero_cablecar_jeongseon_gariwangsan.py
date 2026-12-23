"""Gariwangsan cable car, Sukam station: gondola terminal, the first towers of the line and the bent visitor hall.

python3 scripts/blender/gen_hero_cablecar_jeongseon_gariwangsan.py. Metres, +Y up, +Z toward the arrival side,
the rope climbs toward -Z. Plans follow the regional footprints; facades and towers are estimates.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import STROKES, letters, on_wall, pane
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit

STROKES['ㅋ'] = [(.1, .15, .85, .15), (.85, .15, .7, .92), (.12, .5, .8, .5)]
STROKES['ㅡ'] = [(0, .5, 1, .5)]
SHELL, BAND, DARK, CONCRETE, PAVE, FRAME = 'dfe3e2', '2f6f7c', '3c464b', 'aaa79d', 'aeaaa0', 'c9ced0'
DOCK, GAUGE, ROPE = 5.2, 3.4, 10.4
TOWERS = [(-46, 5.1, 9.5), (-104, 17.1, 13), (-170, 39.6, 14)]  # z, terrain height, mast


def rope_y(z):
    pts = [(-14, ROPE)] + [(a, g + h) for a, g, h in TOWERS] + [(-200, 67)]
    if z >= pts[0][0]:
        return ROPE
    for (a, p), (b, q) in zip(pts, pts[1:]):
        if z >= b:
            t = (a - z) / (a - b)
            return p + (q - p) * t - 4 * t * (1 - t) * (a - b) * .014
    return pts[-1][1]


def cabin(k, x, z, yaw=0):
    """Eight seat cabin hanging from the haul rope."""
    y = rope_y(z)
    k.push(x, y - 4.35, z, yaw)
    k.box(DARK, 0, 0, 0, 1.7, .16, 1.75, bottom=True)
    for a, b, h0, h1, c, g in ((.98, 1.05, .16, .85, SHELL, False), (1.05, 1.0, .85, 2.0, GLASS, False), (1.0, .8, 2.0, 2.25, SHELL, False)):
        k.add(c, [(s * a, h0, t * a) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(s * b, h1, t * b) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
              [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], convex=True)
    for s in (-1, 1):
        for t in (-1, 1):
            k.beam(SHELL, (s * 1.05, .85, t * 1.05), (s, 2.02, t), .1, .1, ends=False)
        k.quad(BAND, [(s * 1.03, .4, -1), (s * 1.03, .4, 1), (s * 1.045, .62, 1.02), (s * 1.045, .62, -1.02)])
        k.beam(STEEL, (s * 1.12, .5, -.7), (s * 1.12, .5, .7), .1, .25, ends=False)
    k.beam(DARK, (0, 2.25, 0), (0, 4.0, .3), .12, .14)
    k.box(DARK, 0, 4.0, .1, .3, .4, 1.1, bottom=True)
    k.pop()


def terminal(k):
    # Ground floor on the mapped 24 x 36 m plan.
    k.box('918d83', 0, -6, .4, 24.4, 6.1, 36.6)
    pts = [(-12, 18.4), (12, 18.4), (12, -17.6), (-12, -17.6)]
    for n, (a, b) in enumerate(zip(pts, pts[1:] + pts[:1])):
        w = on_wall(k, a, b)
        k.quad(CONCRETE, [(-w / 2, .1, 0), (w / 2, .1, 0), (w / 2, DOCK, 0), (-w / 2, DOCK, 0)], shade=lambda x, y, z: .82 if y > 4 else 1)
        m = round(w / 4)
        if n != 2:
            for i in range(m):
                x = -w / 2 + w * (i + .5) / m
                door = n == 0 and i in (2, 3)
                pane(k, x, .2 if door else .9, 3.2, 3.5 if door else 2.6, lit=i % 3 == 2 or door, sill=not door, mull=3, frame='69757a')
        for i in range(m + 1):
            k.box('c4c1b7', -w / 2 + w * i / m, 0, .1, .45, DOCK, .3)
        k.pop()
    k.box('c4c1b7', 0, DOCK - .25, .4, 25.2, .45, 37.2, bottom=True)
    # Curved shell over the platform. Sections run front to back, wider and lower at the open rope end.
    zs = [18.6, 17.4, 13, 8, 3, -2, -7, -12, -16, -18.6]
    n = 14

    def section(i):
        z = zs[i]
        t = (18.6 - z) / 37.2
        h = 9.2 + 1.3 * sin(pi * t) - (1.6 if i in (0, len(zs) - 1) else 0)
        return [(12.5 * cos(pi * j / n) * (1.02 if 0 < j < n else 1), DOCK + .4 + h * sin(pi * j / n) ** .62, z) for j in range(n + 1)]
    rings = [section(i) for i in range(len(zs))]
    for i, (p, q) in enumerate(zip(rings, rings[1:])):
        for j in range(n):
            side = j in (0, 1, n - 2, n - 1)
            glazed = j in (1, n - 2) and 0 < i < len(zs) - 2
            if j in (0, n - 1) and 0 < i < len(zs) - 2:
                continue  # open to the air above the parapet
            lit = glazed and i % 3 == 1
            color = 'ffd89a' if lit else GLASS if glazed else BAND if j in (2, n - 3) else SHELL if (i + (j // 3)) % 2 else 'd3d9d8'
            k.quad(color, [p[j], p[j + 1], q[j + 1], q[j]], glow=lit, vary=.04)
            if not side:
                k.quad('7f8688', [(x * .985, y - .22, z) for x, y, z in (q[j], q[j + 1], p[j + 1], p[j])], shade=lambda *_: .55)
        for a, b in zip(q, q[1:]):
            k.beam('b5bdbf', a, b, .16, .2, ends=False)
    # Front screen under the shell, mullioned, with the name above it.
    front = rings[0]
    for j in range(n):
        a, b = front[j], front[j + 1]
        k.quad('ffd89a' if j % 5 == 3 else GLASS, [(b[0], DOCK, 18.45), (a[0], DOCK, 18.45), (a[0], a[1], 18.45), (b[0], b[1], 18.45)], glow=j % 5 == 3)
        k.box(FRAME, a[0], DOCK, 18.52, .14, max(.2, a[1] - DOCK), .16)
    k.box(FRAME, 0, DOCK + 3.2, 18.55, 23.6, .16, .16, bottom=True)
    k.box(DARK, 0, DOCK + 3.9, 18.62, 17.2, 2.1, .2, bottom=True)
    letters(k, '가리왕산 케이블카', 0, DOCK + 4.2, 18.8, 1.42, 'f4f5f0', depth=.14, weight=.12)
    k.box('ffe2ae', 0, DOCK + 3.8, 18.86, 15, .07, .1, glow=True, bottom=True)
    # Entrance canopy.
    k.box(BAND, 0, 3.85, 20.4, 12, .34, 4.2, bottom=True)
    for x in (-5.4, 5.4):
        k.lathe(STEEL, x, 22, [(0, .13), (3.86, .13)], 8, caps=(False, False))
    k.box('ffe2ae', 0, 3.79, 20.6, 9, .06, .2, glow=True, bottom=True)
    # Platform edge, parapets and the drive machinery seen through the open end.
    for s in (-1, 1):
        k.rail(STEEL, [(s * 12.1, DOCK + .2, 17), (s * 12.1, DOCK + .2, -17.4)], 1.1, 2.3, rows=(1, .66, .33))
        k.beam('8c979b', (s * GAUGE, ROPE + .35, 9), (s * GAUGE, ROPE + .35, -21), .7, .55)
        for z in (6, -2, -10, -17):
            k.beam('8c979b', (s * GAUGE, ROPE + .5, z), (s * GAUGE, DOCK + 9, z), .2, .2, ends=False)
        k.box(DARK, s * 8, DOCK + .2, -14, 1.6, 2.4, 2.4)
    k.push(0, ROPE - .2, 8.6)
    k.lathe('d2a63c', 0, 0, [(0, 3.2), (.1, 3.45), (.3, 3.45), (.4, 3.2)], 20, caps=(True, True), smooth=False)
    k.lathe(DARK, 0, 0, [(.4, .7), (1.6, .7)], 10)
    k.pop()
    for i in range(9):
        k.quad('e3b33c', [(-GAUGE - 2.2 + (i % 2), DOCK + .23, -17 + i * 2.6), (-GAUGE - 2.2 + (i % 2), DOCK + .23, -15.6 + i * 2.6), (-GAUGE - 2.05 + (i % 2), DOCK + .23, -15.6 + i * 2.6), (-GAUGE - 2.05 + (i % 2), DOCK + .23, -17 + i * 2.6)])
    for x, z in ((-GAUGE, 5), (-GAUGE, -4), (GAUGE, 1), (GAUGE, -9)):
        cabin(k, x, z)


def towers(k):
    for z, g, h in TOWERS:
        top = g + h
        k.box(CONCRETE, 0, g - 5, z, 3.2, 5.7, 3.2)
        k.lathe('c3c9ca', 0, z, [(g + .6, 1.0), (g + h * .5, .82), (top + .9, .6)], 12, shade=lambda x, y, zz: 1)
        k.box('9aa3a6', 0, top + .75, z, GAUGE * 2 + 1.6, .55, .6, bottom=True)
        k.beam('9aa3a6', (-GAUGE - .2, top + 2.3, z), (GAUGE + .2, top + 2.3, z), .16, .16)
        for s in (-1, 1):
            x = s * GAUGE
            k.beam('9aa3a6', (x, top + .9, z), (x, top + 2.4, z), .18, .18)
            slope = (rope_y(z - 3) - rope_y(z + 3)) / 6
            k.beam(DARK, (x, top + .28 - 2.6 * slope, z + 2.6), (x, top + .28 + 2.6 * slope, z - 2.6), .18, .26)
            for i in range(6):  # sheaves
                d = -2.4 + i * .96
                k.push(x, top + .02 + d * slope, z - d)
                k.add('4a5357', [(.1, .24 * sin(tau * a / 8), .24 * cos(tau * a / 8)) for a in range(8)] + [(-.1, .24 * sin(tau * a / 8), .24 * cos(tau * a / 8)) for a in range(8)],
                      [tuple(range(8)), tuple(range(15, 7, -1))])
                k.pop()
            k.rail('8a9497', [(x + s * .75, top + 1.0, z + 2.6), (x + s * .75, top + 1.0, z - 2.6)], .8, 2.6, rows=(1,), t=.04)
            k.box('737d80', x + s * .55, top + .95, z, .5, .05, 5.4, bottom=True)
        for i in range(int(h / 1.2)):
            k.box('8a9497', 0, g + 1 + i * 1.2, z + 1.02 - .02 * i, .42, .05, .08)
        for x in (-.24, .24):
            k.beam('8a9497', (x, g + .7, z + 1.1), (x, top + .7, z + .78), .05, .05, ends=False)
    for s in (-1, 1):
        zs = [9, -14] + [-14 - 186 * i / 30 for i in range(1, 31)]
        k.tube('4a5357', [(s * GAUGE, rope_y(z), z) for z in zs], .035, 4)
    for x, z in ((-GAUGE, -30), (GAUGE, -72), (-GAUGE, -88), (GAUGE, -135), (-GAUGE, -150), (GAUGE, -188)):
        cabin(k, x, z)


HALL = [(38.5, 39.8), (38.8, 43.7), (77.8, 47.1), (90.5, 44.7), (90.6, 33.4), (102.6, 26.0), (97.0, 17.2), (81.4, 26.7), (69.0, 24.6), (68.9, 20.9), (46.3, 27.0), (30.5, 17.3), (22.4, 29.7)]


def hall(k):
    y0, top = 1.4, 10.4
    k.prism('918d83', HALL, -5, y0, top=False)
    k.prism('7d8587', HALL, top - .5, top - .4)
    pairs = list(zip(HALL, HALL[1:] + HALL[:1]))
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in pairs)
    for n, (a, b) in enumerate(pairs):
        if area > 0:
            a, b = b, a
        w = on_wall(k, a, b)
        k.quad('d8d5cb', [(-w / 2, y0, 0), (w / 2, y0, 0), (w / 2, top, 0), (-w / 2, top, 0)], vary=.02)
        m = max(1, round(w / 3.6))
        for i in range(m):
            x, ww = -w / 2 + w * (i + .5) / m, w / m - .5
            if ww > 1.2:
                pane(k, x, y0 + .3, ww, 3.1, lit=(i + n) % 4 == 1, mull=2, frame='69757a', sill=False)
                pane(k, x, y0 + 4.6, ww, 2.6, lit=(i * 2 + n) % 5 == 2, mull=2, frame='69757a')
        for y, h, c, d in ((y0 + 3.55, .85, '8a6a4c', .5), (top - 1.1, 1.3, SHELL, .8)):
            k.box(c, 0, y, d / 2 - .1, w + .3, h, d, bottom=True, vary=.02)
        for i in range(int(w / .9)):  # timber battens on the middle band
            k.quad('6f5239', [(-w / 2 + .45 + i * .9, y0 + 3.6, .42), (-w / 2 + .6 + i * .9, y0 + 3.6, .42), (-w / 2 + .6 + i * .9, y0 + 4.36, .42), (-w / 2 + .45 + i * .9, y0 + 4.36, .42)])
        k.pop()
    for x, z in ((40, 32), (72, 36), (86, 33)):
        k.box('9ba0a1', x, top - .4, z, 5, 1.5, 3.4)


def grounds(k):
    # Paved forecourt with broad steps down to the arrival side.
    k.box('918d83', -1, -6, 24.5, 30, 5.98, 12)
    for i in range(10):
        for j in range(4):
            k.quad(PAVE if (i + j) % 2 else 'a39f94', [(-16 + i * 3, .02, 18.6 + j * 3), (-16 + i * 3, .02, 21.6 + j * 3), (-13 + i * 3, .02, 21.6 + j * 3), (-13 + i * 3, .02, 18.6 + j * 3)], vary=.05)
    k.steps('bbb7ab', (0, -2.6, 36), (0, 0, 30.5), 16, 13, skirt=3)
    for x in (-8, 0, 8):
        k.rail(STEEL, [(x, -2.6, 36), (x, 0, 30.5)], 1, 1.9, rows=(1, .55))
    for x0, x1 in ((-15.8, -8.2), (8.2, 13.8)):
        k.rail(STEEL, [(x0, 0, 30.3), (x1, 0, 30.3)], 1.1, 1.9, rows=(1, .66, .33))
    for x in (-13, 11.5):
        k.lathe(DARK, x, 28, [(0, .12), (5, .07)], 7)
        k.box(DARK, x, 5, 28, 1.6, .12, .3, bottom=True)
        k.box('ffe2ae', x, 4.95, 28, 1.3, .05, .2, glow=True, bottom=True)
    for i, (x, z) in enumerate(((-17, 8), (-18, -8), (-16, -24), (17, -26), (58, 12), (48, 14))):
        k.pine(x, (-2.5, .2, 5.5, 7, 6.8, 6.6)[i], z, 7 + i % 3, i, .04)


def build():
    k = Kit('cablecar-jeongseon-gariwangsan', 53)
    for part in (terminal, towers, hall, grounds):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
