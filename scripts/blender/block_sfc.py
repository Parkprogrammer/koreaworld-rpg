"""Seoul Finance Center, 136 Sejong-daero. Inline skin for the mapped building.

Blender 4.3, Pillow, fonts-liberation, local gltfpack. From the repository root:
blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_sfc.py -- output.glb

OSM / V-World plan, public/chunks/c_0_-1.bin. See tests/jonggak-gwanghwamun.mjs.
https://commons.wikimedia.org/wiki/File:Seoul_centre_006.JPG  (west, 2013-03-09)
https://www.sfckorea.co.kr/about.do#gallery  (northwest by day and night)
https://www.sfckorea.co.kr/index.do  (night elevation)
Only the footprint and height come from the game map. The six west bays, portal,
paired suspended canopies, dark side strips and recessed office windows are
interpreted from photographs. Estimated spacing and materials. The game supplies
the 124.4 m extruded block, shops up to 4.5 m and signs above 122.4 m. The real
west wing is lower than the tower. Preserve the block and express the setback
with the podium cornice, projecting piers and recessed upper facade instead.
No photographs, corporate marks or private interiors are included.
"""
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from station_coex import Layer, UV, SIZE, frame, direction

# Shared texture. Office rows have the same UV pitch for day and night,
# so even floors with half-closed blinds keep their concrete sill after dusk.
stone = Layer('SFC_panel', .64, .12)
glass = Layer('SFC_glow', .28, .29, 1)
ring = [(79.5,-197), (13,-198.5), (13,-199.8), (-1.6,-200),
        (-1.8,-198.8), (-7.3,-198.9), (-10.9,-199), (-27,-199.4),
        (-26,-236.9), (-8.8,-236.5), (-7.3,-234.7), (-1.4,-227.3), (80.1,-225.5)]
cx,cz = (sum(col)/len(col) for col in zip(*ring))
base, podium, crown, top = 4.68, 29.7, 114.8, 121.94


