"""Bake Culture Station Seoul 284 and Seoul Station. Coordinates are local metres.
East faces glTF +X. See station_seoul.md for photo sources and inferred features.
Run Blender from the repository root. The output is a single static near asset.
"""
from math import cos, sin, pi, sqrt
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
import subprocess
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path.cwd()
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_seoul_city_hall import Batch, TILES, UP, EAST, FRONT, UV

shell = Batch('Backing', .76, .06, False)
steel = Batch('Trusses', .39, .54, False)
wall = Batch('BrickAndGranite', .8, .05, True)
glass = Batch('StationGlass', .27, .47, True)
lights = Batch('Wayfinding', .41, .22, True)
DOWN = (0, -1, 0)


def textures(path):
    """Matched albedo and evening tiles, built offline. One UV set for all surfaces."""
    color = np.zeros((512, 512, 4), dtype=np.float32)
    night = np.zeros_like(color)
    y, x = np.mgrid[0:64, 0:64]
    u, v = np.clip((x-3)/57, 0, 1), np.clip((y-3)/57, 0, 1)
    edge = np.minimum.reduce((u, 1-u, v, 1-v))
    grain = np.random.default_rng(1925).normal(0, .012, (64, 64))
    spill = .25 + .75*np.exp(-((u-.5)**2 / (.13+.27*v) + (v/.83)**2))

    def rgb(r, g, b, field=1):
        return np.asarray([r, g, b]) * np.asarray(field)[..., None]

    def tile(key, albedo, lamp=0):
        i = len(TILES)
        assert i < 64 and key not in TILES
        a, b = 64*(i % 8), 64*(i // 8)
        TILES[key] = a+3.5, b+3.5
        for target, col in [(color, albedo), (night, lamp)]:
            target[b:b+64, a:a+64, :3] = np.clip(col, 0, 255)/255
            target[b:b+64, a:a+64, 3] = 1

    for name, rows, width, base, warmth in [
        ('brick', 14, 6, (162, 88, 62), (138, 64, 34)),
        ('ashlar', 5, 3, (195, 184, 171), (166, 117, 74)),
        ('rock', 3, 2, (223, 213, 198), (155, 112, 77)),
        ('stone', 1, 1, (210, 203, 190), (133, 98, 62)),
        ('shade', 4, 2, (119, 108, 96), (56, 42, 34)),
    ]:
        row = v*rows+.05
        col = u*width + .5*np.floor(row)
        joint = (row % 1 < .091) | (col % 1 < .05)
        f = 1 + grain + .044*np.sin(19*np.floor(row)+7*np.floor(col))
        f *= np.where(joint, 1.21 if name == 'brick' else .76, 1)
        tile(name, rgb(*base, f), rgb(*warmth, spill*f))
    # Projecting quoins change sides on alternate courses.
    f = (v*7 % 1 < .43) & (u < .73)
    tile('quoin', np.where(f[...,None], rgb(220,207,191,1+grain), rgb(148,81,61,1+grain)),
         np.where(f[...,None], rgb(155,113,77,spill), rgb(117,59,36,spill)))
    for name, albedo, glow in [
        ('reveals', (55,48,43), (32,24,16)), ('iron', (57,68,71), 0),
        ('verdigris', (83,142,121), (42,87,74)), ('rib', (45,93,80), (31,66,55)),
        ('trim', (122,155,139), (64,85,73)), ('soffit', (113,119,121), 0),
        ('frame', (136,161,172), 0), ('alloy', (200,211,211), 0),
        ('dark', (37,48,54), 0), ('gold', (216,173,94), (208,146,68)),
        ('amber', (247,236,197), (255,194,103)), ('white', (247,250,242), (223,238,255)),
        ('blue', (32,69,121), (24,67,153)), ('wood', (85,55,37), (68,42,23)),
        ('clock', (240,227,203), (236,189,121)), ('black', (32,32,32), 0),
        ('cream', (231,225,209), (112,93,65)), ('steel', (91,115,124), 0),
    ]:
        tile(name, albedo, glow)
    f = .9 + grain + .1*np.sin(x*.14) + .05*np.cos(y*.51)
    tile('copper', rgb(77,153,128,f), rgb(63,113,95,spill*f))
    tile('slate', rgb(66,75,82,np.where(x%15==2,.5,1+grain)))
    tile('vault', rgb(195,205,211,np.where(x%9==0,.72,.96+grain)))
    tile('louvers', rgb(104,117,123,.58+.42*np.sin(y*.71)**2))
    for i in range(4):
        bars = (edge < .04) | (abs(v-.69) < .02) | (abs(u-.5) < .023)
        f = .85 + .26*v + .15*np.sin(u*3+i)
        tile('old'+str(i), np.where(bars[...,None], rgb(90,125,106), rgb(57,81,87,f)),
             rgb(204,153,87,np.where(bars,.13,(.6+.4*v)*[.24,.78,.94,.4][i])))
    # Multi-bay panels on the modern hall use the actual geometry for primary columns.
    for i in range(8):
        bars = (edge < .026) | (abs(v-.66) < .014) | (abs(u-.5) < .021)
        f = .69 + .24*v + .06*np.cos(9*u+3*i) + (i%4)*.069
        base = np.where(bars[...,None], rgb(34,51,60), rgb(65,107,127,f))
        office = [0,.09,.16,.24,.46,.74,.92,1][i]
        strip = np.where((v>.71)&(v<.79)&(abs(u-.5)<.36), 1.28, .68)
        lit = rgb(54,104,145,.44+.38*v) + rgb(176,107,53,office*strip)
        tile('hall'+str(i), base, np.where(bars[...,None], rgb(17,28,33), lit))
    # Paired arched sash and shadowed reveals on the non-plaza elevations.
    arch = ((u-.5)/.31)**2 + ((v-.62)/.31)**2 < 1
    opening = arch | ((abs(u-.5)<.31)&(v>.13)&(v<=.62))
    bars = (abs(u-.5)<.02)|(abs(v-.62)<.02)
    tile('arc', np.where(opening[...,None],np.where(bars[...,None],rgb(92,126,108),rgb(55,76,79)),
                         rgb(171,97,77,1+grain)),
         np.where(opening[...,None],rgb(143,116,76,np.where(bars,.21,.76)),rgb(94,47,28,spill)))
    for i in range(4):
        bars = (edge < .025) | (u*4%1 < .053) | (v*3%1 < .076)
        lit = (.55+.22*np.cos(4*u+i))*(1+np.floor(u*4+v*3)%3*.23)
        tile('wing'+str(i), rgb(76,105,119,np.where(bars,.42,.91+v*.22)),
             rgb(128,157,175,np.where(bars,.11,lit)))
    def save(name, data):
        img = bpy.data.images.new(name,width=512,height=512,alpha=False)
        img.pixels.foreach_set(data.ravel())
        img.filepath_raw = str(path/(name+'.png'))
        img.file_format = 'PNG'
        img.save()
        return img
    return save('StationFacade',color), save('StationEvening',night)


def panel(batch, x, y, z, w, h, key, east=1):
    batch.face([(x, y+v*h, z-east*(u-.5)*w) for u,v in UV], key, (east,0,0))


def bar(batch, a, b, width, tile, facing=EAST):
    a,b = Vector(a), Vector(b)
    tangent = (b-a).normalized()
    d = tangent.cross(Vector(facing)).normalized() * width/2
    batch.face([a-d,b-d,b+d,a+d], tile, facing)


def letters(label, x, y, z, w, h):
    font = bpy.data.curves.new('Letters', 'FONT')
    font.font = bpy.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
    font.body, font.space_character, font.resolution_u = label, 1.08, 2
    obj = bpy.data.objects.new('letters', font)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs,ys = zip(*[(v.co.x,v.co.y) for v in mesh.vertices])
    x0,y0,dx,dy = min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys)
    for f in mesh.polygons:
        lights.face([(x,y+((ys[i]-y0)/dy-.5)*h,z-((xs[i]-x0)/dx-.5)*w)
                     for i in f.vertices], 'white', EAST)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(font)


