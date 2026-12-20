"""Kyobo Tower at Sinnonhyeon, Seocho-gu. MIT. Rebuild from the repository root:

blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_a55_kyobo_tower.py
Requires gltfpack, Pillow and Noto Sans CJK Bold (OFL 1.1), as in station_coex.

References for dimensions, identity and appearance (no images or logos copied):
  data/gwanghwamun/overture-gangnam.json, Overture 2026-11-18.0 (OSM, ODbL),
  building a3c2ce6b-f9ad-4b71-96f0-89de87c23931, two wings, height 118 m.
  https://www.kyobotower.co.kr/intro (April 2003, 25 floors, TPC-RED brick)
  https://www.kyobotower.co.kr/images/main/kyobo-main-day.webp
  https://www.kyobotower.co.kr/images/main/kyobo-main-night.webp

The two measured footprints are regularized inside the original 48.8 x 62.4 m
collision envelope. Local +X faces Gangnam-daero, -Z faces Sapyeong-daero.
Keep the landmark's existing +0.365 rad rotation. Window spacing, grade,
bridge and illumination are estimates. The poem and sign art are original.
"""
import math
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, frame, direction, UV, FONT, UP

OUT = Path('public/models/heroes/kyobo-tower.glb')
BRICK = Layer('Red masonry',.78,.02,1)
STEEL = Layer('Frame and plinth',.48,.29)
GLASS = Layer('Black curtain wall',.19,.29,1.48)
LIGHT = Layer('Lobby and roof lighting',.40,.07,1.65)
rng = random.Random(200304)