def atlas():
    im = Image.new('RGB',(512,1024),'#101821')
    d = ImageDraw.Draw(im)

    def tile(key,x,y,w,h):
        # Atlas uses one half of the scale of the COEX mesh helper.
        UV[key] = ((x+.5)*SIZE/512,(y+.5)*SIZE/1024,(w-1)*SIZE/512,(h-1)*SIZE/1024)

    def fill(x,y,w,h,c):
        d.rectangle((x,y,x+w-1,y+h-1),fill='#'+c)

    colors = dict(stone='cbbbae', rim='e1d4c5', joint='907e75', shade='665b57',
                  bronze='4a4141', graphite='26282d', metal='918580',
                  strip='efdec4', lamp='fed789', white='fff2d7', dark='131a24')
    # Fifteen floors per slice. A small palette and tile reuse keep
    # the number of vertices independent of the number of mullions.
    for j,pattern in enumerate(['001101011000110', '100101100101100', '010100011010001',
                                '101101100110111', '001000110001010', '011110011011001',
                                '110100011010100', '110011010010101']):
        x = j*32
        outer = 2 if j in (3,4,5) else 6
        for side in (0,256):
            sx = x+side
            key = ('lit' if side else 'pane')+str(j)
            tile(key,sx+1,4,30,600)
            surround = '14171d' if side else ('393a41' if outer==2 else 'c2b3aa')
            fill(sx,0,32,610,surround)
            for row,lit in enumerate(pattern):
                y = 4+row*40
                margin = 8 if outer==6 else 6
                a,b = sx+outer,y+margin
                w,h = 32-2*outer,26
                if side:
                    if lit=='0':
                        fill(a,b,w,h,'080d13')
                        continue
                    warm = (row+3*j)%4!=0
                    fill(a,b,w,h,'bd9761' if warm else '93a2a5')
                    fill(a,b+1,w,3,'e8cf98' if warm else 'c5d2d3')
                    fill(a+1,b+2,w-2,1,'fff4da')
                    if (row+j)%3:
                        fill(a,b+16,w,10,'745745' if warm else '555b66')
                    if row%2:
                        fill(a+2,b+4,5,22,'453d3d')
                    if j%2:
                        fill(a+w-5,b+15,4,11,'36343a')
                else:
                    fill(sx,y+1,32,1,'363942' if outer==2 else 'a8978e')
                    fill(a-1,b-2,w+2,h+4,'504642')
                    fill(a,b,w,h,('354655','405462','364350')[row%3])
                    fill(a,b,w,3,'202c38')
                    fill(a,b+h-1,w,1,'927f74')
                    if (row+2*j)%4==0:
                        fill(a,b+3,w,9,'637580')
                    if outer==6:
                        fill(a-1,b+h+2,w+2,1,'e1cfc1')
                if j>=6 or outer==2:
                    fill(sx+15,b,2,h,'262936')
                fill(a,b+20,w,1,'252837')

    # Keep the podium atlas independent from the office repeat.
    image = im
    im = Image.new('RGB',(512,512),'#101821')
    d = ImageDraw.Draw(im)
    # Window banking along the lower office and lobby faces.
    for i in range(4):
        for side in (0,256):
            x = i*64+side
            tile(('light' if side else 'bay')+str(i),x+4,212,56,78)
            fill(x,208,64,86,'0b141e' if side else '263440')
            n = (2,5,3,4)[i]
            for k in range(n):
                a = x+4+int(k*56/n)
                w = int((k+1)*56/n)-int(k*56/n)
                if side:
                    fill(a+1,217,w-2,68,'685747' if (k+i)%3 else '1f2830')
                    fill(a+1,226,w-2,3,'f2d393' if (k+i)%3 else '34424b')
                    fill(a+1,267,w-2,17,'332b29')
                else:
                    fill(a+1,217,w-2,68,('45535c','667379','435564','354757')[k%4])
                    fill(a+1,217,w-2,5,'303941')
                    fill(a+1,260,w-2,25,'34404b')
                    fill(a,214,1,75,'b9a99b')
                fill(a,269,w,2,'30343c')
                fill(a,271,w,1,'a49487' if not side else '2c2b29')

    # Square granite joints, louvres and the underside of the two entry roofs.
    tile('granite',4,303,92,108)
    fill(0,298,100,120,'cebcaf')
    for row in range(4):
        fill(0,303+row*27,100,1,'ab978d')
        fill(0,304+row*27,100,1,'d9c8b8')
    fill(50,300,1,116,'ad9c90')
    tile('vent',108,303,32,106)
    fill(104,298,40,120,'25292d')
    for y in range(303,410,5):
        fill(104,y,40,1,'665c54')
    for x,key in [(148,'eave'),(288,'spots')]:
        tile(key,x+5,303,128,108)
        fill(x,298,138,118,'312e31' if key=='eave' else '0a0b0c')
        for i in range(4):
            for j in range(2):
                a,b = x+21+i*32,330+54*j
                if key=='eave':
                    fill(a-16,b-27,31,53,'494041')
                for n,c in [(6,'242223'),(4,'ad8c62'),(3,'fff0ce')]:
                    d.ellipse((a-n,b-n,a+n,b+n),fill='#'+c)

    # Plain type, no trademark symbol. Name read from the west entrance.
    font = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',32)
    title = 'SEOUL FINANCE CENTER'
    fill(0,418,512,60,'564d49')
    d.fontmode='1'
    d.text((10,447),title,font=font,fill='#fff1db',anchor='lm')
    tile('lettering',5,432,round(d.textlength(title,font=font))+10,34)
    image.paste(im.crop((0,206,512,480)),(0,620))
    for key,(x,y,w,h) in list(UV.items()):
        if y>=206 and y<480:
            UV[key] = x,y+414,w,h
    d = ImageDraw.Draw(image)
    for i,(name,tint) in enumerate(colors.items()):
        x = i*40
        d.rectangle((x,1009,x+39,1023),fill='#'+tint)
        tile(name,x+16,1012,8,8)
    for j in range(2):
        for k in range(2):
            x = (k*2+j)*104
            tile(('halls' if k else 'sills')+str(j),x+4,896,96,108)
            d.rectangle((x,893,x+103,1007),fill=('#17171a' if k else '#c9bbae'))
            for f in range(4):
                y = 896+f*27
                if not k:
                    d.rectangle((x+10,y+1,x+94,y+22),fill='#6e6663')
                    d.line((x+10,y+23,x+94,y+23),fill='#a18c7f')
                cropx = 256*k+64*j+4
                pane = im.crop((cropx,213,cropx+56,289))
                image.paste(pane.resize((82,19),Image.Resampling.NEAREST),(x+11,y+3))

    return image.convert('P',palette=Image.Palette.ADAPTIVE,colors=96,dither=Image.Dither.NONE)


def edge(i,j):
    (x,z),(b,c) = ring[j],ring[i]
    return frame(x-cx,z-cz,math.atan2(z-c,b-x)), math.hypot(x-b,z-c)


def face(p,a,b,y,h,z,tex,night=None):
    m = glass if night else stone
    m.panel([p(a,y,z),p(b,y,z),p(b,h,z),p(a,h,z)],direction(p),tex,lit=night)


def ledge(p,a,b,y,h,d,z,tex):
    stone.box((a+b)/2,y,(z+d)/2,b-a,h-y,d-z,tex,p)


def rib(p,a,b,y,h,z,tex='granite'):
    # Only expose the outer and cheek surfaces, the chunk fills the back.
    face(p,a,b,y,h,z,tex)
    for x,k in [(a,-1),(b,1)]:
        stone.panel([p(x,y,.1),p(x,y,z),p(x,h,z),p(x,h,.1)],
                    Vector(p(k,0,0))-Vector(p(0,0,0)),'joint')


