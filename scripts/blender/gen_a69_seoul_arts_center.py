"""Seoul Arts Center, Seocho. Approximate facade geometry and materials.

OSM contributors, ODbL. Local frame relative to 37.478695, 127.011852,
rotated 0.34 rad. Opera House relation 8439129, fountain way 485885917,
Calligraphy Museum ways 321947902, 486208518 and 486208519.
References for the entrance, columns, low brim and tapered crown
https://mediahub.seoul.go.kr/archives/2000501
https://mediahub.seoul.go.kr/archives/2000504
https://www.sac.or.kr/site/main/content/musicSquare
https://www.sac.or.kr/site/main/content/musicFountain (orginfo_img2-1.jpg)
https://www.sac.or.kr/site/main/content/stairsSquare (orginfo_img3-1.jpg)
The foyer modules, threshold height, canopy size and warm lighting are estimates.
Stone panel and joint spacing follow the available render budget, guided by
the Stairs Square tile layout (orginfo_img3-2.jpg). No reference pixels used.
Heights, service wing outline, paving and static water jets are estimates.

python3 scripts/blender/sac_foyer_level.py
blender -b --python-exit-code 1 -P scripts/blender/gen_a69_seoul_arts_center.py
f=public/models/heroes/seoul-arts-center.glb
npx --no-install gltf-transform meshopt "$f" "$f" --level medium --quantize-position 16 --quantize-normal 8
node scripts/watermark-assets.mjs --file "$f"
node scripts/verify-asset-watermark.mjs --file "$f" --blind
"""
import math
import sys
import struct
from functools import lru_cache
import os
import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sac_stairs

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "seoul-arts-center.glb")


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (
        min(1.0, srgb_to_linear(r) * shade),
        min(1.0, srgb_to_linear(g) * shade),
        min(1.0, srgb_to_linear(b) * shade),
    )


def to_b(lx, ly, lz):
    return (lx, -lz, ly)


# Authentic Seoul Arts Center palette: warm pale Korean granite + weathered copper-bronze gat dome
GRANITE_PALE    = 0xded8cc
GRANITE_WARM    = 0xd2cabd
GRANITE_TRIM    = 0xeae4d8
GRANITE_PLAZA   = 0xc4bdb0
GRANITE_SKIRT   = 0x736d64

BRONZE_GAT      = 0x9c7656
BRONZE_DARK     = 0x69503d
BRONZE_PATINA   = 0x7a8d7e
BRONZE_RIB      = 0xb89370

GLASS_LOBBY     = 0x35536c
GLASS_FOYER     = 0x466b88
WATER_POOL      = 0x1c4a66