def atlas():
    """One texture for all four draws. UV1 is independent of the daylight UVs."""
    im = Image.new('RGB',(1024,1024),'#392529')
    d = ImageDraw.Draw(im)

    def region(key,x,y,w,h):
        UV[key] = x+2,y+2,w-4,h-4

    def label(key,x,y,w,h,word):
        region(key,x,y,w,h)
        d.rectangle((x,y,x+w-1,y+h-1),fill='#302325')
        font = ImageFont.truetype(FONT,int(h*.72),index=1)
        if font.getlength(word)>w-20:
            font = ImageFont.truetype(FONT,int(font.size*(w-20)/font.getlength(word)),index=1)
        d.text((x+w*.5,y+h*.46),word,font=font,anchor='mm',fill='#fff3d6')

    # Each 5.4 m section has eight expressed joints between finer brick courses.
    region('brick',0,0,512,384)
    for j in range(64):
        y = j*6
        for k in range(29):
            x = 18*k-9*(j%2)
            a = rng.randrange(-10,10)
            d.rectangle((x,y,x+17,y+5),fill=(186+a,90+a,66+a))
            d.line((x,y,x+16,y),fill=(199+a,108+a,88+a))
            d.line((x,y,x,y+5),fill='#ac5338')
        if not j%8:
            d.rectangle((0,y,511,y+2),fill='#5a2f2a')
            d.line((0,y+3,511,y+3),fill='#db9071')
    # Soft base wash and two amber shafts beneath the metal roof grilles.
    region('wash',512,0,256,256)
    for j in range(256):
        h = 1-j/255
        for i in range(256):
            x = abs(i-128)/128
            beam = math.exp(-((x-.63)/.06)**2-((h-.785)/.18)**2)
            val = 42+82*(1-h)**2 + 25*math.exp(-((h-.16)/.16)**2) + 70*beam
            d.point((512+i,j),fill=(int(val),int(val*.54),int(val*.4)))
    region('ribs',768,0,256,256)
    d.rectangle((768,0,1023,255),fill='#4c2724')
    for u in (804,891,978):
        d.rectangle((u,0,u+20,255),fill='#b66249')
        d.rectangle((u,0,u+5,255),fill='#cd7859')
    region('vents',512,256,256,128)
    d.rectangle((512,256,767,383),fill='#411e20')
    for u in range(514,765,5):
        d.rectangle((u,256,u+1,383),fill='#894032')
    region('striped',768,256,256,128)
    for j in range(8):
        y = 256+j*16
        d.rectangle((768,y,1023,y+15),fill='#e2ded0' if j%2==0 else '#38353b')
        d.line((768,y+15,1023,y+15),fill='#665d56')

    # Small groups of ribbon windows, with varying blind heights and banks
    # of fluorescent office lighting. The mask stays stable across reloads.
    for j in range(4):
        for i in range(4):
            x,y = 128*i,384+48*j
            region('window'+str(i+4*j),x,y,128,48)
            region('office'+str(i+4*j),x+512,y,128,48)
            d.rectangle((x,y,x+127,y+47),fill='#182839')
            d.rectangle((x+512,y,x+639,y+47),fill='#100e12')
            for a in range(6):
                u = x+3+20*a
                c = rng.randrange(26,71)
                d.rectangle((u,y+6,u+18,y+42),fill=(c,c+16,c+27))
                d.line((u,y+9,u+17,y+9),fill='#87a1af',width=2)
                if rng.random()<(.66 if i%2 else .17):
                    tone = rng.choice(('#d3b28a','#c6d1df','#e8d4ae','#8f775b'))
                    d.rectangle((u+512,y+7,u+529,y+rng.randint(20,40)),fill=tone)
                    d.line((u+514,y+12,u+527,y+12),fill='#fff2bc',width=3)
    for i,key in enumerate(('lobby','lobbyLit','sky','skyLit')):
        x,y = 256*i,576
        region(key,x,y,256,224)
        lit = i%2
        d.rectangle((x,y,x+255,y+223),fill='#432417' if lit else '#192b39')
        if i<2:
            for k in range(5):
                u = x+5+49*k
                d.rectangle((u,y+67,u+43,y+171),fill='#c18a57' if lit else '#726157')
                d.rectangle((u+4,y+75,u+39,y+166),fill='#6a422f' if lit else '#263444')
                d.rectangle((u+6,y+97,u+36,y+124),fill='#ddb885' if lit else '#58717f')
                d.line((u,y+35,u+37,y+35),fill='#ffefbc' if lit else '#e5c8a8',width=5)
            d.rectangle((x+40,y+152,x+152,y+187),fill='#9d694a' if lit else '#473832')
        else:
            for k in range(8):
                for j in range(6):
                    u,v = x+5+31*k,y+6+35*j
                    tint = rng.randrange(31,68) + (48 if j in (3,4) else 0)
                    col = (tint-10,tint+12,tint+30)
                    if lit:
                        col = '#a67b50' if j in (2,3,4) and rng.random()<.58 else '#181727'
                    d.rectangle((u,v,u+27,v+30),fill=col)
                    if lit and col=='#a67b50':
                        d.rectangle((u,v+4,u+25,v+10),fill='#ffeead')
                    d.line((u,v+16,u+27,v+16),fill='#192234',width=2)
        for k in range(5):
            u = x+3+62*k
            d.line((u,y,u,y+223),fill='#161a1e',width=4)
        for k in range(1,4):
            d.line((x,y+k*55,x+255,y+k*55),fill='#15191f',width=4)

    region('poem',0,800,512,224)
    d.rectangle((0,800,511,1023),fill='#eedbc1')
    for i,c in enumerate(('#ecaf64','#ed8860','#b44739')):
        d.ellipse((396+i*8,866+i*10,473-i*8,943-i*6),fill=c)
    d.polygon([(344,1018),(405,937),(446,962),(481,927),(511,971),(511,1023)],fill='#8bafac')
    d.polygon([(366,1023),(418,984),(477,965),(511,993),(511,1023)],fill='#386279')
    poemfont = ImageFont.truetype(FONT,31,index=1)
    for i,line in enumerate(['매일 걷던 길에도','처음 보는 저녁이 온다']):
        d.text((34,861+i*51),line,font=poemfont,fill='#403232')
    label('name',512,800,320,80,'교보타워')
    label('english',512,880,320,80,'KYOBO TOWER')
    label('store',832,800,192,80,'교보문고')
    region('soffit',832,880,192,80)
    for j in range(80):
        for i in range(192):
            a = math.exp(-((1-j/80)/.58)**2)*(1-.57*abs(i-96)/96)
            d.point((832+i,880+j),fill=(round(69+171*a),round(29+126*a),round(21+52*a)))
    for i,(key,c) in enumerate({
        'earth':'#9a4b34','shade':'#572c24','black':'#171b23','metal':'#363a42',
        'basalt':'#48484e','grey':'#817a72','silver':'#d1c8ae','stone':'#cec0ac',
        'amber':'#ffb439','gold':'#e3ac64','ivory':'#ffedc3','cool':'#b3cedb',
        'deck':'#65584e','warm':'#d58644','navy':'#152431','red':'#b36146'
    }.items()):
        x = 512+i*32
        d.rectangle((x,960,x+31,1023),fill=c)
        UV[key] = x+16,992,0,0
    return im