def turn(x, z, profile, count=16):
    """Revolve the dome, standing seams, lantern, spire and cornices."""
    for i in range(count):
        a, b = 2*pi*i/count, 2*pi*(i+1)/count
        def p(r,y,t):
            return x+r*cos(t),y,z+r*sin(t)
        for (r,y,_),(s,h,tile) in zip(profile, profile[1:]):
            n = ((h-y)*cos(a), r-s, (h-y)*sin(a))
            points = [p(r,y,a),p(r,y,b),p(s,h,b),p(s,h,a)]
            wall.face(points if s else points[:3],tile,n)
            if tile == 'copper' and i%2 == 0:
                wall.face([p(r+.046,y+.015,a-.011),p(r+.046,y+.015,a+.011),
                           p(s+.046,h+.015,a+.011),p(s+.046,h+.015,a-.011)],'rib',n)


def fanlight(nx,nz):
    """Large radial fanlights rise above the drum in four directions."""
    def point(u,y,d):
        return 24+nx*d-nz*u,y,nz*d+nx*u
    def arc(r,a,d):
        return point(r*sin(a),20.5+r*cos(a),d)
    normal = (nx,0,nz)
    for i in range(16):
        a,b = (i-8)*pi/16,(i-7)*pi/16
        glass.face([point(0,20.5,9.11),arc(5,a,9.11),arc(5,b,9.11)],'old2',normal)
        wall.face([arc(4.92,a,9.37), arc(5.54,a,9.37),arc(5.54,b,9.37),arc(4.92,b,9.37)],'stone',normal)
        wall.face([arc(4.92,a,9.37),arc(4.92,b,9.37),arc(4.92,b,9.1),arc(4.92,a,9.1)],
                  'shade',(nz*sin(a),-cos(a),-nx*sin(a)))
        steel.face([arc(5.54,a,9.37),arc(5.54,b,9.37),arc(5.54,b,4.66),arc(5.54,a,4.66)],
                   'slate',(-nz*sin(a),cos(a),nx*sin(a)))
        if i:
            bar(steel,arc(.12,a,9.23),arc(5,a,9.23),.105,'iron',normal)
        for r in [2.13,3.59]:
            bar(steel,arc(r,a,9.19),arc(r,b,9.19),.082,'iron',normal)
    bar(steel,point(-5.52,20.49,9.4),point(5.52,20.49,9.4),.24,'iron',normal)


