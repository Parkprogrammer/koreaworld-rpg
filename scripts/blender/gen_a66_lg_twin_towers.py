"""Yeouido, paired towers and the stepped central lobby. See station_facades.md."""
from math import pi
from pathlib import Path
from random import Random
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_facades import Building, UP, edges, frame, gradient, panel, region, scale
from station_yeouido_geometry import CENTER, SOUTH, TOWERS, terraces


BAYS, FLOORS = 16, 32
GROUND, BASE, ROOF = .89, 11.74, 141.76


def offices(im):
    """Glass recessed between the real piers. Use offsets to vary each bank of windows."""
    rng = Random(1987)
    d = ImageDraw.Draw(im)
    for i in range(BAYS):
        x = 32*i
        for j in range(FLOORS):
            y = 24*j
            tone = (59, 77, 91) if j < 21 or i < 4 else (38, 50, 61)
            glass = scale(tone, rng.uniform(.74, 1.21))
            gradient(d, (x, y, x+31, y+23), scale(glass, .24), glass)
            d.rectangle((x, y+4, x+31, y+5), scale(glass, .7))
            if rng.random() < .32:
                d.rectangle((x+5, y+4, x+26, y+rng.randrange(6, 14)), scale(glass, 1.26))
            if rng.random() < .35:
                d.line((x+6, y+6, x+24, y+6), (133, 137, 129))
            d.line((x+16, y+2, x+16, y+21), (29, 36, 43))
            for s in (0, 28):
                d.rectangle((x+s, y, x+s+3, y+23), (30, 36, 42))
            if rng.random() < [.52, .11, .74, .32, .51, .79, .29][j%7]:
                v = x+512
                col = scale(rng.choice([(238, 219, 174), (248, 235, 216), (197, 213, 229)]),
                            rng.uniform(.46, .94))
                gradient(d, (v+4, y+3, v+27, y+19), col, scale(col, .25))
                for u in [6, 18]:
                    d.line((v+u, y+5, v+u+7, y+5), scale(col, 1.35))
                d.line((v+16, y, v+16, y+20), (25, 27, 31))
                if rng.random() < .5:
                    d.rectangle((v+18, y+13, v+25, y+20), (25, 27, 31))

def atrium_sheet(im):
    """A single 65 m wide elevation behind the steelwork. Continuous floor
    lines and trees in the lobby avoid repeating an entire street per pane."""
    im.paste(im.crop((0,0,1024,768)).resize((1024,576), Image.Resampling.LANCZOS), (0,0))
    region('bays', 0, 0, 512, 576, .5)
    region('offices', 512, 0, 512, 576, .5)
    glass = Image.new('RGB', (512,192))
    d = ImageDraw.Draw(glass)
    rng = Random(1987)
    gradient(d, (0,0,511,191), (32,45,49), (118,98,77))
    for j, y in enumerate([1, 48, 96, 144]):
        base = y+43
        for i in range(15):
            x = i*37-9
            light = rng.uniform(.41, 1.04)
            tint = scale((162,154,129) if j>=2 else (140,155,157), light)
            gradient(d, (x,y,x+36,base), (27,30,30), tint)
            d.line((x, y, x+(254-x)*.08, y+15), (38,41,43), 2)
            for k in range(3):
                u = x+5+k*11
                d.line((u, y+4+j, u+7, y+4+j), scale((251,234,198),light),2)
                d.rectangle((u, base-19, u+8, base-1), scale(tint,.45))
                d.line((u, base-19, u, base), (42, 42, 37))
            if i%2:
                d.rectangle((x-4, y+8, x, base), scale((158,151,139),light))
            if i%4 == j:
                d.rectangle((x-8,base-7,x+11,base),(62,48,40))
                d.line((x-8,base-8,x+11,base-8),(224,183,129))
        d.line((0,base,511,base), (80,78,72),4)
        d.line((0,base-2,511,base-2),(162,148,127))
    for sign in (-1,1):
        for x in (46,91,132,177):
            x = 256+sign*x
            y = rng.randrange(134, 161)
            d.line((x,185,x+2,y), (47,43,36),2)
            for i in range(65):
                u, v = x+rng.randrange(-12,12), y+rng.randrange(-7,14)
                d.ellipse((u-2,v-3,u+2,v+3), scale((76,94,50),rng.uniform(.43,1.22)))
    reflected = Image.new('RGB', (512,192))
    rd = ImageDraw.Draw(reflected)
    gradient(rd, (0,0,511,191), (66,96,122), (177,188,191))
    for x,z,w in [(-24,26,92),(68,61,94),(162,48,39),(201,131,51),
                  (267,122,54),(321,100,64),(385,77,52),(437,43,83)]:
        rd.rectangle((x,z,x+w,186), (72,86,93))
        for y in range(z+2,186,7):
            rd.rectangle((x+3,y,x+w-3,y+4), (33,52,67))
        for u in range(x,x+w,8):
            rd.line((u,z,u,186),(64,85,93))
    for i, key in enumerate(('atrium','interior')):
        tile = glass if i else Image.blend(glass,reflected,.56)
        im.paste(tile,(512*i,576))
        region(key, 512*i, 576, 512, 192, 1)


