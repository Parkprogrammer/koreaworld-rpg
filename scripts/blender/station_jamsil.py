"""Lotte World Tower, Jamsil. Original procedural shell, local X east, Y up, Z south.
Run with Blender 4.3 + Pillow and installed Node dependencies:
blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_jamsil.py

At 37.5125, 127.1025 the existing game envelope and collision are retained.
The existing 555 m silhouette is retained for near and far views. The Skyscraper
Center lists 555.7 m. The taper, cladding, lobby, crown framing, lights and seam
heading are visual estimates. The 120 upper glazing courses are a texture layout
and do not define the floor count.
The adjacent mall footprint is distinct from the tower. In particular the
unnamed polygon 63a5ee87 in data/gwanghwamun/overture-lotte-mall.json is not
treated as a verified floor plate or used to move the anchor.

Project and visual references (no external images embedded):
https://www.kpf.com/project/lotte-world-tower (seam, open wings and bridge,
photos 1769_1_000_N915, N803, N794, N273 and site plan N285)
https://www.skyscrapercenter.com/building/lotte-world-tower/88 (profile, glass)
https://commons.wikimedia.org/wiki/File:Seoul_Skyline_Night_2018.jpg
https://commons.wikimedia.org/wiki/File:Night_in_Songpagu.jpg
"""
import math
import random
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_ddp import Batch, beam, rgb, shade

OUT = ROOT / 'public/models/heroes/lotte-tower.glb'
SEAM = math.radians(23)
DECK = 498
BAYS = 40
LOBBY = 8.7


def atlas():
    """Two 1024 px maps. Upper 120 courses, then 64 px for doors and trim.

    Reuse one half-perimeter of glazing on each wing, reversed in azimuth.
    Architectural illumination is controlled by the existing time-of-day path.
    """
    day = Image.new('RGB', (1024, 1024), '#8095a3')
    night = Image.new('RGB', day.size, '#101929')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(123555)
    plant = {11, 21, 22, 26, 40, 41, 57, 58, 69, 70, 71, 76, 92, 93, 105, 106, 114}
    for level in range(120):
        y = (119-level)*8
        high = level/119
        office = level < 39
        lit = level in (1, 3, 15, 29, 44, 74, 101, 103, 112, 115, 119)
        # Longer contiguous lights in the offices than in the hotel suites.
        for bay in range(128):
            x = bay*8
            t = bay / 127
            if bay % (6 if office else 3) == 0 or bay == 0:
                bright = lit or rng.random() < (.32 if office else .17)
                lamp = rng.choice(((255,230,192), (220,243,255), (242,235,219),
                                   (177,220,255)) if office else
                                  ((241,199,141), (225,231,249), (193,221,253)))
            louvre = level in plant and (abs(t-.5) < .14 or abs(t-.223) < .04)
            steel = (190, 209, 218)
            k = .80 + high*.18 + .08*math.sin(19*t+high)
            sky = (.14*math.cos(14*t+high*.8) + .097*math.cos(37*t+high)
                   + .036*math.cos(8*t-high*3))
            k = k + sky + rng.uniform(-.035, .035)
            pane = rgb((62, 81, 96) if louvre else (122, 165, 190), k)
            d.rectangle((x, y, x+7, y+7), pane)
            if louvre:
                for j in (1,3,5):
                    d.line((x,y+j,x+7,y+j), '#354353')
            else:
                d.line((x, y+5, x+7, y+5), rgb(pane, .75))
                d.line((x, y+6, x+7, y+6), rgb(steel, .89*k))
                if bright:
                    f = rng.uniform(.53,.98)
                    n.rectangle((x+1, y+1, x+6, y+5), rgb(lamp, f))
                    n.line((x+1, y+1, x+6, y+1), rgb(lamp, 1.18*f))
                    if not office:
                        n.line((x+5, y+1, x+5, y+5), '#2c3646')
            d.line((x+1,y,x+1,y+7), rgb(pane, .62))
            d.line((x,y,x,y+7), steel)
            # Lacquered vertical fins. Wider intervals above mechanical floors.
            if bay % 2 == 0:
                d.line((x,y,x,y+7), '#edf3f7', 2)
                n.line((x,y,x,y+7), '#434964' if high > .88 else '#223045')
            if level in (0, 57, 74, 107, 112, 116, 119):
                n.line((x,y+7,x+7,y+7), '#829cb4')
    # A dedicated double-height lobby strip with recessed transoms, blinds,
    # warm interior shafts, reflected sky and a lower clear doorway.
    for bay in range(16):
        x = 64*bay
        scale = rng.uniform(.72,1)
        for j in range(64):
            k = .39 + (1-j/64)*.58 + .148*math.sin(j/4.7)
            d.line((x,960+j,x+63,960+j), rgb((78,129,164), k*scale))
            n.line((x,960+j,x+63,960+j), rgb((237,189,113), (.26+.55*k)*scale))
        for t in (3, 14, 24, 34, 52):
            d.rectangle((x+t, 982, x+t+2, 1023), '#3d5361')
            n.rectangle((x+t, 982, x+t+2, 1023), '#453f39')
        for j in (962,981,1003):
            d.line((x,j,x+63,j), '#a4b5bd')
            n.line((x,j,x+63,j), '#ffdea0')
        for t in (0, 16, 32, 48):
            d.line((x+t,960,x+t,1023), '#9eb0bd', 2)
            n.line((x+t,960,x+t,1023), '#2e3845', 2)
    # Reserve two bays for the glazed door pairs and their opaque kickplates.
    for u in (896,960):
        d.rectangle((u,960,u+63,1023),'#3c566a')
        n.rectangle((u,960,u+63,1023),'#674d38')
        for j in (0,31,61):
            d.rectangle((u+j,960,u+j+2,1023),'#a5b5c6')
            n.rectangle((u+j,960,u+j+2,1023),'#181b24')
        for j in (961,977,1018):
            d.line((u,j,u+63,j),'#788da1',2)
            n.line((u,j,u+63,j),'#efbc7d',2)
        for j in (969,971):
            n.line((u+9,j,u+54,j),'#efcc98',1)
        d.rectangle((u,993,u+63,997),'#849aa3')
        n.rectangle((u,993,u+63,997),'#b99569')
        d.rectangle((u,1019,u+63,1023),'#4d595e')
        n.rectangle((u,1019,u+63,1023),'#262c35')
    # Quantize only the generated textures. Keep geometry precision and use
    # indexed PNGs so the long, repetitive glazed surface compresses well.
    return day.quantize(96), night.quantize(128)


