"""Songam ballpark in Chuncheon. Metres, +z runs from home plate to centre field, turned 2 degrees.

Field edge, the two straight blue stands, the pleated white roof behind home
plate, the bare earth field and the dark board follow the satellite picture.
Heights, wall finishes and lights are estimates.
"""
from math import cos, hypot, pi, radians, sin

import gen_hero_suwon_baseball_stadium as park
from gen_hero_suwon_station import Kit
from gyeonggi_stadium_kit import Placed

TURN = radians(2)
F = 1.4
# Outlines as x east, z south.
OUTER = [(-12, -76), (8, -74), (22, -63), (35, -43), (52, -10), (71, 34), (75, 45), (68, 62), (52, 80), (28, 97), (0, 102), (-33, 97), (-56, 83),
         (-76, 62), (-85, 44), (-86, 33), (-71, 0), (-58, -30), (-46, -58), (-30, -71)]
INNER = [(-5, -48), (5, -46.5), (12, -41), (33, -10), (45, 8), (64, 38), (64, 44), (57, 58), (45, 73), (25, 88), (0, 93), (-30, 88),
         (-50, 75), (-66, 57), (-74, 40), (-73, 34), (-50, 0), (-35, -23), (-21, -43), (-14, -47)]
HOME = (-5, -29)
EAST, WEST = 118, -116              # last angle of both stands, home plate is 0
ROOF = (-37, 30)
BLUE, TEAL = ['5b7dba', '5273ae', '6688c4'], ['3f7d78', '478781', '397570']
STEP = 4


def turned(p, a):
    x, y = p[0], -p[1]
    return x*cos(a)-y*sin(a), -(x*sin(a)+y*cos(a))


park.OUTER, park.INNER = [turned(p, -TURN) for p in OUTER], [turned(p, -TURN) for p in INNER]
park.HOME = turned(HOME, -TURN)
ring, strip = park.ring, park.strip


def crest(a):
    """Height of the last row: the stands get thinner and lower toward the poles."""
    (x0, z0), (x1, z1) = ring(a, 0), ring(a, 1)
    return F+1.6+min(8.4, hypot(x1-x0, z1-z0)*.36)


def stand(k, a, b, i):
    m = (a+b)/2
    H = lambda t: (lambda x: F+1.2+(crest(x)-F-1.2)*t)
    near = -34 < m < 26
    s = lambda color, t0, h0, t1, h1, x=a: park.lay(k.s, color, [(*ring(b, t0), h0(b)), (*ring(x, t0), h0(x)), (*ring(x, t1), h1(x)), (*ring(b, t1), h1(b))])
    low = lambda x: F
    s('3b6b52', 0, low, 0, H(0))
    n = 8
    c = a+(.5 if i % 2 == 0 else 0)
    t = lambda r: .02+.86*r/n+(.03 if r >= 4 else 0)
    for r in range(n):
        color = k.rng.choice(TEAL if near and r < 3 else BLUE)
        s(color, t(r), H(r/n), t(r)+.86/n, H(r/n), c)
        s('b7b9b8', t(r)+.86/n, H(r/n), t(r)+.86/n, H((r+1)/n), c)
        if c > a:
            park.lay(k.s, 'd3d2cb', [(*ring(c, t(r)), H(r/n)(c)), (*ring(a, t(r)), H(r/n)(a)), (*ring(a, t(r)+.86/n), H((r+1)/n)(a)), (*ring(c, t(r)+.86/n), H((r+1)/n)(c))])
    s('d3d2cb', t(3)+.86/n, H(.5), t(4), H(.5))
    s('c9c5ba', t(n-1)+.86/n, H(1), 1, H(1))
    s('d8d6cf', 1, H(1), 1, lambda x: crest(x)+1.1)
    # Street side: columns under the rake, a glazed ground floor behind them.
    bay = k.edge(ring(b, 1), ring(a, 1))
    w, top = bay.width, min(crest(a), crest(b))
    bay.panel(k.s, 'a9a69d', 0, w, -5, .5)
    if i % 3 == 1:
        bay.panel(k.g, '46565e', .3, w-.6, .6, min(3.8, top-1), .03)
    else:
        bay.panel(k.s, 'b9b5aa', 0, w, .5, min(3.9, top-1))
    if top > 6.4:
        bay.panel(k.s, '6b6d6c', 0, w, 4.4, top-1.2, .02)
    bay.ledge(k.s, park.PALE, 0, w, min(3.9, top-1), min(4.4, top-.5), .35)
    park.lay(k.s, park.PALE, [(*ring(a, 1), top-1.2), (*ring(b, 1), top-1.2), (*ring(b, 1), crest(b)+1.1), (*ring(a, 1), crest(a)+1.1)], True)
    bay.ledge(k.s, 'cbc8bf', 0, .55, -5, top-1.2, .7)


