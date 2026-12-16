"""Sejong Center, Grand Theater, Sejong-daero 175, Seoul. MIT.

Build with Blender 4.3 from the project root, then compress a copy.
  blender -b -t 1 --python-exit-code 1 -P scripts/blender/walk_sejong.py -- raw.glb
  cp raw.glb sejong-center.glb
  node scripts/compress-heroes.mjs sejong-center.glb
  Refresh the mesh signature after compression with scripts/watermark-assets.mjs.

Reference views only. No photos or third-party texture data are used in this model.
  https://www.sejongpac.or.kr/portal/main/contents.do?menuNo=200505
  https://www.sejongpac.or.kr/portal/main/contents.do?menuNo=200674
  https://www.sejongpac.or.kr/portal/main/contents.do?menuNo=200357
    Sejong Center, undated east elevation and twilight view from above the square,
    facility diagram. Six columns, two vestibules, five front steps, paired screens.
  https://ko.wikipedia.org/wiki/파일:Sejong_Center_for_the_Performing_Arts(20240413).jpg
    Apr 2024 from SE, south terrace, three columns, flaring caps and fascia joints.
  https://commons.wikimedia.org/wiki/File:Night_view_of_the_Sejong_Center_in_May_2025.jpg
    May 2025 from SE, lighting slots, rafter ends and the setback below each pier.
  https://commons.wikimedia.org/wiki/File:Nightview_of_the_Gwanghwamun_Square_2024.jpg
    Dec 2024 from above SE, stage tower, pitched hall, rooftop service wings.
  https://commons.wikimedia.org/wiki/File:Sejong_Center_and_MOFA_along_Sejong-daero_in_2020.jpg
    Sep 2020 from NE, north return and grouped narrow lights. Later views take
    precedence for the top of the stage tower and the plaza after reconstruction.
  https://en.wikipedia.org/wiki/File:Sejongcultctr.jpg
    Undated evening from SE, diamond screen below the interlocking fretwork.

Local metres, +X east to the square, +Y up and +Z south. The loader supplies
37.572615 N, 126.975650 E, yaw +0.019 and the centre DEM sample (40.70 m).
The shell follows the existing sejong-center outline and four collision boxes
(public/data/landmarks-meta.json, OSM/Overture, ODbL). The south public stair,
square, street furniture and neighbouring buildings have separate footprints.
No raised walk surfaces are registered here. Keep all low steps inside x=54.
Footing depth accommodates the uneven height_-1_-1.bin tile below the SW wing.

approxDims and estimated facade. Bay spacing, proportions and setbacks are
estimated by cross-checking the visible corners, roof and column centres in
several views, not survey data. Back wall, plant, hidden side doors and night
levels are inferred. Original abstract reliefs, fretwork and unlettered light
boxes replace the artworks, display programme, event lighting and advertising.
Mesh and material export adapted from scripts/gwanghwamun/gen_square.py (MIT).
"""

from math import cos, pi, sin, sqrt
from pathlib import Path
import sys

import bpy
from mathutils import Vector
import numpy as np


# Geometry shares the local axes of the collision records. The small transverse
# offset centres the portico between the unequal north and south roof limits.
AXIS = .22
LANDING = .79
SOFFIT = 19.08
PITCH = 6.80
FOOT = -3.80
PIER = 53.18
INNER = 23.08
OUTER = 31.18
LOBBY = 42.56
STONE = 0xe2dcd1
PALE = 0xede7dc
SHADE = 0xc0b9ad
GRANITE = 0xc6c2b9
PEWTER = 0x9c968a
BRONZE = 0x675749
BRASS = 0xbba381
FRAME = 0x393637
RECESS = 0x282931
GLASS = 0x39454d
ROOF = 0x49504f
UP = (0, 1, 0)
DOWN = (0, -1, 0)
EAST = (1, 0, 0)
WEST = (-1, 0, 0)
SOUTH = (0, 0, 1)
NORTH = (0, 0, -1)


def swatch(c):
    rgb = ((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255)
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
                 for v in rgb)


def texture(name, rgb):
    """Store procedural sRGB pixels directly in the blend data, no image files."""
    h, w, _ = rgb.shape
    im = bpy.data.images.new(name, w, h, alpha=False)
    pixels = np.ones((h, w, 4), np.float32)
    pixels[:, :, :3] = np.clip(rgb, 0, 255) / 255
    im.pixels.foreach_set(pixels.ravel())
    im.pack()
    return im


def masonry():
    """Random bond ashlar, two different course heights, dressed edges and speckle."""
    rng = np.random.default_rng(1978)
    y, x = np.mgrid[0:128, 0:256]
    k = np.full(x.shape, 245.0)
    for i, (a, b) in enumerate(zip((0, 36, 64, 99), (36, 64, 99, 128))):
        shift = (0, 34, 10, 47)[i]
        u = (x + shift) % 256
        for j in range(4):
            px = (u >= j * 64) & (u < (j + 1) * 64) & (y >= a) & (y < b)
            k[px] += rng.integers(-7, 7)
        k[(y >= a) & (y < b) & (u % 64 == 0)] -= 45
        k[(y >= a) & (y < b) & (u % 64 == 1)] += 6
        k[y == a] -= 43
        k[y == a + 1] += 7
    # The grain repeats inside the bonded stone courses. Keep the coarse
    # variation while avoiding a full atlas of independent high frequencies.
    k += np.tile(rng.integers(-2, 3, (32, 32)), (4, 8)) * 2
    k += np.rint(1.5 * np.cos((x + y * 2) * pi / 16))
    return texture('Dressed_granite', np.repeat(k[:, :, None], 3, axis=2))


def fretwork():
    """A continuous diagonal key fret. Small bevel and occlusion in a repeating cell."""
    n = 240
    y, x = np.mgrid[:n, :n].astype(float) / n
    u, v = (x + y) * 5, (y - x) * 5
    # Each half of a long rail ends in a stepped hook. Alternating the
    # handedness of adjacent cells joins the tips across the tile boundary.
    bars = [(0, 0, 1, 0), (1, -1, 1, 0), (1, -1, 2, -1), (2, -1, 2, 2.5)]
    dist = np.full(x.shape, 5.)
    for i, j in ((0, 0), (5, 5), (0, 5), (5, 0)):
        a, b = (u - i + 5) % 10 - 5, (v - j + 5) % 10 - 5
        if i != j:
            b = -b
        for _ in range(4):
            for x0, y0, x1, y1 in bars:
                d = np.maximum(np.maximum(x0 - a, a - x1), np.maximum(y0 - b, b - y1))
                dist = np.minimum(dist, d)
            a, b = b, -a
    strip = np.clip((.195 - dist) * 27, 0, 1)
    bevel = np.clip(2.7 * (np.roll(strip, -2, 0) - np.roll(strip, 2, 0)), -1, 1)
    shaded = np.roll(strip, (4, -3), (0, 1))
    def paint(panel, metal, shade):
        k = strip * (1 - .25 * np.abs(bevel) - .18 * bevel)
        return (np.array(panel) * ((1 - strip) * (1 - shade * shaded))[:, :, None]
                + np.array(metal) * k[:, :, None])
    return (texture('Bronze_keys', paint((54, 44, 39), (244, 226, 198), .48)),
            texture('Key_reflections', paint((58, 23, 9), (166, 94, 45), .3)))


