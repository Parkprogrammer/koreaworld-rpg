"""Yeouido 63 Building, Seoul. MIT. See sky_63.md for evidence and estimates.
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_63.py
Requires gltfpack and Pillow.
"""
from pathlib import Path
import math
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, frame, direction, UV, UP

OUT = Path('public/models/heroes/63-building.glb')
TURN = .669
# A gold film mirrors the sky. The engine flattens every material called glass
# to a 4% dielectric, so the name says what the pane does instead.
GLASS = Layer('Gold mirror panes',.04,.84,1.22)
METAL = Layer('Champagne anodized fins',.32,.42)
STONE = Layer('Stone, louvres and machinery',.67,.09)
ENTRY = Layer('Vestibules and lighting',.28,.04,1.45)
rng = random.Random(1985)


def dye(rgb,k=1):
    return tuple(min(255,round(t*k)) for t in rgb)


def curtain_tiles(d):
    UV.update(glass=(0,0,432,840),office=(432,0,432,840))
    # The day tint is only the colour of the film. Sky, sun and horizon come
    # from the live reflection, broken by the tilt of each sheet.
    lamps = [(255,214,158),(222,233,250),(255,238,214),(255,192,110)]
    for row in range(60):
        y = row*14
        v = 1-row/59
        # Stretches of the same room share light, separated by unoccupied
        # bays. Keep long dark floors between busier ones. The top dining
        # band has its own amber downlights. Nothing runs per frame.
        run = 0
        occupied = rng.random() < .38
        busy = rng.choice([0,2,5,8,12,16]) if row>2 else [0,16,7][row]
        ribbon = row in (16,40)
        for col in range(36):
            x,a = col*12,col*12+432
            spread = rng.choice((.965,.985,1,1,1.01,1.025))
            tint = dye((255,190,100),spread)
            d.rectangle((x,y,x+11,y+13),fill=tint)
            # Opaque spandrel, a sill bead and dark gaskets between sheets.
            d.rectangle((x,y+10,x+11,y+13),fill=dye(tint,.955))
            d.line((x,y+9,x+11,y+9),fill=dye(tint,.80))
            d.line((x+1,y,x+1,y+13),fill=dye(tint,1.05))
            d.line((x,y,x,y+13),fill=dye(tint,.66 if col%9 else .42))
            d.line((x,y,x+11,y),fill=dye(tint,.72))
            # Unlit gold film is close to black at night. The sill and the
            # ceiling cove span each run, without a checkerboard of lamps.
            d.rectangle((a,y,a+11,y+13),fill='#040406')
            d.rectangle((a+1,y+2,a+11,y+12),fill=dye((17,15,16),.7+.4*v))
            if run==0:
                occupied = not occupied
                length = busy if occupied else 21-busy
                run = rng.randint(1+length//2,3+length)
                tone = rng.choice(lamps[:3]) if row>2 else lamps[3]
                k = rng.choice([.42,.64,.86,1])
            run -= 1
            if ribbon:
                tone,k = lamps[2],1
            if ribbon or (busy and occupied and (row!=1 or 4<=col<=31)):
                lit = k*rng.choice([.86,1,1,1])
                floor = rng.choice([6,7,8])
                d.rectangle((a+1,y+3,a+11,y+11),fill=dye(tone,.23*lit))
                d.line((a+2,y+2,a+10,y+2),fill=dye(tone,.39*lit))
                d.rectangle((a+1,y+3,a+11,y+floor),fill=dye(tone,.72*lit))
                d.line((a+1,y+4,a+11,y+4),fill=dye(tone,lit))
                d.line((a+3,y+5,a+9,y+5),fill=dye(tone,1.4*lit))
                d.line((a+2,y+10,a+11,y+10),fill=dye(tone,.37*lit))
                if rng.randrange(3)==0:
                    d.rectangle((a+4,y+7,a+8,y+9),fill='#2b2623')
                    d.line((a+6,y+9,a+6,y+10),fill='#2b2623')
                if col%3==1:
                    d.line((a+1,y+6,a+1,y+10),fill=dye(tone,.55*lit))
                if run%4==0:
                    d.line((a+10,y+4,a+10,y+10),fill=dye(tone,.31*lit))


def hardware_tiles(d):
    # Ribbed vertical service core and mechanical grilles on both ends.
    UV['core'] = 865,1,90,597
    for i in range(92):
        u = abs(i-46)
        c = '#292c3a' if u>31 else ('#855e44' if u>7 else '#42404b')
        if u in (4,21,24,32,43):
            c = '#e2c08d'
        d.line((864+i,0,864+i,599),fill=c)
    for i in range(60):
        d.line((878,10*i,940,10*i),fill='#51423e')
    UV['grille'] = 957,2,65,70
    for j in range(17):
        d.line((956,4*j,1023,4*j),fill='#8b7361')
        d.line((956,4*j+1,1023,4*j+1),fill='#191f28',width=3)
    UV['fans'] = 958,80,64,128
    d.rectangle((956,78,1023,210),fill='#bbb9b1')
    for y in (112,176):
        for radius,col in ((30,'#464956'),(26,'#999ca4'),(24,'#292b35')):
            d.ellipse((990-radius,y-radius,990+radius,y+radius),fill=col)
        for j in range(8):
            a=j*45
            d.pieslice((969,y-21,1011,y+21),a,a+24,fill='#5d606b')
        for radius in (6,11,16,21,28):
            d.ellipse((990-radius,y-radius,990+radius,y+radius),outline='#93949a')
        d.ellipse((984,y-6,996,y+6),fill='#b7b5af')
        for x in (962,1018):
            for h in (-27,27):
                d.rectangle((x-1,y+h-1,x+1,y+h+1),fill='#4c505b')
        d.line((958,y-31,1022,y-31),fill='#666876')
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


def entrance_tiles(im,d):
    # Brushed metal returns mirror the light of the inner vestibule.
    # The canopy cuts across the lower half of each full-height panel.
    for night in (0,1):
        y = 601 + 120*night
        UV['pierLit' if night else 'pier'] = 866,y+1,87,116
        for x in range(92):
            k = x/91
            for j in range(118):
                c = .68 + .15*math.sin(14*k) + .17*math.cos(6*k+j*.012)
                if x%23 < 2 or j in (17,40,58,85,114):
                    c *= .71
                if night:
                    c *= min(1,max(.13,(j-48)/29))*max(.18,1-k*k)
                d.point((864+x,y+j),fill=dye((147,106,71) if night else (183,192,199),c))
    # The main entrance spans two bays. A single perspective covers both,
    # with the ceiling, fluted piers and their reflection under one canopy.
    # The outer windows have their own cooler, more reflective treatment.
    for night in (0,1):
        x = 352*night
        UV['foyerLit' if night else 'foyer'] = x+2,846,236,176
        UV['sideLit' if night else 'side'] = x+242,846,108,176
        def tone(day,warm):
            return warm if night else day
        slate = tone('#304355','#231e24')
        wall = tone('#91a1aa','#b69777')
        silver = tone('#bbc9ce','#d3b494')
        trim = tone('#6f8294','#725647')
        glow = tone('#ecede0','#ffe7bd')
        pane = Image.new('RGB',(240,176),slate)
        g = ImageDraw.Draw(pane)
        for y in range(176):
            g.line((0,y,239,y),fill=dye(tone((102,134,152),(55,48,49)),1.2-y/180))
        # Vanishing point close to eye height. The bottom transom is real
        # geometry outside the glass. Keep it clear of the painted lights.
        g.rectangle((0,76,239,144),fill=wall)
        g.polygon([(0,76),(239,76),(169,114),(71,114)],fill=trim)
        for y in (77,88,99,107):
            w = 120-(y-76)*2
            g.line((120-w,y,120+w,y),fill=slate)
            g.line((122-w,y+1,118+w,y+1),fill=silver)
        for x0 in (8,38,76,104,136,164,202,232):
            x1 = 120+round((x0-120)*.34)
            g.line((x0,76,x1,114),fill=glow,width=2)
            g.line((x0+1,76,x1+1,114),fill=wall)
        g.rectangle((72,115,167,144),fill=slate)
        for i in range(6):
            u=74+i*16
            g.rectangle((u,117,u+12,142),fill=trim)
            g.rectangle((u,117,u+12,123),fill=wall)
            g.line((u,116,u+12,116),fill=glow,width=2)
        for u,w,y in ((30,17,88),(74,9,107),(166,9,107),(210,17,88)):
            g.rectangle((u-w//2,y,u+w//2,144),fill=slate)
            for j in range(-w//2+2,w//2):
                k = (j+w//2)/w
                g.line((u+j,y,u+j,144),fill=dye(tone((173,179,177),(177,149,118)),
                                                    .58+.8*math.exp(-((k-.43)/.23)**2)))
            g.line((u-w//2,144,u+w//2,144),fill=glow)
        reflected = pane.crop((0,90,240,145)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        reflected = Image.blend(reflected.resize((240,31)),Image.new('RGB',(240,31),trim),.53)
        pane.paste(reflected,(0,145))
        for u in range(-100,341,55):
            g.line((120+round((u-120)*.46),145,u,175),fill=trim)
        for i in range(8):
            u = 30*i
            g.line((u,0,u,75),fill=slate,width=2)
            g.line((u+2,0,u+2,75),fill=silver)
            g.rectangle((u+3,58,u+28,68),fill=trim)
            g.line((u+6,61,u+24,61),fill=wall)
        for y in (36,73):
            g.line((0,y,239,y),fill=slate,width=3)
            g.line((0,y+2,239,y+2),fill=silver)
        im.paste(pane,(x,846))
        x += 240
        d.rectangle((x,844,x+111,1023),fill=slate)
        for j in range(4):
            a=x+28*j
            d.rectangle((a+1,847,a+26,1019),fill=trim)
            d.rectangle((a+2,855,a+26,963),fill=slate)
            d.rectangle((a+2,957,a+26,978),fill=wall)
            d.line((a+2,901,a+26,901),fill=wall,width=2)
            d.line((a+2,937,a+26,937),fill=glow,width=2)
            d.line((a+2,941,a+26,941),fill=silver,width=1)
            d.line((a+3,960,a+3,998),fill=silver,width=2)
            d.line((a,951,a+27,951),fill=slate,width=2)
            d.line((a,1007,a+27,1007),fill=slate,width=2)
    # A little bounced light on the polished treads, strongest under the
    # lintel. UV1 covers the full flight once, without any dynamic lamps.
    UV['paving'] = 958,216,63,14
    UV['riser'] = 958,233,63,15
    UV['spill'] = 958,252,63,32
    for y in range(32):
        stone = '#aaa69e' if y<12 else '#cdc7b8' if y<16 else '#a29e93'
        d.line((958,216+y,1021,216+y),fill=stone)
        for i in range(64):
            k = (1-.78*y/31)*(.42+.58*math.sin(math.pi*i/63))
            d.point((958+i,252+y),fill=dye((135,102,74),k))
        for x in range(958,1022,8):
            d.point((x,216+y),fill='#666263')


def roof_tiles(d):
    # The roof uses the footprint in plan, six texels per metre. Bake
    # contact falloff under the fan boxes, trunking and aerial feet.
    UV['roof'] = 708,846,312,132
    d.rectangle((704,844,1023,981),fill='#949192')
    for x in range(708,1020,12):
        for y in range(846,978,12):
            b = rng.randrange(-4,5)
            d.rectangle((x+1,y+1,x+11,y+11),fill=(154+b,153+b,157+b))
    for p in (0,1,2,3):
        shade = ['#939194','#81818a','#62626b','#444551'][p]
        d.rectangle((974+p,897+p,1006-p,927-p),fill=shade)
        for side in (-1,1):
            y = 912-36*side
            for j in range(-2,3):
                x = 864+j*48
                d.rectangle((x-16+p,y-10+p,x+16-p,y+10-p),fill=shade)
            y += 10*side
            d.rectangle((755+p,y-5+p,973-p,y+5-p),fill=shade)
    for y in (845,976):
        d.rectangle((707,y,1020,y+2),fill='#555765')
    for x in (709,1017):
        d.rectangle((x,846,x+2,977),fill='#555765')
    UV['dome'] = 707,986,314,34
    d.rectangle((704,983,1023,1023),fill='#101420')
    for x in range(706,1010,20):
        d.rectangle((x,988,x+17,1018),fill='#433432')
        d.rectangle((x,992,x+17,997),fill='#c5986e')
        d.line((x+3,995,x+12,995),fill='#ffe49f')
        d.line((x,1010,x+17,1010),fill='#805539')


def atlas():
    """One 1024 PNG. 36 bays x 60 storeys, with a second UV for night."""
    im = Image.new('RGB',(1024,1024),'#423e40')
    d = ImageDraw.Draw(im)
    curtain_tiles(d)
    hardware_tiles(d)
    entrance_tiles(im,d)
    roof_tiles(d)
    # Retain small warning lights and the smooth warm stair falloff when
    # compressing the sheet to an indexed PNG. No additional GPU texture.
    palette = im.quantize(223,dither=Image.Dither.NONE)
    colors = palette.getpalette()[:223*3] + [255,59,35]
    for i in range(32):
        colors.extend(dye((135,102,74),i/31))
    palette.putpalette(colors)
    return im.quantize(palette=palette,dither=Image.Dither.NONE)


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
            return (u+d*t*.083,y,s*(depth(y)+.122-d*.22))
        METAL.panel([edge(base,0),edge(base,1),edge(top,1),edge(top,0)],(t,0,s),col)


def main_glazing():
    # Split the glass, side grilles and observation slot along their real
    # edges. Stacked planes flicker at the river viewing distance.
    service = (80,84,152,156)
    levels = {8+i*16 for i in range(15)} | {236,238.25,249.2}
    levels = sorted(levels | set(service) | {y+2 for y in service})
    for s in (-1,1):
        def curtain(a,b,y,h):
            points = [(a*s,y,s*depth(y)),(b*s,y,s*depth(y)),
                      (b*s,h,s*depth(h)),(a*s,h,s*depth(h))]
            u,r = .5+a/52,.5+b/52
            v,w = (y-8)/240,min(1,(h-8)/240)
            GLASS.panel(points,(0,0,s),'glass',rect(u,r,v,w),'office',
                        rect(u,r,v,w) if s>0 else rect(1-u,1-r,v,w))

        for y,h in zip(levels,levels[1:]):
            if y<232:
                curtain(-26,26,y,h)
            # The ends curve away from a deep upright bronze spine.
            for t in (-1,1):
                def section(k):
                    return [(s*26,k,t*2.18),(s*26,k,t*depth(k))]
                pts = section(y)+section(h)[::-1]
                if y in service or y==236:
                    STONE.panel(pts,(s,0,0),'slate' if y==236 else 'grille')
                    continue
                start = (.0 if s>0 else .5)+(.25 if t>0 else .0)
                finish = start+8/36
                v,w = (y-8)/240,min(1,(h-8)/240)
                GLASS.panel(pts,(s,0,0),'glass',rect(start,finish,v,w),'office',
                            rect(1-start,1-finish,v,w))

        for y,h in ((232,236),(238.25,241),(243,249.2)):
            curtain(-26,26,y,h)
        curtain(-26,-20.5,241,243)
        curtain(20.5,26,241,243)
        p = frame(0,s*11,0 if s>0 else math.pi)
        face(METAL,p,-26,26,236,2.25,0,'slate')
        face(ENTRY,p,-20.5,20.5,241,2,-.24,'dome')
        for t in (-1,1):
            x = t*20.5
            y = 242-t
            METAL.panel([p(-20.5,y),p(20.5,y),p(20.5,y,-.24),p(-20.5,y,-.24)],
                        (0,t,0),'dark')
            METAL.panel([p(x,241),p(x,243),p(x,243,-.24),p(x,241,-.24)],
                        (-t*s,0,0),'dark')

        p = frame(26*s,0,math.pi*.5*s)
        # Two deep jambs leave the service core set back between the two
        # ranks of windows. Fold both edges back so it reads in silhouette.
        face(STONE,p,-2.18,2.18,8,241.2,0,'core')
        for t in (-1,1):
            for a,b,u,v,key in ((1.21,1.48,0,.74,'slate'),(1.48,1.68,.74,.82,'gold'),
                                (1.68,2.1,.82,.7,'copper'),(2.1,2.18,.7,0,'frame')):
                METAL.panel([p(t*a,8,u),p(t*b,8,v),p(t*b,249.2,v),p(t*a,249.2,u)],
                            direction(p),key)
            face(METAL,p,t*.69-.075,t*.69+.075,8,241.2,.049,'silver')
            # Small red markers sit on the outer corners in the night
            # views at five elevations.
            for y in (30,75,120,165,210):
                z = t*depth(y)
                ENTRY.panel([(s*26.01,y,z-t*.22),(s*25.79,y,z+t*.16),
                             (s*25.79,y+.28,z+t*.16),(s*26.01,y+.28,z-t*.22)],
                            (s,0,t),'lamp')

    # The renderer excludes emissive glazing from shadow maps. Keep the
    # opaque shell inward facing so the depth buffer sees the opposite
    # wall instead of a second, nearly coplanar surface behind the glass.
    # A 32 m chord near the base and a 48 m chord above y=136 each
    # deviate from the profile by under 8 cm. The shell stays inside the
    # glass and the ribs reach through it without gaps.
    shell = [8,40,72,104,136,184,232,249.2]
    for y,h in zip(shell,shell[1:]):
        for s in (-1,1):
            if y<232:
                for u in (-25.9,-13,0,13,25.9):
                    vertical(s,u,y,h)
            def edge(k):
                return [(s*25.89,k,-depth(k)+.09),(s*25.89,k,depth(k)-.09)]
            STONE.panel(edge(y)+edge(h)[::-1],(-s,0,0),'black')
            def span(k):
                return [(-25.89,k,s*(depth(k)-.09)),(25.89,k,s*(depth(k)-.09))]
            STONE.panel(span(y)+span(h)[::-1],(0,0,-s),'black')


def street_gaskets():
    """Real joints on the first four floors, where the map's 12 cm texels
    would blur for someone standing at the door. They stand 14 cm proud so
    the depth buffer still separates them from the river side."""
    for s in (-1,1):
        for y,h in ((8,24),):
            def at(x,k,out=.14):
                f = (k-y)/(h-y)
                return (x,k,s*(depth(y)*(1-f)+depth(h)*f+out))
            for col in range(1,36):
                x = col*52/36-26
                w = .03 if col%9 else .06
                METAL.panel([at(x-w,y),at(x+w,y),at(x+w,h),at(x-w,h)],(0,0,s),'copper')
            for j in range(4):
                k = y+4*j
                METAL.panel([at(-25.9,k),at(25.9,k),at(25.9,k+.11),at(-25.9,k+.11)],(0,0,s),'copper')
                METAL.panel([at(-25.9,k+1.12),at(25.9,k+1.12),at(25.9,k+1.2),at(-25.9,k+1.2)],
                            (0,0,s),'copper')


def steps(s,count,first):
    """Two landings fitted to the local game terrain. Keep the original
    collision footprint, the forecourt on the east and the west passage."""
    p = frame(0,s*16.48,0 if s>0 else math.pi)
    for j in range(count):
        r = -.3*j
        top = first+.16*j
        low = top-.16 if j else -3
        back = r-.30 if j<count-1 else -2.43
        def span(h,z):
            return [p(-6.45,h,z),p(6.45,h,z)]
        ENTRY.panel(span(low,r)+span(top,r)[::-1],direction(p),'riser',lit='spill',
                    uv2=rect(0,1,j/(count+1),(j+1)/(count+1)))
        face(METAL,p,-6.43,6.43,top-.04,.032,r+.009,'copper')
        ENTRY.panel(span(top,r)+span(top,back)[::-1],UP,'paving',lit='spill',
                    uv2=rect(0,1,j/count,(j+1)/count))
        for t in (-1,1):
            x = t*6.45
            STONE.panel([p(x,low,r),p(x,top,r),p(x,top,-2.43),p(x,low,-2.43)],(t*s,0,0),'stone')
    if count<3:
        return
    for j in (0,count//2,count-1):
        r = -.15-.30*j
        y = first+.16*j
        face(METAL,p,-.042,.042,y,.98,r,'bronze')
        for t in (-1,1):
            METAL.panel([p(t*.042,y,r),p(t*.042,y,r-.08),p(t*.042,y+.98,r-.08),
                         p(t*.042,y+.98,r)],(t*s,0,0),'bronze')
    # Rails follow the nosing line up to the level landing.
    def rail(x,i,h):
        return p(x,first+.16*i+h,-.15-.3*i)
    n = count-1
    for u in (-.045,.045):
        METAL.panel([rail(u,0,.93),rail(u,n,.93),rail(u,n,1.03),rail(u,0,1.03)],
                    (1 if u>0 else -1,0,0),'gold')
    METAL.panel([rail(-.045,0,1.03),rail(-.045,n,1.03),rail(.045,n,1.03),rail(.045,0,1.03)],
                UP,'gold')


def lobby():
    # Both doorways are recessed into the base. Keep the side buildings,
    # the 2.5 m passage on the north-west and the existing corner awning.
    STONE.box(0,-6,0,53.94,6.35,28.02,'stone')
    for s in (-1,1):
        for t in (-1,1):
            STONE.box(16.71*t,-6,15.24*s,20.52,6.35,2.46,'stone')
        for p,n,step in [(frame(0,16.5*s,0 if s>0 else math.pi),9,3),
                         (frame(27*s,0,s*math.pi*.5),5,3.3)]:
            for j in range(-n,n):
                if n==9 and -2<=j<2:
                    continue
                a = 6.45 if n==9 and j==2 else j*step
                b = -6.45 if n==9 and j==-3 else (j+1)*step
                face(STONE,p,a,b,-6,6.35,0,'granite')
    steps(-1,2,.28)
    steps(1,8,-.08)
    STONE.box(0,.35,0,51.32,7.56,27.95,'black')
    METAL.box(0,7.65,0,52.2,.35,32.2,'bronze')
    for s in (-1,1):
        p = frame(0,s*15.4,0 if s>0 else math.pi)
        threshold = .44 if s<0 else 1.04
        inset = -1.26
        face(ENTRY,p,-6.45,6.45,threshold,7.73-threshold,inset,'foyer','foyerLit')
        face(METAL,p,-6.45,6.45,4.12,.18,inset+.08,'silver')
        for i in (-4,-3,-2,1,2,3):
            face(ENTRY,p,i*6.45,(i+1)*6.45,.35,7.38,0,'side','sideLit')
            face(METAL,p,i*6.45,(i+1)*6.45,4.12,.18,.08,'copper')
        for i in range(-8,9):
            x = i*3.225
            z = inset+.12 if abs(i)<2 else .11
            for t,col in ((-1,'bronze'),(1,'gold')):
                METAL.panel([p(x,.35,z+.12),p(x+t*.1,.35,z-.12),
                             p(x+t*.1,7.65,z-.12),p(x,7.65,z+.12)],direction(p),col)
        for t in (-1,1):
            # The inner face of each reveal catches the hall. Backs,
            # tops and feet are concealed by the glass, lintel and slab.
            face(METAL,p,6.45*t-.16,6.45*t+.16,.35,7.3,.255,'silver')
            for sign in (-1,1):
                x = (6.45+sign*.16)*t
                wall = [p(x,.35,inset-.055),p(x,.35,.255),p(x,7.65,.255),p(x,7.65,inset-.055)]
                if sign<0:
                    ENTRY.panel(wall,(-t*s,0,0),'pier',lit='pierLit')
                else:
                    METAL.panel(wall,(t*s,0,0),'silver')
            # Brushed piers with a bright chamfer and a deep central slot.
            for u,col in ((6.24,'silver'),(6.32,'bronze'),(6.4,'gold')):
                x = t*u
                face(METAL,p,x-.04,x+.04,.35,7.27,.31,col)
            post = t*5.91
            foot = .24 if s<0 else -.11
            METAL.box(post,foot,.37,.25,4.64-foot,.26,'steel',p)
            face(METAL,p,post-.106,post+.106,foot,4.27-foot,.51,'silver')
            face(METAL,p,post-.076,post+.076,foot,4.27-foot,.52,'frame')
            METAL.box(post,4.16,-.1,.35,.2,1.97,'gold',p)
            for x in (1.55,4.81):
                face(METAL,p,t*x-.06,t*x+.06,threshold,4.11-threshold,inset+.2,'bronze')
                METAL.box(t*x+.15,threshold+.82,inset+.34,.05,.74,.08,'gold',p)
        METAL.box(0,4.28,(1+inset)*.5,15.32,.5,1.07-inset,'steel',p)
        ENTRY.panel([p(-6.25,4.27,.975),p(6.25,4.27,.975),p(6.25,4.27,inset),p(-6.25,4.27,inset)],
                    (0,-1,0),'riser',lit='spill',uv2=rect(0,1,.04,.63))
        face(METAL,p,-7.68,7.68,4.31,.37,1.05,'frame')
        face(METAL,p,-7.69,7.69,4.685,.083,1.062,'silver')
        face(ENTRY,p,-7.47,7.47,4.325,.046,1.071,'lining')
        ENTRY.box(0,4.24,.62,14.56,.06,.12,'lining',p)
        ENTRY.panel([p(-5.9,4.24,-.75),p(5.9,4.24,-.75),p(5.9,4.24,-.66),p(-5.9,4.24,-.66)],
                    (0,-1,0),'lining')
        q = frame(s*25.8,0,s*math.pi*.5)
        for i in range(-3,3):
            face(ENTRY,q,i*5.13,(i+1)*5.13,.35,7.38,0,'side','sideLit')
            face(METAL,q,5.13*i-.10,5.13*i+.10,.35,7.38,.06,'copper')
        face(METAL,q,-15.4,15.4,4.12,.18,.11,'gold')


def roof():
    for s in (-1,1):
        face(METAL,frame(0,11.1*s,0 if s>0 else math.pi),-26.1,26.1,249.2,.4,0,'copper')
        face(METAL,frame(26.1*s,0,s*math.pi*.5),-11.1,11.1,249.2,.4,0,'copper')
    STONE.panel([(-26.1,249.6,-11.1),(26.1,249.6,-11.1),
                 (26.1,249.6,11.1),(-26.1,249.6,11.1)],UP,'roof')
    # Plant sits on the opaque roof. Map both fan guards onto each top
    # instead of stacking two additional planes above a sealed box.
    for s in (-1,1):
        # Roof edge rail silhouette visible above the elevated services.
        for p,half,n in ((frame(0,10.3*s,0 if s>0 else math.pi),25,12),
                         (frame(25*s,0,s*math.pi*.5),10.3,4)):
            for t in (-1,1):
                def rail(a,b,y,h):
                    METAL.panel([p(a,y,t*.024),p(b,y,t*.024),p(b,y+h,t*.024),p(a,y+h,t*.024)],
                                direction(p)*t,'steel')
                rail(-half,half,250.5,.08)
                rail(-half,half,250.08,.041)
                for j in range(n+1):
                    x = -half+2*half*j/n
                    rail(x-.032,x+.032,249.6,.9)
        METAL.box(0,249.6,s*4.38,35,.4,.58,'steel')
        for j in range(-2,3):
            x,z = 8*j,6*s
            for t in (-1,1):
                face(STONE,frame(x,z+t,0 if t>0 else math.pi),-2,2,249.6,1.1,0,'grille')
                face(STONE,frame(x+t*2,z,t*math.pi/2),-1,1,249.6,1.1,0,'duct')
            STONE.panel([(x-2,250.7,z-1),(x-2,250.7,z+1),
                         (x+2,250.7,z+1),(x+2,250.7,z-1)],UP,'fans')

    # Four open faces of the mast. The last sections taper to a whip.
    for i in range(8):
        y,h = 249.6+2.7*i,2.7
        r = 1.4-i*.15
        color = 'red' if i%2 else 'white'
        for j in range(4):
            p = frame(21,0,math.pi*j/2)
            def node(u,v):
                a = r-.15*v
                return p(u*a,y+h*v,a)
            for t in (-1,1):
                METAL.panel([node(t,0),node(t*.83,0),node(t*.83,1),node(t,1)],direction(p),color)
                METAL.panel([node(t*.83,.03),node(t*.63,.03),node(-t*.83,.97),node(-t*.63,.97)],
                            direction(p),color)
            face(METAL,p,-r,r,y,.12,r+.01,color)
        if i in (1,3,5):
            METAL.box(21,y-.11,0,2.65*r,.18,2.65*r,'steel')
    METAL.box(21,271.2,0,.23,2.4,.23,'dark')
    ENTRY.box(21,273.6,0,.4,.4,.4,'lamp')


def tilt(mat,folder):
    """A half-size normal map over the curtain tiles, one tilt per sheet.

    Sheets sit about half a degree off plumb and bow slightly, which breaks
    clouds and the horizon from pane to pane. The amounts are estimates.
    """
    noise = random.Random(63)
    im = Image.new('RGB',(512,512),(128,128,255))
    p = im.load()
    for row in range(60):
        for col in range(36):
            a,b = noise.gauss(0,.007),noise.gauss(0,.007)
            for j in range(7):
                for i in range(6):
                    x,y = a+(i-2.5)*.002,b-(j-3)*.0013
                    p[col*6+i,row*7+j] = tuple(round(127.5+127.5*q) for q in (x,y,math.sqrt(1-x*x-y*y)))
    path = folder/'pane-tilt.png'
    im.save(path,optimize=True)
    nodes,links = mat.node_tree.nodes,mat.node_tree.links
    tex,bump = nodes.new('ShaderNodeTexImage'),nodes.new('ShaderNodeNormalMap')
    tex.image = bpy.data.images.load(str(path))
    tex.image.colorspace_settings.name = 'Non-Color'
    links.new(tex.outputs['Color'],bump.inputs['Color'])
    links.new(bump.outputs['Normal'],nodes['Principled BSDF'].inputs['Normal'])


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        tex = Path(tmp)/'coated-glass.png'
        atlas().save(tex,optimize=True)
        image = bpy.data.images.load(str(tex))
        lobby()
        main_glazing()
        street_gaskets()
        roof()
        for layer in (METAL,STONE,GLASS,ENTRY):
            print(layer.name,len(layer.faces)*2,'triangles')
            layer.build(image)
        tilt(bpy.data.materials[GLASS.name],Path(tmp))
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