DAY_WARM_GLOW   = 0x8e7454
DAY_EAVE_GLOW   = 0x9c7c50
DAY_FOUNT_GLOW  = 0x489eb8


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1); t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1); t01 = self._v((x0, y1, z1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        """Circular cylinder/frustum with verified outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            bvs.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            tvs.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((bvs[j], bvs[i], tvs[i], tvs[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.05:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((tc, tvs[j], tvs[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot and r_bot > 0.05:
            bc = self._v((cx, y0, cz), r0)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bc, bvs[i], bvs[j])).smooth = False
                except ValueError:
                    pass

    def flared_ring(self, cx, cz, r_in_bot, r_out_bot, r_in_top, r_out_top, y0, y1, segs, hex_c, shade=1.0, smooth=True):
        """Annular flared Korean gat brim/ring shell with outer slope, soffit underside, and top surface."""
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.07)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ob, ot, ib, it = [], [], [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            ob.append(self._v((cx + r_out_bot * ca, y0, cz + r_out_bot * sa), r0))
            ot.append(self._v((cx + r_out_top * ca, y1, cz + r_out_top * sa), r1))
            ib.append(self._v((cx + r_in_bot * ca, y0, cz + r_in_bot * sa), r0))
            it.append(self._v((cx + r_in_top * ca, y1, cz + r_in_top * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            for vs, sm in (
                ((ob[j], ob[i], ot[i], ot[j]), smooth),  # outer edge/slope
                ((ot[j], ot[i], it[i], it[j]), smooth),  # top deck (+Y)
                ((ob[i], ob[j], ib[j], ib[i]), False),   # bottom soffit (-Y)
            ):
                try:
                    self.bm.faces.new(vs).smooth = sm
                except ValueError:
                    pass

    def arc_drum(self, cx, cz, rx, rz, y0, y1, ang0, ang1, segs, hex_c, shade=1.0, cap_top=True):
        """Curved glazed foyer arc with guaranteed outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs + 1):
            a = ang0 + (ang1 - ang0) * i / segs
            px = cx + rx * math.cos(a)
            pz = cz + rz * math.sin(a)
            bvs.append(self._v((px, y0, pz), r0))
            tvs.append(self._v((px, y1, pz), r1))
        # For increasing angle (ang1 > ang0), (b[i+1], b[i], t[i], t[i+1]) points radially outward
        step_pos = ang1 > ang0
        for i in range(segs):
            vs = (bvs[i + 1], bvs[i], tvs[i], tvs[i + 1]) if step_pos else (bvs[i], bvs[i + 1], tvs[i + 1], tvs[i])
            try:
                self.bm.faces.new(vs).smooth = True
            except ValueError:
                pass
        if cap_top:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                vs = (tc, tvs[i + 1], tvs[i]) if step_pos else (tc, tvs[i], tvs[i + 1])
                try:
                    self.bm.faces.new(vs).smooth = False
                except ValueError:
                    pass

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        color_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        vert_cols = [None] * len(self.bm.verts)
        self.bm.verts.ensure_lookup_table()
        for idx, v in enumerate(self.bm.verts):
            vert_cols[idx] = self.vcols.get(v, (1.0, 1.0, 1.0, 1.0))
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                vi = mesh.loops[li].vertex_index
                color_attr.data[li].color = vert_cols[vi]
        self.bm.free()

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb is not None and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (
                self.emissive_rgb[0], self.emissive_rgb[1], self.emissive_rgb[2], 1.0
            )
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# Same world origin, local yaw and triangular interpolation as chunk-decode.js.
# This courtyard is all dry land. Stop if a later terrain bake adds water.
CS, SN = math.cos(.34), math.sin(.34)
X0, Z0 = 2987.01180946, 9741.96475
PAVING = .083


def paving_lift(x, z):
    # The service drive along z=7 and pedestrian ribbons are sampled at
    # 3 m intervals by the chunk worker. Leave room for their chord error.
    if x > 158 and z < -71:
        # No painted road under the upper approach. Set the paving closer to
        # the walkable grade and return to the road offset at the south edge.
        t = min(1, max(0, (z+76)/5))
        return sac_stairs.LIFT + t*(PAVING+.046-sac_stairs.LIFT)
    lane = min(1, max(0, (81-x)/6), max(0, (8-abs(z-7))/4))
    foot = min(1, max(0, (x-60)/9))
    # At the bend beside the foyer the path ribbon reaches 170 mm.
    # Taper the extra 56 mm to zero at the next row of stone panels.
    bend = max(0,1-abs(x-134)/15) * max(0,1-abs(z-3)/4)
    return PAVING + max(.11*lane, .046*foot + .056*bend)


@lru_cache(None)
def terrain_tile(tx, tz):
    path = os.path.join(OUT_DIR, '..', '..', 'chunks', f'height_{tx}_{tz}.bin')
    with open(path, 'rb') as stream:
        data = stream.read()
    assert data[:4] == b'HDEM'
    _, _, _, cell, n, halo = struct.unpack_from('<HhhHHH', data, 4)
    assert cell == 10
    return data, n, halo


@lru_cache(None)
def height(i, j):
    data, n, halo = terrain_tile(i//100, j//100)
    k = (j%100+halo)*n + i%100+halo
    assert data[16+2*n*n+k] != 3
    return struct.unpack_from('<h', data, 16+2*k)[0]/10


def grid(x, z):
    return (X0+CS*x+SN*z)/10, (Z0-SN*x+CS*z)/10


def ground(x, z):
    gx, gz = grid(x,z)
    i, j = int(gx), int(gz)
    u, v = gx-i, gz-j
    a,b,c,d = height(i,j), height(i+1,j), height(i,j+1), height(i+1,j+1)
    if u+v <= 1:
        return a + (b-a)*u + (c-a)*v
    return d + (c-d)*(1-u) + (b-d)*(1-v)


def grade(x, z):
    return ground(x,z)-ground(0,0)


def paving_shade(x,z):
    # Ground contact at the existing lantern bases and under the projecting
    # canopy. This tint is baked once at export, including on the joints.
    if x < 159 or z > -39:
        return 1
    dx = min(abs(x-162),abs(x-192))
    dz = min(abs(z-v) for v in (-108,-87,-69))
    # Rounded-square falloff follows the stone foot of each planter.
    lamp = max(0.,1-(max(dx,dz)**2+.36*min(dx,dz)**2)/5.5)
    entrance = max(0.,1-abs(x-177)/17) * min(1.,max(0.,(z+58)/8))
    return 1 - .55*lamp - .30*entrance


def corner(i,j):
    x,z = i*10-X0, j*10-Z0
    return (CS*x-SN*z, SN*x+CS*z)


def paving_panel(bucket, left, right, back, front, shade):
    def clip(pts, axis, limit, sign):
        out = []
        for a,b in zip(pts[-1:]+pts, pts):
            inside = (b[axis]-limit)*sign >= 0
            if inside != ((a[axis]-limit)*sign >= 0):
                t = (limit-a[axis]) / (b[axis]-a[axis])
                out.append(tuple(u+(v-u)*t for u,v in zip(a,b)))
            if inside:
                out.append(b)
        return out

    # Test only native 10 m cells in the rotated panel's bounding box.
    us,vs = zip(*(grid(x,z) for x in (left,right) for z in (back,front)))
    for i in range(int(min(us)), math.ceil(max(us))):
        for j in range(int(min(vs)), math.ceil(max(vs))):
            if (i,j) == sac_stairs.CELL:
                continue
            a,b,c,d = corner(i,j),corner(i+1,j),corner(i,j+1),corner(i+1,j+1)
            for pts in ([a,c,b], [d,b,c]):
                for axis,limit,sign in ((0,left,1),(0,right,-1),(1,back,1),(1,front,-1)):
                    pts = clip(pts,axis,limit,sign)
                if len(pts) >= 3:
                    bucket.bm.faces.new([bucket._v((u,grade(u,v)+paving_lift(u,v),v), (*hex_rgb(shade,paving_shade(u,v)),1))
                                         for u,v in pts])


def build_seoul_arts_center(granite, bronze, skirt, glass, warm_glow, fount_glow):
    from sac_frontage import build_frontage, _lantern

    build_frontage(granite, bronze, skirt, glass, warm_glow, fount_glow, grade)
    # Opera House. The recessed lobby faces Music Square along local -X.
    # The edge of the brim extends over the pedestrian arc, clear at ground level.
    x, z = 180, -2
    stone, trim, roof, frame = 0xEBDDCB, 0xF8EDE1, 0x687A74, 0x39454C
    n = 64

    def drum(bucket, low, high, r, top, color, cap=False):
        bucket.frustum(x, z, r, top, low, high, n, color, cap_top=cap)

    def ring(bucket, low, high, inner, r, top, color):
        bucket.flared_ring(x, z, inner, r, inner, top, low, high, n, color)

    def radial(bucket, angle, radius, low, high, width, depth, color, buried=False, skin=False, soffit=False):
        # True radial alignment, including the undersides visible from the plaza.
        ca, sa = math.cos(angle), math.sin(angle)
        verts = []
        for y in (low, high):
            for dr, dt in ((0, -1), (1, -1), (1, 1), (0, 1)):
                r, t = radius + dr * depth, dt * width / 2
                point = x + r * ca - t * sa, y, z + r * sa + t * ca
                verts.append(bucket._v(point, (*hex_rgb(color), 1)))
        faces = ((0,1,2,3), (7,6,5,4), (0,4,5,1), (1,5,6,2), (2,6,7,3), (3,7,4,0))
        # Keep only the exposed planes of fine wall seams and eave ribs.
        if skin:
            faces = [faces[3]]
        elif soffit:
            faces = [faces[i] for i in (0,2,3,4,5)]
        elif buried:
            faces = faces[:-1]
        for face in faces:
            bucket.bm.faces.new([verts[k] for k in face])

    # Keep the lobby against the collision arc. Flat inner doors, with the
    # sloping edges of the square meeting fixed glazing on either side.
    drum(skirt, -14, -5.85, 39.7, 39.7, GRANITE_SKIRT, True)
    for bucket, radius, low, high, col in ((skirt,39.7,-5.85,-2.5,GRANITE_SKIRT),
                                           (granite,39.5,-2.5,4.3,stone)):
        bucket.arc_drum(x,z,radius,radius,low,high,math.pi+.34,3*math.pi-.34,58,col,cap_top=False)
    ring(granite, 4.25, 4.6, 36.9, 39.8, 39.8, trim)
    drum(glass, 4.6, 7.35, 39.8, 37.5, 0x6B888E)
    drum(granite, 7.35, 11.9, 37.6, 37.6, stone, True)
    ring(granite, 11.84, 12.1, 32, 37.85, 37.85, trim)
    drum(glass, 11.9, 19.4, 33.45, 33.45, 0x8B9F9D)
    for y in (12.28, 14.1, 17.5, 18.9):
        drum(bronze, y, y+.11, 33.58, 33.58, frame)
    for y in (8.82, 10.32):
        drum(skirt, y, y+.048, 37.64, 37.64, 0x94877B)
    for i in range(n):
        a = math.tau*i/n
        radial(bronze, a, 33.3, 12, 19.4, .13, .34, frame, skin=True)
        radial(skirt, a, 37.51, 7.4, 11.8, .052, .13, 0xA79A90, skin=True)
        # Sloped glazing mullions track the radius of the skylight.
        points = []
        for radius, y in ((39.86,4.6),(37.56,7.35)):
            for delta in (-.002,.002):
                point = x+radius*math.cos(a+delta), y, z+radius*math.sin(a+delta)
                points.append(bronze._v(point, (*hex_rgb(0xA4ACAA),1)))
        bronze.bm.faces.new([points[k] for k in (1,0,2,3)])
        if math.pi+.34 < a < 1.72*math.pi:
            radial(granite,a,39.55,-12,-2.54,.38,.39,0xAC9E92)
        if i % 2 == 0:
            u, v = x+36.25*math.cos(a), z+36.25*math.sin(a)
            # Lit faces use the existing night material. Split each shaft
            # along two radial seams, without any overlapping light shells.
            granite.arc_drum(u,v,.79,.79,12,19.4,a+.82,a+math.tau-.82,9,trim,cap_top=False)
            warm_glow.arc_drum(u,v,.79,.79,12,19.4,a-.82,a+.82,3,trim,cap_top=False)
            granite.frustum(u,v,.93,.93,18.96,19.43,10,stone,cap_top=False)
            radial(warm_glow,a,33.34,18.38,18.8,2.95,.24,DAY_WARM_GLOW,skin=True)
        for da in (0, .5):
            radial(bronze,a+da*math.tau/n,37.5,19.23,19.7,.26,11.7,0x796E60,soffit=True)

    # Shadow joints along the exposed section of the curved stone apron.
    start, end = math.pi+.34, math.tau+.16
    cells = 31
    for i in range(cells):
        a = start+(end-start)*i/cells
        radial(skirt,a,39.46,-2.50,4.23,.067,.10,0xB5A591,skin=True)
    for i in range(1,6):
        y = -2.48+i*1.12
        granite.arc_drum(x,z,39.58,39.58,y,y+.058,start,end,cells,0xBDAB94,cap_top=False)

    # Retaining courses end at the curved lobby to keep the glazing clear.
    for level in (-9.5, -6.2, -2.8):
        granite.arc_drum(x,z,39.92,39.92,level,level+.23,math.pi+.34,3*math.pi-.34,58,
                         0xB9A796,cap_top=False)
    # The four glazed pairs open onto a common landing. Keep a small offset
    # from the paving beneath the canopy for its darker stone threshold.
    foyer_z = z+.75
    curb = grade(139,foyer_z) + paving_lift(139,foyer_z)
    granite.box(138.9,curb-.12,foyer_z,4.8,.14,7.95,0xB8AFA0)
    granite.frustum(142.2,foyer_z,8.6,8.6,curb+4.54,curb+5.63,32,stone,cap_bot=True)
    bronze.frustum(142.2,foyer_z,8.66,8.66,curb+5.61,curb+5.72,32,frame,cap_top=False)
    warm_glow.arc_drum(142.2,foyer_z,8.59,8.59,curb+4.45,curb+4.55,
                       math.pi*.53, math.pi*1.47, 18,DAY_EAVE_GLOW,cap_top=False)
    # Clear both sides of the 2.6 m path, still inside the canopy.
    for dz in (-6.24,6.24):
        granite.frustum(137.05,foyer_z+dz,.39,.39,-5.8,curb+4.6,10,stone,cap_top=False)
    # Pale daylight reflection, darker sill and bronze rails. A narrow
    # glint above the door leaves is part of the existing night-light mesh.
    mid = math.pi-.019
    bay = .0245
    edges = [math.pi-.35, mid-.285, mid-.22, mid-.16]
    edges += [mid+i*bay for i in range(-4,5)]
    edges += [mid+.16, mid+.22, mid+.285, math.pi+.35]

    def pane(bucket, a, b, r, y0, y1, low, high):
        def vertex(angle,y,color):
            p = x+r*math.cos(angle), y, z+r*math.sin(angle)
            return bucket._v(p, (*hex_rgb(color),1))
        bucket.bm.faces.new([vertex(b,y0,low),vertex(a,y0,low),
                             vertex(a,y1,high),vertex(b,y1,high)])

    for i, (a,b) in enumerate(zip(edges,edges[1:])):
        door = 4 <= i < 12
        tone = 0x99ADAF if door else 0x637C84
        pane(glass,a,b,39.4,-5.85,curb+1.13,0x344448,tone)
        pane(glass,a,b,39.4,curb+1.13,curb+2.78,0x74878A,0xAABBB8 if door else 0x7D9193)
        pane(glass,a,b,39.4,curb+2.78,4.3,0x445A60,0xA7B9B8)
        pane(bronze,a,b,39.45,curb+2.67,curb+2.79,frame,0x706254)
        pane(bronze,a,b,39.45,curb+1.09,curb+1.15,frame,0x8C8375)
        if door:
            pane(bronze,a,b,39.49,curb+.02,curb+.16,frame,0xC6A87F)
            pane(warm_glow,a,b,39.46,curb+3.83,curb+3.9,DAY_WARM_GLOW,DAY_WARM_GLOW)
        radial(bronze,a,39.31,-5.85,4.24,.083,.24,frame,buried=True)
    for i in (-3,-1,1,3):
        for side in (-.0036,.0036):
            radial(bronze,mid+i*bay+side,39.4,curb+.87,curb+1.68,.053,.23,0xD3B17C,buried=True)
    # Low rolled brim and narrow crown, as seen from the square.
    ring(granite,19.34,19.75,32.8,49.8,50,0xB6A18A)
    ring(bronze,19.75,20.15,31,50.55,50.6,0x3B4948)
    for low, high, r, end in ((20.15,21.5,50.6,48.6),(21.5,22.8,48.6,44.5),
                              (22.8,23.7,44.5,37),(23.7,24.25,37,10)):
        drum(bronze,low,high,r,end,roof)
    for low,high,r,end in ((24.25,25.2,10,8),(25.2,35.5,8,6.7),
                           (35.5,36.1,6.7,5.8),(36.1,36.5,5.8,3.8)):
        drum(bronze,low,high,r,end,0x475D5B,high==36.5)

    def band(bucket, left, right, low, high, color, upper=None):
        # Horizontal course, with a baked tint towards the lintel.
        def corner(p, y, tone):
            return bucket._v((p[0],y,p[1]), (*hex_rgb(tone),1))
        bucket.bm.faces.new([corner(left,low,color),corner(right,low,color),
                             corner(right,high,upper or color),corner(left,high,upper or color)])

    wings = ((218,-11,51,76,17),(251,-16,29,33,12),(207,38,35,28,15),(188,51,31,24,12))

    def wing(cx, cz, w, d, top):
        # Keep the existing massing and the two glazed storeys. The wide
        # stone piers under them follow the same panel rhythm as the foyer.
        skirt.box(cx,-18,cz,w,20,d,0xB8A896,cap_top=False)
        granite.box(cx,2,cz,w,top-2,d,stone,cap_top=False)
        bronze.box(cx,top,cz,w+.4,.48,d+.4,roof,cap_bot=True)
        for y in (-10,-6,-2,1.9):
            granite.box(cx,y,cz,w+.19,.19,d+.19,stone)
        corners = [(cx-w/2,cz-d/2), (cx-w/2,cz+d/2),
                   (cx+w/2,cz+d/2), (cx+w/2,cz-d/2)]
        for (u,v),(a,b) in zip(corners,corners[1:]+corners[:1]):
            size = math.hypot(a-u,b-v)
            du, dv = (a-u)/size, (b-v)/size
            def at(t,depth):
                return u+du*t-dv*depth, v+dv*t+du*depth
            def stripe(mat,y,h,offset,color,upper=None):
                band(mat,at(-offset,offset),at(size+offset,offset),y,y+h,color,upper)
            for y in (5.1,9.4):
                stripe(glass,y,1.32,.080,0x5A7278,0xA9B8B6)
                stripe(bronze,y-.09,.12,.094,0x756858)
                stripe(bronze,y+1.26,.13,.094,frame)
            stripe(granite,top-.91,.78,.04,0xE5D9C6,0xAC9984)
            stripe(granite,top-.16,.14,.13,0xF2E7D5)
            for y in (-12,-8,-4,0,3.53,7.91):
                stripe(skirt,y,.065,.055,0x857868)
            for j in range(1,round(size/3)):
                t = j*size/round(size/3)
                # Ignore a mullion only where its entire cross section
                # lies inside the solid drum or another stage wing.
                q, r = at(t,0)
                if math.hypot(q-x,r-z)<32.8 or any(
                    abs(q-xx)<ww/2-.4 and abs(r-zz)<dd/2-.4 and hh>=top
                    for xx,zz,ww,dd,hh in wings):
                    continue
                band(bronze,at(t-.07,.14),at(t+.07,.14),4.98,10.87,frame)
                band(skirt,at(t-.032,.06),at(t+.032,.06),-13,4.98,0x927F6F)
                if top>13:
                    band(skirt,at(t-.032,.06),at(t+.032,.06),10.86,top-.9,0xBDAE98)
                if j%3==0:
                    band(granite,at(t-.19,.19),at(t+.19,.19),-13,4.97,0xB6A897,0xEDDECF)
                    for sign in (-.19,.19):
                        side=t+sign
                        band(granite,at(side,.0),at(side,.19),-13,4.97,0xB2A490,0xD3C9B8)

    # Backstage and service wing, stepped back from the curved vehicle approach.
    for cx,cz,w,d,top in wings:
        wing(cx,cz,w,d,top)
    # Calligraphy museum on the opposite side of the promenade.
    skirt.box(-20,-8,44.5,81,10,29,GRANITE_SKIRT)
    granite.box(-20,2,44.5,81,12.7,29,stone)
    glass.box(-20,2,29.9,74,10.5,.45,GLASS_LOBBY)
    for i in range(19):
        granite.box(-56+4*i,2,29.38,.56,11.6,1.04,trim)
    bronze.box(-20,14.7,44.5,82,1.3,30,roof,cap_bot=True)
    granite.box(-25,16,46,52,7,21,stone)
    bronze.box(-25,23,46,53,.6,22,roof)

    # World Music Fountain, two curtains of thin arcing streams and clustered jets.
    skirt.box(94,-3,35,41,5.4,16,GRANITE_SKIRT)
    glass.box(94,2.4,35,40.5,.08,15.5,WATER_POOL)
    for side in (-1,1):
        granite.box(94,2.4,35+side*7.8,41,.26,.48,trim)
        granite.box(94+side*20.25,2.4,35,.5,.26,15.15,trim)
        for i in range(18):
            cx=77+2*i
            for segment in range(6):
                points=[]
                for t in (segment/6,(segment+1)/6):
                    for dx in (-.05,.05):
                        point=(cx+dx,2.48+11*t*(1-t),35+side*(6.9-5.4*t))
                        points.append(fount_glow._v(point,(*hex_rgb(0xB9E1E5),1)))
                fount_glow.bm.faces.new([points[k] for k in (0,1,3,2)])
    for i in range(7):
        cx=79+5*i
        peak=4.8+5.6*(1-abs(i-3)/3)
        for j in range(9):
            a=math.tau*j/8
            r=0 if j==8 else .81
            fount_glow.frustum(cx+r*math.cos(a),35+r*math.sin(a),.14,.045,2.48,
                               peak-r*(1+.55*math.sin(3*a)),5,0xBCE2EB,cap_top=False)


    # Clip paving at the exact game terrain diagonals. A resampled 3 m grid can
    # cross the native triangle even when all four corners clear the grass.
    def pave(left, right, back, front):
        # Long granite panels and two inset lawns. Match color changes at the
        # old coordinates without tessellating each 3 m square.
        xs = {left, right, *range(left, right, 15), *range(left+3, right, 15)}
        xs.update(q for q in (27, 36, 60, 63, 66, 69, 75, 81) if left < q < right)
        zs = {back, front, *range(back+12, front, 12)}
        zs.update(q for q in (-6, -1, 3, 11, 15, 24) if back < q < front)
        if left == 159:
            xs.update((160,164,165,190,194))
            zs.update((-110,-108,-106,-89,-87,-85,-76,-71,-67))
        xs, zs = sorted(xs), sorted(zs)
        for x, x1 in zip(xs, xs[1:]):
            for z, z1 in zip(zs, zs[1:]):
                shade = 0xB1A294 if (x-left)%15 < 3 else (0xC6BEB4 if z//12%2 else 0xC2B9AE)
                if left == 159:
                    shade = 0xC9BEAD if (x-left)%15 < 3 else 0xE0D5C3
                if 27 <= x < 63 and 15 <= z < 24:
                    shade = 0x779357
                if 36 <= x < 66 and -6 <= z < 3:
                    shade = 0x788F55
                paving_panel(granite, x, x1, z, z1, shade)

    pave(-45,72,-9,27)
    pave(72,141,-33,51)
    pave(24,72,27,45)
    for x,z in ((76,19),(96,19),(116,19),(133,19),(112,-10)):
        _lantern(granite,bronze,warm_glow,x,grade(x,z)+paving_lift(x,z)-.04,z)

    # Stone paving on the north approach. Compact two-vertex ribbons break
    # only at the native 10 m terrain triangles. No runtime texture sampling.
    def breaks(x,z,x1,z1):
        a,b = grid(x,z)
        c,d = grid(x1,z1)
        cuts = {0.,1.}
        for p,q in ((a,c),(b,d),(a+b,c+d)):
            if abs(q-p)>.0001:
                for k in range(math.floor(min(p,q))+1,math.ceil(max(p,q))):
                    cuts.add((k-p)/(q-p))
        for level in (-76,-71):
            if min(z,z1) < level < max(z,z1):
                cuts.add((level-z)/(z1-z))
        for t in sorted(cuts):
            yield t, x+(x1-x)*t, z+(z1-z)*t

    def joint(x,z,x1,z1,lift,color):
        a,b = grid(x,z)
        c,d = grid(x1,z1)
        dx, dz = (.017,0) if x==x1 else (0,.022)
        prev = None
        for t,u,v in breaks(x,z,x1,z1):
            y = grade(u,v)+paving_lift(u,v)+lift
            edge = [granite._v((u+s*dx,y,v+s*dz),(*hex_rgb(color,paving_shade(u,v)),1)) for s in (-1,1)]
            if prev:
                mid = (last+t)*.5
                cell = (int(a+(c-a)*mid), int(b+(d-b)*mid))
                if cell != sac_stairs.CELL:
                    face = [*prev,*edge[::-1]]
                    granite.bm.faces.new(face if dz else face[::-1]).smooth = True
            prev, last = edge, t

    # Return each exposed edge below grade. Leave the opening at the
    # class 7 entry, where the flared apron takes over from the footway.
    for line in ((159,-117,159,-39), (198,-39,198,-117),
                 (174,-117,159,-117), (198,-117,183,-117)):
        prev = None
        for _,x,z in breaks(*line):
            y = grade(x,z)
            edge = [granite._v((x,y+t,z),(*hex_rgb(shade),1))
                    for t,shade in ((paving_lift(x,z),0xC6B8A4),(-.12,0x93826D))]
            if prev:
                granite.bm.faces.new([*prev,*edge[::-1]])
            prev = edge

    for i in range(29):
        u = 160.7+i*1.2
        joint(u,-116.6,u,-58,.014,0xB3A895 if i%5 else 0x988C78)
    for i in range(-8,42):
        v = -107+i*1.2
        joint(160.7,v,194.3,v,.023,0xC1B6A4 if i%5 else 0xA79A86)

    # North approach from Banpo-daero. The entrance node is close to (177,-53).
    # The terraced landing and canopy are estimates over the sloping DEM.
    pave(159,198,-117,-39)
    sac_stairs.steps(granite, corner, grade, hex_rgb)
    sac_stairs.entry(granite, grade, hex_rgb)
    for x in (162,192):
        for z in (-108,-87,-69):
            sac_stairs.post(granite, bronze, warm_glow, x, z, grade, hex_rgb)
    # Match the rise to the hill, including its crossfall. The projected
    # treads sit within one low riser of the playable surface.
    cuts = (167,170,174,178,182,187)
    for i in range(16):
        back = -49.5-i*.525
        edge = back-.525
        color = (*hex_rgb(0xC2BAAC if i%2 else 0xC9C0B1),1)

        def tread(u,v,d=0):
            y = grade(u,back)+paving_lift(u,back)-d
            return granite._v((u,y,v),color)

        for a,b in zip(cuts, cuts[1:]):
            left, right = tread(a,edge), tread(b,edge)
            granite.bm.faces.new([tread(a,back),tread(b,back),right,left])
            granite.bm.faces.new([left,right,tread(b,edge,.22),tread(a,edge,.22)])
    # The dark side returns used to be a single unbroken plane. Follow
    # the bronze frame spacing around the corners of the projecting lobby.
    glass.box(177,-10.2,-44.8,18,8.45,9.4,0x688488)
    for a,b,north in (((186,-49.5),(168,-49.5),True), ((168,-49.5),(168,-40.1),False),
                      ((186,-40.1),(186,-49.5),False)):
        def at(t,offset):
            return (a[0]+(b[0]-a[0])*t+(a[1]-b[1])*offset,
                    a[1]+(b[1]-a[1])*t+(b[0]-a[0])*offset)
        for low,high,shade,highlight in ((-10.2,-8.10,0x314449,0x7B8B88),
                                          (-8.10,-6.26,0x687F82,0xBCC4BC),
                                          (-6.26,-3.22,0x47616B,0x94AAAB),
                                          (-3.22,-1.75,0x849FA2,0x343E42)):
            band(glass,at(0,.002),at(1,.002),low,high,shade,highlight)
        for y in (-8.10,-6.25,-3.23,-2.23):
            band(bronze,at(0,.005),at(1,.005),y,y+.085,frame,0x93806B)
        if not north:
            for i in range(7):
                t = i/6
                band(bronze,at(t-.006,.010),at(t+.006,.010),-10.2,-1.76,frame)
    granite.box(177,-1.77,-45.7,21,.65,12.9,trim,cap_bot=True)
    for i in range(13):
        u = 168+1.5*i
        bronze.box(u,-10.2,-49.57,.13,8.45,.23,frame)
        if i%4 == 2:
            floor = grade(u,-49.6)
            bronze.box(u,floor+2.68,-49.66,3,.11,.12,0x986F47)
            for offset in (-.15,.15):
                bronze.box(u+offset,floor+1.06,-49.67,.055,.77,.11,0xC4A479)
        if i%4==0:
            granite.frustum(u,-51,.32,.32,-10.35,-1.75,10,trim)
    for y in (-6.23,-2.25):
        bronze.box(177,y,-49.6,18,.15,.24,frame)
    for side in (-1,1):
        u = 177+side*9.1
        for i in range(21):
            v = -49.5-i*.42
            y = grade(u,v)
            if i%5 == 0:
                bronze.box(u,y,v,.09,1.16,.09,frame)
            bronze.box(u,y+1.10,v,.11,.11,.44,frame)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite    = BucketBuilder("SAC_Pale_Granite",         roughness=0.62, metallic=0.06)
    bronze     = BucketBuilder("SAC_Gat_Bronze_Roof",      roughness=0.42, metallic=0.48)
    skirt      = BucketBuilder("SAC_Granite_Skirt",        roughness=0.74, metallic=0.05)
    glass      = BucketBuilder("SAC_Curved_Glass",         roughness=0.27, metallic=0.28)
    warm_glow  = BucketBuilder("SAC_Lobby_Warm_Glow",      roughness=0.20, metallic=0.08,
                               emissive_rgb=(1.00, 0.48, 0.13), emissive_strength=1.85)
    fount_glow = BucketBuilder("SAC_Fountain_Accent_Glow", roughness=0.18, metallic=0.12,
                               emissive_rgb=(0.40, 0.88, 1.00), emissive_strength=1.95)

    build_seoul_arts_center(granite, bronze, skirt, glass, warm_glow, fount_glow)

    objs = [b.to_object() for b in (granite, bronze, skirt, glass, warm_glow, fount_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[seoul-arts-center] Built {len(objs)} meshes, {total_tris} tris:")
    for o in objs:
        print(f"  - {o.name}: {len(o.data.polygons)} tris, {len(o.data.vertices)} verts")

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_attributes=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_tangents=False,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )
    size = os.path.getsize(OUT_GLB)
    print(f"[seoul-arts-center] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