def wall(k, a, b):
    """Padded outfield wall with a planted bank behind."""
    strip(k.s, '2f5f48', a, b, 0, F, 0, F+2.4)
    strip(k.s, 'd8d6cf', a, b, 0, F+2.4, .06, F+2.4)
    strip(k.s, '8a7a5c', a, b, .06, F+2.4, 1, .2)
    bay = k.edge(ring(b, 1), ring(a, 1))
    bay.panel(k.s, '8a7a5c', 0, bay.width, -5, .2)


def field(k):
    """Bare earth, darker round the bases, white lines and bags."""
    pts = [park.hit(park.INNER, a) for a in range(0, 360, STEP)]
    k.s.face('9a7a5d', park.sorted_up(pts, F))
    hx, hz = park.HOME
    s = 27.43/2**.5
    arc = [(hx+28.96*sin(radians(-76+152*i/16)), hz+18.4+28.96*cos(radians(-76+152*i/16))) for i in range(17)]
    for a, b in zip(arc, arc[1:]):
        park.lay(k.s, '7f5f49', [(hx, hz+2, F+.05), (*a, F+.05), (*b, F+.05)])
    park.slab(k, '7f5f49', park.disc(hx, hz, 4.2), F+.1)
    base = [(hx, hz), (hx+s, hz+s), (hx, hz+2*s), (hx-s, hz+s)]
    c = (hx, hz+s)
    park.slab(k, '9f8062', [(c[0]+(x-c[0])*.82, c[1]+(z-c[1])*.82) for x, z in base], F+.14)
    park.slab(k, '7f5f49', park.disc(hx, hz+18.4, 2.8), F+.2)
    for sd in (1, -1):
        e = next((u for u in range(95, 40, -1) if inside((hx+sd*u, hz+u), pts)), 60)
        far = (hx+sd*e, hz+e)
        q = [(hx+sd*1.4, hz+1.55), (hx+sd*1.55, hz+1.4), (far[0]+.08*sd, far[1]-.08), (far[0]-.08*sd, far[1]+.08)]
        park.slab(k, 'e6e2d8', q, F+.24)
        k.box(k.s, 'e0b52c', far[0]-.15, far[0]+.15, far[1]-.15, far[1]+.15, F, F+12)
    for x, z in base:
        park.slab(k, 'efeee8', [(x-.25, z-.25), (x+.25, z-.25), (x+.25, z+.25), (x-.25, z+.25)], F+.26)


def inside(p, poly):
    c = False
    for (x0, z0), (x1, z1) in zip(poly, poly[1:]+poly[:1]):
        if (z0 > p[1]) != (z1 > p[1]) and p[0] < x0+(p[1]-z0)*(x1-x0)/(z1-z0):
            c = not c
    return c