def elevation(b, p, width, count, height, seed, corner=False):
    """Tall piers and spandrels over the recessed windows of one planar run."""
    a, e = -width/2, width/2
    top = ROOF-4*(FLOORS-height)
    storey = (top-BASE)/height
    def coords(start):
        u, v = start/BAYS, (start+count)/BAYS
        t = height/FLOORS
        return [(u, 0), (v, 0), (v, t), (u, t)]
    panel(b.glass, p, a, e, BASE, top, -.18, 'bays', 'offices',
          coords(seed%(BAYS-count+1)), coords((seed*7+1)%(BAYS-count+1)))
    # The return bays have deep black corner windows and thinner edges.
    rib = .48 if corner else .82
    for i in range(count+1):
        u = a+width*i/count
        edge = i == 0 or i == count
        w = rib/2 if edge else rib
        if edge:
            u += w/2 if i == 0 else -w/2
        b.stone.box(u, BASE, -.094, w, top-BASE, .27, 'limestone', p, wall=True, ends=False)
    for j in range(height):
        y = BASE+j*storey
        h = .59 if corner else 1.06
        panel(b.stone, p, a, e, y, y+h, 0, 'limestone')
        # Treads are visible when looking down from a bridge or up from the plaza.
        if not corner or j < 4:
            for dy, sign in [(0, -1), (h, 1)]:
                b.stone.panel([p(a, y+dy), p(e, y+dy), p(e, y+dy, -.19), p(a, y+dy, -.19)],
                              (0, sign, 0), 'ash')
    b.stone.box(0, top-.37, -.07, width, .48, .27, 'limestone', p, wall=True)
    # A double-height arcade with wide stone columns at pavement level.
    panel(b.glass, p, a, e, GROUND, BASE, -.27, 'shop1', 'inside1')
    b.stone.box(0, -4.24, -.25, width, GROUND+4.24, .58, 'granite', p, wall=True)
    for dy, h in [(0, .39), (5.1, 1.09), (BASE-GROUND-.81, .82)]:
        b.stone.box(0, GROUND+dy, -.18, width, h, .42, 'limestone', p, wall=True)
    for i in range(count+1):
        w = min(1.08, width*.28)
        x = a+w/2+(width-w)*i/count
        b.stone.box(x, GROUND, -.16, w, BASE-GROUND, .49, 'limestone', p, wall=True, ends=False)
        if count > 1 and i < count:
            x = a+width*(i+.5)/count
            panel(b.glass, p, x-width/count/2, x+width/count/2, GROUND, BASE, -.24,
                  'shop'+str(i%3), 'inside'+str(i%3))
            b.trim.box(x, GROUND, -.18, .09, BASE-GROUND, .22, 'steel', p, wall=True, ends=False)


