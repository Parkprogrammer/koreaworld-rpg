"""Stele terrace of the Beopcheonsa temple site, Wonju: the Jigwang national
preceptor stele with its king marked tortoise, picture panel, dragon sides and
crown shaped capstone, inside stone walled hillside terraces.

python3 scripts/blender/gen_hero_ruin_wonju_beopcheonsaji.py
Game frame: metres, +Y up, front facing +Z downhill, origin in front of the
stele, y = 0 on the natural slope there.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ruin_wonju_geodonsaji import GRANITE, RUBBLE, Ruin, mix, noise, tone  # noqa: E402

m = Ruin('ruin-wonju-beopcheonsaji', 41)
UP, LOW = 3.0, 1.0
SZ = -5.2
m.gain = .72
SLATE = '4d5050'


def terraces():
    m.at()
    xs = [-14, -10.5, -7, -3.5, 0, 3.5, 7, 10.5, 14]
    m.lawn(xs, [-11.5, -8.5, -6.5, -4.5, -2.5, .3], lambda x, z: UP + .07 * noise(x * .6, z * .6), bare=lambda x, z: .75 if abs(x) < 4 and z > -9 else .1)
    m.lawn(xs, [.3, 3, 5.6, 8.2], lambda x, z: LOW + .06 * noise(x * .6, z * .6), bare=lambda x, z: .7 if abs(x) < 1.6 else .1)
    # Courses of long dressed blocks for the inner walls, rougher stone below.
    for a, b in ((-14, -1.5), (1.5, 14)):
        dressed((a, .35), (b, .35), LOW - .25, UP, .42)
    for a, b in ((-14, -1.6), (1.6, 14)):
        m.rubble((a, 8.3), (b, 8.3), -2.6, LOW + .06, .82)
    m.rubble((-14.1, -11.5), (-14.1, .35), -2.6, UP + .06, .95)
    m.rubble((-14.1, .35), (-14.1, 8.3), -4.2, LOW + .06, .95)
    m.rubble((14.1, 8.3), (14.1, .35), -1.6, LOW + .06, .95)
    m.rubble((14.1, .35), (14.1, -6), .2, UP + .06, .95)
    # The back and the returns stand above the terrace and hold the hillside.
    dressed((-14, -11.4), (14, -11.4), UP - .1, UP + 1.24, .42)
    m.lawn([-14, -7, 0, 7, 14], [-18, -14.5, -11.6], lambda x, z: UP + 1.2 + .1 * noise(x, z))
    for x in (-13.95, 13.95):
        for r, (y0, y1) in enumerate(((0, .45), (.45, .88), (.88, 1.24))):
            ends = [(x, -11.4), (x, -4.6 - r * 1.35)]
            dressed(*(ends if x > 0 else ends[::-1]), UP + y0, UP + y1, .44)
            dressed(*[(x + (.4 if x > 0 else -.4), z) for _, z in (ends[::-1] if x > 0 else ends)], UP + y0, UP + y1, .44)
    for i in range(6):
        y = LOW + (UP - LOW) * (i + 1) / 6
        m.block(-1.5, 1.5, LOW - .1, y, .25 + .34 * (5 - i), .25 + .34 * (6 - i), m.pick(GRANITE), 'sewt')
    for i in range(14):
        y = LOW - .32 * i
        m.block(-1.6, 1.6, y - .5, y, 8.1 + .36 * i, 8.1 + .36 * (i + 1), m.pick(GRANITE, .1), 'sewt')


def dressed(a, b, y0, y1, h):
    """Regular courses of long blocks, outer side to the right of a -> b."""
    L = hypot(b[0] - a[0], b[1] - a[1])
    ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nx, nz = -uz, ux
    p = lambda u, y, o: (a[0] + ux * u + nx * o, y, a[1] + uz * u + nz * o)
    n = max(1, round((y1 - y0) / h))
    for r in range(n):
        lo, hi = y0 + (y1 - y0) * r / n, y0 + (y1 - y0) * (r + 1) / n
        u = -m.rng.uniform(0, .8)
        while u < L:
            w = m.rng.uniform(.9, 2.0)
            s, e = max(0, u) + .012, min(L, u + w) - .012
            u += w
            if e - s < .08:
                continue
            o = m.rng.uniform(0, .05)
            c = m.pick(GRANITE + ['8f897b'], .13)
            m.face([p(s, lo + .01, o), p(e, lo + .01, o), p(e, hi - .012, o), p(s, hi - .012, o)], [tone(c, .72)] * 2 + [c] * 2)
            if r == n - 1:
                m.face([p(s, hi - .012, o), p(e, hi - .012, o), p(e, hi, -.45), p(s, hi, -.45)], tone(c, 1.1))
    m.face([p(0, y0, -.02), p(L, y0, -.02), p(L, y1 - .05, -.02), p(0, y1 - .05, -.02)], '45423a')


def hall_seats():
    """Seats of the vanished stele hall and of the stupa court to the left."""
    m.at(0, UP, SZ)
    for x in (-3.9, -1.5, 1.5, 3.9):
        for z in (-3.6, 0, 3.6):
            if abs(x) > 2 or z != 0:
                m.footing(x, z, .46, .02)
    # Empty place of the stupa, now kept in the site museum.
    m.at(-9.6, UP, SZ)
    for i in range(4):
        for j in range(4):
            if i in (0, 3) or j in (0, 3):
                m.block(-1.95 + .98 * i, -1.0 + .98 * i, -.1, .16, -1.95 + .98 * j, -1.0 + .98 * j, m.pick(GRANITE, .12), 'sewt', chip=.012)
    for x in (-2.7, 2.7):
        for z in (-2.7, 2.7):
            m.footing(x, z, .4, .02)
    # Carved stones laid out for visitors.
    m.at(0, UP, 0)
    for i in range(12):
        x, z = 7.2 + 1.35 * (i % 4), -9.8 + 1.5 * (i // 4)
        c = m.pick(GRANITE, .1)
        if i % 4 == 0:
            m.lathe(x, z, [(.5, -.05, tone(c, .7)), (.5, .16), (.4, .3), (.28, .34)], c, 8, False)
            for k in range(8):
                a = k * tau / 8
                m.blob(x + .4 * sin(a), .22, z + .4 * cos(a), .13, .1, .09, tone(c, 1.08), 5, 3, a, True)
        elif i % 4 == 2:
            # Curved arch stone from a gate.
            for k in range(4):
                a, b = pi * k / 7, pi * (k + 1) / 7
                q = [(x + r * cos(t), r * sin(t) * .9, z) for r, t in ((.62, a), (.62, b), (.36, b), (.36, a))]
                m.face([(u, v, w + .14) for u, v, w in q], c)
                m.face([(u, v, w - .14) for u, v, w in q[::-1]], tone(c, .7))
                m.face([(q[0][0], q[0][1], z + .14), (q[0][0], q[0][1], z - .14), (q[1][0], q[1][1], z - .14), (q[1][0], q[1][1], z + .14)], tone(c, 1.1))
        else:
            w, h, d = m.rng.uniform(.7, 1.1), m.rng.uniform(.25, .5), m.rng.uniform(.4, .65)
            m.block(x - w / 2, x + w / 2, -.05, h, z - d / 2, z + d / 2, c, chip=.05)
    # Boards without lettering and a low rope fence round the stele.
    m.at(5.4, UP, -1.2, .12)
    for x in (-.8, .8):
        m.block(x - .04, x + .04, -.1, .95, -.04, .04, '4c4741')
    m.face([(-1, .8, .3), (1, .8, .3), (1, 1.2, -.3), (-1, 1.2, -.3)], 'c9c5b6')
    m.face([(-.9, .835, .27), (.9, .835, .27), (.9, 1.18, -.25), (-.9, 1.18, -.25)], '5f6a5f')
    m.at(0, UP, SZ)
    e = 2.75
    ps = [(-1, e), (-e, e), (-e, 0), (-e, -e), (0, -e), (e, -e), (e, 0), (e, e), (1, e)]
    for a, b in ps:
        m.block(a - .05, a + .05, 0, .72, b - .05, b + .05, '6b6a63')
    for p, q in zip(ps, ps[1:]):
        m.tube([(p[0], .64, p[1]), ((p[0] + q[0]) / 2, .52, (p[1] + q[1]) / 2), (q[0], .64, q[1])], [.018] * 3, '55524a', 3)


def picture(w, y0, y1):
    """Head of the slab: a crowded sky over the sacred mountain, in fine low relief."""
    c = '7f8184'
    p = lambda pts: m.face([(x, y, .007) for x, y in pts], tone(c, m.rng.uniform(.88, 1.1)))
    h = y1 - y0
    # Frame of tendrils round the panel.
    for i in range(15):
        x = -w / 2 + w * (i + .5) / 15
        for y in (y0 - .02, y1 + .02):
            m.blob(x, y, .004, .034, .026, .012, c, 5, 3, 0, True)
    # Rays from the sun and moon discs, then the tree on its mountain.
    for s in (-1, 1):
        cx, cy = s * w * .33, y0 + h * .56
        loop = [(cx + .085 * cos(i * tau / 9), cy + .085 * sin(i * tau / 9)) for i in range(9)]
        p(loop)
        m.face([(cx + .055 * cos(i * tau / 5), cy + .055 * sin(i * tau / 5), .011) for i in range(5)], '55575b')
        for i in range(3):
            x, y = s * w * (.42 - .13 * i), y0 + h * (.2 + .05 * (i % 2))
            p([(x - .07, y), (x + .05, y - .015), (x + .08, y + .03), (x, y + .05)])
    p([(-.17, y0 + .02), (.17, y0 + .02), (.09, y0 + h * .3), (0, y0 + h * .42), (-.09, y0 + h * .3)])
    p([(-.018, y0 + h * .4), (.018, y0 + h * .4), (.014, y0 + h * .66), (-.014, y0 + h * .66)])
    for x, y, r in ((0, .84, .075), (-.09, .74, .06), (.09, .74, .06), (-.06, .9, .05), (.06, .9, .05)):
        p([(x + r * cos(i * tau / 7), y0 + h * y + r * .75 * sin(i * tau / 7)) for i in range(7)])
    for s in (-1, 1):
        # Flying figures with trailing scarves.
        x, y = s * .24, y0 + h * .82
        p([(x, y - .02), (x + s * .05, y - .035), (x + s * .17, y + .02), (x + s * .21, y + .06), (x + s * .08, y + .02)][::s])


def stele():
    m.at(0, UP, SZ)
    g = 'aaa290'
    m.block(-1.55, 1.55, -.1, .22, -1.95, 2.05, tone(g, .92), chip=.02)
    m.block(-1.42, 1.42, .22, .34, -1.8, 1.9, g)
    # Cloud scrolls cut in the slab under the feet.
    for s in (-1, 1):
        for i in range(5):
            m.blob(s * 1.42, .24, -1.35 + .68 * i, .22, .08, .05, 'b7af9e', 5, 3, s * pi / 2, True)
    m.at(0, UP + .34, SZ - .05)
    m.turtle(2.35, 2.95, .92, 'king', g, reach=.62, up=.95)
    # Beard braces that prop the raised jaw against the chest.
    for s in (-1, 1):
        m.tube([(s * .13, 1.36, 2.12), (s * .17, .98, 2.1), (s * .2, .55, 1.86)], [.045, .055, .07], g, 5)
    # Lotus saddle.
    m.block(-.95, .95, .72, .98, -.42, .42, 'b0a897')
    for z in (-1, 1):
        for i in range(7):
            m.blob(-.78 + .26 * i, .9, z * .42, .12, .1, .06, 'b9b1a0', 5, 3, 0 if z > 0 else pi, True)
    y0, y1, w, t = .98, 3.68, 1.42, .16
    m.block(-w / 2, w / 2, y0, y1, -t, t, SLATE, low=.9)
    head = y1 - .56
    for s in (0, 2):
        def side(_):
            m.inscription(1.16, y0 + .14, head - .1, .004, '64676b', 17, 4)
            for x in (-w / 2 + .05, w / 2 - .05):
                for i in range(10):
                    m.blob(x, y0 + .16 + .235 * i, .002, .026, .07, .012, '777a7d', 5, 3, 0, True)
            if s == 0:
                picture(w - .2, head, y1 - .07)
        m.bay(s, t, side)
    # A pair of dragons climbs each narrow side through clouds.
    for s in (1, 3):
        def edge(_):
            for v, d in ((y0 + .1, 1), (y0 + 1.42, -1)):
                p = [(d * .075 * sin(i * 1.25), v + .105 * i, .02 + .018 * cos(i * 2.5)) for i in range(11)]
                m.tube(p, [.012] + [.034] * 8 + [.036, .03], '7d8083', 4)
                m.blob(p[-1][0] + d * .03, p[-1][1] + .05, .05, .07, .06, .05, '8a8d90', 6, 3)
            for i in range(12):
                m.blob((-1) ** i * .1, y0 + .14 + .215 * i, 0, .05, .05, .035, '6d7074', 5, 3, 0, True)
        m.bay(s, w / 2, edge)
    crown(y1)


def crown(y):
    """Capstone in the shape of a crown: deep canopy, upturned flower corners, lotus and jewel."""
    c = 'a49c8b'
    m.tier(1.52, y, y + .07, tone(c, .7), .1, d=.5)
    n = 8
    W, D = 2.0, 1.02
    for side in range(4):
        w, d = (W, D) if side % 2 == 0 else (D, W)
        a = side * pi / 2
        ca, sa = cos(a), sin(a)

        def p(t, r, v, lift):
            u = (2 * t - 1)
            e = abs(u) ** 3
            x, z, q = u * w / 2 * r, d / 2 * r * (1 + .06 * e), y + v + lift * e
            return (x * ca + z * sa, q, z * ca - x * sa)
        prof = [(.76, .06, .0), (1.0, .14, .2), (1.03, .24, .3), (.92, .3, .26), (.7, .38, .06), (.4, .52, 0), (.2, .58, 0)]
        for (r0, v0, l0), (r1, v1, l1), k0, k1 in zip(prof, prof[1:], (.45, .66, .95, .9, .92, 1), (.62, 1, 1.05, .96, 1.02, 1.05)):
            for i in range(n):
                t0, t1 = i / n, (i + 1) / n
                q = 1 + m.rng.uniform(-.04, .04)
                m.face([p(t0, r0, v0, l0), p(t1, r0, v0, l0), p(t1, r1, v1, l1), p(t0, r1, v1, l1)], [tone(c, k0 * q)] * 2 + [tone(c, k1 * q)] * 2)
        # Beads and petals along the eave.
        m.bay(side, 0, lambda _: [m.blob(-w / 2 * .62 + w * .62 * i / (6 if w == W else 3), y + .2, d / 2 * 1.02, .06, .05, .03, 'b6ae9d', 5, 3, 0, True) for i in range(7 if w == W else 4)])
    for sx in (-1, 1):
        for sz in (-1, 1):
            a = (pi / 4 if sx * sz > 0 else -pi / 4) + (0 if sz > 0 else pi)
            for u, h, r in ((0, .62, .1), (-.09, .53, .075), (.09, .53, .075)):
                m.blob(sx * .98 + u * cos(a), y + h - .02, sz * .5 - u * sin(a), r, r * 1.35, .06, 'b8b09f', 6, 4, a)
    m.lathe(0, 0, [(.3, y + .56, tone(c, .7)), (.36, y + .64), (.22, y + .7), (.16, y + .73, tone(c, .7)), (.24, y + .8), (.1, y + .86)], 'b2aa99', 10, False)
    for k in range(8):
        a = k * tau / 8
        m.blob(.27 * sin(a), y + .67, .27 * cos(a), .09, .07, .05, 'bdb5a4', 5, 3, a, True)
    m.blob(0, y + .95, 0, .12, .13, .12, 'b9b1a0', 8, 5)
    m.blob(0, y + 1.09, 0, .035, .06, .035, 'b9b1a0', 5, 3)


if __name__ == '__main__':
    terraces()
    hall_seats()
    stele()
    m.save()