def roof(k):
    """Nine folded white sheets on raking masts behind home plate."""
    n = 9
    P = lambda a, t, h: (ring(a, t)[0], -ring(a, t)[1], h)
    H = lambda t: F+17.5-5*(t-.36)
    for i in range(n):
        a, b = [ROOF[0]+(ROOF[1]-ROOF[0])*j/n for j in (i, i+1)]
        m = (a+b)/2
        for t0, t1 in ((.36, .7), (.7, 1.04)):
            k.s.face('eeece6', [P(m, t0, H(t0)+1.3), P(a, t0, H(t0)), P(a, t1, H(t1)), P(m, t1, H(t1)+1.3)])
            k.s.face('dcdad4', [P(b, t0, H(t0)), P(m, t0, H(t0)+1.3), P(m, t1, H(t1)+1.3), P(b, t1, H(t1))])
        k.s.face('a9adad', [P(a, .36, H(.36)-.1), P(b, .36, H(.36)-.1), P(b, 1.04, H(1.04)-.1), P(a, 1.04, H(1.04)-.1)])
        k.s.face('e4e2dc', [P(a, .36, H(.36)), P(m, .36, H(.36)+1.3), P(b, .36, H(.36))][::-1])
        k.s.face('e4e2dc', [P(a, 1.04, H(1.04)), P(m, 1.04, H(1.04)+1.3), P(b, 1.04, H(1.04))])
        x, z = ring(m, .5)
        k.box(k.l, 'f1ead6', x-.6, x+.6, z-.3, z+.3, F+15.8, F+16.1)
    for i in range(n+1):
        a = ROOF[0]+(ROOF[1]-ROOF[0])*i/n
        x, z = ring(a, .97)
        k.box(k.s, 'c6cbcd', x-.3, x+.3, z-.3, z+.3, crest(a)-1, F+18.4)
        (x0, z0), (x1, z1) = ring(a, .99), ring(a, .37)
        d = hypot(x1-x0, z1-z0)
        nx, nz = -(z1-z0)/d*.15, (x1-x0)/d*.15
        for s in (1, -1):
            for lo, hi, l2, h2 in ((H(.99)-.8, H(.99)-.1, H(.37)-.4, H(.37)-.1), (F+18, F+18.4, H(.37)+.1, H(.37)+.4)):
                q = [(x0+s*nx, -(z0+s*nz), lo), (x1+s*nx, -(z1+s*nz), l2), (x1+s*nx, -(z1+s*nz), h2), (x0+s*nx, -(z0+s*nz), hi)]
                k.s.face('c6cbcd', q if s > 0 else q[::-1])


