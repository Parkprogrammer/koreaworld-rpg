"""Original neighborhood cafe study in meters, fitted to the illustrative 9 by 10 m room.
동네 카페 내부의 창작 예시다. 실제 점포의 치수나 제품을 재현하지 않는다.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/build_cafe_bar.py
"""

import json
import struct
from functools import lru_cache
from math import cos, pi, sin, sqrt
from pathlib import Path
from random import Random
from subprocess import run

import bpy
from mathutils import Vector, geometry
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'public/zones/interior-cafe-bar.glb'
TOP = 1.06
WOOD = '#875037'
OAK = '#ae7149'
WENGE = '#4f2f26'
STONE = '#f1e4ca'
CREAM = '#fff4db'
GOLD = '#c78c47'
WARM = '#ffe2a2'
SAGE = '#567970'
PINE = '#284b43'
TEA = '#b56743'
COAL = '#282526'
IRON = '#373c40'
STEEL = '#a9b6bd'
ICE = '#dce6e5'

# All layout calculations use the interior's Y-up coordinates. Convert to Z-up
# once when making the Blender mesh and reverse this on export.
points, tints, faces = [], [], []
rng = Random(1601)


@lru_cache(None)
def linear(code):
    def channel(i):
        u = int(code[i:i+2], 16)/255
        return u/12.92 if u <= .04045 else ((u+.055)/1.055)**2.4
    return tuple(channel(i) for i in (1, 3, 5))


def rgb(c):
    return linear(c) if isinstance(c, str) else c


def tint(c, k):
    return tuple(v*k for v in rgb(c))


def mix(a, b, k):
    return tuple(x+(y-x)*k for x, y in zip(rgb(a), rgb(b)))


def vert(p, c):
    points.append((p[0], -p[2], p[1]))
    tints.append(rgb(c))
    return len(points)-1


def strip(first, second, loop=True):
    for i in range(len(first) if loop else len(first)-1):
        j = (i+1) % len(first)
        a, b, c, d = first[i], first[j], second[j], second[i]
        faces.extend(((a, b, c), (a, c, d)))


def quad(a, b, c, d, low, high=None):
    top = high or low
    k = len(points)
    for p, color in ((a,low), (b,low), (c,top), (d,top)):
        vert(p, color)
    faces.extend(((k, k+1, k+2), (k, k+2, k+3)))


def front(x, y, z, w, h, c, top=None):
    l, r, b, t = x-w/2, x+w/2, y-h/2, y+h/2
    quad((l,b,z), (r,b,z), (r,t,z), (l,t,z), c, top)


def box(x, y, z, w, h, d, c, show='frbltu', top=None):
    l, r, b, t, f, k = x-w/2, x+w/2, y-h/2, y+h/2, z+d/2, z-d/2
    base = [(l,b,f), (r,b,f), (r,b,k), (l,b,k)]
    upper = [(u,t,v) for u,_,v in base]
    for i, label in enumerate('frbl'):
        if label in show:
            j = (i+1)%4
            quad(base[i], base[j], upper[j], upper[i], c, top)
    if 't' in show:
        quad(*upper, top or c)
    if 'u' in show:
        quad(*base[::-1], tint(c,.78))


def circle(x, y, z, rx, rz, n, phase=0):
    for i in range(n):
        a = phase+2*pi*i/n
        yield (x+rx*cos(a), y, z-rz*sin(a))


def cap(row, p, c, reverse=False):
    center = vert(p, c)
    for i, v in enumerate(row):
        w = row[(i+1) % len(row)]
        faces.append((center, w, v) if reverse else (center, v, w))


def round_rect(x, y, z, w, d, r, n, split=0):
    for sx, sz, start in ((1,1,-1), (1,-1,0), (-1,-1,1), (-1,1,2)):
        for i in range(n+1):
            a = (start+i/n)*pi/2
            yield (x+sx*(w*.5-r)+r*cos(a), y, z+sz*(d*.5-r)-r*sin(a))
        if start in (0,2):
            for j in range(split):
                yield (x+sx*(w*.5-r)*(1-2*(j+1)/(split+1)), y, z+sz*d*.5)


def slab(x, y, z, w, h, d, r, c, n=2, top=None, bottom=False, lid=True, split=0):
    cols = [c, top or c]
    rows = [[vert(p, cols[i]) for p in round_rect(x,y+(i-.5)*h,z,w,d,r,n,split)] for i in (0,1)]
    strip(*rows)
    if lid:
        cap(rows[1], (x,y+h*.5,z), cols[1])
    if bottom:
        cap(rows[0], (x,y-h*.5,z), cols[0], True)


def turn(x, y, z, profile, n=10, aspect=1, close=True, under=False, polished=False):
    """Lathe profile in (height, radius, color). Descending rows form hollow rims."""
    prev = None
    for dy, radius, c in profile:
        row = []
        for i, p in enumerate(circle(x,y+dy,z,radius,radius*aspect,n)):
            k = 1
            if polished:
                a = i*2*pi/n
                k = .43+.43*cos(a-.4)**2+.93*abs(cos(2*a+.38))**10
            row.append(vert(p, tint(c,k)))
        if prev is not None:
            strip(prev, row)
        elif under:
            cap(row, (x,y+dy,z), c, True)
        prev = row
    if close:
        cap(row, (x,y+dy,z), c)


