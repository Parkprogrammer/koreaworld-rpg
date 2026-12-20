"""Original, unnamed street and glazing for the 9 by 10 m cafe and restaurant.

동네 가게에서 보이는 흐린 거리의 창작 예시다. 실제 장소와 무관하다.
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/build_shopfront.py
"""

import json
import struct
from functools import lru_cache
from math import cos, exp, pi, sin, sqrt
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'public/zones/interior-shopfront.glb'
BRONZE = '#584737'
EDGE = '#947959'
DARK = '#2d302e'
RUBBER = '#242b29'
BRASS = '#d5a15d'
STONE = '#e7d6b7'
PANES = []
# Public lighting, early shops, late shops, upstairs windows. U=0 is indoors.
LIGHTS = {}
RADIUS = 10.25
LAMPS = (-(16*1.63/44)*RADIUS, (10*1.63/44)*RADIUS)
points, tints, faces = [], [], []
rng = Random(2648)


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


def mix(a, b, amount):
    t = max(0, min(1, amount))
    return tuple(x+(y-x)*t for x, y in zip(rgb(a), rgb(b)))


def vert(p, c):
    # Model in local game coordinates, then use Blender's Z-up convention.
    points.append((p[0], -p[2], p[1]))
    tints.append(rgb(c))
    return len(points)-1


def strip(first, second, loop=False):
    for i in range(len(first) if loop else len(first)-1):
        j = (i+1) % len(first)
        a, b, c, d = first[i], first[j], second[j], second[i]
        faces.extend(((a, b, c), (a, c, d)))


def quad(a, b, c, d, low, high=None):
    top = high or low
    k = len(points)
    for p, color in ((a, low), (b, low), (c, top), (d, top)):
        vert(p, color)
    faces.extend(((k, k+1, k+2), (k, k+2, k+3)))


def panel(x, y, z, w, h, c, top=None):
    l, r, b, t = x-w/2, x+w/2, y-h/2, y+h/2
    quad((r,b,z), (l,b,z), (l,t,z), (r,t,z), c, top)


def box(x, y, z, w, h, d, c, show='brltu', top=None):
    # "b" faces into this room, along -Z. Omit hidden backs.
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


def sweep(path, sides=8, polish=False, caps=True):
    """Variable radii and several reflected bands for burnished round stock."""
    axis = None
    for i, (p, radius, color) in enumerate(path):
        p = Vector(p)
        tangent = (Vector(path[min(i+1,len(path)-1)][0])-Vector(path[max(i-1,0)][0])).normalized()
        if axis is None:
            axis = Vector((1,0,0) if abs(tangent.x)<.9 else (0,0,1))
        axis = (axis-axis.dot(tangent)*tangent).normalized()
        across = tangent.cross(axis)
        row = []
        for j in range(sides):
            a = j*2*pi/sides
            fade = .42+.76*sin(a-.46)**2+.95*abs(cos(2*a+.8))**9 if polish else 1
            row.append(vert(p+radius*(axis*cos(a)+across*sin(a)),tint(color,fade)))
        if i:
            strip(prev,row,True)
        if caps and i in (0,len(path)-1):
            center = vert(p,color)
            for j, v in enumerate(row):
                w = row[(j+1)%sides]
                faces.append((center,v,w) if i else (center,w,v))
        prev = row


def rail(x0, x1, bottom, top, z, center=False):
    """Recessed glazing bead behind a slim bronze extrusion and rolled edge."""
    w, h = x1-x0, top-bottom
    x, y = (x0+x1)/2, (bottom+top)/2
    vertical = h>w
    box(x,y,z+.053,w,h,.106,BRONZE,'brl' if vertical else 'btu',tint(BRONZE,1.17))
    if vertical:
        panel(x-w/2+.004,y,z-.0015,.005,h,EDGE)
        panel(x+w/2-.003,y,z-.0015,.005,h,EDGE)
        if center:
            panel(x,y,z-.0015,.006,h,RUBBER)
        for s in (-1,1):
            box(x+s*(w/2+.004),y,z+.065,.008,h,.054,RUBBER,'brl')
    else:
        panel(x,top-.004,z-.0015,w,.006,EDGE)
        panel(x,bottom+.003,z-.0015,w,.004,DARK)
        for s in (-1,1):
            box(x,y+s*(h/2+.004),z+.065,w,.008,.054,RUBBER,'btu')


