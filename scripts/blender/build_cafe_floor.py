"""Small Seoul coffee room, a fictional shop in game metres.
Build with blender -b --factory-startup --python-exit-code 1 -P scripts/blender/build_cafe_floor.py
One opaque mesh with contact shading baked in Blender. +Y up, front window at +Z.
"""
from math import sin, cos, pi, sqrt, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_cafe_bar import (points, faces, tints, rng, strip, vert, turn, slab, box,
                            quad, cap, pipe, circle, round_rect, assemble, write_glb,
                            mix, tint, CREAM, WOOD, GOLD, SAGE, IRON, TEA, WENGE,
                            PINE, WARM, OAK, ROOT)

SALMON = '#ce7356'
TEAL = '#39665e'
BIRCH = '#c9966c'
INK = '#262f30'
EDGE = '#dfa663'
ENAMEL = '#ede4cc'
TABLES = ((-2.60, -.60), (2., -.60), (-2.60, 2.2), (2., 2.2))


def place(start, x, z, facing):
    """Chair model space faces local +Z. Blender mesh uses (x, -z, height)."""
    for i in range(start, len(points)):
        dx, neg_z, h = points[i]
        points[i] = (x-facing*neg_z, facing*dx-z, h)


def spindle(first, last, ra, rb, basic, trim, n=7):
    x, y, z = first
    a, b, d = last
    assert b > y
    foot = [vert(v, basic) for v in circle(x, y, z, ra, ra, n)]
    head = [vert(v, trim) for v in circle(a, b, d, rb, rb, n)]
    strip(foot, head)


def chair(x, z, facing, cloth):
    start = len(points)
    # Four splayed legs with a dark foot, two rear uprights and tapered apron.
    for s in (-1, 1):
        for t in (-1, 1):
            q = (s*.193, .032, t*.183)
            spindle((s*.195, 0, t*.185), q, .014, .016, INK, GOLD)
            spindle(q, (s*.153, .393, t*.134), .016, .028, WOOD, OAK)
        spindle((s*.157,.344,-.145), (s*.16,.726,-.218), .022,.017, WENGE, BIRCH)
    slab(0,.37,0,.418,.045,.393,.099,WENGE,2,OAK,bottom=True,lid=False)
    # Woven cushion, top at the gameplay seat height, narrow bound edge.
    prev = None
    for h,w,col in [(.388,.414,tint(cloth,.56)),(.411,.435,cloth),
                    (.417,.434,mix(cloth,CREAM,.15)),(.431,.426,cloth),
                    (.445,.369,tint(cloth,1.12))]:
        row = [vert(p,col) for p in round_rect(0,h,.001,w,w-.025,.105,2)]
        if prev: strip(prev, row)
        prev = row
    cap(row,(0,.445,.002),cloth)
    # Bent plywood return with a bevel. Shell thickness and finish are
    # visible from the door. The inside edge clears the seated hips.
    rows = []
    for i in range(11):
        angle = (i-5)*.212
        s = sin(angle)
        c = cos(angle)
        y = .754-.036*s*s
        u, v = .263*s, -.274*c-.022
        ring = [vert((u+s*r,y+h,v-c*r-h*.15),col) for r,h,col in [
            (0,-.069,WOOD),(-.013,-.065,OAK),(-.013,.051,BIRCH),
            (-.01,.058,EDGE),(.005,.058,BIRCH),(.008,.05,OAK),(.008,-.066,WENGE)]]
        if rows: strip(rows[-1],ring)
        rows.append(ring)
    for i in (0,10):
        end = rows[i]
        for j in range(1,len(end)-1):
            tri = (end[0],end[j],end[j+1])
            faces.append(tri if i else tri[::-1])
    place(start,x,z,facing)


