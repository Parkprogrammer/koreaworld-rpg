"""Pyeongchang Service Area, Gangneung bound: single hall behind the car park, terrace and HAPPY700 photo spot.

python3 scripts/blender/gen_hero_rest_pyeongchang.py
node scripts/regional-landmarks/gangwon/finish.mjs rest-pyeongchang

Metres, +Y up, the car park and expressway lie towards +Z. The plan is the mapped footprint.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_rest_hoengseong import Kit, glazing, lamp, seams, sign, slab, stall, table, tint  # noqa: E402

WHITE, DARK, PINE, STONE = 'e2e3df', '474e54', 'a87a4f', '8c877d'
X0, X1, Z0, Z1 = -30.6, 28.4, -13.2, 11.8


def shell(k):
    k.box(X0, X1, -6, .25, Z0, Z1, STONE, 'bt', vary=.03)
    # Rear and sides: ribbed dark sheet above a stone plinth.
    k.box(X0, X1, .25, 1.3, Z0, Z1 - 2, STONE, 'bts', foot='6d685f')
    k.box(X0 + .1, X1 - .1, 1.3, 7.2, Z0 + .1, Z1 - 2, DARK, 'bts', foot='3d4449')
    for i in range(40):
        a = X0 + .8 + i * (X1 - X0 - 1.6) / 39
        k.box(a - .05, a + .05, 1.3, 6.4, Z0, Z0 + .12, tint(DARK, 1.18), 'bts')
    for i in range(9):
        a = X0 + 3.2 + i * 6.5
        k.box(a - 1.3, a + 1.3, 3.2, 4.4, Z0 - .04, Z0 + .02, '5f747f', 'bts')
    for s, x in ((-1, X0), (1, X1)):
        for i in range(12):
            z = Z0 + 1 + i * 1.75
            k.box(x - .06, x + .06, 1.3, 6.9, z - .05, z + .05, tint(DARK, 1.18), 'bt')
    # Long shed roof, high towards the car park. White edge, pine soffit.
    seams(k, X0 - 1.2, X1 + 1.2, Z0 - 1, 6.7, Z1 + 3.4, 9.2, '7d868a', 1.25, .5, soffit='b58d61')
    k.box(X0 - 1.2, X1 + 1.2, 8.55, 9.45, Z1 + 3.4, Z1 + 3.62, WHITE, '', foot='c9cbc7')
    k.box(X0 - 1.2, X1 + 1.2, 8.48, 8.55, Z1 + 3.3, Z1 + 3.64, 'f1dcaa', 'n', glow=True)
    for i in range(30):
        a = X0 + .4 + i * 2.015
        k.beam((a, 8.5, Z1 + 3.2), (a, 7.93, Z1 - 1.9), .16, .22, '94693f', ends=False)
    for i in range(7):
        x = -23 + i * 7.6
        k.box(x - 1.3, x + 1.3, 7.4, 9.1, -8.4, -6, 'b4b8b7', 'b', vary=.05)
        for j in range(3):
            k.box(x - 1.1, x + 1.1, 8.05 + j * .32, 8.2 + j * .32, -6, -5.95, '596064', 'btn')
        if i == 2:
            k.lathe([(.5, 7.6), (.5, 9.9), (.75, 9.9), (.75, 10.4), (.0, 10.6)], 'a5abac', 10, x + 3.4, -7)


def front(k):
    z = Z1 - 2
    # White portal frames divide the hall into three rooms.
    for x in (X0 + .3, -9.2, 11, X1 - .3):
        k.box(x - .3, x + .3, .25, 8.3, z - .1, Z1 + 1.4, WHITE, 'btn', foot='bdbfba')
    # Food court.
    glazing(k, X0 + .6, -9.5, .25, 3.3, z, 12, (2.35,), lit=.8, room='978a68')
    k.box(X0 + .6, -9.5, 3.3, 3.85, z, z + .5, WHITE, 'nwe')
    glazing(k, X0 + .6, -9.5, 3.85, 7.9, z, 9, (5.9,), lit=.5)
    # Entrance bay with doors, sign wall and pine battens.
    k.box(-8.9, 10.7, 3.6, 8, z - .1, z + .1, PINE, 'btn', foot='8a623d')
    for i in range(48):
        a = -8.7 + i * .405
        k.box(a - .07, a + .07, 3.7, 7.9, z + .1, z + .28, tint(PINE, 1.05 if i % 3 else .8), 'btn')
    glazing(k, -8.9, 10.7, .25, 3.6, z, 10, (2.6,), lit=.9, room='a4946d')
    for x in (-4, 5.8):
        k.box(x - 2.2, x + 2.2, .25, 2.9, z, z + 2.2, '43606f', 'bts', foot='2a3c46')
        glazing(k, x - 2.2, x + 2.2, .25, 2.7, z + 2.2, 4, (1.15,), lit=1, room='b3a272')
        k.box(x - 2.5, x + 2.5, 2.7, 3.15, z, z + 2.7, WHITE, 'n', top='a9adab')
        for s in (-.18, .18):
            k.box(x + s - .03, x + s + .03, 1, 1.9, z + 2.34, z + 2.44, 'e0e3e1', 'n')
        k.box(x - 1.8, x + 1.8, .25, .29, z + 2.3, z + 4, '3c3e40', 'b')
    sign(k, '평창휴게소', .9, 5.05, z + .5, 1.75, 'f4f1e6', True, 1.2, .12)
    # Snack counters and the restroom block at the east end.
    k.box(11.3, X1 - .6, .25, 7.9, z - .1, z, STONE, 'btn')
    boards = ['35618d', '9a4534', '3a7458']
    for i in range(3):
        stall(k, 13.2 + i * 4, 3.6, z + .02, boards[i], boards[i])
    k.box(11.3, X1 - .6, 4.4, 4.7, z, z + 2.6, WHITE, 'n', top='a9adab')
    for i in range(6):
        for j in range(3):
            a, y = 11.4 + i * 2.72, 4.75 + j * 1.04
            k.face([(a, y, z + .03), (a + 2.66, y, z + .03), (a + 2.66, y + .98, z + .03), (a, y + .98, z + .03)], '9a948a', vary=.1)
    for x, c in ((24.6, '2c5b94'), (26.7, 'a9414a')):
        k.box(x - .8, x + .8, .25, 2.9, z + .02, z + .14, '24282b', 'bn', foot='17191b')
        k.box(x - .9, x + .9, 2.95, 3.75, z + .02, z + .22, c, 'bn')
        k.box(x - .1, x + .1, 3.08, 3.38, z + .22, z + .26, 'f3f2ea', 'bn', glow=True)
        k.lathe([(.001, 3.44), (.075, 3.51), (.001, 3.59)], 'f3f2ea', 6, x, z + .25, glow=True)


def terrace(k):
    # Level deck held by a stone wall where the ground falls to the west.
    z1 = 19
    slab(k, X0 - 1, X1 + 2, Z1 - 2, z1, .22, 'b3aea3', (20, 3), 5)
    for i in range(15):
        for j in range(3):
            a = X0 - 1 + i * 2.05 + (j % 2) * .6
            k.box(a, a + 1.98, -.32 - j * .62, .1 - j * .62, z1, z1 + .05, STONE, 'btn', vary=.14)
    for x0, x1 in ((X0 - .8, -9), (8, 13)):
        k.rail([(x0, .22, z1 - .2), (x1, .22, z1 - .2)], 'c3c7c6', step=2, bars=3)
    k.rail([(X0 - .8, .22, z1 - .2), (X0 - .8, .22, Z1 - 1.8)], 'c3c7c6', step=2, bars=3)
    k.steps(-8.8, 7.8, z1, z1 + 2.8, -1.6, .22, 9, 'bdb8ac', -5)
    for x in (-8.9, -.5, 7.9):
        k.beam((x, .95 + .22, z1), (x, -.62, z1 + 2.8), .06, .06, 'c9cdcc')
        for t in (0, 1):
            y = .22 - 1.62 * t
            k.post(x, z1 + 2.8 * t, .035, y, y + .95, 'c9cdcc', 6, False)
    # Ramp for wheelchairs along the east half.
    k.face([(8.2, .22, z1), (8.2, .22, z1 + 1.8), (27, -.7, z1 + 1.8), (27, -.7, z1)], '9f9a90', (0, 1, 0))
    k.face([(8.2, -4, z1 + 1.8), (27, -4, z1 + 1.8), (27, -.7, z1 + 1.8), (8.2, .22, z1 + 1.8)], '8a857b', (0, 0, 1))
    k.face([(27, -4, z1 + 1.8), (27, -4, z1), (27, -.7, z1), (27, -.7, z1 + 1.8)], '8a857b', (1, 0, 0))
    k.face([(8.2, -4, z1), (8.2, -4, z1 + 1.8), (8.2, .22, z1 + 1.8), (8.2, .22, z1)], '8a857b', (-1, 0, 0))
    for x in (-26.5, -21, -15.5):
        table(k, x, 16.2, .22)
        k.post(x, 16.2, .03, .9, 2.95, 'd8d8d2', 5, False)
        k.lathe([(1.6, 2.5), (.02, 3.1)], 'dfe3e4', 8, x, 16.2)
        k.lathe([(.02, 3.05), (1.6, 2.47)], '7f8587', 8, x, 16.2)
    for x in (-12, 10):
        k.box(x - 1.1, x + 1.1, .22, .75, 16.9, 17.8, '7c776d', 'b')
        for i in range(5):
            k.lathe([(.0, .7), (.34, .95), (.2, 1.3), (0, 1.42)], ['4b7040', '5a7c48', '3f6238'][i % 3], 6, x - .85 + i * .42, 17.35)
    # Free standing letters of the county's altitude slogan, for photographs.
    k.box(12.6, 27.6, .22, .5, 15.6, 16.7, 'e8e8e3', 'b', top='d3d5d1')
    with k.at(20.1, 16.1, 0, .5):
        for i, ch in enumerate('HAPPY700'):
            c = '2f6fa8' if i < 5 else 'c8553d'
            sign(k, ch, (i - 3.5) * 1.75, 0, .16, 1.9, c, False, 1, .17, .32)
            sign(k, ch, (i - 3.5) * 1.75, 0, -.16, 1.9, tint(c, .7), False, 1, .17)
    for x in (-19.8, 9.6):
        lamp(k, x, 18.2, .22, 6, 1.2)


if __name__ == '__main__':
    kit = Kit('Pyeongchang Service Area', (.95, .78, .5), seed=23)
    shell(kit)
    front(kit)
    terrace(kit)
    kit.save('rest-pyeongchang')