def pull(s):
    x, z = s*.164, 4.852
    for y in (.82, 1.42):
        # Through-glass fixing with two washers and a tapered stem.
        sweep([((x,y,4.996),.045,DARK), ((x,y,4.986),.045,BRASS),
               ((x,y,4.976),.037,BRASS), ((x,y,4.971),.018,BRONZE),
               ((x,y,z),.016,BRASS)], 10, True, False)
    sweep([((x,y,z),r,c) for y,r,c in (
        (.747,.014,BRONZE), (.751,.020,BRASS), (.779,.020,BRASS),
        (.784,.019,BRONZE), (.790,.020,BRASS), (1.450,.020,BRASS),
        (1.455,.019,BRONZE), (1.461,.020,BRASS), (1.489,.020,BRASS), (1.493,.014,BRONZE)
    )], 12, True)


def windows():
    # One continuous head and a narrow return to the ceiling. Broad panels
    # have a graduated contact tint below the cornice, not a new light.
    for y,h,d,c,edge in (
            (3.11,.162,.116,'#46382c','#674b37'),
            (3.015,.035,.130,'#593f2b','#8d6843'),
            (2.975,.038,.103,'#403126','#745139'),
            (2.953,.010,.112,'#916637','#c6a36a'),
            (2.458,.086,.134,'#503a28','#765331'),
            (2.414,.022,.158,'#37291f','#966735'),
            (2.402,.006,.157,'#ab8046','#e5bd76')):
        box(0,y,4.96,8.88,h,d,c,'btu',edge)
    for x,width in ((-2.85,3.16),(0,2.54),(2.85,3.16)):
        for bottom,top,c,d in ((2.50,2.57,'#b6a289','#d8c8b0'),
                               (2.57,2.82,'#d8c8b0','#d0bfa5'),
                               (2.82,2.95,'#d0bfa5','#a8957c')):
            panel(x,(top+bottom)/2,4.938,width,top-bottom,c,d)
    for side in (-1,1):
        for x in (1.28,4.36):
            box(side*x,2.724,4.932,.11,.448,.071,'#573b28','brl')
            for s in (-1,1):
                panel(side*x+.045*s,2.724,4.895,.006,.448,'#bf9761')
    for x, w, base in ((-2.85,2.90,.60),(0,2.40,0),(2.85,2.90,.60)):
        l, r = x-w/2, x+w/2
        door = x == 0
        sill = .143 if door else base+.054
        split = .045 if door else .020
        z = 4.928 if door else 4.94
        rail(l,l+.054,base,2.40,4.929)
        rail(r-.054,r,base,2.40,4.929)
        rail(l+.054,r-.054,2.346,2.40,4.929)
        rail(l+.054,r-.054,2.06,2.10,z)
        rail(x-.020,x+.020,2.10,2.346,4.946)
        rail(x-split,x+split,sill,2.06,z,door)
        rail(l+.054,r-.054,base+.018 if door else base,sill,z,door)
        for a,b in ((l+.054,x-split),(x+split,r-.054)):
            PANES.append((a,b,sill,2.06))
        for a,b in ((l+.054,x-.020),(x+.020,r-.054)):
            PANES.append((a,b,2.10,2.346))
        if not door:
            # Cream stone with a small eased edge and a dark underside return.
            box(x,.585,4.925,w+.086,.041,.218,'#c4a783',top=STONE)
            panel(x,.598,4.814,w+.086,.006,'#f2e7ce')
            box(x,.553,4.895,w+.045,.026,.123,BRONZE,'blru')
            continue
        box(0,.011,4.97,2.393,.022,.186,'#786c57','blrt','#b5aba0')
        for dz in (.011,.035,.063):
            box(0,.023,4.88+dz,2.318,.003,.009,DARK,'bt')
        panel(0,.087,z-.002,.005,.112,DARK)
        for s in (-1,1):
            panel(s*.599,.081,z-.002,1.066,.079,'#857869','#cdbd97')
            rail(*sorted([s*1.103,s*1.146]),sill,2.06,4.936)
            for y in (.324,1.789):
                sweep([((s*1.139,y+dy,4.926),r,c) for dy,r,c in (
                    (-.078,.012,BRONZE),(-.071,.015,EDGE),(-.003,.015,BRASS),
                    (.003,.014,DARK),(.071,.015,EDGE),(.078,.012,BRONZE))],8,True)
            pull(s)
        sweep([((.023,.57,4.93),.018,BRASS),((.023,.57,4.921),.018,BRASS)],10,True)
        panel(.023,.57,4.919,.004,.020,DARK)


