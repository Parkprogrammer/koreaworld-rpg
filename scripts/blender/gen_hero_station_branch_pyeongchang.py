"""KTX Pyeongchang Station: a three storey hall behind a wall of stacked rock, after the Nosan mountain fortress.

python3 scripts/blender/gen_hero_station_branch_pyeongchang.py
node scripts/regional-landmarks/gangwon/finish.mjs station-branch-pyeongchang

Metres, +Y up, the station square faces +Z (downhill, north). The plan is the mapped footprint.
"""
from math import atan2, floor, hypot, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_rest_hoengseong import Kit, car, lamp, sign, slab, tint  # noqa: E402

BASE = 555.5
# Terrain in the model frame, every 10 m from x -60, z -20.
GROUND = [
    [556.3, 556.8, 557.4, 559.1, 559.7, 560.8, 562.0, 562.5, 562.8, 563.9, 566.1, 568.2, 570.1],
    [554.9, 555.4, 555.9, 557.2, 558.2, 559.5, 560.6, 561.2, 561.5, 562.6, 565.1, 567.3, 569.2],
    [553.4, 554.0, 554.5, 555.4, 556.8, 557.9, 558.8, 559.7, 560.5, 561.6, 563.3, 565.5, 567.7],
    [551.3, 552.5, 553.2, 554.2, 555.4, 556.3, 556.8, 557.9, 559.3, 560.4, 561.4, 563.3, 565.9],
    [549.7, 550.9, 552.1, 553.4, 554.2, 554.8, 555.4, 556.1, 557.1, 558.2, 559.3, 561.1, 563.6],
    [548.6, 549.5, 550.7, 552.4, 553.1, 553.5, 554.1, 554.4, 554.7, 555.6, 557.1, 558.9, 560.9],
    [547.9, 548.5, 549.4, 551.0, 551.6, 552.1, 552.6, 552.6, 552.5, 553.1, 554.6, 556.5, 558.5],
    [547.2, 547.9, 548.5, 549.6, 549.8, 550.1, 550.6, 550.6, 550.6, 551.2, 552.1, 553.9, 556.3],
]
ROCKS = ['9b9284', 'a59c8d', '8a8276', 'b0a696', '948d83', 'a29480', '7f796f', 'b8ad9b']
MORTAR, STEEL, CLOUD = '4f4a44', '5d666c', 'd3d5d1'
COURSE, LEAN = 1.1, .055
BACK, PLAZA = -16.4, 1.0
# Mapped front outline from east to west, as seen from the square from left to right.
FRONT = [(-45.9, 2.2), (-17.4, 2.0), (-6.1, 10.3), (4.8, 14.6), (21.2, 13.0), (44.0, 14.3)]


def lie(x, z):
    u, v = min(11.99, max(0, (x + 60) / 10)), min(6.99, max(0, (z + 20) / 10))
    i, j = floor(u), floor(v)
    u, v = u - i, v - j
    g = GROUND
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v - BASE


def spline():
    """Smooth the outline and return points with their arc length."""
    out = []
    p = [FRONT[0]] + FRONT + [FRONT[-1]]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(8):
            t = i / 8
            out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t * .8 + (2 * a[k] * .8 - (6 - .8 * 1) * b[k] + (6 - .8 * 2) * c[k] - .8 * d[k]) * t * t
                                   + (-.8 * a[k] + (4 - .8) * b[k] + (.8 - 4) * c[k] + .8 * d[k]) * t ** 3) for k in (0, 1)))
    out.append(FRONT[-1])
    acc, s = [0], 0
    for a, b in zip(out, out[1:]):
        s += hypot(b[0] - a[0], b[1] - a[1])
        acc.append(s)
    return out, acc


PATH, LEN = spline()


def on(s, y=0, off=0):
    """Point on the battered front: arc length s, height y, offset outwards."""
    s = min(LEN[-1], max(0, s))
    i = max(j for j in range(len(PATH) - 1) if LEN[j] <= s + 1e-9)
    a, b = PATH[i], PATH[i + 1]
    d = LEN[i + 1] - LEN[i]
    t = (s - LEN[i]) / d
    # Outward normal, averaged over a short length so the curve has no kinks.
    p, q = PATH[max(0, i - 1)], PATH[min(len(PATH) - 1, i + 2)]
    nx, nz = -(q[1] - p[1]), q[0] - p[0]
    m = hypot(nx, nz)
    o = off - LEAN * max(0, y)
    return a[0] + (b[0] - a[0]) * t + nx / m * o, y, a[1] + (b[1] - a[1]) * t + nz / m * o


