"""Sejong Grand Theater, Jongno-gu. One atlas shared by four static draws.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_sejong.py
node scripts/compress-heroes.mjs public/models/heroes/sejong-center.glb
Requires Pillow. Optional -- path/to/working.glb. Refresh the asset watermark
after compression. East (+X) faces the square. +Z points south.

Reference views only, no photographs, text or public artwork are embedded.
https://www.sejongpac.or.kr/portal/main/contents.do?menuNo=200357
  The venue map locates six front columns, three north columns, the low
  front steps and the separate staircase between the performance halls.
https://www.sejongpac.or.kr/portal/main/contents.do?menuNo=200358
  The hall photo shows a bronze fret above a diamond grille, exposed ribs
  and clipped column shafts. The ribbon ornaments below
  are original abstract carvings, not copies of the sculptures.
https://commons.wikimedia.org/?curid=147625980
  Seoul Institute, 2020. Northeast elevation, side slit windows and fly tower.
https://commons.wikimedia.org/?curid=158857666
  2024 aerial. Pitched roof and stage volume. Diffuse plaza light makes
  the stone shafts and the broad eave readable above the recessed lobby.
https://commons.wikimedia.org/?curid=165065778
  May 2025. South return of the front portico, tapered capitals, lattice
  screens and exposed eave ribs. The event projection is intentionally absent.

Use the existing 40.7 m DEM pivot, rotation 0.019 and all four collision
rectangles. Dimensions, back of house, materials and lighting are estimated.
"""
import math
from pathlib import Path
import random
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UV, direction, frame

OUT = Path(__file__).resolve().parents[2] / 'public/models/heroes/sejong-center.glb'
STONE = Layer('Granite and limestone', .74, .025)
METAL = Layer('Bronze eaves and doors', .39, .42)
LOBBY = Layer('Lobby and grille glow', .30, .15, .92)
WASH = Layer('Stone wash glow', .71, .03, .70)
LAYERS = (STONE, METAL, LOBBY, WASH)
UP = (0, 1, 0)
EAST = frame(0, .74, math.pi / 2)
GROUND = -3.8
DECK = 1.08
BAY = 7.38
PI = math.pi


def tone(rgb, gain):
    return tuple(round(max(0, min(255, c * gain))) for c in rgb)