def rotate(x, y, z):
    c, s = math.cos(SEAM), math.sin(SEAM)
    return Vector((x*c-z*s,y,x*s+z*c))


def surface(u, y, wing, offset=0):
    """One half of a continuous convex glass envelope, seam to seam.

    A rounded square at the pavement flows into a circular upper floor.
    The angle parameter follows the same seam all the way up the tower.
    """
    h = max(0, (y-LOBBY)/(555-LOBBY))
    radius = 35.63 - 24.8*h**1.87
    power = 2 + 7.6*(1-h)**3.9
    half_slot = 1.42 + 1.97*h*h + 1.44*max(0, (y-DECK)/(555-DECK))
    angle = math.asin(half_slot/radius)
    a = angle + u*(math.pi-2*angle)
    # Start at the eastern notch and follow the south elevation clockwise.
    dx = math.cos(a + SEAM)
    dz = math.sin(a + SEAM)
    r = radius / (abs(dx)**power + abs(dz)**power)**(1/power)
    return Vector((wing*dx*(r+offset), y, wing*dz*(r+offset)))


WHITE = (.762,.824,.857)
SILVER = (.418,.506,.563)
DARK = (.079,.103,.147)
STEEL = (.214,.266,.314)


def strip(batch, rows, color):
    for p, q in zip(rows, rows[1:]):
        batch.quad((p[0],p[1],q[1],q[0]), color)


