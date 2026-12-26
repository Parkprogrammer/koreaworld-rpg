"""Songam main stadium in Chuncheon: oval bowl with a coloured side each and a pleated white roof on the west side.

Rings, seat colours, the lettering, the roof with its eleven sheets and the
temporary rows on the track follow the satellite picture. Heights, facade and
masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, pi, radians

from gyeonggi_stadium_kit import FONT, STEEL, Placed, Stadium
from gen_hero_lake_ilsan_goyang import beam

FONT.update(H='10001 10001 10001 11111 10001 10001 10001', N='10001 11001 10101 10101 10011 10001 10001',
            E='11111 10000 10000 11110 10000 10000 11111', O='01110 10001 10001 10001 10001 10001 01110')
ORANGE, GREEN = ['d2894f', 'c97f47', 'da935a'], ['6d9f52', '649549', '78a95d']
BLUE, YELLOW = ['5273a8', '4a699c', '5b7db2'], ['b59d4a', 'aa9342', 'bfa855']


def stadium():
    # The southern stand is only 12 m deep and stays low.
    rim = lambda d: 15.8-4.6*max(0, cos(radians(d-270)))**3
    seats = lambda d, r: BLUE if d < 46 or d > 312 else GREEN if d < 131 else ORANGE if d < 232 else YELLOW
    s = Stadium(0, (8, -5), (8, -4.5, 71, 92.5, 2.6), (0, -.5, 97.5, 108.5, 2.2), 2.4, rim, seats, 2009)
    s.rows = 7
    return s


def canopy(s, a0=153, a1=209, bays=11):
    """Tilted white sheets between raking masts, folded once in every bay."""
    a0, a1 = radians(a0), radians(a1)
    P = lambda t, f, h: s.at(t, f, h)
    H = lambda f: 24.5-6.5*(f-.46)
    for i in range(bays):
        a, b = a0+(a1-a0)*i/bays, a0+(a1-a0)*(i+1)/bays
        m = (a+b)/2
        for f0, f1 in ((.46, .76), (.76, 1.05)):
            for p, q, c in ((a, m, 'eceae3'), (m, b, 'dad8d1')):
                hp, hq = (0, 1.5) if q == m else (1.5, 0)
                s.steel.face(c, [P(p, f0, H(f0)+hp), P(p, f1, H(f1)+hp), P(q, f1, H(f1)+hq), P(q, f0, H(f0)+hq)])
        s.steel.face('a9adad', [P(a, 1.05, H(1.05)-.1), P(a, .46, H(.46)-.1), P(b, .46, H(.46)-.1), P(b, 1.05, H(1.05)-.1)])
        s.steel.face('e4e2dc', [P(a, .46, H(.46)-.1), P(m, .46, H(.46)+1.5), P(b, .46, H(.46)-.1)])
        s.steel.face('e4e2dc', [P(b, 1.05, H(1.05)-.1), P(m, 1.05, H(1.05)+1.5), P(a, 1.05, H(1.05)-.1)])
        s.glow.box('f4f0e2', *P(m, .56, 0)[:2], 1.2, 1.2, 22.9, 23.2)
    for i in range(bays+1):
        t = a0+(a1-a0)*i/bays
        beam(s.steel, STEEL, P(t, 1.0, s.top(t)-1), P(t, .97, 26.5), .6, .6, (0, 1, 2, 3), False)
        beam(s.steel, STEEL, P(t, .97, 26.3), P(t, .5, H(.5)+.2), .22, .22, (0, 1, 2, 3), False)
        beam(s.steel, STEEL, P(t, 1.0, H(1)-.5), P(t, .47, H(.47)-.5), .35, .6, (1, 2, 3), False)


def rows(s, x, y, turn, width, n, colors, rise=.55, blocks=8, high=.6):
    """Temporary rows on a steel frame, front edge at (x, y), rising along local +y."""
    stone, steel, _ = [Placed(m, turn, x, y) for m in s.mats]
    for r in range(n):
        w = width(r)
        h = s.FIELD+high+rise*r
        for b in range(blocks):
            u0, u1 = -w/2+w*b/blocks, -w/2+w*(b+1)/blocks
            stone.face(colors(u0+w/blocks/2, r), [(u0+.35, r*.95, h), (u1, r*.95, h), (u1, (r+1)*.95, h), (u0+.35, (r+1)*.95, h)])
            stone.face('8e9294', [(u0, r*.95, h), (u0+.35, r*.95, h), (u0+.35, (r+1)*.95, h), (u0, (r+1)*.95, h)])
        stone.face('767c80', [(-w/2, r*.95, h-(rise if r else high)), (w/2, r*.95, h-(rise if r else high)), (w/2, r*.95, h), (-w/2, r*.95, h)])
        if r+1 == n or width(r+1) < w-.1:
            back = (r+1)*.95
            stone.face('6a7074', [(w/2, back, s.FIELD), (-w/2, back, s.FIELD), (-w/2, back, h), (w/2, back, h)])
        for e in (-1, 1):
            q = [(e*w/2, r*.95, s.FIELD), (e*w/2, (r+1)*.95, s.FIELD), (e*w/2, (r+1)*.95, h), (e*w/2, r*.95, h)]
            stone.face('6a7074', q if e > 0 else q[::-1])


# Boxes round both temporary stands, x east and y north: x0, x1, y0, y1, height over the field
EXTRA = ((48.6, 56.2, -62, 50, 4.6), (-21, 36, 52.5, 73, 5), )

if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1.1)
    s.write('CHUN CHEON', 0, .62, 'e3e6e8')
    s.facade(levels=(0, 5), closed=.3)
    s.ground('4f7a66', 'a25d52', 'd6c6bf')
    canopy(s)
    blue = lambda u, r: s.rng.choice(ORANGE if -9 < u < 13 else BLUE)
    rows(s, 48.6, -6, -pi/2, lambda r: 112, 8, blue, blocks=14)
    grey = lambda u, r: ['a4a7a7', '9b9e9e', 'adb0b0'][r % 3]
    rows(s, 7.5, 52.8, 0, lambda r: 57 if r < 6 else 46 if r < 13 else 24, 21, grey, .26, 8)
    s.board(270, 22, lift=2.5)
    s.masts((40, 140, 222, 318), 36, 1.07)
    s.gate(182, 34)
    s.save('chuncheon-songam-stadium')
