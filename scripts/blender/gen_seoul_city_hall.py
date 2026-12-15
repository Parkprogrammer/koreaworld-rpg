"""Seoul City Hall and Metropolitan Library, in metres, south at glTF +Z.

blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_seoul_city_hall.py

The game keeps its combined 76 by 68 metre collision envelope. Dimensions,
surface appearance and night lighting are estimates. See seoul_city_hall.md.
All textures are generated here. No photographs, videos or fonts are embedded.
"""
from math import pi, sin, cos, hypot
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/heroes/seoul-city-hall.glb'
UP, FRONT, EAST = (0, 1, 0), (0, 0, 1), (1, 0, 0)
UV = ((0, 0), (1, 0), (1, 1), (0, 1))
TILES = {}


def maps(path):
    """Two matching 512 px atlases. Insets keep borders clear under mip filtering."""
    surfaces = np.zeros((512, 512, 4), dtype=np.float32)
    emission = np.zeros_like(surfaces)
    rng = np.random.default_rng(1926)
    y, x = np.mgrid[0:64, 0:64]
    u, v = np.clip((x - 3) / 57, 0, 1), np.clip((y - 3) / 57, 0, 1)
    noise = rng.normal(0, 1.8, (64, 64))
    edge = np.minimum.reduce((u, 1-u, v, 1-v))
    diag = np.minimum(abs(u-v), abs(u+v-1))
    wash = .28 + .72 * np.exp(-((u-.5)**2 / (.09+.24*v) + (v/.83)**2))

    def rgb(r, g, b, scale=1):
        return np.asarray([r, g, b]) * np.asarray(scale)[..., None]

    def tile(key, albedo, lamp=0):
        i = len(TILES)
        assert i < 64 and key not in TILES
        a, b = 64*(i % 8), 64*(i // 8)
        TILES[key] = (a + 3.5, b + 3.5)
        for dest, color in [(surfaces, albedo), (emission, lamp)]:
            dest[b:b+64, a:a+64, :3] = np.clip(color, 0, 255) / 255
            dest[b:b+64, a:a+64, 3] = 1

    # Pointed granite ashlar, fluted pilasters and the uplight falloff.
    grain = (noise * 1.75 + .9 * np.sin(x/4) + 1.7 * np.cos(y/5)) / 255
    for key, tone, rows, bright in [
        ('base', (150, 144, 134), 5, .56), ('pier', (184, 176, 161), 6, 1),
        ('dressed', (205, 198, 184), 4, .83), ('joint', (111, 105, 95), 0, .24),
        ('cap', (218, 212, 196), 0, .83), ('lintel', (156, 149, 135), 0, .51),
        ('tower', (166, 161, 148), 4, .79),
    ]:
        scalar = 1 + grain
        if rows:
            seam = (v * rows + .03) % 1
            scalar *= np.where(seam < .083, .77, np.where(seam < .17, 1.04, 1))
            if key != 'pier':
                vert = (u * 3 + .5 * np.floor(v * rows) + .03) % 1
                scalar *= np.where(vert < .055, .74, 1)
            else:
                scalar *= 1 - .07*(np.cos(30*u)**24)
        tile(key, rgb(*tone, scalar), rgb(139, 103, 70, wash * bright * scalar))

    for key, c, e in [
        ('recess', (38, 44, 47), 0), ('bronze', (99, 58, 33), (59, 38, 15)),
        ('brass', (219, 178, 110), (196, 133, 71)), ('trim', (62, 73, 79), 0),
        ('frame', (103, 124, 131), 0), ('aluminium', (180, 198, 205), 0),
        ('steel', (129, 148, 155), 0), ('tile', (98, 131, 120), 0),
        ('patina', (98, 144, 134), (34, 54, 50)), ('clock', (26, 43, 60), (31, 45, 66)),
        ('ivory', (255, 244, 212), (255, 220, 161)), ('ice', (179, 214, 223), (147, 210, 240)),
        ('amber', (243, 228, 186), (248, 180, 102)), ('coping', (151, 154, 153), 0),
    ]:
        tile(key, c, e)
    tile('vents', rgb(70, 86, 92, .68 + .32 * np.sin(y/2)**4))
    tile('roof', rgb(146, 161, 165, np.where((x % 12) < 1, .69, .98 + grain)))

    # Library glazing, interior transoms and unevenly lit rooms.
    for i in range(6):
        bars = (abs(u-.5) < .026) | (abs(v-.69) < .024) | (edge < .036)
        fac = .68 + .42*v + .04 * np.cos(6*u+i)
        lamp = [(52, 39, 30), (179, 132, 79), (204, 173, 122), (118, 89, 58), (30, 39, 45), (166, 151, 127)][i]
        tile('sash'+str(i), rgb(58, 81, 88, np.where(bars, .51, fac)),
             rgb(*lamp, np.where(bars, .16, (.56 + .35 * v) * np.where(v > .83, .62, 1))))

    # Faceted structural glazing. Each tile is folded again in the actual mesh.
    for i in range(16):
        tone, room = divmod(i, 4)
        scale = .72 + tone*.154 + .085*abs(u-v)
        scale *= np.where(edge < .021, .37, np.where(diag < .025, .48, 1))
        c = rgb(80, 121, 133, scale)
        # A continuous cool wash with occasional office strips behind the grid.
        ambient = rgb(59, 129, 160, (.42 + .4*v) * (.77 + .08*tone))
        lamps = [(0,0,0), (29, 39, 35), (76, 58, 39), (154, 81, 26)]
        light = np.where((v > .33) & (v < .78), .72, .04)
        light *= np.where((abs(u-.5) < .023) | (abs(u-.5) > .46), .24, 1)
        light += np.where((v > .73) & (v < .8) & (abs(u-.5) < .37), .55, 0)
        glow = ambient + rgb(*lamps[room], light)
        glow *= np.where((diag < .022) | (edge < .027), .1, 1)[..., None]
        tile('wave'+str(i), c, glow)
    for i in range(6):
        bars = (edge < .027) | (abs(v-.18) < .033) | (abs(u-.5) < .017)
        tile('office'+str(i), rgb(77, 102, 116, np.where(bars, .51, .75 + .17*v + .043*i)),
             rgb(135, 166, 177, np.where(bars, .11, [.12, .14, .75, .17, .52, .11][i])))
    for i in range(4):
        f = np.where((edge < .032) | ((u*4) % 1 < .057), .57, 1)
        tile('rim'+str(i), rgb(148, 176, 183, f * (.67+.1*i)),
             rgb(106, 191, 225, f*(.36+.12*i)))

    def save(name, data):
        img = bpy.data.images.new(name, width=512, height=512, alpha=False)
        img.pixels.foreach_set(data.ravel())
        img.filepath_raw = str(path / (name + '.png'))
        img.file_format = 'PNG'
        img.save()
        return img
    return save('CivicStoneAndGlass', surfaces), save('Evening', emission)


class Batch:
    """One indexed primitive per material. Author all positions in glTF space."""
    def __init__(self, label, rough, metal, lit):
        self.label, self.rough, self.metal, self.lit = label, rough, metal, lit
        self.points, self.polygons, self.uv = {}, [], []

    def face(self, pts, tile, normal, uv=UV):
        a, b, c = map(Vector, pts[:3])
        if (b-a).cross(c-a).dot(Vector(normal)) < 0:
            pts, uv = pts[::-1], uv[:len(pts)][::-1]
        self.polygons.append([self.points.setdefault((x, -z, y), len(self.points)) for x, y, z in pts])
        px, py = TILES[tile]
        self.uv.extend(((px + u*57)/512, (py + v*57)/512) for u, v in uv[:len(pts)])

    def block(self, x, y, z, w, h, d, tile):
        # y is the base, consistent with the procedural hero builders.
        v = [(x + i*w/2, y + j*h, z + k*d/2)
             for j in (0, 1) for i, k in [(-1, 1), (1, 1), (1, -1), (-1, -1)]]
        for k, n in enumerate([FRONT, EAST, (0, 0, -1), (-1, 0, 0)]):
            a = (k+1) % 4
            self.face([v[k], v[a], v[a+4], v[k+4]], tile, n)
        self.face(v[4:], tile, UP)
        self.face(v[:4], tile, (0, -1, 0))

    def panel(self, x, y, z, w, h, tile):
        self.face([(x + (u-.5)*w, y + v*h, z) for u, v in UV], tile, FRONT)

    def stroke(self, a, b, breadth, tile):
        x, y, z = a
        u, v, _ = b
        s = breadth / (2*hypot(u-x, v-y))
        dx, dy = (y-v)*s, (u-x)*s
        self.face([(x-dx,y-dy,z), (u-dx,v-dy,z), (u+dx,v+dy,z), (x+dx,y+dy,z)], tile, FRONT)

    def finish(self, textures):
        mesh = bpy.data.meshes.new(self.label)
        mesh.from_pydata(list(self.points), [], self.polygons)
        mesh.update()
        uv = mesh.uv_layers.new(name='Atlas')
        assert len(uv.data) == len(self.uv)
        uv.data.foreach_set('uv', np.asarray(self.uv, dtype=np.float32).ravel())
        mat = bpy.data.materials.new(self.label)
        mat.use_nodes = True
        mat.use_backface_culling = True
        tree = mat.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = self.rough
        shader.inputs['Metallic'].default_value = self.metal
        for name, img in zip(['Base Color', 'Emission Color'] if self.lit else ['Base Color'], textures):
            node = tree.nodes.new('ShaderNodeTexImage')
            node.image = img
            tree.links.new(node.outputs['Color'], shader.inputs[name])
        if self.lit:
            shader.inputs['Emission Strength'].default_value = 1
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.label, mesh)
        bpy.context.collection.objects.link(obj)