def rest(k):
    """Service halls behind both stands, dugouts, board and light masts."""
    t = lambda pts: [turned(p, -TURN) for p in pts]
    halls = [t([(-52, -69), (-44, -65), (-57, -38), (-68, -14), (-69, -21), (-62, -42)]), t([(24, -68), (44, -53), (47, -40), (59, -18), (56, -15), (40, -42), (26, -60)])]
    for pts in halls:
        for bay in k.mass(k.s, 'cfccc3', pts, -5, 4.2):
            if bay.width > 6:
                k.glazing(bay, .5, bay.width-.5, .5, 3.4, max(2, round(bay.width/3)), 1, .3)
            bay.ledge(k.s, 'e6e4de', 0, bay.width, 4.1, 4.9, .3)
        for p, q, r in fan(pts):
            park.slab(k, 'b9c0c6', [p, q, r], 4.3)
    for pts in ([(-42, -3), (-36, -12), (-38.4, -13.6), (-44.4, -4.6)], [(29.5, -4), (36, 6), (38.4, 4.4), (31.9, -5.6)]):
        q = t(pts)
        k.mass(k.s, '3f6f58', q, F+2.3, F+2.7)
        k.mass(k.s, '4b5358', q, F, F+2.3, False)
    a, b = t([(-59, 91), (-40, 101)])
    d = hypot(b[0]-a[0], b[1]-a[1])
    nx, nz = -(b[1]-a[1])/d, (b[0]-a[0])/d
    k.mass(k.s, park.DARK, [a, b, (b[0]+nx*1.6, b[1]+nz*1.6), (a[0]+nx*1.6, a[1]+nz*1.6)], F+4, F+13)
    face = k.edge(a, b) if k.edge(a, b).at(d/2, 0, 1)[1] > k.edge(b, a).at(d/2, 0, 1)[1] else k.edge(b, a)
    face.panel(k.g, '1d2529', .5, d-1, F+4.6, F+12.4, .08)
    face.panel(k.l, 'c9b98e', 1.2, d-2.4, F+11.2, F+11.9, .12)
    for u in (.12, .5, .88):
        x, z = a[0]+(b[0]-a[0])*u+nx*.8, a[1]+(b[1]-a[1])*u+nz*.8
        k.box(k.s, 'a9acac', x-.4, x+.4, z-.4, z+.4, -5, F+4.1)
    for x, z in t([(-51, -64), (-69, -11), (27, -66), (62, 2), (-59, 79), (52, 84)]):
        d = hypot(x, z-10)
        dx, dz = -x/d, -(z-10)/d
        k.mass(k.s, '8b9194', park.disc(x, z, .55, 8), -5, F+30)
        for r in range(4):
            h, c = F+26+r*1.4, (x+dx*.9, z+dz*.9)
            k.mass(k.l, 'f4f1e4', [(c[0]-dz*u+dx*v, c[1]+dx*u+dz*v) for u, v in ((-3.5, 0), (3.5, 0), (3.5, -.4), (-3.5, -.4))], h, h+.9)


def fan(pts):
    """Triangles of a plan by ear clipping."""
    p = pts[:]
    area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1]))
    if area < 0:
        p.reverse()
    cross = lambda a, b, c: (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    out = []
    while len(p) > 3:
        for i in range(len(p)):
            a, b, c = p[i-1], p[i], p[(i+1) % len(p)]
            if cross(a, b, c) > 0 and not any(q not in (a, b, c) and cross(a, b, q) >= 0 and cross(b, c, q) >= 0 and cross(c, a, q) >= 0 for q in p):
                out.append((a, b, c))
                p.pop(i)
                break
        else:
            break
    return out+[tuple(p)]


def site(steps=40):
    r = lambda a, t: [round(v, 1) for v in turned(ring(a, t), TURN)]
    ang = [-180+360*i/steps for i in range(steps)]
    coll = []
    for a in ang:
        b, m = a+360/steps, a+180/steps
        if WEST < m < EAST:
            for t0, t1 in ((0, .5), (.5, 1)):
                coll.append(dict(pts=[r(a, t0), r(b, t0), r(b, t1), r(a, t1)], h=round(F+1.2+(crest(m)-F-1.2)*(t0+t1)/2+(1 if t0 else 0), 1)))
        else:
            coll.append(dict(pts=[r(a, 0), r(b, 0), r(b, .3), r(a, .3)], h=F+2.4))
    return dict(outline=[r(a, 1.02) for a in ang], coll=coll, plat=[dict(pts=[r(a, 0) for a in ang], h=round(F+.03, 2))])


if __name__ == '__main__':
    k = Kit('Songam Ballpark', 2009)
    raw = k.s, k.g, k.l
    k.s, k.g, k.l = [Placed(m, TURN, 0, 0) for m in raw]
    for i, a in enumerate(range(WEST, EAST, STEP)):
        stand(k, a, min(EAST, a+STEP), i)
    for a, flip in ((WEST, True), (EAST, False)):
        park.end_wall(k, a, [(0, F), (0, F+1.2), (1, crest(a)+1.1), (1, F)], flip)
    n = 32
    for i in range(n):
        wall(k, EAST+(360+WEST-EAST)*i/n, EAST+(360+WEST-EAST)*(i+1)/n)
    field(k)
    roof(k)
    rest(k)
    k.s, k.g, k.l = raw
    k.save('chuncheon-songam-ballpark')
