"""Wonju bus terminal, Dangye-dong: the L shaped block with ticket hall, shops and a blind
former cinema on top, and eighteen numbered bus bays along the inner side of the L.

python3 scripts/blender/gen_hero_terminal_wonju.py
node scripts/regional-landmarks/gangwon/finish.mjs terminal-wonju

+Z faces the wide southern avenue. The plan and height follow the regional footprint;
the storey split and the wall finishes are estimates.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402
import gen_hero_lit_wonju_parkkyongni  # noqa: E402,F401  (adds two compound vowels to the sign strokes)

W, E, N, S = -54.0, 9.7, -76.2, 41.2
E2, N2 = 45.0, -5.4
PANEL, BAND, COPING, STONE = 'c6c4bc', '7f8587', 'dad8d1', '9c948a'
STEEL, FRAME = '68747b', '39434a'
FLOORS = [6.4, 11.2, 15.8, 20.4, 25.0, 29.6]
TOP = 54.2
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd'}
LINES = {'a': (0, 1, 1, 1), 'b': (1, 1, 1, .5), 'c': (1, .5, 1, 0), 'd': (0, 0, 1, 0), 'e': (0, 0, 0, .5), 'f': (0, .5, 0, 1), 'g': (0, .5, 1, .5)}
# Outline sides: origin of the wall plane, yaw, length, start edge open to the yard.
SIDES = {'south': ((W + E2) / 2, S, 0, E2 - W), 'west': (W, (N + S) / 2, -pi / 2, S - N), 'north': ((W + E) / 2, N, pi, E - W),
         'yard': (E, (N + N2) / 2, pi / 2, N2 - N), 'wing': ((E + E2) / 2, N2, pi, E2 - E), 'east': (E2, (N2 + S) / 2, pi / 2, S - N2)}


def digits(k, text, x, y, z, h, color):
    w, t = h * .5, h * .13
    x -= (len(text) * (w + t * 2) - t * 2) / 2
    for ch in text:
        for s in SEG[ch]:
            a, b, c, d = LINES[s]
            u0, u1, v0, v1 = x + min(a, c) * w - t / 2, x + max(a, c) * w + t / 2, y + min(b, d) * h - t / 2, y + max(b, d) * h + t / 2
            k.face([(u0, v0, z), (u1, v0, z), (u1, v1, z), (u0, v1, z)], color, (0, 0, 1), True)
        x += w + t * 2


def quad(k, a, b, y0, y1, z, color, glow=False, vary=0):
    k.face([(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)], color, glow=glow, vary=vary)


def pane(k, a, b, y0, y1, z, lit):
    if lit:
        quad(k, a, b, y0, y1, z, ['a98f64', 'a98f64', 'e9d3a2', 'e9d3a2'], True)
    else:
        c = k.rng.choice(['43565f', '3b4d57', '4c6069'])
        quad(k, a, b, y0, y1, z, [tint(c, .8), tint(c, .8), tint(c, 1.5), tint(c, 1.5)])


def upper(k, name):
    """Shop storeys with ribbon windows, then the windowless cinema storeys."""
    x, z, yaw, length = SIDES[name]
    with k.at(x, z, yaw):
        n = round(length / 8.2)
        w = length / n
        half = length / 2
        for f, (y0, y1) in enumerate(zip(FLOORS, FLOORS[1:])):
            quad(k, -half, half, y0, y0 + 1.25, .0, [tint(PANEL, .82)] * 2 + [tint(PANEL, .95)] * 2)
            quad(k, -half, half, y0 + 1.25, y0 + 1.42, .1, COPING)
            k.face([(-half, y0 + 1.42, -.45), (half, y0 + 1.42, -.45), (half, y0 + 1.42, .1), (-half, y0 + 1.42, .1)], COPING, (0, 1, 0))
            k.face([(-half, y1, -.45), (half, y1, -.45), (half, y1, 0), (-half, y1, 0)], tint(BAND, .5), (0, -1, 0))
            for i in range(n):
                a = -half + i * w
                # Upper shop floors are mostly empty, so few of them are lit.
                lit = k.rng.random() < (.6 if f == 0 else .1)
                pane(k, a + .34, a + w / 2, y0 + 1.42, y1, -.42, lit)
                pane(k, a + w / 2, a + w - .34, y0 + 1.42, y1, -.42, lit and f == 0)
                k.box(a + w / 2 - .05, a + w / 2 + .05, y0 + 1.42, y1, -.42, -.28, FRAME, 'nbt')
        for i in range(n + 1):
            a = -half + i * w
            k.box(max(-half, a - .34), min(half, a + .34), FLOORS[0], FLOORS[-1], -.45, .16, tint(PANEL, 1.02), 'nbt', foot=tint(PANEL, .84))
        # Cinema volume: three courses of cassettes with dark joints and a few slits.
        y = FLOORS[-1]
        k.box(-half - .15, half + .15, y, y + .9, -.3, .3, BAND, 'n')
        quad(k, -half, half, y + .9, TOP, 0, '5f6568')
        courses = [y + .9 + (TOP - y - .9) * i / 5 for i in range(6)]
        for j, (a0, a1) in enumerate(zip(courses, courses[1:])):
            for i in range(n):
                a = -half + i * w
                c = mix(PANEL, 'a9b0b1', (.15, .5, .28, .7, .4)[(i * 3 + j * 2) % 5])
                quad(k, a + .07, a + w - .07, a0 + .07, a1 - .05, .07, [tint(c, .92)] * 2 + [tint(c, 1.04)] * 2, vary=.02)
                if j in (1, 3) and (i + j) % 4 == 1:
                    pane(k, a + 1.2, a + 1.9, a0 + .7, a1 - .7, .1, False)
        k.box(-half - .3, half + .3, TOP, TOP + 1.8, -.5, .4, COPING, 'b', foot=tint(COPING, .8))


def street(k, name, glazed):
    """Ground floor of one side: stone piers with shop glazing, or a plain stone wall."""
    x, z, yaw, length = SIDES[name]
    with k.at(x, z, yaw):
        n = round(length / (7 if name == 'south' else 8))
        w, half, top = length / n, length / 2, FLOORS[0]
        quad(k, -half, half, -7, .5, .12, [tint(STONE, .5)] * 2 + [tint(STONE, .85)] * 2)
        k.box(-half, half, .38, .5, -1.0, .22, tint(STONE, 1.1), 'n')
        quad(k, -half, half, top - 1.5, top, 0, [tint(BAND, .85)] * 2 + [BAND] * 2)
        k.face([(-half, 4.9, -.9), (half, 4.9, -.9), (half, 4.9, 0), (-half, 4.9, 0)], tint(BAND, .5), (0, -1, 0))
        k.box(-half - .1, half + .1, top - .2, top + .05, -.4, .5, COPING, 'n')
        for i in range(n + 1):
            a = -half + i * w
            for y0, y1, c in ((.5, 2.4, .8), (2.44, 4.9, .95)) if name == 'south' else ((.5, 4.9, .92),):
                k.box(max(-half, a - .5), min(half, a + .5), y0, y1, -.9, .1, tint(STONE, c), 'nbt', vary=.05)
        for i in range(n):
            a = -half + i * w + .5
            if glazed(i, n):
                for j in range(3):
                    s = (w - 1) / 3
                    pane(k, a + j * s, a + (j + 1) * s, .5, 4.9, -.85, True)
                    if j:
                        k.box(a + j * s - .05, a + j * s + .05, .5, 4.9, -.85, -.72, FRAME, 'nbt')
                k.box(a, a + w - 1, 3.1, 3.22, -.85, -.7, FRAME, 'n')
                k.box(a, a + w - 1, 3.75, 4.6, -.3, .06, ('5d7486', '8b5f4c', '6c7a5a', '7a6b80')[i % 4], 'n', vary=.08)
                quad(k, a, a + w - 1, 4.6, 4.9, -.2, tint(BAND, .5))
            else:
                quad(k, a, a + w - 1, .5, 4.9, -.4, [tint(STONE, .72)] * 2 + [tint(STONE, .9)] * 2)
                for j in range(4):
                    k.box(a + 1, a + w - 2, 2.9 + .36 * j, 3.06 + .36 * j, -.4, -.28, STEEL, 'n')


def entrance(k):
    """Main south doors under a deep canopy, up a flight from the avenue pavement."""
    with k.at(-4.5, S, 0):
        w = 14
        k.box(-w, w, -.6, .5, .1, 5.2, 'b3aca1', 'nb', foot='8d867c')
        k.steps(-w, w, 5.2, 10.4, -3.2, .5, 16, 'aea69a', -7)
        for s in (-1, 1):
            k.box(s * w - .5, s * w + .5, -7, 1.3, .1, 10.6, STONE, 'nb', foot=tint(STONE, .55))
            k.rail([(s * w, 1.3, .3), (s * w, 1.3, 10.4)], STEEL, 1, 2.5, 1)
        for x in (-5, 5):
            k.rail([(x, .5, 5.2), (x, -3.2, 10.4)], 'aab2b5', 1.0, 1.9, 1, .06)
        # Two storey glazed lobby set in a projecting frame.
        k.box(-w, w, 10.9, 12.0, 0, 3.2, COPING, 'n')
        for s in (-1, 1):
            k.box(s * w - .6, s * w + .6, .5, 10.9, 0, 3.2, COPING, 'nbt', foot=tint(COPING, .85))
        n = 11
        for i in range(n):
            a = -w + .6 + i * (2 * w - 1.2) / n
            b = a + (2 * w - 1.2) / n
            for y0, y1 in ((.5, 3.2), (4.5, 7.6), (7.7, 10.9)):
                quad(k, a, b, y0, y1, .3, ['a88b5c', 'a88b5c', 'f0dcae', 'f0dcae'], True)
            k.box(a - .06, a + .06, .5, 10.9, .3, .55, FRAME, 'nbt')
        for y in (3.2, 7.6):
            k.box(-w + .6, w - .6, y, y + .16, .3, .6, FRAME, 'n')
        k.box(-w - 1.5, w + 1.5, 3.36, 4.0, .2, 6.4, 'cfd2d0', '', top='8d9494')
        for i in range(9):
            x = -w + 1.4 + i * (2 * w - 2.8) / 8
            k.box(x - .5, x + .5, 3.32, 3.35, 3, 4, 'fff1cd', 't', glow=True)
        k.box(-12, 12, 12.0, 14.9, 2.2, 2.75, '3c4a55', 'b')
        letters(k, '원주종합버스터미널', 0, 12.45, 2.8, 2.0, 'f4efe2', True, .12)
        for x in (-10, 10):
            k.post(x, 5.6, .24, .5, 3.4, 'c9cccb', 10, False)
    with k.at((W + E) / 2, N, pi):
        k.box(-7, 7, -7, .5, .1, 3.4, 'b3aca1', 'nb')
        k.steps(-7, 7, 3.4, 5.5, -.9, .5, 6, 'aea69a', -5)
        k.box(-8, 8, 4.0, 4.6, 0, 5, 'cfd2d0', '', top='8d9494')
        for x in (-6.8, 6.8):
            k.post(x, 4.4, .2, -5, 4.0, 'c9cccb', 10, False)
        for i in range(7):
            quad(k, -6.3 + i * 1.8, -4.6 + i * 1.8, .5, 3.6, .16, ['a88b5c', 'a88b5c', 'f0dcae', 'f0dcae'], True)
        k.box(-9, 9, 6.35, 8.4, .1, .45, '3c4a55', 'n')
        letters(k, '원주종합버스터미널', 0, 6.55, .5, 1.5, 'f4efe2', True, .12)


def coach(k, x, z, color):
    """A plain parked coach, nose to the platform."""
    with k.at(x, z, pi / 2, .06):
        k.box(-1.22, 1.22, .42, 1.55, -11.5, 0, color, '', foot=tint(color, .7))
        k.box(-1.2, 1.2, 1.55, 2.85, -11.4, -.12, '27333b', 'bt')
        k.box(-1.24, 1.24, 2.85, 3.3, -11.5, -.05, 'e8e8e4', '')
        k.box(-1.23, 1.23, 1.05, 1.2, -11.4, .02, 'e9e6dc', 'bt')
        for i in range(6):
            for s in (-1, 1):
                k.box(s * 1.2 - .03, s * 1.2 + .03, 1.55, 2.85, -10 + i * 1.9, -9.86 + i * 1.9, tint(color, .9), 'bt')
        for zz in (-2.4, -8.6):
            for s in (-1, 1):
                with k.at(s * 1.13, zz, s * pi / 2, .5):
                    k.face([(.5 * cos(tau * i / 10), .5 * sin(tau * i / 10), .13) for i in range(10)], '1d1f21', (0, 0, 1))
                    k.face([(.26 * cos(tau * i / 8), .26 * sin(tau * i / 8), .15) for i in range(8)], 'a9adae', (0, 0, 1))
        for s in (-1, 1):
            quad(k, s * .9 - .22, s * .9 + .22, .68, .9, .03, 'fff4d8', True)


def yard(k):
    """Platform, numbered canopy bays and the marked apron inside the L."""
    n, z0, z1 = 18, N + .7, N2 - .7
    p = (z1 - z0) / n
    k.box(E, E + 5.6, -4, .24, N, N2, 'a8a59d', 'bw', foot='77746d')
    k.face([(E + 5.6, .06, N), (E + 5.6, .06, N2), (E + 27, .06, N2), (E + 27, .06, N)], '565a5c', (0, 1, 0))
    k.face([(E + 27, .06, N), (E + 27, .06, N2), (E + 32, -2, N2), (E + 32, -2, N)], '4d5153', (1, 1, 0))
    k.face([(E + 5.6, .06, N), (E + 27, .06, N), (E + 32, -2, N), (E + 5.6, -2, N)], '4d5153', (0, 0, -1))
    # Glazed waiting hall behind the platform.
    m = 18
    for i in range(m):
        a, b = N + .4 + i * (N2 - N - .8) / m, N + .4 + (i + 1) * (N2 - N - .8) / m
        k.face([(E + .06, .24, b), (E + .06, .24, a), (E + .06, 3.6, a), (E + .06, 3.6, b)],
               ['a88b5c', 'a88b5c', 'f0dcae', 'f0dcae'] if i % 5 != 4 else tint(STONE, .9), glow=i % 5 != 4)
        k.box(E, E + .18, .24, 3.6, a - .06, a + .06, FRAME, 'wbt')
    k.box(E, E + .2, 3.6, FLOORS[0], N, N2, BAND, 'wb')
    # Cantilevered canopy with a rising soffit, ribs and a lit bay number each.
    k.face([(E, 4.3, N), (E, 4.3, N2), (E + 10, 5.0, N2), (E + 10, 5.0, N)], 'b9bdbb', (0, -1, 0))
    k.face([(E, 5.0, N), (E, 5.0, N2), (E + 10, 5.35, N2), (E + 10, 5.35, N)], '8b9293', (0, 1, 0))
    k.face([(E + 10, 5.0, N2), (E + 10, 5.0, N), (E + 10, 5.35, N), (E + 10, 5.35, N2)], COPING, (1, 0, 0))
    for z, s in ((N, -1), (N2, 1)):
        k.face([(E, 4.3, z), (E + 10, 5.0, z), (E + 10, 5.35, z), (E, 5.0, z)], COPING, (0, 0, s))
    for i in range(n + 1):
        z = z0 + i * p
        if i % 2 == 0:
            k.beam((E, 4.2, z), (E + 9.8, 4.9, z), .16, .22, STEEL, ends=False)
            k.post(E + 5.0, z, .17, .24, 4.6, 'd4d6d3', 8, False)
        k.box(E + 5.7, E + 18, .06, .075, z - .07, z + .07, 'e6e2d3', 'b')
        if i < n:
            c = z + p / 2
            with k.at(E + 9.6, c, pi / 2, 4.0):
                k.box(-.75, .75, -.1, .95, -.12, .02, '2d4a68', '')
                digits(k, str(n - i), 0, .12, .04, .6, 'f7f3e6')
            k.box(E + 5.75, E + 5.95, .06, .2, c - .9, c + .9, 'd5b34a', 'b')
            if i % 2:
                k.box(E + 3.4, E + 3.9, .62, .7, c - 1.3, c + 1.3, '7f8a90', '')
                for d in (-1, 1):
                    k.box(E + 3.55, E + 3.75, .24, .62, c + d - .05, c + d + .05, STEEL, 'bt')
    for i, c in ((1, '6b4a86'), (5, '3f6b86'), (13, '9a4b42')):
        coach(k, E + 7.2, z0 + (i + .5) * p, c)


def roof(k):
    y = TOP + .9
    k.face([(W, y, S), (E2, y, S), (E2, y, N2), (E, y, N2), (E, y, N), (W, y, N)], '868985', (0, 1, 0))
    for a, b, c, d, h in ((-40, -26, -30, -14, 5), (-22, -8, 12, 26, 5.5), (22, 36, 8, 22, 4), (-44, -34, -66, -54, 3.4)):
        k.box(a, b, y, y + h, c, d, 'a9aba6', 'b', top='7f827e', foot='8f918d')
        for i in range(5):
            k.box(a + 1.5, b - 1.5, y + h * .3 + i * .3, y + h * .3 + .16 + i * .3, d, d + .1, STEEL, 'n')
    for i in range(3):
        x, z = -46 + i * 5, -4
        k.box(x, x + 3.4, y + .4, y + 2.8, z, z + 3.4, 'b8bdbc', '', vary=.06)
        k.post(x + 1.7, z + 1.7, 1.2, y + 2.8, y + 3.2, '596367', 10)


if __name__ == '__main__':
    kit = Kit('Wonju bus terminal', (.95, .78, .5), .66, .05, 41)
    for side in SIDES:
        upper(kit, side)
    street(kit, 'south', lambda i, n: not 5 <= i <= 8)
    street(kit, 'east', lambda i, n: True)
    street(kit, 'west', lambda i, n: i > n - 6)
    street(kit, 'north', lambda i, n: not 3 <= i <= 5)
    street(kit, 'wing', lambda i, n: i % 2 == 0)
    entrance(kit)
    yard(kit)
    roof(kit)
    kit.save('terminal-wonju')