def pipe(path, radius, c, n=6, closed=False):
    pts = [Vector(p) for p in path]
    e = None
    for i, p in enumerate(pts):
        t = (pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]).normalized()
        if e is None:
            e = Vector((1,0,0) if abs(t.x)<.9 else (0,0,1))
        e = (e-e.dot(t)*t).normalized()
        v = t.cross(e)
        row = [vert(p+radius*(e*cos(j*2*pi/n)+v*sin(j*2*pi/n)),c) for j in range(n)]
        if i:
            strip(prev, row)
        elif closed:
            cap(row, p, c, True)
        prev = row
    if closed:
        cap(row,p,c)


def limestone():
    # Use a tessellated stone surface for contact shadows. A separate shadow
    # decal can flicker against the counter when the room is far from Seoul.
    slab(0,1.038,-3.36,7.10,.044,.72,.089,'#c9ad87',4,STONE,True,False,split=8)
    pts = [Vector((x,-z)) for x,_,z in round_rect(0,TOP,-3.36,7.1,.72,.089,4,split=8)]
    for row in range(6):
        for col in range(46):
            pts.append(Vector(((col-22.5)*.153+.023*(row%2),3.076+.113*row+.006*sin(1.44*col))))
    surface, _, triangles, *_ = geometry.delaunay_2d_cdt(pts, [], [], 0, 1e-6)
    start = len(points)
    feet = [(-2.617,-3.362,.69,.226),(-1.303,-3.393,.36,.196),(-.538,-3.446,.103,.137),
            (.244,-3.471,.13,.085),(.58,-3.471,.076,.048),(.329,-3.157,.045,.055),
            (1.058,-3.24,.042,.035),(1.306,-3.316,.042,.035),
            (2.215,-3.37,.596,.175),(3.175,-3.41,.047,.07)]
    for x, d in surface:
        distance = min(sqrt(max(abs(x-cx)-rx,0)**2+max(abs(-d-cz)-rz,0)**2)
                       for cx,cz,rx,rz in feet)
        vein = sin(11*x+18*d+sin(x*5+d*7))**16
        color = mix(STONE,'#c49c72',.17*vein+.042*sin(x*6+d*3))
        vert((x,TOP,-d),tint(color,.5+.50*min(1,distance/.165)))
    for a, b, c in triangles:
        faces.append((start+a,start+b,start+c))


def counter():
    # Preserve the original 7 by .70 collider. The staff side is set back
    # slightly so the clerk at (.90, -4.05) can turn while taking an order.
    box(0,.071,-3.401,6.85,.142,.594,'#271f1c','frbl')
    box(0,.135,-3.395,6.92,.025,.634,'#926137','frbl')
    box(0,.562,-3.394,6.976,.84,.659,'#4d3024','frbltu')
    box(0,.995,-3.396,7.01,.035,.703,WENGE)
    box(0,.991,-3.041,6.95,.012,.017,WARM,'frlu')
    # A quarter-round return and a highlight at the edge of each walnut flute.
    count = 90
    pitch = 6.924/count
    for i in range(count):
        x = (i-(count-1)*.5)*pitch
        col = tint(mix('#965730','#a56843',rng.random()),rng.uniform(.84,1.13))
        lower, upper = [], []
        for dx, z, k in ((-.452,-3.063,.52),(-.325,-3.037,1.08),(.31,-3.037,1),(.448,-3.063,.69)):
            lower.append(vert((x+dx*pitch,.145,z),tint(col,.47*k)))
            upper.append(vert((x+dx*pitch,.979,z),tint(mix(col,'#dc9650',.23),1.23*k)))
        strip(lower, upper, False)
    for s in (-1,1):
        box(3.478*s,.561,-3.394,.046,.841,.71,WOOD,'frbl',OAK)
        box(3.491*s,.564,-3.038,.016,.828,.008,GOLD,'frl')
    # Pale limestone, with a slightly eased perimeter and a recessed bronze reveal.
    slab(0,1.011,-3.36,7.067,.017,.691,.088,'#96714d',3,'#e2b87e',True)
    limestone()
    for s in (-1,1):
        for i in range(5):
            x = s*(.395+.718*i)
            front(x,.515,-3.724,-.009,.712,'#302123')
            box(x-.13*s,.884,-3.732,.178,.012,.017,STEEL,'bt')