def stool(z):
    x = 3.75
    turn(x,0,z,[(0,.19,INK),(.017,.192,IRON),(.044,.088,INK),(.07,.046,IRON),
                (.67,.036,IRON),(.689,.126,GOLD),(.70,.165,WENGE),
                (.717,.19,OAK),(.741,.19,OAK),(.75,.18,BIRCH)],14,under=True)
    # Tubular foot ring and a through pin.
    path = list(circle(x,.307,z,.171,.171,14))
    pipe(path+[path[0]],.011,GOLD,5)
    pipe([(x-.169,.307,z),(x+.169,.307,z)],.009,IRON)


def table(x,z):
    turn(x,0,z,[(0,.242,INK),(.014,.243,IRON),(.028,.174,INK),
                (.051,.084,IRON),(.084,.052,INK),(.15,.04,IRON),
                (.654,.039,INK),(.688,.107,IRON),(.707,.11,INK)],18)
    turn(x,0,z,[(.125,.042,GOLD),(.146,.042,EDGE)],16,close=False,polished=True)
    # Shallow bullnose rim with brass reveal. Flat lip where plates contact it.
    turn(x,0,z,[(.705,.39,WENGE),(.716,.438,WOOD),(.724,.447,OAK),
                (.733,.448,EDGE),(.743,.449,GOLD),(.759,.45,BIRCH),
                (.768,.446,ENAMEL),(.77,.434,CREAM),(.77,.378,'#eee0c6')],28,
         under=True)
    # A small salt-glaze vase on the rear side, clear of both servings.
    tz = z-.264
    turn(x,.77,tz,[(0,.028,TEAL),(.021,.043,TEAL),(.067,.04,SAGE),
                   (.083,.018,TEAL),(.117,.016,GOLD),(.12,.01,INK)],9)
    for side in (-1,1):
        stem = [(x,.884,tz),(x+side*.006,.922,tz),
                (x+side*.034,.993-side*.024,tz+side*.016)]
        pipe(stem,.0025,TEAL,4)
        tx,ty,tzz = stem[-1]
        for k in range(4):
            turn(tx+.017*cos(k*1.57),ty,tzz+.017*sin(k*1.57),
                 [(-.01,.004,SALMON),(.005,.011,WARM),(.012,.008,CREAM)],5)


def pendant(x,z):
    # The existing unlit disk is just below the inner lip.
    turn(x,2.50,z,[(0,.249,WOOD),(.012,.26,EDGE),(.033,.253,TEA),
                   (.11,.13,TEAL),(.205,.072,PINE),(.214,.064,GOLD),
                   (.249,.042,EDGE),(.287,.039,INK),(.289,.011,INK)],18)
    turn(x,2.5,z,[(.035,.066,CREAM),(.015,.173,WARM),(.003,.246,TEA),
                  (0,.25,WOOD)],18,close=False,under=True)
    pipe([(x,2.785,z),(x,3.18,z)],.006,INK)
    turn(x,3.164,z,[(0,.057,GOLD),(.032,.061,INK)],12,under=True)


def plant(x,z):
    # Dark pot with a burnished lip. Broad leaves curl past the stem.
    turn(x,.0,z,[(0,.139,INK),(.036,.16,TEA),(.045,.166,OAK),(.39,.217,TEA),
                (.41,.23,SALMON),(.43,.229,OAK),(.43,.20,WENGE),(.39,.196,INK)],15)
    for i in range(16):
        angle = i*2.4
        small = (i%4)/3
        origin = .12+.07*cos(i)
        reach = .30-.07*small
        size = .49+.82*small+rng.uniform(-.1,.1)
        lift = .085+.08*small
        s,c = sin(angle),cos(angle)
        def at(d,y,w=0):
            return x+c*d-s*w,y,z+s*d+c*w
        root = at(origin*.22,.384)
        a = at(origin*.65,size)
        pipe([root,a],.005,TEAL,4)
        shade = mix(PINE,'#8caa5d',rng.random()*.65)
        for reverse in (True,False):
            prev = None
            for j in range(6):
                t = j/5
                w = .005+sin(pi*t)**.78*.066
                h = size+lift*sin(pi*t*.87)-.13*t*t
                d = origin*.65*(1-t)+reach*t
                rim = tint(shade,.91+.17*t) if not reverse else PINE
                row = [vert(at(d,h,w),rim),vert(at(d,h-.36*w),mix(rim,'#bed88e',.18)),
                       vert(at(d,h,-w),tint(rim,.77))]
                if reverse: row.reverse()
                if prev: strip(prev,row,False)
                prev = row


