"""Cho Kyung-chul observatory on the Gwangdeoksan ridge, Hwacheon.

python3 scripts/blender/gen_hero_astro_hwacheon_chokyungchul.py
+Z is the entrance side. The drum with the main dome stands on the round plan
at the origin of the site, with the lower wing and the auxiliary dome beside it.
"""
from math import atan2, cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402

m = Sculpt('astro-hwacheon-chokyungchul', 1010, rough=.62)
WHITE, PANEL, FRAME, GLASS = 'e2e4e2', 'aeb4b6', '474d50', '2a3c46'
WOOD = '9a7350'


def dome(x, z, r, y, slit, segs=36, rows=10, open_to=62):
    """Panelled metal dome with raised ribs, an open shutter and the tube inside."""
    half = .34 / r * 1.9
    step = tau / segs

    def p(a, b, rr=r):
        return x + rr * cos(b) * sin(a), y + rr * sin(b), z + rr * cos(b) * cos(a)
    for i in range(segs):
        a, c = slit + half + (tau - 2 * half) * i / segs, slit + half + (tau - 2 * half) * (i + 1) / segs
        for j in range(rows):
            b0, b1 = pi / 2 * j / rows, pi / 2 * (j + 1) / rows
            shade = tone('dfe4e6', .93 + .1 * m.rng.random())
            pts = [p(a, b0), p(c, b0), p(c, b1), p(a, b1)]
            if j == rows - 1:
                m.face(pts[:3], shade)
            else:
                m.face(pts, shade)
        if i % 3 == 0:
            m.cable([p(a, pi / 2 * k / 6, r + .015) for k in range(7)], .045, 'b9c1c4', 4)
    # Shutter opening: dark inside, frame rails, the raised door behind.
    for j in range(rows):
        b0, b1 = pi / 2 * j / rows, pi / 2 * (j + 1) / rows
        q = [p(slit - half, b0, r - .02), p(slit + half, b0, r - .02), p(slit + half, b1, r - .02), p(slit - half, b1, r - .02)]
        deg = 90 * j / rows
        c = '11181d' if 8 < deg < open_to else 'c9d0d3'
        if j == rows - 1:
            m.face(q[:3], c)
        else:
            m.face(q, c)
    for s in (-1, 1):
        w = half * 1.12
        rail = [(x + (r + .08) * cos(b) * sin(slit) + s * r * w * cos(slit), y + (r + .08) * sin(b),
                 z + (r + .08) * cos(b) * cos(slit) - s * r * w * sin(slit)) for b in [pi / 2 * k / 9 for k in range(10)]]
        m.cable(rail, .1, 'c2cacd', 4)
    # Telescope tube seen in the slot.
    a, b = p(slit, .82, r * .35), p(slit, .82, r * 1.0)
    m.cable([a, b], r * .15, 'd8dad6', 10)
    m.cable([p(slit, .82, r * .93), p(slit, .82, r * 1.02)], r * .17, '3b4145', 10)
    # Track ring and skirt.
    m.lathe(x, z, [(r + .02, y - .5), (r + .2, y - .45), (r + .2, y - .05), (r, y + .04)], 'c4cacc', segs, False, cap=False)
    for i in range(segs // 2):
        t = i * tau / (segs // 2)
        m.box((x + (r + .22) * sin(t), y - .26, z + (r + .22) * cos(t)), (.22, .3, .12), '8d9598', t, bottom=False)


def drum(r, y0, y1, base):
    """Curved panel wall with vertical fins and tall slot windows."""
    n = 40
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        mid = (a + b) / 2
        window = i % 5 in (1, 2) and not (4 < i < 36 and cos(mid) < -.6)

        def quad(rr, v0, v1, c, glow=False):
            m.face([(rr * sin(a), v0, rr * cos(a)), (rr * sin(b), v0, rr * cos(b)),
                    (rr * sin(b), v1, rr * cos(b)), (rr * sin(a), v1, rr * cos(a))], c, glow)
        levels = [(y0, 1.1), (1.1, 3.3), (3.3, 5.0), (5.0, 7.2), (7.2, y1)]
        for k, (v0, v1) in enumerate(levels):
            c = tone(base, .94 + .09 * m.rng.random())
            if window and k in (1, 3):
                quad(r - .14, v0, v1, [tone(GLASS, .8)] * 2 + [tone(GLASS, 1.5)] * 2)
                if (i // 5 + k) % 3:
                    quad(r - .11, v1 - .62, v1 - .1, 'ffd9a0', True)
                m.box((r * sin(mid), v0 + .04, r * cos(mid)), (2 * r * sin(tau / n / 2), .08, .3), 'c7cbca', mid)
                m.box((r * sin(mid), v1 - .04, r * cos(mid)), (2 * r * sin(tau / n / 2), .08, .3), 'c7cbca', mid)
            else:
                quad(r, v0, v1, [tone(c, .7 if k == 0 else .93)] * 2 + [c] * 2)
        m.box((r * sin(a), (y1 + 0) / 2, r * cos(a)), (.09, y1 - .2, .2), 'c3c8c8', a, bottom=False)
    for y, t in ((3.95, .22), (7.95, .22), (y1, .36)):
        m.lathe(0, 0, [(r, y - t), (r + .26, y - t), (r + .26, y), (r - .5, y)], 'cfd3d2', 40, False, cap=False)


def windows(x0, x1, z, y0, y1, bays, side=1, axis='x', lit=2):
    w = (x1 - x0) / bays
    yaw = {('x', 1): 0, ('x', -1): pi, ('z', 1): pi / 2, ('z', -1): -pi / 2}[(axis, side)]
    for i in range(bays):
        u = x0 + w * (i + .5)
        at = (lambda d: (u, z + side * d)) if axis == 'x' else (lambda d: (z + side * d, u))
        px, pz = at(.02)
        m.box((px, (y0 + y1) / 2, pz), (w - .34, y1 - y0, .06), tone(GLASS, .85 + .4 * noise(i, y0)), yaw)
        if (i + round(y0)) % (lit + 1):
            px, pz = at(.06)
            m.box((px, y1 - .42, pz), (w - .5, .5, .03), 'ffd9a0', yaw, True)
        for q in (-.5, 0, .5):
            a, b = (u + q * (w - .34), None) if axis == 'x' else (None, u + q * (w - .34))
            px, pz = (a, z + side * .1) if axis == 'x' else (z + side * .1, b)
            m.box((px, (y0 + y1) / 2, pz), (.07, y1 - y0, .14), FRAME, yaw)
        for y in (y0, y0 + (y1 - y0) * .62, y1):
            px, pz = at(.1)
            m.box((px, y, pz), (w - .28, .07, .16), FRAME, yaw)


def wing():
    # Two storey wing with a timber clad ground floor and white upper volume.
    m.box((13.6, .9, -1.2), (17.2, 5.8, 10.8), 'a9a498', vary=0)
    for i in range(46):
        m.box((5.6 + .36 * i, 2.0, 4.24), (.3, 3.6, .1), WOOD, vary=.18, bottom=False)
    m.box((14.2, 5.75, -.6), (18.8, 3.7, 12.4), WHITE, vary=0)
    for i in range(12):
        m.box((5.6 + 1.56 * i, 5.75, 5.63), (.05, 3.6, .05), 'b4b9b9', bottom=False)
    for y in (4.75, 6.75):
        m.box((14.2, y, 5.63), (18.7, .05, .05), 'b4b9b9')
    windows(7.2, 22.4, 5.6, 5.0, 6.6, 6)
    windows(-5.4, 4.2, 23.6, 5.0, 6.6, 4, 1, 'z')
    windows(6.4, 22.4, -6.8, 5.0, 6.6, 6, -1)
    windows(13.6, 21.4, 4.3, .5, 2.9, 3)
    m.box((14.2, 7.72, -.6), (19.2, .26, 12.8), 'c5c9c8')
    # Entrance glazed between the drum and the wing, with a canopy.
    m.box((8.6, 1.45, 4.42), (3.9, 2.8, .14), GLASS)
    for i in range(5):
        m.box((6.7 + .95 * i, 1.45, 4.54), (.08, 2.8, .12), FRAME)
    m.box((8.6, 2.6, 4.52), (3.6, .38, .05), 'ffd9a0', glow=True)
    m.box((8.6, 3.2, 6.6), (5.4, .24, 4.6), 'cfd3d2')
    for x in (6.4, 10.8):
        m.lathe(x, 8.4, [(.12, 0), (.1, .1), (.1, 3.1)], 'b7bcbd', 8, cap=False)
    for i in range(3):
        m.box((8.6, .22 - .17 * i, 7.6 + .42 * i), (5.6, .2, .5), 'a59f92', bottom=False)
    # Roof deck used for naked eye observing, with small instruments under covers.
    for i in range(20):
        m.box((5.6 + .92 * i, 7.92, -.6), (.88, .08, 11.8), '8e7455', vary=.14, bottom=False)
    x0, x1, z0, z1 = 5.0, 23.4, -6.7, 5.5
    for a, b in (((x0 + 1.2, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0 + 1.2, z0))):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        k = round(L / 1.5)
        for i in range(k + 1):
            t = i / k
            m.box((a[0] + (b[0] - a[0]) * t, 8.5, a[1] + (b[1] - a[1]) * t), (.07, 1.15, .07), 'aeb5b7', bottom=False)
        for y in (8.3, 8.6, 9.07):
            m.beam((a[0], y, a[1]), (b[0], y, b[1]), .05, .05, 'aeb5b7')
    for x, z in ((9.5, 1.5), (12.4, -1.8), (15.2, 1.7)):
        m.lathe(x, z, [(.32, 7.96), (.16, 8.1), (.15, 8.9), (.2, 8.95)], '6f7779', 10)
        m.cable([(x, 9.1, z), (x - .5, 9.75, z + .9)], .16, 'd9dad5', 9)
    # Auxiliary dome on its own low drum at the far end.
    m.lathe(19.6, -2.4, [(2.9, 7.9, rgb_wall), (2.9, 9.4)], WHITE, 24, False, cap=False)
    dome(19.6, -2.4, 2.75, 9.85, .4, 24, 8)


def grounds():
    m.box((8, -2.05, 1.5), (42, 4.1, 27), '837d6f', vary=0, bottom=False)
    for i in range(20):
        for j in range(5):
            m.box((-11.9 + 2.1 * i, .03, 6.0 + 2.05 * j), (2.06, .08, 2.01), mix('9c9689', 'b2ac9e', noise(i * .6, j)), vary=.08, bottom=False)
    # Stone lined edge, rope rail, telescope plinths and lamps.
    pts = [(-12.8, -11.6), (-12.8, 14.8), (28.8, 14.8), (28.8, -11.6)]
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        k = round(L / 2)
        for i in range(k):
            t, u = i / k, (i + 1) / k
            x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            X, Z = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
            m.box((x, .6, z), (.13, 1.15, .13), '71563c', bottom=False)
            for y in (.5, 1.08):
                m.beam((x, y, z), (X, y, Z), .08, .08, '80634a')
    for x, z in ((-8.5, 11.5), (-3, 12.6), (18, 11.8), (24, 11)):
        m.lathe(x, z, [(.45, .07), (.4, .3), (.18, .36), (.16, 1.0)], '8f897c', 10)
        m.cable([(x, 1.15, z), (x + .3, 1.7, z + .9)], .11, 'd6d7d2', 8)
    for x, z in ((-12, 14), (1.5, 14.2), (15, 14.2), (28, 14)):
        m.box((x, .5, z), (.2, .9, .2), '4b5153')
        m.box((x, 1.0, z), (.22, .1, .22), 'd98a52', glow=True)
    for x, z, h in ((-15, 4, 5), (-15.5, -7, 6), (31, 6, 5.4), (31, -6, 6)):
        m.pine(x, -1.0, z, h, (.12, .03), 1.1, 6)
    for i in range(26):
        z = m.rng.choice([-12.6, 15.8]) + m.rng.uniform(-.5, .8)
        m.rock((m.rng.uniform(-13, 29), -1.2, z), (2.2, 1.5, 1.6), m.rng.choice(['7d786d', '8f897b', '68645b']), 6, 2, moss='59633f')


R = 6.35
rgb_wall = tone(WHITE, .72)
drum(R, -.6, 8.6, WHITE)
m.lathe(0, 0, [(R - .3, 8.55, tone(WHITE, .7)), (5.45, 8.6), (5.45, 9.9)], WHITE, 40, False, cap=False)
for i in range(24):
    t = i * tau / 24
    m.box((6.35 * sin(t), 9.15, 6.35 * cos(t)), (.06, 1.1, .06), 'aeb5b7', t, bottom=False)
for y in (8.95, 9.3, 9.7):
    m.cable([(6.35 * sin(i * tau / 30), y, 6.35 * cos(i * tau / 30)) for i in range(31)], .03, 'aeb5b7', 4)
dome(0, 0, 5.35, 10.35, -.35)
wing()
grounds()
if __name__ == '__main__':
    m.save()