def backbar():
    # The live 3.2 by 1.6 menu plane occupies z=-4.93. Keep its surface clear.
    front(0,2.028,-4.944,8.581,2.32,'#603724','#543121')
    box(0,.063,-4.727,8.43,.125,.391,COAL,'frl')
    box(0,.493,-4.712,8.55,.767,.441,'#182f2e','frlu')
    for i in range(14):
        x = (i-6.5)*.607
        front(x,.491,-4.488,.601,.734,'#354841','#5d6d5b')
        front(x,.808,-4.468,.197,.014,GOLD)
        front(x,.73,-4.485,.601,.007,'#27352e')
    box(0,.885,-4.692,8.596,.052,.475,'#bca68a','frltu',STONE)
    # The dark green glaze varies between the vertically set backsplash tiles.
    front(0,1.178,-4.914,3.37,.55,'#28453a')
    for j in range(2):
        for k in range(21):
            x = (k-10)*.158
            c = mix('#55756b','#829889',rng.random())
            front(x,1.046+.267*j,-4.909,.154,.260,tint(c,.73),tint(c,1.13))
    for s in (-1,1):
        box(1.64*s,2.301,-4.899,.078,1.74,.088,WENGE,'frl')
        front(1.613*s,2.299,-4.852,.011,1.615,GOLD)
        box(3.004*s,3.141,-4.838,2.576,.111,.195,WOOD,'frlu')
        for x in (1.73,4.214):
            box(x*s,2.008,-4.834,.133,2.204,.193,WOOD,'frlu',OAK)
            front((x-.038)*s,2.016,-4.734,.009,2.147,'#e3ae6a')
        # Curved walnut returns with a continuous brass bead around each niche.
        center = s*2.972
        outline = [(-1.179,.911)]
        for d in (-1,1):
            for j in range(8):
                a = (j if d<0 else 7-j)*pi/14
                outline.append((d*(.726+.453*cos(a)),2.551+.48*sin(a)))
        outline.append((1.179,.911))
        for dx, z, col, outer in [(0,-4.934,WENGE,False),(0,-4.748,WOOD,False),
                                  (.016,-4.737,'#dfac6c',False),(.046,-4.735,OAK,False),
                                  (.048,-4.736,WOOD,True)]:
            path = []
            for j,(u,v) in enumerate(outline):
                side = -1 if u<0 else 1
                a = 0 if j in (0,17) else (j-1 if side<0 else 16-j)*pi/14
                yy = v+dx*sin(a)
                if outer:
                    yy = .911 if j in (0,17) else 3.09
                path.append(vert((center+u+side*dx*cos(a),yy,z),col))
            if z != -4.934:
                strip(prev,path,False)
            prev = path
        # Wall wash behind cups. Shelves overhang the recessed stone back.
        front(center,1.997,-4.926,2.372,2.184,'#96765a','#d0a170')
        for bottom, top in ((.911,1.484),(1.495,2.158),(2.175,3.045)):
            h = top-bottom
            for j in range(11):
                stain = .78+.22*sin((j+.5)/11*pi)
                c = tint('#e8cda5',stain*rng.uniform(.97,1.035))
                xx = center+(j-5)*.214
                front(xx,bottom+h*.31,-4.919,.211,h*.62,tint(c,.47),tint(c,.89))
                front(xx,bottom+h*.81,-4.919,.211,h*.38,c,tint('#ffcf76',stain*1.30))
        for y in (1.478,2.153):
            box(center,y-.024,-4.748,2.361,.048,.352,WOOD,'frltu',OAK)
            front(center,y-.014,-4.569,2.322,.006,'#e8aa68')
            box(center,y-.056,-4.663,2.242,.015,.053,WARM,'fu')
            front(center,y-.054,-4.571,2.25,.014,'#ffe297')
            for offset in (-.927,.927):
                box(center+offset,y-.113,-4.888,.024,.134,.049,GOLD,'frl')
                pipe([(center+offset,y-.171,-4.87),(center+offset,y-.047,-4.684)],.012,GOLD,4)
        box(center,3.065,-4.838,1.37,.064,.21,WOOD,'frlu')
        box(center,3.024,-4.779,1.295,.022,.064,WARM,'frlu')
    for y in (1.465,3.136):
        box(0,y,-4.889,3.225,.069,.098,WENGE,'frltu')
        front(0,y+(.022 if y<2 else -.022),-4.836,3.22,.009,GOLD)
    box(0,1.422,-4.845,3.236,.015,.08,'#fff2c3','frlu')
    # Shallow sink and swan-neck tap. The clear strip behind the clerk is left empty.
    slab(2.42,.915,-4.676,.70,.008,.347,.061,STEEL,2,ICE)
    slab(2.42,.921,-4.676,.65,.005,.306,.058,IRON,2,'#596365')
    pipe([(2.725,.913,-4.829),(2.725,1.178,-4.829),(2.712,1.223,-4.817),
          (2.682,1.249,-4.79),(2.648,1.256,-4.756),(2.617,1.246,-4.727),
          (2.589,1.212,-4.698),(2.58,1.147,-4.69)],.016,STEEL,7)
    turn(2.725,.909,-4.829,[(0,.034,COAL),(.082,.032,STEEL),(.091,.021,ICE)],8,polished=True)


def mug(x, y, z, c=CREAM, r=.05, s=1, n=9, filled=False):
    # Bellied stoneware with a glaze return, exposed clay foot and a D handle.
    h = r*1.86
    shape = [(0,r*.65,tint(c,.56)),(.18*h,r*.85,c),(.94*h,r,c),
             (h,r*.86,tint(c,1.21)),(.88*h,r*.824,'#7d4120' if filled else tint(c,.36))]
    turn(x,y,z,shape if filled else shape[:1]+shape[2:],n)
    pipe([(x+s*r*.88,y+h*.79,z),(x+s*r*1.39,y+h*.79,z),
          (x+s*r*1.55,y+h*.59,z),(x+s*r*1.41,y+h*.34,z),(x+s*r*.8,y+h*.21,z)],r*.102,c,4)


def jar(x, y, z, h, r, color, lid):
    turn(x,y,z,[(0,.95*r,tint(color,.61)),(.85*h,r,color),
                (.88*h,.94*r,lid),(h,.91*r,tint(lid,1.16))],8 if y>1 else 7)