def lamp_ramp():
    """UV selects the night brightness independently of the daylight tint."""
    # The coloured soffit casts a cooler band above the warm pendants.
    # Sample three strips through one second UV set on the existing glow
    # batch. The original granite remains on the daylight coordinates.
    rgb = np.zeros((192, 256, 3), float)
    ramp = np.linspace(0, 1, 256)[:, None]
    # The shafts and piers traverse the gradient vertically. Hard boundaries
    # here read as stripes half way up a continuous piece of stone.
    stops = [[236, 232, 219], [255, 209, 147], [122, 216, 227]]
    hue = np.stack([np.interp(np.arange(54), [7, 24, 40], band)
                    for band in zip(*stops)], axis=1)
    rgb[:54] = ramp * hue[:, None]
    # Procedural view through four panes, with warm pools under the ceiling
    # fixtures, a second row of surrounds and dim reflections on the floor.
    # Keep a gutter around the three light ramps for mip filtering.
    y, x = np.mgrid[:128, :256]
    dx = (x + 32) % 64 - 32.
    k = 45 + y * .43 - 27 * (y < 31)
    k += 31 * np.exp(-((dx/19)**2 + ((y - 64)/48)**2))
    k -= 36 * ((y > 30) & (y < 99) & ((x + 13) % 51 < 4))
    k -= 23 * ((y >= 86) & (y <= 94))
    k -= 19 * ((x + 9) % 33 < 2)
    k += 17 * ((y > 24) & (y < 40)) + 14 * ((y > 95) & (y < 103))
    k += 39 * np.exp(-(dx/17)**2) * np.exp(-((y-22)/16)**2)
    k += 94 * ((y > 111) & (y < 117) & (abs(dx) < 17))
    k += 35 * np.exp(-((dx/26)**2 + ((y-114)/14)**2))
    rgb[64:] = np.clip(k, 18, 246)[:, :, None] * [1., .80, .56]
    rgb[54:64] = rgb[64]
    return texture('Porch_lighting', rgb)



class Mesh:
    """One glTF primitive. Face hints keep backface culling on, including returns."""
    def __init__(self, name, rough, metal):
        self.name = name
        self.rough = rough
        self.metal = metal
        self.v, self.f, self.c, self.uv = [], [], [], []
        self.lamp_uv = []

    def face(self, pts, c, normal, k=1., uv=None, light=.65, granite=None, lobby=None):
        n = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0]))
        assert n.length_squared > 1e-12, (self.name, pts)
        if uv is None:
            if self is stone:
                a = max(range(3), key=lambda i: abs(n[i]))
                uv = [((z if a == 0 else x) / 5.2, (z if a == 1 else y) / 2.98)
                      for x, y, z in pts]
            elif self is glow:
                uv = [(light, .5)] * len(pts)
        if self is glow:
            self.lamp_uv.extend(lobby or [(x, y * .25) for x, y in uv])
            uv = granite or [(.14, .16)] * len(pts)
        start = len(self.v)
        order = tuple(range(start, start + len(pts)))
        self.f.append(order if n.dot(Vector(normal)) > 0 else order[::-1])
        r, g, b = swatch(c)
        for j, (x, y, z) in enumerate(pts):
            self.v.append((x, -z, y))
            t = k[j] if isinstance(k, (tuple, list)) else k
            self.c.append((r * t, g * t, b * t, 1))
            if uv is not None:
                self.uv.append(uv[j])

    def box(self, x0, x1, z0, z1, y0, y1, c, k=1., omit='', light=.65):
        assert x0 < x1 and z0 < z1 and y0 < y1
        a, b, d, e = (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)
        A, B, D, E = (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)
        for key, pts, n, tint in (
                ('n', (a, b, B, A), NORTH, .98), ('s', (e, d, D, E), SOUTH, 1.),
                ('w', (e, a, A, E), WEST, .98), ('e', (b, d, D, B), EAST, 1.),
                ('t', (A, B, D, E), UP, 1.04), ('b', (a, b, d, e), DOWN, .76)):
            if key not in omit:
                self.face(pts, c, n, k * tint, light=light)

    def export(self, img=None, emission=None, strength=1.):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        me.update()
        assert not me.validate(), self.name
        idx = np.empty(len(me.loops), dtype=np.int32)
        me.loops.foreach_get('vertex_index', idx)
        vc = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        vc.data.foreach_set('color', np.asarray(self.c, np.float32)[idx].ravel())
        if self.uv:
            assert len(self.uv) == len(self.v)
            me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(self.uv, np.float32)[idx].ravel())
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        nt = mat.node_tree
        p = nt.nodes['Principled BSDF']
        p.inputs['Metallic'].default_value = self.metal
        p.inputs['Roughness'].default_value = self.rough
        color = nt.nodes.new('ShaderNodeVertexColor')
        color.layer_name = 'Col'
        source = color.outputs['Color']
        if img:
            tx = nt.nodes.new('ShaderNodeTexImage')
            tx.image = img
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1
            nt.links.new(tx.outputs['Color'], mix.inputs[6])
            nt.links.new(source, mix.inputs[7])
            source = mix.outputs[2]
        nt.links.new(source, p.inputs['Base Color'])
        if emission:
            tx = nt.nodes.new('ShaderNodeTexImage')
            tx.image = emission
            if self.lamp_uv:
                coords = me.uv_layers.new(name='Lighting')
                coords.data.foreach_set('uv', np.asarray(self.lamp_uv, np.float32)[idx].ravel())
                me.uv_layers.active_index = 0
                ref = nt.nodes.new('ShaderNodeUVMap')
                ref.uv_map = coords.name
                nt.links.new(ref.outputs['UV'], tx.inputs['Vector'])
            nt.links.new(tx.outputs['Color'], p.inputs['Emission Color'])
            p.inputs['Emission Strength'].default_value = strength
        me.materials.append(mat)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)
        return sum(len(f) - 2 for f in self.f)


stone = Mesh('Sejong_Granite', .8, .01)
# Both the cool opaque panes and the bronze surrounds are reflective.
# Give them one PBR batch, distinct vertex tints and the same shadow pass.
trim = glass = Mesh('Sejong_Bronze_and_glass', .46, .25)
keys = Mesh('Sejong_Fret_glow', .56, .18)
glow = Mesh('Sejong_Lobby_glow', .32, .13)