def face(layer,p,a,b,y,h,r,key,lit=None,uv=None,uv2=None):
    layer.panel([p(a,y,r),p(b,y,r),p(b,y+h,r),p(a,y+h,r)],direction(p),key,uv,lit,uv2)


def brick(p,a,b,y,h,r=0):
    """Metric wall tile scale and a separate world-space floodlight projection."""
    ng,nv = math.ceil((b-a)/8.6), math.ceil(h/5.4)
    front = abs(direction(p).x)>.5
    for i in range(ng):
        x1,x2 = a+(b-a)*i/ng,a+(b-a)*(i+1)/ng
        for j in range(nv):
            lo,hi = y+h*j/nv,y+h*(j+1)/nv
            u = (x2-x1)/8.6
            v = (hi-lo)/5.4
            src = [(0,0),(u,0),(u,v),(0,v)]
            lit = []
            for x,k in [(x1,lo),(x2,lo),(x2,hi),(x1,hi)]:
                X,_,Z = p(x,k,r)
                lit.append((.5+(Z/63 if front else X/50),(k+4)/122))
            face(BRICK,p,x1,x2,lo,hi-lo,r,'brick','wash',src,lit)


def beam(a,b,r,key='silver'):
    a,b = Vector(a),Vector(b)
    axis = (b-a).normalized()
    u = axis.cross(Vector((0,0,1))).normalized()*r
    v = axis.cross(u)
    quad = [u+v,u-v,-u-v,-u+v]
    for i,x in enumerate(quad):
        y = quad[i-1]
        STEEL.panel([a+x,a+y,b+y,b+x],x+y,key)


def column(x,z,bottom,top,radius):
    for i in range(12):
        a,b = i*math.tau/12,(i+1)*math.tau/12
        def point(t,y):
            return (x+radius*math.cos(t),y,z+radius*math.sin(t))
        levels = round((top-bottom)/2.3)
        for j in range(levels):
            y = bottom+(top-bottom)*j/levels
            h = (top-bottom)/levels
            normal = (math.cos((a+b)*.5),0,math.sin((a+b)*.5))
            GLASS.panel([point(a,y),point(b,y),point(b,y+h),point(a,y+h)],normal,'striped',
                        [(0,0),(.15,0),(.15,1),(0,1)],'striped')


def entrance():
    STEEL.box(0,-4,0,48.8,4.52,62.4,'basalt')
    # The east pavement sits about 1.8 m above the centre in the live DEM.
    STEEL.box(19,.46,0,10.6,1.48,40,'grey')
    STEEL.box(0,.47,0,35.12,6.76,58.30,'navy')
    for sign in (-1,1):
        p = frame(17.7*sign,0,sign*math.pi/2)
        y = 1.8 if sign==1 else .25
        for i in range(-4,4):
            face(GLASS,p,5.3*i,5.3*(i+1),-.15,13.1,0,'lobby','lobbyLit')
            STEEL.box(5.3*i,.4,.07,.15,12.5,.27,'metal',p)
        for i in range(-3,4):
            x = 1.94*i
            STEEL.box(x,y,.32,.12,3.8,.34,'black',p)
            STEEL.box(x+.15,y+.73,.53,.08,.96,.14,'silver',p)
        STEEL.box(0,y+3.72,1.3,14.55,.49,3,'silver',p)
        LIGHT.box(0,y+3.9,2.86,14.48,.09,.11,'ivory',p)
        face(LIGHT,p,-2,2,y+3.04,.63,.59,'name')
        for x in (-10.9,-1.55,1.55,10.9):
            tall = abs(x)<2
            column(22.1*sign,x,y,11.04 if tall else 7.25,.73 if tall else .64)
        STEEL.box(0,10.96,4.42,17.9,6.92,3.96,'shade',p)
        face(LIGHT,p,-8.71,8.71,11.1,6.64,6.47,'poem' if sign==1 else 'name')
        LIGHT.box(0,10.93,5.96,17.34,.11,.17,'gold',p)