def plant(x, y, z, r, c, height, vines=False):
    turn(x,y,z,[(0,.69*r,tint(c,.6)),(.21*r,.89*r,c),(1.32*r,r,c),
                (1.39*r,1.04*r,tint(c,1.3)),(1.41*r,.86*r,'#45322a')],10)
    for k in range(5 if vines else 4):
        a = k*2.4
        x1, z1 = x+cos(a)*r*.28, z+sin(a)*r*.29
        if vines and k<3:
            x2, z2 = x+cos(a)*r*1.2,z+.19
            length = height*(1-k*.225)
            base = y+r*1.62
            pipe([(x1,y+r*1.32,z1),(x2,base,z2),(x2+.025,base-length,z2+.029)],.005,'#647637',4)
            stem = [(x2+.025*t,base-length*t,z2+.029*t) for t in (0,.21,.43,.65,.83,1)]
        else:
            base = y+r*1.36
            tip = Vector((x1+cos(a)*r*1.36,base+height*(.47+.12*k),z1+sin(a)*r*.8))
            foot = Vector((x1,base,z1))
            pipe([foot,tip],.0045,'#55652e',4)
            stem = [foot.lerp(tip,t) for t in (.25,.45,.7,.88,1)]
        for i, center in enumerate(stem):
            leaf = Vector(center)
            side = (-1 if i%2 else 1)
            dx = side*rng.uniform(.066,.146)
            rise = rng.uniform(.028,.083) if not vines or k>=3 else -rng.uniform(.04,.081)
            end = leaf+Vector((dx,rise,rng.uniform(-.02,.055)))
            mid = leaf.lerp(end,.44)
            wing = Vector((-.23*rise*side,abs(dx)*.31,.012*cos(k*9+i)))
            fold = mid+Vector((0,.012,.02))
            dark = rng.choice(('#3b623d','#2d5e40','#497440','#687d3f'))
            col = mix(dark,'#b4c95a',.29)
            low = leaf.lerp(end,.28)
            high = leaf.lerp(end,.64)
            outline = ((leaf,dark), (low-wing*.87,dark), (high-wing*.79,mix(dark,col,.48)),
                       (end,col), (high+wing*.72,col), (low+wing,col))
            path = [vert(p,co) for p,co in outline]
            if side<0:
                path.reverse()
            m = vert(fold,tint(col,1.24))
            for j in range(6):
                faces.append((path[j],path[(j+1)%6],m))


def shelves():
    # Coffee bins, wheel-thrown ware, bottles and kraft pouches in loose groups.
    plant(-3.753,2.153,-4.694,.122,TEA,.524,True)
    for i in range(4):
        jar(-3.15+.245*i,2.153,-4.722,(.316,.389,.294,.345)[i],.104,
            ('#416860','#91a095','#426957','#b7814c')[i],OAK)
        front(-3.15+.245*i,2.315,-4.617,.101,.071,'#cab893')
        front(-3.15+.245*i,2.336,-4.616,.103,.009,GOLD)
    for i in range(3):
        x = 2.15+i*.36
        h = (.431,.315,.377)[i]
        glaze = ('#54796f','#ae6b50','#d0ae8c')[i]
        turn(x,2.153,-4.744,[(0,.089,WENGE),(.066,.125,tint(glaze,.8)),(.64*h,.112,glaze),
             (.81*h,.056,tint(glaze,1.11)),(h,.057,'#e8c394'),(.98*h,.042,COAL)],8)
    plant(3.676,2.153,-4.712,.115,CREAM,.497,True)
    for i in range(5):
        x = -3.869+i*.239
        h = (.287,.33,.31,.282,.345)[i]
        c = ('#c78e53','#e6c394','#b7704b','#e1b672','#dcaa73')[i]
        box(x,1.478+.41*h,-4.725,.197,.82*h,.142,tint(c,.73),'frl',c)
        quad((x-.0985,1.478+.82*h,-4.654),(x+.0985,1.478+.82*h,-4.654),
             (x+.09,1.478+h,-4.718),(x-.09,1.478+h,-4.718),c)
        box(x,1.478+h,-4.715,.187,.021,.031,tint(c,.7),'frlt')
        front(x,1.61,-4.651,.102,.093,(CREAM,PINE,CREAM,PINE,WENGE)[i])
    for x, c in ((-2.427,CREAM),(-2.237,SAGE),(-2.038,CREAM),(3.029,CREAM),
                 (3.215,CREAM),(3.391,SAGE),(3.583,CREAM),(3.785,TEA)):
        mug(x,1.478,-4.684,c,.067,1 if x>0 else -1,7)
    for i in range(3):
        x = 2.021+i*.29
        turn(x,1.478,-4.748,[(0,.067,COAL),(.053,.095,'#7d4028'),(.257,.095,'#a8542f'),
                             (.312,.041,'#55251b'),(.367,.036,'#9c4a26'),(.396,.044,GOLD)],8)
        front(x,1.643,-4.649,.094,.105,'#eddcb6')
    for x, h, c in ((-3.77,.267,STEEL),(-3.51,.308,STEEL),(-3.25,.267,STEEL),
                    (-2.38,.242,CREAM),(-2.151,.281,SAGE),(3.82,.213,CREAM),(3.57,.263,TEA)):
        jar(x,.911,-4.716,h,.101,c,WOOD)
    for i in range(3):
        x = -1.43+.225*i
        turn(x,.911,-4.754,[(0,.071,COAL),(.236,.071,'#92502e'),(.273,.036,'#683625'),
                            (.315,.031,IRON)],8)
        pipe([(x,1.223,-4.754),(x,1.276,-4.754),(x+.062,1.276,-4.746)],.012,COAL,5)
        front(x,1.048,-4.681,.066,.081,CREAM)