def paint():
    """Procedural day and emission cells. Reserve four texels at colour edges."""
    rng = random.Random(1978)
    tex = Image.new('RGB', (1024, 1024), '#302924')

    def tile(name, c, r, n, m, tint):
        x, y, w, h = c * 128, r * 128, n * 128, m * 128
        UV[name] = x + 4, y + 4, w - 8, h - 8
        blank = Image.new('RGB', (w, h), tint)
        return blank, ImageDraw.Draw(blank)

    def save(name, img):
        x, y, _, _ = UV[name]
        tex.paste(img, (x - 4, y - 4))

    for i, (key, tint) in enumerate([
            ('stone', (219, 212, 198)), ('quiet', (173, 164, 151)),
            ('paving', (168, 164, 159)), ('zinc', (91, 92, 90))]):
        img, d = tile(key, i * 2, 0, 2, 2, tone(tint, .58))
        columns, rows = ((5, 8), (4, 8), (8, 8), (5, 4))[i]
        for row in range(rows):
            for col in range(columns):
                x, y = col * 248 // columns + 4, row * 248 // rows + 4
                u, v = (col + 1) * 248 // columns + 3, (row + 1) * 248 // rows + 3
                k = rng.uniform(.965, 1.035)
                d.rectangle((x, y, u, v), tone(tint, k))
                d.line((x, v, u, v), tone(tint, .79))
                d.line((u, y, u, v), tone(tint, .82))
                d.line((x, y, u - 1, y), tone(tint, 1.09))
                for _ in range(7):
                    dx, dy = rng.randint(x + 2, u - 5), rng.randint(y + 1, v - 1)
                    d.line((dx, dy, dx + rng.randint(1, 4), dy), tone(tint, k * rng.uniform(.92, 1.07)))
        save(key, img)

    # Folded bronze grille in front of the upper glass. Recessed lattice is
    # drawn in UV space so night light only passes through the small openings.
    for k, x in [('screen', 0), ('screenNight', 2)]:
        dark = k == 'screenNight'
        img, d = tile(k, x, 2, 2, 2, '#211e1b')
        for y in range(256):
            t = y / 255
            d.line((0,y,255,y),tone((132,90,62) if dark else (67,71,76),
                                      .34+.34*t if dark else .9-.52*t))
        for i in range(18):
            # Two adjacent UV cells. A diagonal diamond on the mezzanine,
            # and right-angle bronze frets stacked over the upper lobby.
            y = 16*i-4
            for j in range(-1,6):
                a = 4 + 32*j + 16*(i%2)
                if a>164:
                    continue
                for path in (((-16,0),(0,-16),(16,0),(0,16),(-16,0)),
                             ((-10,0),(0,-10),(10,0),(0,10),(-5,5),(0,0),(3,3))):
                    line = [(a+u,y+v) for u,v in path]
                    d.line(line,'#261d14',5)
                    d.line(line,'#634a2a' if dark else '#c09e68',3)
                    d.line(line,'#9b7548' if dark else '#f5d09c',1)
            for x0 in range(166,275,16):
                for end in (-1,1):
                    line = [(x0,y),(x0+16*end,y+16)]
                    d.line(line,'#624621' if dark else '#483520',3)
                    d.line(line,'#bd965c' if dark else '#f3c782',2)
        UV[k] = x*128+4,260,148,240
        UV[k+'Low'] = x*128+172,260,80,240
        save(k, img)

    for k, x in [('glass', 4), ('foyer', 6)]:
        img, d = tile(k, x, 2, 2, 2, '#262630')
        night = k == 'foyer'
        for y in range(256):
            gain = .86 - .29 * y / 256
            if night:
                gain = .30 + .6 * math.sin(PI * y / 256)
            d.line((0, y, 255, y), tone((244, 176, 104) if night else (90, 116, 131), gain))
        for j in range(6):
            y = 38 + 5 * j + j**2
            d.rounded_rectangle((16+j*6,y,47+j*6,y+3), 1, '#fbe1ac' if night else '#a69c82')
            d.rounded_rectangle((193-j*4,y,213-j*4,y+3), 1, '#fce2b1' if night else '#a69c82')
        for x0 in (15, 91, 155, 221):
            d.rectangle((x0,104,x0+12,219), '#886441' if night else '#343b3d')
            d.line((x0,104,x0,218), '#b89565' if night else '#575d59', 2)
        for y in (105, 123, 219):
            d.line((0,y,255,y), '#523e2e' if night else '#282e34', 4)
        for j in range(16):
            d.line((128,135,j*28-66,254), '#896340' if night else '#2d343a', 1)
        if not night:
            d.polygon([(4,5),(144,5),(29,248),(4,248)], '#455661')
            d.polygon([(151,5),(162,5),(43,248),(34,248)], '#57646b')
        save(k, img)

    for i, (key, base) in enumerate([
            ('column',(220,214,205)), ('uplight',(222,200,172)),
            ('pylon',(215,207,195)), ('wash',(222,196,170))]):
        img, d = tile(key, i * 2, 4, 2, 2, base)
        if key == 'uplight':
            # The square faces the broad granite facets. The bevels catch less
            # light and the back of the shafts picks up the warmer lobby.
            for j, (slot, tint, gain) in enumerate([
                    ('uplight',base,1), ('bevel',(219,195,168),.82), ('bounce',(235,170,112),.65)]):
                x = j*85
                UV[slot] = 256+x+6,516,73,248
                for y in range(256):
                    t = y/255
                    q = .51 + .35*t**4 + .19*(1-t)**4
                    d.line((x,y,x+85,y),tone(tint,gain*q*(.9 if y%14 == 0 else 1)))
        elif key == 'wash':
            for y in range(256):
                v = (y-213)/179
                for x in range(256):
                    u = (x-128)/111
                    q = .33 + .17*(y/256)**2 + .23*math.exp(-1.4*(u*u+v*v))
                    img.putpixel((x,y),tone(base,round(q*88)/88))
        else:
            for y in range(256):
                t = y/255
                k = .85 - .29 * math.exp(-13*t) - .2 * math.exp(12*(t-1))
                d.line((0,y,255,y),tone(base,k))
            for y in range(14,252,14 if i == 0 else 17):
                d.line((0,y,255,y), tone(base,.64), 1)
            for x in range(26,255,35 if i == 0 else 26):
                d.line((x,0,x,255),tone(base,.72))
        save(key, img)

    for i, key in enumerate(('eave','fascia','slats','shade')):
        img, d = tile(key, i*2, 6, 2, 1, '#35312d')
        base = [(111,107,99),(142,138,131),(87,85,82),(80,70,59)][i]
        for y in range(128):
            d.line((0,y,255,y), tone(base,1.07-.22*y/128))
        for x in range(4,255,62 if i != 3 else 31):
            d.line((x,0,x,127),tone(base,.63))
        for y in range(4,127, [15,24,6,15][i]):
            d.line((0,y,255,y),tone(base,.5),2)
            d.line((0,y+1,255,y+1),tone(base,1.18),1)
        save(key, img)

    colors = dict(light='#e6ded0', sand='#b9afa1', cool='#877f76', riser='#787572',
                  dark='#352e29', frame='#55493b', bronze='#79654d', brass='#b48d57',
                  trim='#a4a09a', roof='#555450', tar='#36393a', lip='#767675',
                  led='#fff0d9', amber='#ffc676', dim='#9b734b', off='#171514',
                  edgeLight='#523d30', crestLight='#a18a6f', plate='#95764c', red='#783f30',
                  soffit='#413d3c', rim='#696666', lintel='#887869', foot='#856d54')
    d = ImageDraw.Draw(tex)
    for i, (name, value) in enumerate(colors.items()):
        x, y = i%12 * 64, 896 + (i//12) * 64
        d.rectangle((x,y,x+63,y+63),value)
        UV[name] = x+12,y+12,40,40

    # Shade the sloping underside with the dimmer half of the pier lighting.
    x,y,w,h = UV['wash']
    UV['recess'] = x,y,w,h//2

    # Two small light fields share the atlas. Keep the horizontal roof seams
    # and let the light from the seven door bays fade towards the square.
    UV['skyBounce'] = 772,900,120,120
    for y in range(128):
        t = y/127
        k = (.65 if (y-4)%15 < 2 else 1) * (.71+.29*t)
        d.line((768,896+y,895,896+y),tone((97,92,94),k))
    for i in range(7):
        y = 896 + i*18
        UV['spill'+str(i)] = 900,y+3,120,5
        UV['rise'+str(i)] = 900,y+12,120,4
        for x in range(128):
            u = (x-4)/120
            k = (.76+.24*math.sin(PI*7*u)**2)*(1-.35*i/6)
            d.line((896+x,y,896+x,y+9),tone((124,102,82),k))
            d.line((896+x,y+10,896+x,y+17),tone((77,70,66),k))
    return tex


def face(layer, p, a, b, lo, hi, z, key, night=None):
    layer.panel([p(a,lo,z), p(b,lo,z), p(b,hi,z), p(a,hi,z)], direction(p), key, lit=night)


def horizontal(layer, rect, y, key, bottom=False, night=None, uv2=None):
    a,b,c,d = rect
    layer.panel([(a,y,d),(b,y,d),(b,y,c),(a,y,c)], (0,-1 if bottom else 1,0),key,lit=night,uv2=uv2)


def band(layer, base, top, lo, hi, key, pieces=1):
    # Vertical and tapered wall runs. Split wide walls to keep joints in scale.
    def loop(rect, y):
        a,b,c,d = rect
        return [(a,y,d),(b,y,d),(b,y,c),(a,y,c)]
    low, high = loop(base,lo), loop(top,hi)
    for j, normal in enumerate(((0,0,1),(1,0,0),(0,0,-1),(-1,0,0))):
        a,b = low[j-1],low[j]
        u,v = high[j-1],high[j]
        n = max(1, round(math.dist(a,b)/pieces)) if pieces > 1 else 1
        def pt(p,q,i):
            return tuple(x+(y-x)*i/n for x,y in zip(p,q))
        # Each edge ends at j. The corresponding normal is one step earlier.
        side = (-normal[2],0,normal[0])
        for i in range(n):
            layer.panel([pt(a,b,i),pt(a,b,i+1),pt(u,v,i+1),pt(u,v,i)], side, key)


def portico():
    # The grand stair to the adjoining halls is outside this model. Keep
    # every tread of the low forecourt inside the existing X=54 collider.
    deck = (36.1,51.78,-37.86,39.32)
    band(STONE,deck,deck,GROUND,DECK,'quiet',8)
    for i in range(8):
        horizontal(STONE,(36.1,51.78,-37.86+i*9.6475,-37.86+(i+1)*9.6475),DECK,'paving')
    for i in range(7):
        x = 51.78+i*.308
        y = DECK - .18*i
        for j in range(6):
            a = -25.83+j*8.61
            u,v = j/6,(j+1)/6
            horizontal(WASH,(x,x+.308,.74+a,.74+a+8.61),y,'paving',
                       night='spill'+str(i),uv2=[(u,1),(u,0),(v,0),(v,1)])
        face(WASH,EAST,-25.83,25.83,GROUND if i==6 else y-.18,y,x+.308,'riser','rise'+str(i))
        face(WASH,EAST,-25.83,25.83,y-.033,y,x+.317,'light','spill'+str(i))
    for s in (-1,1):
        # Flank returns close the stair ends without blocking the approaches.
        STONE.box(s*31.74,GROUND,52.78,11.82,DECK-GROUND,2.08,'quiet',EAST)
        STONE.box(s*31.74,DECK-.03,52.78,11.84,.086,2.18,'sand',EAST)
        STONE.box(s*26.04,DECK,52.78,.42,.12,2.2,'cool',EAST)
        METAL.box(s*31.75,DECK,51.72,7.45,.055,.33,'dark',EAST)
        for u in (-2.6,0,2.6):
            LOBBY.box(s*31.75+u,DECK+.05,51.72,.92,.032,.24,'amber',EAST)


def col(x,z):
    """Broad clipped stone shafts flare through a bronze neck into the beam."""
    def ring(y,w,d):
        w,d = w*.84,d*.86
        a,b = .56*w,.56*d
        return [(x+i,y,z+j) for i,j in ((w,b),(a,d),(-a,d),(-w,b),(-w,-b),(-a,-d),(a,-d),(w,-b))]
    keys = [(DECK-.01,1.08,1.14,'cool'),(1.35,1.08,1.14,'sand'),(1.50,1.04,1.10,'light'),
            (1.57,1.04,1.10,'column'),(17.84,.93,.99,'light'),(17.97,.94,1.00,'brass'),
            (18.35,.94,1.00,'cool'),(18.72,1.03,1.06,'sand'),
            (19.50,1.84,1.85,'light'),(19.91,1.84,1.85,'sand')]
    for (a,w,d,key),(b,u,v,_) in zip(keys,keys[1:]):
        r,l = ring(a,w,d),ring(b,u,v)
        for i in range(8):
            points = [r[i-1],r[i],l[i],l[i-1]]
            n = (r[i][0]+r[i-1][0]-2*x,0,r[i][2]+r[i-1][2]-2*z)
            facing = (n[0] if x > 45 else n[2]*math.copysign(1,z)) / math.hypot(n[0],n[2])
            if key == 'column':
                light = 'uplight' if facing > .9 else 'bevel' if facing > .3 else 'bounce'
                WASH.panel(points,n,key,lit=light)
            elif facing > .3 and key != 'brass':
                WASH.panel(points,n,key,lit='foot' if a < 2 else 'lintel')
            else:
                (METAL if key=='brass' else STONE).panel(points,n,key)


def ornament(s):
    # Freehand stone ribbon relief. A rising current, a spiral and two fans.
    p = EAST
    def path(points, size, projection):
        for i in range(len(points)-1):
            def point(j, side, depth):
                u,y = points[j]
                l,r = points[max(0,j-1)],points[min(j+1,len(points)-1)]
                dx,dy = r[0]-l[0],r[1]-l[1]
                thick = size * (.10 + .90*math.sin(PI*j/(len(points)-1))) / math.hypot(dx,dy)
                return p(s*(31.62+.84*(u-side*dy*thick)),y+side*dx*thick,51.12+.49*projection*depth)
            for side,key in ((-1,'cool'),(1,'light')):
                WASH.panel([point(i,side,0),point(i+1,side,0),point(i+1,0,1),point(i,0,1)],
                           (1,0,0),key,lit='edgeLight' if side<0 else 'crestLight')
    def curve(pts,n):
        p0,p1,p2,p3 = pts
        return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3))
                for t in [i/n for i in range(n+1)]]
    wave = curve([(-3.8,11.1),(-1.8,6.1),(5.8,7.7),(3.3,15.2)],20)
    path(wave,.42,.28)
    path(curve([(-2.2,8.7),(5.9,4.5),(4.1,13.7),(.16,18.1)],19),.19,.22)
    path(curve([(-3.6,11.6),(1.7,10.8),(4,11.7),(.3,16.2)],19),.67,.32)
    for k in range(5):
        path(curve([(-1.54+k*.75,9.11+k*.17),(2.4,11.68),(-4.2+k*.8,13.7),(-3.8+k*.71,18.4+k*.22)],14),.29,.22)
    angles = [(-.6+1.72*i/25)*PI for i in range(26)]
    path([(-1.27+math.cos(t)*(1.62-i*.05),12.84+math.sin(t)*(1.30-i*.04)) for i,t in enumerate(angles)],.18,.16)