class Face:
    """Coordinates along an elevation (u), outwards (d), and above datum (y)."""
    def __init__(self, side):
        self.side = side
        self.back = {"E":"w", "N":"s", "W":"e", "S":"n"}[side]
        self.normal = {'E': EAST, 'W': WEST, 'N': NORTH, 'S': SOUTH}[side]
        self.sign = -1 if side in 'WN' else 1

    def point(self, d, u, y):
        if self.side in 'EW':
            return (self.sign * d, y, AXIS + u)
        return (u, y, AXIS + self.sign * d)

    def panel(self, mesh, d, u0, u1, y0, y1, c, **kwargs):
        pts = [self.point(d, u, y) for u, y in ((u0, y0), (u1, y0), (u1, y1), (u0, y1))]
        mesh.face(pts, c, self.normal, **kwargs)

    def block(self, mesh, d0, d1, u0, u1, y0, y1, c, k=1., omit='', light=.65):
        a = self.point(d0, u0, y0)
        b = self.point(d1, u1, y1)
        mesh.box(min(a[0], b[0]), max(a[0], b[0]), min(a[2], b[2]), max(a[2], b[2]),
                 y0, y1, c, k, omit, light)

    def returns(self, mesh, d0, d1, u0, u1, y0, y1, c, k=1., sill=False):
        """Reveal between a projecting surround and the back of an opening."""
        for u, s in ((u0, 1), (u1, -1)):
            normal = SOUTH if self.side in 'EW' else EAST
            mesh.face([self.point(d, u, y) for d, y in
                       ((d0, y0), (d1, y0), (d1, y1), (d0, y1))],
                      c, Vector(normal) * s, k)
        for y, n in ((y0, UP), (y1, DOWN)):
            if sill and n == UP:
                continue  # covered by the projecting stone nose
            mesh.face([self.point(d, u, y) for d, u in
                       ((d0, u0), (d1, u0), (d1, u1), (d0, u1))],
                      c, n, k * (1.07 if y == y0 else .62))


front, rear, north, south = (Face(i) for i in 'EWNS')


def podium():
    """Ground-level steps terminate at the east collision plane, inside the path."""
    # Four irregular footprints meet inside the building. Vertical footings absorb
    # the gradient, from about -1.9 m below the SW wing to +1.45 m on the west.
    for x0, x1, z0, z1, y in ((36, 51.97, AXIS - 35.3, 34.2, LANDING),
                              (-22, 36, -36.45, 34.1, LANDING),
                              (-58.81, -22, -36.16, 12, 1.74),
                              (-51, -22, 12, 25.48, 1.05)):
        stone.box(x0, x1, z0, z1, FOOT, y, GRANITE, omit='b')
    # Use shallow treads, with the last riser sunk just beneath the live terrain.
    for i in range(5):
        a, b = 51.97 + i * .404, 51.97 + (i + 1) * .404
        level = LANDING - .173 * i
        front.block(stone, a, b, -31.34, 31.34, -.46, level, GRANITE, .89, 'wbt')
        # Facets follow the real steps. Let light fall off towards the square
        # and taper outside the screen wall. No additional light or overlay.
        for lo, hi in ((-31.34, -19), (-19, 19), (19, 31.34)):
            vertices = [front.point(d, u, level) for d, u in ((a,lo),(b,lo),(b,hi),(a,hi))]
            wash = [((.29 - .074*(x - 51.97)) * (1 if abs(z) < 20 else .27), .5)
                    for x, _, z in vertices]
            glow.face(vertices, GRANITE, UP, .93, uv=wash,
                      granite=[(x/5.2, z/2.98) for x, _, z in vertices])
        front.panel(trim, b + .004, -31.32, 31.32, level - .061, level - .023, PEWTER)
        front.block(trim, b - .057, b + .006, -31.35, 31.35, level - .026, level + .0025,
                    0xd8d4ca, omit='wbe')
        # Only the projecting granite lip picks up the lobby spill at
        # eye level. Leave the recessed risers and the joint below dark.
        for lo, hi in ((-31.35, -19), (-19, 19), (19, 31.35)):
            edge = [(.88 * (.29 - .074*(b - 51.97)) * (1 if abs(u) < 20 else .27), .5)
                    for u in (lo, hi, hi, lo)]
            front.panel(glow, b + .006, lo, hi, level - .026, level + .0025, 0xd8d4ca, uv=edge)
    # The north flight wraps the return. The public grand stair south of the hall
    # is outside this model. Only the high landing and its cheeks belong here.
    for i in range(5):
        a, b = 35.3 + i * .45, 35.3 + (i + 1) * .45
        y = LANDING - .165 * (i + 1)
        north.block(stone, a, b, 36, 51.96, -.54, y, GRANITE, omit='b')
    south.block(stone, 24.32, 33.9, 18.57, 36.02, .785, 5.93, SHADE, omit='b')
    south.block(stone, 24.32, 34.39, 36.02, 42.3, .785, 5.93, SHADE, omit='b')
    for i in range(4):
        y = 5.93 + i * .162
        south.block(stone, 29.38 - .36 * i, 29.74 - .36 * i, 18.56, 39.15,
                    5.91, y + .162, GRANITE, omit='b')
    south.block(stone, 24, 28.3, 18.55, 39.15, 5.92, 6.58, GRANITE, omit='b')
    for j in range(4):
        x0 = 36.03 + 4.25 * j
        x1 = x0 + 4.25
        y = 6.98 - 1.35 * j
        south.block(stone, 34.4, 39, x0, x1, FOOT, y, GRANITE, omit='b')
        south.block(trim, 34.38, 39.04, x0, x1, y, y + .1, SHADE, omit='b')
        south.block(trim, 34.83, 38.61, x0 + .32, x1 - .32, y + .1, y + .29,
                    0x637444, omit='b')
    # Fine metal rail on the topmost return, clear of the neighbouring roof.
    for i in range(9):
        x = 36.18 + i * .5
        south.block(trim, 38.78, 38.84, x - .025, x + .025, 7.04, 8.03,
                    0x8e8880, omit='bt')
    for y in (7.51, 7.99):
        south.block(trim, 38.77, 38.85, 36.11, 40.25, y, y + .07, 0xb8b4a8)


