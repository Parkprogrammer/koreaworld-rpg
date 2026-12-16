"""Dongdaemun, Doota Mall and Doosan Tower, viewed from Jangchungdan-ro.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_doota.py -- doota-mall.glb
node scripts/compress-heroes.mjs doota-mall.glb
Blender 4.3, fonts-noto-cjk. Use the game's existing asset path to publish.

Game frame from world-static and landmarks-meta, chunk 5,-1 (ODbL).
Keep the 156.2 m envelope within the existing pair of game colliders.
The building and its heights are marked approxDims. The roof plant, back
and lighting are estimates. This is a reconstruction from historical views,
not evidence of current leases. The north wing and foyer are compressed to
fit the existing game footprint. The sign uses plain Korean type. The
coloured relief is original artwork, not a copy of a commercial billboard.

Visual references only, read from south to north on the east elevation.
https://commons.wikimedia.org/wiki/File:Korea_Lotte_Fitin_Dongdaemun_16_(14439456189).jpg
2014-07-11, stone courses with fasteners, three window rows and sloped atrium.
https://commons.wikimedia.org/wiki/File:Buildings_of_the_Doota_Mall_near_Dongdaemun_Market.jpg
2012-07-23, evening atrium, dining layers, raking glass fins and ceiling.
https://commons.wikimedia.org/wiki/File:The_Doota_Mall_in_Seoul.jpg
2012-07-23, framed display, projecting retail block and vertical glazing.
https://commons.wikimedia.org/wiki/File:Dongdaemun_2017_September.jpg
2017-09-16, short side of tower, corner windows, intermediate and crown vent bands.
https://ko.wikipedia.org/wiki/두산타워 (34 above-ground floors, 156 m)
"""
from math import hypot
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/blender"))
from sky_hyperion import Plane, Surface

STONE, SHADE, LIGHT = 0xd9d7cc, 0x918d84, 0xf1eee5
STAINLESS, ANODIZED, CHARCOAL = 0xbebdb9, 0x697274, 0x232d34
SKY, COBALT, INK = 0x547993, 0x2b4a68, 0x172834
AMBER, CHROME = 0xffe3bd, 0xebf6ff
stone = Surface("Pearl_granite", .69, .03)
glass = Surface("Indigo_glazing", .21, .37)
steel = Surface("Brushed_alloy", .39, .50)
warm = Surface("Night_Glow_Dining", .34, .07, (.94,.55,.24))
cool = Surface("Night_Glow_Sign", .34, .11, (.58,.75,.90))
inside = Surface("Night_Glow_Shopfront", .40, .11, (.25,.079,.024))
batches = stone, glass, steel, warm, cool, inside

# Street faces east. As seen from DDP, horizontal u grows northward.
def local(u, y, d):
    return (d, y, -u)


east = Plane(local)


def relief(p, surface, a, b, base, top, back, face, color):
    """Project one course. Leave the buried vertical back open."""
    p.panel(surface, a, b, base, top, face, color)
    for y, near, far, gain in [(base,back,face,.57), (top,face,back,1.08)]:
        surface.add([p(a,y,near),p(b,y,near),p(b,y,far),p(a,y,far)],color,gain)


def shell(sections, finish, color):
    """Bridge adjacent octagonal rings, including reveals at the same height."""
    def ring(y, w, d, corner):
        return [local(u,y,v) for u,v in (
            (-w+corner,d),(w-corner,d),(w,d-corner),(w,-d+corner),
            (w-corner,-d),(-w+corner,-d),(-w,-d+corner),(-w,d-corner))]
    lower = ring(*sections[0])
    for section in sections[1:]:
        upper = ring(*section)
        for i in range(8):
            finish.add([lower[i-1],lower[i],upper[i],upper[i-1]],color)
        lower = upper
    finish.add(lower,color)