def pier(s):
    # The deep bases step back under each projecting end slab.
    def ring(out,half,y):
        return [EAST(u,y,v) for u,v in ((s*31.62-half,41.4),(s*31.62+half,41.4),
                (s*31.62+half,out),(s*31.62-half,out))]
    runs = [(DECK,49.45,5.19,'quiet'),(3.78,49.45,5.19,'sand'),
            (6.18,51.12,5.79,'light'),(6.40,51.12,5.79,'pylon'),(20.12,51.12,5.79,'stone')]
    for (lo,a,b,key),(hi,c,d,_) in zip(runs,runs[1:]):
        r,t = ring(a,b,lo),ring(c,d,hi)
        for i,n in enumerate(((0,0,1),(-1,0,0),(0,0,-1),(1,0,0))):
            points = [r[i-1],r[i],t[i],t[i-1]]
            if i == 3:
                lit = 'wash' if key == 'pylon' else 'recess' if key == 'sand' else 'soffit'
                WASH.panel(points,n,key,lit=lit)
            else:
                STONE.panel(points,n,key)
    METAL.box(s*31.62,DECK+.20,49.5,4.82,2.05,.12,'plate',EAST)
    for x in (-1.6,0,1.6):
        METAL.box(s*31.62+x,DECK+2.31,49.72,.058,.1,.56,'frame',EAST)
        LOBBY.box(s*31.62+x,DECK+2.22,49.99,.28,.1,.1,'dim',EAST)
    ornament(s)


