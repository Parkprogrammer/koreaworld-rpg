"""Wonju Severance Christian Hospital: the eleventh floor ward block, the outpatient centre
joined to it, the trauma centre with its roof garden and the emergency centre helipad.

python3 scripts/blender/gen_hero_hospital_wonju_severance.py
node scripts/regional-landmarks/gangwon/finish.mjs hospital-wonju-severance

+Z faces the forecourt. Plans, yaw and heights follow the two regional footprints; the
hospital's own floor guide gives the storeys, links and helipad. Finishes are estimates.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, tint  # noqa: E402
from gen_hero_terminal_wonju import pane, quad  # noqa: E402

TILE, TILE2, WHITE, STONE = 'cdbfa8', 'a98d72', 'dfe0dc', 'a39a8d'
FRAME, STEEL, DARK = '3d474d', '7b878d', '5b6266'


def wall(k, a, b, y0, levels, h, color, band, bay=6.6, skirt=-8, lit=.27, first=None, blank=()):
    """One elevation from plan point a to b, seen with a on the left: recessed windows
    between piers, sills, slab bands and a plinth that runs down into the slope."""
    length = hypot(b[0] - a[0], b[1] - a[1])
    yaw = -atan2(b[1] - a[1], b[0] - a[0])
    with k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, yaw):
        n = max(1, round(length / bay))
        w, half = length / n, length / 2
        quad(k, -half, half, skirt, y0, 0, [tint(STONE, .6)] * 2 + [tint(STONE, .95)] * 2)
        for f in range(levels):
            y = y0 + f * h
            c = first if first and f == 0 else color
            quad(k, -half, half, y, y + 1.0, 0, [tint(c, .86)] * 2 + [tint(c, .97)] * 2)
            k.face([(-half, y + 1.0, -.35), (half, y + 1.0, -.35), (half, y + 1.0, .1), (-half, y + 1.0, .1)], tint(c, 1.08), (0, 1, 0))
            quad(k, -half, half, y + .88, y + 1.0, .1, tint(c, 1.05))
            quad(k, -half, half, y + h - .55, y + h, .04, band)
            k.face([(-half, y + h - .55, -.35), (half, y + h - .55, -.35), (half, y + h - .55, .04), (-half, y + h - .55, .04)], tint(band, .45), (0, -1, 0))
            for i in range(n):
                p = -half + i * w
                if i in blank:
                    quad(k, p + .4, p + w - .4, y + 1.0, y + h - .55, -.06, [tint(c, .9)] * 2 + [c] * 2, vary=.03)
                    continue
                pane(k, p + .45, p + w - .45, y + 1.0, y + h - .55, -.33, k.rng.random() < lit)
                k.box(p + w / 2 - .06, p + w / 2 + .06, y + 1.0, y + h - .55, -.33, -.2, FRAME, 'nbt')
        top = y0 + levels * h
        for i in range(n + 1):
            p = -half + i * w
            k.box(max(-half, p - .45), min(half, p + .45), y0, top, -.35, .03, color, 'nbt', foot=tint(color, .84))
        k.box(-half - .15, half + .15, top, top + 1.15, -.4, .2, tint(color, 1.08), 'b')
    return top


def glazed(k, x0, x1, z, y0, y1, h, seed=0):
    """Curtain wall on a +Z front with slab lines and slim fins."""
    n = round((x1 - x0) / 2.9)
    w = (x1 - x0) / n
    m = round((y1 - y0) / h)
    for f in range(m):
        y = y0 + f * (y1 - y0) / m
        t = y0 + (f + 1) * (y1 - y0) / m
        quad(k, x0, x1, y, y + .55, z + .03, '6f7f86')
        for i in range(n):
            pane(k, x0 + i * w, x0 + (i + 1) * w, y + .55, t, z, k.rng.random() < (.8 if f == 0 else .28))
    for i in range(n + 1):
        k.box(x0 + i * w - .05, x0 + i * w + .05, y0, y1, z, z + .22, 'c3c9ca', 'nbt')


def wards(k):
    """Judy memorial ward block, floors 1 to 11 with no fourth floor, so ten levels."""
    x0, x1, z0, z1 = -19.8, 19.8, 4.9, 63.8
    h = 3.65
    k.face([(x0, 36.6, z1), (x1, 36.6, z1), (x1, 36.6, z0), (x0, 36.6, z0)], '8b8c86', (0, 1, 0))
    wall(k, (x0, z1), (x1, z1), 0, 10, h, TILE, TILE2, 6.6, first=STONE, blank=(0, 5))
    wall(k, (x1, z1), (x1, z0), 0, 10, h, TILE, TILE2, 7.4, first=STONE, blank=(4,))
    wall(k, (x0, z0), (x0, z1), 0, 10, h, TILE, TILE2, 7.4, first=STONE, blank=(3,))
    # Only the top of the south end shows above the joined outpatient roof.
    quad_back(k, x0, x1, 24, 36.5, z0, TILE)
    k.box(x0 - .1, x1 + .1, 36.5, 37.65, z0 - .2, z0 + .4, tint(TILE, 1.08), 'b')
    # Basement storeys open where the ground falls away on the low side.
    with k.at(x0, (z0 + z1) / 2, -pi / 2):
        for f in (0, 1):
            y = -3.4 - f * 3.3
            for i in range(7):
                a = -27 + i * 7.8
                k.box(a - .1, a + 4.1, y - .1, y + 1.8, 0, .08, 'c0b8aa', 'nb')
                pane(k, a, a + 4, y, y + 1.7, .1, i % 3 == f)
    # Brown stair shafts, name and roof plant.
    for x, z, a in ((x1, 34.3, pi / 2), (-16.5, z1, 0), (16.5, z1, 0)):
        with k.at(x, z, a):
            k.box(-2.6, 2.6, -8, 39.6, -.3, .9, TILE2, 'nb', foot=tint(TILE2, .7), top='7f7a70')
            for f in range(9):
                k.box(-.5, .5, 2.2 + f * 3.65, 4.6 + f * 3.65, .9, .96, FRAME, 'n')
                pane(k, -.42, .42, 2.3 + f * 3.65, 4.5 + f * 3.65, .98, f % 3 == 1)
    with k.at(x1, 20, pi / 2):
        k.box(-13.4, 9.9, 33.0, 35.9, .1, .35, '40545f', 'n')
        letters(k, '원주세브란스기독병원', -1.75, 33.4, .4, 2.0, 'f6f3e8', True, .12)
    k.box(-9, 8, 36.6, 41.2, 24, 42, 'b7ae9f', 'b', top='85857f')
    k.box(-15, -11, 36.6, 38.4, 48, 58, '9da19e', 'b')
    for i in range(3):
        k.box(9.5, 13.5, 36.6, 39, 46 + i * 5, 49.8 + i * 5, 'b9bebc', 'b', vary=.05)
        k.post(11.5, 47.9 + i * 5, 1.3, 39, 39.4, '5c676b', 10)


def quad_back(k, x0, x1, y0, y1, z, color):
    k.face([(x1, y0, z), (x0, y0, z), (x0, y1, z), (x1, y1, z)], color, (0, 0, -1))


def outpatients(k):
    """2015 outpatient centre: six levels numbered 1 to 7, a glass front to the court."""
    h, n, z = 4.35, 6, -.8
    top = h * n
    # The long front meets the ward block between x -20 and 20 in a linked bay.
    k.box(-19.6, 21, -8, top + 1.2, z, 4.9, WHITE, 'bns', foot=tint(WHITE, .7), top='8d918e')
    for s in range(n):
        k.box(20.95, 21.05, s * h + 1.1, s * h + 3.7, z + 1, 4.2, '4c6069', 'wbt')
    glazed(k, 21.5, 62, z, 5.2, top, h)
    wall(k, (-34, z), (-20, z), 0, n, h, WHITE, 'b7bbb8', 7, lit=.25)
    wall(k, (62, z), (76.9, z), 0, n, h, WHITE, 'b7bbb8', 7.4, lit=.25)
    wall(k, (76.9, z), (72.7, -15.5), 0, n, h, WHITE, 'b7bbb8', 7.5, blank=(0,))
    wall(k, (72.7, -15.5), (35.3, -22.3), 0, n, h, WHITE, 'b7bbb8', 7.6)
    wall(k, (35.3, -22.3), (35.3, -44.5), 0, n, h, WHITE, 'b7bbb8', 7.4)
    wall(k, (35.3, -44.5), (8.5, -44.5), 0, n, h, WHITE, 'b7bbb8', 6.7)
    k.face([(-34, top + .1, z), (76.9, top + .1, z), (72.7, top + .1, -15.5), (35.3, top + .1, -22.3), (35.3, top + .1, -44.5), (-33, top + .1, -44.5)],
           '8d918e', (0, 1, 0))
    wall(k, (8.5, -44.5), (-15, -44.5), 13.1, 3, h, WHITE, 'b7bbb8', 7.8, skirt=12.5)
    # Stone end frame around the curtain wall, lit crown line.
    k.box(20, 21.5, 0, top + 1.5, z - .5, z + .8, WHITE, 'b')
    k.box(62, 63.6, 0, top + 1.5, z - .5, z + .8, WHITE, 'b')
    k.box(21.5, 62, top, top + 1.5, z - .5, z + .8, WHITE, 'b')
    k.box(21.6, 61.9, top - .12, top, z + .5, z + .7, 'fff0cc', 't', glow=True)
    # Two storey lobby: set back doors, slab canopy on four columns, paving and steps.
    quad(k, 20, 63, -8, .1, z + .1, tint(STONE, .7))
    k.box(20.2, 63, .02, .14, z, z + 13, 'b6afa3', 'nb', foot='7a746a')
    k.box(20.2, 63, -5, .02, z, z + 13, '8d867b', 'nbt', foot='5f5a52')
    m = 14
    for i in range(m):
        a, b = 21.6 + i * 40.3 / m, 21.6 + (i + 1) * 40.3 / m
        quad(k, a, b, .14, 4.9, z + .05, ['ab8f61', 'ab8f61', 'f2e0b6', 'f2e0b6'], True)
        k.box(a - .06, a + .06, .14, 5.2, z + .05, z + .25, FRAME, 'nbt')
    k.box(21.5, 62, 2.7, 2.85, z + .05, z + .28, FRAME, 'n')
    k.box(27, 57, 4.9, 5.6, z, z + 9.6, 'e6e6e1', '', top='a0a5a3')
    for i in range(8):
        for zz in (3, 6.5):
            k.box(29.2 + i * 3.6, 30.2 + i * 3.6, 4.86, 4.89, z + zz, z + zz + 1, 'fff2d2', 't', glow=True)
    for i in range(4):
        k.post(29.5 + i * 8.3, z + 8.4, .34, .14, 4.9, 'd6d6d0', 12, False)
    k.box(36.5, 47.5, .14, 3.1, z + .3, z + 2.6, '51626a', 'nb', top='c7cbc9')
    for i in range(4):
        quad(k, 36.8 + i * 2.65, 39.2 + i * 2.65, .2, 2.7, z + 2.65, ['b59a6b', 'b59a6b', 'f4e4bd', 'f4e4bd'], True)
    letters(k, '세브란스기독병원', 42, 5.6, z + 9.2, 1.45, '2f4f63', False, .13)
    for i in range(3):
        x = 23 + i * 18.8
        k.box(x - 1.2, x + 1.2, .14, .75, z + 10.8, z + 12.2, 'a59c8e', 'b')
        for j in range(5):
            a = tau * j / 5
            k.lathe([(.25, .75), (.62, 1.2), (.3, 1.65), (0, 1.8)], k.rng.choice(['56773f', '648548', '4b6a39']), 6, x + .65 * cos(a), z + 11.5 + .3 * sin(a), vary=.1)
    # Roof plant and a screened cooling deck.
    k.box(-6, 14, top + .1, top + 3.6, -34, -20, 'b4b8b5', 'b', top='868a87')
    for i in range(6):
        k.box(-5.4, 13.4, top + .6 + i * .45, top + .8 + i * .45, -20, -19.85, STEEL, 'n')
    for i in range(3):
        k.box(42 + i * 7, 46.5 + i * 7, top + .1, top + 2.3, -13, -8, 'bcc1bf', 'b', vary=.05)


def trauma(k):
    """Three clinical floors behind, with the fifth floor garden on the roof."""
    y = 13.05
    wall(k, (35.3, -44.5), (35.3, -50.7), 0, 3, 4.35, TILE2, WHITE, 6.2)
    wall(k, (35.3, -50.7), (8.8, -52.4), 0, 3, 4.35, TILE2, WHITE, 6.6)
    wall(k, (8.8, -52.4), (-14.2, -56.3), 0, 3, 4.35, TILE2, WHITE, 7.6)
    k.face([(35.3, y, -44.5), (35.3, y, -50.7), (8.8, y, -52.4), (-14.2, y, -56.3), (-14.2, y, -44.5)], 'a8a08f', (0, 1, 0))
    for i in range(5):
        x = -10 + i * 8.6
        k.box(x, x + 5, y, y + .55, -49, -46.6, '8b5e44', 'b', top='4c3c2d')
        for j in range(3):
            k.lathe([(.4, y + .55), (.85, y + 1.1), (.4, y + 1.7), (0, y + 1.85)], k.rng.choice(['56773f', '648548', '4b6a39']), 6, x + .9 + j * 1.6, -47.8, vary=.12)


def emergency(k):
    """Seven levels under a round helipad deck carried on raking struts."""
    p = [(-33, -34.5), (-14.2, -44.5), (-14.2, -56.3), (-66.4, -62), (-68.3, -35.7)]
    h, n = 4.35, 7
    top = h * n
    a, b, c, d, e = p
    wall(k, b, c, 13.1, 4, h, WHITE, 'b7bbb8', 6, skirt=12.5)
    wall(k, c, d, 0, n, h, WHITE, 'b7bbb8', 6.6, blank=(0, 7))
    wall(k, d, e, 0, n, h, WHITE, 'b7bbb8', 6.6)
    wall(k, e, (-33, -33), 0, n, h, WHITE, 'b7bbb8', 7.1, blank=(4,))
    wall(k, (-33.4, -33), (-34, -.8), 0, 6, h, WHITE, 'b7bbb8', 8)
    k.face([(x, top + .1, z) for x, z in [e, (-33, -33), (-14.2, -33), b, c, d]], '8d918e', (0, 1, 0))
    k.face([(-14.2, 26, -33), (-14.2, 26, -44.5), (-14.2, top + .5, -44.5), (-14.2, top + .5, -33)], WHITE, (1, 0, 0))
    k.face([(-33, 26, -33), (-14.2, 26, -33), (-14.2, top + .5, -33), (-33, top + .5, -33)], WHITE, (0, 0, 1))
    # Ambulance court on the street side with a red lit sign.
    with k.at(-50.5, -34.2, -.045):
        k.box(-12, 12, 4.2, 5.4, 0, 8.6, 'e4e4df', '', top='9ea3a1')
        k.box(-12.05, 12.05, 4.3, 5.3, 8.6, 8.75, 'b23a30', 'nb')
        letters(k, '응급센터', 0, 4.38, 8.82, .86, 'fff6ea', True, .14)
        k.box(-13, 13, -6, .08, 0, 11, '9d978c', 'nb', foot='69645b')
        for x in (-11, 0, 11):
            k.box(x - .3, x + .3, .08, 4.2, 7.4, 8.0, 'cfcfc9', 'bt')
        for i in range(6):
            quad(k, -9 + i * 3, -6.2 + i * 3, .1, 3.6, .2, ['ab8f61', 'ab8f61', 'f2e0b6', 'f2e0b6'], True)
            k.box(-9.1 + i * 3, -8.98 + i * 3, .1, 3.7, .2, .4, FRAME, 'nbt')
    # Helipad: octagonal deck, safety net, painted circle and letter, beacon lights.
    cx, cz, y, r = -47, -48, top + 4.2, 11.5
    k.lathe([(1.0, y - .7), (r, y - .5), (r, y), (0, y)], '7b8482', 24, cx, cz)
    k.lathe([(r, y - .15), (r + 1.6, y + .12)], 'aab3b1', 24, cx, cz)
    for ra, rb, c in ((r - .75, r - 1.15, 'f1efe6'), (6.6, 6.0, 'e3bc3f')):
        for i in range(28):
            s, t = tau * i / 28, tau * (i + 1) / 28
            k.face([(cx + ra * sin(s), y + .03, cz + ra * cos(s)), (cx + ra * sin(t), y + .03, cz + ra * cos(t)),
                    (cx + rb * sin(t), y + .03, cz + rb * cos(t)), (cx + rb * sin(s), y + .03, cz + rb * cos(s))], c, (0, 1, 0))
    for u0, u1, v0, v1 in ((-2, -1.3, -2.4, 2.4), (1.3, 2, -2.4, 2.4), (-1.3, 1.3, -.35, .35)):
        k.face([(cx + u0, y + .04, cz + v0), (cx + u1, y + .04, cz + v0), (cx + u1, y + .04, cz + v1), (cx + u0, y + .04, cz + v1)], 'f1efe6', (0, 1, 0))
    for i in range(8):
        s = tau * (i + .5) / 8
        k.beam((cx + 5.5 * sin(s), top, cz + 5.5 * cos(s)), (cx + 10 * sin(s), y - .5, cz + 10 * cos(s)), .3, .3, 'c9cecb', ends=False)
        k.box(cx + 11.1 * sin(s) - .12, cx + 11.1 * sin(s) + .12, y, y + .22, cz + 11.1 * cos(s) - .12, cz + 11.1 * cos(s) + .12, 'e8f3c8', 'b', glow=True)
    k.box(-34.5, -28.5, top, top + 5.4, -48, -41, 'c3c7c4', 'b', top='868a87')
    k.box(-36.2, -34.5, y - .3, y, -46.5, -43, 'b9bfbc', '')


if __name__ == '__main__':
    kit = Kit('Wonju Severance Hospital', (.95, .8, .55), .66, .04, 61)
    wards(kit)
    outpatients(kit)
    trauma(kit)
    emergency(kit)
    kit.save('hospital-wonju-severance')