def tower():
    # 26 courses above the eight retail levels. Each corner is a
    # separate strip of glass. The vent belt only covers the split floor.
    w,d,c = 23.25,12.44,4.15
    corners = [(-w+c,d),(w-c,d),(w,d-c),(w,-d+c),(w-c,-d),
               (-w+c,-d),(-w,-d+c),(-w,d-c)]
    base, top = 37.8, 144.1
    step = (top-base)/26
    for side,(u,v) in enumerate(corners):
        x,z = corners[(side+1)%8]
        width = hypot(x-u,z-v)
        p = Plane(local,u,v,(x-u)/width,(z-v)/width)
        bays = round(width/1.54)
        pitch = width/bays
        p.panel(glass,0,width,base,top,0,COBALT)
        for i in range(bays):
            # Full-height mullions behind projecting spandrels.
            a = i*pitch
            p.panel(steel,a,a+.074,base,top,.073,STAINLESS)
        for floor in range(26):
            y = base+floor*step
            h = 3.01 if floor in (1,4,12) else 2.46
            v0, v1 = y+.19, y+.19+h
            fac = ((29*floor+17*side)%31)/30
            p.panel(glass,0,width,v0,v1,.008,SKY if floor<4 else COBALT,.81+fac*.43)
            p.panel(steel,0,width,v1-.44,v1-.392,.066,STAINLESS)
            p.panel(glass,0,width,v0,v0+.24,.018,INK)
            if floor in (2,5):
                p.panel(steel,0,width,v0,v1,.022,CHARCOAL)
                for i in range(9):
                    y0 = v0+.14+.24*i
                    p.panel(steel,0,width,y0,y0+.042,.05,ANODIZED)
            else:
                # Individual blinds and groups of occupied desks, set back
                # from the aluminium grid. These are static, estimated lights.
                for i in range(0,bays,3):
                    a,b = i*pitch+.04,min(width,(i+3)*pitch)-.01
                    k = (floor*17 + i*23 + side*31 + i*floor) % 37
                    if k<9:
                        mat = cool if k<6 else warm
                        p.panel(mat,a,b,v0+.25,v1-.45,.026,0x748e9e,.62+k*.036)
                    if k%3==0:
                        p.panel(glass,a,b,v1-.71-.08*(k%8),v1-.462,.041,0x7c8e97,.79)
            relief(p,stone,0,width,v1,y+step+.18,.0,.146,STONE)
            p.panel(steel,0,width,v1+.06,v1+.117,.15,SHADE)
            # Narrow vertical expansion joints in the pale granite.
            for i in range(3,bays,4):
                p.panel(steel,pitch*i,pitch*i+.024,v1,y+step+.17,.155,SHADE)
        if side%2==0:
            for i in (.12,width-.12):
                p.box(steel,i,base,.093,.18,top-base,.159,LIGHT)
    # The tower terminates in a continuous perforated parapet, not steps.
    shell([(144.1,23.42,12.61,4.25),(150.5,23.42,12.61,4.25),
           (150.76,23.21,12.4,4.15)],stone,STONE)
    for side in range(0,8,2):
        u,v = corners[side]
        x,z = corners[side+1]
        width = hypot(x-u,z-v)
        p = Plane(local,u,v,(x-u)/width,(z-v)/width)
        for i in range(round(width/.89)):
            a = (i+.15)*.89
            p.panel(steel,a,a+.56,144.57,145.46,.187,ANODIZED)
            p.panel(steel,a,a+.04,145.57,150.37,.19,SHADE)
    Plane(local,-10.5,12.68).letters(cool,"두산타워",11.7,147.92,.08,0x245084)
    east.box(steel,-1,150.76,-1,21,1.15,10,ANODIZED)
    for i in range(5):
        east.box(steel,-9+4*i,151.91,-1,2.8,.74,6,STAINLESS)
    east.box(steel,-11,150.76,-5,.205,5.44,.205,STAINLESS)
    east.box(steel,-10.24,150.76,-5,.094,4.18,.094,ANODIZED)
    for i in range(6):
        east.box(steel,-10.62,151.4+i*.55,-5,.80,.063,.076,STAINLESS)