def clock():
    def p(r,t,d):
        return d, 9.15+r*cos(t), r*sin(t)
    for i in range(24):
        a,b = i*pi/12,(i+1)*pi/12
        lights.face([p(0,0,38.56),p(.82,a,38.56),p(.82,b,38.56)],'clock',EAST)
        steel.face([p(.8,a,38.58),p(.94,a,38.58),p(.94,b,38.58),p(.8,b,38.58)],'black',EAST)
        steel.face([p(.94,a,38.58),p(.94,b,38.58),p(.94,b,38.37),p(.94,a,38.37)],'iron',(0,cos(a),sin(a)))
        if i%2 == 0:
            bar(steel,p(.61,a,38.6),p(.77,a,38.6),.048,'black')
    for t,r in [(-.86,.63),(1.05,.49)]:
        bar(steel,p(-.1,t,38.64),p(r,t,38.64),.074,'black')


def entry():
    def arc(r,t,x):
        return x,8.15+r*cos(t),r*sin(t)
    for i in range(24):
        a,b = (i-12)*pi/24,(i-11)*pi/24
        glass.face([(37.31,8.15,0),arc(6,a,37.31),arc(6,b,37.31)],'old1',EAST)
        wall.face([arc(6,a,38),arc(6,b,38),arc(7.9,b,38),arc(7.9,a,38)],'stone',EAST)
        wall.face([arc(6,a,38),arc(6,b,38),arc(6,b,37.28),arc(6,a,37.28)],'shade',(0,-cos(a),-sin(a)))
        steel.face([arc(7.9,a,38.06),arc(7.9,b,38.06),arc(7.9,b,32),arc(7.9,a,32)],'slate',(0,cos(a),sin(a)))
        for r in [6.02,7.79]:
            bar(wall,arc(r,a,38.09),arc(r,b,38.09),.18,'cream')
    for z in [-5,-4,-3,-2,-1,0,1,2,3,4,5]:
        thick = abs(z)==2
        h = sqrt(36-z*z)
        panel(wall if thick else steel, 37.89 if thick else 37.51, 8.15,z,.3 if thick else .083,h,'cream' if thick else 'iron')
    panel(steel,37.47,10.84,0,10.65,.11,'iron')
    wall.block(37.93,7.86,0,.97,2.71,2.62,'ashlar')
    for s in [-1,1]:
        bar(wall,(38.48,10.42,s*1.62),(38.48,11.31,0),.37,'cream')
    clock()
    # The plaza rises by about 1.8 m from the landmark origin. Keep all
    # risers within the existing footprint, at their original world levels.
    wall.block(38.2,1.1,0,2.5,1.05,17,'ashlar')
    for i in range(2):
        wall.block(39.65+i*.42,1.1,0,.44,.86-i*.19,17,'stone')
    wall.block(35.6,1.2,0,4.4,6.95,18.31,'ashlar')
    for z in [-5.2,0,5.2]:
        wall.block(37.88,2.1,z,.21,4.75,3.22,'wood')
        for side in [-1,1]:
            panel(glass,38.02,3.03,z+side*.77,1.31,2.56,'old1')
            panel(glass,38.03,5.83,z+side*.77,1.31,.75,'old3')
            lights.block(38.09,3.1,z+side*.23,.11,.63,.085,'gold')
    for z in [-8,-2.7,2.7,8]:
        wall.block(38,1.4,z,1.05,5.4,.94,'rock')
        wall.block(38,6.42,z,1.36,.31,1.18,'cream')
    steel.block(39.8,6.8,0,4.2,.24,14.6,'iron')
    lights.block(41.7,6.73,0,.13,.084,14.39,'amber')
    for z in [-6.8,-2.7,2.7,6.8]:
        for n in [FRONT,(0,0,-1)]:
            edge = z+n[2]*.04
            bar(steel,(37.88,8,edge),(41.74,7,edge),.12,'iron',n)
    lights.block(41.91,6.59,0,.11,.84,5.76,'reveals')
    letters('문화역서울284',41.99,7.02,0,5.32,.64)