def espresso():
    # Open-frame two-group machine. Filter handles and service deck face the clerk.
    x, z = -1.303, -3.393
    for sign in (-1,1):
        box(x+sign*.318,1.081,z,.082,.042,.379,IRON,'frbl')
        box(x+sign*.369,1.254,z,.095,.267,.417,'#52606a','frbl',ICE)
        for j in range(4):
            u = x+sign*.417
            v = 1.181+.026*j
            w = sign*.13
            quad((u,v,z+w),(u,v,z-w),(u,v+.011,z-w),(u,v+.011,z+w),IRON)
        front(x+sign*.37,1.258,z+.210,.067,.249,'#bac3c7','#697781')
        front(x+sign*.35,1.263,z+.211,.013,.242,'#e8e4db',STEEL)
    slab(x,1.111,z,.876,.05,.531,.064,'#42474a',3,STEEL)
    box(x,1.138,z,.796,.011,.389,'#303336','frbt')
    for i in range(19):
        box(x+(i-9)*.04,1.145,z,.012,.006,.386,'#a4afb5','ftb')
    front(x,1.249,z-.207,.649,.203,'#505c5f','#465256')
    front(x,1.167,z-.205,.645,.011,STEEL)
    # Copper-edged boiler housing, with cool and warm steel reflections.
    slab(x,1.373,z,.908,.046,.498,.075,'#394852',3,'#7a878d',True)
    slab(x,1.451,z,.923,.123,.513,.08,'#829299',4,'#e6e4d6')
    slab(x,1.516,z,.902,.019,.504,.072,ICE,3,'#b3bfc6')
    box(x,1.512,z+.256,.767,.009,.012,GOLD,'frl')
    front(x,1.416,z+.258,.771,.044,'#abb8ba','#718088')
    front(x,1.474,z+.258,.771,.06,'#eef4f2','#a7b4bb')
    for dx in (-.324,-.127,.092,.216):
        front(x+dx,1.467,z+.260,.009,.075,'#9ba8ad',CREAM)
    # Small analog gauge and central needle, without printed marks.
    for dz,rad,c in ((.263,.049,IRON),(.267,.043,GOLD),(.270,.036,CREAM)):
        pipe([(x,1.45,z+dz-.003),(x,1.45,z+dz)],rad,c,14,True)
    pipe([(x-.017,1.47,z+.274),(x+.006,1.441,z+.274)],.003,COAL,4,True)
    for s in (-1,1):
        u = x+s*.158
        for i in range(4):
            front(u+(i-1.5)*.043,1.465,z+.264,.029,.027,IRON)
            front(u+(i-1.5)*.043,1.469,z+.265,.018,.006,ICE if i else WARM)
        turn(u,1.26,z,[(0,.047,IRON),(.018,.071,STEEL),(.034,.076,'#505b62'),
                       (.043,.074,ICE),(.06,.062,COAL),(.09,.069,STEEL)],12,under=True,polished=True)
        pipe([(u-s*.027,1.231,z),(u,1.264,z),(u+s*.027,1.231,z)],.009,STEEL,6)
        pipe([(u+s*.036,1.287,z-.036),(u+s*.141,1.264,z-.187)],.017,COAL,8,True)
        pipe([(x+s*.295,1.375,z+.155),(x+s*.295,1.313,z+.155),
              (x+s*.247,1.197,z+.137),(x+s*.247,1.168,z+.137)],.009,ICE)
        pipe([(x+s*.297,1.333,z+.155),(x+s*.288,1.295,z+.15)],.017,COAL)
        pipe([(x+s*.33,1.482,z+.228),(x+s*.33,1.482,z+.282)],.032,IRON,8,True)
        mug(u,1.148,z,CREAM if s<0 else '#648378',.037,s,8,True)
    # Cup warming rail and upside-down espresso cups.
    box(x,1.529,z,.761,.009,.40,IRON,'frblt')
    for s in (-1,1):
        pipe([(x-.382,1.529,z+s*.194),(x-.382,1.583,z+s*.194),
              (x+.382,1.583,z+s*.194),(x+.382,1.529,z+s*.194)],.006,STEEL)
    for i in range(6):
        xx = x+(i-2.5)*.111
        turn(xx,1.534,z+(.057 if i%2 else -.022),
             [(0,.046,'#d2d6cc'),(.024,.045,CREAM),(.063,.026,'#eae7d7'),(.074,.026,CREAM)],7)
        if not i%2:
            u = z-.023
            pipe([(xx+.038,1.548,u),(xx+.061,1.552,u),(xx+.059,1.58,u),
                  (xx+.032,1.584,u)],.005,CREAM,4)