def cladding(p, a, b, lo, hi, d, nx, ny, pins=False):
    """Smooth stone tiles on a dark backing with visible panel joints."""
    p.panel(stone,a,b,lo,hi,d-.012,SHADE)
    for i in range(nx):
        x = a+i*(b-a)/nx
        for j in range(ny):
            y = lo+j*(hi-lo)/ny
            gain = 1-.013*((7*i+11*j+i*j)%4)
            p.panel(stone,x+.017,x+(b-a)/nx-.017,y+.019,y+(hi-lo)/ny-.019,d,STONE,gain)
            if pins and i and j:
                p.panel(steel,x-.072,x+.072,y-.098,y+.098,d+.034,CHARCOAL)
                p.panel(steel,x-.04,x+.04,y-.052,y+.064,d+.046,STAINLESS)


def clerestory(p, a, b, depth, bays):
    for i in range(3):
        y = 22.2+i*5.2
        h = 3.09 if i!=1 else 2.11
        p.panel(glass,a,b,y,y+h,depth-.14,SKY)
        for j in range(bays):
            x, w = a+j*(b-a)/bays,(b-a)/bays
            p.box(stone,x+.105,y,depth-.047,.204,h,.24,LIGHT)
            p.panel(steel,x+.214,x+w,y+h-.62,y+h-.52,depth-.098,STAINLESS)
            if (i*2+j)%5==2:
                p.panel(cool,x+.235,x+w,y+.12,y+h-.68,depth-.096,0x8ca3aa)
        relief(p,stone,a,b,y+h,y+5.2,depth-.14,depth,STONE)
        relief(p,steel,a,b,y-.066,y+.018,depth-.15,depth+.088,STAINLESS)
        p.panel(steel,a,b,y+h+.025,y+h+.09,depth+.01,SHADE)
    p.panel(steel,a,b,37.72,37.8,depth+.017,LIGHT)


def foyer(p, a, b, count, entry=False):
    """Transom glass, pivots and recessed frames beneath the soffit."""
    depth = 12.8
    p.panel(glass,a,b,-.24,5.7,depth-.18,INK)
    span = (b-a)/count
    for i in range(count):
        x = a+span*i
        face = depth-.1 if entry else depth+.015
        p.panel(glass,x+.045,x+span-.045,.14,3.64,face,COBALT if entry else SKY)
        p.panel(glass,x+.045,x+span-.045,3.74,5.52,face,0x375a6e)
        p.panel(warm,x+.095,x+span-.095,4.22,4.69,face+.014,0x8b8779)
        p.panel(steel,x+.05,x+span-.05,.14,.29,face+.025,STAINLESS)
        if entry:
            p.panel(inside,x+.112,x+span-.112,2.39,3.35,face+.014,0x24445b)
            p.panel(warm,x+.29,x+span-.29,2.84,2.923,face+.033,AMBER)
            p.box(steel,x+span/2,.11,depth,.064,3.57,.12,STAINLESS)
            for step in (-.19,.19):
                xx = x+span/2+step
                p.box(steel,xx,1.03,depth+.087,.042,1.18,.067,LIGHT)
                for h in (1.08,2.07):
                    p.box(steel,xx,h,depth-.01,.038,.064,.19,STAINLESS)
            for y in (1.39,1.56):
                p.panel(steel,x+.05,x+span-.05,y,y+.064,depth-.064,STAINLESS)
        else:
            # Display niches, merchandise silhouettes and shelf lights.
            p.panel(inside,x+.112,x+span-.112,.91,2.72,face+.012,0x506572)
            for j in range(3):
                left = x+.17+j*(span-.34)/3
                p.panel(glass,left,left+(span-.47)/4,.86,
                        1.29+.24*((j+i)%4),face+.038,0x274558)
            # Draw a highlight on the upper edge of a display shelf.
            p.panel(warm,x+.062,x+span-.062,2.81,2.9,face+.017,AMBER)
            p.panel(steel,x+.062,x+span-.062,.74,.827,face+.017,ANODIZED)
        p.box(steel,x+.042,.08,depth+.054,.091,5.51,.22,ANODIZED)
    for y in (.025,3.59,5.41):
        p.box(steel,(a+b)/2,y,depth+.042,b-a,.142,.239,STAINLESS)
    p.box(stone,(a+b)/2,-.23,depth,b-a,.34,1.12,SHADE)


