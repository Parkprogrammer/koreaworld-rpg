"""Seoul Square, west elevation. Run node scripts/gen-seoul-station-plaza.mjs --square-only.
Requires Blender 4.3, Pillow, DejaVu Sans Bold and gltfpack. Retains the chunk envelope and shops.
Proportions from Wikimedia Commons, File:서울스퀘어 2024.jpg and media grid
from File:LG전자, 서울스퀘어 ‘G2’ 조명광고 실시 (10809779595).jpg.
The terracotta shades, reveals, side elevations and bay spacing are estimates.
The light drawing is original, not a recording of a real programme.
"""
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

OUT = Path("public/models/heroes/seoul-square.glb")
BAYS = 50
SWATCHES = 6  # Side glass has office light only.
W, H = (BAYS + SWATCHES) * 12, 352
TOP, BELT, FOOT = 77.6, 13.3, 4.66


def media(i, j):
    # A full moon over two blue ridges and its broken reflection on the Han.
    u = i + .5
    if ((u - 31) / 4.8)**2 + ((j - 5) / 3.1)**2 < 1:
        return '#ffdc86'
    ridge = round(10 - 2*math.cos(.33*u) + .65*math.cos(.68*u))
    near = round(12 + 1.7*math.cos(.27*u))
    if j == near:
        return '#37a5be'
    if j == ridge and j < near:
        return '#7082df'
    if j == 14:
        return '#3c729e'
    if j > 14 and abs(u - 31) < 2 + (j % 3) and (i + 3*j) % 4:
        return '#efae55'
    if j > 14 and (i*i + 7*j) % 19 < 3:
        return '#3978a4'
    return None