def column(x, z, base):
    """Faceted, slightly tapered granite drum, neck ring and four flared brackets."""
    # A cross-shaped capital grows continuously from the octagonal section.
    def ring(y, radius, corner):
        return [(x + dx, y, z + dz) for dx, dz in (
            (radius, -corner), (radius, corner), (corner, radius), (-corner, radius),
            (-radius, corner), (-radius, -corner), (-corner, -radius), (corner, -radius))]

    def band(mesh, a, b, c, tint=(1., 1.), shaft=False):
        for i in range(8):
            pts = [a[i - 1], a[i], b[i], b[i - 1]]
            mid = Vector(pts[0]).lerp(Vector(pts[1]), .5)
            n = (mid.x - x, 0, mid.z - z)
            uv = None
            if shaft:
                uv = [(u, (p[1] - LANDING) / 3.15) for u, p in zip((0, .26, .26, 0), pts)]
            faces = [pts]
            if mesh is stone and a[0][1] > 17.28 and i % 2 == 0:
                # Returns between the four arms stay close to the shaft.
                def inside(p, q):
                    m = Vector(p).lerp(Vector(q), .5)
                    k = min(1., .58 / abs(m.x - x))
                    return (x + (m.x - x)*k, m.y, z + (m.z - z)*k)
                j, k = inside(*pts[:2]), inside(*pts[2:])
                faces = [(pts[0], j, k, pts[3]), (j, pts[1], pts[2], k)]
            for q in faces:
                if shaft and (n[0] > -.2 if x > 42 else n[2]*(z-AXIS) > -1):
                    # The rear facets still cast shadows. The outer facets
                    # pick up warm downlight falling off towards the plinth.
                    t = .77 + .23 * abs(n[0] if x > 42 else n[2])
                    wash = [((.23+.4*((pt[1]-base)/(16.76-base))**2)*t,
                             .15+.35*(pt[1]-base)/(16.76-base)) for pt in q]
                    glow.face(q, c, n, (tint[0], tint[0], tint[1], tint[1]), uv=wash, granite=uv)
                elif mesh is stone and 17.28 < a[0][1] < 18.21:
                    wash = [(.38 + .29 * (p[1] - 17.28), .5) for p in q]
                    glow.face(q, SHADE, n, uv=wash)
                else:
                    mesh.face(q, c, n, (tint[0], tint[0], tint[1], tint[1]), uv=uv)

    root = ring(base - .025, 1.02, .43)
    foot = ring(base + .12, 1.02, .43)
    band(stone, root, foot, SHADE)
    band(stone, foot, ring(base + .24, .995, .416), PALE)
    a = ring(base + .24, .995, .416)
    for y, rad, low, high in ((11.45, .89, .91, 1.), (16.76, .836, 1., .81)):
        b = ring(y, rad, rad * .418)
        band(stone, a, b, PALE, (low, high), True)
        a = b
    for y, rad, col in ((16.82, .84, FRAME), (16.88, .703, PEWTER),
                        (17.22, .703, 0xb9b8b2), (17.29, .749, BRONZE)):
        b = ring(y, rad, rad * .418)
        band(trim, a, b, col)
        a = b
    # Each arm has a concave haunch and a rectangular end.
    for y, r, half in ((17.46, .777, .306), (17.71, .944, .298), (17.94, 1.221, .296),
                       (18.21, 1.687, .292), (SOFFIT, 1.711, .295)):
        b = ring(y, r, half)
        band(stone, a, b, STONE if y < 18.93 else SHADE)
        a = b
    # Small suspended lamps flank each capital, instead of continuous broad strips.
    for s in (-1, 1):
        a = z + s * 2.28
        trim.box(x - .22, x + .22, a - .185, a + .185, 18.96, SOFFIT, FRAME, omit='tb')
        glow.box(x - .166, x + .166, a - .13, a + .13, 18.93, 18.96, 0xf2dfc4,
                 omit='tnswe', light=.93)


def corner_pier(side):
    """A projecting stone wall with a deep chamfer over the recess for a light box."""
    p = side.sign
    x0, x1, x2 = 39.13, 50.72, PIER
    z0, z1 = sorted((AXIS + p * INNER, AXIS + p * OUTER))
    stone.box(x0, x1, z0, z1, LANDING - .05, 3.76, SHADE, omit='bt')
    stone.box(x0, x2, z0, z1, 6.08, SOFFIT, STONE, omit='bte')
    # Grazing light across the corner stone. Keep the relief dark in
    # front of it, with no event projection or additional geometry.
    pts = [(x2, 6.08, z0), (x2, 6.08, z1), (x2, SOFFIT, z1), (x2, SOFFIT, z0)]
    glow.face(pts, STONE, EAST, uv=[(.33, .83), (.33, .83), (.34, .15), (.34, .15)],
              granite=[(z/5.2, y/2.98) for _,y,z in pts])
    stone.face([(x1, 3.76, z0), (x1, 3.76, z1), (x2, 6.08, z1), (x2, 6.08, z0)],
               STONE, (1, -1, 0), (.8, .8, 1., 1.))
    stone.face([(x0, 3.76, z0), (x0, 3.76, z1), (x0, 6.08, z1), (x0, 6.08, z0)],
               SHADE, WEST)
    for z, n in ((z0, NORTH), (z1, SOUTH)):
        stone.face([(x0, 3.76, z), (x1, 3.76, z), (x2, 6.08, z), (x0, 6.08, z)], STONE, n)
    # No programme, trademarks or text. The two display boxes carry an
    # original, low-contrast abstract wave on a dark background.
    u = p * (INNER + OUTER) * .5
    front.block(trim, x1 - .03, x1 + .26, u - 3.7, u + 3.7, 1.1, 3.57, FRAME, omit='w')
    front.panel(glow, x1 + .273, u - 3.56, u + 3.56, 1.23, 3.44, 0x50616a,
                k=(.55, .7, 1.15, .78), uv=[(.195, .5), (.27, .5), (.48, .5), (.3, .5)])
    for j in range(4):
        def wave(t, top):
            y = 1.58 + .34*j + (.21 + .06*j)*sin(2*pi*t + .52*j)
            return front.point(x1 + .284 + .008*j, u + p*6.99*(t-.5), y + top*(.035 + .14*t))
        for i in range(16):
            a, b = i/16, (i+1)/16
            glow.face((wave(a, 0), wave(b, 0), wave(b, 1), wave(a, 1)),
                      0xc9b896 if j == 1 else 0x91a4ae, EAST, light=.56 + j*.086)
    front.block(trim, x1 + .24, x1 + .36, u - 3.66, u + 3.66, 1.12, 1.19, PEWTER)
    for x in (42.4, 46.8):
        side.block(trim, OUTER - .02, OUTER + .09, x - 1.2, x + 1.2,
                   1.12, 3.57, SHADE, omit='b')
        side.panel(glass, OUTER + .1, x - 1.07, x + 1.07, 1.18, 3.41, GLASS)
        side.block(trim, OUTER + .1, OUTER + .17, x - .04, x + .04, 1.18, 3.41, FRAME)
    relief(p, u)