def atrium():
    # Receding bays have unequal widths. Keep the five divisions aligned
    # up the incline and continue them over the vertical top two storeys.
    def point(t,y,offset):
        f = min(1,(y-6.3)/19.5)
        l = -5.55+6.26*f
        r = 13.82-1.35*f
        return local(l+(r-l)*t,y,17.16-3.46*f+offset)

    def panel(surface,a,b,lo,hi,d,color,gain=1):
        surface.add([point(a,lo,d),point(b,lo,d),point(b,hi,d),point(a,hi,d)],color,gain)

    for j in range(6):
        y = 6.3+j*4.875 if j<4 else 25.8+(j-4)*5.91
        h = 4.875 if j<4 else 5.91
        for i in range(5):
            a,b = i*.2,(i+1)*.2
            panel(glass,a,b,y,y+h,.0,0x1a2b37 if j<4 else SKY,.91+.065*((i+j)%3))
            for n in range(4):
                x = a+.05*n
                # Alternating views of lit shop ceilings from below.
                if (i*3+j*13+n)%11>1:
                    panel(inside,x+.001,x+.048,y+.84,y+2.53,.024,0x423e3c,.7+(n%2)*.25)
                    # Warm pendant lights below the ceiling behind each rail.
                    for pos in (x+.014,x+.037):
                        h0 = y+1.62+.15*((n+j+i)%4)
                        panel(steel,pos-.001,pos+.001,h0,y+2.55,.041,INK)
                        panel(warm,pos-.004,pos+.004,h0-.22,h0,.051,AMBER)
                    panel(steel,x+.004,x+.043,y+1.16,y+1.25,.048,CHARCOAL)
                if j%2==1 and (i+n)%3==0:
                    panel(cool,x+.019,x+.037,y+2.37,y+2.49,.045,CHROME)
                panel(steel,x,x+.0028,y+.02,y+h-.02,.052,CHARCOAL)
            for k in (.7,2.08,2.88,3.93):
                panel(steel,a,b,y+k,y+k+.074,.067,CHARCOAL)
            panel(steel,a,a+.013,y,y+h,.15,STAINLESS)
            for t,near,far in ((a,0,.15),(a+.013,.15,0)):
                steel.add([point(t,y,near),point(t,y,far),point(t,y+h,far),
                           point(t,y+h,near)],ANODIZED)
        panel(steel,.987,1,y,y+h,.155,STAINLESS)
        if j%2==0:
            panel(stone,0,1,y,y+.41,.172,LIGHT)
            panel(steel,0,1,y+.41,y+.49,.176,SHADE)
        # Return each inclined side into the wall. The backing is continuous
        # behind the glass, including where the top is only slightly proud.
        for t,sgn in ((0,-1),(1,1)):
            low, high = point(t,y,.0),point(t,y+h,.0)
            a,b = (13.4,low[1],low[2]),(13.4,high[1],high[2])
            pts = [a,low,high,b]
            glass.add(pts if sgn<0 else pts[::-1],INK)
    panel(stone,0,1,36.73,37.62,.172,LIGHT)
    a,b = point(0,37.62,.172),point(1,37.62,.172)
    steel.add([a,b,(13.4,b[1],b[2]),(13.4,a[1],a[2])],STAINLESS)


