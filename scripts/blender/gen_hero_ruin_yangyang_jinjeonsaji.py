"""Three storey pagoda of the Jinjeonsa temple site, Yangyang, with its carved
heavenly beings, eight guardians and four Buddhas, on a terraced hillside.

python3 scripts/blender/gen_hero_ruin_yangyang_jinjeonsaji.py
Game frame: metres, +Y up, front facing +Z, origin at the pagoda, y = 0 on the
natural slope there.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ruin_wonju_geodonsaji import GRANITE, Ruin, mix, noise, tone  # noqa: E402

m = Ruin('ruin-yangyang-jinjeonsaji', 12)
TOP = 2.1
m.gain = .72
STONE = 'aca592'
RELIEF = 'bbb4a2'
# Height of the hillside below the front wall, metres down for metres out.
SLOPE = [(7.5, -1.45), (12, -2.3), (16, -3.2), (20, -4.2), (25, -5.7), (30, -6.8), (36, -8.0)]


def slope(z):
    for (a, p), (b, q) in zip(SLOPE, SLOPE[1:]):
        if z <= b:
            return p + (q - p) * (z - a) / (b - a)
    return SLOPE[-1][1]


def disc(x, y, z, rx, ry, color, n=10):
    m.face([(x + rx * cos(i * tau / n), y + ry * sin(i * tau / n), z) for i in range(n)], color)


def lotus(y, w, n=5):
    for i in range(n):
        m.blob(-w / 2 + w * (i + .5) / n, y, 0, w / n * .52, .035, .04, tone(RELIEF, .96), 5, 3, 0, True)


def heavenly(x, y, h, turn):
    """Seated heavenly being with a double halo and a flying scarf."""
    m.frame, keep = (*shift(x, y), *m.frame[3:]), m.frame
    disc(0, h * .5, .004, h * .33, h * .46, '8b8475')
    disc(0, h * .78, .008, h * .19, h * .19, '9d9686', 8)
    lotus(.035, h * .85, 4)
    m.blob(0, h * .2, 0, h * .36, h * .1, .055, RELIEF, 6, 3, 0, True)
    m.blob(0, h * .44, 0, h * .15, h * .2, .055, RELIEF, 6, 3, 0, True)
    m.blob(0, h * .78, .008, h * .1, h * .13, .055, tone(RELIEF, 1.06), 6, 3, 0, True)
    for s in (-1, 1):
        e = h * (.36 if s == turn else .27)
        m.tube([(s * h * .14, h * .56, .03), (s * h * .27, h * .4, .045), (s * h * (.03 if s != turn else .24), e, .05)], [.022, .02, .016], RELIEF, 4)
        m.tube([(s * h * .2, h * .66, .015), (s * h * .42, h * .74, .02), (s * h * .47, h * .4, .02), (s * h * .56, h * .18, .015)], [.008, .013, .013, .005], tone(RELIEF, .95), 3)
    m.frame = keep


def shift(x, y):
    fx, fy, fz, a, k = m.frame
    return fx + k * x * cos(a), fy + k * y, fz - k * x * sin(a)


def guardian(x, y, h, i):
    """One of the eight legions: armour, spread knees, helmet and weapon, seated on cloud."""
    m.frame, keep = (*shift(x, y), *m.frame[3:]), m.frame
    disc(0, h * .76, .006, h * .2, h * .2, '8e8778', 9)
    for u, v, r in ((-.3, .06, .13), (0, .03, .15), (.3, .06, .13)):
        m.blob(u * h, v * h + .02, 0, r * h, .05, .05, tone(RELIEF, .9), 5, 3, 0, True)
    for s in (-1, 1):
        m.blob(s * h * .19, h * .2, 0, h * .17, h * .1, .075, RELIEF, 6, 3, 0, True)
        m.blob(s * h * .18, h * .56, 0, h * .075, h * .08, .07, tone(RELIEF, 1.04), 5, 3, 0, True)
        up = (i + (s > 0)) % 3 != 0
        m.tube([(s * h * .2, h * .55, .04), (s * h * .31, h * (.42 if up else .36), .06), (s * h * (.27 if up else .1), h * (.62 if up else .3), .06)], [.03, .027, .024], RELIEF, 4)
        m.tube([(s * h * .1, h * .92, .01), (s * h * .33, h * .82, .02), (s * h * .4, h * .5, .02), (s * h * .43, h * .18, .015)], [.006, .014, .014, .005], tone(RELIEF, .94), 3)
    m.blob(0, h * .43, 0, h * .16, h * .2, .085, RELIEF, 7, 3, 0, True)
    m.blob(0, h * .33, .03, h * .13, h * .045, .06, tone(RELIEF, 1.1), 6, 3, 0, True)
    m.blob(0, h * .75, .01, h * .095, h * .12, .075, tone(RELIEF, 1.08), 7, 3, 0, True)
    m.blob(0, h * .87, .01, h * (.05 + .02 * (i % 2)), h * .055, .055, tone(RELIEF, 1.02), 5, 3, 0, True)
    s = 1 if i % 2 else -1
    if i % 4 < 2:
        m.tube([(s * h * .27, h * .22, .07), (s * h * .28, h * .95, .06)], [.013, .009], tone(RELIEF, 1.1), 4)
    else:
        m.tube([(s * h * .27, h * .6, .07), (s * h * .1, h * .98, .04)], [.015, .007], tone(RELIEF, 1.1), 4)
    m.frame = keep


def buddha(h, i):
    disc(0, h * .5, .004, h * .4, h * .47, '8b8475', 12)
    disc(0, h * .47, .007, h * .33, h * .38, 'a09988', 12)
    disc(0, h * .74, .01, h * .2, h * .2, '8b8475', 10)
    lotus(.05, h * .84, 5)
    m.blob(0, h * .185, 0, h * .36, h * .1, .095, RELIEF, 8, 3, 0, True)
    m.blob(0, h * .42, 0, h * .175, h * .22, .1, RELIEF, 7, 3, 0, True)
    m.blob(0, h * .73, .01, h * .1, h * .125, .09, tone(RELIEF, 1.07), 7, 3, 0, True)
    m.blob(0, h * .87, .01, h * .055, h * .045, .06, tone(RELIEF, .97), 5, 3, 0, True)
    for s in (-1, 1):
        high = (i == 1 and s < 0) or i in (2, 3)
        m.tube([(s * h * .17, h * .55, .05), (s * h * .27, h * .36, .075), (s * h * .07, h * (.43 if high else .25), .11)], [.035, .032, .026], RELIEF, 5)
    if i == 1:
        m.blob(0, h * .42, .09, .03, .035, .035, tone(RELIEF, 1.12), 5, 3, 0, True)


def pagoda():
    k = 5.04 / 5.18
    m.at(0, TOP, 0, 0, k)
    c = STONE
    m.tier(3.25, -.3, .1, tone(c, .93))
    m.tier(2.95, .1, .2, c, -.03)
    w, y0, y1 = 2.62, .2, .74
    m.tier(w, y0, y1, tone(c, .88), low=.86, cap=False)
    m.pillars(w, y0, y1, 'b4ad9b', [-w / 2 + .08, 0, w / 2 - .08], .15, .035)

    def one(s):
        for i, x in enumerate((-.6, .6)):
            heavenly(x, y0 + .02, .5, 1 if (i + s) % 2 else -1)
    m.bay_all(w / 2, one)
    m.under(w, 2.92, y1, tone(c, .5))
    m.tier(2.92, y1, y1 + .11, c, cap=False)
    m.tier(2.92, y1 + .11, y1 + .17, c, -.24)
    y0, y1, w = .91, 1.93, 2.06
    m.tier(w + .1, y0, y0 + .06, c)
    m.tier(w, y0 + .06, y1, tone(c, .88), low=.86, cap=False)
    m.pillars(w, y0 + .06, y1, 'b4ad9b', [-w / 2 + .08, 0, w / 2 - .08], .15, .035)

    def two(s):
        for i, x in enumerate((-.475, .475)):
            guardian(x, y0 + .08, .88, s * 2 + i)
    m.bay_all(w / 2, two)
    m.under(w, 2.34, y1, tone(c, .5))
    m.tier(2.34, y1, y1 + .11, c, cap=False)
    m.tier(2.34, y1 + .11, y1 + .16, c, -.22)
    m.tier(1.26, y1 + .16, y1 + .22, c)
    y = y1 + .22
    for n, (w, h, roof, t) in enumerate(((1.1, .92, 1.92, .115), (.94, .28, 1.68, .1), (.83, .26, 1.46, .09))):
        m.tier(w, y, y + h, tone(c, .95), low=.88, cap=False)
        m.pillars(w, y, y + h, 'b6af9e', [-w / 2 + .06, w / 2 - .06], .12, .02)
        if n == 0:
            m.bay_all(w / 2, lambda s: (m.frame.__class__, set_up(y), buddha(.86, s), set_up(-y)))
        y = m.eaves(roof, y + h, .3, w * .84, .06, t, c, 5, .042, w)
    m.tier(.42, y, y + .06, c)
    m.tier(.5, y + .06, y + .17, c, .03)
    m.lathe(0, 0, [(.12, y + .17), (.05, y + .171, '45413a'), (.0, y + .172, '45413a')], c, 8, False, False)
    return (y + .17) * k + TOP


def set_up(d):
    x, y, z, a, k = m.frame
    m.frame = (x, y + k * d, z, a, k)


def terrace():
    m.at()
    X, B, F = 11, -7.5, 7.5
    xs = [-X, -8, -5, -2.4, 0, 2.4, 5, 8, X]
    m.lawn(xs, [B, -5, -2.4, 0, 2.4, 5, F], lambda x, z: TOP - .02 + .06 * noise(x * .7, z * .7),
           bare=lambda x, z: .8 if max(abs(x), abs(z)) < 2.6 or (abs(x) < .9 and z > 0) else .08)
    for a, b in ((-X, -1.45), (1.45, X)):
        m.rubble((a, F), (b, F), -2.1, TOP + .06, .9)
    m.rubble((-X, B), (-X, F), -.8, TOP + .06, .95)
    m.rubble((X, F), (X, B), -2.4, TOP + .06, .95)
    # Low bank wall at the back and the seats of a hall that stood there.
    m.rubble((-X, B), (X, B), TOP - .1, TOP + .8, .7)
    m.lawn([-X, -5.5, 0, 5.5, X], [B - 3.6, B - .1], lambda x, z: TOP + .78)
    for i in range(6):
        for z in (-6.3, -4.1):
            m.footing(-8 + 3.2 * i, z, .4, TOP, i % 2 == 0)
    # Kerb round the pagoda, low rail, board, lamp posts.
    e = 2.3
    for s in range(4):
        def kerb(_):
            for i in range(4):
                m.block(-e + i * e / 2 + .01, -e + (i + 1) * e / 2 - .01, 0, .14, -.24, 0, m.pick(GRANITE), 'st')
        m.at(0, TOP, 0)
        m.bay(s, e, kerb)
    m.at(0, TOP, 0)
    e = 3.6
    ps = [(-1, e), (-e, e), (-e, 0), (-e, -e), (0, -e), (e, -e), (e, 0), (e, e), (1, e)]
    for a, b in ps:
        m.block(a - .06, a + .06, -.1, .78, b - .06, b + .06, 'a9a18f')
    for p, q in zip(ps, ps[1:]):
        for h in (.35, .66):
            m.tube([(p[0], h, p[1]), (q[0], h, q[1])], [.026, .026], '6f5e49', 4)
    m.at(-5.6, TOP, 5.2, .2)
    for x in (-.8, .8):
        m.block(x - .05, x + .05, -.1, 1.0, -.05, .05, '55483a')
    m.face([(-1, .8, .32), (1, .8, .32), (1, 1.24, -.32), (-1, 1.24, -.32)], 'c9c5b6')
    m.face([(-.9, .836, .28), (.9, .836, .28), (.9, 1.225, -.27), (-.9, 1.225, -.27)], '5d675d')


def approach():
    """Stair through the wall, then stone steps and grass down to the village road."""
    m.at()
    n = 13
    z = 7.4
    for i in range(n):
        y = TOP - .3 * i
        m.block(-1.4, 1.4, y - .5, y, z, z + .36, m.pick(GRANITE, .1), 'sewt', .7)
        z += .34
    for s in (-1, 1):
        for i in range(4):
            y = TOP + .2 - 1.02 * i
            m.block(s * 1.65 - .22, s * 1.65 + .22, y - 2.2, y, 7.4 + 1.1 * i, 7.4 + 1.1 * (i + 1), m.pick(GRANITE, .1), 'sewt')
    while z < 34:
        y = slope(z) + .24 + .3 * min(1, (z - 11) / 6)
        w = m.rng.uniform(1.15, 1.4)
        x = .5 * sin(z * .12)
        m.block(x - w, x + w, y - .6, y, z - .35, z + .4, m.pick(GRANITE, .13), 'sewt', .7, .02)
        z += 1.08


if __name__ == '__main__':
    print('pagoda top', pagoda())
    terrace()
    approach()
    m.save()
