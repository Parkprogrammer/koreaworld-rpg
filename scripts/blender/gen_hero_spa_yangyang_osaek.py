"""Osaek hot spring hotel, Yangyang: a five storey main wing with two side wings
round a forecourt, all under long green roofs.

python3 scripts/blender/gen_hero_spa_yangyang_osaek.py
Game frame: metres, +Y up, front facing +Z, origin in front of the lobby,
y = 0 on the lobby floor. The hillside rises behind and drops in front.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ruin_wonju_geodonsaji import Ruin, mix, noise, tone  # noqa: E402

m = Ruin('spa-yangyang-osaek', 9, .85)
FLOOR, EAVE = 3.15, 16.3
m.gain = .8
CREAM, BASE, GREEN = 'd9d0bb', '9b8d78', '3f6b50'
TRIM = 'efe9da'
# Game terrain round the hotel relative to the lobby floor.
HX = [-82, -70, -58, -40, -20, 0, 20, 42, 52, 62]
HILL = [[3.0, 2.8, 2.9, 3.0, 2.0, 0, -2.6, -3.2, -3.2, -3.3],
        [.3, .4, .5, .5, -.2, -2.2, -4.5, -4.6, -4.5, -4.6],
        [-2.3, -1.6, -1.6, -1.7, -2.7, -4.1, -6.6, -6.2, -5.7, -5.8],
        [-4.4, -3.9, -3.6, -3.6, -4.9, -6.4, -8.2, -8.0, -7.5, -7.3],
        [-6.5, -6.4, -5.8, -5.6, -6.8, -8.9, -9.6, -9.5, -9.4, -8.7],
        [-9.4, -9.0, -8.4, -7.5, -8.3, -10.8, -11, -10.2, -10.3, -9.7]]


def hill(x, z):
    i = max(0, min(len(HX) - 2, sum(x >= v for v in HX) - 1))
    v = min(4.999, max(0, z / 10))
    j = int(v)
    u, v = (x - HX[i]) / (HX[i + 1] - HX[i]), v - j
    return ((HILL[j][i] * (1 - u) + HILL[j][i + 1] * u) * (1 - v) + (HILL[j + 1][i] * (1 - u) + HILL[j + 1][i + 1] * u) * v)


def wall(a, b, y0, y1, color=CREAM):
    """Rendered wall seen from the right of a -> b, streaked under the eaves and at the foot."""
    L = abs(b[0] - a[0]) + abs(b[1] - a[1])
    n = max(1, round(L / 7))
    p = lambda t, y: (a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t)
    rows = [y0, max(y0, y0 + (y1 - y0) * .5), y1 - .9, y1]
    for i in range(n):
        for j, (q, r) in enumerate(zip(rows, rows[1:])):
            c = lambda t, y: tone(color, (.7 if y == y1 else .82 if y == y0 else 1) * (.92 + .14 * noise(t * L * .3, y * .2, a[0])))
            m.face([p(i / n, q), p((i + 1) / n, q), p((i + 1) / n, r), p(i / n, r)], [c(i / n, q), c((i + 1) / n, q), c((i + 1) / n, r), c(i / n, r)])


def facade(a, b, floors, step=4.1, balcony=True, plain=False):
    """Window bays along a wall from a to b, floors as (sill level, lit share)."""
    L = abs(b[0] - a[0]) + abs(b[1] - a[1])
    ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nx, nz = -uz, ux
    p = lambda u, y, o: (a[0] + ux * u + nx * o, y, a[1] + uz * u + nz * o)

    def quad(u0, u1, y0, y1, o, c, glow=False):
        m.face([p(u0, y0, o), p(u1, y0, o), p(u1, y1, o), p(u0, y1, o)], c, glow)
    n = max(1, int(L / step))
    s = L / n
    for y, lit in floors:
        for i in range(n):
            u = s * (i + .5)
            w = .82 if plain else 1.32
            h0, h1 = y + (1.0 if plain else .12), y + 2.45
            quad(u - w - .1, u + w + .1, h0 - .08, h1 + .1, .025, TRIM)
            on = m.rng.random() < lit
            g = m.pick(['3b4a50', '465860', '2f3c42', '54646a'], .1)
            top = tone(g, .6)
            if on:
                c = m.rng.choice(['8d8068', '7b735f', '9a8a6c'])
                quad(u - w, u + w, h0, h1, .05, [tone(c, .75), tone(c, .75), c, c], True)
            else:
                quad(u - w, u + w, h0, h1, .05, [tone(g, 1.35), tone(g, 1.25), top, top])
            quad(u - .035, u + .035, h0, h1, .07, TRIM)
            if not plain and balcony:
                # Curtain edge behind the glass.
                quad(u - w, u - w + .3, h0, h1, .06, 'b9b09c')
        if balcony:
            # Continuous balcony slab with a dark rail.
            c = tone(TRIM, .95)
            A, B = .5, L - .5
            m.face([p(A, y - .14, 1.15), p(B, y - .14, 1.15), p(B, y + .08, 1.15), p(A, y + .08, 1.15)], c)
            m.face([p(A, y + .08, 1.15), p(B, y + .08, 1.15), p(B, y + .08, 0), p(A, y + .08, 0)], '9c9585')
            m.face([p(A, y - .14, 0), p(B, y - .14, 0), p(B, y - .14, 1.15), p(A, y - .14, 1.15)], '6e685c')
            for e in (A, B):
                m.face([p(e, y - .14, 0), p(e, y - .14, 1.15), p(e, y + 1.05, 1.15), p(e, y + 1.05, 0)], tone(CREAM, .85))
            for h, k in ((1.0, .07), (.72, .035), (.46, .035), (.2, .035)):
                quad(A, B, y + h, y + h + k, 1.13, '54584f')
            for i in range(1, n):
                m.face([p(s * i, y, 0), p(s * i, y, 1.1), p(s * i, y + 2.5, 1.1), p(s * i, y + 2.5, 0)], tone(CREAM, .8))


def roof(axis, lo, hi, mid, half, y, rise, hip0=True, hip1=True, over=1.0):
    """Hipped roof of green metal sheet along x or z, laid in standing seam strips."""
    P = (lambda u, v, h: (u, h, v)) if axis == 'x' else (lambda u, v, h: (v, h, u))
    a, b, w = lo - (over if hip0 else 0), hi + (over if hip1 else 0), half + over
    top = y + rise
    r0, r1 = a + (w if hip0 else 0), b - (w if hip1 else 0)
    n = round((b - a) / 1.15)

    def height(u):
        t = 1
        if hip0:
            t = min(t, (u - a) / w)
        if hip1:
            t = min(t, (b - u) / w)
        return max(0, t)
    for s in (-1, 1):
        cuts = sorted({a + (b - a) * i / n for i in range(n + 1)} | {r0, r1})
        for i, (u, v) in enumerate(zip(cuts, cuts[1:])):
            if v - u < .02:
                continue
            tu, tv = height(u), height(v)
            c = tone(GREEN, (.9 if i % 2 else 1.08) * (.94 + .16 * noise(u * .2, s * 3)))
            q = [P(u, mid + s * w, y), P(v, mid + s * w, y), P(v, mid + s * w * (1 - tv), y + rise * tv), P(u, mid + s * w * (1 - tu), y + rise * tu)]
            m.face(q, [tone(c, .88), tone(c, .88), tone(c, 1.1), tone(c, 1.1)])
        # Fascia, gutter line and dark soffit.
        for h0, h1, c in ((-.42, 0, 'd8d2c0'), (-.12, .03, '2f4d3b')):
            o = w + (.03 if h1 > 0 else 0)
            m.face([P(a, mid + s * o, y + h0), P(b, mid + s * o, y + h0), P(b, mid + s * o, y + h1), P(a, mid + s * o, y + h1)], c)
        m.face([P(a, mid + s * w, y - .42), P(b, mid + s * w, y - .42), P(b, mid + s * half, y - .42), P(a, mid + s * half, y - .42)], '7d7767')
    for e, hip, d in ((a, hip0, 1), (b, hip1, -1)):
        if not hip:
            continue
        k = round(2 * w / 1.15)
        for i in range(k):
            v0, v1 = -w + 2 * w * i / k, -w + 2 * w * (i + 1) / k
            f = lambda v: P(e + d * w * (1 - abs(v) / w), mid + v, y + rise * (1 - abs(v) / w))
            c = tone(GREEN, .9 if i % 2 else 1.05)
            m.face([P(e, mid + v0, y), P(e, mid + v1, y), f(v1), f(v0)], [tone(c, .88)] * 2 + [tone(c, 1.08)] * 2)
        m.face([P(e, mid - w, y - .42), P(e, mid + w, y - .42), P(e, mid + w, y), P(e, mid - w, y)], 'd8d2c0')
        m.face([P(e, mid - w, y - .42), P(e, mid + w, y - .42), P(e + d * over, mid + w, y - .42), P(e + d * over, mid - w, y - .42)], '7d7767')
        for s in (-1, 1):
            m.tube([P(e, mid + s * w, y + .05), P(e + d * w, mid, top + .06)], [.13, .13], '35563f', 4)
    m.beam(P(r0, mid, top + .06), P(r1, mid, top + .06), .34, .22, '35563f')


def dormer(x, z, y, w, d, side=1):
    """Gabled dormer in the front slope, window towards +Z (side 1) or along x."""
    m.at(x, y, z, 0 if side == 1 else side * pi / 2)
    m.block(-w / 2, w / 2, -.4, 1.75, -d, 0, CREAM, 'sew')
    m.face([(-w / 2, 1.75, 0), (w / 2, 1.75, 0), (0, 2.95, 0)], CREAM)
    m.face([(-w * .3, .25, .03), (w * .3, .25, .03), (w * .3, 1.65, .03), (-w * .3, 1.65, .03)], TRIM)
    m.face([(-w * .25, .35, .05), (w * .25, .35, .05), (w * .25, 1.55, .05), (-w * .25, 1.55, .05)], ['8d8068'] * 4, True)
    for s in (-1, 1):
        o = w / 2 + .3
        m.face([(s * o, 1.5, .35), (0, 3.1, .35), (0, 3.1, -d - .6), (s * o, 1.5, -d)], [GREEN, tone(GREEN, 1.12), GREEN, GREEN])
        m.face([(s * o, 1.32, .36), (0, 2.92, .36), (0, 3.12, .36), (s * o, 1.52, .36)], TRIM)
    m.at()


FL = [(FLOOR * i, .24) for i in range(5)]
UPPER = FL[1:]


def main_wing():
    m.at()
    x0, x1, zb, zf = -80, 62, -17, 1
    # Front between the wings, left and right of the lobby.
    for a, b in ((-58, -13), (13, 42)):
        wall((a, zf), (b, zf), -5, EAVE)
        facade((a, zf), (b, zf), UPPER)
        if a > 0:
            facade((a, zf), (b, zf), [(0, .75), (-FLOOR, .6)], 4.1, False)
        if a < 0:
            m.block(a, b, -1, 2.7, zf, zf + .16, BASE, 'st')
        m.block(a, b, 2.72, 2.95, zf, zf + .22, TRIM, 'st')
    wall((x1, zb), (x0, zb), -2, EAVE)
    facade((x1, zb), (x0, zb), [(y, .2) for y, _ in FL[2:]], 4.7, False, True)
    roof('x', x0, x1, (zb + zf) / 2, (zf - zb) / 2, EAVE, 5.4)
    for x in (-50, -39, -28, 24, 34):
        dormer(x, zf - 1.7, EAVE + 1.0, 2.7, 3.4)


def wing(x0, x1, z1, low, deep):
    """Side wing towards the valley, its two lower floors open as the ground falls."""
    m.at()
    z0, zb = 1, -17
    floors = lambda k: [(FLOOR * i, .24) for i in range(k, 5)]
    for a, b, inner in (((x1, z1), (x1, zb if x1 > 0 else z0), x1 < 0), ((x0, zb if x0 < -60 else z0), (x0, z1), x0 > 0)):
        wall(a, b, low, EAVE)
        facade(a, b, floors(-deep), 4.1, inner, not inner)
    wall((x0, z1), (x1, z1), low, EAVE)
    m.block(x0 - .12, x1 + .12, low, -deep * FLOOR - .25, z0 + 3, z1 + .14, BASE, 'sewt')
    facade((x0 + 1, z1), (x1 - 1, z1), floors(-deep), 4.1)
    facade((x0 + 1, z1 + .14), (x1 - 1, z1 + .14), [(-(deep + 1) * FLOOR, .5)], 4.1, False)
    mid, half = (x0 + x1) / 2, (x1 - x0) / 2
    roof('z', -8, z1, mid, half, EAVE + .02, 5.4 * (half + 1) / 10, False, True)
    dormer(mid, z1 - .9, EAVE + .9, 3.4, 4.2)


def lobby():
    """Projecting lobby with a taller hipped roof, porch and the hot spring mark."""
    m.at()
    x, z0, z1, h = 13, 1, 13, 10.2
    top = EAVE + 1.6
    for a, b in (((-x, z0), (-x, z1 - 3)), ((-x, z1 - 3), (-x + 4, z1)), ((-x + 4, z1), (x - 4, z1)), ((x - 4, z1), (x, z1 - 3)), ((x, z1 - 3), (x, z0))):
        wall(a, b, -5, top)
        L = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        p = lambda u, y, o: (a[0] + ux * u - uz * o, y, a[1] + uz * u + ux * o)
        n = max(1, round(L / 3))
        # Two storey lobby glazing with mullions, guest lounge windows above.
        for i in range(n):
            u0, u1 = .35 + (L - .7) * i / n, .35 + (L - .7) * (i + 1) / n
            for y0, y1, g in ((.25, 2.9, 1), (3.1, 5.9, 1), (7.3, 9.6, i % 2), (10.45, 12.75, 0), (13.6, 15.9, i % 2 == 0)):
                m.face([p(u0 - .02, y0 - .1, .04), p(u1 + .02, y0 - .1, .04), p(u1 + .02, y1 + .1, .04), p(u0 - .02, y1 + .1, .04)], '6f5a43' if y0 < 6 else TRIM)
                c = ['a08357', 'a08357', '6f6450', '6f6450'] if g else ['566a72', '566a72', '2c383e', '2c383e']
                m.face([p(u0 + .1, y0, .07), p(u1 - .1, y0, .07), p(u1 - .1, y1, .07), p(u0 + .1, y1, .07)], c, bool(g))
        for y in (6.35, 16.5):
            m.face([p(0, y, .25), p(L, y, .25), p(L, y + .4, .25), p(0, y + .4, .25)], TRIM)
            m.face([p(0, y + .4, .25), p(L, y + .4, .25), p(L, y + .4, 0), p(0, y + .4, 0)], TRIM)
    # Eight sided green roof rising to a short ridge.
    out = [(-x - 1, z0 - 8), (-x - 1, z1 - 2.6), (-x + 3.6, z1 + 1), (x - 3.6, z1 + 1), (x + 1, z1 - 2.6), (x + 1, z0 - 8)]
    apex = [(-3.5, -1), (3.5, -1)]
    y = top
    for i, (a, b) in enumerate(zip(out, out[1:])):
        t0, t1 = (apex[0], apex[0]) if i < 2 else (apex[0], apex[1]) if i == 2 else (apex[1], apex[1])
        k = max(2, round(((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5 / 1.2))
        for j in range(k):
            u, v = j / k, (j + 1) / k
            f = lambda s, t, h0: (s[0] + (t[0] - s[0]) * h0, s[1] + (t[1] - s[1]) * h0)
            q0, q1, r0, r1 = f(a, b, u), f(a, b, v), f(t0, t1, u), f(t0, t1, v)
            c = tone(GREEN, .92 if j % 2 else 1.1)
            m.face([(q0[0], y, q0[1]), (q1[0], y, q1[1]), (r1[0], y + 6.4, r1[1]), (r0[0], y + 6.4, r0[1])], [tone(c, .88)] * 2 + [tone(c, 1.1)] * 2)
        m.face([(a[0], y - .4, a[1]), (b[0], y - .4, b[1]), (b[0], y + .02, b[1]), (a[0], y + .02, a[1])], 'd8d2c0')
        c0, c1 = ((a[0] * .92, a[1] - 1), (b[0] * .92, b[1] - 1))
        m.face([(a[0], y - .4, a[1]), (b[0], y - .4, b[1]), (c1[0], y - .4, c1[1]), (c0[0], y - .4, c0[1])], '7d7767')
        m.tube([(b[0], y + .05, b[1]), (t1[0], y + 6.45, t1[1])], [.13, .13], '35563f', 4)
    m.beam((-3.6, y + 6.5, -1), (3.6, y + 6.5, -1), .34, .24, '35563f')
    # Hot spring mark: a bowl line with three rising wisps.
    cy, z = 14.9, z1 + .32
    disc = [(1.25 * cos(i * tau / 20), cy + 1.25 * sin(i * tau / 20), z) for i in range(20)]
    m.face(disc, 'a8463a')
    for i in range(14):
        a, b = pi * (1.02 + .96 * i / 14), pi * (1.02 + .96 * (i + 1) / 14)
        m.face([(r * cos(t) * 1.15, cy - .05 + r * sin(t) * .8, z + .03) for r, t in ((.92, a), (.92, b), (.76, b), (.76, a))], 'fff3dc', True)
    for u, s in ((-.36, .8), (0, 1), (.36, .8)):
        for k in range(6):
            f = lambda t: (u + .09 * sin(t * 6.3), cy - .45 + s * 1.15 * t)
            (a, b), (c, d) = f(k / 6), f((k + 1) / 6)
            m.face([(a - .06, b, z + .03), (a + .06, b, z + .03), (c + .06, d, z + .03), (c - .06, d, z + .03)], 'fff3dc', True)
    # Porch on stone piers over the turning loop.
    y = 4.4
    m.block(-8, 8, y, y + .75, z1 + .3, z1 + 8.5, 'cfc7b3', 'snewt')
    m.face([(-8, y, z1 + .3), (8, y, z1 + .3), (8, y, z1 + 8.5), (-8, y, z1 + 8.5)], '8d8675')
    m.block(-8.25, 8.25, y + .75, y + .95, z1 + .3, z1 + 8.75, GREEN, 'sewt')
    for px in (-6.8, 0, 6.8):
        for pz in (z1 + 7.4,):
            m.block(px - .42, px + .42, -5.5, y, pz - .42, pz + .42, 'a89d89', 'snew')
            m.block(px - .55, px + .55, -5.5, .9, pz - .55, pz + .55, BASE, 'snewt')
    for px in (-5, -1.7, 1.7, 5):
        for pz in (z1 + 2.5, z1 + 5.5):
            m.face([(px - .3, y - .03, pz - .3), (px + .3, y - .03, pz - .3), (px + .3, y - .03, pz + .3), (px - .3, y - .03, pz + .3)], 'ffe6b4', True)
    # Porch floor, steps and planted walls that hold the drive.
    m.block(-14, 14, -7, -.02, z1 - 4, z1 + 9.5, 'a79c89', 't')
    front = z1 + 9.5
    for a, b in (((-14, front), (-3.4, front)), ((3.4, front), (14, front)), ((14, front), (14, z1 - 4)), ((-14, z1 - 4), (-14, front))):
        m.rubble(a, b, -6.6, .02, 1.0, depth=.14)
    for s in (-1, 1):
        m.block(min(s * 3.0, s * 3.45), max(s * 3.0, s * 3.45), -.1, 1.0, front - .4, front, 'b9b2a2', 'snewt')
        for a, b in ((3.45, 14),):
            for h in (.5, .95):
                m.tube([(s * a, h, front - .1), (s * b, h, front - .1)], [.035, .035], '54584f', 4)
    for i in range(38):
        y = -.17 * (i + 1) - .02
        m.block(-3, 3, y - .5, y, front + .31 * i, front + .31 * (i + 1), m.pick(['b5ab98', 'aba18e'], .04), 'sewt')
    for s in (-1, 1):
        m.block(min(s * 9, s * 13.6), max(s * 9, s * 13.6), -.1, .65, z1 + 8, z1 + 9.2, BASE, 'snewt')
        for i in range(5):
            m.rock((s * (9.6 + .85 * i), .55, z1 + 8.6), (1.2, .8, 1.1), m.pick(['4d6538', '5b7340', '6f7c44']), 6, 2)


def drive(draw=True):
    """Asphalt drive with kerbs, laid on the slope from the porch to the lower gate."""
    m.at()
    path = [(-13, 17.5), (-24, 17.8), (-36, 18.5), (-45, 21.5), (-49, 28), (-46, 36), (-38, 43), (-27, 48)]
    pts = []
    for i, (p, q) in enumerate(zip(path, path[1:])):
        for k in range(3):
            pts.append((p[0] + (q[0] - p[0]) * k / 3, p[1] + (q[1] - p[1]) * k / 3))
    rows = []
    for i, (x, z) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        dx, dz = b[0] - a[0], b[1] - a[1]
        d = (dx * dx + dz * dz) ** .5
        nx, nz = -dz / d * 3.1, dx / d * 3.1
        y = max(hill(x + s * nx, z + s * nz) for s in (-1, 0, 1)) + .12
        rows.append([(x - nx, z - nz), (x + nx, z + nz), y])
    for i in range(len(rows)):
        t = max(0, 1 - i / 7)
        rows[i][2] = rows[i][2] * (1 - t) - .05 * t if rows[i][2] < 0 else rows[i][2]
    if not draw:
        return rows
    for (a, b, y), (c, d, w) in zip(rows, rows[1:]):
        g = m.pick(['5a5955', '605f5a', '555450'], .05)
        m.face([(a[0], y, a[1]), (c[0], w, c[1]), (d[0], w, d[1]), (b[0], y, b[1])], g)
        for p, q in ((a, c), (b, d)):
            m.beam((p[0], y + .05, p[1]), (q[0], w + .05, q[1]), .22, .3, 'b9b2a2')
            m.face([(p[0], y - 2.4, p[1]), (q[0], w - 2.4, q[1]), (q[0], w, q[1]), (p[0], y, p[1])], [tone(BASE, .7)] * 2 + [BASE] * 2)


if __name__ == '__main__':
    main_wing()
    wing(-80, -58, 36, -8, 1)
    wing(42, 62, 49, -13, 2)
    lobby()
    drive()
    m.save()