def at_x(x):
    i = max(j for j in range(len(PATH) - 1) if PATH[j][0] <= x + 1e-9)
    a, b = PATH[i], PATH[i + 1]
    return LEN[i] + (LEN[i + 1] - LEN[i]) * (x - a[0]) / (b[0] - a[0])


HALL = (at_x(-13.5), at_x(15.5))


def top(s):
    """The wall climbs to the west in steps, like a rampart following a ridge."""
    if s < HALL[0]:
        t = s / HALL[0]
        return COURSE * (9 + round(t * 3))
    t = (s - HALL[1]) / (LEN[-1] - HALL[1])
    return COURSE * (16 if t > .55 else 15)


def stone(k, place, s0, s1, y0, y1, first=False):
    """One dressed rock: uneven face, visible top and one return."""
    r = k.rng
    c = tint(r.choice(ROCKS), r.uniform(.9, 1.1))
    d = r.uniform(.14, .42)
    j = .045
    a, b, u, v = s0 + j, s1 - j, y0 + j, y1 - j
    w = [d + r.uniform(-.07, .07) for _ in range(4)]
    f = [place(a, u, w[0]), place(b, u, w[1]), place(b, v, w[2]), place(a, v, w[3])]
    k.face(f, [tint(c, .84), tint(c, .84), tint(c, 1.06), tint(c, 1.06)])
    k.face([f[3], f[2], place(b, v, 0), place(a, v, 0)], tint(c, 1.18))
    if first or r.random() < .6:
        k.face([f[0], f[3], place(a, v, 0), place(a, u, 0)], tint(c, .62))
    if r.random() < .5:
        k.face([f[2], f[1], place(b, u, 0), place(b, v, 0)], tint(c, .7))


def rampart(k, place, s0, s1, height, foot, bay=5.6, slots=(4, 9), wide=2.3):
    """Courses of rock from s0 to s1 with deep slot windows on two floors."""
    n = max(1, round((s1 - s0) / bay))
    bay = (s1 - s0) / n
    for i in range(n):
        a = s0 + i * bay
        h = min(height(a + .1), height(a + bay - .1))
        low = foot(a + bay / 2)
        rows = round(h / COURSE)
        k.face([place(a, low - 2, 0), place(a + bay, low - 2, 0), place(a + bay, h, 0), place(a, h, 0)], MORTAR)
        g0, g1 = a + bay * .36, a + bay * .36 + 1.15
        for q in range(-3, rows):
            y = q * COURSE
            if y + COURSE < low - .15:
                continue
            pair = next((t for t in slots if q in (t, t + 1)), None)
            gap = pair is not None and pair * COURSE > low + 1.2 and pair + 2 < rows
            # Courses overlap the window bays so that no joint runs through the wall.
            left = right = (q % 3) * .85
            if i == 0 or height(a - .1) < y + COURSE:
                left = 0
            if i == n - 1 or height(a + bay + .1) < y + COURSE:
                right = 0
            spans = [(a + left, g0), (g1, a + bay + right)] if gap else [(a + left, a + bay + right)]
            for u, v in spans:
                m = max(1, round((v - u) / wide + k.rng.uniform(-.25, .25)))
                cut = [u] + sorted(u + (v - u) * (t + k.rng.uniform(-.2, .2)) / m for t in range(1, m)) + [v]
                for e, w in zip(cut, cut[1:]):
                    stone(k, place, e, w, y, y + COURSE, e == u)
            if gap and q == pair:
                t = y + 2 * COURSE
                k.face([place(g0, y, .16), place(g1, y, .16), place(g1, t, .16), place(g0, t, .16)], ['22313a', '22313a', '46616f', '46616f'])
                if k.rng.random() < .75:
                    k.face([place(g0 + .1, y + .7, .18), place(g1 - .1, y + .7, .18), place(g1 - .1, t - .15, .18), place(g0 + .1, t - .15, .18)],
                           'a8946a', glow=True)
                for e in (y, t - .06):
                    k.face([place(g0, e, .24), place(g1, e, .24), place(g1, e + .08, .24), place(g0, e + .08, .24)], STEEL)
        # Coping stones along the parapet.
        k.face([place(a, h, .46), place(a + bay, h, .46), place(a + bay, h + .32, .46), place(a, h + .32, .46)], 'bdb4a4')
        k.face([place(a, h + .32, .46), place(a + bay, h + .32, .46), place(a + bay, h + .32, -.7), place(a, h + .32, -.7)], 'c8bfaf')
        k.face([place(a, h, .46), place(a, h, 0), place(a + bay, h, 0), place(a + bay, h, .46)], '6b645a')
        for e, o in ((a, -1), (a + bay, 1)):
            other = height(e + o * .2)
            if other < h - .1 or e in (s0, s1):
                p = [place(e, other if s0 < e < s1 else low, 0), place(e, other if s0 < e < s1 else low, -.7), place(e, h + .32, -.7), place(e, h + .32, .46), place(e, h, .46), place(e, h, 0)]
                k.face(p if o < 0 else p[::-1], 'a0978a')