def street_color(s, y):
    """Soft, low-contrast blocks sampled along an arc on the opposite pavement."""
    sky = mix('#fcf7da','#abcfe3',(y-2)/6)
    # A gap opens between the two terraces. No place names or shop signs.
    bays = [
        (-13,5.1,6.0,'#e7d8bc','#b9987d'),(-8.6,3.6,3.8,'#d4d7cf','#8ba6a2'),
        (-3.1,5.3,5.1,'#dbcabb','#c5724f'), (1.1,2.7,3.7,'#f7ecd3','#487872'),
        (6.3,4.4,6.5,'#e2d0b5','#b79363'), (12.6,6.9,5.2,'#ecddd1','#8da6a2'),
    ]
    color = mix('#acc4ba',sky,(y-2.4-.45*cos(s*1.25))/.94)
    for cx,w,h,wall,awning in bays:
        x = s-cx
        fade = min(1, (w/2+.2-abs(x))/.42, (h+.22-y)/.5)
        if fade <= 0:
            continue
        value = min(1,abs(2*((x-.23)/1.48%1)-1)*1.5)
        window = mix('#597d83','#bbcec0',.38+.48*cos(2*x+.8*cx))
        facade = mix(wall,window,min(1,(2.45-y)/.52,(y-.13)/.42,.09+value))
        if y > 2.33:
            facade = mix(facade,awning,min(1,(3.26-y)/.48,(y-2.27)/.24))
            facade = mix(facade,window,min(1,(y-3.58)/.34,(h-y-.28)/.28,value))
        color = mix(color,facade,fade)
    color = mix(color,'#d1d9d5',(.66-y)/.59)
    for pole in LAMPS:
        color = mix(color,'#526773',.63*exp(-((s-pole)/.114)**2)*min(1,(2.53-y)/.19))
        color = mix(color,'#fff0c3',.88*exp(-((s-pole)/.219)**2-((y-2.48)/.165)**2))
    return color


def night_mask(s, y):
    # Horizontal position follows the arc, so the soft glows stay put from
    # either seat. Each value is a light level, independent of the wall paint.
    light, group = 0, 1
    for pole in LAMPS:
        dx, dy = s-pole, y-2.48
        halo = .24*exp(-(dx/.55)**2-(dy/.53)**2)
        light += halo + .94*exp(-(dx/.164)**2-(dy/.135)**2)
        light += .035*exp(-(dx/1.08)**2-(y/1.5)**2)
    # Opposite windows of different widths behind the street trees.
    for x, w, strength, schedule in (
            (-11.1,1.7,.32,3),(-8.20,1.28,.14,2),(-5.08,.90,.31,2),
            (-3.92,.71,.21,2),(-2.09,1.16,.37,3),(-1.02,.47,.16,3),
            (.70,1.02,.29,2),(1.87,.67,.43,2),(4.91,1.02,.23,3),
            (6.01,.74,.30,3),(9.5,1.47,.21,2),(11.6,1.81,.19,3)):
        if abs(s-x)>w+1:
            continue
        cut = max(0,abs(s-x)-.28*w)
        side = exp(-(cut/(.28+.08*w))**2)
        top = max(0,abs(y-1.39)-.59)
        lit = strength*side*exp(-(top/.28)**2)*(.64+.24*y)
        if lit>light:
            light, group = lit, schedule
    for x in (-12.6,-4.55,-1.42,5.8,7.3,12.6):
        dx = max(0,abs(s-x)-.37)
        lit = .37*exp(-(dx/.22)**2-((y-4.39)/.48)**2)
        if lit>light:
            light, group = lit, 4
    return group/4, round(min(1,light),2)