def screen(p, center, width, doors):
    # Dark reveals, two grille levels with a shadow gap and a glazed vestibule.
    a,b = center-width/2,center+width/2
    face(STONE,p,a,b,DECK,20,0,'dark')
    divisions = 4 if doors else 3
    for i in range(divisions):
        u = a+width*i/divisions
        v = u+width/divisions
        face(LOBBY,p,u,v,DECK,4.02,.08,'glass','foyer')
        face(LOBBY,p,u,v,4.28,7.50,.11,'screenLow','screenNightLow')
        for j in range(3):
            y = 8.38 + j*3.57
            face(LOBBY,p,u,v,y,y+3.57,.12,'screen','screenNight')
        METAL.box(u,DECK,.16,.093,18.9,.31,'bronze',p)
        if doors:
            METAL.box(u+.09,DECK,.12,.062,2.94,.18,'bronze',p)
            METAL.box(v-.09,DECK,.12,.062,2.94,.18,'bronze',p)
            handle = (v-.27) if i%2==0 else (u+.27)
            METAL.box(handle,DECK+.72,.25,.054,.88,.088,'brass',p)
    for y,h,k in [(1.08,.15,'bronze'),(3.60,.15,'brass'),(3.95,.33,'frame'),(7.50,.88,'frame'),
                  (19.04,.92,'dark')]:
        METAL.box(center,y,.263,width,h,.34,k,p)
    METAL.box(center,8.29,.28,width,.12,.64,'red',p)
    if doors:
        METAL.box(center,4.09,1.05,width-.36,.22,1.9,'dark',p)
        METAL.box(center,4.14,1.99,width-.33,.13,.15,'bronze',p)
        LOBBY.box(center,4.045,1.78,width-.98,.052,.056,'amber',p)


