"""Yonsei Severance, Seoul Station. Rebuild the existing two-draw exterior with
node scripts/gen-seoul-station-plaza.mjs --severance-only
Blender 4.3, Pillow, fonts-noto-cjk, DejaVu Sans and gltfpack.

The 16-point base is game footprint OSM 443520736. Wikimedia Commons photos
39965498 (curtain wall), 39965492 (entrance) and 163397577 (ends) are visual
references only. The radius, lobby, rear elevation and lights are estimates.
"""
from math import atan2, cos, dist, pi, sin
from pathlib import Path
import json
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont


OUT = Path('public/models/heroes/yonsei-severance.glb')
BASE, BELT, CROWN, TOP = 4.66, 8.30, 98.45, 102.82
FLOORS, BAYS, SIDES = 22, 34, 18
PITCH, ROW = 6, 12
W, H = (BAYS + SIDES) * PITCH + 16, FLOORS * ROW + 64
LIGHT = (304, H-24, 304, H-24)


def atlases(folder):
    """Two rows of panes per floor. Broad metal bands on the end wings."""
    day = Image.new('RGB', (W, H), '#406178')
    night = Image.new('RGB', (W, H), '#05090c')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    for j in range(FLOORS):
        y = ROW*j
        for i in range(BAYS + SIDES):
            end = i >= BAYS
            x = 4 + PITCH*i + (8 if end else 0)
            k = (29*i + 13*j + i*j % 23) % 37
            if end:
                tone = '#52789e' if j < 17 else '#426486'
            else:
                # Cooler reflected sky above the floors nearest the street.
                ramp = ['#719dc4', '#6e99c2', '#6894bd', '#6089b2', '#5580a9']
                tone = ramp[min(4, max(0, (j-8)//3 + (k==0) - (k==1)))]
            d.rectangle((x, y, x+5, y+11), tone)
            d.line((x, y, x, y+11), '#5c7e9e' if not end else '#365574')
            d.line((x, y, x+5, y), '#94abc1' if not end else '#d2dfea')
            d.line((x, y+6, x+5, y+6), '#a3b8ca' if not end else '#426381')
            if k < 6:
                d.rectangle((x+1, y+7, x+5, y+7+k//3), '#899bad' if not end else '#597389')
            # Occupied desks cluster across adjacent panes. Their lintels stay dark.
            office = (i//3 * 13 + j*11 + (i//3 * j) % 31) % 19
            if (office < 6 and k > 4) or k == 23:
                tint = ['#b6c9d0', '#e2c497', '#9baab4', '#ddcdb7'][office % 4]
                n.rectangle((x+1, y+7, x+5, y+10-k%2), tint)
                n.line((x+1, y+10, x+5, y+10), '#514b42')
                if k % 3:
                    n.line((x+2, y+7, x+4, y+7), '#fff8e6')
            elif k < 7:
                n.point((x+3, y+7), '#8a8e84')
            if k < 4:
                d.point((x+3, y+7), '#b2c5cf')
    # The bottom rows hold the transom, entrance lettering and soffit light.
    for i in range(BAYS):
        x = 4 + PITCH*i
        d.rectangle((x, H-60, x+5, H-44), '#263744')
        d.rectangle((x+1, H-56, x+5, H-45), '#53616d')
        n.rectangle((x+1, H-54, x+5, H-46), '#807362' if i%5 else '#524e48')
    d.rectangle((0, H-40, 280, H-1), '#e2e4e3')
    n.rectangle((0, H-40, 280, H-1), '#716e67')
    kr = ImageFont.truetype('NotoSansCJK-Bold.ttc', 19, index=1)
    en = ImageFont.truetype('DejaVuSans-Bold.ttf', 11)
    for pen in (d, n):
        pen.text((140, H-27), '연세대학교 세브란스 빌딩', font=kr, anchor='mm', fill='#14213d')
        pen.text((140, H-10), 'YONSEI UNIVERSITY SEVERANCE BUILDING', font=en, anchor='mm', fill='#172542')
    d.rectangle((288, H-40, 320, H-8), '#ccc9bb')
    n.rectangle((288, H-40, 320, H-8), '#bfa680')
    # Brushed cap and panel joints behind the existing roof label.
    for i in range(18):
        x = 216 + 6*i
        d.rectangle((x, H-62, x+5, H-52), '#aab9c9' if i%3 else '#b5c3ce')
        d.line((x, H-62, x, H-52), '#93a7b8')
        n.rectangle((x, H-62, x+5, H-52), '#151c28')
    for im, key in ((day, 'day'), (night, 'night')):
        im.convert('P', palette=Image.Palette.ADAPTIVE, colors=32).save(folder/(key+'.png'), optimize=True)


class Layer:
    def __init__(self):
        self.xyz, self.uv, self.colors, self.normals = [], [], [], []

    def face(self, a, b, c, d, fill, normals=None):
        # Game x, z and elevation to Blender +Z up. CCW in the resulting frame.
        self.xyz.extend((p.x, -p.y, h) for p, h in (a, b, c, d))
        if isinstance(fill, str):
            self.colors.extend([tuple(v/255 for v in bytes.fromhex(fill)) + (1,)] * 4)
        else:
            l, t, r, bot = fill
            self.uv.extend([(l/W, 1-bot/H), (r/W, 1-bot/H), (r/W, 1-t/H), (l/W, 1-t/H)])
            self.normals.extend([(p.x, -p.y, 0) for p in normals] if normals else [(0, 0, 0)]*4)

    def wall(self, a, b, y, h, fill, normals=None):
        self.face((a, y), (b, y), (b, h), (a, h), fill, normals)

    def create(self, name, folder):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.xyz, [], [(i, i+1, i+2, i+3) for i in range(0, len(self.xyz), 4)])
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        mesh.materials.append(mat)
        p = mat.node_tree.nodes['Principled BSDF']
        if self.uv:
            uv = mesh.uv_layers.new()
            for pair, item in zip(self.uv, uv.data):
                item.uv = pair
            for polygon in mesh.polygons:
                polygon.use_smooth = True
            mesh.normals_split_custom_set(self.normals)
            for tex, socket in (('day', 'Base Color'), ('night', 'Emission Color')):
                n = mat.node_tree.nodes.new('ShaderNodeTexImage')
                n.image = bpy.data.images.load(str(folder/(tex+'.png')))
                mat.node_tree.links.new(n.outputs['Color'], p.inputs[socket])
            p.inputs['Emission Strength'].default_value = 1
            p.inputs['Roughness'].default_value = .23
            p.inputs['Metallic'].default_value = .24
        else:
            attr = mesh.color_attributes.new(name='Trim', type='BYTE_COLOR', domain='CORNER')
            for color, item in zip(self.colors, attr.data):
                item.color_srgb = color
            p.inputs['Base Color'].default_value = (1, 1, 1, 1)
            p.inputs['Roughness'].default_value = .43
            p.inputs['Metallic'].default_value = .18


def corners(pts):
    """Round the skin outside the existing footprint. Keep the mapped wall,
    the cut-ins at the ends and the band occupied by tower-names.json intact."""
    for i, p in enumerate(pts):
        a = (p - pts[i-1]).normalized()
        b = (pts[(i+1)%len(pts)] - p).normalized()
        n = Vector((a.y, -a.x))
        m = Vector((a.y+b.y, -a.x-b.x))/(1+a.dot(b))
        theta = atan2(a.cross(b), a.dot(b))
        cap = p + m*.065
        q = p + m*.46
        if theta < .04:
            yield [(q, None, cap)]
            continue
        c = cos(theta/2)
        # Leave room for the rounded inside edge above each stock corner.
        r = min(10 if i in (3, 11) else 1.8, (.46-.14*c)/(1-c))
        center = q - m*r
        steps = 4 if theta > .6 else 2
        arc = []
        for j in range(steps+1):
            t = theta*j/steps
            v = Vector((n.x*cos(t)-n.y*sin(t), n.x*sin(t)+n.y*cos(t)))
            arc.append((center+v*r, v, cap+(v-m)*r*.12))
        yield arc


def curtain(pts, glass, metal):
    ring = list(corners(pts))
    for start, finish in ((14, 16), (0, 6), (6, 8), (8, 14)):
        main = finish-start == 2
        # Each facade uses a continuous strip, including the half-round ends.
        strip = []
        for i in range(start, finish+1):
            arc = ring[i%16]
            lo, hi = (len(arc)//2 if i == start else 0), (len(arc)//2+1 if i == finish else len(arc))
            strip.extend(arc[lo:hi])
        lengths = [dist(a[0], b[0]) for a, b in zip(strip, strip[1:])]
        span = PITCH * (BAYS if main else SIDES)
        l = 4 + (0 if main else BAYS*PITCH+8)
        x = l+span
        total = sum(lengths)
        for (b, nb, cb), (a, na, ca), w in zip(strip, strip[1:], lengths):
            x0 = x-w*span/total
            normal = Vector((a.y-b.y, b.x-a.x)).normalized()
            na = na if na is not None else normal
            nb = nb if nb is not None else normal
            ns = (na, nb, nb, na)
            # Mirror the opposite sides to vary the occupied offices.
            a0, a1 = (l*2+span-x0, l*2+span-x) if start in (6, 8) else (x0, x)
            glass.wall(a, b, BELT, CROWN, (a0, 0, a1, H-64), ns)
            glass.wall(a, b, BASE, BELT, (x0-l+4, H-60, x-l+4, H-44), ns)
            metal.face((ca, BASE), (cb, BASE), (b, BASE), (a, BASE), '344552')
            metal.face((a, CROWN), (b, CROWN), (cb, CROWN+.14), (ca, CROWN+.14), '516275')
            scale = (106 if main else 78)/span
            glass.wall(ca, cb, CROWN+.14, TOP-.22, (217+(x0-l)*scale, H-61, 217+(x-l)*scale, H-53), ns)
            metal.wall(ca, cb, TOP-.22, TOP, 'e7ebea')
            x = x0


def entrance(pts, glass, metal):
    """Six upper column sections and the deep light-box canopy on the station side."""
    u = (pts[14]-pts[0]).normalized()
    n = Vector((-u.y, u.x))
    center = (pts[14]+pts[0])*.5

    def pos(x, d):
        return center + x*u + d*n

    def face(l, r, y, h, d, c):
        metal.wall(pos(l, d), pos(r, d), y, h, c)

    def horizontal(l, r, a, b, y, mat, color):
        mat.face((pos(l, a), y), (pos(r, a), y), (pos(r, b), y), (pos(l, b), y), color)

    # The lintel spans the column heads. Give it a return for oblique views.
    face(-17.35, 17.35, 8.16, 8.39, 1.76, 'ccd4d9')
    horizontal(-17.35, 17.35, .22, 1.76, 8.16, metal, '344350')
    horizontal(-17.35, 17.35, 1.76, .22, 8.39, metal, '7d8996')
    for a, b in ((pos(-17.35, .22), pos(-17.35, 1.76)), (pos(17.35, 1.76), pos(17.35, .22))):
        metal.wall(a, b, 8.16, 8.39, '96a4b3')
    for sign in (-1, 1):
        face(sign*17-.07, sign*17+.07, 5.36, 8.17, .65, 'ced5d9')
    for k in range(-9, 10):
        face(k*1.78-.04, k*1.78+.04, 5.38, 8.13, .54, '182630')
    for i in range(6):
        p = pos((i-2.5)*5.46, 1.08)
        ring = [p + .57*Vector((cos(k*pi/6), sin(k*pi/6))) for k in range(12)]
        for a, b in zip(ring, ring[1:]+ring[:1]):
            metal.wall(b, a, 5.39, 7.99, 'dbdddb')
            metal.wall(b, a, 7.99, 8.16, '859099')
    # Chamfered corners, side returns, light wells behind the thin fascia.
    sides = [(18.65, .04), (18.65, 3.62), (18.52, 3.95), (18.19, 4.08)]
    left = [pos(-x, d) for x, d in sides]
    right = [pos(x, d) for x, d in sides]
    outline = left + right[::-1]
    for a, b in zip(outline, outline[1:]):
        for y, h, c in ((BASE, 4.75, '314153'), (4.75, 5.33, 'e0e3e5'), (5.33, 5.43, '7e8893')):
            metal.wall(a, b, y, h, c)
    for j in range(len(sides)-1):
        a, b, c, d = left[j], right[j], right[j+1], left[j+1]
        metal.face((a, BASE), (b, BASE), (c, BASE), (d, BASE), '444c56')
        metal.face((d, 5.43), (c, 5.43), (b, 5.43), (a, 5.43), '71808b')
    for i in range(-3, 4):
        for j in range(3):
            x = 5.46*i + 1.52*(j-1)
            for a, b in ((.72, 1.96), (2.09, 3.43)):
                horizontal(x-.71, x+.71, a, b, BASE-.04, glass, LIGHT)
        for sign in (-1, 1):
            x = i*5.46 + sign*2.27
            if 3.2 < abs(x) < 18.1:
                face(x-.024, x+.024, 4.75, 5.33, 4.10, '778694')
    glass.wall(pos(-3.18, 4.13), pos(3.18, 4.13), 4.62, 5.49, (5, H-38, 275, H-1))


def build():
    pts = list(map(Vector, json.loads(sys.argv[sys.argv.index('--')+1])))
    assert len(pts) == 16 and 51 < dist(pts[0], pts[14]) < 52 and pts[0].x < -30
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass, metal = Layer(), Layer()
    curtain(pts, glass, metal)
    entrance(pts, glass, metal)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        atlases(folder)
        glass.create('YonseiSeverance_glow', folder)
        metal.create('YonseiSeverance_panel', folder)
        raw = folder/'severance.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_image_format='AUTO')
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', OUT, '-cc', '-vp', '15'], check=True)
        print('Yonsei Severance', OUT.stat().st_size, 'bytes, ', (len(glass.xyz)+len(metal.xyz))//2, 'triangles')


build()