def body(k):
    ground = lambda s: lie(*on(s)[::2])
    rampart(k, on, 0, HALL[0], top, ground)
    rampart(k, on, HALL[1], LEN[-1], top, ground)
    # Side and rear walls. The rear keeps larger, flatter blocks.
    west, east = on(LEN[-1])[::2], on(0)[::2]

    def side(x0, z0, x1, z1):
        d = hypot(x1 - x0, z1 - z0)
        ux, uz = (x1 - x0) / d, (z1 - z0) / d

        def place(s, y, off):
            o = off - LEAN * max(0, y)
            return x0 + ux * s - uz * o, y, z0 + uz * s + ux * o
        return place, d
    rock, d = side(*west, 41.2, -17.6)
    rampart(k, rock, 0, d, lambda s: COURSE * 16, lambda s: lie(*rock(s, 0, 0)[::2]), 6.2)
    rock, d = side(-46, -15.7, *east)
    rampart(k, rock, 0, d, lambda s: COURSE * 9, lambda s: lie(*rock(s, 0, 0)[::2]), 6)
    for x0, x1, h in ((-46, -14, 9.9), (-14, 16, 15.4), (16, 41.2, 17.6)):
        n = round((x1 - x0) / 5)
        k.face([(x1, 0, BACK), (x0, 0, BACK), (x0, h, BACK), (x1, h, BACK)], '8f887c')
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            for j in range(4):
                y0, y1 = 2 + (h - 2.2) * j / 4, 2 + (h - 2.2) * (j + 1) / 4
                k.face([(b - .05, y0 + .05, BACK - .05), (a + .05, y0 + .05, BACK - .05), (a + .05, y1 - .05, BACK - .05), (b - .05, y1 - .05, BACK - .05)],
                       k.rng.choice(ROCKS), vary=.05)
            if h > 10:
                k.box(a + .8, b - .8, 10, 13, BACK - .12, BACK - .06, '3d5563', 'bts')
                k.face([(b - 1, 10.6, BACK - .14), (a + 1, 10.6, BACK - .14), (a + 1, 12.7, BACK - .14), (b - 1, 12.7, BACK - .14)], '97886a', glow=True)


def strip(k, s0, s1, h, color, n=8, over=0):
    """Flat roof between the front line and the back wall."""
    for i in range(n):
        a, b = on(s0 + (s1 - s0) * i / n, h, over), on(s0 + (s1 - s0) * (i + 1) / n, h, over)
        k.face([a, b, (min(b[0], 39.9), h, BACK), (min(a[0], 39.9), h, BACK)], color, (0, 1, 0), vary=.05)