def panorama():
    # Keep even high and grazing views inside the painted arc and sky.
    radius = RADIUS
    # Keep the front detail, decimate outside the seated view.
    half = [i*1.63/44 for i in range(1,23)]+[.815+i*.815/8 for i in range(1,9)]
    angles = half[::-1]+[0]+[-a for a in half]
    angles += [(pole+d)/radius for pole in LAMPS for d in (-.16,.16)]
    angles.sort(reverse=True)
    heights = (-.32,.35,.66,1.24,1.76,1.97,2.15,2.33,2.48,2.63,2.94,3.25,3.61,
               3.98,4.52,4.98,5.38,5.9,6.38,6.78,8,10.5)

    for j, y in enumerate(heights):
        row = []
        for a in angles:
            v = vert((radius*sin(a),y,5.02+radius*cos(a)),street_color(radius*a,y))
            LIGHTS[v] = night_mask(radius*a,y)
            row.append(v)
        if j:
            strip(prev,row)
        prev = row
    apex = vert((0,10.5,5.02),'#abcfe3')
    for i in range(len(angles)-1):
        faces.append((apex,row[i],row[i+1]))
    # Muted asphalt, a narrow kerb and a near sidewalk. Stop at the threshold.
    for start, end, h, near, far in (
        (4.946,7.92,-.014,'#b4aea3','#ece1cc'), (7.92,8.13,-.014,'#e8e0ca','#ede4d6'),
        (8.08,12.4,-.12,'#677c83','#a2b4b3'), (12.4,16,-.048,'#d5cec2','#e3dcca')
    ):
        rows = []
        for z,col in ((start,near),(end,far)):
            row = []
            for i in range(15,-16,-1):
                x = .74*i
                v = vert((x,h,z),col)
                spill = sum(exp(-((x-radius*sin(p/radius))/1.36)**2) for p in LAMPS)
                LIGHTS[v] = (.25,round(spill*(.13 if z>=12.4 else .022),2))
                row.append(v)
            rows.append(row)
        strip(*rows)
    panel(0,-.09,12.4,22,.087,'#6d7e7d','#d8d3bf')
    quad((10,-.114,8.42),(-10,-.114,8.42),(-10,-.114,8.49),(10,-.114,8.49),'#e4bc73')
    for z in (6.04,7.18,7.92):
        quad((10,-.01,z),(-10,-.01,z),(-10,-.01,z+.009),(10,-.01,z+.009),'#bbb6aa')
    for x in range(-9,10):
        quad((x+.012,-.011,5.075),(x,-.011,5.075),(x,-.011,7.91),(x+.012,-.011,7.91),'#c4c0b8')


def crown(x, y, z, w, h, d, low, high, n=8):
    """Softly scalloped clumps, with light falling on a tilted crown."""
    phase = rng.uniform(-.28,.28)
    rings = ((-.46,.92),(.46,.92)) if n<=6 else ((-.74,.63),(-.04,1),(.69,.73))
    for k,(e,r) in enumerate(rings):
        row = []
        for i in range(n):
            a = phase+2*pi*i/n
            u,v = cos(a),-sin(a)
            color = mix(low,high,.46+.51*e+.14*u-.15*v+rng.uniform(-.13,.13))
            rad = r*rng.uniform(.83,1.09)
            row.append(vert((x+w*rad*u,y+h*(e+.15*u+rng.uniform(-.085,.085)),z+d*rad*v),color))
        if k:
            strip(prev,row,True)
        if k in (0,len(rings)-1):
            mid = vert((x,y+h*(1 if k else -1),z),high if k else low)
            for i,v in enumerate(row):
                w2 = row[(i+1)%n]
                faces.append((mid,v,w2) if k else (mid,w2,v))
        prev = row


