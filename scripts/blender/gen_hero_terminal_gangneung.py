"""Gangneung bus terminals: intercity hall, express hall and the drum lobby between them.

python3 scripts/blender/gen_hero_terminal_gangneung.py
+Z is the city road (north), -Z the bus yard. The two halls, drum and platform roof follow the
map footprints. Facades, heights and colours are estimates.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_fport_gangneung_jumunjin import panes, text

WALL, PANEL, BLUE, TEAL, DARK = 'e4e2da', 'c5c9c8', '2a659b', '4d8794', '35424b'
FLOOR = .6


def block(k, x0, x1, z0, z1, top, name, sign, bay, seed):
    """A two and a half storey hall; z1 is the road front, z0 the platform side."""
    mx, mz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    k.box('8f8d86', mx, -6, mz, w + 1.2, 6 + FLOOR, d + 1.2)
    k.box(WALL, mx, FLOOR, mz, w, top - FLOOR, d)
    k.box(PANEL, mx, top, mz, w + .9, .5, d + .9, bottom=True)
    k.box('a5a8a4', mx, top + .5, mz, w - .4, .04, d - .4)
    for s in (-1, 1):
        k.box(WALL, mx, top + .5, mz + s * (d / 2 + .2), w + .5, .6, .3)
        k.box(WALL, mx + s * (w / 2 + .1), top + .5, mz, .3, .6, d)
    n = round(w / bay)
    b = w / n
    for front in (1, -1):
        k.push(mx, 0, z1 if front > 0 else z0, 0 if front > 0 else pi)
        for i in range(n):
            a = -w / 2 + b * i
            panes(k, a + .5, a + b - .5, FLOOR + .15, 4.0, .06, (b - 1) / 3, lit=3, seed=seed + i, sill=False)
            panes(k, a + .5, a + b - .5, 6.2, 8.4, .06, (b - 1) / (3 if front > 0 else 2), lit=5, seed=seed + i + 2, sill=front > 0)
            if top > 12.5 and front > 0:
                panes(k, a + .5, a + b - .5, 9.5, 11.3, .06, (b - 1) / 3, lit=6, seed=seed + i + 4)
            k.box(PANEL, a, FLOOR, .22, .7, top - FLOOR, .5)
        k.box(PANEL, w / 2, FLOOR, .22, .7, top - FLOOR, .5)
        k.box(TEAL, 0, 5.0, .12, w, .9, .3, bottom=True)
        k.box(BLUE, 0, 4.4, 2.0, w - 1, .3, 3.8, bottom=True)
        k.quad('aeb4b4', [(-w / 2 + .7, 4.38, .2), (w / 2 - .7, 4.38, .2), (w / 2 - .7, 4.38, 3.8), (-w / 2 + .7, 4.38, 3.8)], shade=lambda *_: .6)
        for i in range(0, n + 1, 2):
            x = -w / 2 + b * i
            k.tube(STEEL, [(x + .6, 5.9, .4), (x + .6, 4.7, 3.6)], .06, 4)
        if front > 0:
            k.box(DARK, 0, top + .4, .3, sign * len(name) * 1.14 + 2, sign + 1.1, .3)
            text(k, name, 0, top + .95, .5, sign, 'eaf4ff', glow=True, weight=.14)
            for s in (-.4, .4):
                k.beam(STEEL, (s * w * .5, top + .6, -2.2), (s * w * .5, top + 2.2, .1), .14, .14)
        k.pop()
    for s in (-1, 1):
        k.push(mx + s * w / 2, 0, mz, s * pi / 2)
        panes(k, -d / 2 + 2, d / 2 - 2, 6.2, 8.4, .06, 2.6, lit=4, seed=seed)
        k.box(TEAL, 0, 5.0, .1, d, .9, .24, bottom=True)
        k.pop()
    for i in range(3):
        x = x0 + w * (i + .7) / 3.4
        k.box('9aa3a4', x, top + .5, mz + (i % 2) * 5 - 3, 4.2, 1.7, 2.6)
        for e in (-1, 1):
            k.box('707b7d', x + e, top + 2.2, mz + (i % 2) * 5 - 3, 1.3, .2, 1.3)


def drum(k):
    """Glazed round lobby bulging towards the bus yard, joined to both halls."""
    k.push(-.6, 0, 6)
    n, r, top = 24, 9.0, 12.4
    k.lathe('8f8d86', 0, 0, [(-6, r + .6), (FLOOR, r + .6)], n, smooth=False)
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        for y0, y1, seed in ((FLOOR, 4.2, 0), (4.9, 8.0, 1), (8.7, 11.6, 2)):
            on = (i * 5 + seed) % 4 == 0
            k.quad('ffdca0' if on else GLASS, [(r * cos(b), y0, r * sin(b)), (r * cos(a), y0, r * sin(a)), (r * cos(a), y1, r * sin(a)), (r * cos(b), y1, r * sin(b))], glow=on, vary=.1)
        k.beam('dfe3e2', (r * cos(a), FLOOR, r * sin(a)), (r * cos(a), top, r * sin(a)), .16, .22, ends=False)
    for y in (4.2, 8.0, 11.6):
        k.lathe(PANEL, 0, 0, [(y, r - .1), (y, r + .2), (y + .7, r + .2), (y + .7, r - .1)], n, caps=(False, False), smooth=False)
    k.lathe(BLUE, 0, 0, [(12.3, r - .4), (12.5, r + 1.4), (12.9, r + 1.4), (13.5, r * .5), (13.8, .2)], n, smooth=False)
    k.box(WALL, -.5, 12.6, 0, 7, 3.4, 6)
    k.box(PANEL, -.5, 16, 0, 7.5, .3, 6.5, bottom=True)
    for s in (-1, 1):  # Both road and yard doors sit under a flat porch
        k.push(0, 0, 0, 0 if s > 0 else pi)
        k.box(BLUE, 0, 4.0, r + 1.4, 11, .4, 5.2, bottom=True)
        for x in (-4.8, 4.8):
            k.tube(STEEL, [(x, -5, r + 3.6), (x, 4, r + 3.6)], .16, 8)
        k.pop()
    k.pop()


def forecourt(k):
    """Paved terrace along the road, with wide steps at the lobby and planters."""
    k.box('8f8d86', 40, -6, 32.4, 110, 6.35, 11)
    k.box('8f8d86', -42, -6, 40.4, 54, 6.35, 11)
    for i in range(41):
        e = 8 if i < 14 else 0
        for j in range(2):
            k.quad(('b9b5ab', 'aaa69c', 'c3b8a4')[(i + j) % 3], [(-69 + i * 4, .38, 27 + e + j * 5.4), (-69 + i * 4, .38, 32.4 + e + j * 5.4), (-65 + i * 4, .38, 32.4 + e + j * 5.4), (-65 + i * 4, .38, 27 + e + j * 5.4)], vary=.05)
    k.box('8f8d86', -.6, -6, 20.8, 9.8, 6.35, 12.8)
    k.steps('b3afa5', (-.6, -2.4, 42.4), (-.6, .36, 37.9), 22, 8, skirt=2)
    for s in (-1, 1):
        e = 8 if s < 0 else 0
        k.rail(STEEL, [(-.6 + s * 11, .36, 37.8 + e), (-.6 + s * 60, .36, 37.8 + e)], 1.0, 4, rows=(1, .5))
        for i in range(5):
            x = -.6 + s * (15 + i * 10.5)
            k.box('8b867b', x, .36, 34.9 + e, 3.4, .55, 1.3)
            for d in (-.8, .8):
                k.box('4c6f40', x + d, .85, 34.9 + e, 1.5, .75, 1.1, top=.72, vary=.15)
    for x, e in ((-46, 8), (-20, 8), (20, 0), (52, 0)):
        k.tube('55626a', [(x, .3, 36.6 + e), (x, 6.3, 36.6 + e)], .09, 6)
        k.box('fff0cc', x, 6.3, 36.6 + e, .9, .14, .9, glow=True, bottom=True)


def platforms(k):
    """Saw-tooth bus bays below a long roof on Y columns."""
    k.push(57, 0, -38.3, .02)
    k.box('9b9a93', 0, -5, 0, 73, 6.3, 6.4)
    k.box('d3b03a', 0, 1.3, 3.05, 73, .012, .3)
    n = 12
    for i in range(n + 1):
        x = -35 + i * 70 / n
        k.tube('e1e5e4', [(x, 1.3, 0), (x, 4.6, 0)], .17, 7)
        for s in (-1, 1):
            k.beam('e1e5e4', (x, 4.0, 0), (x, 5.75 - (s < 0) * .2, s * 3.8), .16, .22, ends=False)
        if i < n:
            m = x + 35 / n
            k.quad('e3e7e6' if i % 2 else 'd2d9da', [(x, 5.65, -4.8), (x, 6.05, 0), (x + 70 / n, 6.05, 0), (x + 70 / n, 5.65, -4.8)])
            k.quad('e3e7e6' if i % 2 else 'd2d9da', [(x, 6.05, 0), (x, 5.95, 4.8), (x + 70 / n, 5.95, 4.8), (x + 70 / n, 6.05, 0)])
            k.box('fff0cc', m, 5.45, 1.8, 2.6, .08, .18, glow=True, bottom=True)
            k.box(BLUE, m, 4.55, 3.0, 2.4, .7, .1)
            k.quad('eef4f8', [(m - .25, 4.62, 3.07), (m + .25, 4.62, 3.07), (m + .25, 5.18, 3.07), (m - .25, 5.18, 3.07)], glow=True, vary=0)
            k.box('8a6b48', m, 1.65, -1.2, 2.4, .1, .55, bottom=True)
            for s in (-.9, .9):
                k.box(STEEL, m + s, 1.3, -1.2, .1, .36, .45)
    for s in (-1, 1):
        k.box(BLUE, 0, 5.55 + (s > 0) * .3, s * 4.8, 70.2, .32, .14, bottom=True)
    k.pop()


def bus(k, x, z, yaw, y, color):
    k.push(x, y, z, yaw)
    k.box('eef0ec', 0, .35, 0, 2.5, 3.0, 11.6)
    k.box(color, 0, .4, 0, 2.54, .85, 11.64)
    k.box(DARK, 0, 1.75, .1, 2.56, 1.05, 10.8)
    k.box(GLASS, 0, 1.45, 5.0, 2.4, 1.55, 1.7)
    k.box('d5d9d8', 0, 3.35, -1, 1.8, .22, 5)
    for s in (-1, 1):
        for d in (-3.4, 3.7):
            k.push(s * 1.26, .5, d, s * pi / 2)
            pts = [(.5 * cos(tau * i / 8), .5 * sin(tau * i / 8), .03) for i in range(8)]
            k.add('1f2326', pts, [tuple(range(8))])
            k.pop()
        k.quad('fff0cc', [(s * .85 - .25, .7, 5.86), (s * .85 + .25, .7, 5.86), (s * .85 + .25, 1.0, 5.86), (s * .85 - .25, 1.0, 5.86)], glow=True)
    k.pop()


def build():
    k = Kit('terminal-gangneung', 15)
    block(k, 7.6, 92, 2.2, 28, 12.8, '강릉시외버스터미널', 2.0, 9.4, 0)
    block(k, -64.5, -14.2, 10.4, 36, 11.6, '강릉고속버스터미널', 1.9, 10, 3)
    for part in (drum, forecourt, platforms):
        part(k)
        print(part.__name__, k.tris())
    for i, c in enumerate((BLUE, 'c4502f')):
        bus(k, 36 + i * 17.5, -52.5, .25, -.4 + i * 1.1, c)
    return k


if __name__ == '__main__':
    build().export()