def street_face(s,side):
    """The broad street walls are substantially solid, unlike the office flanks."""
    p = frame(24.2*side,s*19.95,side*math.pi/2)
    inner = s*side
    brick(p,-11,11,7.15,9.65)
    brick(p,-11,11,16.8,75.6)
    a,b = sorted((-inner*11,-inner*1))
    brick(p,a,b,.46,6.7)
    STEEL.box((a+b)/2,.45,-2.6,b-a,6.8,5.15,'earth',p)
    STEEL.box(0,7.1,-3.4,22,1.05,6.76,'shade',p)
    for j in range(11):
        y = 2+j*1.35
        lo,hi = (a+.5,b-.5) if y<7.2 else (-10.55,10.55)
        face(STEEL,p,lo,hi,y,.61,.072,'vents')
    # The tiny amber apertures mark a single axis, not every brick course.
    for j in range(2,56):
        y = 17+j*1.35
        face(GLASS,p,-.42,.42,y,.55,.065,'black','amber')
    # The paired upper screens have three narrow grooves per bay.
    for t in (-1,1):
        u = t*5.74
        STEEL.box(u,92.4,-.48,10.51,25.45,.76,'earth',p)
        brick(p,u-5.25,u+5.25,92.4,25.45)
        for j in range(8):
            v = u+(j-3.5)*1.205
            face(STEEL,p,v-.33,v+.33,92.87,24.43,.08,'ribs')
            STEEL.box(v-.38,92.87,.08,.095,24.45,.15,'shade',p)
        STEEL.box(u,117.76,-.45,10.6,.14,1.04,'black',p)
    face(GLASS,p,-.47,.47,92.4,25.3,-.64,'black','shade')
    face(GLASS,p,-.22,.22,92.4,5.35,-.44,'shade','gold')
    if s<0 and side>0:
        face(LIGHT,p,1.16,9.83,86.87,2.26,.14,'name')


def ribbon(p,a,b,rows,top=92.4):
    # Recessed dark windows and projecting brick lintels. Both returns are
    # necessary to keep the slots convincing from street level.
    y0 = top-rows*1.35
    for j in range(rows):
        y = y0+1.35*j
        i = rng.randrange(16)
        key = 'window'+str(i)
        night = 'office'+str(rng.randrange(16))
        face(GLASS,p,a,b,y,.68,-.34,key,night)
        brick(p,a,b,y+.68,.67)
        for v,out in [(y,UP),(y+.68,(0,-1,0))]:
            STEEL.panel([p(a,v,0),p(b,v,0),p(b,v,-.34),p(a,v,-.34)],out,'shade')
    for u,sign in ((a,1),(b,-1)):
        STEEL.panel([p(u,y0,0),p(u,y0,-.34),p(u,top,-.34),p(u,top,0)],
                    Vector(p(sign,0,0))-Vector(p(0,0,0)),'earth')


def flank(s,outer):
    normal = s if outer else -s
    p = frame(0,s*(30.95 if outer else 8.95),0 if normal>0 else math.pi)
    for side in (-1,1):
        base = .5 if outer else 7.1
        for a,b in [(10.51,11.68),(23.13,24.2)]:
            brick(p,*sorted([a*side,b*side]),base,92.4-base)
        if outer:
            a,b = sorted([1.78*side,10.51*side])
            ribbon(p,a,b,62)
            brick(p,a,b,7.07,1.63)
        a,b = sorted([11.68*side,23.13*side])
        ribbon(p,a,b,56)
        brick(p,a,b,11.2,5.6)
        face(GLASS,p,a,b,base,11.2-base,-.47,'lobby','lobbyLit')
        for i in range(6):
            STEEL.box(a+(b-a)*i/6,base,-.4,.19,11.2-base,.25,'metal',p)
        if outer and s<0 and side<0:
            face(LIGHT,p,a+.1,b-.1,87.2,2.01,.15,'english')
    if outer:
        brick(p,-1.78,1.78,7.05,85.35)
        face(GLASS,p,-10.51,10.51,.45,6.68,-1.35,'lobby','lobbyLit')
        face(LIGHT,p,-3,3,4.92,1.54,-1.21,'store')
        for u in (-8,-4,0,4,8):
            STEEL.box(u,.41,-.46,.50,6.68,1.02,'basalt',p)
        # The upper opening frames the set-back dark window wall.
        for t in [-1,1]:
            brick(p,*sorted([t*7.22,t*10.15]),92.4,22.72)
            STEEL.box(8.7*t,92.4,-1.64,2.9,22.72,3.18,'shade',p)
        brick(p,-7.22,7.22,92.4,4.25)
        brick(p,-1.96,1.96,96.65,5.55)
        brick(p,-10.15,10.15,115.12,2.76)
        STEEL.box(0,115.12,-1.42,20.3,2.7,2.76,'shade',p)
        LIGHT.box(0,115.07,-1.50,14.46,.07,2.71,'gold',p)
        face(GLASS,p,-10.2,10.2,96.5,11.48,-4.2,'sky','skyLit')
    for t in [-1,1]:
        a,b = sorted([t*11.5,t*24.1])
        face(GLASS,p,a,b,92.35,19.7,-2.80,'sky','skyLit')
        for u in (a,b):
            STEEL.box(u,92.22,-1.48,.35,22.38,2.94,'shade',p)
        # Extend the recessed glass into the shade behind each roof arch.
        STEEL.box((a+b)/2,111.91,-2.40,b-a,2.24,1.41,'metal',p)