def roofs(k):
    # Terraces drop with the wall; the hall carries a low glazed lantern.
    n = max(1, round(HALL[0] / 5.6))
    for i in range(n):
        a, b = HALL[0] * i / n, HALL[0] * (i + 1) / n
        h = min(top(a + .1), top(b - .1)) - .7
        p, q = on(max(a, .9), h, -.6), on(b, h, -.6)
        k.face([p, q, (q[0], h, BACK), (p[0], h, BACK)], '84888a', (0, 1, 0), vary=.05)
        k.face([(p[0], h - 1.5, BACK), (p[0], h, BACK), p, (p[0], h - 1.5, p[2])], '8d877c', (-1, 0, 0))
    strip(k, HALL[1], LEN[-1] - 1.5, 15.6, '84888a', 6, -.6)
    k.box(15.9, 16.2, 14, 16.6, BACK, 12, '9b9386', 'bns')
    for x, z, w, d in ((22, -10, 4, 3), (30, -9, 3, 3), (35, 2, 3.4, 2.6), (-30, -9, 3.6, 2.6), (-22, -10, 2.6, 2.6)):
        y = 15.6 if x > 0 else 10
        k.box(x - w / 2, x + w / 2, y, y + 1.7, z - d / 2, z + d / 2, 'b3b7b6', 'b', vary=.05)
        for j in range(3):
            k.box(x - w / 2 + .2, x + w / 2 - .2, y + .4 + j * .4, y + .55 + j * .4, z + d / 2, z + d / 2 + .05, '596064', 'btn')
    # Hall roof: sheet metal plate with a deep glazed edge and raised lantern.
    strip(k, HALL[0] - .4, HALL[1] + .4, 14.9, '9aa2a6', 10, 2.6)
    m = 10
    for i in range(m):
        s, t = HALL[0] - .4 + (HALL[1] - HALL[0] + .8) * i / m, HALL[0] - .4 + (HALL[1] - HALL[0] + .8) * (i + 1) / m
        k.face([on(s, 14.2, 2.6), on(t, 14.2, 2.6), on(t, 14.9, 2.6), on(s, 14.9, 2.6)], CLOUD)
        k.face([on(s, 14.2, 2.6), on(s, 14.2, -1), on(t, 14.2, -1), on(t, 14.2, 2.6)], 'b09268')
        k.face([on(s + .2, 14.17, 1.9), on(s + .2, 14.17, 1.7), on(t - .2, 14.17, 1.7), on(t - .2, 14.17, 1.9)], 'f0ddb0', glow=True)
    k.box(-9, 11, 14.9, 16.2, -12, 1, 'a7b0b3', 'bt')
    for i in range(10):
        a = -9 + 2 * i
        k.face([(a + .1, 15.1, 1.03), (a + 1.9, 15.1, 1.03), (a + 1.9, 16, 1.03), (a + .1, 16, 1.03)], '7e95a0', glow=i % 2 == 0)
        k.face([(a, 16.2, 1.6), (a + 2, 16.2, 1.6), (a + 2, 17, -5.5), (a, 17, -5.5)], '9aa2a6', (0, 1, 0), vary=.04)
        k.face([(a, 17, -5.5), (a + 2, 17, -5.5), (a + 2, 16.2, -12.6), (a, 16.2, -12.6)], '8d9599', (0, 1, 0), vary=.04)
        k.beam((a, 16.27, 1.6), (a, 17.07, -5.5), .08, .1, 'b3babd', ends=False)
    k.box(-9, 11, 16.05, 16.2, 1.45, 1.6, CLOUD, 'n')
    for x, o in ((-9, -1), (11, 1)):
        k.face([(x, 16.2, 1.6), (x, 17, -5.5), (x, 16.2, -12.6)], CLOUD, (o, 0, 0))