def tree(x, z, size, side):
    wood, limb = '#756e60', '#9a9680'
    def branch(path):
        sweep([((x+side*dx*size,y*size,z+dz*size),r*size,col)
               for dx,y,dz,r,col in path],6,caps=False)
    branch([(0,-.04,0,.144,wood),(.026,.24,0,.09,wood),(-.04,1.29,.05,.073,wood),
            (.08,1.85,-.06,.063,wood),(.32,2.28,-.16,.042,limb),(.35,3.19,-.13,.021,limb)])
    for dx,y,dz,h in ((-1.17,1.54,.10,2.87),(.94,1.90,-.14,2.74),(-.54,1.91,-.51,3.35)):
        # Split each limb twice, keeping a dark, narrow fork against the sky.
        branch([(.08 if y>1.7 else .018,y,-.024,.055,wood),
                (dx*.23,y+.21,dz*.32,.046,wood),(dx*.59,y+.35,dz*.64,.034,limb),
                (dx*.84,y+.58,dz*.86,.026,limb),(dx,h,dz,.013,limb)])
        branch([(dx*.57,y+.35,dz*.63,.024,limb),(dx*.59,y+.59,dz*.71,.015,limb),
                (dx*.36,y+.94,dz+.05,.009,limb)])
        branch([(dx*.81,y+.56,dz*.84,.021,limb),(dx*1.22,y+.62,dz*.9,.013,limb),
                (dx*1.48,y+.92,dz+.07,.008,limb)])
    for dx,dy,dz,w,h,k in (
        (.52,3.27,.39,1.1,.95,.38),(-.88,3.02,.45,1,.71,.48),
        (.03,3.89,.15,1.48,1.07,.93),(1.01,2.87,-.11,.84,.61,.43),
        (-1.33,2.82,.02,.76,.46,.75),(-.56,3.17,-.52,1.1,.79,.77),
        (.44,3.14,-.59,.89,.68,.50),(-.66,2.64,-.37,.60,.41,.57),
        (.84,2.58,-.50,.51,.34,.62),(-.15,3.68,-.81,.75,.63,1)
    ):
        crown(x+side*dx*size,dy*size,z+dz*size,w*size,h*size,w*.74*size,
              mix('#557e76','#778869',k),mix('#a0b58e','#dae0a4',k),8 if abs(x)<5 else 6)
    # Small edge sprays interrupt the near silhouette. Save most of the
    # detail for the two trees visible from the seats.
    if abs(x)<5:
        for i in range(15):
            dx = rng.uniform(-1.62,1.5)
            dy = 2.45+.12*cos(dx*3.17)+rng.uniform(.05,.37)
            r = rng.uniform(.14,.32)
            crown(x+side*dx*size,dy*size,z+rng.uniform(-.47,.13),r,r*.7,r,
                  '#66866d',rng.choice(('#b5cb96','#98bc94','#dbd99f')),5)
    # A flush grate grounds the near tree when viewed through the door.
    box(x,-.008,z,1.07,.024,1.06,'#9b9d8b','t')
    for i in range(-3,4):
        box(x,.007,z+i*.13,.93,.005,.04,'#838b7f','t')


def street():
    panorama()
    for x,z,h,s in ((-3.86,7.15,.98,1),(3.66,7.28,1.04,-1),(-7.4,7.16,.91,1),(6.98,7.26,.89,-1)):
        tree(x,z,h,s)
    # Raised planting beds frame a break in the opposite row of shops.
    for x,width in ((-3.32,3.77),(4.72,3.06)):
        box(x,.069,12.97,width,.25,1.02,'#75685a','brl','#bfa587')
        box(x,.195,12.97,width+.032,.052,1.049,'#cdb793','brlt','#e8d1ab')
        for i in range(11):
            u = x-width*.37+i*.074*width
            v = .40+.07*sin(i*2.1)
            crown(u,v,12.98+rng.uniform(-.18,.18),.36,rng.uniform(.29,.52),.32,
                  '#4e7266',rng.choice(('#acbe78','#92b594','#b7c3a2')),6)


def frosting():
    # One continuous sheet in each sash. Brightness rolls off at the gaskets.
    # The material supplies transparency and a time-of-day tint in the room.
    for left,right,bottom,top in PANES:
        xs = [left+.001, left+.039, left+.20, (left+right)/2, right-.20, right-.039, right-.001]
        ys = [bottom+.001,bottom+.05,top-.05,top-.001]
        if bottom<1:
            ys.extend((.844,1.06,1.22,1.64,1.88))
            # Two slim safety etchings sit on the street side of the pane.
            # They share the same material and draw call.
            for y,h in ((.967,.009),(1.014,.042)):
                panel((left+right)*.5,y,4.996,right-left-.002,h,'#fffbed')
        for j,y in enumerate(sorted(ys)):
            row = []
            for x in reversed(xs):
                t = min(x-left,right-x,y-bottom,top-y)
                glint = exp(-((x+.48*y-.18)%2.8-1.4)**2/.078)
                c = mix('#b8d3d3','#e2f0fb',y/2.4)
                c = mix(c,'#ffffff',.96*glint)
                c = mix(c,'#a7c4c5',(.046-t)/.071)
                row.append(vert((x,y,4.992),c))
            if j:
                strip(prev,row)
            prev = row