def arch(cx,s):
    """Slightly vaulted steel canopy with exposed chords at each end."""
    def node(i,t,curved=True):
        u = i/6-1
        return (cx+6.16*u,114.25+(3.44*(1-u*u) if curved else 0),s*t)

    for i in range(12):
        STEEL.panel([node(i,9),node(i+1,9),node(i+1,31),node(i,31)],UP,'metal')
        for t in (9,31):
            beam(node(i,t),node(i+1,t),.12)
            a,b = node(i,t,i%2==0),node(i+1,t,i%2!=0)
            beam(a,b,.086)
    for t in (9,31):
        beam(node(0,t),node(12,t),.14)
    STEEL.box(cx,113.84,s*19.97,12.36,.32,21.9,'black')
    for t in (10.9,29):
        LIGHT.box(cx,113.74,s*t,11.82,.11,3.41,'ivory')


def build():
    entrance()
    for s in (-1,1):
        z = s*19.95
        STEEL.box(0,7.18,z,46.89,85.23,20.56,'black')
        STEEL.box(0,92.41,z,44.15,15.4,15.13,'black')
        for side in (-1,1):
            street_face(s,side)
            arch(side*17.8,s)
        flank(s,True)
        flank(s,False)
    # A deep slot divides the towers. The glass bridge sits high and well
    # behind the brick piers. Ground-level registration and collision are fixed.
    STEEL.box(0,.45,0,13.6,91.64,18.66,'navy')
    STEEL.box(0,92.1,0,20.59,14.2,18.9,'black')
    STEEL.box(0,106.3,0,21.16,.38,18.94,'grey')
    LIGHT.box(0,91.96,0,20.38,.12,17.98,'warm')
    for sign in (-1,1):
        p = frame(10.36*sign,0,math.pi*sign/2)
        face(GLASS,p,-8.95,8.95,92.26,13.89,0,'sky','skyLit')
        for j in range(4):
            STEEL.box(0,92.27+j*4.48,.01,17.97,.22,.28,'metal',p)
        for j in range(7):
            STEEL.box((j-3)*2.93,92.27,.01,.16,13.74,.29,'black',p)
        # Keep the back of the slot dark, with small windows either side of
        # the central divider and light spilling from beneath the bridge.
        core = frame(7.33*sign,0,math.pi*sign/2)
        for t in (-1,1):
            ribbon(core,*sorted([t*.84,t*8.94]),48,82.95)
        brick(core,-.84,.84,18.15,64.8)
        face(GLASS,core,-8.94,8.94,82.94,9.17,0,'earth','soffit')


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as directory:
        tex = Path(directory)/'masonry.png'
        atlas().save(tex)
        image = bpy.data.images.load(str(tex))
        build()
        for layer in (BRICK,STEEL,GLASS,LIGHT):
            layer.build(image)
        tmp = Path(directory)/'tower.glb'
        bpy.ops.export_scene.gltf(filepath=str(tmp),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',tmp,'-o',out,
                        '-km','-vp','16','-vt','14','-vn','8'],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else OUT)
