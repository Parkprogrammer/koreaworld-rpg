"""FKI Tower, Yeouido. See station_facades.md for references and estimates."""
from math import pi, sin
from pathlib import Path
from random import Random
import sys

from PIL import ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_facades import Building, UP, direction, edges, frame, gradient, mix, region, scale
from station_yeouido_geometry import BAYS as HALL_BAYS, FKI_HEIGHT, SILL, rib


FLOORS = 48  # Above the two-storey glazed base.
BAYS = 44
W, D = 65, 38


def curtain_sheet(im):
    """Slivers of sky above reflected blocks. The mullions continue across the solar fold."""
    d = ImageDraw.Draw(im)
    rng = Random(5413)
    blocks = [(0, 6, 10), (6, 9, 7), (9, 17, 21), (17, 23, 6),
              (23, 27, 12), (27, 31, 9), (31, 40, 28), (40, 44, 6)]
    for f in range(FLOORS):
        y = (FLOORS-1-f)*15
        k = f/FLOORS
        tone = mix((149, 163, 170), (185, 206, 218), k)
        level = rng.uniform(.92, 1.04)
        working = rng.choice([.04, .12, .48, .55, .75, .92, 1])
        for a, b, h in blocks:
            on = rng.random() < working
            tint = rng.choice([(255, 222, 162), (244, 237, 206), (216, 230, 238)])
            for i in range(a, b):
                x = i*11+8
                val = level*(.96+.04*sin(i*.51+k*7))*rng.uniform(.94, 1.06)
                reflected = f < h-(i-a)*.52
                if reflected:
                    val *= .67+.15*(i-a)/(b-a)
                glass = scale(tone, val)
                gradient(d, (x, y, x+10, y+14), scale(glass, .85), scale(glass, 1.07))
                if reflected:
                    t = y+2+int((i*.83+f*.29)%3)
                    for dy in (0, 5):
                        d.rectangle((x, t+dy, x+9, t+dy+2), scale(glass, .67))
                # A light strip just inside the head and a darker ventilation slot below it.
                if rng.random() < .28:
                    d.line((x+2, y+2, x+8, y+2), (207, 214, 204))
                d.rectangle((x, y+12, x+10, y+14), scale(glass, .61))
                d.line((x, y, x, y+14), (68, 87, 102))
                d.line((x+1, y, x+1, y+14), (194, 202, 203))
                nx = x+512
                if on and rng.random() < .93:
                    light = scale(tint, rng.uniform(.51, .87))
                    gradient(d, (nx+1, y+1, nx+10, y+11), light, scale(light, .42))
                    d.line((nx+2, y+2, nx+9, y+2), tint)
                    if rng.random() < .36:
                        d.rectangle((nx+4, y+8, nx+9, y+12), scale(light, .21))
        for start, key in [(8, 'day'), (520, 'night')]:
            region((key, f), start, y, BAYS*11, 15, .5)
    for start, key, col in [(8, 'cell', (55, 79, 106)), (520, 'spandrel', (95, 118, 135))]:
        for i in range(BAYS):
            x = start+11*i
            gradient(d, (x, 722, x+10, 767), scale(col, .62), scale(col, 1.34))
            if key == 'cell':
                for j in range(726, 767, 6):
                    d.line((x, j, x+10, j), (98, 114, 133))
                d.line((x+5, 726, x+5, 761), (81, 94, 111))
            d.line((x, 722, x, 766), (157, 168, 176))
            d.rectangle((x, 760, x+10, 766), (197, 207, 214))
        region(key, start, 722, BAYS*11, 46, 1)


def pleats(b):
    for side, (p, length) in enumerate(edges(0, 0, W, D)):
        # The two pitched panes join at the outside drip edge of every storey.
        # Both runs shorten by the same amount at their ends, keeping mitres closed.
        def pt(end, y, inset):
            return p(end*(length/2-inset), y, -inset)
        def band(y, end, v, v2):
            return [pt(-1, y, v), pt(1, y, v), pt(1, end, v2), pt(-1, end, v2)]
        a = [0, 4, 0, 14][side]/BAYS
        e = a+(1 if side%2 == 0 else 26/BAYS)
        if side >= 2:
            a, e = e, a
        uv = [(a, 0), (e, 0), (e, 1), (a, 1)]
        h = (FKI_HEIGHT-.32-12.12)/FLOORS
        for i in range(FLOORS):
            y = 12.12+i*h
            ridge = y+.766*h
            b.glass.panel(band(y, ridge, .68, 0), direction(p), ('day', i), uv,
                          lit=('night', (i+7*side)%FLOORS))
            b.trim.panel(band(ridge, ridge+.082, 0, 0), direction(p), 'aluminium')
            b.trim.panel(band(ridge+.082, y+h, 0, .68), direction(p),
                         'cell' if side in (2, 3) else 'spandrel', uv)