def hall(k):
    """Glass front between the two rock walls, three storeys high along the curve."""
    s0, s1 = HALL
    n, back = 18, -1.1

    def pane(s, y, off=0):
        x, _, z = on(s, 0, back + off)
        return x, y, z

    def bar(sa, sb, ya, yb, off, color, glow=False):
        k.face([pane(sa, ya, off), pane(sb, ya, off), pane(sb, yb, off), pane(sa, yb, off)], color, glow=glow)
    rows = [PLAZA, 4.2, 5.2, 9.2, 10, 14.2]
    for i in range(n):
        a, b = s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n
        for j, (y, h) in enumerate(zip(rows, rows[1:])):
            if j in (1, 3):
                bar(a, b, y, h, .02, tint('707a80', .9 + .04 * (i % 4)))
                bar(a, b, h - .16, h, .16, CLOUD)
                continue
            c = ['37535f', '3f5d6a', '314a57'][(i * 5 + j * 2) % 3]
            k.face([pane(a, y), pane(b, y), pane(b, h), pane(a, h)], [tint(c, .65)] * 2 + [tint(c, 1.4)] * 2)
            if (i * 3 + j) % 5 < 3:
                bar(a + .14, b - .14, y + (h - y) * .5, h - .25, .03, tint('9c8c68', k.rng.uniform(.85, 1.15)), True)
            bar(a, b, y + (h - y) * .46, y + (h - y) * .46 + .09, .1, STEEL)
        # Tall fins, every second one deeper.
        d = .5 if i % 2 == 0 else .22
        p = [pane(a - .05, PLAZA, 0), pane(a - .05, PLAZA, d), pane(a + .05, PLAZA, d), pane(a + .05, PLAZA, 0)]
        q = [(x, 14.2, z) for x, _, z in p]
        k.face([p[0], p[1], q[1], q[0]], '8e979b')
        k.face([p[1], p[2], q[2], q[1]], 'c6cbca')
        k.face([p[2], p[3], q[3], q[2]], '7a8387')
    # Returns of the rock walls beside the glass.
    for s, o in ((s0, 1), (s1, -1)):
        p = [on(s, y, 0) for y in (-2, 13.2 if o > 0 else 16.5)]
        g = [pane(s, y) for y in (-2, 13.2 if o > 0 else 16.5)]
        k.face([g[0], p[0], p[1], g[1]], '877f73', (o, 0, 0))
    # Entrance block with two pairs of doors and a steel canopy.
    k.box(-8.5, 9.5, 4.3, 4.75, 9.6, 21.4, 'c4c8c6', '', top='a2a8a9', foot='aeb2b0')
    k.box(-8.5, 9.5, 4.24, 4.3, 20.9, 21.1, 'f0ddb0', 't', glow=True)
    for i in range(9):
        k.box(-8 + i * 2.1, -7.85 + i * 2.1, 4.1, 4.3, 10, 21, 'b09268', 'tn')
    for x in (-7.6, .5, 8.6):
        k.box(x - .2, x + .2, PLAZA, 4.3, 20, 20.4, STEEL, 'bt')
        k.box(x - .36, x + .36, PLAZA, PLAZA + .4, 19.84, 20.56, '8f887c', 'b')
    for x, z in ((-3.4, 12.6), (4.8, 14.2)):
        k.box(x - 2.4, x + 2.4, PLAZA, 4, z - 3, z, '46626f', 'bns', foot='2c3e47')
        for i in range(4):
            a = x - 2.4 + i * 1.2
            k.face([(a, PLAZA, z), (a + 1.2, PLAZA, z), (a + 1.2, 3.5, z), (a, 3.5, z)], ['3c5561'] * 2 + ['7894a1'] * 2)
            k.face([(a + .1, 2.4, z + .02), (a + 1.1, 2.4, z + .02), (a + 1.1, 3.4, z + .02), (a + .1, 3.4, z + .02)], 'b3a274', glow=True)
            k.box(a - .04, a + .04, PLAZA, 3.5, z, z + .1, CLOUD, 'btn')
            k.box(a + .1, a + 1.1, 2.05, 2.13, z, z + .04, CLOUD, 'nwe')
        k.box(x - 2.5, x + 2.5, 3.5, 4.05, z - 3, z + .2, '35424a', 'n')
        k.box(x - 1.5, x + 1.5, PLAZA, PLAZA + .03, z + .3, z + 2.2, '3b3e40', 'b')


def names(k):
    # Station name on the taller rock wall and a smaller one over the canopy.
    s = (HALL[1] + LEN[-1]) / 2 - 1
    x, _, z = on(s, 13)
    p, q = on(s - 4, 13), on(s + 4, 13)
    yaw = atan2(-(q[2] - p[2]), q[0] - p[0])
    with k.at(x, z, yaw):
        for y in (12.62, 14.9):
            k.box(-4.6, 4.6, y, y + .1, .1, .62, STEEL, '')
        k.box(-4.6, 4.6, 12.7, 14.9, .2, .5, '6e675d', 'n')
        sign(k, '평창역', 0, 12.86, .58, 1.85, 'f2efe4', True, 1.45, .12)
    k.box(-3.6, 4.6, 4.75, 6.25, 20.9, 21.1, '2b4a6b', 'b')
    sign(k, '평창역', .5, 4.98, 21.13, 1.05, 'f2efe4', True, 1.35, .12)