def awning(p,w):
    # The entrance is off-centre, under the two southern pairs of bays.
    for start,end in [(w*.335,w*.656),(w*.672,w*.986)]:
        z = 5.55
        ledge(p,start,end,6.1,6.63,z,.13,'bronze')
        face(p,start,end,6.5,6.60,z+.03,'metal')
        glass.panel([p(start,6.08,.21),p(end,6.08,.21),p(end,6.08,z-.14),p(start,6.08,z-.14)],
                    (0,-1,0),'eave',lit='spots')
        for x in (start+.75,end-.75):
            for s in (-1,1):
                pts = [p(x+s*.055,y,d) for y,d in [(6.57,5.33),(6.69,5.39),(9.8,.43),(9.66,.4)]]
                stone.panel(pts,Vector(p(s,0,0))-Vector(p(0,0,0)),'metal')


def lower(p,w,entrance=False):
    n = 6 if entrance else max(2,round(w/6.25))
    # Double-height lobby, four ribbon rows and the inset upper floor.
    for j in range(n):
        a,b = j*w/n,(j+1)*w/n
        kind = 1 if j in (2,3) else 0
        face(p,a,b,base,10.55,.14,'bay3','light3')
        face(p,a,b,10.55,24.47,.19,'sills'+str(kind),'halls'+str(kind))
        face(p,a,b,24.47,29.44,.18,'granite')
        for col in range(1+2*kind):
            step = (b-a)/(1+2*kind)
            x = a+(col+.5)*step
            r = min(1.1,.36*step)
            face(p,x-r,x+r,24.84,27.62,.211,'bay0','light0')
            face(p,x-r*.87,x+r*.87,27.98,28.76,.43,'joint')
        rib(p,a,a+.67,base,podium,.65)
    rib(p,w-.6,w,base,podium,.65)
    face(p,0,w,29.18,podium,.79,'rim')
    if entrance:
        face(p,w*.22,w*.78,28.97,30.46,.88,'lettering','lettering')
        awning(p,w)


def stack(p,a,b,y,h,group,k):
    count = round((h-y)/3.94)
    for i in (0,1):
        m = count//2
        y0 = y+(h-y)*m*i/count
        y1 = h if i else y+(h-y)*m/count
        n = count-m if i else m
        j = group+(i*7+k*5+k*k//5+round(y)+int(p(0,0,0)[2]))%(2 if group==6 else 3)
        v = (i+k)%max(1,16-n)
        uvs = [(0,v/15),(1,v/15),(1,(v+n)/15),(0,(v+n)/15)]
        glass.panel([p(a,y0,.13),p(b,y0,.13),p(b,y1,.13),p(a,y1,.13)],
                    direction(p),'pane'+str(j),uvs,'lit'+str(j))


def tower(p,w,y,narrow=False):
    # Dark glazing flanked by paired window stacks on the short walls.
    # North and south feature a central grille and darker vertical wings.
    groups = [6,6,3,3,6,6] if narrow else [6,6,3,3,3,3]+[0]*13+[3,3,3,3,6,6]
    n = len(groups)
    for i,g in enumerate(groups):
        a,b = i*w/n,(i+1)*w/n
        stack(p,a,b,y,crown,g,i)
        if i==0 or groups[i-1]!=g or i==n-2:
            rib(p,a-.08,a+.41,y,crown,.56,'stone')
    rib(p,w-.39,w+.04,y,crown,.56,'stone')
    face(p,0,w,crown,top,.18,'granite')
    for j in range(4):
        x = w*(.25+j*.128)
        face(p,x,x+w*.115,crown+.75,top-1,.22,'vent')
    ledge(p,-.08,w+.08,crown-.18,crown+.48,.68,.14,'rim')
    face(p,-.08,w+.08,top-.53,top,.52,'stone')
    if not narrow:
        face(p,w*.35,w*.65,top-1.43,top-.13,.57,'lettering','lettering')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    image = atlas()
    p,w = edge(7,8)
    lower(p,w,True)
    tower(p,w,podium,True)
    for i,j in [(8,9),(9,11),(4,7),(3,4),(1,2)]:
        p,w = edge(i,j)
        if w>10:
            lower(p,w)
        else:
            face(p,0,w,base,podium,.15,'granite')
        for k in range(max(1,round(w/4))):
            n = max(1,round(w/4))
            stack(p,w*k/n,w*(k+1)/n,podium,top,0,k)
    for i,j in [(11,12),(0,1),(2,3),(12,0)]:
        p,w = edge(i,j)
        if w<18:
            for k in range(4):
                stack(p,w*k/4,w*(k+1)/4,base,top,3,k)
        else:
            tower(p,w,base,i==12)
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp)/'SFC.png'
        image.save(path,optimize=True)
        img = bpy.data.images.load(str(path))
        for layer in (stone,glass):
            layer.build(img)
        img.pack()
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)


if __name__=='__main__':
    path = Path(sys.argv[sys.argv.index('--')+1])
    with tempfile.TemporaryDirectory() as temp:
        raw = Path(temp)/'SFC.glb'
        build(raw)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',path,
                        '-cc','-km','-vpi','-vp','14','-vt','11','-vn','8'],check=True)