def foyer():
    # Frame functions use outward +Z. The east doors face the square.
    p = frame(44.50,.74,PI/2)
    for i in range(-3,4):
        screen(p,i*BAY,BAY,abs(i)<3)
    for i in range(6):
        col(49.58,.74+(i-2.5)*BAY)
        STONE.box((i-2.5)*BAY,18.62,50.94,.55,1.24,2.17,'sand',EAST)
    STONE.box(0,17.59,50.84,BAY*5+2.46,1.02,.55,'light',EAST)
    METAL.box(0,17.51,50.70,BAY*5+2.40,.08,.68,'cool',EAST)
    for s in (-1,1):
        pier(s)
        q = frame(26,28.98*s,0 if s>0 else PI)
        for i in range(4):
            screen(q,(i-1.5)*7.8,7.8,False)
        for u in (18.2,26,33.8):
            col(u,31.89*s)
        # Side landing at the portal and steps above the stone skirt.
        STONE.box(25.7,GROUND,30.3*s,31.4,DECK-GROUND,5.45,'paving')
        for i in range(4):
            STONE.box(23.1,GROUND,(33.136+i*.278)*s,25.5,DECK-GROUND-.19*i,.28,'quiet')
        STONE.box(40.38,GROUND,30.18*s,2.18,19.95-GROUND,6.2,'stone')
        STONE.box(42.96,GROUND,.74+27.25*s,3.1,19.95-GROUND,3.6,'quiet')
    STONE.box(43.02,GROUND,.74,2.95,20.08-GROUND,51.70,'dark')
    STONE.box(25.2,GROUND,0,32.62,20.13-GROUND,57.92,'quiet')