def relief(sign, centre):
    """Original low-relief stone ribbons. Folded surfaces catch oblique light."""
    def ribbon(path, c):
        samples = []
        for i in range(len(path) - 1):
            a, b, d, e = (path[max(0, min(j, len(path) - 1))] for j in range(i - 1, i + 3))
            for t in (0., .333, .667):
                samples.append([.5 * (2*q + (-p+r)*t + (2*p-5*q+4*r-s)*t*t
                                      + (-p+3*q-3*r+s)*t**3) for p, q, r, s in zip(a, b, d, e)])
        samples.append(path[-1])
        prev = None
        for j, (u, y, width) in enumerate(samples):
            start, end = samples[max(0, j - 1)], samples[min(len(samples) - 1, j + 1)]
            du, dy = end[0] - start[0], end[1] - start[1]
            scale = max(.024, width) / sqrt(du*du + dy*dy)
            section = [front.point(PIER + h, centre + sign*(u + f*dy*scale), y - f*du*scale)
                       for f, h in ((-1, -.021), (0, .073 + min(.22, width*.44)), (1, -.021))]
            if prev:
                for l in (0, 1):
                    stone.face((prev[l], section[l], section[l + 1], prev[l + 1]), c, EAST,
                               .96 if l == 0 else .88)
            prev = section
    ribbon([(-2.5, 17.35, .04), (-1.27, 16.19, .17), (.62, 14.42, .12), (1.8, 12.12, .22),
            (1.6, 10.53, .3), (.56, 9.20, .43), (-1.4, 9.38, .23), (-2.18, 10.7, .04)], STONE)
    ribbon([(1.36, 17.52, .02), (2.3, 15.25, .13), (2.74, 12.13, .15), (2.22, 9.55, .23),
            (.53, 8.22, .2), (-1.25, 8.04, .025)], PALE)
    ribbon([(-2.17, 11.37, .04), (-1.44, 11.03, .2), (-.08, 11.19, .24), (1., 12.45, .25),
            (.25, 13.44, .23), (-.8, 13.06, .16), (-1.08, 12.05, .03)], PALE)
    ribbon([(-2.84, 10.29, .04), (-1.93, 10.7, .25), (-.51, 9.95, .34), (.79, 10.11, .21),
            (1.22, 10.61, .04)], 0xf0ebdf)
    # Two simple dancer silhouettes in different poses. Model only the sweep of
    # the fabric, leaving out the faces and iconography of the existing carvings.
    def bead(u, y, w, h):
        def point(t, r, d):
            return front.point(PIER + d, centre + sign*(u + r*w*cos(t)), y + r*h*sin(t))
        for j in range(10):
            a, b = j*pi/5, (j + 1)*pi/5
            stone.face((point(a, 1, -.01), point(b, 1, -.01), point(b, .78, .29),
                        point(a, .78, .29)), STONE, EAST, .87)
            stone.face((point(a, .78, .29), point(b, .78, .29), point(0, 0., .36)),
                       PALE, EAST)
    bead(-1.41, 10.81, .304, .34)
    bead(-1.21, 11.12, .152, .151)
    ribbon([(-1.53, 10.63, .07), (-1.29, 10.30, .21), (-.97, 10.22, .22),
            (-.47, 9.69, .36), (.18, 9.52, .28), (1.09, 9.74, .04)], STONE)
    ribbon([(-1.04, 10.18, .14), (-1.56, 10.22, .13),
            (-1.98, 10.56 + .32*sign, .1), (-2.67, 10.88 + .67*sign, .047)], PALE)
    ribbon([(-1.03, 10.34, .1), (-.36, 10.6, .13), (-.09, 11.13, .09),
            (.42, 11.22, .04)], PALE)


def diamond_screen(side, d, a, b):
    """Separate sets of metal battens in front of the dark mezzanine glass."""
    y0, y1 = 4.99, 8.32
    h = y1 - y0
    for slope in (-1, 1):
        depth = d + (.056 if slope > 0 else 0.)
        for j in range(-9, int((b-a) / .424) + 11):
            u = a + .424 * j
            low, high = sorted((slope*(a-u), slope*(b-u)))
            low, high = max(low, .005), min(high, h - .005)
            if high - low < .1:
                continue
            aa, bb = u + slope*low, u + slope*high
            pts = [(aa - .048, y0 + low), (aa + .048, y0 + low),
                   (bb + .048, y0 + high), (bb - .048, y0 + high)]
            side_pts = [side.point(depth, x, y) for x, y in pts]
            trim.face(side_pts, 0xcab691, side.normal, (.85, 1., 1., .85))
            # The foreground battens stand off the back grid. The dark
            # return should be seen from the pavement below, not the roof.
            if slope > 0:
                trim.face([side_pts[1], side_pts[2], side.point(d, *pts[2]),
                           side.point(d, *pts[1])], BRONZE, DOWN)


def door_bay(side, d, u, width, y, top, vestibule=False):
    a, b = u - width/2, u + width/2
    lintel = y + 2.36
    side.panel(glass, d, a, b, y, top, GLASS, k=(.73, .73, 1.21, 1.21))
    side.returns(trim, d, d + .164, a, b, y, top, BRONZE)
    side.block(trim, d + .02, d + .21, a, b, lintel, lintel + .22, BRASS, omit=side.back)
    side.block(trim, d + .02, d + .165, a, b, y, y + .12, 0x9d8c75, omit='b' + side.back)
    for i in range(5):
        j = a + width*i/4
        side.block(trim, d, d + .17, j - .043, j + .043, y + .1, top, BRONZE, omit='tb' + side.back)
        if i < 4:
            dx = width/4
            uv = [((i+u)*.24 + .02, v) for u,v in ((0,.36),(1,.36),(1,.975),(0,.975))]
            side.panel(glow, d + .021, j + .05, j + dx - .05, y + .13, lintel - .06, GLASS,
                       k=(.66, .79, 1., 1.17), lobby=uv)
            side.panel(glow, d + .025, j + .05, j + dx - .05, lintel + .24, top - .04,
                       0x695744, light=.36)
    for j in (u - .15, u + .15):
        side.block(trim, d + .17, d + .25, j - .028, j + .028, y + .74, y + 1.38, BRASS)
        # Visible sides of each pull's small offsets. Their ends are inside
        # the frame and grip, and the paired inner faces meet the door stile.
        for h in (.77, 1.36):
            for a in (-.024,.024):
                trim.face([side.point(d+r, j+a, y+h+t) for r,t in
                           ((.02,-.024),(.178,-.024),(.178,.024),(.02,.024))],
                          BRONZE, (0,0,a) if side == front else (a,0,0))
    if vestibule:
        # Two projecting brass and glass airlocks, with separate roof and side lights.
        hw, inset = 1.89, d + 2.43
        side.block(trim, d + .05, inset + .105, u - hw - .08, u + hw + .08,
                   lintel + .08, lintel + .36, BRASS)
        side.block(glass, d + .235, inset, u - hw, u + hw, y + .04, lintel + .08,
                   0x45545d, omit='tb')
        for end in (-1, 1):
            uv = [(.5 + end*t, v) for t,v in ((0,.36),(.47,.36),(.47,.975),(0,.975))]
            side.panel(glow, inset + .012, u + min(0, end*hw) + .05, u + max(0, end*hw) - .05,
                       y + .16, lintel, 0x465460, k=(.71, .71, 1.11, 1.11),
                       lobby=uv if end > 0 else [uv[1],uv[0],uv[3],uv[2]])
            j = u + end*hw
            for q in (d + .26, d + 1.31, inset):
                side.block(trim, q - .06, q + .06, j - .057, j + .057, y, lintel + .09,
                           BRASS, omit='tb')
        for offset in (-1.09, 0., 1.09):
            side.block(trim, inset, inset + .069, u + offset - .029, u + offset + .029,
                       y, lintel + .09, BRASS, omit='tb')
        for h in (.12, 1.08):
            side.block(trim, inset + .015, inset + .072, u - hw, u + hw, y + h - .04,
                       y + h + .04, BRASS)
        side.block(glow, inset + .117, inset + .129, u - 1.23, u + 1.23,
                   lintel + .12, lintel + .163, 0xe7d5ac, light=.79)


