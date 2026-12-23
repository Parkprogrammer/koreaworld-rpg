"""Hwaam Cave, Jeongseon: the old gold mine portal on the hillside, the monorail and its two storey valley station.

python3 scripts/blender/gen_hero_cave_jeongseon_hwaam.py. Metres, +Y up, +Z downhill toward the valley.
Inside the parts Y 0 is the forecourt of the cave, LOW the valley floor. The track heights follow terrain samples along its line.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_astro_yanggu_center import STROKES, letters, on_wall, pane
from gen_hero_cave_samcheok_hwanseongul import cave_mouth, track, train
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit

STROKES['ㅍ'] = [(.02, .1, .98, .1), (.28, .1, .28, .9), (.72, .1, .72, .9), (.02, .9, .98, .9)]
STROKES['ㅛ'] = [(0, .8, 1, .8), (.32, .1, .32, .8), (.68, .1, .68, .8)]
LOG, STONE, PLASTER, TILE, PAVE = '6b4a31', '938c7e', 'd9cfb9', '4a4f54', 'aaa598'
LOW = -35.6  # valley floor at the station


def ashlar(k, a, b, y0, y1, step=1.5, size=2.2, colors=(STONE, '857e71', 'a19a8b')):
    w = on_wall(k, a, b)
    rows = max(1, round((y1 - y0) / step))
    for r in range(rows):
        y, h = y0 + (y1 - y0) * r / rows, (y1 - y0) / rows
        n = max(1, round(w / size))
        cuts = [-w / 2] + [-w / 2 + w * (i + .5 * (r % 2)) / n for i in range(1, n)] + [w / 2]
        for i, (p, q) in enumerate(zip(cuts, cuts[1:])):
            k.quad(colors[(i * 2 + r) % 3], [(p, y, 0), (q, y, 0), (q, y + h, 0), (p, y + h, 0)], vary=.12)
    k.pop()


def gable(k, w, d, y, rise, over=.9, color=TILE):
    """Seamed metal roof with a ridge along X, dark soffit and barge boards. Centred on the current frame."""
    x1, z1 = w / 2 + over, d / 2 + over
    drop = rise * over / (d / 2)
    for s in (-1, 1):
        e, r = (y - drop, s * z1), (y + rise, 0)
        n = round(2 * x1 / 1.1)
        for i in range(n):
            a, b = -x1 + 2 * x1 * i / n, -x1 + 2 * x1 * (i + 1) / n
            k.quad(color, [(a, e[0] + .2, e[1]), (b, e[0] + .2, e[1]), (b, r[0] + .2, 0), (a, r[0] + .2, 0)][::s], vary=.09)
            k.quad('6b7278', [(a, e[0] + .21, e[1]), (a, r[0] + .21, 0), (a, r[0] + .3, 0), (a, e[0] + .3, e[1])], vary=0)
        k.quad('6a5138', [(-x1, e[0], e[1]), (-x1, r[0], 0), (x1, r[0], 0), (x1, e[0], e[1])][::s], shade=lambda *_: .6)
        k.quad('3b4044', [(-x1, e[0], e[1]), (x1, e[0], e[1]), (x1, e[0] + .2, e[1]), (-x1, e[0] + .2, e[1])][::s])
        for x in (-x1, x1):
            k.beam(LOG, (x, e[0] + .08, e[1]), (x, r[0] + .08, 0), .12, .34, ends=False)
    k.beam('3b4044', (-x1, y + rise + .28, 0), (x1, y + rise + .28, 0), .4, .16)


def walls(k, w, d, y0, y1, rise=0, color=PLASTER):
    pts = [(-w / 2, d / 2), (w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2)]
    for a, b in zip(pts, pts[1:] + pts[:1]):
        k.quad(color, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], shade=lambda x, y, z: .8 if y > y1 - .1 else 1)
    if rise:
        for x, f in ((w / 2, 1), (-w / 2, -1)):
            k.add(color, [(x, y1, d / 2), (x, y1, -d / 2), (x, y1 + rise, 0)][::f], [(0, 1, 2)])


def portal(k):
    """Horseshoe adit in a dressed stone face, framed by mine timbers, with an ore tub on its rails."""
    k.push(-19, 0, 4.4)
    w, h, n = 3.6, 3.7, 14
    arch = [(w / 2, 0)] + [(w / 2 * cos(pi * i / n), 1.9 + 1.8 * sin(pi * i / n)) for i in range(n + 1)] + [(-w / 2, 0)]
    for (x0, y0), (x1, y1) in zip(arch, arch[1:]):
        k.quad('5d574c', [(x0, y0, 0), (x1, y1, 0), (x1 * .85, y1 * .92, -7), (x0 * .85, y0 * .92, -7)], shade=lambda x, y, z: .95 if z > -1 else .12)
        far = 1.2
        a, b = (x0 * far, y0 * (1.13 if y0 > 1.9 else 1)), (x1 * far, y1 * (1.13 if y1 > 1.9 else 1))
        k.add('b3ab9a', [(x0, y0, .22), (x1, y1, .22), (*b, .22), (*a, .22), (*b, 0), (*a, 0)], [(3, 2, 1, 0), (5, 4, 2, 3)], vary=.12)
    k.quad('0b0c0d', [(x * .85, y * .92, -6.9) for x, y in arch])
    # Coursed wall round the opening.
    for r in range(9):
        y, hh = r * .75, .75
        half = 0 if y >= 4.15 else 2.16 if y < 2 else max(0, 2.16 * (1 - ((y - 1.9) / 2.3) ** 2) ** .5)
        end = 7.2 - max(0, r - 4) * .75
        for s in (-1, 1):
            m = 3 if half else 4
            for i in range(m):
                a, b = half + (end - half) * i / m, half + (end - half) * (i + 1) / m
                k.quad((STONE, '857e71', 'a19a8b')[(i + r * 2) % 3], [(s * a, y, .02), (s * b, y, .02), (s * b, y + hh, .02), (s * a, y + hh, .02)][::s], vary=.13)
            k.box('b9b2a3', s * (end - .35), y + hh - .02, -.5, .95, .16, 1.3)
            k.quad(STONE, [(s * end, y, .02), (s * end, y, -4), (s * end, y + hh, -4), (s * end, y + hh, .02)][::s])
    k.box('b9b2a3', 0, 6.73, -.5, 8.6, .22, 1.4)
    k.box('3a2c20', 0, 4.75, .2, 5.4, 1.25, .16, bottom=True)
    letters(k, '화암동굴', 0, 4.9, .36, .95, 'e6c56a', depth=.1, weight=.13)
    # Three square sets of round pit props in front.
    for i in range(3):
        z = 1.0 + i * 1.7
        for s in (-1, 1):
            k.tube(LOG, [(s * 2.15, 0, z), (s * 1.8, 3.9, z)], .17, 7, vary=.12)
        k.tube(LOG, [(-2.45, 4.05, z), (2.45, 4.05, z)], .19, 7, vary=.12)
        k.box('ffc877', 0, 3.5, z, .2, .26, .2, glow=True, bottom=True)
    for i in range(9):
        k.beam('7a5a3e', (-2 + i * .5, 4.28, .7), (-2 + i * .5, 4.28, 4.8), .34, .07, vary=.2)
    for s in (-.38, .38):
        k.beam('7a5238', (s, .12, -5), (s, .12, 8.4), .07, .12)
    for i in range(12):
        k.box('57422f', 0, .01, -1.5 + i * .85, 1.35, .1, .22, vary=.15)
    # Ore tub.
    k.push(0, .2, 6.6)
    k.add('6e4b38', [(-.45, .4, -.75), (.45, .4, -.75), (.45, .4, .75), (-.45, .4, .75), (-.7, 1.25, -.95), (.7, 1.25, -.95), (.7, 1.25, .95), (-.7, 1.25, .95)],
          [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], convex=True)
    k.box('4a3a30', 0, .28, 0, .8, .14, 1.7, bottom=True)
    k.lathe('8f866f', 0, 0, [(1.1, .85), (1.35, .6), (1.55, .1)], 8, sx=.75, smooth=False, vary=.2)
    for i, (x, y, z) in enumerate(((-.25, 1.34, .3), (.2, 1.42, -.1), (.3, 1.28, .45), (-.1, 1.4, -.45))):
        k.box('d9b24c', x, y, z, .2, .16, .2, yaw=i)
    for x in (-.4, .4):
        for z in (-.5, .5):
            k.push(x, .2, z)
            k.add('3b3f40', [(0, .2 * sin(tau * i / 8), .2 * cos(tau * i / 8)) for i in range(8)], [tuple(range(8))])
            k.pop()
    k.pop()
    k.pop()


def hillside(k):
    """Broken rock and turf that seats the masonry in the slope."""
    for i, (x, z, r, h) in enumerate(((-29, 1, 4.4, 8), (-26, -7, 5, 11), (-17, -8.5, 5.5, 12), (-11, -7, 3.6, 9), (25, -10, 4.5, 10))):
        k.push(x, 0, z)
        k.rock('938f84', 0, 0, [(-6, r * 1.2), (0, r * 1.1), (h * .35, r), (h * .42, r * 1.02), (h * .75, r * .7), (h, r * .25)], 9, seed=i + 11, rough=.42, dark=.55)
        k.pop()
    for i, (x, y, z) in enumerate(((-35, 1, -4), (32, 5, -12), (27, -5, 14), (-20, -12, 26), (22, -12, 28))):
        k.pine(x, y - 1, z, 7 + i % 3, i, .08)


def upper(k):
    # Visitor hall on the mapped 17 x 17 m footprint, with a lower wing beside it.
    k.push(0, 0, -9)
    walls(k, 16.4, 16.4, -1, 6.2, 3.2)
    gable(k, 16.4, 16.4, 6.2, 3.2)
    k.push(0, 0, 8.2)
    k.quad('8d8577', [(-8.2, 0, .04), (8.2, 0, .04), (8.2, .9, .04), (-8.2, .9, .04)])
    for i in range(6):
        x = -6.6 + i * 2.64
        if i in (2, 3):
            pane(k, x, .15, 2.3, 2.7, lit=True, sill=False, mull=2, frame='4b3b2c')
        else:
            pane(k, x, 1.1, 2.0, 1.75, lit=i == 5, mull=2, frame='4b3b2c')
        pane(k, x, 4.0, 1.9, 1.5, lit=i in (1, 4), mull=2, frame='4b3b2c')
    for i in range(7):
        k.box(LOG, -7.95 + i * 2.65, 0, .1, .26, 6.1, .2)
    k.box(LOG, 0, 3.35, .12, 16.4, .3, .24, bottom=True)
    k.quad('3a2c20', [(-3.2, 3.0, 3.05), (3.2, 3.0, 3.05), (3.2, 3.5, 3.05), (-3.2, 3.5, 3.05)])
    k.box(TILE, 0, 3.5, 1.5, 7.4, .2, 3.4, bottom=True)
    for x in (-3.2, 3.2):
        k.tube(LOG, [(x, 0, 2.9), (x, 3.45, 2.9)], .15, 7)
    k.box('ffe2ae', 0, 3.42, 1.5, 4.5, .06, .16, glow=True, bottom=True)
    k.pop()
    k.pop()
    k.push(14.4, 0, -10.5, .17)
    walls(k, 9.5, 11, -1, 3.6, 2)
    gable(k, 9.5, 11, 3.6, 2, .7)
    for x in (-2.9, 0, 2.9):
        k.push(0, 0, 5.5)
        pane(k, x, .9, 1.9, 1.7, lit=x == 0, mull=2, frame='4b3b2c')
        k.pop()
    k.pop()
    # Forecourt with a coursed retaining wall.
    for i in range(12):
        for j in range(4):
            a, c = -26.5 + i * 4, -.9 + j * 3.3
            k.quad(PAVE if (i + j) % 2 else '9f9a8c', [(a, .01, c), (a, .01, c + 3.3), (a + 4, .01, c + 3.3), (a + 4, .01, c)], vary=.06)
    ashlar(k, (-26.5, 12.3), (21.5, 12.3), -10.5, .25)
    ashlar(k, (21.5, 12.3), (21.5, -5), -10.5, .25)
    ashlar(k, (-26.5, -1), (-26.5, 12.3), -10.5, .25)
    k.box('b9b2a3', -2.5, .2, 12.1, 48, .14, .5)
    k.rail(LOG, [(-26.2, .3, 12), (6.6, .3, 12)], 1.1, 2.6, rows=(1, .6, .25), t=.09)
    k.rail(LOG, [(13.4, .3, 12), (21.2, .3, 12), (21.2, .3, -4)], 1.1, 2.6, rows=(1, .6, .25), t=.09)
    # Open platform where the cars stop.
    for x in (6.4, 13.6):
        for z in (4, 11.4):
            k.box(LOG, x, 0, z, .24, 3.6, .24)
    k.push(10, 0, 7.6, pi / 2)
    gable(k, 8.6, 7.2, 3.7, 1.5, .8)
    k.pop()
    k.box('ffe2ae', 10, 3.6, 7.6, .16, .06, 5, glow=True, bottom=True)


def line(k):
    pts = [(10, .55, 4), (10, .5, 11), (11, -4.2, 19), (9, -10.3, 32), (4, -17.6, 49), (0, -23.4, 66), (-2, -27.3, 82), (-2, -29.4, 97), (-2, -30.3, 112), (-2, -30.5, 126)]
    path = track(k, pts, leg=3.4)
    train(k, path, len(path) - 5, 'e0a030')
    train(k, path, len(path) // 2, 'd9622f')


def station(k):
    """Ticket hall below, platform on the second floor, entered from the valley side."""
    k.push(-2, LOW, 125)
    ashlar(k, (-11, 7), (11, 7), -4, .2, 1.2)
    k.box('9a9588', 0, -4, 0, 21.9, 4, 13.8)
    walls(k, 21, 13, 0, 4.7)
    k.box('b6b1a5', 0, 4.7, 0, 22.4, .35, 14.4, bottom=True)
    for face, r in ((6.5, 0), (6.5, pi)):
        k.push(0, 0, 0, r)
        k.push(0, 0, face)
        for i in range(7):
            x = -8.7 + i * 2.9
            door = i == 3
            pane(k, x, .1 if door else .95, 2.3, 2.8 if door else 1.9, lit=i in (2, 3, 5), sill=not door, mull=2, frame='4b3b2c')
        for i in range(8):
            k.box(STONE, -10.15 + i * 2.9, 0, .14, .5, 4.7, .3, vary=.12)
        k.quad('857e71', [(-10.5, 0, .02), (10.5, 0, .02), (10.5, .85, .02), (-10.5, .85, .02)])
        k.pop()
        k.pop()
    # Second floor: open on the track axis, timber posts, half height glazed screens.
    for x in (-10.4, -6.2, -2.6, 2.6, 6.2, 10.4):
        for z in (-6.4, 6.4):
            k.box(LOG, x, 5.05, z, .3, 4.0, .3)
    for x0, x1 in ((-10.2, -6.4), (-6, -2.8), (2.8, 6), (6.4, 10.2)):
        for z in (-6.4, 6.4):
            k.box(PLASTER, (x0 + x1) / 2, 5.05, z, x1 - x0, 1.0, .16)
            k.quad(GLASS, [(x0, 6.05, z), (x1, 6.05, z), (x1, 7.9, z), (x0, 7.9, z)])
            k.box(LOG, (x0 + x1) / 2, 7.9, z, x1 - x0, .16, .2, bottom=True)
    for s in (-1, 1):
        k.box(PLASTER, s * 10.4, 5.05, 0, .16, 1.0, 12.6)
        for z in (-3.2, 0, 3.2):
            k.box(LOG, s * 10.4, 5.05, z, .22, 4, .22)
    k.box(LOG, 0, 8.95, 6.4, 21.4, .4, .34, bottom=True)
    k.box(LOG, 0, 8.95, -6.4, 21.4, .4, .34, bottom=True)
    gable(k, 21, 13, 9.3, 3.4, 1.2)
    for x, f in ((10.5, 1), (-10.5, -1)):
        k.add(PLASTER, [(x, 9.3, 6.5), (x, 9.3, -6.5), (x, 12.7, 0)][::f], [(0, 1, 2)])
    for x in (-5, 5):
        k.box('ffe2ae', x, 8.8, 0, .2, .08, 9, glow=True, bottom=True)
    # Name over the door, canopy, outside stair to the platform.
    k.push(0, 0, 6.5)
    k.box('3a2c20', 0, 3.62, .35, 9.6, 1.15, .14, bottom=True)
    letters(k, '화암동굴 매표소', 0, 3.78, .48, .82, 'f0e2b8', depth=.08, weight=.13)
    k.pop()
    k.steps('a9a294', (19.5, 0, 5.2), (11.2, 5.05, 5.2), 2.2, 26, skirt=.6)
    k.rail(STEEL, [(19.5, 0, 6.2), (11.2, 5.05, 6.2)], 1, 2, rows=(1, .55))
    k.rail(STEEL, [(19.5, 0, 4.2), (11.2, 5.05, 4.2)], 1, 2, rows=(1, .55))
    k.pop()


def build():
    k = Kit('cave-jeongseon-hwaam', 41)
    k.push(0, -LOW, 0)  # model origin height is the valley floor
    for part in (portal, hillside, upper, line, station):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