shell = Batch('Structure', .72, .08, False)
metal = Batch('Alloy', .37, .61, False)
stone = Batch('DressedGranite', .84, .02, True)
glass = Batch('CurtainWall', .24, .49, True)
lamps = Batch('ClockAndUplights', .46, .28, True)
LIB = -4.8


def text(label, x, y, z, w, h):
    curve = bpy.data.curves.new('Letters', 'FONT')
    curve.font = bpy.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
    curve.body, curve.space_character, curve.resolution_u = label, 1.23, 2
    obj = bpy.data.objects.new('letters', curve)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
    x0, y0, dx, dy = min(xs), min(ys), max(xs)-min(xs), max(ys)-min(ys)
    for face in mesh.polygons:
        lamps.face([(x + ((xs[i]-x0)/dx-.5)*w, y + ((ys[i]-y0)/dy-.5)*h, z)
                    for i in face.vertices], 'brass', FRONT)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def clock():
    """Bronze bezel, dark dial, radial Roman numerals and a fixed pair of hands."""
    y, z = 17.75, 32.6
    def p(r, t, d):
        return LIB+r*sin(t), y+r*cos(t), z+d

    for i in range(48):
        a, b = i*pi/24, (i+1)*pi/24
        lamps.face([p(0, 0, .19), p(1.19, a, .19), p(1.19, b, .19)], 'clock', FRONT)
        for r, s, d, e, tile in [(1.16, 1.21, .19, .25, 'brass'), (1.21, 1.26, .25, .24, 'bronze'),
                                 (1.26, 1.28, .24, .08, 'brass'), (1.28, 1.28, .08, -.6, 'trim')]:
            lamps.face([p(r,a,d), p(r,b,d), p(s,b,e), p(s,a,e)], tile,
                       (sin(a), cos(a), 0) if r == s else FRONT)
    for i, roman in enumerate(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']):
        a = i*pi/6
        def mark(t, r):
            return LIB+r*sin(a)+t*cos(a), y+r*cos(a)-t*sin(a), z+.224
        for j, letter in enumerate(roman):
            cx = (j + .5 - len(roman)/2)*.125
            if letter == 'I':
                lamps.stroke(mark(cx,.86), mark(cx,1.12), .04, 'ivory')
            else:
                for sign in [-1, 1]:
                    lamps.stroke(mark(cx-(.045*sign if letter == 'X' else 0), .86),
                                 mark(cx+.045*sign, 1.12), .038, 'ivory')
    for t, length, width in [(-1.02, .64, .092), (1.05,.91,.059)]:
        lamps.stroke(p(-.18,t,.265), p(length,t,.265), width, 'ivory')
    lamps.block(LIB, y-.07, z+.282, .14, .14, .045, 'brass')


def library_bay(a, b, seed):
    """Bays follow both straight wings and the rounded corners, including returns."""
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    length = hypot(dx, dz)
    nx, nz = -dz/length, dx/length
    out = (nx, 0, nz)

    def at(t, y, depth):
        return x+dx*t+nx*depth, y, z+dz*t+nz*depth

    def layer(batch, l, r, low, high, depth, key):
        batch.face([at(l,low,depth), at(r,low,depth), at(r,high,depth), at(l,high,depth)], key, out)

    layer(shell, 0, 1, -6, 17.45, -.08, 'recess')
    layer(stone, 0, 1, -6, .14, .03, 'joint')
    for l, r in [(0,.32),(.68,1)]:
        layer(stone, l, r, .14, 3.31, .04, 'base')
    for l, r in [(0,.277),(.723,1)]:
        layer(stone, l, r, 3.28, 15.6, .092, 'pier')
    for u, v, batch, lo, hi, d in [(.32, .68, stone, .14, 3.31, .04), (.277,.723, stone, 3.28,15.6,.092)]:
        for t, side in [(u, 1), (v,-1)]:
            batch.face([at(t,lo,-.069),at(t,lo,d),at(t,hi,d),at(t,hi,-.069)], 'joint', (dx*side,0,dz*side))
    for k, y in enumerate([.43, 4, 8.11, 12.21]):
        l = .32 if k == 0 else .28
        height = 2.04 if k == 0 else 2.76
        layer(glass, l, 1-l, y, y+height, -.045, 'sash'+str((k*7 + seed*11) % 6))
        layer(metal, .48, .52, y, y+height, -.006, 'trim')
        layer(metal, l, 1-l, y+height*.66, y+height*.66+.056, -.01, 'frame')
        layer(stone,l,1-l,y-.18,y,-.012,'cap')
        layer(stone,l,1-l,y+height, y+height+(.77 if k == 0 else .6 if k == 3 else 1.2), -.02,'lintel')
    for k, (low, high, depth, key) in enumerate([(3.23,3.49,.17,'cap'),(15.48,15.72,.24,'cap'),
                                               (15.73,15.91,.16,'joint'),(15.91,17.54,.11,'tower'),(17.54,17.65,.2,'cap')]):
        layer(stone, 0, 1, low, high, depth, key)
        if k in [0,1,4]:
            stone.face([at(0, low, -.11), at(1, low, -.11), at(1, low, depth), at(0, low, depth)], 'joint', (0,-1,0))
            stone.face([at(0, high, -.11), at(1, high, -.11), at(1, high, depth), at(0, high, depth)], key, UP)
    # Keep the silhouette vertices shared at each change of bearing.
    shell.face([at(0,17.55,0), at(1,17.55,0), (LIB,17.55,20)], 'coping', UP)


def library():
    # 7 window bays on each side of the civic entrance, then chamfered corners.
    z = 30.65
    for i in range(21):
        if i < 7 or i >= 14:
            x = LIB + (i-10.5)*2.39
            library_bay((x, z), (x+2.39,z), i)
    for side in [-1,1]:
        x = LIB+side*25.095
        points = [(x + side*4.45*sin(i*pi/6), z-4.45+4.45*cos(i*pi/6)) for i in range(4)]
        points.extend((x + side*4.45, 26.2-i*2.43) for i in range(1,8))
        if side < 0:
            points.reverse()
        for i,(a,b) in enumerate(zip(points,points[1:])):
            library_bay(a, b, i+22)
    for i in range(22):
        x = LIB+29.545-i*59.09/22
        library_bay((x,9.19),(x-59.09/22,9.19),i+32)
    # Opaque backing casts a shadow even where the outer stone is floodlit.
    shell.block(LIB,-6,19.88,50.2,23.52,21.18,'joint')
    shell.block(LIB,-6,17.69,58.84,23.52,16.73,'joint')
    shell.block(LIB,-6,30.48,16.94,23.39,2.2,'lintel')
    # The projecting central bay retains its original window rhythm, no seasonal banner.
    for i in range(-3,4):
        x = LIB+i*2.38
        stone.block(x-.85,7.41,31.72,.71,8.58,.84,'pier')
        stone.block(x+.85,7.41,31.72,.71,8.58,.84,'pier')
        for j in range(2):
            y = 7.76+j*4.1
            glass.panel(x,y,31.66,1.04,3.15,'sash'+str((i+3+j)%6))
            stone.block(x,y+3.16,31.73,1.07,.94,.24,'lintel')
        stone.block(x,15.92,31.68,2.385,1.74,1.04,'dressed')
    stone.block(LIB,17.61,31.37,8.82,.98,1.78,'tower')
    stone.block(LIB,18.53,31.37,8.97,.18,1.86,'cap')
    # Copper hip roof and lantern above a square tower with a recessed clerestory.
    shell.block(LIB,17.54,24.1,8.56,5.04,9.1,'tower')
    stone.block(LIB,17.57,28.69,8.53,5.14,.36,'tower')
    for side in [-1,1]:
        stone.block(LIB+side*3.88,17.56,24.23,1.23,4.36,9.67,'tower')
        stone.block(LIB+side*3.88,21.7,24.23,1.32,.26,9.87,'cap')
        for i in range(5):
            glass.block(LIB+side*4.51,18.7,21.28+i*1.33,.09,1.78,.61,'sash3')
    for i in range(-2,3):
        glass.panel(LIB+i*.86,18.63,28.91,.59,1.87,'sash3')
    stone.block(LIB,20.53,28.96,4.73,.14,.19,'lintel')
    for base, height, span, key in [(22.55,.34,9.08,'lintel'),(22.87,.64,9.41,'dressed'),(23.51,.19,9.58,'cap')]:
        stone.block(LIB,base,24.17,span,height,span,key)
    for i in range(4):
        a = i*pi/2
        nx, nz = cos(a), sin(a)
        def roofpoint(u,t, lift=0):
            r = 4.8-4.2*t
            return LIB + r*(nx-u*nz), 23.68+1.64*t+lift, 24.17 + r*(nz+u*nx)
        lamps.face([roofpoint(-1,0),roofpoint(1,0),roofpoint(1,1),roofpoint(-1,1)],'patina',(nx,1,nz))
        for k in range(-6,7):
            metal.face([roofpoint(k/6-.01,.012,.03),roofpoint(k/6+.01,.012,.03),
                        roofpoint(k/6,1,.04)], 'trim', (nx,1,nz))
    metal.block(LIB,25.27,24.17,1.28,.36,1.28,'trim')
    lamps.block(LIB,25.63,24.17,.66,.93,.66,'patina')
    metal.block(LIB,26.56,24.17,.92,.21,.92,'trim')
    metal.block(LIB,26.77,24.17,.23,.75,.23,'trim')
    clock()
    doorway()


def doorway():
    for side in [-1,1]:
        x = LIB+side*6.29
        stone.block(x,-6,31.66,4.14,13.58,1.35,'dressed')
        for offset in [-.68,.68]:
            for y, h in [(.85,1.92),(3.49,2.86)]:
                glass.panel(x+offset,y,32.38,.65,h,'sash4')
                stone.block(x+offset,y-.11,32.4,.91,.16,.28,'cap')
        stone.block(LIB+side*3.7,0,31.79,1.42,5.69,1.36,'dressed')
        for i in range(4):
            stone.block(LIB+side*(3.09+i*.21),.28,32.51-i*.073,.16,4.19+i*.2,.21,'cap')
    stone.block(LIB,5.11,31.76,9.4,2.31,1.26,'dressed')
    for i in range(4):
        stone.block(LIB,4.42+i*.195,32.5-i*.073,6.32+i*.41,.17,.27,'cap')
    stone.block(LIB,7.33,31.76,16.97,.23,1.94,'cap')
    for i in range(22):
        stone.block(LIB+(i-10.5)*.38,7.07,32.51,.23,.27,.32,'cap')
    lamps.panel(LIB,5.59,32.466,6.22,1.14,'bronze')
    text('서울도서관', LIB,6.17,32.49,4.12,.69)
    for i in range(-1,2):
        x = LIB+i*2.00
        lamps.block(x,.48,31.83,1.98,3.96,.49,'bronze')
        for j in [-1,1]:
            glass.panel(x+j*.44,1.03,32.091,.72,2.44,'sash1')
            lamps.block(x+j*.125,1.69,32.16,.071,.64,.087,'brass')
        glass.panel(x,3.67,32.097,1.61,.63,'sash3')
    for i in range(5):
        stone.block(LIB,.465-i*.13,32.28+i*.359,8.86+i*.14,.155,.431,'dressed')
    for side in [-1,1]:
        stone.block(LIB+side*4.61,0,32.92,.49,.77,1.72,'dressed')
        lamps.block(LIB+side*4.61,.77,33.33,.28,.11,.29,'amber')


# Front description, (height, forward offset, depth of the lateral wave).
# Closely spaced rows describe the curled lip at the top of the facade.
PROFILE = [(0, 1.5, .82), (3.8, 1.5, .84), (7.6, 1.65, .98), (11.4, 1.82, 1.03),
           (15.2, 2.08, 1.26), (19, 2.38, 1.45), (22.8, 2.91, 1.64),
           (26.6, 3.56, 1.88), (30.4, 4.48, 2.28), (34.2, 5.88, 2.46),
           (38, 7.59, 2.58), (41.8, 9.5, 2.78), (45.6, 11.73, 2.84),
           (49.4, 13.79, 2.76), (52.8, 15.61, 2.61), (55.78, 16.75, 2.29),
           (57.2,17.09,2.14), (58.38,17.14,2.05), (59.47,16.87,1.93),
           (60.5,16.23,1.75), (61.36,15.26,1.53), (62.03,13.84,1.41), (62.38,12.31,1.28)]
COLS, DEPTH = 30, 13
REAR = -30.89


def crest(i, j):
    t = i/COLS
    y, z, wave = PROFILE[j]
    inset = .65 + 2.2*max(0, 1-y/43)
    return Vector((-36.2+inset+(73.8-2*inset)*t,
                   y+max(0,y-27)*.031*sin(pi*t*1.07),
                   z + wave*cos(pi*(1.32*t+.29)) + .83*sin(pi*t*2)))


def bay_corners(i, j):
    return crest(i,j), crest(i+1,j), crest(i+1,j+1), crest(i,j+1)


def curtain():
    shell.block(0,-6,-14.94,74.2,6.07,32.32,'base')
    shell.block(0,.04,-15.97,65.71,53.98,29,'recess')
    shell.block(0,53.9,-10.35,65.71,7.87,38.78,'recess')
    for j in range(len(PROFILE)-1):
        for i in range(COLS):
            corners = bay_corners(i,j)
            a,b,c,d = corners
            n = (b-a).cross(d-a).normalized()
            if j < 15:
                # A shallow centre fold changes the view reflected by each triangle.
                middle = (a+b+c+d)/4 - n*(.059 + .023*((i+j) % 3))
                # The rolled upper floors face down. The lower bays see the bright plaza.
                tone = round(2.6 - .23*j + .65*sin(i*.37+j*.19) + .3*cos(i*.86))
                room = ((i//3)*17 + j*19 + j*(i//3)*5) % 13
                office = 0 if j >= 12 or room < 7 else 1 if room < 10 else 2 if room < 12 else 3
                code = 'wave'+str(4*max(0,min(3,tone)) + office)
                for k in range(4):
                    nxt = (k+1)%4
                    glass.face([corners[k],corners[nxt],middle], code, n, [UV[k],UV[nxt],(.5,.5)])
            else:
                glass.face(corners,'rim'+str(min(3,(j-15)//2)),n)
            # Raised mullions cross the fold continuously. Night cove follows the brow.
            metal.face([a+n*.03, a+(b-a)*.039+n*.03, d+(c-d)*.039+n*.03, d+n*.03], 'trim', n)
            metal.face([a+n*.059,b+n*.059,b+(c-b)*.033+n*.059,a+(d-a)*.033+n*.059],'trim',n)
            if j in (15,19):
                lamps.face([a+n*.071,b+n*.071,b+(c-b)*.096+n*.071,a+(d-a)*.096+n*.071], 'ice', n)
    for side in [-1,1]:
        col = 0 if side < 0 else COLS
        def edge(j, q):
            x,y,z = crest(col,j)
            return Vector((x + side*.58*sin(pi*q)*max(0,1-y/62),y,z + q*(REAR-z)))
        for j in range(len(PROFILE)-1):
            for i in range(DEPTH):
                u,v = i/DEPTH, (i+1)/DEPTH
                pts = [edge(j,u), edge(j,v), edge(j+1,v), edge(j+1,u)]
                code = 'office'+str((i*3+j*7)%6) if j<15 else 'rim1'
                glass.face(pts, code, (side,0,0))
                if j < 15:
                    shift = Vector((side*.11, 0, 0))
                    metal.face([pts[0]+shift,pts[0]+(pts[1]-pts[0])*.052+shift,
                                pts[3]+(pts[2]-pts[3])*.052+shift,pts[3]+shift], 'trim', (side,0,0))
                if j in (1,5,9,13,15):
                    shift = Vector((side*.07,0,0))
                    metal.face([pts[0]+shift,pts[1]+shift,pts[1]+shift+Vector((0,.18,0)),
                                pts[0]+shift+Vector((0,.18,0))], 'aluminium', (side,0,0))
    for j in range(len(PROFILE)-1):
        for i in range(COLS):
            pts = [(v.x,v.y,REAR) for v in bay_corners(i,j)]
            glass.face(pts,'office'+str((i*3+j*5+i*j)%6) if j<15 else 'rim0', (0,0,-1))
    top = len(PROFILE)-1
    for i in range(COLS):
        a,b = crest(i,top),crest(i+1,top)
        metal.face([a,b,(b.x,b.y,REAR),(a.x,a.y,REAR)], 'roof', UP)
    for i, x in enumerate([-22, 0, 22]):
        for k,depth in enumerate([-19.7,-5.6]):
            metal.block(x,62,depth,18.1,3.04,8,'steel')
            shell.block(x,63.85,depth+4.07,17.58,1.27,.28,'vents')
            metal.block(x,65,depth,18.77,.27,8.75,'aluminium')
            for off in range(-8,9,2):
                metal.block(x+off,63.81,depth+4.26,.113,1.26,.13,'trim')
    metal.block(.1,64.92,-19.7,3.26,1.09,4.01,'steel')
    metal.block(.1,66,-19.7,.18,1.95,.18,'trim')
    # Exposed east lobby, facing the plaza.
    shell.block(30.14,-.13,.38,12.58,5.98,2.39,'recess')
    for i in range(6):
        glass.panel(25.17+i*1.97,.1,1.71,1.85,4.88,'office2')
        metal.block(24.2+i*1.97,.1,1.81,.079,5.35,.21,'aluminium')
    metal.block(30.14,5.38,2.8,12.86,.29,4.51,'steel')
    lamps.block(30.14,5.26,4.95,12.43,.116,.116,'ice')


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory() as temp:
        path = Path(temp)
        textures = maps(path)
        library()
        curtain()
        for group in [shell, metal, stone, glass, lamps]:
            group.finish(textures)
        raw = path / 'hall.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_animations=False, export_cameras=False, export_lights=False)
        subprocess.run([ROOT/'node_modules/.bin/gltfpack', '-i', raw, '-o', OUT,
                        '-km', '-vp', '16', '-vt', '14', '-vn', '8'], check=True)


if __name__ == '__main__':
    export()