def historic():
    # Main masonry mass with southern and northern returns. A solid casting
    # behind the lit cladding keeps the station's shadow at night and by day.
    shell.block(24,-6,0,34,7.2,62,'shade')
    shell.block(24,1.2,0,21.86,12.82,55.93,'brick')
    wall.block(24,1.2,0,22.8,2.2,56.8,'ashlar')
    wall.block(24,7.8,0,22.6,.75,56.6,'stone')
    wall.block(24,13.6,0,23.4,1.1,57.4,'rock')
    steel.block(24,14.7,0,22.8,.24,56.9,'slate')
    for side in [-1,1]:
        for j in range(14):
            z = -26+4*j
            for k, y in enumerate([3.4,8.55]):
                panel(wall,24+side*11,y,z,4,4.4 if k==0 else 5.05,'brick',side)
                if side < 0:
                    panel(glass,12.92,y,z,3.74,4.23,'arc',-1)
        for j in range(5):
            x = 24+4.4*(j-2)
            for y in (3.4,8.55):
                wall.face([(x+(u-.5)*4.4,y+5.02*v,side*28) for u,v in UV],'arc',(0,0,side))
        for x in [13.2,34.8]:
            wall.block(x,3.38,side*27.61,1.4,10.22,1.6,'quoin')
        for z in [10.5,15.5,21,24.35]:
            for y in [3.8,9]:
                t = side*z
                panel(glass,35.058,y,t,2.4,3.31,'old'+str((int(z)+int(y))%4))
                panel(wall,35.17,y,t,.15,3.3,'trim')
                panel(wall,35.145,y+2.42,t,2.4,.14,'trim')
                for s in [-1,1]:
                    panel(wall,35.21,y,t+s*1.32,.28,3.3,'rock')
                wall.block(35.11,y-.18,t,.42,.2,3.13,'stone')
                wall.block(35.11,y+3.3,t,.48,.28,3.13,'cream')
        # Twin green-capped arch turrets flank the entrance.
        z = side*8
        wall.block(35.94,7.81,z,2.72,6.59,2.47,'brick')
        wall.block(35.94,14.32,z,3.12,.55,2.94,'cream')
        wall.block(35.94,14.86,z,2.06,2.98,2.06,'stone')
        panel(glass,37.01,15.01,z,.82,2.16,'arc')
        turn(35.94,z,[(1.54,17.78,None),(1.52,18.09,'rib'),(.66,18.7,'verdigris'),
                      (.21,18.85,'copper'),(0,19.69,'rib')],8)
        # Stepped gables on the two projecting ends of the wings.
        center = side*22.7
        for x in [12.84,35.16]:
            normal = (1 if x>24 else -1,0,0)
            panel(wall,x,14.79,center,8.96,2.03,'rock',normal[0])
            wall.face([(x,16.8,center-4.48),(x,16.8,center+4.48),(x,19.82,center)],
                      'rock',normal)
            if x>24:
                panel(glass,x+.08,14.85,center,5.79,3.22,'arc')
                wall.block(x,14.88,center,.46,4.88,.3,'cream')
            for flank in [-1,1]:
                edge = center+flank*4.48
                bar(wall,(x+normal[0]*.14,16.75,edge),(x+normal[0]*.14,19.89,center),
                    .36,'cream',normal)
                wall.block(x,14.82,edge,.56,2.3,.6,'stone')
        for flank in [-1,1]:
            edge = center+4.48*flank
            steel.face([(12.84,16.8,edge),(35.16,16.8,edge),
                        (35.16,19.82,center),(12.84,19.82,center)],'slate',UP)
            # Close both eaves down to the flat deck. The curved return only
            # reaches the middle of the inner side and leaves its corners exposed.
            for j in range(6):
                wall.face([(12.84+(j+u)*3.72,14.79+v*2.01,edge) for u,v in UV],
                          'ashlar',(0,0,flank))
            panel(wall,35.12,3.43,edge,1.17,10.15,'quoin')
            wall.block(35.04,3.34,edge,.86,3.23,1.24,'ashlar')
        # Vaulted dark returns meet the entrance turrets and the gables.
        for i in range(6):
            a,b = i*pi/6,(i+1)*pi/6
            def roof(t,z):
                return 24+10.2*cos(t),14.93+2.45*sin(t),side*z
            steel.face([roof(a,4),roof(b,4),roof(b,18.35),roof(a,18.35)],'slate',UP)
            for z,n in [(4,-side),(18.35,side)]:
                steel.face([(24,14.93,side*z),roof(a,z),roof(b,z)],'slate',(0,0,n))
    entry()
    turn(24,0,[(8.73,14.78,None),(8.62,19.62,'brick'),(9.16,19.89,'stone'),
               (9.09,20.55,'cream'),(8.87,20.73,'rib')],16)
    for i in range(8):
        t = pi/8+i*pi/4
        x,z = 24+8.62*cos(t),8.62*sin(t)
        for h in [15.7,17.14,18.58]:
            wall.block(x,h,z,1.38,.56,1.38,'rock')
    for a,b in [(1,0),(0,1),(-1,0),(0,-1)]:
        fanlight(a,b)
    turn(24,0,[(8.87,20.7,None)] + [(8.87*cos(t),20.7+8.47*sin(t),'copper')
          for t in [i*pi/16 for i in range(1,8)]],24)
    turn(24,0,[(1.84,28.91,None),(1.81,29.27,'rib'),(1.23,29.51,'verdigris'),
               (1.29,31.01,'rib'),(1.77,31.13,'copper'),(1.11,31.83,'verdigris'),
               (.14,32.23,'rib'),(0,33.8,'iron')],12)


