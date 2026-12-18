"""Yonsei Severance, Seoul Station. Rebuild the existing two-draw exterior with
node scripts/gen-seoul-station-plaza.mjs --severance-only
Blender 4.3, Pillow, fonts-noto-cjk, DejaVu Sans and gltfpack.

The 16-point base is game footprint OSM 443520736. Wikimedia Commons photos
39965498 (curtain wall and name on the station side), 39965492 (entrance)
and 163397577 (returns) are visual references only. The left side of
https://bitzro-partners.com/seoul-square-renovation/ shows the staggered
bands at dusk. Radius, lobby, rear elevation and lights are estimates.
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
# Mapped roof is 147.179 m. Local origin is DEM 43.37 m minus 1.19 m.
BASE, BELT, CROWN, TOP = 4.66, 8.30, 100.70, 104.98
FLOORS, BAYS, SIDES = 22, 34, 18
PITCH, ROW = 6, 12
W, H = (BAYS + SIDES) * PITCH + 16, FLOORS * ROW + 64
FULL = (4, 265, 324, 289)
BLANK = (283, 308, 323, 324)
TRANSOM = (228, 292, 324, 303)
LIGHT = (228, 308, 276, 324)
ENTRANCE = (3, 292, 221, 325)


def lettering(d, n):
    """The entrance and crown have different text and line breaks.
    Plain inset discs mark the position of the two relief medallions."""
    kr = ImageFont.truetype('NotoSansCJK-Bold.ttc', 17, index=1)
    en = ImageFont.truetype('DejaVuSans-Bold.ttf', 8)
    for pen, stone, seam, dark, rim in ((d, '#e2e4e3', '#c3cbd3', '#132542', '#ffffff'),
                                        (n, '#7b8397', '#676f82', '#0c1429', '#a4b9ce')):
        pen.rectangle((0, 264, W-1, H-1), stone)
        for a, b, w, h in (FULL, BLANK):
            for x in range(a, w, 8):
                pen.line((x, b, x, h), seam)
        for x, y in ((58, 277), (20, 309)):
            pen.ellipse((x-8, y-8, x+8, y+8), fill=dark)
            pen.ellipse((x-6, y-6, x+6, y+6), outline=stone)
            pen.ellipse((x-4, y-4, x+4, y+4), fill=seam)
        for dy, color in ((1, rim), (0, dark)):
            pen.text((69, 277+dy), '연세대학교 세브란스', font=kr, anchor='lm', fill=color)
            pen.text((30, 303+dy), '연세대학교 세브란스 빌딩', font=kr, anchor='lm', fill=color)
        pen.text((219, 273), 'YONSEI UNIVERSITY', font=en, anchor='lm', fill=dark)
        pen.text((219, 281), 'SEVERANCE', font=en, anchor='lm', fill=dark)
        pen.text((30, 317), 'YONSEI UNIVERSITY SEVERANCE BUILDING', font=en, anchor='lm', fill=dark)


def atlases(folder):
    """Two 328 px maps, shared by body, lobby and illuminated soffit."""
    day = Image.new('RGB', (W, H), '#304864')
    night = Image.new('RGB', (W, H), '#03070f')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    # Reflect a cooler open sky up high. Near street level, bands of
    # neighbouring facades interrupt the transparent lower panes.
    def grade(high, low, band):
        return tuple(round(h + (l-h)*band) for h, l in zip(high, low))

    for j in range(FLOORS):
        y = ROW*j
        cold = j < 11
        for i in range(BAYS + SIDES):
            end = i >= BAYS
            x = 4 + PITCH*i + (8 if end else 0)
            k = (29*i + 13*j + i*j % 23) % 37
            rim = max(0, 3-i, i-BAYS+4) if not end else 2
            band = min(1, (j + rim + (k==9))/(FLOORS-1))
            sky = grade((107, 153, 195), (34, 64, 88), band)
            line = grade((151, 173, 196), (72, 98, 124), band)
            edge = grade((70, 103, 139), (25, 44, 65), band)
            d.rectangle((x, y, x+5, y+11), sky)
            d.line((x, y+1, x+5, y+1), edge)
            d.line((x, y, x, y+11), edge)
            d.line((x, y+6, x+5, y+6), line)
            if end:
                # Projecting wings have bright metal ribbons. The broad
                # centre has fine horizontal joints, not white spandrels.
                d.line((x, y, x+5, y), '#f0f1ed')
                d.line((x, y+1, x+5, y+1), '#b4c4d4')
            else:
                d.line((x, y, x+5, y), line)
            if k < 8:
                d.line((x+1, y+8, x+4, y+8), line)
            # Neighbouring workstations share ceiling strips. Curtains,
            # natural gaps and desk silhouettes break up the long runs.
            bay = (i+(j*7)%5)//5
            office = (bay*23+j*11+(bay*j*37)%31) % 13
            n.rectangle((x, y, x+5, y+11), grade((12, 46, 91), (4, 8, 10), band))
            if end:
                n.line((x, y, x+5, y), '#647080')
            if (office < (4 if j < 2 else 6) and k > 4) or k == 19:
                light, fill = (('#e1f2ff', '#8bafc7') if cold or office == 2 else
                               ('#fffbea', '#cec195') if j > 16 else ('#fffbea', '#b6bab2'))
                n.rectangle((x+1, y+6, x+5, y+10), fill)
                n.line((x+1, y+6, x+5, y+6), light)
                n.line((x+2, y+7, x+4, y+7), light)
                if k % 4:
                    n.rectangle((x+1, y+9, x+1+k%4, y+10), '#454744')
                if k % 7 == 0:
                    n.rectangle((x+3, y+6, x+5, y+9), '#5f737e')
            elif k < 4:
                n.line((x+3, y+7, x+4, y+7), '#8a8e84')

    lettering(d, n)
    for pen, socket, panel, glow in ((d, '#283848', '#556976', '#c9c4b5'),
                                      (n, '#101c2d', '#7d735f', '#eee1c3')):
        pen.rectangle(TRANSOM, socket)
        for k in range(16):
            x = TRANSOM[0] + 6*k
            pen.rectangle((x+1, 295, x+5, 302), panel)
            if k % 3:
                pen.line((x+1, 295, x+5, 295), glow)
        pen.rectangle(LIGHT, socket)
        for k in range(3):
            for y in (308, 316):
                x = LIGHT[0] + 16*k
                pen.rectangle((x+1, y+1, x+14, y+6), glow)
    for im, key in ((day, 'day'), (night, 'night')):
        im.convert('P', palette=Image.Palette.ADAPTIVE, colors=64).save(folder/(key+'.png'), optimize=True)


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
        for polygon in mesh.polygons:
            polygon.use_smooth = True
        mesh.normals_split_custom_set(self.normals)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        mesh.materials.append(mat)
        p = mat.node_tree.nodes['Principled BSDF']
        if self.uv:
            uv = mesh.uv_layers.new()
            for pair, item in zip(self.uv, uv.data):
                item.uv = pair
            for tex, socket in (('day', 'Base Color'), ('night', 'Emission Color')):
                n = mat.node_tree.nodes.new('ShaderNodeTexImage')
                n.image = bpy.data.images.load(str(folder/(tex+'.png')))
                mat.node_tree.links.new(n.outputs['Color'], p.inputs[socket])
            p.inputs['Emission Strength'].default_value = 1
            p.inputs['Roughness'].default_value = .27
            p.inputs['Metallic'].default_value = .18
        else:
            attr = mesh.color_attributes.new(name='Trim', type='BYTE_COLOR', domain='CORNER')
            for color, item in zip(self.colors, attr.data):
                item.color_srgb = color
            p.inputs['Base Color'].default_value = (1, 1, 1, 1)
            p.inputs['Roughness'].default_value = .43
            p.inputs['Metallic'].default_value = .18


def corners(pts):
    """Round the skin outside the existing footprint. Return the top lip
    inside the existing roof so the playable cap closes the whole opening."""
    for i, p in enumerate(pts):
        a = (p - pts[i-1]).normalized()
        b = (pts[(i+1)%len(pts)] - p).normalized()
        n = Vector((a.y, -a.x))
        m = Vector((a.y+b.y, -a.x-b.x))/(1+a.dot(b))
        theta = atan2(a.cross(b), a.dot(b))
        cap = p - m*.045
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
            arc.append((center+v*r, v, cap+(v-m)*r*.18))
        yield arc


def curtain(pts, glass, metal):
    ring = list(corners(pts))
    for start in range(0, 16, 2):
        finish = start + 2
        main = start in (6, 14)
        # Keep the module width on the curved ends close to that of the
        # front instead of stretching the side texture over both returns.
        strip = []
        for i in range(start, finish+1):
            arc = ring[i%16]
            lo, hi = (len(arc)//2 if i == start else 0), (len(arc)//2+1 if i == finish else len(arc))
            strip.extend(arc[lo:hi])
        lengths = [dist(a[0], b[0]) for a, b in zip(strip, strip[1:])]
        wing = start in (2, 10)
        span = PITCH * (BAYS if main else SIDES if wing else SIDES//2)
        l = 4 + (0 if main else BAYS*PITCH+8)
        if start in (4, 8):
            l += span
        x = l+span
        total = sum(lengths)
        for (b, nb, cb), (a, na, ca), w in zip(strip, strip[1:], lengths):
            x0 = x-w*span/total
            normal = Vector((a.y-b.y, b.x-a.x)).normalized()
            na = na if na is not None else normal
            nb = nb if nb is not None else normal
            ns = (na, nb, nb, na)
            # Mirror the opposite sides to vary the occupied offices.
            a0, a1 = (l*2+span-x0, l*2+span-x) if start in (6, 8, 10, 12) else (x0, x)
            glass.wall(a, b, BELT, CROWN, (a0, 0, a1, H-64), ns)
            def segment(tile):
                left, top, right, bottom = tile
                scale = (right-left)/span
                return left+(x0-l)*scale, top, left+(x-l)*scale, bottom

            glass.wall(a, b, BASE, BELT, segment(TRANSOM), ns)
            metal.face((ca, BASE), (cb, BASE), (b, BASE), (a, BASE), '344552')
            # One continuous, correctly oriented name faces Seoul Station.
            # The wings and the back carry only the silver joint pattern.
            glass.wall(a, b, CROWN, TOP-.14, segment(FULL if start==14 else BLANK), ns)
            metal.wall(a, b, TOP-.14, TOP, 'e7ebea', ns)
            metal.face((a, TOP), (b, TOP), (cb, TOP), (ca, TOP), '7a8491')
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
    # Recessed bronze strip and bright lip under the glass lintel.
    face(-17.32, 17.32, 7.94, 8.16, .54, '151f2a')
    face(-17.36, 17.36, 8.21, 8.26, 1.77, 'f4f6f5')
    for i in range(6):
        p = pos((i-2.5)*5.46, 1.08)
        ring = [p + .57*Vector((cos(k*pi/6), sin(k*pi/6))) for k in range(12)]
        for a, b in zip(ring, ring[1:]+ring[:1]):
            n1, n2 = (b-p).normalized(), (a-p).normalized()
            ns = (n1, n2, n2, n1)
            metal.wall(b, a, 5.39, 7.99, 'dbdddb', ns)
            metal.wall(b, a, 7.99, 8.16, '859099', ns)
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
    # Frames on the soffit separate the six luminous panes in each bay.
    for i in range(-3, 4):
        x = i*5.46
        horizontal(x-2.28, x+2.28, .72, 3.43, BASE-.04, glass, LIGHT)
        for sign in (-1, 1):
            edge = i*5.46 + sign*2.32
            horizontal(edge-.032, edge+.032, .49, 3.64, BASE-.05, metal, 'b5b7b0')
            x = i*5.46 + sign*2.27
            if 3.2 < abs(x) < 18.1:
                face(x-.024, x+.024, 4.75, 5.33, 4.10, '778694')
    glass.wall(pos(-3.18, 4.13), pos(3.18, 4.13), 4.62, 5.49, ENTRANCE)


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