def tower(b, inner, front, steps):
    # Each river-side step has its own surveyed width and setback.
    back = steps[0][1]
    side = 1 if steps[0][0] > inner else -1
    depth = front-back
    end = side*pi/2
    seed = 3 if side < 0 else 13
    elevation(b, frame(inner, (front+back)/2, -end), depth, 11, FLOORS, seed)
    for i, (right,z) in enumerate(steps):
        left = inner if not i else steps[i-1][0]
        w = abs(right-left)
        mid = (right+left)/2
        height = FLOORS-i
        top = ROOF-4*i
        last = i+1 == len(steps)
        # Wrap the precast grid around every projecting corner, including the return.
        elevation(b, frame(mid, front), w, 1 if i else 12, height, i+seed, i > 0)
        elevation(b, frame(mid, z, pi), w, 1 if i else 12, height, i+seed+2, i > 0)
        wall = front-z if last else steps[i+1][1]-z
        elevation(b, frame(right, z+wall/2, end), wall, 6 if last else 1, height,
                  seed-i, not last)
        # Horizontal treads and vertical risers, with a dark equipment grille.
        b.stone.panel([(left, top, z), (right, top, z), (right, top, front),
                       (left, top, front)], UP, 'paving')
        if not last:
            p = frame(right, (z+wall+front)/2, end)
            l = (front-z-wall)/2
            panel(b.trim, p, -l, l, top-4, top, 0, 'grille')
            b.trim.box(0, top-.18, .04, 2*l, .25, .18, 'aluminium', p, wall=True)
        if i:
            b.trim.box(mid, top, (z+front)/2, w-.22, 2.24, front-z-.26, 'grille')
            for edge in (front-.082, z+.082):
                b.stone.box(mid, top, edge, w-.06, 2.21, .16, 'limestone')
        if not i:
            b.stone.box(mid, top, (front+back)/2, w-3.2, 2.24, depth-5.2, 'ash')
            for p, width in edges(mid, (front+back)/2, w-3.26, depth-5.26):
                b.stone.box(0, top+.07, .04, width, 1.72, .17, 'limestone', p, wall=True)
            for j in (-1, 0, 1):
                b.trim.box(mid+j*8, top+2.10, (front+back)/2, 6.4, .12, 10.9, 'grille')


def glazed(b, p, width, lo, hi, start, stop, bars):
    if hi-lo < .06:
        return
    u = (lo-GROUND)/(20-GROUND)
    v = (hi-GROUND)/(20-GROUND)
    panel(b.glass, p, -width/2, width/2, lo, hi, -.022, 'atrium', 'interior',
          [(start,u), (stop,u), (stop,v), (start,v)])
    for j in range(bars+1):
        x = width*(j/bars-.5)
        b.trim.box(x,lo,.06,.099,hi-lo,.17,'steel',p,wall=True,ends=False)
    for y in (lo, 4.94, 5.33, 9.95, 10.28, 14.88, 15.24, hi-.12):
        if lo <= y < hi:
            b.trim.box(0,y,.075,width,.112,.23,'nickel',p,wall=True)


def cap(b, box):
    l, r, back, front, height = box
    x, z, w, d = (l+r)/2, (back+front)/2, r-l, front-back
    b.stone.box(x,-3.9,z,w,GROUND+3.9,d,'granite')
    b.trim.box(x,height-.23,z,w,.23,d,'steel')
    b.trim.box(x,height-.04,z,w-.15,.084,d-.15,'grille')
    count = max(2,round(w/2.6))
    for i in range(1,count):
        b.trim.box(l+w*i/count,height,z,.1,.088,d-.18,'nickel')
    count = max(2,round(d/3))
    for i in range(1,count):
        b.trim.box(x,height,z+d*(i/count-.5),w-.15,.083,.14,'nickel')