def screens(side, d, a, b, floor):
    """Window planes and screens are offset so the public arcade reads in profile."""
    high = 16.96
    side.panel(glass, d, a, b, 9.65, SOFFIT, RECESS)
    side.panel(glass, d + .025, a, b, high, SOFFIT, 0x333844)
    for i in range(round((b-a) / 1.4)):
        u = a + .65 + i * 1.4
        side.panel(trim, d + .19, u - .036, u + .036, high, SOFFIT, FRAME)
    side.returns(trim, d, d + .29, a, b, 10., high, BRONZE)
    # The screen overlaps the clerestory head, and stops behind the two returns.
    uv = [(u / 1.79, (y - 10.) / 1.79) for u, y in
          ((a, 10.), (b, 10.), (b, high), (a, high))]
    side.panel(keys, d + .262, a, b, 10., high, 0xfff3da, k=(1., 1., .66, .66), uv=uv)
    for y in (9.78, high - .03):
        side.block(trim, d - .08, d + .325, a, b, y, y + .24, 0x59493b)
        side.panel(trim, d + .352, a, b, y + .16, y + .212, BRASS)
    if side != south:
        side.panel(glass, d, a, b, 4.72, 9.78, GLASS)
        side.panel(glow, d + .035, a, b, 4.86, 8.41, 0x423a39, light=.175)
        for i in range(int((b - a) / 1.7)):
            u = a + 1.7 * i
            side.block(trim, d, d + .14, u - .045, u + .045, 4.86, 9.78, FRAME, omit='tb' + side.back)
        for y in (4.65, 8.32):
            side.block(trim, d - .05, d + .43, a, b, y, y + .35, BRONZE)
            side.panel(trim, d + .451, a, b, y + .22, y + .275, BRASS)
        diamond_screen(side, d + .28, a, b)
        head = 4.65
    else:
        head = 9.78
    count = 7 if side == front else 4
    unit = (b-a) / count
    for i in range(count):
        left = a + i * unit
        door_bay(side, d + .02, left + unit/2, unit - .68, floor, head,
                 vestibule=side == front and i in (2, 4))
        side.block(stone, d - .35, d + .35, left - .34, left + .34, floor - .01, head,
                   SHADE, .78, 'tb')
    side.block(stone, d - .35, d + .35, b - .34, b + .34, floor - .01, head, SHADE, .78, 'tb')


def colonnade():
    screens(front, LOBBY, -INNER, INNER, LANDING)
    for j in range(6):
        column(51.15, AXIS + (j-2.5) * PITCH, LANDING)
    for side, floor in ((north, LANDING), (south, 6.58)):
        corner_pier(side)
        screens(side, 24.32, 17.88, 39.13, floor)
        for x in (22.7, 29.50, 36.3):
            column(x, AXIS + side.sign*30.7, floor)
        # Side screens stop against the corner pier before reaching the east face.
        side.block(stone, 24.32, 24.53, 17.50, 18.03, floor, SOFFIT, SHADE, omit='bt')
    # Underside of the roof, with darker outer boards and staggered downlights.
    trim.box(17.55, 55.44, AXIS - 33.92, AXIS + 33.92, SOFFIT, SOFFIT + .095, 0x776c5f)
    for j in range(49):
        z = AXIS + (j - 24) * 1.35
        trim.box(42.5, 55.38, z - .029, z + .029, SOFFIT - .039, SOFFIT, FRAME, omit='tnswe')
        if j % 2 == 0:
            for x in (45., 54.55):
                glow.box(x - .121, x + .121, z + .06, z + .26, SOFFIT - .045, SOFFIT,
                         0xe9ddc6, omit='tnswe', light=.93)


def rim(loop, y, colour):
    trim.face([(x, y, z) for x, z in loop], colour, UP)


def cornice(low, high, levels, bottom=0x776e63):
    """Straight, splayed metal fascia. The two tiers have opposite slopes."""
    def line(t):
        return [(x + t*(xx - x), z + t*(zz - z)) for (x, z), (xx, zz) in zip(low, high)]
    y0 = levels[0][0]
    if y0 > 23:
        glow.face([(x, y0, z) for x, z in low], bottom, DOWN, uv=[(.24, .83)]*4)
    else:
        trim.face([(x, y0, z) for x, z in low], bottom, DOWN)
    for j in range(1, len(levels)):
        ya, ta, _ = levels[j - 1]
        yb, tb, col = levels[j]
        a, b = line(ta), line(tb)
        for i, n in enumerate((NORTH, EAST, SOUTH, WEST)):
            k = (i + 1) % 4
            band = [(a[i][0], ya, a[i][1]), (a[k][0], ya, a[k][1]),
                    (b[k][0], yb, b[k][1]), (b[i][0], yb, b[i][1])]
            shade = (.87, .87, 1.015, 1.015)
            if n != WEST and ya < 22:
                glow.face(band, col, n, shade, uv=[(.19+.14*(y-SOFFIT), .83) for _,y,_ in band])
            elif n != WEST and ya < 27.04:
                wash = [(.024 + .29 * max(0, (27.04-y)/3.82)**2, .83) for _, y, _ in band]
                glow.face(band, col, n, shade, uv=wash)
            else:
                trim.face(band, col, n, shade)
    rim(high, levels[-1][0], ROOF)


def plan(a, b, r):
    return [(a, AXIS-r), (b, AXIS-r), (b, AXIS+r), (a, AXIS+r)]