def front_profile(a,b,c,d,f,g):
    # Short return on the south side keeps the upper eave off the next block.
    return [(a,c),(b,c),(b,d),(f,d),(f,g),(a,g)]


def cornice():
    under = front_profile(-18.35,52.08,-37.00,38.60,37.30,33.62)
    lip = front_profile(-19.54,53.27,-37.74,39.16,36.11,34.06)
    rim = front_profile(-20.21,57.66,-38.43,39.43,35.44,34.88)
    crown = front_profile(-18.84,56.29,-37.06,38.06,36.81,33.51)
    def fascia(layer, base, top, lo, hi, key, night=None):
        for j in range(6):
            a,b = base[j-1],base[j]
            r,s = top[j-1],top[j]
            count = max(1,round(math.dist(a,b)/13))
            def pos(p,q,i,y):
                return (p[0]+(q[0]-p[0])*i/count,y,p[1]+(q[1]-p[1])*i/count)
            for i in range(count):
                layer.panel([pos(a,b,i,lo),pos(a,b,i+1,lo),pos(r,s,i+1,hi),pos(r,s,i,hi)],
                            (b[1]-a[1],0,a[0]-b[0]),key,lit=night)

    def cap(layer, outline, y, key, down):
        a,c = outline[0]
        b,d = outline[2]
        f,g = outline[4]
        horizontal(layer,(a,b,c,g),y,key,down)
        horizontal(layer,(f,b,g,d),y,key,down)
    cap(METAL,under,19.85,'shade',True)
    fascia(WASH,under,lip,19.85,21.13,'fascia','rim')
    fascia(METAL,lip,lip,21.13,21.35,'dark')
    cap(STONE,lip,21.35,'cool',False)
    fascia(METAL,under,under,21.34,22.53,'dark')
    cap(METAL,rim,22.53,'shade',True)
    fascia(WASH,rim,crown,22.53,26.68,'eave','skyBounce')
    fascia(METAL,crown,crown,26.68,26.79,'trim')
    cap(METAL,crown,26.79,'zinc',False)

    # Exposed tail rafters on three sides, a recessed row of downlights.
    for p,length in ((frame(53.36,.74,PI/2),73.8),(frame(16,-36.59,PI),68.6),
                     (frame(8,33.04),51.4),(frame(44.93,37.54),14.4)):
        count = round(length/.94)
        for i in range(count):
            u = length*((i+.5)/count-.5)
            a,b,c,d = u-.15,u+.15,-.66,1.69
            for j in (a,b):
                side = 1 if j==b else -1
                METAL.panel([p(j,21.82,c),p(j,21.82,d),p(j,22.53,d),p(j,22.53,c)],
                            (p(side,0,0)[0]-p(0,0,0)[0],0,p(side,0,0)[2]-p(0,0,0)[2]),'cool')
            WASH.panel([p(a,21.82,c),p(b,21.82,c),p(b,21.82,d),p(a,21.82,d)],(0,-1,0),'sand',lit='soffit')
            face(WASH,p,a,b,21.82,22.53,d,'trim','rim')
    for i in range(7):
        u = (i-3)*BAY
        for j in range(4):
            METAL.box(u+(j-1.5)*1.84,19.71,48,.1,.18,7.65,'frame',EAST)
        for z in (45.54,48.29,51.18):
            METAL.box(u,19.65,z,BAY,.23,.17,'frame',EAST)
        for a in (-1.84,1.84):
            LOBBY.box(u+a,19.758,46.84,.22,.105,.22,'amber',EAST)
    for s in (-1,1):
        for j in range(7):
            LOBBY.box(s*31.5,19.774,42.18+1.32*j,.18,.11,.18,'amber',EAST)