def assemble(name, contacts=0):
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
    tree = BVHTree.FromPolygons(points, faces, all_triangles=True) if contacts else None
    rays = []
    for i in range(16):
        u = (i+.5)/16
        a = i*pi*(3-sqrt(5))
        rays.append((sqrt(u)*cos(a),sqrt(u)*sin(a),sqrt(1-u)))
    for v, c, out in zip(mesh.vertices,tints,layer.data):
        normal = v.normal.copy()
        assert normal.length > .99
        if v.index >= contacts:
            out.color = (*c,1)
            continue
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
    if contacts:
        # TEXCOORD_0 stores the lighting group and falloff without a texture.
        attr = mesh.attributes.new('StreetLight', 'FLOAT2', 'POINT')
        for i,v in enumerate(attr.data):
            v.vector = LIGHTS.get(i, (.25,0) if i>=contacts else (0,0))
    points.clear()
    faces.clear()
    tints.clear()
    return obj.data


def write_glb(meshes):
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

    nodes, blocks = [], []
    for i,mesh in enumerate(meshes):
        xyz = [yup(v.co) for v in mesh.vertices]
        assert len(xyz)<65536
        bounds = list(zip(*xyz))
        position = add('3f',xyz,'VEC3',5126,min=list(map(min,bounds)),max=list(map(max,bounds)))
        normals = add('3f',[yup(v.normal) for v in mesh.vertices],'VEC3',5126)
        colors = [tuple(channel(k) for k in c.color) for c in mesh.color_attributes['Glaze'].data]
        color = add('4B',colors,'VEC4',5121,normalized=True)
        indices = add('3H',[tuple(f.vertices) for f in mesh.polygons],'SCALAR',5123)
        primitive = dict(attributes=dict(POSITION=position,NORMAL=normals,COLOR_0=color),
                         indices=indices,material=i)
        if mesh.name == 'frame':
            values = [tuple(v.vector) for v in mesh.attributes['StreetLight'].data]
            primitive['attributes']['TEXCOORD_0'] = add('2f',values,'VEC2',5126)
        nodes.append(dict(name=mesh.name,mesh=i))
        blocks.append(dict(name=mesh.name,primitives=[primitive]))
        print(mesh.name,len(mesh.vertices),'vertices,',len(mesh.polygons),'triangles')
    document = dict(
        asset=dict(version='2.0',generator='Blender '+bpy.app.version_string),
        scene=0,scenes=[dict(nodes=[0,1])],nodes=nodes,meshes=blocks,
        materials=[dict(name='Shop',pbrMetallicRoughness=dict(roughnessFactor=.75,metallicFactor=.02)),
                   dict(name='Frost',alphaMode='BLEND',
                        pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,.37],roughnessFactor=.8,metallicFactor=0))],
        accessors=accessors,bufferViews=views,buffers=[dict(byteLength=len(data))])
    meta = json.dumps(document,separators=(',',':')).encode('utf8')
    meta += b' '*(-len(meta)%4)
    blob = (struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(data),len(meta),b'JSON')+
            meta+struct.pack('<I4s',len(data),b'BIN\0')+data)
    assert sum(len(m.polygons) for m in meshes) <= 10240 and len(blob) <= 314000
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    # Only publish the finished, watermarked version, even on rebuilds.
    with TemporaryDirectory(prefix='.shopfront-',dir=ROOT) as directory:
        packed = Path(directory) / OUTPUT.name
        packed.write_bytes(blob)
        public_id = OUTPUT.relative_to(ROOT / 'public').as_posix()
        run(['node','scripts/watermark-assets.mjs','--file',str(packed),'--id',public_id],
            cwd=ROOT,check=True)
        packed.replace(OUTPUT)
    print(OUTPUT.name,OUTPUT.stat().st_size,'bytes')


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    windows()
    contacts = len(points)
    street()
    frame = assemble('frame',contacts)
    frosting()
    glass = assemble('glass')
    write_glb([frame,glass])