def station_link():
    # No structural piers below the south link, including at the seam z=210.
    shell.block(-61,9.1,217,15,1,28,'steel')
    glass.block(-61,10.1,217,14,4.3,28,'wing2')
    steel.block(-61,14.4,217,15.5,.6,28,'alloy')
    for side in [-1,1]:
        x = -61+side*7.1
        lights.block(x,14.1,217,.22,.15,27,'amber')
        for i in range(-4,4):
            z = 217+3.5*i
            panel(steel,x,10,z,.21,4.4,'frame',side)
            bar(steel,(x,14.4 if i%2 else 10,z),(x,10 if i%2 else 14.4,z+3.5),
                .17,'alloy',(side,0,0))


def modern():
    # Through-running tracks stay open between the two concrete side supports.
    for x,w in [(-112,12),(-10,10)]:
        shell.block(x,-6,123,w,15,174,'dark')
        for side in [-1,1]:
            for i in range(18):
                z = 36+(i+.5)*174/18
                panel(glass,x+side*(w/2+.07),-6,z,174/18,15,'wing'+str(i%4),side)
                panel(steel,x+side*(w/2+.18),-6,z-4.54,.58,15,'frame',side)
    shell.block(-61,9,123,115,1.6,174,'steel')
    for z in range(40,210,12):
        steel.block(-60,8.4,z,94,.6,.75,'frame')
        lights.face([(-60+(u-.5)*90,8.26,z+(v-.5)*.32) for u,v in UV],'amber',DOWN)
    for x,z,w,d,top in [(-61,58,112,44,25),(-92,185,50,50,26),(-31,185,52,50,31)]:
        shell.block(x,10.6,z,w,top-10.6,d,'soffit')
        for dx,dz in [(-1,0),(1,0),(0,-1),(0,1)]:
            length = d if dx else w
            count = round(length/9)
            for j in range(count):
                points = [(x+dx*(w/2+.09)+dz*length*((j+u)/count-.5),
                           10.6+v*(top-10.6),
                           z+dz*(d/2+.09)-dx*length*((j+u)/count-.5)) for u,v in UV]
                glass.face(points, 'wing'+str(j%4), (dx,0,dz))
        for level in range(11,top-1,4):
            steel.block(x,level,z,w+1,.62,d+.52,'alloy')
        steel.block(x,top,z,w+1.6,.72,d+.8,'alloy')
        lights.block(x,top-.1,z,w+1.2,.21,d+.6,'amber')
        for side in [-1,1]:
            for j in range(1,d,5):
                panel(steel,x+side*(w/2+.48),10.6,z-d/2+j,.38,top-10.6,'frame',side)
            steel.block(x,top+.72,z+side*(d/2-.5),w,.86,.42,'alloy')
            glass.block(x,top+.72,z+side*10,w-9,.55,5,'wing2')
    glass.block(-61,10.6,182,12,8,44,'wing0')
    steel.block(-61,18.6,182,12,.4,44,'alloy')
    # Broad rolled roof. The long eaves shade the glass at both east and west.
    for i in range(24):
        z0,z1 = 80+i*80/24, 80+(i+1)*80/24
        a,b = 22.5+13*sin(pi*i/24),22.5+13*sin(pi*(i+1)/24)
        for j in range(6):
            x = -121+j*20
            steel.face([(x,a+1.4,z0),(x+20,a+1.4,z0),(x+20,b+1.4,z1),(x,b+1.4,z1)],'vault',UP)
            if j:
                bar(steel,(x,a+1.53,z0),(x,b+1.53,z1),.32,'frame',UP)
        shell.face([(-121,a,z0),(-1,a,z0),(-1,b,z1),(-121,b,z1)],'soffit',DOWN)
        for side in [-1,1]:
            x, rim = -61+side*57,-61+side*60
            n = (side,0,0)
            steel.face([(rim,a,z0),(rim,b,z1),(rim,b+1.4,z1),(rim,a+1.4,z0)],'alloy',n)
            bar(lights,(rim+side*.03,a+.44,z0),(rim+side*.03,b+.44,z1),.2,'amber',n)
            for floor in range(4):
                lo,hi = floor/4,(floor+1)/4
                glass.face([(x,10.6+(h-10.6)*v,z) for z,h,v in
                            [(z0,a,lo),(z1,b,lo),(z1,b,hi),(z0,a,hi)]],
                           'hall'+str((i//3+floor*3)%8), n)
            panel(steel,x+side*.16,10.6,z0,.18,a-10.6,'frame',side)
            bar(steel,(x+side*.2,a,z0),(x+side*.2,b,z1),.3,'alloy',n)
            if i%2 == 0:
                bar(steel,(x+side*.22,a-2.25,z0),(x+side*.22,b,z1),.16,'frame',n)
    for z in [80,160]:
        steel.block(-61,22.47,z,120,1.44,.29,'alloy')
    for side in [-1,1]:
        x = -61+side*57
        for y in [10.7,14.54,18.6,22.28]:
            panel(steel,x+side*.26,y,120,80,.21,'steel',side)
    # Entrance facing the east plaza, below the cantilevered roof.
    steel.block(-1.3,7,120,8,.64,54,'alloy')
    lights.block(2.7,6.9,120,.16,.29,53,'amber')
    for i, bay in enumerate([100,110,120,130,140]):
        glass.block(-5.1,-4,bay,.78,10.9,8,'hall'+str(i+3))
        for off in [-4,0,4]:
            steel.block(-4.75,-4,bay+off,.4,10.9,.22,'alloy')
        for side in [-1,1]:
            edge = bay+4+side*.06
            bar(steel,(-4.8,5.1,edge),(2,7,edge),.17,'alloy',(0,0,side))
            steel.block(-4.55,-2.75,bay+side*3.96,.64,3.1,.54,'frame')
            bar(steel,(-4.29,-.21,bay+side*3.96),(-4.29,7.04,bay+side*1.9),.29,'alloy')
            for edge in [-1,1]:
                z = bay+side*3.96+edge*.151
                q = bay+side*1.90+edge*.151
                steel.face([(-4.29,-.19,z),(-4.29,7.04,q),(-4.65,7.04,q),(-4.65,-.19,z)],
                           'frame',(0,0,edge))
        # The handles and sliding-door safety stripe follow the sloped plaza.
        level = [.14,-1.12,-1.29,-.02,1.11][i]
        panel(steel,-4.50,level+3.14,bay,7.97,.18,'alloy')
        panel(lights,-4.48,level+1.22,bay,7.92,.11,'white')
        for off in [-2,2]:
            panel(steel,-4.51,level-.67,bay+off,.1,3.82,'frame')
        panel(lights,-4.57,5.96,bay,7.56,.64,'blue' if i%2 else 'gold')
    # Name in both scripts on the front glazing. No commercial marks.
    # Cantilevered leading edge and diagonal braces over the name.
    steel.block(-.72,29.21,120,6.59,.56,41,'alloy')
    lights.block(2.54,29.18,120,.17,.11,40.64,'white')
    for z in [101,106,111,129,134,139]:
        for side in [-1,1]:
            edge = z+side*.085
            bar(steel,(-3.91,26.91,edge),(2.09,29.27,edge),.22,'alloy',(0,0,side))
        bar(steel,(-3.58,26.96,z),(-3.58,29.24,z+2.1),.16,'frame')
    # White letters on dark smoked glazing, as seen from the square.
    for i in range(6):
        panel(glass,-3.62,19.01,111.25+3.5*i,3.5,10.16,'hall0')
    letters('서울역',-3.49,25.56,120,15.84,5.14)
    letters('Seoul Station',-3.49,20.98,120,15.43,2.04)
    station_link()


def export():
    out = ROOT / 'public/models/heroes/seoul-station.glb'
    if '--' in sys.argv:
        out = Path(sys.argv[sys.argv.index('--')+1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory() as temp:
        path = Path(temp)
        images = textures(path)
        historic()
        modern()
        for group in (shell,steel,wall,glass,lights):
            print(group.label,sum(len(poly)-2 for poly in group.polygons))
            group.finish(images)
        raw = path/'station.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run([ROOT/'node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-km','-vpf','-vt','14','-vn','8'],check=True)


if __name__ == '__main__':
    export()