def roof(b):
    b.stone.box(0, FKI_HEIGHT-.38, 0, W-1.31, .17, D-1.31, 'grille')
    for p, w in edges(0, 0, W-1.28, D-1.28):
        b.trim.box(0, FKI_HEIGHT-.23, 0, w, .23, .16, 'aluminium', p)
    # Shallow photovoltaic racks are screened by the parapet at street level.
    for i in range(8):
        z = i*4.14-14.5
        for x in (-15.68, 15.68):
            b.trim.panel([(x-15.14, FKI_HEIGHT-.02, z-1.84), (x+15.14, FKI_HEIGHT-.02, z-1.84),
                          (x+15.14, FKI_HEIGHT-.2, z+1.84), (x-15.14, FKI_HEIGHT-.2, z+1.84)], UP, 'cell')


def base(b):
    b.stone.box(0, -3.62, 0, W-.2, 4.71, D-.2, 'granite')
    b.stone.box(0, 1.09, 0, W-.15, .15, D-.15, 'paving')
    b.trim.box(0, 11.56, 0, W-1.2, .56, D-1.2, 'nickel')
    for side, (p, width) in enumerate(edges(0, 0, 61, 34)):
        b.lobby(p, width, 1.24, 11.56, 34 if side%2 == 0 else 20, 2)
        for dy in (3.91, 8.55):
            b.trim.box(0, dy, .086, width, .124, .135, 'nickel', p, wall=True)
        n = 8 if side%2 == 0 else 4
        for i in range(n+1):
            if side%2 == 0 and i == 4:
                continue
            u = (i/n-.5)*(width-.54)
            b.trim.box(u, 1.23, .27, .48, 10.4, .58, 'aluminium', p, wall=True)
        if side%2 == 0:
            b.entrance(p, 21.4 if side == 0 else 15.7, 1.25, 5.28, 4, 7 if side == 0 else 16, 4.48, 'porcelain')
            for u in (-5.4, 5.4):
                b.trim.box(u, .21, 4.93, .21, 5.56, .21, 'nickel', p)