def eaves():
    lower = plan(-17.9, 55.51, 33.94)
    upper = plan(-18.85, 56.41, 34.86)
    levels = [(SOFFIT + .03, 0., None)]
    for i in range(4):
        f = (i+1)/4
        levels.extend([(SOFFIT + .03 + 1.96*f - .027, f - .012, PEWTER),
                       (SOFFIT + .03 + 1.96*f, f, 0x736c61)])
    levels.append((21.29, 1., 0xd7d2c7))
    cornice(lower, upper, levels)
    # Continuous dark opening above the stone frieze, crossed by short mullions.
    trim.box(-18.18, 54.7, AXIS - 33.3, AXIS + 33.3, 21.275, 23.24, RECESS, omit='bt')
    for side, a, b, d in ((front, -33.28, 33.28, 54.7),
                           (north, -18.16, 54.65, 33.3), (south, -18.16, 54.65, 33.3)):
        count = round((b-a) / 2.2)
        for j in range(count):
            u = a + (b-a)*j/count
            q = a + (b-a)*(j + 1)/count
            if 3 <= j < count-3 and (j % 10 < 3):
                side.panel(glow, d + .02, u + .044, q - .044, 21.31, 22.55,
                           0x617079, light=.36)
            else:
                side.panel(glass, d + .02, u + .044, q - .044, 21.31, 22.55, 0x434849)
            side.panel(trim, d + .29, u - .039, u + .039, 21.3, 22.56, FRAME)
        # Rows of deep rafter tails sit behind the fascia, leaving a plain lip
        # projecting beyond the ends of the beams, as seen from the square.
        count = round((b-a) / 1.16)
        for j in range(count):
            u = a + (b-a)*(j + .5)/count
            # Leave room for a 1 m parapet if generated on the 21.8 m annex
            # in c_-1_-2. Only the lip at y=23.22 passes above that roof.
            length = 1.86 if side == south and -13.2 <= u <= 21.4 else 3.58
            side.block(trim, d - .055, d + length, u - .166, u + .166, 22.48, 23.228,
                       0x625747, omit='tb' + {'E':'w', 'N':'s', 'S':'n'}[side.side])
            glow.face([side.point(d + offset, u + w, 22.48) for offset, w in
                       ((0, -.166), (0, .166), (length, .166), (length, -.166))],
                      0xcabca7, DOWN, uv=[(.67, .83), (.67, .83), (.49, .83), (.49, .83)])
            if j % 3 == 1:
                side.panel(trim, d + 1.36, u - .275, u + .275, 21.287, 21.48, FRAME)
                trim.face([side.point(d+o, u+q, 21.48) for o,q in
                           ((1.03,-.275),(1.03,.275),(1.36,.275),(1.36,-.275))], FRAME, UP)
                side.panel(glow, d + 1.406, u - .245, u + .245, 21.319, 21.486,
                           0xe6d2b4, light=.955)
    for sign in (1, -1):
        # Diagonal tail at each outside corner.
        a = [(54.54, AXIS + sign*33.47), (54.82, AXIS + sign*33.19),
             (58.46, AXIS + sign*36.80), (58.18, AXIS + sign*37.08)]
        trim.face([(x, 22.45, z) for x, z in a], PEWTER, DOWN)
        for (x, z), (xx, zz) in zip(a, a[1:] + a[:1]):
            trim.face([(x, 22.45, z), (xx, 22.45, zz), (xx, 23.24, zz), (x, 23.24, z)],
                      PEWTER, ((x+xx)*.5 - 56.5, 0, (z+zz)*.5 - AXIS - sign*35.14))
    # Only the high cantilever goes above the gap to the south annex. Its
    # underside clears the existing 21.8 m hall across that gap.
    outside = plan(-20.28, 61.18, 39.15)
    inside = plan(-18.84, 59.74, 37.71)
    levels = [(23.22, 0., None)]
    for i in range(10):
        t = (i+1)/10
        levels.extend([(23.22 + 5.12*t - .032, t - .012, 0xb8b2a6 if i % 3 else 0xb5afa5),
                       (23.22 + 5.12*t, t, 0x7d776e)])
    cornice(outside, inside, levels, bottom=0x9a9080)
    # The transverse seams run with the sloping apron. Their width remains
    # independent of the horizontal courses above.
    for i, n in enumerate((NORTH, EAST, SOUTH, WEST)):
        j = (i+1) % 4
        length = (Vector(outside[j]) - Vector(outside[i])).length
        for q in range(1, round(length / 3.44)):
            t = q / round(length / 3.44)
            p = []
            for section, v, y in ((outside, -.016, 23.24), (outside, .016, 23.24),
                                  (inside, .016, 28.325), (inside, -.016, 28.325)):
                x, z = Vector(section[i]).lerp(Vector(section[j]), t + v/length)
                p.append((x + .017*n[0], y, z + .017*n[2]))
            trim.face(p, 0xa49d8f, n)
    for x0, x1 in ((-18.8, -18.64), (59.57, 59.74)):
        trim.box(x0, x1, AXIS - 37.71, AXIS + 37.71, 28.34, 28.48, PEWTER, omit='b')
    for z in (AXIS - 37.62, AXIS + 37.62):
        trim.box(-18.64, 59.57, z - .08, z + .08, 28.34, 28.48, PEWTER, omit='b')


def window(side, d, u, y, w, h, lit=False):
    """A recessed light, dark shadow line, projecting edge and sill."""
    a, b = u - w/2, u + w/2
    side.panel(trim, d + .014, a, b, y, y + h, FRAME)
    side.returns(stone, d + .01, d + .169, a, b, y, y + h, SHADE, .83, sill=True)
    if lit:
        side.panel(glow, d + .033, a + .05, b - .05, y + .058, y + h - .059,
                   0x667479, light=.28)
    else:
        side.panel(glass, d + .033, a + .05, b - .05, y + .06, y + h - .06,
                   0x41545c, k=(.62, .62, 1.12, 1.12))
    side.panel(trim, d + .221, a - .045, b + .045, y - .071, y + .018, 0x918a7d)
    trim.face([side.point(d+r, u, y+.018) for r,u in
               ((0,a-.045),(0,b+.045),(.221,b+.045),(.221,a-.045))], 0xaba596, UP)


def walls():
    # Main wall and a narrower east spine behind the glazed three-sided arcade.
    stone.box(-20.66, 17.88, -35.92, 33.89, .76, 19.14, STONE, omit='b')
    stone.box(17.86, LOBBY - .08, AXIS - 24.31, AXIS + 24.31, .759, SOFFIT, SHADE, omit='bt')
    # Northern service court. The visible groups of 1, 3 and 2 windows are
    # separated from the larger rows on the west side of the stage.
    for j, (u, count) in enumerate(((14.8, 1), (8.1, 3), (2.5, 2), (-3.4, 3),
                                    (-9.2, 3), (-15.1, 3))):
        for k in range(count):
            for row, y in enumerate((6.78, 10.95, 15.1)):
                if row == 0 and j >= 3:
                    continue
                window(north, 35.92 + AXIS, u + (k - (count-1)*.5)*.998, y, .66, 1.31,
                       lit=(j+k+row) % 5 == 0)
    for j, u in enumerate((14.75, 9.75, 4.75, -.25, -5.25, -10.25, -15.25)):
        for k in (-.645, .645):
            for y in (9.6, 14.64):
                window(south, 33.89 - AXIS, u + k, y, .572, 2.18, lit=j % 3 == 0 and k < 0)
    for side, d in ((north, 35.92 + AXIS), (south, 33.89 - AXIS)):
        side.block(stone, d - .16, d + .22, -20.4, 17.82, .712, 1.27, SHADE, omit='b')
        side.block(stone, d - .16, d + .21, -20.49, 17.8, 18.9, 19.43, SHADE, omit='b')
        for x in (15.46, 5.82, -3.96):
            window(side, d, x, 1.35, 1.58, 2.42)
            side.block(trim, d + .153, d + .224, x - .035, x + .035, 1.34, 3.71, FRAME)
    # Rear flytower base and lower SW return. No added ground-level scenery or
    # new entrances beyond the original collision volumes.
    stone.box(-58.64, -20.66, -35.82, 11.98, .76, 26.26, STONE, omit='b')
    stone.box(-50.97, -20.66, 11.96, 25.26, .76, 16.13, STONE, omit='b')
    trim.box(-51., -20.66, 11.9, 25.48, 16.12, 16.47, ROOF, omit='b')
    for side, d, x0, x1 in ((rear, 58.64, -35.6, 11.2), (north, 35.82 + AXIS, -58.6, -21.3)):
        side.panel(trim, d + .034, x0, x1, 23.2, 24.7, RECESS)
        for i in range(6):
            y = 23.27 + i*.25
            side.block(trim, d + .025, d + .103, x0, x1, y, y + .083, PEWTER, omit='b' + side.back)
        for i in range(5):
            x = x0 + (x1 - x0)*(i + .5)/5
            side.block(stone, d - .01, d + .117, x-1.15, x+1.15, 1.74, 22.81, SHADE,
                       omit='b')
            for y in (6.56, 10.52, 14.48, 18.44):
                window(side, d + .117, x, y, 1.01, 1.68, lit=i % 3 == 1 and y > 14)
    for i in range(7):
        u = -48.34 + i * 4.12
        for y in (4.51, 9.75):
            for t in (-.684, .684):
                window(south, 25.26 - AXIS, u + t, y, .68, 2., lit=t > 0 and i % 3 == 0)
    # Backstage loading shutters, deliberately plain where photos are missing.
    for u in (6.41, -2.86):
        rear.block(trim, 58.61, 58.89, u - 2.37, u + 2.37, -.92, 5.06, FRAME, omit='eb')
        rear.panel(trim, 58.92, u - 2.22, u + 2.22, -.84, 4.84, 0x7c7971)
        for h in range(16):
            y = -.55 + .33*h
            rear.panel(trim, 58.95, u - 2.21, u + 2.21, y, y+.035, BRONZE)