def canopy():
    # Entrance directly below the flared glass. The supporting posts and
    # mullions terminate short of the pedestrian side of the game collider.
    a,b = -5.59,14.04
    east.box(stone,(a+b)/2,5.28,15.16,b-a,1.02,4.33,LIGHT)
    east.box(steel,(a+b)/2,5.174,15.17,b-a,.101,4.37,ANODIZED)
    east.box(steel,(a+b)/2,6.245,17.35,b-a,.055,.11,STAINLESS)
    east.box(steel,(a+b)/2,5.29,17.36,b-a,.08,.065,SHADE)
    for i in range(5):
        u = a+(b-a)*i/4
        east.box(stone,u,-.15,16.54,.42,5.34,.51,STONE)
        east.box(steel,u,-.15,16.54,.45,.57,.54,ANODIZED)
        east.box(steel,u,4.91,16.54,.48,.25,.57,STAINLESS)
        if i<4:
            for k in (.19,.5,.81):
                x = u+(b-a)*k/4
                for v in (13.67,15.19,16.9):
                    east.box(steel,x,5.123,v,.36,.052,.34,CHARCOAL)
                    east.box(warm,x,5.102,v,.28,.03,.26,AMBER)
    for i in range(12):
        u = a+i*(b-a)/12
        east.panel(steel,u,u+.028,5.37,6.26,17.34,ANODIZED)
    Plane(local,(a+b)/2,17.375).letters(cool,"두타몰",2.78,5.818,.04,CHARCOAL)


def display(width, height):
    """Frame a geometric textile pattern in the north display recess."""
    p = Plane(lambda u,y,d: local(u+18.39,y+8.19,d+13.41))
    p.box(steel,0,-.21,-.08,width+.42,height+.42,.20,CHARCOAL)
    p.box(steel,0,-.089,.02,width+.178,height+.178,.117,STAINLESS)
    p.panel(stone,-width/2,width/2,0,height,.089,0x1d394a)
    # Overlapping colours are cut into a single plane like jogakbo.
    palette = [0xf4daae,0xd46547,0xe2a043,0x294e64,0x679c96,0xb24349]
    for c in range(4):
        for r in range(5):
            u = width*(c/4-.50)
            y = height*r/5
            x = u+width/4
            h = y+height/5
            corners = [p(u,y,.105),p(x,y,.105),p(x,h,.105),p(u,h,.105)]
            if (r+c)%2:
                corners = corners[1:]+corners[:1]
            for i in (0,2):
                color = palette[(r*c+r+2*c+i)%len(palette)]
                stone.add([corners[i],corners[i+1],corners[(i+2)%4]],color)
    for j in (-1,0,1):
        x = j*width*.36
        p.box(steel,x,height+.139,.119,.41,.109,.077,CHARCOAL)
        p.panel(warm,x-.17,x+.17,height+.088,height+.116,.169,AMBER)


def retail():
    # Recess the room behind the window planes all the way to the plinth.
    east.box(stone,0,-4.2,-.29,50.1,42,25.58,SHADE)
    east.box(steel,0,37.71,-.16,50.44,.09,25.69,ANODIZED)
    # The southern stone panel and the stepped glass entrance are both
    # visible from across the road. Keep the panel clips off the window band.
    cladding(east,-25.23,13.42,5.57,22.2,13.395,22,10,True)
    clerestory(east,-25.23,13.42,13.394,18)
    relief(east,steel,-25.23,13.42,5.45,5.617,12.3,13.51,ANODIZED)
    foyer(east,-25.17,-5.58,10)
    foyer(east,-5.58,13.92,8,True)
    foyer(east,13.92,25.19,6)
    # The taller retail wing returns towards the atrium above the arcade.
    wing = 13.39
    cladding(east,13.4,25.24,5.63,22.2,wing,7,10)
    clerestory(east,13.4,25.24,wing,6)
    relief(east,steel,13.40,25.24,5.36,5.672,12.5,13.55,STAINLESS)
    east.box(stone,13.7,5.58,12.97,.83,32.13,.794,STONE)
    # Two narrow glazed strips flank the display case on the outer end.
    for x in (22.91,24.05):
        east.panel(glass,x,x+.99,5.68,37.71,13.496,COBALT)
        for k in range(8):
            low = 5.73+3.983*k
            east.panel(steel,x,x+.99,low,low+.111,13.528,STAINLESS)
            east.panel(glass,x,x+.084,low+.12,low+3.87,13.515,SKY)
    display(7.86,10.24)
    atrium()
    canopy()