def roof():
    # Low pitched roof over the auditorium. Raised longitudinal seams and skylight curbs.
    base = (-16.75,45.08,-30.92,30.92)
    band(STONE,base,base,26.68,28.27,'quiet',16)
    for s in (-1,1):
        for j in range(16):
            u,v = -16.75 + j*61.83/16, -16.75 + (j+1)*61.83/16
            METAL.panel([(u,28.27,30.92*s),(v,28.27,30.92*s),(v,30.54,0),(u,30.54,0)],UP,'zinc')
            METAL.panel([(u,28.29,30.92*s),(u+.12,28.35,30.92*s),(u+.12,30.62,0),(u,30.56,0)],UP,'trim')
        for x in (-16.75,45.08):
            STONE.panel([(x,28.27,30.92*s),(x,28.27,0),(x,30.54,0)],
                        (1 if x>0 else -1,0,0),'quiet')
        for j in range(7):
            x = -12.12 + j*8.43
            METAL.box(x,26.82,31.50*s,3.24,.89,.95,'slats')
            METAL.box(x,27.68,31.50*s,3.4,.13,1.01,'trim')
    for j in range(6):
        METAL.box(45.53,26.78,(j-2.5)*9,1.04,.81,3.4,'slats')
        METAL.box(45.53,27.58,(j-2.5)*9,1.21,.13,3.55,'trim')
    METAL.box(14.16,30.49,0,62,.15,.42,'lip')


