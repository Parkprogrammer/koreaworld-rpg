"""Gangnam-daero 382, Meritz Tower. Two Blender meshes around the live chunk.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_meritz.py -- meritz-tower.glb
Follow with node scripts/compress-heroes.mjs meritz-tower.glb and the asset watermark.

https://www.keatingarchitecture.com/meritz-securities-tower
The south street view, exterior and sky window show a glazed street face,
a dark south blade and a broad, folded metal soffit over the upper recess.
https://www.polycor.com/projects/meritz-tower/
The 2022 facade photos (7, 11 in the site gallery filenames) also show
black granite, offset horizontal and punched windows, and a steel canopy.
https://www.skyscrapercenter.com/building/meritz-building/12994
The 2011 aerial helps locate the roof break. The listing gives 143 m and
29 above-ground levels. Keep the 143.3 m game envelope and mapped corners.

The facade and dimensions are estimated. The opaque shared chunk and its
collision, shops and roof sign remain. The sky window uses a shaded reveal
on the wall. Rear elevation, storey heights, canopy depth
and lit rooms are approximations. Original geometry and procedural maps.
"""
import json
from math import hypot
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_ddp import Batch


def footprint():
    script = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const file = readFileSync('public/chunks/c_8_15.bin');
    const chunk = decodeChunk(new Uint8Array(file).buffer);
    const found = chunk.buildings.filter(b => Math.abs(b.h-143.3)<.1 && b.pts.length===8);
    if (found.length!==1) throw Error('Check Meritz Tower footprint');
    console.log(JSON.stringify([...found[0].pts]));
    """
    raw = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT))
    # NE, SE, SW, NW in the game's east and south coordinates.
    x = sum(raw[::2])/4
    z = sum(raw[1::2])/4
    ring = [(a-x, b-z) for a,b in zip(raw[::2], raw[1::2])]
    assert ring[0][1] == min(p[1] for p in ring) and ring[1][0] == max(p[0] for p in ring)
    return ring


def maps():
    """Glazing, granite and louvers. Columns can be cropped to fit any elevation."""
    day = Image.new('RGB', (512,512), '#373a40')
    night = Image.new('RGB', day.size, '#030508')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(382)

    def room(x, y, width, height, lit):
        if not lit or rng.random() < .16:
            return
        n.rectangle((x,y,x+width,y+height),lit)
        n.line((x,y,x+width,y), '#e9e0bb')
        if rng.random() < .30:
            n.rectangle((x,y+1,x+width,y+3),'#454651')

    def suite():
        return rng.choice((None, None, None, '#8b8180', '#bba07c', '#7f94a3'))

    for j in range(29):
        y = 511 - 16*j - 15
        for i in range(28):
            x = 8*i
            if i % 4 == 0:
                light = suite()
            glass = ['#2d5760','#3f727a','#50888e','#699d9f','#84b2ad'][min(4,(j+i%5)//6)]
            d.rectangle((x,y,x+7,y+15),glass)
            d.line((x,y,x+7,y),'#cbd8d3')
            d.line((x,y+3,x+7,y+3),'#24363c')
            d.line((x,y+13,x+7,y+13),'#26343b')
            d.line((x,y+15,x+7,y+15),'#20313a')
            d.line((x,y,x,y+15),'#1f2b30')
            d.line((x+1,y,x+1,y+15),'#95a3a2')
            room(x+2,y+4,5,8,light)
        for i in range(8):
            x = 224+i*16
            if i%3 == 0:
                light = suite()
            d.rectangle((x,y,x+15,y+15),'#343438')
            d.rectangle((x+2,y+2,x+13,y+12),'#1f2730','#76757a')
            d.line((x+2,y+2,x+13,y+2),'#181b20')
            d.line((x,y+15,x+15,y+15),'#222327')
            d.line((x,y,x,y+15),'#282930')
            room(x+3,y+3,9,8,light)
        for i in range(16):
            x = 352+i*8
            if i%4 == 0:
                light = suite()
            d.rectangle((x,y,x+7,y+15),'#37363c')
            d.rectangle((x+1,y+5,x+7,y+11),'#1a252e')
            d.line((x,y+4,x+7,y+4),'#18191e')
            d.line((x,y+12,x+7,y+12),'#595860')
            room(x+1,y+5,6,6,light)
        d.rectangle((480,y,511,y+15),'#303136')
        d.line((480,y,511,y),'#222327')
        for x in range(480,512,8):
            d.line((x,y,x,y+15),'#26272b')

    # Lobby cable net, lower glass canopy and edge lamps.
    for x in range(0,512,16):
        d.rectangle((x,0,x+15,47),'#62757a','#343c40')
        n.rectangle((x+1,1,x+14,45),'#4d453e')
        for y in [8,24,40]:
            d.line((x,y,x+15,y),'#a1a499')
            d.rectangle((x,y-1,x+2,y+1),'#171b23')
            n.line((x,y,x+15,y),'#201e1c')
    d.rectangle((456,8,496,32),'#e2dbc8')
    n.rectangle((456,8,496,32),'#f7da9f')
    # Both maps use a deliberately small palette. Keep every RGB value.
    assert day.getcolors(32) and night.getcolors(32)
    return tuple(im.quantize(colors=32) for im in (day, night))


def linear(code):
    return tuple((c/255)**2.2 for c in bytes.fromhex(code))


class Face:
    """Local x goes right for a viewer on the pavement. Positive z is outward."""
    def __init__(self, start, end, frame, glass):
        self.x, self.z = start
        a, b = end[0]-self.x, end[1]-self.z
        self.w = hypot(a,b)
        self.dx, self.dz = a/self.w, b/self.w
        self.frame, self.glass = frame, glass

    def pt(self, x, y, z):
        return (self.x + x*self.dx - z*self.dz, y, self.z + x*self.dz + z*self.dx)

    def quad(self, points, tint):
        self.frame.quad([self.pt(*p) for p in points], linear(tint))

    def plane(self, l, r, b, t, z, tint):
        self.quad([(l,b,z),(r,b,z),(r,t,z),(l,t,z)], tint)

    def panel(self, l, r, b, t, z, uv):
        a,c,u,v = uv
        self.glass.panel([self.pt(l,b,z), self.pt(r,b,z), self.pt(r,t,z), self.pt(l,t,z)],
                         (a+.3)/512,(c-.3)/512,(u+.3)/512,(v-.3)/512)

    def fin(self, l, r, b, t, z, depth, tint):
        self.plane(l,r,b,t,z+depth,tint)
        self.quad([(l,b,z),(l,b,z+depth),(l,t,z+depth),(l,t,z)],'26292d')
        self.quad([(r,b,z+depth),(r,b,z),(r,t,z),(r,t,z+depth)],'414849')

    def lip(self, l, r, b, t, z, depth, tint):
        self.plane(l,r,b,t,z+depth,tint)
        self.quad([(l,b,z),(r,b,z),(r,b,z+depth),(l,b,z+depth)],'454850')
        self.quad([(l,t,z+depth),(r,t,z+depth),(r,t,z),(l,t,z)],'999c9b')


def canopy(f):
    left, right = 3.2, f.w-4.6
    f.panel(left,right,4.75,10.5,.27,(0,416,464,512))
    for i in range(14):
        x = left+(right-left)*i/13
        f.fin(x-.06,x+.06,4.76,10.46,.28,.18,'657072')
    # Reflecting cable net contacts at the head of the glazing.
    for i in range(7):
        x = left + i*(right-left)/6
        f.quad([(x,9.77,4.76),(x,11.6,.93),(x,11.76,.93),(x,9.88,4.76)],'343e42')
        f.quad([(x+.07,9.88,4.76),(x+.07,11.76,.93),(x+.07,11.6,.93),(x+.07,9.77,4.76)],'4f595d')
        if i<6:
            cx=x+(right-left)/12
            f.glass.panel([f.pt(cx-.32,9.55,2.65), f.pt(cx+.32,9.55,2.65),
                           f.pt(cx+.32,9.55,3.06), f.pt(cx-.32,9.55,3.06)],
                          464/512,488/512,488/512,499/512)
    # Trussed roof above the existing storefront. Six frames set the bay length.
    f.lip(left,right,10.48,10.93,.25,.67,'41434a')
    f.lip(left,right,9.46,9.76,4.68,.12,'49464a')
    f.panel(left+.1,right-.1,9.5,9.57,4.83,(462,490,486,498))
    for i in range(7):
        x = left + i*(right-left)/6
        f.quad([(x,9.4,.28),(x,9.4,4.82),(x,9.78,4.82),(x,9.78,.28)],'363338')
        f.quad([(x+.18,9.4,4.82),(x+.18,9.4,.28),(x+.18,9.78,.28),(x+.18,9.78,4.82)],'514c4b')
        f.quad([(x,9.4,.28),(x+.18,9.4,.28),(x+.18,9.4,4.82),(x,9.4,4.82)],'383639')
        if i == 6:
            continue
        r = x + (right-left)/6
        f.glass.panel([f.pt(x,9.71,.3), f.pt(r,9.71,.3), f.pt(r,9.71,4.7), f.pt(x,9.71,4.7)],
                      0,96/512,466/512,509/512)
        f.quad([(x,9.68,.4),(x+.11,9.68,.4),(r,9.68,4.68),(r-.11,9.68,4.68)],'353338')
        f.quad([(r-.11,9.67,.4),(r,9.67,.4),(x+.11,9.67,4.68),(x,9.67,4.68)],'37353a')


def sky_window(f, l, r):
    # Folded soffit under a suspended cap. A pair of angled returns shades
    # the recessed central strip on the otherwise solid chunk elevation.
    mid = l+(r-l)*.38
    f.plane(l,r,120,140.76,.32,'29292e')
    # Deep shadow against the narrow blade, with two lit office rows
    # behind the long half of the cap.
    f.panel(l+.4,l+(mid-l)*.64,120.1,133.18,.36,(224,288,336,384))
    f.panel(mid+.24,r-.4,120.1,130.22,.36,(224,352,400,432))
    f.plane(l+(mid-l)*.64,mid,120.1,133.18,.37,'10161e')
    f.fin(mid-.17,mid+.24,120.1,133.1,.36,.13,'191f26')
    f.fin(l+(mid-l)*.64-.095,l+(mid-l)*.64+.095,120.1,135,.42,.18,'63717e')
    f.fin(l-.08,l+.52,119.75,140.69,.32,1.28,'272931')
    f.fin(r-.48,r+.26,119.75,140.69,.32,1.28,'25272d')
    f.quad([(l,140.69,1.58),(mid,132.85,.72),(mid,140.69,1.62)],'a0a4a6')
    f.quad([(mid,132.85,.72),(r,140.69,1.59),(mid,140.69,1.62)],'5a6169')
    f.quad([(l+.4,133.1,.37),(mid,132.85,.72),(l,140.69,1.58)],'252930')
    f.quad([(mid,130.21,.39),(r-.4,130.21,.39),(r,140.69,1.59),(mid,132.85,.72)],'484c55')
    f.quad([(mid,132.85,.72),(mid+.145,132.86,.75),(mid+.145,140.67,1.64),(mid,140.67,1.64)],'51565b')
    f.lip(l,r,140.57,140.97,1.6,.45,'b2b6b6')
    f.lip(l,r,119.82,120.28,.36,1.14,'adbdba')
    f.panel(l+.25,r-.25,119.91,120.03,1.51,(464,488,488,499))


def street(f):
    w = f.w
    l,r = 1.05,w-2.64
    canopy(f)
    sky_window(f,l,r)
    f.panel(l,r,10.9,119.84,.66,(0,224,0,400))
    # Narrow rolled mullions and horizontal stainless spandrel noses.
    for i in range(29):
        x = l + i*(r-l)/28
        f.fin(x-.061,x+.061,10.84,119.82,.63,.19,'596163')
    for i in range(1,25):
        y = 10.90 + i*(119.84-10.9)/25
        f.lip(l,r,y-.17,y+.04,.67,.24,'9db1b3')
    for x in (l, r):
        f.fin(x-.17,x+.17,4.8,120,.14,.83,'42434a')
    f.panel(r+.24,w,4.8,140.5,.25,(480,496,0,464))


def north(f):
    w = f.w
    f.panel(0,6.1,4.74,140.8,.25,(480,512,0,464))
    f.panel(6.1,14.4,5,83.8,.26,(352,464,0,288))
    f.panel(6.1,11.6,83.8,139,.26,(352,432,176,384))
    f.panel(14.4,17.4,5,83.8,.28,(48,64,0,288))
    f.panel(11.6,17.4,83.8,122.1,.28,(32,64,288,432))
    f.plane(11.6,17.4,122.1,140.7,.29,'37373c')
    f.quad([(11.6,140.75,1.28),(17.4,127,.31),(17.4,140.75,1.26)],'8e9292')
    f.panel(17.4,w-.3,5,136,.25,(224,304,0,464))
    f.fin(17.26,17.52,4.75,140.61,.26,.36,'282a2d')
    for j in range(1,30):
        y = 5 + j*4.38
        f.lip(6.05,14.4 if j<=18 else 11.6,y-.14,y+.1,.27,.21,'5d5e65')
    f.fin(w-.38,w,4.75,140.76,.26,.23,'1b1d21')


def south(f):
    f.panel(0,12.85,5,132,.23,(224,320,0,464))
    f.panel(12.85,f.w,4.74,140.79,.25,(480,512,0,464))
    f.fin(12.72,13.02,4.74,140.85,.26,.68,'202129')
    f.fin(0,.42,5,140.8,.23,.32,'282930')


def rear(f):
    w = f.w
    f.panel(4,w-5.2,9.62,119.8,.31,(0,224,0,400))
    f.panel(0,4,4.75,140.65,.27,(480,504,0,464))
    f.panel(w-5.2,w,4.75,140.65,.27,(224,272,0,464))
    f.panel(4,w-5.2,4.75,9.7,.35,(0,416,464,512))
    sky_window(f,4,w-5.2)
    for i in range(15):
        x = 4 + i*(w-9.2)/14
        f.fin(x-.07,x+.07,9.73,119.86,.28,.14,'545b5b')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    frame = Batch('Meritz_steel',.39,.31)
    glass = Batch('Meritz_Glow',.26,.19)
    points = footprint()
    for i,finish in enumerate([rear,south,street,north]):
        face = Face(points[(i+1)%4],points[i],frame,glass)
        face.panel(-.1,face.w+.1,4.72,140.86,.14,(480,512,0,464))
        finish(face)
    with tempfile.TemporaryDirectory() as folder:
        frame.emit(Path(folder))
        glass.emit(Path(folder), maps(), .88)
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                                  export_animations=False,export_cameras=False,export_lights=False)
    print('Meritz',sum(len(f)-2 for b in [frame,glass] for f in b.faces),'triangles')


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))