def returns():
    for sign in (-1,1):
        p = Plane(local,sign*25.19,0,0,-sign)
        left,right = (-13.39,13.41) if sign>0 else (-13.41,13.39)
        cladding(p,left,right,5.51,22.2,.06,16,10)
        clerestory(p,left,right,.064,12)
        # Side entrance display glazing and piers.
        p.panel(stone,left,right,-4.18,.36,.07,SHADE)
        p.panel(glass,left,right,.36,5.52,.001,COBALT)
        for i in range(12):
            x,w = left+i*(right-left)/12,(right-left)/12
            p.box(steel,x+.047,.34,.043,.091,5.16,.166,STAINLESS)
            if i%4==0:
                p.box(stone,x+.135,-.19,.167,.29,5.74,.279,LIGHT)
            if (i+2*sign)%5!=1:
                p.panel(warm,x+.29,x+w-.08,3.6,4.14,.042,AMBER)
            p.panel(glass,x+.29,x+w-.046,.47,1.23,.027,INK)
        for y in (3.36,5.22):
            relief(p,steel,left,right,y,y+.17,.018,.221,ANODIZED)
        for i in (0,1):
            x = left+2.8+i*1.71
            p.panel(glass,x,x+1.51,5.58,22.2,.105,COBALT)
            for j in range(4):
                y = 5.65+j*4.132
                p.panel(steel,x,x+1.51,y,y+.134,.127,ANODIZED)
    p = Plane(local,0,-13.38,-1,0)
    cladding(p,-25.1,25.1,5.48,22.2,0,24,7)
    clerestory(p,-25.1,25.1,0,23)
    for i in range(5):
        x = -22+i*9
        p.panel(steel,x,x+7.64,-.1,5.46,.021,ANODIZED)
        p.panel(steel,x+.26,x+7.38,.06,4.76,.041,CHARCOAL)
        for k in range(20):
            y = .07+k*.228
            p.panel(steel,x+.28,x+7.36,y,y+.195,.061,0x70777a)
        p.panel(warm,x+2.31,x+5.33,5.07,5.18,.063,AMBER)
        for j in (0,1):
            u = x+.33+j*6.90
            p.box(steel,u,-.56,.076,.21,1.7,.248,ANODIZED)
            p.panel(stone,u-.106,u+.106,.83,1.03,.211,0xeea431)


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for surface in batches:
        surface.points.clear()
        surface.faces.clear()
        surface.colors.clear()
    tower()
    retail()
    returns()
    # Blender's planar type tessellation emits slivers that collapse at
    # 16-bit position precision. Omit those triangles before compression.
    def printable(face):
        if len(face) != 3:
            return True
        (_,a,b),(_,c,d),(_,e,f) = (cool.points[i] for i in face)
        return abs((c-a)*(f-b)-(d-b)*(e-a)) > .00006

    cool.faces[:] = [face for face in cool.faces if printable(face)]
    budget = {s.name:s.emit() for s in batches}
    print('Doota',budget,sum(budget.values()),'triangles')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',
                              export_yup=True,export_texcoords=False,
                              export_normals=True,export_attributes=True,
                              export_animations=False,export_cameras=False,
                              export_lights=False)


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))