def house():
    # Upper walls on the access lane. Stagger the pairs of narrow slit lights.
    body = (-21.9,10.75,-35.84,33.52)
    band(STONE,body,body,GROUND,22.53,'stone',12.0)
    for s in (-1,1):
        p=frame(-5.6,33.52 if s>0 else -35.84,0 if s>0 else PI)
        for j in range(6):
            u = (j-2.5)*5.1
            for level in range(4):
                if level<2 and ((j+level)%3==0 or j%4==0):
                    continue
                y = 2.65 + level*4.36
                for du in (-.56,.56):
                    METAL.box(u+du,y,.046,.73,1.19,.097,'dark',p)
                    face(LOBBY,p,u+du-.284,u+du+.284,y+.10,y+1.12,.11,'glass',
                         'foyer' if (j+level)%5==1 else 'off')
                    METAL.box(u+du,y-.04,.099,.93,.078,.24,'trim',p)
        # Staff doors remain behind the north and south collision planes.
        for j in (-1,1):
            face(METAL,p,j*1.13-1.12,j*1.13+1.12,-.58,3.12,.10,'frame')
        METAL.box(0,3.11,.32,5.32,.17,.65,'bronze',p)
        LOBBY.box(0,3.056,.40,3.74,.056,.1,'dim',p)
    annex = (-50.89,-21.81,11.10,25.37)
    band(STONE,annex,annex,GROUND,16.04,'quiet',9)
    band(METAL,annex,annex,16.04,16.48,'lip')
    horizontal(METAL,annex,16.48,'zinc')
    rear = (-58.89,-21.85,-36.02,11.97)
    band(STONE,rear,rear,GROUND,22.65,'stone',12)
    band(METAL,rear,rear,22.65,25.89,'eave',11)
    horizontal(METAL,rear,25.89,'zinc')
    fly = (-53.19,-21.27,-34.6,11.4)
    for i in range(2):
        band(STONE,fly,fly,25.77+i*7.6,33.37+i*7.6,'stone',10)
    band(METAL,fly,fly,40.97,41.17,'trim')
    horizontal(METAL,fly,41.17,'zinc')
    screen_top = (-46.11,-25.27,-29.76,4.13)
    band(METAL,screen_top,screen_top,41.17,44.18,'slats',5)
    band(STONE,screen_top,screen_top,44.18,44.48,'light')
    horizontal(METAL,screen_top,44.48,'zinc')
    for i in range(5):
        METAL.box(-35.56,44.45,-27.62+i*7.3,20.89,.1,.12,'trim')
    for j in range(6):
        for z in (-29.5,-8.5,4):
            METAL.box(-58.92,2.54+j*3.39,z,.10,1.23,3.20,'slats')
        for x in (-49,-42,-29):
            METAL.box(x,2.54+j*3.39,-36.08,3.23,1.23,.10,'slats')
    # Keep the stage equipment within its own roof.
    for i in range(3):
        x = -46+i*6.34
        METAL.box(x,16.47,18,4.34,1.18,3.6,'slats')
        METAL.box(x,17.65,18,4.41,.13,3.7,'trim')


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    atlas = paint()
    house()
    portico()
    foyer()
    cornice()
    roof()
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)/'sejong.png'
        atlas.save(path)
        tex = bpy.data.images.load(str(path))
        for layer in LAYERS:
            for x, mz, y in layer.verts:
                assert -59 <= x <= 58 and -39.5 <= mz <= 38.5 and GROUND-.001 <= y < 45
            layer.build(tex)
            print(layer.name, sum(len(f)-2 for f in layer.faces), 'triangles')
        bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUT)