def shaft(shell, metal, lights):
    # Coarser tessellation on near-straight sections, denser on the shoulder.
    levels = [0, 3, 8, 14, 21, 29, 37, 45, 53, 61, 69, 76, 83, 90, 97, 104, 110, 115, 120]
    heights = [LOBBY + (DECK-LOBBY)*f/120 for f in levels]
    for w in (1,-1):
        rows = []
        for h, level in zip(heights,levels):
            row = []
            for i in range(BAYS+1):
                u = 1 - i/BAYS
                k = (.67 if i in (0,BAYS) else 1) * (.78 if not level else 1)
                row.append((surface(u,h,w), shade(k)))
            rows.append(((64+level*8)/1024, row))
        shell.grid(rows, 1, False)
        # Projecting paired white lacquer fins stand out at grazing angles.
        # Fine mullions and louvres between them stay in the maps.
        for i in range(BAYS+1):
            u = i/BAYS
            edge = i in (0,BAYS)
            pair = i in (1, BAYS-1)
            width = .43 if edge else .24 if pair else .111
            if i % 2 and not pair:
                continue
            layers = [[],[],[]]
            for y in heights:
                h = y/555
                du = width/(111-61*h)
                tip = .52 if edge else .387 if pair else .21
                a = surface(u-du,y,w,tip)
                b = surface(u+du,y,w,tip)
                layers[0].append((surface(u-du,y,w,-.04),a))
                layers[1].append((a,b))
                layers[2].append((b,surface(u+du,y,w,-.04)))
            strip(metal,layers[0],SILVER)
            strip(lights if edge else metal, layers[1], WHITE)
            strip(metal,layers[2],STEEL)
        # A sparse opaque core inside the tower casts its shadow. The runtime
        # excludes all luminous meshes (including the glass) from shadow maps.
        for i in range(0,BAYS,4):
            u,v = i/BAYS,(i+4)/BAYS
            for a,b in zip(heights[::3], heights[3::3]):
                metal.quad([surface(u,a,w,-1.6), surface(v,a,w,-1.6),
                            surface(v,b,w,-1.6), surface(u,b,w,-1.6)],DARK)
        # Recessed service joint. The black backing and returns are distinct
        # surfaces so that the seam remains legible from the river.
        def notch(y, inset):
            a,b = surface(0,y,w),surface(1,y,-w)
            return (a.lerp(b,inset), b.lerp(a,inset))
        for y0,y1 in zip(heights,heights[1:]):
            a,b = notch(y0,0)
            d,c = notch(y1,0)
            def recess(p):
                return p - rotate(w*1.1,0,0)
            l,r,q,t = [recess(v) for v in (a,b,c,d)]
            for row, color in [((l,r,q,t),DARK), ((a,l,t,d),STEEL), ((b,r,q,c),STEEL)]:
                metal.quad(row,color)
        for y in range(12,497,8):
            a,b = notch(y,.012)
            offset = rotate(-.6*w,0,0)
            up = Vector((0,.483,0))
            metal.quad([a+offset,b+offset,b+offset+up,a+offset+up],SILVER)
    # Close the occupied floor under the open crown.
    for i in range(BAYS//2):
        a,b = i/BAYS,(i+1)/BAYS
        for w in (1,-1):
            metal.quad([surface(a,DECK,w),surface(b,DECK,w),
                        surface(1-b,DECK,-w),surface(1-a,DECK,-w)],STEEL)


def crown(metal, lights):
    # Two open crescents. The fins do not meet over the bridge. The glazing
    # stops at the roof deck, so the gaps are visible against the real sky.
    count = 18
    for w in (1,-1):
        def petal(i,y,depth=0):
            return surface(i/count,y,w,depth)
        for i in range(count+1):
            edge = i in (0,count)
            top = 554.72 - 2.09*math.sin(math.pi*i/count)**2
            levels = [DECK, 516, 534, top]
            for a,b in zip(levels,levels[1:]):
                p,q = petal(i,a),petal(i,b)
                thickness = .75 if edge else .362
                beam(metal,p,q,thickness,thickness,WHITE)
                # The illuminated leading edge is an inset strip, leaving
                # the sides of each fin dark when viewed across the skyline.
                du = .264 if edge else .118
                depth = .586 if edge else .265
                lights.quad([petal(i-du,a,depth),petal(i+du,a,depth),
                             petal(i+du,b,depth),petal(i-du,b,depth)], WHITE)
            if edge:
                beam(metal,petal(i,DECK,-1.71),petal(i,top,-1.71),.524,.602,SILVER)
                beam(lights,petal(i,554.73),petal(i,555),.4,.4,(1,.014,.009))
        for j, y in enumerate((500,508,516,525,534,543,551)):
            # Horizontal girts behind the outer fins. Trussed sides and two
            # open maintenance decks, all sharing the metal mesh.
            for i in range(count):
                a,b = petal(i,y,-.28),petal(i+1,y,-.28)
                if j in (2,5):
                    metal.quad([a,b,petal(i+1,y,-2.1),petal(i,y,-2.1)],STEEL)
                metal.quad([a,b,b+Vector((0,.37,0)),a+Vector((0,.37,0))],SILVER)
            for i in range(0,count,3):
                p,q = petal(i,y,-1.2),petal(i+3,y,-1.2)
                if j < 6:
                    if (i//3 + j)%2:
                        p = petal(i,y+8,-1.2)
                    else:
                        q = petal(i+3,y+8,-1.2)
                    beam(metal,p,q,.23,.225,SILVER)
            a,b = petal(0,y,-1.78),petal(count,y,-1.78)
            beam(metal,a,b,.39,.34,STEEL)
        # A pair of rectangular lift frames and diagonal braces below the
        # footbridge. Narrow at the top to respect the taper of the crown.
        for i in (2,6,12,16):
            beam(metal,petal(i,DECK,-2.17),petal(i,551,-2.17),.38,.53,STEEL)
        for y in (501,516,530,541.2,550):
            def corner(x, z):
                return rotate(x*w, y, z*w)
            metal.quad([corner(-5,4),corner(5,4),corner(5,7),corner(-5,7)],STEEL)
            beam(metal,corner(-5,4),corner(5,4),.36,.36,SILVER)
    # Shallow catenary and two handrails. No solid luminous core.
    def walk(x,t,h):
        return rotate(x,540.78 + .42*t*t + h, 4.19*t)
    for i in range(10):
        u,v = i/5-1,(i+1)/5-1
        metal.quad([walk(-.79,u,0),walk(.79,u,0),walk(.79,v,0),walk(-.79,v,0)],DARK)
        for d in (-.76,.76):
            beam(metal,walk(d,u,0),walk(d,u,1.26),.053,.053,SILVER)
            beam(metal,walk(d,u,1.26),walk(d,v,1.26),.056,.056,WHITE)
            beam(lights,walk(d,u,0),walk(d,v,0),.103,.103,(.89,.76,.59))


def podium(glass, metal, lights):
    # Low sill reaches below the DEM on all four tiles, including the interval
    # before live terrain replaces the coarser landmark height.
    for w in (1,-1):
        for i in range(BAYS):
            u,v = i/BAYS,(i+1)/BAYS
            p,q = surface(u,LOBBY,w),surface(v,LOBBY,w)
            a,b = surface(u,LOBBY,w,-.19),surface(v,LOBBY,w,-.19)
            def low(p,y):
                return Vector((p.x,y,p.z))
            metal.quad([low(a,-9), low(b,-9),low(b,-1.34),low(a,-1.34)],SILVER)
            glass.panel([low(b,-1.34),low(a,-1.34),a,b], (i%14)/16,(i%14+1)/16,.001,.061)
            metal.quad([a,b,q,p],DARK)
            beam(metal,p,q,.295,.33,WHITE)
            beam(metal,low(p,-1.36),p,.174,.27,SILVER)
            beam(metal,low(p,3.99),low(q,3.99),.106,.14,STEEL)
            beam(lights,low(p,8.39),low(q,8.39),.096,.127,(.99,.805,.572))
        a,b = surface(0,LOBBY,w),surface(1,LOBBY,-w)
        metal.quad([a,b,low(b,-9),low(a,-9)],STEEL)
    # Facing Seokchon Lake and the station. Vertical supports remain behind
    # the collision edge. Only the cantilever and its soffit extend past it.
    for w in (1,-1):
        def point(x,y,z):
            return Vector((x*w, y, z*w))
        # The plaza falls toward the lake. Take door hardware down with it.
        step = -.91 if w == 1 else -.12
        for i in range(-4,4):
            a,b = 1.54*i,1.54*(i+1)
            p,q = point(a,step,35.72),point(b,step,35.72)
            vertical = Vector((0,3.31,0))
            glass.panel([p,q,q+vertical,p+vertical],.876,.999,.001,.059)
            metal.quad([point(a,-1.58,35.72),point(b,-1.58,35.72),q,p],STEEL)
            beam(metal,p,p+vertical,.082,.18,WHITE)
            beam(metal,p+vertical,q+vertical,.114,.16,SILVER)
            pos = a+.183 if i%2 == 0 else b-.183
            beam(metal,point(pos,step+.74,35.89),point(pos,step+1.6,35.89),.059,.056,WHITE)
            beam(lights,p+vertical,q+vertical,.064,.263,(.94,.77,.45))
        beam(metal,q,q+vertical,.082,.18,WHITE)
        for i in (-5,-2.5,0,2.5,5):
            beam(metal,point(i,step+3.34,35.74),point(i,5.26,35.74),.122,.174,DARK)
        for side in (-1,1):
            for x in (6.35, 11.25):
                foot = point(side*x,-1.58,35.54)
                beam(metal,foot,point(side*x,5.7,35.54),.55,.43,WHITE)
            a,b = sorted((side*6.24,side*11.23))
            glass.panel([point(a,step,35.63),point(b,step,35.63),
                         point(b,5.3,35.63),point(a,5.3,35.63)],0,.074,.001,.061)
            # Bronze reveals around the two vestibules.
            for i in range(7,11):
                x = side*i
                beam(metal,point(x,step,35.78),point(x,5,35.78),.097,.163,(.42,.337,.228))
        def soffit(i,z,h):
            return point(i, h + 5.12 - .0026*i*i, z - .0045*i*i)
        for i in range(-14,14,2):
            a,b,c,d = [soffit(x,z,h) for x,z,h in ((i,35,0),(i+2,35,0),(i+2,39,0),(i,39,0))]
            metal.quad([a,b,c,d],(.56,.497,.396))
            up = Vector((0,.416,0))
            metal.quad([a+up,b+up,c+up,d+up],SILVER)
            metal.quad([d,c,c+up,d+up],WHITE)
            beam(metal,a,d,.13,.14,STEEL)
            beam(lights,d,c,.135,.142,(1,.846,.596))
            beam(lights,soffit(i+.34,37,-.086),soffit(i+1.68,37,-.086),.158,.15,(1,.746,.455))
            if i == -14:
                metal.quad([a,d,d+up,a+up],SILVER)
            if i == 12:
                metal.quad([b,c,c+up,b+up],SILVER)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell = Batch('Jamsil_Glass', .267, .3)
    metal = Batch('Jamsil_Structure', .318, .39)
    lights = Batch('Jamsil_Crown', .32, .305)
    shaft(shell,metal,lights)
    crown(metal,lights)
    podium(shell,metal,lights)
    with tempfile.TemporaryDirectory() as folder:
        temp = Path(folder)
        shell.emit(temp,atlas(),1.45)
        metal.emit(temp)
        # glTF does not multiply emissiveFactor by vertex color. Different
        # UV swatches keep the red warning lights and warm lobby distinct
        # from the cool strips on the crown without an extra draw call.
        daylight = Image.new('RGB', (32,4), 'white')
        emission = Image.new('RGB', daylight.size)
        colors = ((153,181,213), (192,199,253), (255,207,147), (255,19,10))
        for i, color in enumerate(colors):
            emission.paste(color, (i*8,0,(i+1)*8,4))
        for face in lights.faces:
            for v in face:
                r,g,b,_ = lights.colors[v]
                k = 3 if g < .1 else 2 if r > b else 1 if lights.vertices[v][2] >= DECK else 0
                lights.uvs.append(((k+.5)/4,.5))
        lights.emit(temp,(daylight,emission),1.46)
        raw = temp / 'lotte-tower.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                                  export_animations=False, export_cameras=False, export_lights=False)
        subprocess.run(['node','scripts/compress-heroes.mjs',raw],cwd=ROOT,check=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_bytes(raw.read_bytes())
        print('Lotte World Tower',OUT.stat().st_size,'bytes')


if __name__ == '__main__':
    main()
