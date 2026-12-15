"""Yeouido 63 Building, Seoul. MIT. See sky_63.md for evidence and estimates.
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_63.py
Requires gltfpack, Pillow, Noto Sans CJK Bold (OFL 1.1).
"""
from pathlib import Path
import math
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, frame, direction, UV, FONT, UP

OUT = Path('public/models/heroes/63-building.glb')
TURN = -.38
GLASS = Layer('Gold reflective glass',.255,.025,1.48)
METAL = Layer('Champagne anodized fins',.32,.42)
STONE = Layer('Stone, louvres and machinery',.67,.09)
ENTRY = Layer('Vestibules and lighting',.28,.04,1.45)
rng = random.Random(1985)


def atlas():
    """One 1024 PNG. 36 bays x 60 storeys, with a second UV for night."""
    im = Image.new('RGB',(1024,1024),'#423e40')
    d = ImageDraw.Draw(im)
    UV.update(glass=(0,0,432,840),office=(432,0,432,840))
    # The scene supplies live environment reflections. Bake low frequency
    # variation in the coating, the dark foot and the broken horizon into UV0.
    skyline = [rng.randint(52,144) for _ in range(24)]
    for row in range(60):
        y = row*14
        lit = False
        brightness = rng.uniform(.66,1.04)
        density = rng.choice((.10,.27,.45,.62))
        for col in range(36):
            x = col*12
            u,v = col/35,1-row/59
            tint = rng.randint(-7,7)
            power = 1.02+.083*math.cos(6*u-2.1)+.07*math.sin(4.6*v-.2)
            power += .08*math.exp(-((v-.31+.055*u)/.08)**2)
            for j in range(14):
                h = 840-y-j
                t = max(0,1-h/180)
                k = power-.13*t-.07*(h<skyline[x//18])
                k *= .84 if j in (0,2) else (1-.024*j/14)
                # Pale spandrels catch light between dark transoms. Several
                # weak rows of reflected windows break up the lower storeys.
                if j==1:
                    k += .11
                elif h<skyline[x//18] and j%4==1:
                    k += .043
                rgb = (251*k+tint,193*k+tint+13*v,111*k+tint+29*v+13*t)
                d.line((x,y+j,x+11,y+j),fill=tuple(min(255,round(c)) for c in rgb))
            d.line((x,y,x,y+13),fill='#643f2c' if col%9 else '#47372f')
            d.line((x+1,y+1,x+1,y+13),fill='#f7d390')
            d.line((x,y,x+11,y),fill='#815b43')
            if row>52:
                for k in range(3):
                    if (col+row*3+k)%5<2:
                        u = x+3+3*k
                        d.line((u,y+9,u+1,y+9),fill='#f4d69d')
            # Floor plates and small groups of rooms share light. No timers,
            # independent per-frame noise, or runtime lights.
            a = x+432
            d.rectangle((a,y,a+11,y+13),fill='#151b29')
            d.rectangle((a+1,y+2,a+11,y+11),fill='#262738')
            if rng.random()<.36 or col==0:
                lit = rng.random()<density
                tone = rng.choice(((251,213,155),(214,226,246),(190,211,216),(248,228,190)))
            if lit and rng.random()<.93:
                floor = y+rng.randint(6,9)
                strength = brightness*rng.uniform(.67,1.02)
                d.rectangle((a+1,y+4,a+10,floor),fill=tuple(min(255,round(c*strength)) for c in tone))
                d.line((a+2,y+5,a+9,y+5),fill='#fff1c9')
                if rng.random()<.45:
                    d.rectangle((a+5,floor-1,a+8,floor+1),fill='#625144')
            if row==1:
                d.rectangle((x,y,x+11,y+13),fill='#283549')
                d.rectangle((x+1,y+1,x+11,y+12),fill='#3f4b5d')
                d.rectangle((a,y,a+11,y+13),fill='#151925')
                if 2<col<33:
                    d.rectangle((a+1,y+6,a+10,y+11),fill='#ecc38d' if col%8 else '#6e6458')
    # Reproduce the amber tint in the cool shade facing the river. The
    # transfer operates on the glass tile only. Night windows stay neutral.
    tint = im.crop((0,0,432,840)).point(
        [min(255,round(i*gain)) for gain in (1.17,.856,.72) for i in range(256)])
    im.paste(tint,(0,0))
    # Ribbed vertical service core and mechanical grilles on both ends.
    UV['core'] = 865,1,90,837
    for i in range(92):
        u = abs(i-46)
        c = '#292c3a' if u>31 else ('#855e44' if u>7 else '#42404b')
        if u in (4,21,24,32,43):
            c = '#e2c08d'
        d.line((864+i,0,864+i,839),fill=c)
    for i in range(60):
        d.line((878,14*i,940,14*i),fill='#51423e')
    UV['grille'] = 957,2,65,70
    for j in range(17):
        d.line((956,4*j,1023,4*j),fill='#8b7361')
        d.line((956,4*j+1,1023,4*j+1),fill='#191f28',width=3)
    UV['roof'] = 958,80,64,128
    d.rectangle((956,78,1023,210),fill='#777881')
    for u in range(958,1023,11):
        d.line((u,78,u,210),fill='#444651')
    for v in range(78,210,14):
        d.line((956,v,1023,v),fill='#59606b')
    UV['fan'] = 958,216,64,64
    d.rectangle((956,214,1023,282),fill='#b6b3ac')
    for k in range(3,31,4):
        d.ellipse((990-k,248-k,990+k,248+k),fill=None,outline='#333740',width=3)
    UV['granite'] = 958,606,63,231
    for j in range(16):
        for i in range(3):
            u,v = 956+i*23,604+j*15
            b = rng.randrange(-8,9)
            d.rectangle((u,v,u+22,v+14),fill=(180+b,174+b,160+b))
            d.line((u,v,u+22,v),fill='#4d4e50')
            d.line((u,v,u,v+14),fill='#888583')
            d.line((u+1,v+1,u+22,v+1),fill='#e7e2d9')
    for i,(key,col) in enumerate({
        'bronze':'#7b5134','copper':'#bd8659','silver':'#c0b8aa','dark':'#252331',
        'gold':'#ffd288','white':'#f6f1df','red':'#a4352e','lamp':'#ff3b23',
        'stone':'#c4b5a1','black':'#121829','duct':'#7f838c','frame':'#46332d',
        'lining':'#f9d899','floor':'#716b62','steel':'#6c6061','slate':'#415269',
    }.items()):
        x,y = 958+(i%2)*33,292+(i//2)*38
        d.rectangle((x,y,x+31,y+37),fill=col)
        UV[key] = x+16,y+19,0,0

    # Recessed arcade. Ceiling rails, wall sconces and a reflected floor
    # recede behind the glazing. A pair of handles stands proud of each door.
    for night in (0,1):
        x = night*352
        UV['foyerLit' if night else 'foyer'] = x+2,846,348,176
        d.rectangle((x,844,x+351,1023),fill='#3a2b29' if night else '#687f91')
        wall = '#986448' if night else '#93a7b0'
        trim = '#ffc887' if night else '#e2c088'
        line = '#fff0ab' if night else '#d4d1b5'
        for j in range(51):
            f = j/50
            col = (120-62*f,74-33*f,43-17*f) if night else (61-31*f,71-35*f,86-37*f)
            d.line((x,844+j,x+351,844+j),fill=tuple(round(c) for c in col))
        for i in range(7):
            u = x+4+55*i
            # Broken rows of downlights, seen through the soffit reflection.
            for j in range(3):
                v = 856+13*j
                r = u+13+j*5
                d.line((u,v+4,min(u+55,x+351),v+4),fill=wall)
                if (i+j)%3 and i<6:
                    d.ellipse((r,v,r+10-2*j,v+3),fill=line)
            if i==6:
                continue
            d.rectangle((u,898,u+45,965),fill=wall)
            d.rectangle((u+6,907,u+38,960),fill='#4c3028' if night else '#405269')
            d.rectangle((u+7,908,u+36,918),fill=trim)
            d.rectangle((u+42,895,u+46,966),fill=trim)
            d.line((u+43,967,u+32,1016),fill=wall,width=3)
        d.rectangle((x+121,927,x+141,941),fill='#1c2737')
        d.rectangle((x+149,935,x+163,941),fill=trim)
        d.rectangle((x+106,944,x+217,964),fill=wall)
        d.rectangle((x+101,942,x+219,944),fill=trim)
        for i in range(6):
            u = x+58*i
            d.rectangle((u,845,u+2,1023),fill='#201d23')
        for j in (887,932,984):
            d.line((x,j,x+351,j),fill='#201d23',width=3)
    UV['sign'] = 707,848,314,92
    d.rectangle((704,844,1023,943),fill='#2c2730')
    f = ImageFont.truetype(FONT,57,index=1)
    d.text((863,888),'63빌딩',font=f,anchor='mm',fill='#ffe6af')
    UV['dome'] = 707,948,314,72
    d.rectangle((704,945,1023,1023),fill='#192537')
    for x in range(705,1023,20):
        d.rectangle((x,949,x+14,1018),fill='#62514b')
        d.rectangle((x,952,x+14,959),fill='#b29b75')
    return im


def face(layer,p,a,b,y,h,r,key,lit=None):
    layer.panel([p(a,y,r),p(b,y,r),p(b,y+h,r),p(a,y+h,r)],direction(p),key,lit=lit)


def depth(y):
    return 11 + 5 * max(0,1-(y-8)/224)**3


def rect(xa,xb,y0,y1):
    return [(xa,y0),(xb,y0),(xb,y1),(xa,y1)]


def vertical(s,u,base,top):
    """Two angled returns catch the sun on the raised main mullions."""
    for t,col in ((-1,'copper'),(1,'gold')):
        def edge(y,d):
            return (u+d*t*.083,y,s*(depth(y)+.122-d*.085))
        METAL.panel([edge(base,0),edge(base,1),edge(top,1),edge(top,0)],(t,0,s),col)


def main_glazing():
    # 14 curved sections correspond to 56 standard storeys. Keep every
    # eighth floor of the game profile exactly, with midpoints for highlights.
    levels = [8+i*16 for i in range(15)] + [249.2]
    for y,h in zip(levels,levels[1:]):
        v,w = (y-8)/240,min(1,(h-8)/240)
        for s in (-1,1):
            points = [(-26*s,y,s*depth(y)),(26*s,y,s*depth(y)),
                      (26*s,h,s*depth(h)),(-26*s,h,s*depth(h))]
            # Opposite walls have distinct light patterns while sharing glass.
            GLASS.panel(points,(0,0,s),'glass',rect(0,1,v,w),'office',
                        rect(0,1,v,w) if s>0 else rect(1,0,v,w))
            for u in (-25.9,-13,0,13,25.9):
                vertical(s,u,y,h)
            # The ends curve away from a deep upright bronze spine.
            for t in (-1,1):
                def section(k):
                    return [(s*26,k,t*2.18),(s*26,k,t*depth(k))]
                start = (.0 if s>0 else .5)+(.25 if t>0 else .0)
                finish = start+8/36
                a,b = section(y),section(h)
                GLASS.panel(a+b[::-1],(s,0,0),'glass',rect(start,finish,v,w),'office',
                            rect(1-start,1-finish,v,w))
    for s in (-1,1):
        p = frame(26*s,0,math.pi*.5*s)
        face(STONE,p,-2.18,2.18,8,241.2,.01,'core')
        face(METAL,p,-1.5,1.5,8,241.2,.42,'core')
        for t in (-1,1):
            METAL.panel([p(t*1.5,8,.42),p(t*2.18,8,0),p(t*2.18,249.2,0),
                         p(t*1.5,249.2,.42)],direction(p),'bronze')
            face(METAL,p,t*1.13-.075,t*1.13+.075,8,241.2,.45,'gold')
            # The mechanical double bands stop at the ends of the building.
            for y in (68,72,140,144):
                a,b = sorted([2.18*t,(depth(y+2)-.1)*t])
                face(STONE,p,a,b,y,2,.052,'grille')
        p = frame(0,s*11,0 if s>0 else math.pi)
        face(METAL,p,-26,26,236,2.25,.15,'slate')
        face(ENTRY,p,-20.5,20.5,241,2,.17,'dome')
        for j in range(-7,8):
            face(METAL,p,j*2.65-.045,j*2.65+.045,241,2,.207,'bronze')
    # Emissive glazing does not cast shadows in the game. One opaque,
    # inset closed shell casts the shadow without extra calls or materials.
    for y,h in zip(levels,levels[1:]):
        for s in (-1,1):
            def edge(k):
                return [(s*25.89,k,-depth(k)+.09),(s*25.89,k,depth(k)-.09)]
            STONE.panel(edge(y)+edge(h)[::-1],(s,0,0),'black')
            def span(k):
                return [(-25.89,k,s*(depth(k)-.09)),(25.89,k,s*(depth(k)-.09))]
            STONE.panel(span(y)+span(h)[::-1],(0,0,s),'black')


def lobby():
    # Grade measured on the game's DEM relative to the 14.99 m anchor:
    # north -2.1 m at centre, rising at both sides, south +1.3 m.
    # Cut the north flight into the existing footprint. Its first steps
    # disappear naturally into the rising sides of the pavement.
    STONE.box(0,-6,2.76,53.94,6.35,27.42,'stone')
    for s in (-1,1):
        STONE.box(16.485*s,-6,-13.71,20.97,6.35,5.52,'stone')
        for p,n,step in [(frame(0,16.5*s,0 if s>0 else math.pi),9,3),
                         (frame(27*s,0,s*math.pi*.5),5,3.3)]:
            for j in range(-n,n):
                if n==9 and s<0 and -2<=j<2:
                    continue
                face(STONE,p,j*step,(j+1)*step,-6,6.35,0,'granite')
    p = frame(0,-16.5,math.pi)
    for j in range(16):
        r = -.29*j
        top = .35-.16*(15-j)
        low = top-.16 if j else -3
        back = r-.29 if j<15 else -5.57
        face(STONE,p,-6,6,low,top-low,r,'stone')
        if j:
            face(METAL,p,-6,6,top-.04,.032,r+.009,'copper')
        STONE.panel([p(-6,top,r),p(6,top,r),p(6,top,back),p(-6,top,back)],UP,'stone')
    # A central bronze handrail follows the nosing line. Its supports and
    # the recessed landing all stay inside the existing collision envelope.
    for u in (-.045,.045):
        METAL.panel([p(u,-1.12,-.15),p(u,1.28,-4.5),p(u,1.38,-4.5),p(u,-1.02,-.15)],
                    (1 if u<0 else -1,0,0),'gold')
    METAL.panel([p(-.045,-1.02,-.15),p(-.045,1.38,-4.5),p(.045,1.38,-4.5),p(.045,-1.02,-.15)],
                UP,'gold')
    for j in (0,7,15):
        r = -.15-.29*j
        y = .35-.16*(15-j)
        face(METAL,p,-.042,.042,y,.98,r,'bronze')
        for t in (-1,1):
            METAL.panel([p(t*.042,y,r),p(t*.042,y,r-.08),p(t*.042,y+.98,r-.08),
                         p(t*.042,y+.98,r)],(-t,0,0),'bronze')

    p = frame(0,15.4)
    for j in range(3):
        reach = 1.05-.32*j
        h = 1.11+.15*j
        lo = h-.15 if j else .35
        STONE.box(0,lo,(reach-1.31)*.5,12.9,h-lo,reach+1.31,'stone',p)
        face(METAL,p,-6.4,6.4,h-.036,.03,reach+.018,'copper')
    STONE.box(0,.35,1.54,51.32,7.56,24.87,'black')
    METAL.box(0,7.65,0,52.2,.35,32.2,'bronze')
    for s in (-1,1):
        p = frame(0,s*15.4,0 if s>0 else math.pi)
        threshold = .35 if s<0 else 1.41
        inset = -4.39 if s<0 else -1.26
        for i in range(-4,4):
            doorway = i in (-1,0)
            z = inset if doorway else 0
            y = threshold if doorway else .35
            face(ENTRY,p,i*6.45,(i+1)*6.45,y,7.73-y,z,'foyer','foyerLit')
            face(METAL,p,i*6.45,(i+1)*6.45,4.12,.18,z+.08,'copper')
        for i in range(-8,9):
            x = i*3.225
            z = inset+.12 if abs(i)<2 else .11
            for t,col in ((-1,'bronze'),(1,'gold')):
                METAL.panel([p(x,.35,z+.12),p(x+t*.1,.35,z-.12),
                             p(x+t*.1,7.65,z-.12),p(x,7.65,z+.12)],direction(p),col)
        for t in (-1,1):
            METAL.box(6.45*t,.35,(inset+.2)/2,.32,7.3,.31-inset,'copper',p)
            post = t*(6.14 if s<0 else 5.71)
            METAL.box(post,.35,.37,.25,4.3,.26,'bronze',p)
            METAL.box(post,4.16,-.1,.35,.2,1.97,'gold',p)
            for x in (1.55,4.81):
                face(METAL,p,t*x-.06,t*x+.06,threshold,4.11-threshold,inset+.2,'bronze')
                METAL.box(t*x+.15,threshold+.82,inset+.34,.05,.74,.08,'gold',p)
        METAL.box(0,4.28,(1+inset)*.5,15.32,.5,1.07-inset,'bronze',p)
        ENTRY.box(0,4.24,.62,14.56,.06,.12,'lining',p)
        if s<0:
            for r in (-1.65,-3.64):
                ENTRY.panel([p(-5.9,4.24,r),p(5.9,4.24,r),p(5.9,4.24,r+.09),p(-5.9,4.24,r+.09)],
                            (0,-1,0),'lining')
        METAL.box(0,4.7,.9,4.42,1.3,.25,'dark',p)
        face(ENTRY,p,-2.16,2.16,4.71,1.28,1.06,'sign')
        q = frame(s*25.8,0,s*math.pi*.5)
        for i in range(-3,3):
            face(ENTRY,q,i*5.13,(i+1)*5.13,.35,7.38,0,'foyer','foyerLit')
            face(METAL,q,5.13*i-.10,5.13*i+.10,.35,7.38,.06,'copper')
        face(METAL,q,-15.4,15.4,4.12,.18,.11,'gold')


def roof():
    for s in (-1,1):
        face(METAL,frame(0,11.1*s,0 if s>0 else math.pi),-26.1,26.1,249.2,.4,0,'copper')
        face(METAL,frame(26.1*s,0,s*math.pi*.5),-11.1,11.1,249.2,.4,0,'copper')
    STONE.panel([(-26.1,249.6,-11.1),(26.1,249.6,-11.1),
                 (26.1,249.6,11.1),(-26.1,249.6,11.1)],UP,'roof')
    for s in (-1,1):
        METAL.box(0,249.61,s*4.38,35,.4,.58,'steel')
        for j in range(-2,3):
            u,w = 8*j,6*s
            STONE.box(u,249.6,w,4,1.1,2,'duct')
            face(STONE,frame(u,w+s,0 if s>0 else math.pi),-1.9,1.9,249.8,.71,.025,'grille')
            for t in (-1,1):
                x = u+t*.98
                STONE.panel([(x-.92,250.73,w-.92),(x+.92,250.73,w-.92),
                             (x+.92,250.73,w+.92),(x-.92,250.73,w+.92)],UP,'fan')
    for i in range(8):
        r,y = 1.3-i*.15,249.6+3*i
        def point(a,t):
            return (21+(r-.15*t)*math.cos(a),y+3*t,(r-.15*t)*math.sin(a))
        for j in range(6):
            a,b = math.tau*j/6,math.tau*(j+1)/6
            STONE.panel([point(a,0),point(b,0),point(b,1),point(a,1)],
                        (math.cos(.5*(a+b)),0,math.sin(.5*(a+b))),'white' if i%2 else 'red')
        if i in (1,3,5):
            METAL.box(21,y,0,3*r,.36,3*r,'dark')
    ENTRY.box(21,273.6,0,.4,.4,.4,'lamp')


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        tex = Path(tmp)/'coated-glass.png'
        atlas().save(tex)
        image = bpy.data.images.load(str(tex))
        lobby()
        main_glazing()
        roof()
        for layer in (METAL,STONE,GLASS,ENTRY):
            print(layer.name,len(layer.faces)*2,'triangles')
            layer.build(image)
        # A broad reflected sky on the coated pane. Bend shading normals
        # slightly skywards as a lighting approximation. Keep vertical ribs,
        # collisions, sill positions and the physical profile untouched.
        mesh = bpy.data.objects[GLASS.name].data
        normals = []
        for poly in mesh.polygons:
            n = poly.normal.copy()
            n.z += .245
            n.normalize()
            normals.extend([n] * len(poly.loop_indices))
        mesh.normals_split_custom_set(normals)
        # The collision and the far model already carry this bearing. Bake it
        # once here. The engine receives a world-aligned GLB with no meta.ry.
        for obj in bpy.context.scene.objects:
            obj.rotation_euler.z = TURN
        model = Path(tmp)/'model.glb'
        bpy.ops.export_scene.gltf(filepath=str(model),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        # The roof, skirt and mast heights must survive together. A single
        # integer position grid across 280 m rounds the 249.6 m deck height.
        subprocess.run(['node_modules/.bin/gltfpack','-i',model,'-o',out,
                        '-km','-c','-noq'],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else OUT)