def square(k):
    # Paved terrace held above the slope, steps down to the approach road.
    x0, x1, z1 = -24, 15, 28
    slab(k, x0, x1, 0, z1, PLAZA, 'aba598', (13, 9), 6, .07)
    k.box(-2.3, -1.9, PLAZA, PLAZA + .012, 15, z1, 'b99a45', 'b')
    k.box(5.6, 6, PLAZA, PLAZA + .012, 16.6, z1, 'b99a45', 'b')

    def wall(s, y, off):
        return x0 + s, y, z1 + off
    for x, o in ((x0, -1), (x1, 1)):
        def flank(s, y, off, x=x, o=o):
            return x + o * off, y, (4 + s if o < 0 else z1 - s)
        for q in range(-5, 1):
            y = PLAZA - 1 + q * .8
            for i in range(10):
                if y + .8 > lie(x, flank(2.4 * i + 1.2, 0, 0)[2]) - .3:
                    stone(k, flank, 2.4 * i, 2.4 * i + 2.4, y, y + .8, i == 0)
    for a, b in ((0, 13), (31, 39)):
        for q in range(-5, 1):
            y = PLAZA - 1 + q * .8
            if y + .8 < min(lie(x0 + a, z1), lie(x0 + b, z1)) - .6:
                continue
            m = round((b - a) / 2)
            for i in range(m):
                stone(k, wall, a + (b - a) * i / m, a + (b - a) * (i + 1) / m, y, y + .8, i == 0)
        k.rail([(x0 + a + .2, PLAZA, z1 - .3), (x0 + b - .2, PLAZA, z1 - .3)], 'b9bfbf', 1.1, 2, 3)
    k.rail([(x0 + .3, PLAZA, 4), (x0 + .3, PLAZA, z1 - .3)], 'b9bfbf', 1.1, 2.4, 3)
    k.steps(-11, 7, z1, z1 + 7.6, -3.2, PLAZA, 24, 'b4ad9f', -7)
    for x in (-11, -5, 1, 7):
        k.beam((x, PLAZA + .95, z1), (x, -2.25, z1 + 7.6), .06, .07, 'c4cac9')
        for t in (0, .33, .67, 1):
            y = PLAZA - 4.2 * t
            k.post(x, z1 + 7.6 * t, .035, y, y + .95, 'c4cac9', 6, False)
    # Planters with pines, benches, lights and bollards.
    for x, z, h in ((-20, 9, 5.6), (-20.6, 20, 6.4), (11.4, 23.4, 5.2)):
        k.box(x - 1.5, x + 1.5, PLAZA, PLAZA + .5, z - 1.5, z + 1.5, '8f887c', 'b', top='4a4031', vary=.05)
        k.pine(x, z, h, (.4, .2), .8, int(z), PLAZA + .4)
    for x, z in ((-15, 12), (-15, 18), (-15, 24), (11, 18.5)):
        k.box(x - .25, x + .25, PLAZA + .4, PLAZA + .5, z - 1.1, z + 1.1, 'a87d52', '')
        for d in (-.8, .8):
            k.box(x - .2, x + .2, PLAZA, PLAZA + .4, z + d - .06, z + d + .06, '4b5054', 'bt')
    for x in (-18, 12.6):
        lamp(k, x, 26, PLAZA, 5.5, 1.1)
    for i in range(8):
        k.post(-10 + i * 2.3, 27.3, .08, PLAZA, PLAZA + .85, '6c7478', 6)
    # Granite name stone at the head of the steps.
    k.box(-22, -17, PLAZA, PLAZA + .4, 25, 26.4, '8f887c', 'b')
    k.box(-21.6, -17.4, PLAZA + .4, PLAZA + 1.9, 25.4, 26, 'a59d90', 'b', vary=.05)
    sign(k, '평창역', -19.5, PLAZA + .68, 26.03, .85, '3a3833', False, 1.3, .13)
    car(k, 22.5, 29, pi / 2, 'c9772e', lie(22.5, 29) + .02)
    car(k, 28.5, 30, pi / 2, 'dcdcd8', lie(28.5, 30) + .02)


if __name__ == '__main__':
    kit = Kit('Pyeongchang Station', (.95, .8, .52), rough=.82, seed=11)
    body(kit)
    roofs(kit)
    hall(kit)
    names(kit)
    square(kit)
    kit.save('station-branch-pyeongchang')