def rooftop():
    """Low gable along the auditorium axis, two L-shaped service rooms and flytower."""
    a, b, radius = -19.8, 44.35, 31.24
    cornice_y, ridge_y = 32.16, 35.18
    stone.box(a, b, AXIS-radius, AXIS+radius, 28.31, cornice_y, 0xedeae2, omit='bt')
    for x, n in ((a, WEST), (b, EAST)):
        trim.face([(x, cornice_y, AXIS-radius), (x, ridge_y, AXIS),
                   (x, cornice_y, AXIS+radius)], 0xe3e3dc, n)
    for side in (north, south):
        s = side.sign
        trim.face([(a, ridge_y, AXIS), (b, ridge_y, AXIS),
                   (b, cornice_y, AXIS+s*radius), (a, cornice_y, AXIS+s*radius)], ROOF, UP)
        # Standing seams are narrow and flush with the slope.
        for i in range(23):
            x = -19.16 + i * 2.8
            trim.face([(x, ridge_y + .03, AXIS), (x + .072, ridge_y + .03, AXIS),
                       (x + .072, cornice_y + .03, AXIS+s*radius),
                       (x, cornice_y + .03, AXIS+s*radius)], 0x666e6d, UP)
        side.block(trim, radius-.06, radius+.16, a, b, cornice_y-.22, cornice_y+.075, PEWTER)
        for u, w in ((-13., 3.48), (-8., 2.7), (20., 3.9), (29.1, 6.03), (39., 3.8)):
            side.panel(trim, radius+.02, u-w/2, u+w/2, 28.36, 30.79, 0x878e8b)
            for k in range(7):
                y = 28.49 + .33*k
                side.panel(trim, radius+.135, u-w/2, u+w/2, y, y+.167, 0xb4b6af)
        side.block(stone, 27.1, radius-.01, b, 54.15, 28.31, 30.55, PALE, omit='b')
        side.block(stone, 13.65, 27.1, b, 47.31, 28.31, 30.55, PALE, omit='b')
        side.block(trim, 27., radius, b, 54.22, 30.54, 30.69, ROOF, omit='b')
        side.block(trim, 13.55, 27., b, 47.4, 30.54, 30.69, ROOF, omit='b')
        for i in range(4):
            z = s*(16.3 + i * 2.82)
            front.panel(glass, 47.33, z-.79, z+.79, 29.17, 30.12, GLASS)
        for i in range(3):
            z = s*(5.61 + i * 1.59)
            front.block(trim, b, b+.81, z-.63, z+.63, 28.35, 29.24, SHADE)
            front.panel(trim, b+.822, z-.47, z+.47, 28.53, 29.15, FRAME)
            for j in range(4):
                front.panel(trim, b+.84, z-.45, z+.45, 28.56 + j*.15, 28.6 + j*.15, PEWTER)
    trim.box(a, b, AXIS-.14, AXIS+.14, ridge_y-.026, ridge_y+.12, 0x676966)
    # The taller stage volume has a flush parapet in the more recent high view.
    # Its south face is inset from the public passage beside the low wing.
    stone.box(-49.58, -18.42, -25.3, 13.36, 16.46, 43.31, 0xd4cec1, omit='bt')
    trim.box(-49.62, -18.37, -25.34, 13.41, 43.3, 43.41, PEWTER, omit='bt')
    trim.box(-49.57, -18.42, -25.29, 13.36, 43.37, 43.43, ROOF, omit='b')
    for z in (-25.24, 13.25):
        stone.box(-49.58, -18.42, z-.112, z+.112, 43.41, 43.66, STONE, omit='b')
    for x in (-49.48, -18.52):
        stone.box(x-.109, x+.109, -25.13, 13.14, 43.42, 43.66, STONE, omit='b')
    trim.box(-45.74, -44.57, -24.2, 12.5, 43.4, 43.81, 0x666862, omit='b')
    for z in (-18.36, 6.87):
        trim.box(-46.02, -43.74, z-1.18, z+1.18, 43.42, 44.39, ROOF, omit='b')
        trim.box(-46.09, -43.67, z-1.26, z+1.26, 44.35, 44.48, PEWTER, omit='b')
    trim.box(-18.45, -18.21, AXIS - .15, AXIS+.15, ridge_y, 41.49, 0xb2aea5, omit='b')
    stone.box(-19.35, -15.55, 27.1, 30.77, 31.93, 37.55, PALE, omit='b')
    trim.box(-19.45, -15.48, 27., 30.84, 37.51, 37.73, ROOF, omit='b')


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    podium()
    walls()
    colonnade()
    eaves()
    rooftop()
    gold, amber = fretwork()
    granite = masonry()
    tris = [stone.export(granite), trim.export(),
            keys.export(gold, amber, .9), glow.export(granite, lamp_ramp(), 1.75)]
    print('Sejong Center', sum(tris), 'triangles', tris)
    assert sum(tris) < 15_000
    output = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format='GLB', export_yup=True, export_apply=True,
        export_texcoords=True, export_normals=True, export_tangents=False,
        export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
        export_cameras=False, export_lights=False, export_animations=False,
    )
    print(output.name, output.stat().st_size, 'bytes')


if __name__ == '__main__':
    build()