def grinder():
    x, z = -.538,-3.446
    slab(x,1.078,z,.272,.036,.369,.052,COAL,2,IRON)
    box(x,1.232,z-.061,.182,.275,.159,COAL,'frbl',IRON)
    turn(x,1.301,z,[(0,.113,COAL),(.027,.115,IRON),(.086,.116,'#353d41'),
                    (.105,.12,STEEL),(.119,.108,ICE)],12,under=True)
    turn(x,1.421,z,[(0,.045,COAL),(.042,.083,'#473126'),(.155,.133,'#844825'),
                    (.189,.129,'#a57f5f'),(.215,.126,'#857d72'),
                    (.219,.135,COAL),(.233,.135,IRON)],12,polished=True)
    front(x,1.362,z+.119,.115,.05,'#142932')
    front(x,1.363,z+.121,.069,.017,'#8cb1b5')
    pipe([(x,1.327,z+.077),(x,1.266,z+.115)],.028,STEEL,8,True)
    turn(x,1.096,z+.093,[(0,.041,IRON),(.108,.052,STEEL),(.109,.042,COAL)],10,polished=True)
    for s in (-1,1):
        front(x+s*.065,1.397,z+.106,.012,.012,'#dee3df')


def cake(x, z, cream, filling, garnish):
    # Sponge, filling and the top glaze are stacked concentric profiles.
    y = 1.122
    turn(x,y,z,[(0,.169,'#a99c86'),(.016,.169,CREAM)],14)
    turn(x,y+.016,z,[(0,.132,'#b17849'),(.029,.132,cream),
                        (.032,.132,filling),(.055,.132,filling),(.057,.132,cream),
                        (.091,.132,cream),(.10,.124,tint(cream,1.16))],14)
    for j in range(5):
        angle = .9+2*pi*j/5
        cx, cz = x+.088*cos(angle),z-.088*sin(angle)
        turn(cx,y+.116,cz,[(0,.016,tint(garnish,.53)),(.018,.026,garnish),
                           (.041,.011,tint(garnish,1.38))],6)
        if garnish=='#d6372b':
            for k in range(4):
                u,v = cos(k*pi/2),sin(k*pi/2)
                a = vert((cx,y+.165,cz),'#6e8737')
                b = vert((cx+.009*v,y+.156,cz-.009*u),'#417139')
                d = vert((cx+.022*u,y+.149,cz+.022*v),'#7d982f')
                faces.append((a,d,b))


def croissant(x, z):
    # Curved laminated dough. Rings shrink and curl towards both tips.
    y = 1.3495
    outline = [(-1,.009),(-.83,.027),(-.7,.032),(-.55,.049),(-.42,.044),
               (-.29,.062),(0,.068),(.26,.059),(.38,.044),(.56,.05),
               (.66,.033),(.83,.029),(1,.009)]
    for i, (u, r) in enumerate(outline):
        row = []
        for j in range(7):
            a = 2*pi*j/7+pi/7
            t = cos(a)
            col = mix('#8d360c','#ffd478',.23+.2*t+(.46 if i in (1,3,5,7,9,11) else 0))
            row.append(vert((x+u*.133,y+r*(1+t),z+.084*u*u+1.11*r*sin(a)),col))
        if i:
            strip(prev,row)
        if abs(u)==1:
            cap(row,(x+.133*u,y+r,z+.084),'#edbc65',u<0)
        prev = row


def display_shelf(x, y, z, upper):
    # Embed the pastry contact shadows in the shelf. No stacked transparent panes.
    samples = [Vector((u,v)) for u in (-.731,.731) for v in (-.2645,.2645)]
    for j in range(4):
        for i in range(16):
            samples.append(Vector(((i-7.5)*.09,-.215+.128*j)))
    surface, _, triangles, *_ = geometry.delaunay_2d_cdt(samples, [], [], 0, 1e-6)
    start = len(points)
    if upper:
        centers = [(-.546+i*.321,.065,.105) for i in range(3)]
        centers.extend((.268+i*.151,.071,.048) for i in range(3))
    else:
        centers = [(i*.457,.06,.148) for i in (-1,0,1)]
    for dx, depth in surface:
        gap = min(sqrt((dx-cx)**2+(-depth-cz)**2)-r for cx,cz,r in centers)
        wash = max(0,min(1,gap/.083))
        vert((x+dx,y,z-depth),mix('#8e7252','#f6edce',wash))
    for a, b, c in triangles:
        faces.append((start+a,start+b,start+c))