def conference_hall(b):
    """Two storeys of curved glass above a recessed arcade. Fit the
    metal roof to the short ends with shared vertices along each seam."""
    courses = 12
    across = 10

    def strip(layer, a, e, low, high, face, key, normal, uv=None, night=None):
        pts = [face(a, low), face(e, low), face(e, high), face(a, high)]
        layer.panel(pts, normal, key, uv, lit=night)

    def inset(grid, left, right, bottom, top, depth):
        # Interpolate the four actual joints. Re-evaluating the curved rib
        # for every plate edge would leave open seams at oblique angles.
        def at(u, v):
            weights = ((1-u)*(1-v), u*(1-v), u*v, (1-u)*v)
            return tuple(sum(w*p[k] for w,p in zip(weights,grid)) - n
                         for k,n in enumerate(depth))
        return [at(left,bottom), at(right,bottom), at(right,top), at(left,top)]

    def cassette(grid, light, key, direction, uv=None, lit=None, border=(.025,.036), recess=.025):
        # Fold the four metal lips into the rebate. Neighbours always
        # share their outer edge, including at the steepest part of the bow.
        u, v = border
        inner = inset(grid,u,1-u,v,1-v,[d*recess for d in direction])
        for k in range(4):
            j = (k+1)%4
            b.trim.panel([grid[k],grid[j],inner[j],inner[k]], direction, 'steel')
        light.panel(inner, direction, key, uv, lit=lit)

    for side in (-1,1):
        for end in (False,True):
            n = across if end else HALL_BAYS
            normal = (0,0,side) if end else (side,0,0)

            def skin(u, v):
                t = 2*u/n-1
                return rib(side,v,t) if end else rib(t,v,side)

            def base(u, y, d=0):
                x,_,z = skin(u,0)
                return x+d*normal[0], y, z+d*normal[2]

            def sill(u,v):
                return base(u,v,.085)

            for i in range(n):
                a,e = i%8/8, (i%8+1)/8
                if i//8%2:
                    a,e = 1-a,1-e
                uv = [(a,0),(e,0),(e,1),(a,1)]
                strip(b.stone, i,i+1,-3.1,.79,base,'granite',normal)
                strip(b.glass, i,i+1,.79,SILL,base,'hall',normal,uv,'hall-night')
                strip(b.trim, i,i+.063,.79,SILL,sill,'nickel',normal)
                strip(b.trim, i,i+1,SILL-.18,SILL+.054,sill,'coal',normal)
                strip(b.lamp, i,i+1,SILL-.098,SILL-.028,
                      lambda u,y: base(u,y,.115),'lamp',normal)
                for j in range(courses):
                    v, v1 = j/courses, (j+1)/courses
                    grid = [skin(i,v), skin(i+1,v), skin(i+1,v1), skin(i,v1)]
                    if end:
                        # The short side is the end of the silver roof.
                        # Narrow slots carry daylight round the bend.
                        b.trim.panel(grid, normal, 'aluminium')
                        if 6 <= j <= 11 and 2 <= i <= 7:
                            slit = inset(grid,0,1,.41,.53,[d*-.046 for d in normal])
                            if j < 9:
                                b.lamp.panel(slit,normal,'lamp')
                            else:
                                b.trim.panel(slit,normal,'coal')
                        continue
                    k = j%6/6
                    uv = [(a,k),(e,k),(e,k+1/6),(a,k+1/6)]
                    warm = i < 11 or i >= n-9 or (j < 6 and i//5%2 == 0)
                    border = (.04 if i%3 == 0 else .026, .065 if j in (0,5,6,11) else .033)
                    cassette(grid,b.glass,'hall',normal,uv,'hall-night' if warm else 'hall',border)
            if end:
                x,_,z = skin(n/2,0)
                p = frame(x,z,0 if side>0 else pi)
                b.entrance(p,9.87,.79,2.63,3,2 if side>0 else 13,3.06)

    def lid(u,j):
        t = 2*j/HALL_BAYS-1
        x,y,z = rib(t,1,u)
        return x, y+1.61*(1-u*u)*(1-t**4), z

    for i in range(HALL_BAYS):
        for j in range(across):
            a,e = j/5-1, (j+1)/5-1
            grid = [lid(a,i), lid(e,i), lid(e,i+1), lid(a,i+1)]
            b.trim.panel(grid, UP, 'aluminium')
            slot = (i < 9 or i >= HALL_BAYS-9) and 1 <= j <= 8
            line = inset(grid,0,1,.46,.558 if slot else .477,(0,-.033,0))
            b.trim.panel(line,UP,'coal' if slot else 'nickel')
            seam = inset(grid,0,.014,0,1,(0,-.026,0))
            b.trim.panel(seam,UP,'nickel')

    # Elevated link to the tower. Leave the walkway underneath clear.
    for s in (-1,1):
        p = frame(37.45,s*5.49,0 if s>0 else pi)
        b.lobby(p,14.15,6.33,11.12,10)
        for h in (6.47,9.65,10.82):
            b.trim.box(0,h,.064,14.12,.1,.103,'aluminium',p,wall=True)
    b.trim.box(37.45,6.14,0,14.15,.247,11.12,'steel')
    b.trim.box(37.45,11.08,0,14.15,.226,11.29,'nickel')
    for j in range(10):
        x = 31.18+1.39*j
        b.trim.box(x,11.27,0,1.29,.082,10.81,'steel')
        b.trim.box(x-.662,11.29,0,.105,.183,11.01,'aluminium')
    for z in (-4.92,0,4.92):
        b.trim.box(37.45,11.34,z,14.06,.16,.123,'nickel')
        b.lamp.box(37.45,6.123,z,13.7,.03,.103,'lamp')


if __name__ == '__main__':
    tower = Building('fki-tower')
    curtain_sheet(tower.tex)
    base(tower)
    pleats(tower)
    roof(tower)
    conference_hall(tower)
    tower.export()