def atlases(folder):
    day = Image.new('RGB', (W, H), '#493c36')
    night = Image.new('RGB', (W, H), 'black')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    for i in range(BAYS + SWATCHES):
        for j in range(22):
            podium = j >= 20
            x = i * 12
            y = 280 + 20 * (j - 20) if podium else j * 14
            end = y + (19 if podium else 13)
            k = (i*17 + j*13 + (i*j % 29)) % 53
            d.rectangle((x, y, x+11, end), '#8e4833' if podium else '#a7724f')
            # Recessed dark aluminium reveal, reflective transom and roller blinds.
            a, b = (x+4, x+7) if podium else (x+2, x+9)
            d.rectangle((a, y, b, end), '#623f32' if podium else '#28292b')
            top, bot = y+(3 if podium else 1), end-(3 if podium else 1)
            d.rectangle((a, top, b, bot), '#19202a')
            glass = ['#48535a', '#51626a', '#5a6468', '#677479'][k % 4]
            d.rectangle((a+1, top+1, b-1, bot-1), glass)
            d.line((a, bot-3, b, bot-3), '#303339')
            if k < 10:
                d.rectangle((a+1, top+1, b-1, top+2+k//3), '#96948b')
            c = media(i, j) if i < BAYS and not podium else None
            if not c and k < (12 if podium or i >= BAYS else 3):
                c = '#d7bb87' if k % 2 else '#96a9b4'
            if c:
                n.rectangle((a+1, top+1, b-1, bot-1), c)
                n.line((a, bot-3, b, bot-3), '#17181c')
    # The sign sits on the lower belt, not on the exposed edge of the chunk roof.
    font = ImageFont.truetype('DejaVuSans-Bold.ttf', 20)
    d.rectangle((0,320,W-1,H-1), '#ab6844')
    for pen, fill in [(d, '#fff1cc'), (n, '#ffd998')]:
        pen.text((110, 336), 'SEOUL SQUARE', fill=fill, font=font, anchor='mm')
    for im, name in [(day, 'panes'), (night, 'river')]:
        im.convert('P', palette=Image.Palette.ADAPTIVE, colors=48).save(folder/(name+'.png'), optimize=True)


class Batch:
    def __init__(self):
        self.xyz, self.uv, self.colors = [], [], []

    def quad(self, pts, tint=None, uv=None):
        self.xyz.extend(pts)
        if tint:
            self.colors.extend([tuple(v/255 for v in bytes.fromhex(tint))+(1,)]*4)
        if uv:
            l, b, r, t = uv
            self.uv.extend([(l, b), (r, b), (r, t), (l, t)])

    def create(self, name, folder):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.xyz, [], [(i, i+1, i+2, i+3) for i in range(0, len(self.xyz), 4)])
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        mesh.materials.append(mat)
        nodes = mat.node_tree.nodes
        p = nodes['Principled BSDF']
        if self.uv:
            layer = mesh.uv_layers.new()
            for uv, item in zip(self.uv, layer.data):
                item.uv = uv
            for tex, socket in [('panes', 'Base Color'), ('river', 'Emission Color')]:
                n = nodes.new('ShaderNodeTexImage')
                n.image = bpy.data.images.load(str(folder/(tex+'.png')))
                mat.node_tree.links.new(n.outputs['Color'], p.inputs[socket])
            p.inputs['Emission Strength'].default_value = 1
            p.inputs['Roughness'].default_value = .26
            p.inputs['Metallic'].default_value = .29
        else:
            attr = mesh.color_attributes.new(name='Kiln', type='BYTE_COLOR', domain='CORNER')
            for col, item in zip(self.colors, attr.data):
                item.color_srgb = col
            p.inputs['Base Color'].default_value = (1, 1, 1, 1)
            p.inputs['Roughness'].default_value = .78


def elevation(a, b, bays, glass, stone):
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    w = math.hypot(dx, dz)
    dx, dz = dx/w, dz/w
    step = (w-1.68)/bays

    def point(u, y, relief):
        return x+dx*u-dz*relief, -z-dz*u-dx*relief, y

    def panel(l, r, y, h, d):
        return [point(l, y, d), point(r, y, d), point(r, h, d), point(l, h, d)]

    def pier(l, r, y, h, d, color):
        q, base = panel(l, r, y, h, d), panel(l, r, y, h, .082)
        stone.quad(q, color)
        for j in range(4):
            k = (j+1)%4
            stone.quad([base[j], base[k], q[k], q[j]], '774c38' if j != 2 else 'cea284')

    # Edges use the solid return, so no pole of exposed stock glass at corners.
    for i in range(bays+1):
        u = .84 + i*step
        l = u-.27*step if i else -.095
        r = u+.27*step if i < bays else w+.095
        pier(l, r, BELT, TOP, .35, ['c28b60','c18a60','bb835a'][i % 3])
    for y, h, d, col in [(FOOT,FOOT+.2,.28,'8f5138'), (8.7,8.85,.28,'b77d5a'),
                        (12.65,BELT,.39,'ab6844'), (BELT,BELT+.17,.43,'e1b883'),
                        (TOP,79.5,.36,'bd875b'), (79.5,79.76,.44,'dfb98b')]:
        pier(-.11, w+.11, y, h, d, col)
    for i in range(bays+1):
        u = .84 + i*step
        l, r = (u-.28*step if i else -.09), (u+.28*step if i < bays else w+.09)
        stone.quad(panel(l, r, FOOT, 12.65, .18), '995136')
    if bays == BAYS:
        glass.quad(panel(w/2-5, w/2+5, 12.29, 13.67, .5),
                   uv=(6/W, 2/H, 214/W, 30/H))
        strips = [(0, bays, 0)]
    else:
        strips = [(i, min(bays, i+SWATCHES), BAYS) for i in range(0, bays, SWATCHES)]
    for start, stop, offset in strips:
        x0, x1 = .84 + step*start, .84 + step*stop
        for y, h, btm, top in [(FOOT, BELT, 32, 72), (BELT, TOP, 72, H)]:
            glass.quad(panel(x0, x1, y, h, .115), uv=(12*offset/W, btm/H, 12*(offset+stop-start)/W, top/H))


def build():
    pts = json.loads(sys.argv[sys.argv.index('--')+1])
    assert len(pts) == 37 and pts[0][1] - pts[1][1] > 100
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass, stone = Batch(), Batch()
    for i, count in [(0, BAYS), (1,19), (36,19)]:
        elevation(pts[(i+1) % len(pts)], pts[i], count, glass, stone)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        atlases(folder)
        glass.create('Seoul Square | window light', folder)
        stone.create('Seoul Square | terracotta', folder)
        raw = folder/'square.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_image_format='AUTO')
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', OUT, '-cc', '-vp', '15'], check=True)
        print('Seoul Square', OUT.stat().st_size, 'bytes,', (len(stone.xyz)+len(glass.xyz))//2, 'triangles')


build()