def landscape(z,phase):
    # Three framed prints. Overlapping pieces are inlaid in depth to keep
    # the outlines clean even when walking directly alongside the wall.
    x = -4.413
    box(x,1.67,z,.058,1.04,.80,WENGE)
    box(x+.035,1.67,z,.022,1.01,.77,'#f2e9ce')
    def v(u,h,k):return (x+.049+.002*k,1.67+h,z-u)
    def panel(w,h,y,k,col):
        quad(v(-w/2,y,k),v(w/2,y,k),v(w/2,y+h,k),v(-w/2,y+h,k),col)
    panel(.627,.825,-.4,0,['#9eb4b0','#f7cfa2','#a4bdbc'][phase])
    a = [.148,-.182,-.024][phase]
    sun = [vert(v(a+.086*cos(i*tau/20),.195+.086*sin(i*tau/20),1),
                [WARM,SALMON,CREAM][phase]) for i in range(20)]
    cap(sun,v(a,.195,1),CREAM)
    for i,col in enumerate([SAGE,TEAL,PINE]):
        for j in range(10):
            def ridge(u):
                return .05-.127*i+.088*sin(u*8+phase*3+i*1.9)+.047*cos(17*u+i*4)
            f,g = .0627*(j-5),.0627*(j-4)
            k = 2+i
            quad(v(f,-.4,k),v(g,-.4,k),v(g,ridge(g),k),v(f,ridge(f),k),col)


def high_top():
    # Oak wall shelf and a rail shared by the three independent stools.
    slab(4.197,.994,.8,.444,.052,2.398,.052,WOOD,3,BIRCH,bottom=True)
    box(4.423,1.104,.8,.031,.211,2.4,OAK)
    for z in (-.30,.64,1.90):
        pipe([(4.417,.62,z),(4.026,.955,z),(4.426,.955,z)],.018,IRON)
    for i in range(3):
        stool(-.1+i*.85)