def portico(b, p, river=False):
    """A steel balcony above the entrance, with the doors under its soffit."""
    steps = 10 if river else 6
    for s in (-1,1):
        for j in (5.01, 5.84):
            b.trim.box(s*j,GROUND,.26,.31,10.6,.7,'aluminium',p)
    b.entrance(p, 9.92, GROUND+.02, 3.94, 3, steps, 3.84)
    for i in range(1 if river else 2):
        floor = GROUND+4.37+4.8*i
        reach = 3.94 if river else 2.61-.27*i
        w = 10.78
        q = lambda u,y,v=0: p(u,y,reach+v)
        for y in (floor-.29,floor+4.06):
            b.trim.box(0,y,reach/2,w,.36,reach+.24,'aluminium',p)
        panel(b.glass,q,-5.24,5.24,floor,floor+4.1,0,'hall','hall-night')
        for j in range(7):
            b.trim.box((j-3)*1.74,floor,.041,.083,4.1,.13,'steel',q,wall=True)
        for s in (-1,1):
            b.trim.box(s*5.29,floor,reach/2,.32,4.12,reach+.15,'aluminium',p)
        b.trim.box(0,floor+.32,.13,10.6,.1,.1,'steel',q)


def atrium(b):
    # Continuous street frontage, with the lower three-storey wings either
    # side of the raised central roof. Map the entire width just once.
    for i, box in enumerate(SOUTH):
        cap(b, box)
        l, r, back, front, h = box
        w, x = r-l, (l+r)/2
        p = frame(x, front)
        glazed(b,p,w,GROUND,h,(l+35.4)/65,(r+35.4)/65,round(w/1.62))
        if i != 1:
            # Exposed rear face of the short wings.
            p = frame(x, back, pi)
            glazed(b,p,w,GROUND,h,(r+35.4)/65,(l+35.4)/65,round(w/1.62))
        else:
            for side in (-1,1):
                u = l if side < 0 else r
                q = frame(u,(front+back)/2,side*pi/2)
                glazed(b,q,front-back,16,h,.31,.48,6)
            for u,v in ((l,-10.5),(5.1,r)):
                p = frame((u+v)/2, back, pi)
                glazed(b,p,v-u,GROUND,h,(v+35.4)/65,(u+35.4)/65,5)

    for box in CENTER:
        cap(b,box)
        l,r,back,front,h = box
        x, z = (l+r)/2, (back+front)/2
        q = frame(x,back,pi)
        glazed(b,q,r-l,16 if h==20 else GROUND,h,.38,.62,10)
        for s in (-1,1):
            q = frame(l if s<0 else r,z,s*pi/2)
            glazed(b,q,front-back,GROUND,h,.32,.46,5)

    # Independent treads on both sides of the north portal. Only expose the
    # walls rising above adjacent squares. This also closes oblique views.
    cells = list(terraces())
    for cell in cells:
        l,r,back,front,h = cell
        x, z, w, d = (l+r)/2,(back+front)/2,r-l,front-back
        cap(b,cell)
        for i,(p,length) in enumerate(edges(x,z,w,d)):
            if i==0 or i==1 and x<0 or i==3 and x>0:
                continue
            sx,_,sz = p(0,0,.1)
            floor = max([GROUND]+[v for a,e,f,g,v in cells if a<sx<e and f<sz<g])
            if floor >= h:
                continue
            glazed(b,p,length,floor,h,(r+35.4)/65,(l+35.4)/65,2)
            for j in (-1, 1):
                u = j*(length/2-.21)
                b.trim.box(u,floor,.08,.24,h-floor,.19,'aluminium',p,wall=True)
            for y in (floor+.07, h-.53):
                b.trim.box(0,y,.08,length,.37,.23,'aluminium',p,wall=True)

    portico(b,frame(-2.51,11.8))
    portico(b,frame(-2.7,-16.9,pi),True)
    for s in (-1,1):
        # Two low planters, a narrow aisle and a cap over each row of posts.
        x = -2.51+18.6*s
        b.stone.box(x,-.57,13.14,21,1.62,2.69,'ash')
        b.stone.box(x,1.041,13.14,21.15,.112,2.73,'limestone')
        for j in range(8):
            b.trim.box(x+(j-3.5)*2.92,1.15,13.86,.115,5.99,.119,'steel')
        for z in (12.12,13.87):
            b.trim.box(x,7.14,z,20.97,.12,.13,'steel')


if __name__ == '__main__':
    pair = Building('lg-twin-towers')
    offices(pair.tex)
    atrium_sheet(pair.tex)
    for data in TOWERS:
        tower(pair,*data)
    atrium(pair)
    pair.export()