def bakery():
    x, z = -2.617, -3.362
    # Glass is suggested by thin cool polished edges and angled reflections.
    # Nothing transparent needs sorting in the opaque single mesh.
    box(x,1.087,z,1.479,.054,.542,'#352b27','frblt','#7d5c45')
    box(x,1.331,z-.25,1.458,.439,.029,'#684433','frbl','#bd8e55')
    for dx in (-.726,.726):
        for dz in (-.256,.256):
            box(x+dx,1.334,z+dz,.027,.489,.026,'#705234','frbl',GOLD)
            front(x+dx+.005,1.323,z+dz+.014,.007,.447,'#bfd8ce',CREAM)
    for y in (1.116,1.343,1.558):
        box(x,y,z,1.462,.012,.529,'#aacacb','frblu' if y<1.5 else 'frbltu','#dee0cb')
        if y<1.5:
            display_shelf(x,y+.006,z,y>1.2)
        front(x,y+.004,z+.266,1.447,.004,ICE)
        if y>1.2:
            box(x,y-.015,z+.211,1.412,.016,.031,'#ffe7ab','frlu')
        if y<1.5:
            for i in (-1,0,1):
                box(x+i*.458,y+.005,z+.254,.114,.036,.019,'#66533d','frlt')
                front(x+i*.458,y+.009,z+.264,.098,.019,CREAM)
                front(x+i*.458,y+.012,z+.265,.044,.004,GOLD)
    box(x,1.573,z-.239,1.47,.026,.045,IRON,'frblt')
    box(x,1.57,z+.255,1.466,.024,.031,'#534737','frblt',GOLD)
    for s in (-1,1):
        box(x+s*.725,1.571,z,.031,.025,.509,IRON,'frblt',GOLD)
        for u in (.0,.046):
            a, b = z-.141+u,z-.075+u
            q = x+s*.726
            p = [(q,1.404,a),(q,1.404,a+.008),(q,1.533,b+.011),(q,1.533,b)]
            quad(*(p[::-1] if s>0 else p),'#b6d8d9',ICE)
    cake(x-.457,z+.06,'#683221','#f4c98c','#d98f4e')
    cake(x,z+.06,'#fff1d1','#d64635','#d6372b')
    cake(x+.457,z+.06,'#92ac58','#f0dfb2','#ffd57d')
    for i in range(3):
        xx = x-.546+i*.321
        croissant(xx,z+.044)
    for i in range(3):
        xx = x+.268+.151*i
        turn(xx,1.349,z+.071,[(0,.051,'#843914'),(.029,.071,'#e9973e'),
             (.037,.059,'#fbc455'),(.041,.048,'#ffae29')],10)
        for k in range(3):
            spot = xx+.022*cos(k*2+i)
            rz = z+.071+.019*sin(k*2+i)
            a = vert((spot-.008,1.391,rz),'#b9581f')
            b = vert((spot+.007,1.391,rz+.006),'#933913')
            d = vert((spot+.004,1.391,rz-.011),'#d26914')
            faces.append((a,b,d))


def checkout():
    # A customer display, pivot stand, separate card reader and receipt printer.
    x,z = .244,-3.471
    slab(x,1.073,z,.31,.025,.211,.034,IRON,2,'#5e676a')
    box(x,1.162,z,.091,.159,.065,IRON)
    slab(x,1.268,z,.351,.207,.054,.017,COAL,1,IRON,True)
    front(x,1.27,z+.028,.311,.167,'#1c3533','#41605a')
    front(x,1.264,z+.03,.062,.056,'#e4b270')
    front(x,1.283,z+.031,.072,.009,CREAM)
    box(x+.335,1.121,z,.174,.122,.161,IRON,'frblt','#68665f')
    box(x+.335,1.184,z,.112,.008,.016,COAL,'frblt')
    box(x+.335,1.20,z,.082,.035,.004,CREAM,'frbt')
    x, z = x+.085,-3.157
    box(x,1.081,z,.143,.042,.181,COAL,'frblt')
    quad((x-.063,1.103,z+.086),(x+.063,1.103,z+.086),
         (x+.063,1.14,z-.085),(x-.063,1.14,z-.085),IRON)
    quad((x-.054,1.114,z+.044),(x+.054,1.114,z+.044),
         (x+.054,1.138,z-.064),(x-.054,1.138,z-.064),'#518078',PINE)
    for i, col in enumerate(('#d88f65','#eac578','#7bb5a0')):
        box(x+(i-1)*.034,1.110,z+.065,.024,.006,.017,col,'ft')


def brewing():
    # Take-out cups, a hand pour station, a pair of coffees for pickup.
    slab(2.225,1.073,-3.353,1.385,.026,.498,.055,WOOD,2,OAK)
    tray = len(points)
    for i in range(3):
        x = 2.535+i*.128
        h = (.209,.232,.186)[i]
        turn(x,TOP,-3.48,[(0,.036,'#b39362'),(.094,.045,'#f5deac'),
                            (.098,.051,CREAM),(h-.022,.051,CREAM),
                            (h,.053,'#eee2cd'),(h-.007,.047,'#9d8a6c')],9)
    for i in range(4):
        x = 2.54+i*.11
        turn(x,TOP,-3.241,[(0,.043,'#a27b48'),(.065,.048,'#d0ae7c'),
                            (.072,.041,'#725337')],7)
    # A brushed copper kettle with wooden handle and a narrow swan-neck spout.
    x, z = 1.86,-3.335
    turn(x,TOP,z,[(0,.103,'#693b23'),(.02,.127,'#b36941'),(.071,.126,'#ec9c5a'),
                  (.156,.081,'#e89353'),(.182,.079,'#693920'),(.194,.087,'#e7a35b'),
                  (.213,.039,GOLD),(.219,.019,WENGE),(.237,.021,WOOD)],13,polished=True)
    pipe([(x+.073,1.226,z),(x+.165,1.236,z),(x+.19,1.213,z),(x+.185,1.142,z),
          (x+.165,1.12,z),(x+.113,1.111,z)],.014,WENGE,6)
    pipe([(x-.098,1.094,z),(x-.146,1.104,z),(x-.168,1.144,z),(x-.196,1.216,z),
          (x-.222,1.235,z),(x-.261,1.227,z),(x-.286,1.212,z)],.011,'#cc7543',6,True)
    x = 2.245
    turn(x,TOP,z,[(0,.084,IRON),(.034,.093,'#704127'),(.061,.09,'#643f29'),
                 (.092,.068,'#9eacaa'),(.136,.043,ICE),(.155,.056,IRON)],10,polished=True)
    turn(x,1.215,z,[(0,.071,CREAM),(.012,.072,ICE),(.025,.029,'#cab994'),
                    (.123,.098,CREAM),(.123,.089,ICE),(.082,.058,WENGE)],10,under=True)
    for i in range(tray,len(points)):
        u,v,h = points[i]
        points[i] = u,v,h+.026
    for i in range(2):
        x, z = 1.058+i*.248, -3.24-.076*i
        turn(x,TOP,z,[(0,.063,'#c6aa80'),(.012,.095,CREAM),(.016,.088,ICE)],12)
        mug(x,TOP+.016,z,CREAM if i else SAGE,.054,1 if i else -1,12,True)
        for j in (-1,0,1):
            row = [vert(p,CREAM) for p in circle(x,1.165,z+j*.015,.018-j*.005,.007,6)]
            cap(row,(x,1.165,z+j*.015),CREAM)
    plant(3.175,TOP,-3.41,.143,'#77928a',.431)