def panorama():
    """An original print over the counter, seen from the three stools."""
    # On the long wall, increasing Z is to the right as seen from the room.
    box(4.421, 1.944, .8, .045, 1.108, 2.355, WENGE)
    box(4.396, 1.944, .8, .014, 1.070, 2.319, GOLD)
    box(4.389, 1.944, .8, .012, 1.059, 2.308, ENAMEL)

    def pt(s, h, layer):
        return 4.380-.0018*layer, 1.944+h, .8+s

    def picture(a,b,l,r,n,c,c2=None):
        quad(pt(a,l,n),pt(b,l,n),pt(b,r,n),pt(a,r,n),c,c2)

    def disc(u,h,r,n,c,squish=1):
        line = [vert(pt(u+r*cos(i*tau/24),h+r*squish*sin(i*tau/24),n),c)
                for i in range(24)]
        cap(line,pt(u,h,n),c)

    picture(-1.077,1.077,-.452,.452,0,'#f2b27d','#d4deda')
    disc(.52,.175,.165,1,'#ffeed3')
    for i, (c1,c2) in enumerate([('#d7b294','#b5b6af'), ('#d8baa3','#8c9da1'),
                                  ('#a7a693','#567985'), ('#788d86','#365963')]):
        for j in range(64):
            def ridge(u):
                a = (u+.068*i)*3.48
                return (.08-.081*i+.068*cos(a*1.83-1.66*i)+.072*sin(a*1.28+2.33*i)
                        +.044*sin(4.05*a-.64*i)+.024*sin((9.31-i)*a)
                        +.009*cos(a*15+i))
            f,g = (j-32)*2.154/64,(j-31)*2.154/64
            k = i+2
            quad(pt(f,-.45,k),pt(g,-.45,k),pt(g,ridge(g),k),pt(f,ridge(f),k),c1,c2)
    picture(-1.077,1.077,-.452,-.212,6,'#4b7279','#c9cec0')
    for j in range(30):
        f,g = .035*j-.065, .010*sin(j*1.5)
        z = -.22-.0075*j
        picture(.52+g-.055-.09*abs(sin(f*4)),.52+g+.035+.135*abs(cos(7*f)),
                z-.003,z,7,'#f7cc99')
    # Silhouette of the observation tower, a cherry coloured beacon and a
    # hill that falls away to the river. There is no text on the print.
    for left,right,bottom,top,col in [
            (-.358,-.335,.043,.232,TEAL),(-.375,-.318,.214,.235,PINE),
            (-.364,-.328,.235,.263,TEAL),(-.352,-.342,.26,.36,PINE)]:
        picture(left,right,bottom,top,8,col)
    disc(-.347,.366,.0095,8,SALMON)
    for j in range(55):
        a,b = -1.077+j*.024,-1.077+(j+1)*.024
        def hill(u): return -.24+.316*max(0,cos((u+.346)*2.55))**2+.005*cos(u*72)
        quad(pt(a,-.276,9),pt(b,-.276,9),pt(b,hill(b),9),pt(a,hill(a),9),
             '#466667','#29484b')
    # A small gold inlay along the base, and a picture light.
    for s in (-1,1):
        box(4.37,2.56,.8+s*.52,.14,.025,.034,IRON)
    box(4.297,2.56,.8,.054,.041,1.4,TEA)
    box(4.293,2.54,.8,.04,.011,1.36,WARM)


def trim():
    # Each seam is placed behind the chairs. The chamfered edge reveals
    # the thickness of the cap when seen from the doorway.
    for s in (-1,1):
        box(s*4.426,.075,.26,.025,.149,9.27,WENGE)
        box(s*4.42,3.09,.04,.058,.20,9.78,WOOD)
        box(s*4.394,3.006,.04,.052,.035,9.78,TEA)
        box(s*4.385,3.032,.04,.045,.006,9.78,GOLD)
    box(-4.424,.47,.84,.036,.732,8.172,PINE)
    box(-4.403,.842,.84,.075,.03,8.172,WOOD)
    for j in range(22):
        box(-4.398,.472,-3.174+j*.383,.018,.7,.026,TEAL)
    for d in (-1.60,.4,2.2):
        box(-4.32,2.35,d,.24,.022,.025,TEA)
        box(-4.201,2.35,d,.065,.052,.447,TEA)
        box(-4.201,2.32,d,.052,.01,.423,WARM)
    for d in (-2.03,.78,3.58):
        box(0,3.132,d,8.806,.109,.194,WOOD)
        box(0,3.136,d,8.808,.044,.196,OAK)
        box(0,3.064,d,8.808,.033,.177,TEA)
        for x in (-3.768,3.768):
            box(x,3.036,d,.21,.038,.19,INK)
            turn(x,3.006,d,[(0,.079,GOLD),(.046,.084,INK)],12,under=True)
            turn(x,2.999,d,[(0,.057,'#ffefc4'),(.008,.059,'#fff4c9')],12,under=True)


if __name__ == '__main__':
    for i,(x,z) in enumerate(TABLES):
        table(x,z)
        for s in (-1,1):
            chair(x-.85*s,z,s, TEAL if i in (0,3) else '#aa533d')
        pendant(x,z)
    high_top()
    panorama()
    trim()
    for x in (-4,4): plant(x,4.4)
    for j,z in enumerate((-1.6,.4,2.2)): landscape(z,j)
    print('cafe floor',len(points),len(faces))
    obj = assemble('floor')
    write_glb(obj.data,ROOT/'public/zones/interior-cafe-floor.glb',18500,485000)