def assemble(name='bar'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    assert not mesh.validate() and len(mesh.polygons) == len(faces)
    assert min(f.area for f in mesh.polygons) > 1e-10
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.polygons.foreach_set('use_smooth', [True]*len(faces))
    layer = mesh.color_attributes.new(name='Glaze', type='FLOAT_COLOR', domain='POINT')
    # Short, cosine-weighted hemisphere probes shade creases and overhangs.
    # Do not bake a directional light. The room supplies that once at runtime.
    tree = BVHTree.FromPolygons(points, faces, all_triangles=True)
    rays = []
    for i in range(16):
        u = (i+.5)/16
        a = i*pi*(3-sqrt(5))
        rays.append((sqrt(u)*cos(a),sqrt(u)*sin(a),sqrt(1-u)))
    for v, c, out in zip(mesh.vertices,tints,layer.data):
        normal = v.normal.copy()
        assert normal.length > .99
        axis = Vector((0,0,1) if abs(normal.z)<.9 else (1,0,0))
        tx = normal.cross(axis).normalized()
        ty = normal.cross(tx)
        origin = v.co+.00045*normal
        occlusion = 0
        for x, y, z in rays:
            distance = tree.ray_cast(origin,x*tx+y*ty+z*normal,.16)[3]
            if distance is not None:
                occlusion += (1-distance/.16)**1.6
        factor = 1-.54*occlusion/len(rays)
        out.color = (*tint(c,factor),1)
    return obj


def write_glb(mesh, path=OUTPUT, max_faces=12000, max_bytes=400000):
    """Write Blender's finished mesh in the tightly packed format read by glb-lite."""
    def yup(p):
        return p.x,p.z,-p.y

    def channel(v):
        return min(255,max(0,round(v*255)))

    data = bytearray()
    accessors, views = [], []

    def add(fmt, values, kind, component, **extra):
        index = len(views)
        target = 34963 if kind == 'SCALAR' else 34962
        start = len(data)
        for value in values:
            data.extend(struct.pack('<'+fmt,*value))
        count = len(values)*(3 if kind == 'SCALAR' else 1)
        views.append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start,target=target))
        accessors.append(dict(bufferView=index,componentType=component,count=count,type=kind,**extra))
        data.extend(b'\0'*(-len(data)%4))
        return index

    xyz = [yup(v.co) for v in mesh.vertices]
    assert len(xyz)<65536
    bounds = list(zip(*xyz))
    position = add('3f',xyz,'VEC3',5126,min=list(map(min,bounds)),max=list(map(max,bounds)))
    normals = add('3f',[yup(v.normal) for v in mesh.vertices],'VEC3',5126)
    colors = [tuple(channel(k) for k in c.color) for c in mesh.color_attributes['Glaze'].data]
    color = add('4B',colors,'VEC4',5121,normalized=True)
    indices = add('3H',[tuple(f.vertices) for f in mesh.polygons],'SCALAR',5123)
    primitive = dict(attributes=dict(POSITION=position,NORMAL=normals,COLOR_0=color),
                     indices=indices,material=0)
    document = dict(
        asset=dict(version='2.0',generator='Blender '+bpy.app.version_string),
        scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=mesh.name,mesh=0)],
        meshes=[dict(name=mesh.name,primitives=[primitive])],
        materials=[dict(pbrMetallicRoughness=dict(roughnessFactor=.75,metallicFactor=.02))],
        accessors=accessors,bufferViews=views,buffers=[dict(byteLength=len(data))])
    meta = json.dumps(document,separators=(',',':')).encode('utf8')
    meta += b' '*(-len(meta)%4)
    blob = (struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(data),len(meta),b'JSON')+
            meta+struct.pack('<I4s',len(data),b'BIN\0')+data)
    assert len(mesh.polygons)<=max_faces and len(blob)<=max_bytes, (len(mesh.polygons),len(blob))
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(blob)
    run(["node", "scripts/watermark-assets.mjs", "--file", str(path)], cwd=ROOT, check=True)
    print(path.name,len(mesh.vertices),'vertices,',len(mesh.polygons),'triangles,',len(blob),'bytes')


if __name__ == '__main__':
    counter()
    backbar()
    shelves()
    espresso()
    grinder()
    bakery()
    checkout()
    brewing()
    write_glb(assemble().data)
