"""
scripts/blender/gen_hero_changdeokgung_donhwamun.py
Blender 4.0.2 Headless Hero Landmark Generator (code: MIT, 3D model: CC-BY-SA-4.0)

Changdeokgung Donhwamun (창덕궁 돈화문, Treasure No. 383, UNESCO World Heritage,
Jongno-gu Waryong-dong, 37.577858, 126.989937).
Zero-JS GLB Hero Asset (`public/models/heroes/changdeokgung-donhwamun.glb`).

Local Three.js coordinate frame (matched via to_b(lx, ly, lz) = (lx, -lz, ly)
with export_yup=True; rotated in-world by ry = 0.2469 rad):
  - +Z: South front facade facing Yulgok-ro ceremonial plaza
  - -Z: North rear facade facing Changdeokgung inner court
  - -X: West lower street side (asymmetric granite podium top y = 1.45 m)
  - +X: East upper street side (asymmetric granite podium top y = 2.55 m)
  - Strict localX envelope inside [-15.8, +16.5] m (zero overlap with palace-changdeokgung)
  - Deep foundation skirt down to minY = -3.50 m

5 merged PBR meshes (5 Draw Calls total, 0 embedded textures, vertex-colored COLOR_0):
  1. Stone_Granite    (roughness 0.88, metallic 0.02, non-emissive)
  2. Timber_Dancheong (roughness 0.70, metallic 0.04, non-emissive)
  3. Roof_Giwa        (roughness 0.80, metallic 0.05, non-emissive)
  4. Bronze_Hardware  (roughness 0.38, metallic 0.82, non-emissive)
  5. Night_Emissive   (roughness 0.35, metallic 0.05, warm golden emissive strength 1.55)

Usage:
  /usr/bin/blender --background --python-exit-code 1 \
    --python scripts/blender/gen_hero_changdeokgung_donhwamun.py -- \
    --raw /tmp/r6_s1_donhwamun/raw.glb \
    --out public/models/heroes/changdeokgung-donhwamun.glb \
    --review-dir /tmp/r6_s1_donhwamun
"""
import math
import os
import random
import subprocess
import sys
import tempfile
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT = ROOT / "public" / "models" / "heroes" / "changdeokgung-donhwamun.glb"

# Exact DONHWAMUN_SPEC coordinates (meters)
SKIRT_Y = -3.50
Y_CENTER = 0.45
Y_WEST = 1.45
Y_EAST = 2.55
C1X = (-11.0, -6.6, -2.2, 2.2, 6.6, 11.0)
C1Z = (-4.8, 0.0, 4.8)
Y1_TOP = 5.05

Y2 = 7.50
L2H = 3.85
Y2_TOP = Y2 + L2H  # 11.35 m
C2X = (-9.2, -5.52, -1.84, 1.84, 5.52, 9.2)
C2Z = (-3.6, 3.6)

# Palette (sRGB hex, converted to linear in hex_rgb)
STONE_BASE = 0xc6bfb2
STONE_LIGHT = 0xd9d2c5
STONE_WARM = 0xcdc5b6
STONE_DARK = 0x999286
STONE_JOINT = 0x857e73
STONE_STEP = 0xd2cbbd
STONE_CHEEK = 0xcbc4b7

RED_COL = 0x92271d      # Palace vermilion column (석간주/주홍)
RED_GATE = 0x872118     # Deep vermilion studded gate leaf (판문)
RED_BRIGHT = 0xa82e21   # Hongsal spear slats & rail highlight
RED_DARK = 0x6a1d16     # Dark timber beams & frames
DAN_GREEN = 0x266350    # Palace celadon green (뇌록)
DAN_TEAL = 0x357c66     # Brighter jade green bracket arm
DAN_BLUE = 0x254b73     # Cobalt blue dancheong accent (군청)
DAN_OCHRE = 0xc28e3a    # Warm ochre-gold (황토/금단청)
DAN_WHITE = 0xe8e1d2    # Crisp dancheong white band (호분)
WOOD_DARK = 0x382419    # Aged pine rafters, soffits, gable wood
WOOD_DECK = 0x5c3c27    # Upper balcony floor & threshold timber
WALL_BRICK = 0x8b6754   # Palace terracotta-grey patterned brick (화방벽)
WALL_MORTAR = 0xc5bdb0  # Brick lime mortar backing
WALL_PLASTER = 0xe2dacb # Traditional palace lime plaster (회벽)
HANJI_DAY = 0xe9dec4    # Translucent hanji lattice paper in daylight
PLAQUE_GOLD = 0xc89a3c  # Signboard gilded border
PLAQUE_INK = 0x181513   # Lacquered signboard field

GIWA_MAIN = 0x323841    # Deep charcoal-slate giwa tile
GIWA_RIB = 0x282d35     # Sukiwa barrel rib crest
GIWA_VALLEY = 0x3a414b  # Amkiwa valley slight highlight
GIWA_EAVE = 0x242931    # Scalloped eave fascia & sumaksae
RIDGE_TILE = 0x454c57   # Stacked jaksae ridge tile
RIDGE_LIME = 0xdcd7cb   # Crisp white-lime ridge plaster (양성바름)
GUARDIAN_DARK = 0x3d434c

BRONZE_DARK = 0x3a3228  # Forged wrought-iron strap hinges & ring pulls
BRONZE_STUD = 0x6a5535  # Patinated bronze door studs (광두정)
BRONZE_GOLD = 0xcfa246  # Gilded calligraphy & finials

EM_EAVE = 0xffcf7e      # Warm golden under-eave bracket uplight
EM_HANJI = 0xffc66d     # Warm amber upper-story hanji glow
EM_PLAQUE = 0xffdc96    # Signboard warm accent light
EM_LANTERN = 0xffe0a3   # Courtyard stone-corner lantern glow


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (
        min(1.0, max(0.0, srgb_to_linear(r) * shade)),
        min(1.0, max(0.0, srgb_to_linear(g) * shade)),
        min(1.0, max(0.0, srgb_to_linear(b) * shade)),
    )


def to_b(lx, ly, lz):
    """Map Three.js local (lx, ly, lz) to Blender (x, y, z) with det = +1."""
    return (lx, -lz, ly)


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}
        self.rng = random.Random(383)

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def _face(self, vs, smooth=False):
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
            return f
        except ValueError:
            return None

    def add_quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        self._face(vs, smooth=smooth)

    def add_tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        self._face(vs, smooth=smooth)

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0,
            cap_top=True, cap_bottom=False, faces="NSEW"):
        """Axis-aligned box with selective face culling to keep v/t lean."""
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        if "S" in faces:
            self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        if "N" in faces:
            self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.92)
        if "W" in faces:
            self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.89)
        if "E" in faces:
            self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.95)
        if cap_top:
            self.add_quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.04)
        if cap_bottom:
            self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bottom=False):
        """Shared-vertex 8-vertex box for compact small architectural trim."""
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.03)
        r0 = (c0[0], c0[1], c0[2], 1.0)
        r1 = (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0)
        b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0)
        b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1)
        t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1)
        t01 = self._v((x0, y1, z1), r1)
        flist = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if cap_top:
            flist.append((t01, t11, t10, t00))
        if cap_bottom:
            flist.append((b00, b10, b11, b01))
        for vs in flist:
            self._face(vs, smooth=False)

    def rotated_box(self, cx, y0, cz, w, h, d, yaw, hex_c, shade=1.0,
                    cap_top=True, cap_bottom=False):
        """Box rotated around local Y axis by yaw radians."""
        cy, sy = math.cos(yaw), math.sin(yaw)
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h

        def pt(dx, y, dz):
            return (cx + dx * cy + dz * sy, y, cz - dx * sy + dz * cy)

        b00 = pt(-hx, y0, -hz)
        b10 = pt(hx, y0, -hz)
        b11 = pt(hx, y0, hz)
        b01 = pt(-hx, y0, hz)
        t00 = pt(-hx, y1, -hz)
        t10 = pt(hx, y1, -hz)
        t11 = pt(hx, y1, hz)
        t01 = pt(-hx, y1, hz)
        self.add_quad(b01, b11, t11, t01, hex_c, shade * 1.00)
        self.add_quad(b10, b00, t00, t10, hex_c, shade * 0.92)
        self.add_quad(b00, b01, t01, t00, hex_c, shade * 0.89)
        self.add_quad(b11, b10, t10, t11, hex_c, shade * 0.95)
        if cap_top:
            self.add_quad(t01, t11, t10, t00, hex_c, shade * 1.04)
        if cap_bottom:
            self.add_quad(b00, b10, b11, b01, hex_c, shade * 0.78)

    def lathe(self, cx, cz, rings, segs, hex_c, shade=1.0, smooth=True,
              cap_top=False, cap_bottom=False, angle_offset=0.0):
        """Revolved profile around vertical Y axis: rings = [(y, radius), ...]."""
        c = hex_rgb(hex_c, shade)
        v_rings = []
        for y, r in rings:
            ring = []
            for i in range(segs):
                a = angle_offset + (i / segs) * math.tau
                ca, sa = math.cos(a), math.sin(a)
                s = 0.92 + 0.10 * abs(ca)
                rc = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
                ring.append(self._v((cx + ca * r, y, cz + sa * r), rc))
            v_rings.append(ring)
        for ri in range(len(v_rings) - 1):
            r0 = v_rings[ri]
            r1 = v_rings[ri + 1]
            for i in range(segs):
                j = (i + 1) % segs
                self._face((r0[j], r0[i], r1[i], r1[j]), smooth=smooth)
        if cap_top:
            y_top, _ = rings[-1]
            tc = (min(1.0, c[0] * 1.04), min(1.0, c[1] * 1.04), min(1.0, c[2] * 1.04), 1.0)
            ct = self._v((cx, y_top, cz), tc)
            top = v_rings[-1]
            for i in range(segs):
                j = (i + 1) % segs
                self._face((ct, top[j], top[i]), smooth=False)
        if cap_bottom:
            y_bot, _ = rings[0]
            bc = (min(1.0, c[0] * 0.80), min(1.0, c[1] * 0.80), min(1.0, c[2] * 0.80), 1.0)
            cb = self._v((cx, y_bot, cz), bc)
            bot = v_rings[0]
            for i in range(segs):
                j = (i + 1) % segs
                self._face((cb, bot[i], bot[j]), smooth=False)

    def tube(self, pts, radius, hex_c, segs=6, shade=1.0, end_radius=None,
             cap_start=False, cap_end=False, smooth=True):
        """Swept circular/polygonal tube along 3D Three.js polyline pts."""
        n = len(pts)
        if n < 2:
            return
        vecs = [Vector(p) for p in pts]
        c = hex_rgb(hex_c, shade)
        v_rings = []
        up_ref = Vector((0.0, 1.0, 0.0))
        prev_u = None
        for i, pt in enumerate(vecs):
            if i == 0:
                t = (vecs[1] - vecs[0]).normalized()
            elif i == n - 1:
                t = (vecs[-1] - vecs[-2]).normalized()
            else:
                t = (vecs[i + 1] - vecs[i - 1]).normalized()
            if t.length < 1e-6:
                t = Vector((1.0, 0.0, 0.0))
            if prev_u is None:
                u = t.cross(up_ref)
                if u.length < 1e-4:
                    u = t.cross(Vector((1.0, 0.0, 0.0)))
                u.normalize()
            else:
                u = (prev_u - t * prev_u.dot(t))
                if u.length < 1e-4:
                    u = t.cross(up_ref)
                u.normalize()
            prev_u = u
            v = t.cross(u).normalized()
            mix = i / (n - 1)
            r = radius if end_radius is None else radius * (1.0 - mix) + end_radius * mix
            ring = []
            for j in range(segs):
                a = (j / segs) * math.tau
                off = (u * math.cos(a) + v * math.sin(a)) * r
                s = 0.90 + 0.14 * max(0.0, math.sin(a))
                rc = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
                p = pt + off
                ring.append(self._v((p.x, p.y, p.z), rc))
            v_rings.append(ring)
        # Note: (u, v, t) is right-handed so (r0[i], r0[j], r1[j], r1[i]) faces outward!
        for i in range(n - 1):
            r0 = v_rings[i]
            r1 = v_rings[i + 1]
            for j in range(segs):
                k = (j + 1) % segs
                self._face((r0[j], r0[k], r1[k], r1[j]), smooth=smooth)
        if cap_start:
            rc = (c[0], c[1], c[2], 1.0)
            cs = self._v((vecs[0].x, vecs[0].y, vecs[0].z), rc)
            r0 = v_rings[0]
            for j in range(segs):
                k = (j + 1) % segs
                self._face((cs, r0[k], r0[j]), smooth=False)
        if cap_end:
            rc = (min(1.0, c[0] * 1.05), min(1.0, c[1] * 1.05), min(1.0, c[2] * 1.05), 1.0)
            ce = self._v((vecs[-1].x, vecs[-1].y, vecs[-1].z), rc)
            r1 = v_rings[-1]
            for j in range(segs):
                k = (j + 1) % segs
                self._face((ce, r1[j], r1[k]), smooth=False)

    def extrude_profile(self, profile_2d, half_w, axis, side, origin_xyz, hex_c, shade=1.0):
        """Extrude a 2D (outward, up) CCW polygon along cross axis (+/- half_w).
        axis='z': outward along side*Z, cross along X.
        axis='x': outward along side*X, cross along Z.
        """
        ox, oy, oz = origin_xyz
        n = len(profile_2d)
        c = hex_rgb(hex_c, shade)
        r_side = (c[0], c[1], c[2], 1.0)
        c_top = hex_rgb(hex_c, shade * 1.06)
        r_top = (c_top[0], c_top[1], c_top[2], 1.0)

        def make_pt(cross, out_d, up_d):
            if axis == "z":
                return (ox + cross, oy + up_d, oz + side * out_d)
            return (ox + side * out_d, oy + up_d, oz + cross)

        # Build two side rings
        ring_a = [self._v(make_pt(-half_w, o, u), r_side) for o, u in profile_2d]
        ring_b = [self._v(make_pt(+half_w, o, u), r_top) for o, u in profile_2d]

        # Determine natural orientation via signed area & axis/side
        # Check cross product of first side cap face against expected outward normal
        p0 = Vector(make_pt(+half_w, profile_2d[0][0], profile_2d[0][1]))
        p1 = Vector(make_pt(+half_w, profile_2d[1][0], profile_2d[1][1]))
        p2 = Vector(make_pt(+half_w, profile_2d[2][0], profile_2d[2][1]))
        expected_b = Vector((1.0, 0.0, 0.0)) if axis == "z" else Vector((0.0, 0.0, 1.0))
        norm_b = (p1 - p0).cross(p2 - p0)
        flip = norm_b.dot(expected_b) < 0

        if not flip:
            self._face(ring_b, smooth=False)
            self._face(list(reversed(ring_a)), smooth=False)
            for i in range(n):
                j = (i + 1) % n
                self._face((ring_a[i], ring_a[j], ring_b[j], ring_b[i]), smooth=False)
        else:
            self._face(list(reversed(ring_b)), smooth=False)
            self._face(ring_a, smooth=False)
            for i in range(n):
                j = (i + 1) % n
                self._face((ring_b[i], ring_b[j], ring_a[j], ring_a[i]), smooth=False)

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.verts.ensure_lookup_table()
        cols = [self.vcols.get(v, (0.5, 0.5, 0.5, 1.0)) for v in self.bm.verts]
        self.bm.to_mesh(mesh)
        self.bm.free()

        col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for vi, rgba in enumerate(cols):
            col_attr.data[vi].color = rgba
        mesh.color_attributes.active_color = col_attr

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        if self.emissive_rgb is not None:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def add_ashlar_face(stone, axis, fixed_coord, sign, u0, u1, y0, y1,
                    course_h=0.54, block_len=1.65, depth=0.032):
    """Multi-course honed granite ashlar facing proud of mortar backing (zero Z-fighting)."""
    height = y1 - y0
    span = u1 - u0
    if height < 0.14 or span < 0.25:
        return
    courses = max(1, round(height / course_h))
    ch = height / courses
    cols = max(1, round(span / block_len))
    gap_y = 0.016
    gap_u = 0.018
    for ci in range(courses):
        cy0 = y0 + ci * ch + gap_y * 0.5
        cy1 = y0 + (ci + 1) * ch - gap_y * 0.5
        stagger = 0.5 * (ci % 2)
        breaks = [0.0]
        for k in range(1 - (ci % 2), cols):
            t = (k + stagger) / cols
            if 0.08 < t < 0.92:
                breaks.append(t)
        breaks.append(1.0)
        for t0, t1 in zip(breaks, breaks[1:]):
            bu0 = u0 + t0 * span + gap_u * 0.5
            bu1 = u0 + t1 * span - gap_u * 0.5
            if bu1 - bu0 < 0.10:
                continue
            tone = stone.rng.choice((STONE_BASE, STONE_WARM, STONE_LIGHT))
            shade = stone.rng.uniform(0.92, 1.04)
            if axis == "z":
                cz = fixed_coord + sign * (depth * 0.5)
                faces = "SEW" if sign > 0 else "NEW"
                stone.box((bu0 + bu1) * 0.5, cy0, cz, bu1 - bu0, cy1 - cy0, depth,
                          tone, shade, cap_top=True, cap_bottom=False, faces=faces)
            else:
                cx = fixed_coord + sign * (depth * 0.5)
                faces = "ENS" if sign > 0 else "WNS"
                stone.box(cx, cy0, (bu0 + bu1) * 0.5, depth, cy1 - cy0, bu1 - bu0,
                          tone, shade, cap_top=True, cap_bottom=False, faces=faces)


def build_podiums_and_stairs(stone, bronze, em):
    """Central pass-through podium, north/south staircases with somaetdol, and asymmetric side podiums."""
    # 1. Central pass-through granite podium core (lx = [-7.0, +7.0], lz = [-6.1, +6.1], y = [-3.50, 0.45])
    stone.box(0.0, SKIRT_Y, 0.0, 14.0, Y_CENTER - SKIRT_Y, 12.2,
              STONE_JOINT, 0.95, cap_top=True, cap_bottom=False)

    # Articulated bakseok granite floor slabs across central pass-through (y = 0.45..0.474)
    nx_slabs, nz_slabs = 7, 6
    sx_w = 13.6 / nx_slabs
    sz_d = 11.8 / nz_slabs
    for ix in range(nx_slabs):
        for iz in range(nz_slabs):
            cx = -6.8 + (ix + 0.5) * sx_w
            cz = -5.9 + (iz + 0.5) * sz_d
            is_center = abs(cx) < 2.2
            hex_c = STONE_LIGHT if is_center else stone.rng.choice((STONE_BASE, STONE_WARM))
            shade = stone.rng.uniform(0.95, 1.03)
            stone.box(cx, Y_CENTER, cz, sx_w - 0.035, 0.024, sz_d - 0.035,
                      hex_c, shade, cap_top=True, cap_bottom=False)

    # 2. North (-Z) and South (+Z) wide ceremonial staircases (lx = [-6.6, +6.6], y = 0.45 -> -0.35)
    num_steps = 5
    tread = 0.48
    y_bot = -0.35
    dy = (Y_CENTER - y_bot) / num_steps
    for s_dir in (1, -1):
        z_start = s_dir * 6.10
        total_run = num_steps * tread
        stone.box(0.0, SKIRT_Y, z_start + s_dir * (total_run * 0.5),
                  13.2, y_bot - SKIRT_Y + 0.02, total_run, STONE_DARK, 0.94, cap_top=False)
        for st in range(num_steps):
            step_top = Y_CENTER - st * dy
            step_z0 = z_start + s_dir * (st * tread)
            step_z1 = z_start + s_dir * ((st + 1) * tread)
            cz = (step_z0 + step_z1) * 0.5 - s_dir * 0.023
            for seg_x0, seg_x1 in ((-6.6, -2.2), (-2.2, 2.2), (2.2, 6.6)):
                stone.box((seg_x0 + seg_x1) * 0.5, y_bot - 0.02, cz,
                          (seg_x1 - seg_x0) - 0.025, step_top - (y_bot - 0.02), tread - 0.058,
                          STONE_STEP if abs(seg_x0 + seg_x1) < 1.0 else STONE_BASE,
                          stone.rng.uniform(0.96, 1.02), cap_top=True)
            lip_z = step_z1 - s_dir * 0.024
            stone.box(0.0, step_top - 0.045, lip_z, 13.18, 0.049, 0.056, STONE_LIGHT, 1.02)

        # Carved somaetdol (소맷돌) stone cheek blocks flanking stairs at lx = +/- 6.84
        for sx in (-1, 1):
            cx = sx * 6.84
            stone.box(cx, SKIRT_Y, z_start + s_dir * (total_run * 0.5 + 0.12),
                      0.56, y_bot - SKIRT_Y + 0.08, total_run + 0.24, STONE_DARK, 0.92)
            cheek_segs = 4
            for cs in range(cheek_segs):
                t0 = cs / cheek_segs
                t1 = (cs + 1) / cheek_segs
                z_a = z_start + s_dir * (t0 * (total_run + 0.18))
                z_b = z_start + s_dir * (t1 * (total_run + 0.18))
                top_h = (Y_CENTER + 0.42) * (1.0 - 0.72 * t0) + (y_bot + 0.16) * (0.72 * t0)
                stone.box(cx, y_bot, (z_a + z_b) * 0.5, 0.52, top_h - y_bot, abs(z_b - z_a) + 0.01,
                          STONE_CHEEK, 0.99 - cs * 0.02)
                stone.box(cx, top_h, (z_a + z_b) * 0.5, 0.58, 0.09, abs(z_b - z_a) + 0.02,
                          STONE_LIGHT, 1.03)
            foot_z = z_start + s_dir * (total_run + 0.24)
            stone.box(cx, y_bot, foot_z, 0.58, 0.46, 0.34, STONE_LIGHT, 1.01)
            stone.lathe(cx, foot_z, [(y_bot + 0.46, 0.19), (y_bot + 0.55, 0.16), (y_bot + 0.62, 0.09)],
                        6, STONE_LIGHT, 1.03, smooth=False, cap_top=True)

    # 3. Asymmetric flanking granite podiums:
    #    West: lx = [-12.40, -6.96], top y = 1.45 m
    #    East: lx = [+6.96, +12.40], top y = 2.55 m
    for sx, x_outer, x_inner, top_y in (
        (-1, -12.40, -6.96, Y_WEST),
        (+1, +12.40, +6.96, Y_EAST),
    ):
        x0, x1 = min(x_outer, x_inner), max(x_outer, x_inner)
        cx = (x0 + x1) * 0.5
        w = x1 - x0
        coping_h = 0.24
        body_top = top_y - coping_h
        stone.box(cx, SKIRT_Y, 0.0, w, body_top - SKIRT_Y, 12.2, STONE_JOINT, 0.94, cap_top=True)
        stone.box(cx, SKIRT_Y, 0.0, w + 0.18, -0.25 - SKIRT_Y, 12.38, STONE_DARK, 0.90, cap_top=True)

        add_ashlar_face(stone, "z", +6.10, +1, x0, x1, -0.30, body_top, course_h=0.54, block_len=1.50)
        add_ashlar_face(stone, "z", -6.10, -1, x0, x1, -0.30, body_top, course_h=0.54, block_len=1.50)
        add_ashlar_face(stone, "x", x_outer, sx, -6.10, +6.10, -0.30, body_top, course_h=0.54, block_len=1.65)
        add_ashlar_face(stone, "x", x_inner, -sx, -6.10, +6.10, Y_CENTER, body_top, course_h=0.52, block_len=1.65)

        cx_cap = cx + sx * 0.06
        w_cap = w + 0.24
        stone.box(cx_cap, body_top, 0.0, w_cap, coping_h * 0.65, 12.56, STONE_LIGHT, 1.02)
        stone.box(cx_cap, body_top + coping_h * 0.65, 0.0, w_cap - 0.10, coping_h * 0.35, 12.46,
                  STONE_LIGHT, 1.05)

        # Stone plaza lantern stand on south front corner of each asymmetric podium
        lx_l = sx * 9.8
        lz_l = 5.55
        stone.box(lx_l, top_y, lz_l, 0.68, 0.22, 0.68, STONE_LIGHT, 1.01)
        stone.box(lx_l, top_y + 0.22, lz_l, 0.44, 0.14, 0.44, STONE_BASE, 0.98)
        bronze.box(lx_l, top_y + 0.36, lz_l, 0.48, 0.06, 0.48, BRONZE_DARK, 0.95)
        for dx in (-0.19, 0.19):
            for dz in (-0.19, 0.19):
                bronze.slim_box(lx_l + dx, top_y + 0.42, lz_l + dz, 0.05, 0.34, 0.05, BRONZE_DARK, 0.95)
        bronze.box(lx_l, top_y + 0.76, lz_l, 0.56, 0.08, 0.56, BRONZE_DARK, 0.98)
        em.slim_box(lx_l, top_y + 0.43, lz_l, 0.31, 0.31, 0.31, EM_LANTERN, 1.0, cap_top=True)


def build_wing_walls(stone, timber, roof):
    """Stepped stone-and-brick palace wing walls (궁장) with tiled caps inside localX [-15.8, +16.5]."""
    wall_specs = [
        (-1, -15.70, -12.32, 2.35, 3.95),
        (+1, +12.32, +16.38, 2.95, 4.55),
    ]
    z_center = -0.50
    wall_d = 1.18
    for sx, x0, x1, y_stone_top, y_brick_top in wall_specs:
        cx = (x0 + x1) * 0.5
        w = x1 - x0
        stone.box(cx, SKIRT_Y, z_center, w, y_stone_top - SKIRT_Y, wall_d, STONE_JOINT, 0.94)
        add_ashlar_face(stone, "z", z_center + wall_d * 0.5, +1, x0, x1, -0.30, y_stone_top,
                        course_h=0.55, block_len=1.35)
        add_ashlar_face(stone, "z", z_center - wall_d * 0.5, -1, x0, x1, -0.30, y_stone_top,
                        course_h=0.55, block_len=1.35)
        stone.box(cx, y_stone_top, z_center, w + 0.08, 0.18, wall_d + 0.10, STONE_LIGHT, 1.03)

        # Palace brick & plaster patterned upper wall (궁장)
        y_b0 = y_stone_top + 0.18
        bh = y_brick_top - y_b0
        timber.box(cx, y_b0, z_center, w - 0.02, bh, wall_d - 0.14, WALL_PLASTER, 0.99)
        # Decorative terracotta/brick running band panels (lower, mid diamond/blocks, upper lime frieze)
        for s_face in (-1, 1):
            fz = z_center + s_face * ((wall_d - 0.14) * 0.5 + 0.016)
            faces = "SEW" if s_face > 0 else "NEW"
            # Lower brick panel band
            timber.box(cx, y_b0 + 0.08, fz, w - 0.16, bh * 0.36, 0.032, WALL_BRICK, 0.96, faces=faces)
            # Mid checkered brick panels (4 panels along wall)
            n_cols = 4
            bw = (w - 0.24) / n_cols
            for k in range(n_cols):
                bx = x0 + 0.12 + (k + 0.5) * bw
                timber.box(bx, y_b0 + bh * 0.48, fz, bw - 0.08, bh * 0.30, 0.032,
                           WALL_BRICK if k % 2 == 0 else STONE_WARM, 0.98, faces=faces)
            # Upper lime plaster cornice strip
            timber.box(cx, y_brick_top - 0.14, fz, w - 0.06, 0.12, 0.035, WALL_PLASTER, 1.03, faces=faces)

        # Traditional tiled gable coping roof (담장 기와지붕)
        y_cap = y_brick_top
        cap_w = w + 0.12
        cap_d = wall_d + 0.44
        cap_h = 0.48
        timber.box(cx, y_cap - 0.04, z_center, cap_w - 0.06, 0.08, cap_d - 0.16, WOOD_DARK, 0.94)
        n_ribs = max(6, round(cap_w / 0.48))
        x_lo = cx - cap_w * 0.5
        x_hi = cx + cap_w * 0.5
        for side in (-1, 1):
            z_eave = z_center + side * (cap_d * 0.5)
            z_ridge = z_center + side * 0.08
            eave_vs = []
            ridge_vs = []
            for i in range(n_ribs * 2 + 1):
                u = i / (n_ribs * 2)
                px = x_lo + u * cap_w
                dy_rib = 0.055 if (i % 2 == 1) else 0.0
                c_t = hex_rgb(GIWA_RIB if i % 2 == 1 else GIWA_VALLEY, 1.0 if side > 0 else 0.94)
                rgba = (c_t[0], c_t[1], c_t[2], 1.0)
                eave_vs.append(roof._v((px, y_cap + dy_rib, z_eave), rgba))
                ridge_vs.append(roof._v((px, y_cap + cap_h + dy_rib * 0.6, z_ridge), rgba))
            for i in range(len(eave_vs) - 1):
                if side > 0:
                    roof._face((eave_vs[i], eave_vs[i + 1], ridge_vs[i + 1], ridge_vs[i]), smooth=True)
                else:
                    roof._face((eave_vs[i + 1], eave_vs[i], ridge_vs[i], ridge_vs[i + 1]), smooth=True)
            roof.box(cx, y_cap - 0.09, z_eave - side * 0.02, cap_w, 0.11, 0.06, GIWA_EAVE, 0.96)
        ex = x_lo if sx < 0 else x_hi
        if sx < 0:
            roof.add_tri((ex, y_cap, z_center - cap_d * 0.5),
                         (ex, y_cap, z_center + cap_d * 0.5),
                         (ex, y_cap + cap_h + 0.04, z_center), WALL_PLASTER, 0.92)
        else:
            roof.add_tri((ex, y_cap, z_center + cap_d * 0.5),
                         (ex, y_cap, z_center - cap_d * 0.5),
                         (ex, y_cap + cap_h + 0.04, z_center), WALL_PLASTER, 0.95)
        roof.box(cx, y_cap + cap_h, z_center, cap_w + 0.02, 0.16, 0.24, RIDGE_TILE, 1.0)
        roof.box(cx, y_cap + cap_h + 0.05, z_center, cap_w + 0.03, 0.07, 0.26, RIDGE_LIME, 1.03)
        roof.box(cx, y_cap + cap_h + 0.16, z_center, cap_w + 0.04, 0.07, 0.28, GIWA_MAIN, 1.0)


def add_juchoseok(stone, cx, y0, cz, w=0.84, h_sq=0.20, h_drum=0.14):
    """Carved palace column base stone (주초석): square plinth + chamfered octagonal drum."""
    stone.box(cx, y0, cz, w, h_sq, w, STONE_LIGHT, 1.01)
    r_bot = w * 0.44
    r_top = w * 0.38
    stone.lathe(
        cx, cz,
        [(y0 + h_sq, r_bot), (y0 + h_sq + h_drum, r_top)],
        8, STONE_WARM, 1.02, smooth=False, cap_top=True, angle_offset=math.pi / 8.0,
    )


def add_entasis_column(timber, cx, y0, cz, h, r_base, r_belly, r_top, segs=10):
    """Turned Korean palace entasis column (배흘림 원기둥) with dancheong 머리초 neck bands."""
    y_neck = y0 + h - 0.34
    rings = [
        (y0, r_base),
        (y0 + h * 0.30, r_belly),
        (y0 + h * 0.68, (r_belly + r_top) * 0.51),
        (y_neck, r_top * 1.02),
    ]
    timber.lathe(cx, cz, rings, segs, RED_COL, 1.00, smooth=True)
    # Dancheong 머리초 decorative collar at column top (celadon -> ochre)
    timber.lathe(cx, cz, [(y_neck, r_top * 1.04), (y_neck + 0.22, r_top * 1.02)], segs, DAN_GREEN, 1.01, smooth=True)
    timber.lathe(cx, cz, [(y_neck + 0.22, r_top * 1.04), (y0 + h, r_top * 1.00)], segs, DAN_OCHRE, 1.03, smooth=True)


def add_dapo_cluster(timber, x, y_base, z, axis, side, scale=1.0, is_column=True):
    """Sculpted multi-tier Korean palace Dapo Gongpo (다포 공포) bracket cluster.
    Includes 주두 (capital), 3-tier projecting carved 살미 arms, 첨차 cross-arms, and 소로 blocks
    with authentic celadon/crimson/blue/ochre/white dancheong bands.
    """
    s = scale
    # 1. 주두 (Main capital block, top covered by salmi tier 0)
    jw = (0.48 if is_column else 0.38) * s
    jh = 0.16 * s
    timber.slim_box(x, y_base, z, jw, jh, jw, DAN_OCHRE if is_column else RED_DARK, 1.01, cap_top=False)

    # 2. 3-tier projecting sculpted 살미 (salmi) lotus-tip bracket arms + 첨차 + 소로
    for tier in range(3):
        ty = y_base + jh + tier * 0.175 * s
        reach = (0.42 + tier * 0.22) * s
        back = 0.18 * s
        arm_h = 0.145 * s
        profile = [
            (-back, 0.0),
            (reach * 0.62, 0.0),
            (reach, arm_h * 0.85),
            (reach * 0.72, arm_h * 1.02),
            (-back, arm_h * 0.90),
        ]
        arm_color = (DAN_TEAL, DAN_GREEN, RED_BRIGHT)[tier]
        timber.extrude_profile(profile, 0.072 * s, axis, side, (x, ty, z), arm_color, 1.00)

        # Horizontal cross-arm (첨차) & outer 소로 bearing block
        cw = (0.66 + tier * 0.28) * s
        cd = 0.13 * s
        if tier in (0, 2):
            if axis == "z":
                timber.slim_box(x, ty + 0.01 * s, z + side * (reach * 0.48), cw, arm_h * 0.76, cd,
                                DAN_GREEN if tier == 0 else DAN_BLUE, 0.98, cap_top=(tier == 2))
                timber.slim_box(x, ty + arm_h * 0.78, z + side * (reach * 0.80),
                                0.16 * s, 0.08 * s, 0.16 * s, DAN_WHITE if tier == 2 else DAN_OCHRE, 1.04, cap_top=False)
            else:
                timber.slim_box(x + side * (reach * 0.48), ty + 0.01 * s, z, cd, arm_h * 0.76, cw,
                                DAN_GREEN if tier == 0 else DAN_BLUE, 0.98, cap_top=(tier == 2))
                timber.slim_box(x + side * (reach * 0.80), ty + arm_h * 0.78, z,
                                0.16 * s, 0.08 * s, 0.16 * s, DAN_WHITE if tier == 2 else DAN_OCHRE, 1.04, cap_top=False)
        else:
            # Mid-tier bright ochre 소로 cap on salmi nose
            if axis == "z":
                timber.slim_box(x, ty + arm_h * 0.78, z + side * (reach * 0.76),
                                0.16 * s, 0.08 * s, 0.16 * s, DAN_OCHRE, 1.03, cap_top=False)
            else:
                timber.slim_box(x + side * (reach * 0.76), ty + arm_h * 0.78, z,
                                0.16 * s, 0.08 * s, 0.16 * s, DAN_OCHRE, 1.03, cap_top=False)


def build_ground_floor(stone, timber, bronze, em):
    """5x2 bay ground floor: 18 entasis columns, 3 open studded panmun gate bays, hongsal, outer walls, dapo."""
    # 1. Columns and juchoseok bases across 6x3 grid
    for ix, lx in enumerate(C1X):
        base_y = Y_EAST if ix == 5 else (Y_WEST if ix == 0 else Y_CENTER)
        for lz in C1Z:
            add_juchoseok(stone, lx, base_y, lz, w=0.84, h_sq=0.20, h_drum=0.14)
            col_y0 = base_y + 0.34
            col_h = Y1_TOP - col_y0 - 0.32
            add_entasis_column(timber, lx, col_y0, lz, col_h, 0.295, 0.320, 0.268, segs=10)

    # 2. 3 Central pass-through bays (lx = -6.6..+6.6, walkable!) with inward-swung studded panmun & hongsal
    for k in (1, 2, 3):
        x0 = C1X[k] + 0.32
        x1 = C1X[k + 1] - 0.32
        bay_w = x1 - x0
        bay_cx = (x0 + x1) * 0.5

        timber.box(bay_cx, 3.92, 0.0, bay_w + 0.12, 0.28, 0.38, RED_DARK, 0.98)
        timber.box(bay_cx, 4.20, 0.0, bay_w + 0.12, 0.08, 0.42, DAN_GREEN, 1.00)
        timber.box(bay_cx, 4.74, 0.0, bay_w + 0.12, 0.12, 0.28, RED_DARK, 0.98)
        n_slats = 9
        slat_pitch = bay_w / (n_slats + 1)
        for si in range(1, n_slats + 1):
            sx = x0 + si * slat_pitch
            timber.slim_box(sx, 4.28, 0.0, 0.065, 0.56, 0.065, RED_BRIGHT, 1.03, cap_top=False)

        # Open double vermilion studded 판문 (panmun) gates swung cleanly inward (-Z courtyard side)
        leaf_w = bay_w * 0.455
        leaf_h = 3.40
        leaf_t = 0.12
        for side_jamb, hinge_x in ((-1, x0 + 0.08), (+1, x1 - 0.08)):
            stone.box(hinge_x + side_jamb * 0.02, Y_CENTER, -0.02, 0.28, 0.14, 0.30, STONE_LIGHT, 1.0)
            dir_x = -side_jamb
            angle = math.radians(83.0)
            ux = dir_x * math.cos(angle)
            uz = -math.sin(angle)
            leaf_cx = hinge_x + ux * (leaf_w * 0.5)
            leaf_cz = -0.10 + uz * (leaf_w * 0.5)
            yaw = math.atan2(-uz, ux)

            timber.rotated_box(leaf_cx, Y_CENTER + 0.04, leaf_cz, leaf_w, leaf_h, leaf_t,
                               yaw, RED_GATE, 1.00, cap_top=True)
            for ry in (Y_CENTER + 0.22, Y_CENTER + 1.18, Y_CENTER + 2.26, Y_CENTER + 3.22):
                timber.rotated_box(leaf_cx, ry, leaf_cz, leaf_w + 0.01, 0.16, leaf_t + 0.035,
                                   yaw, RED_DARK, 0.96, cap_top=True)
            for hy in (Y_CENTER + 0.30, Y_CENTER + 1.26, Y_CENTER + 2.34, Y_CENTER + 3.26):
                h_cx = hinge_x + ux * 0.34
                h_cz = -0.10 + uz * 0.34
                bronze.rotated_box(h_cx, hy - 0.04, h_cz, 0.62, 0.09, leaf_t + 0.055,
                                   yaw, BRONZE_DARK, 0.96, cap_top=True)
            for r_row in (Y_CENTER + 0.72, Y_CENTER + 1.72, Y_CENTER + 2.74):
                for sc in (0.28, 0.52, 0.76):
                    s_x = hinge_x + ux * (leaf_w * sc)
                    s_z = -0.10 + uz * (leaf_w * sc)
                    bronze.rotated_box(s_x, r_row, s_z, 0.09, 0.09, leaf_t + 0.055,
                                       yaw, BRONZE_STUD, 1.04, cap_top=True)
            kx = hinge_x + ux * (leaf_w * 0.78)
            kz = -0.10 + uz * (leaf_w * 0.78)
            bronze.rotated_box(kx, Y_CENTER + 1.56, kz, 0.16, 0.18, leaf_t + 0.075,
                               yaw, BRONZE_GOLD, 1.02, cap_top=True)

    # 3. Outer bays (lx = -11.0..-6.6 West & +6.6..+11.0 East) with hwabangbyeok + lime plaster walls
    for sx, x0, x1, base_y in (
        (-1, -10.70, -6.92, Y_WEST),
        (+1, +6.92, +10.70, Y_EAST),
    ):
        w_cx = (x0 + x1) * 0.5
        w_len = x1 - x0
        wall_h = Y1_TOP - 0.44 - base_y
        stone.box(w_cx, base_y, 0.0, w_len, 0.28, 0.58, STONE_LIGHT, 1.00)
        hw_h = min(1.05, wall_h * 0.45)
        timber.box(w_cx, base_y + 0.28, 0.0, w_len, hw_h, 0.48, WALL_BRICK, 0.96)
        y_mid = base_y + 0.28 + hw_h
        timber.box(w_cx, y_mid, 0.0, w_len + 0.06, 0.18, 0.56, RED_DARK, 0.98)
        up_h = max(0.35, (Y1_TOP - 0.48) - (y_mid + 0.18))
        timber.box(w_cx, y_mid + 0.18, 0.0, w_len, up_h, 0.44, WALL_PLASTER, 1.00)
        if up_h > 0.65:
            win_y = y_mid + 0.30
            win_h = min(0.68, up_h - 0.20)
            timber.box(w_cx, win_y, 0.0, 1.45, win_h, 0.49, RED_COL, 0.98)
            timber.box(w_cx, win_y + 0.08, 0.0, 1.25, win_h - 0.16, 0.52, HANJI_DAY, 0.98)
            for dx in (-0.30, 0.0, 0.30):
                timber.slim_box(w_cx + dx, win_y + 0.08, 0.0, 0.05, win_h - 0.16, 0.55, RED_DARK, 0.96, cap_top=False)
        timber.box(sx * 11.0, base_y + 0.20, -0.25, 0.46, wall_h - 0.15, 0.60, WALL_PLASTER, 0.96)

    # 4. Exposed ceiling crossbeams (대들보) & coffered soffit over ground floor walk-through
    for lx in C1X:
        timber.box(lx, Y1_TOP - 0.42, 0.0, 0.36, 0.36, 9.6, DAN_GREEN, 0.96, cap_bottom=True)
    for lz in C1Z:
        timber.box(0.0, Y1_TOP - 0.44, lz, 22.6, 0.42, 0.42, DAN_GREEN, 0.98, cap_bottom=True)
        timber.box(0.0, Y1_TOP - 0.02, lz, 22.8, 0.16, 0.48, DAN_OCHRE, 1.02, cap_bottom=True)
    for lx in (C1X[0], C1X[-1]):
        timber.box(lx, Y1_TOP - 0.44, 0.0, 0.42, 0.42, 10.2, DAN_GREEN, 0.96, cap_bottom=True)
        timber.box(lx, Y1_TOP - 0.02, 0.0, 0.48, 0.16, 10.4, DAN_OCHRE, 1.01, cap_bottom=True)
    timber.box(0.0, Y1_TOP + 0.08, 0.0, 22.0, 0.14, 9.6, WOOD_DARK, 0.90, cap_top=True, cap_bottom=True)

    # 5. Full Ground-Floor Multi-Tier Dapo Gongpo (주심포 + 주간포) around all 4 elevations
    y_gp1 = Y1_TOP + 0.14
    for side_z in (-1, 1):
        lz = side_z * 4.8
        for lx in C1X:
            add_dapo_cluster(timber, lx, y_gp1, lz, "z", side_z, scale=1.00, is_column=True)
        for k in range(len(C1X) - 1):
            for frac in (1.0 / 3.0, 2.0 / 3.0):
                jx = C1X[k] + (C1X[k + 1] - C1X[k]) * frac
                add_dapo_cluster(timber, jx, y_gp1, lz, "z", side_z, scale=0.94, is_column=False)
        timber.box(0.0, y_gp1 + 0.72, lz + side_z * 0.78, 24.4, 0.22, 0.24, DAN_TEAL, 1.00, cap_bottom=True)
        timber.box(0.0, y_gp1 + 0.94, lz + side_z * 0.78, 24.5, 0.10, 0.26, RED_COL, 0.98)

    for side_x in (-1, 1):
        lx = side_x * 11.0
        for lz in C1Z:
            add_dapo_cluster(timber, lx, y_gp1, lz, "x", side_x, scale=1.00, is_column=True)
        for k in range(len(C1Z) - 1):
            jz = (C1Z[k] + C1Z[k + 1]) * 0.5
            add_dapo_cluster(timber, lx, y_gp1, jz, "x", side_x, scale=0.94, is_column=False)
        timber.box(lx + side_x * 0.78, y_gp1 + 0.72, 0.0, 0.24, 0.22, 11.4, DAN_TEAL, 0.98, cap_bottom=True)
        timber.box(lx + side_x * 0.78, y_gp1 + 0.94, 0.0, 0.26, 0.10, 11.5, RED_COL, 0.96)

    # 6. Night_Emissive recessed under outer eave purlins & central bay walk-through soffit lights
    for side_z in (-1, 1):
        em.slim_box(0.0, y_gp1 + 0.66, side_z * 5.56, 23.6, 0.06, 0.08, EM_EAVE, 1.0, cap_bottom=True)
    for side_x in (-1, 1):
        em.slim_box(side_x * 11.76, y_gp1 + 0.66, 0.0, 0.08, 0.06, 10.8, EM_EAVE, 1.0, cap_bottom=True)
    for lx in (-4.4, 0.0, 4.4):
        bronze.box(lx, Y1_TOP - 0.05, 0.0, 0.88, 0.08, 1.85, BRONZE_DARK, 0.92, cap_bottom=True)
        em.slim_box(lx, Y1_TOP - 0.10, 0.0, 0.74, 0.05, 1.65, EM_EAVE, 1.0, cap_bottom=True)


def add_gyejanangan_run(timber, p0, p1, y_base, out_dir):
    """Carved Korean palace bent-leg wooden balustrade (계자난간) along horizontal segment."""
    a = Vector((p0[0], y_base, p0[1]))
    b = Vector((p1[0], y_base, p1[1]))
    delta = b - a
    span = delta.length
    along_x = abs(delta.x) >= abs(delta.z)
    cx = (a.x + b.x) * 0.5
    cz = (a.z + b.z) * 0.5

    if along_x:
        timber.box(cx, y_base + 0.02, cz, span + 0.14, 0.14, 0.18, RED_DARK, 0.97)
        timber.box(cx, y_base + 0.36, cz, span + 0.10, 0.08, 0.12, DAN_GREEN, 1.00)
        timber.box(cx, y_base + 0.74, cz, span + 0.24, 0.12, 0.22, RED_BRIGHT, 1.02)
        timber.box(cx, y_base + 0.68, cz, span + 0.16, 0.06, 0.14, DAN_OCHRE, 1.02)
    else:
        timber.box(cx, y_base + 0.02, cz, 0.18, 0.14, span + 0.14, RED_DARK, 0.96)
        timber.box(cx, y_base + 0.36, cz, 0.12, 0.08, span + 0.10, DAN_GREEN, 0.99)
        timber.box(cx, y_base + 0.74, cz, 0.22, 0.12, span + 0.24, RED_BRIGHT, 1.01)
        timber.box(cx, y_base + 0.68, cz, 0.14, 0.06, span + 0.16, DAN_OCHRE, 1.01)

    ox, oz = out_dir
    n_bays = max(4, round(span / 1.55))
    for i in range(n_bays + 1):
        t = i / n_bays
        px = a.x + delta.x * t
        pz = a.z + delta.z * t
        is_end = (i == 0 or i == n_bays)
        axis = "z" if along_x else "x"
        side = oz if along_x else ox
        leg_profile = [
            (-0.04, -0.14),
            (0.06, -0.14),
            (0.14, 0.18),
            (0.06, 0.74),
            (-0.05, 0.74),
        ]
        timber.extrude_profile(leg_profile, 0.055 if is_end else 0.042, axis, side,
                               (px, y_base, pz), RED_COL if is_end else RED_DARK, 1.00)
        if is_end:
            timber.lathe(px, pz,
                         [(y_base + 0.86, 0.08), (y_base + 0.98, 0.09), (y_base + 1.06, 0.04)],
                         6, DAN_OCHRE, 1.04, smooth=False, cap_top=True)
        else:
            timber.slim_box(px, y_base + 0.56, pz, 0.12, 0.10, 0.12, DAN_TEAL, 1.02, cap_top=False)


def build_upper_story(timber, bronze, em):
    """5x1 bay upper pavilion (y = 7.50..11.35 m): balcony, gyejanangan, lattice doors, signboard, dapo."""
    timber.box(0.0, 7.12, 0.0, 20.50, 0.38, 9.50, WOOD_DECK, 0.96, cap_top=True, cap_bottom=True)
    timber.box(0.0, 7.36, 0.0, 20.76, 0.16, 9.76, RED_DARK, 0.98)
    timber.box(0.0, 5.80, 0.0, 18.80, 1.38, 7.60, RED_DARK, 0.90)

    add_gyejanangan_run(timber, (-10.0, +4.55), (+10.0, +4.55), Y2, (0, +1))
    add_gyejanangan_run(timber, (-10.0, -4.55), (+10.0, -4.55), Y2, (0, -1))
    add_gyejanangan_run(timber, (-10.0, -4.55), (-10.0, +4.55), Y2, (-1, 0))
    add_gyejanangan_run(timber, (+10.0, -4.55), (+10.0, +4.55), Y2, (+1, 0))

    for lx in C2X:
        for lz in C2Z:
            timber.lathe(lx, lz, [(Y2, 0.31), (Y2 + 0.12, 0.28)], 8, WOOD_DARK, 0.95, smooth=False, cap_top=True)
            add_entasis_column(timber, lx, Y2 + 0.12, lz, L2H - 0.42, 0.252, 0.272, 0.232, segs=10)

    timber.box(0.0, Y2 + 0.05, 0.0, 18.10, L2H - 0.35, 6.90, RED_DARK, 0.93)
    for side_z in (-1, 1):
        z_wall = side_z * 3.46
        f_out = "SEW" if side_z > 0 else "NEW"
        for k in range(5):
            bx0 = C2X[k] + 0.28
            bx1 = C2X[k + 1] - 0.28
            bcx = (bx0 + bx1) * 0.5
            bw = bx1 - bx0
            timber.box(bcx, Y2 + 2.94, z_wall, bw, 0.56, 0.14, WALL_PLASTER, 0.99, faces=f_out)
            timber.box(bcx, Y2 + 0.10, z_wall + side_z * 0.03, bw, 0.62, 0.14, RED_COL, 0.98, faces=f_out)
            timber.box(bcx, Y2 + 0.72, z_wall + side_z * 0.04, bw + 0.04, 0.10, 0.16, RED_DARK, 0.96, faces=f_out)
            timber.box(bcx, Y2 + 2.86, z_wall + side_z * 0.04, bw + 0.04, 0.12, 0.16, RED_DARK, 0.96, faces=f_out)
            door_y0 = Y2 + 0.82
            door_h = 2.04
            timber.box(bcx, door_y0, z_wall + side_z * 0.03, bw - 0.08, door_h, 0.05, HANJI_DAY, 0.99,
                       cap_top=False, faces="S" if side_z > 0 else "N")
            em.box(bcx, door_y0 + 0.06, z_wall + side_z * 0.055, bw - 0.18, door_h - 0.12, 0.018,
                   EM_HANJI, 1.0, cap_top=False, faces="S" if side_z > 0 else "N")
            mz = z_wall + side_z * 0.082
            for li in range(5):
                sx = bx0 + 0.04 + (bw - 0.08) * (li / 4.0)
                timber.box(sx, door_y0, mz, 0.075, door_h, 0.04, RED_COL, 1.01, cap_top=False, faces=f_out)
            for li in range(4):
                lx0 = bx0 + 0.04 + (bw - 0.08) * (li / 4.0)
                lw = (bw - 0.08) / 4.0
                timber.box(lx0 + lw * 0.5, door_y0, mz, 0.032, door_h, 0.032, RED_DARK, 0.99, cap_top=False, faces=f_out)
            for frac in (0.16, 0.48, 0.54, 0.84):
                timber.box(bcx, door_y0 + door_h * frac, mz, bw - 0.08, 0.034, 0.034, RED_DARK, 0.99, cap_top=True, faces="S" if side_z > 0 else "N")

    for side_x in (-1, 1):
        x_wall = side_x * 9.06
        f_out = "ENS" if side_x > 0 else "WNS"
        f_front = "E" if side_x > 0 else "W"
        timber.box(x_wall, Y2 + 0.10, 0.0, 0.14, 3.35, 6.72, WALL_PLASTER, 0.97, faces=f_out)
        timber.box(x_wall + side_x * 0.04, Y2 + 0.10, 0.0, 0.12, 0.68, 6.76, RED_COL, 0.96, faces=f_out)
        timber.box(x_wall + side_x * 0.04, Y2 + 2.86, 0.0, 0.12, 0.12, 6.76, RED_DARK, 0.96, faces=f_out)
        timber.box(x_wall + side_x * 0.04, Y2 + 0.82, 0.0, 0.06, 2.04, 2.40, HANJI_DAY, 0.98, cap_top=False, faces=f_front)
        em.box(x_wall + side_x * 0.065, Y2 + 0.88, 0.0, 0.018, 1.92, 2.26, EM_HANJI, 1.0, cap_top=False, faces=f_front)
        mx = x_wall + side_x * 0.090
        for lz in (-1.20, -0.60, 0.0, 0.60, 1.20):
            timber.box(mx, Y2 + 0.82, lz, 0.04, 2.04, 0.055 if abs(lz) in (0.0, 1.20) else 0.03,
                       RED_COL, 1.0, cap_top=False, faces=f_out)
        for frac in (0.18, 0.50, 0.82):
            timber.box(mx, Y2 + 0.82 + 2.04 * frac, 0.0, 0.036, 0.034, 2.40, RED_DARK, 0.99, cap_top=True, faces=f_front)

    # Carved 돈화문 (Donhwamun) Signboard Frame at (0, 10.50, +4.22)
    py = 10.12
    pz = 4.22
    pw, ph = 3.04, 1.26
    timber.box(0.0, py, pz, pw, ph, 0.16, PLAQUE_GOLD, 1.03)
    timber.box(0.0, py + 0.13, pz + 0.055, pw - 0.34, ph - 0.26, 0.075, PLAQUE_INK, 1.00)
    timber.box(0.0, py + ph - 0.13, pz + 0.075, pw + 0.04, 0.13, 0.09, PLAQUE_GOLD, 1.05)
    timber.box(0.0, py, pz + 0.075, pw + 0.04, 0.13, 0.09, PLAQUE_GOLD, 1.01)
    for sx in (-1, 1):
        timber.box(sx * (pw * 0.5 - 0.08), py + 0.13, pz + 0.075, 0.16, ph - 0.26, 0.09, PLAQUE_GOLD, 1.03)
        bronze.slim_box(sx * 1.12, py + ph, pz - 0.02, 0.06, 0.38, 0.06, BRONZE_DARK, 0.98, cap_top=False)
        bronze.slim_box(sx * 1.38, py + ph - 0.06, pz + 0.11, 0.14, 0.14, 0.04, BRONZE_GOLD, 1.05)
        bronze.slim_box(sx * 1.38, py + 0.06, pz + 0.11, 0.14, 0.14, 0.04, BRONZE_GOLD, 1.05)
    gz = pz + 0.105
    gy = py + 0.26
    for dx, dy, gw, gh in (
        (+0.62, 0.54, 0.30, 0.055), (+0.62, 0.36, 0.24, 0.12), (+0.62, 0.10, 0.26, 0.18),
        (+0.92, 0.44, 0.22, 0.055), (+0.90, 0.12, 0.06, 0.46), (+0.98, 0.10, 0.18, 0.06),
        (-0.16, 0.10, 0.065, 0.56), (-0.22, 0.42, 0.12, 0.22),
        (+0.10, 0.10, 0.065, 0.56), (+0.16, 0.36, 0.20, 0.06), (+0.18, 0.10, 0.22, 0.06),
        (-1.02, 0.08, 0.065, 0.62), (-0.54, 0.08, 0.065, 0.62),
        (-0.92, 0.44, 0.18, 0.24), (-0.64, 0.44, 0.18, 0.24),
        (-0.92, 0.65, 0.22, 0.055), (-0.64, 0.65, 0.22, 0.055),
    ):
        bronze.box(dx, gy + dy, gz, gw, gh, 0.028, BRONZE_GOLD, 1.05, faces="SEW")
    # Warm night wash recessed flush underneath the gold signboard bottom molding (zero air gap!)
    em.slim_box(0.0, py - 0.032, pz + 0.02, 2.50, 0.036, 0.06, EM_PLAQUE, 1.0, cap_top=False, cap_bottom=True)

    # Upper-story Changbang / Pyeongbang & Full Multi-Tier Dapo Gongpo (주심포 + 주간포)
    for lz in C2Z:
        timber.box(0.0, Y2_TOP - 0.36, lz, 18.9, 0.34, 0.36, DAN_GREEN, 0.99, cap_bottom=True)
        timber.box(0.0, Y2_TOP - 0.02, lz, 19.1, 0.14, 0.42, DAN_OCHRE, 1.02, cap_bottom=True)
    for lx in (C2X[0], C2X[-1]):
        timber.box(lx, Y2_TOP - 0.36, 0.0, 0.36, 0.34, 7.6, DAN_GREEN, 0.97, cap_bottom=True)
        timber.box(lx, Y2_TOP - 0.02, 0.0, 0.42, 0.14, 7.8, DAN_OCHRE, 1.01, cap_bottom=True)

    y_gp2 = Y2_TOP + 0.12
    for side_z in (-1, 1):
        lz = side_z * 3.60
        for lx in C2X:
            add_dapo_cluster(timber, lx, y_gp2, lz, "z", side_z, scale=0.88, is_column=True)
        for k in range(len(C2X) - 1):
            for frac in (1.0 / 3.0, 2.0 / 3.0):
                jx = C2X[k] + (C2X[k + 1] - C2X[k]) * frac
                add_dapo_cluster(timber, jx, y_gp2, lz, "z", side_z, scale=0.82, is_column=False)
        timber.box(0.0, y_gp2 + 0.64, lz + side_z * 0.68, 20.4, 0.20, 0.22, DAN_TEAL, 1.00, cap_bottom=True)
        timber.box(0.0, y_gp2 + 0.84, lz + side_z * 0.68, 20.5, 0.09, 0.24, RED_COL, 0.98)

    for side_x in (-1, 1):
        lx = side_x * 9.20
        for lz in C2Z:
            add_dapo_cluster(timber, lx, y_gp2, lz, "x", side_x, scale=0.88, is_column=True)
        for frac in (1.0 / 3.0, 2.0 / 3.0):
            jz = C2Z[0] + (C2Z[1] - C2Z[0]) * frac
            add_dapo_cluster(timber, lx, y_gp2, jz, "x", side_x, scale=0.82, is_column=False)
        timber.box(lx + side_x * 0.68, y_gp2 + 0.64, 0.0, 0.22, 0.20, 8.8, DAN_TEAL, 0.98, cap_bottom=True)
        timber.box(lx + side_x * 0.68, y_gp2 + 0.84, 0.0, 0.24, 0.09, 8.9, RED_COL, 0.96)

    # Recessed flush under outer eave purlin (외목도리) so brackets glow at night with zero floating bar
    for side_z in (-1, 1):
        em.slim_box(0.0, y_gp2 + 0.58, side_z * 4.26, 19.8, 0.06, 0.08, EM_EAVE, 1.0, cap_bottom=True)
    for side_x in (-1, 1):
        em.slim_box(side_x * 9.86, y_gp2 + 0.58, 0.0, 0.08, 0.06, 8.4, EM_EAVE, 1.0, cap_bottom=True)


def add_corrugated_slope(roof, timber, surface_fn, width_est, rows=5,
                         tile_pitch=0.52, rib_h=0.072, add_rafters=True,
                         rafter_pitch=1.08, soffit_drop=0.22):
    """Smooth shared-vertex corrugated 수키와/암키와 roof slope + fascia + 겹처마 rafters."""
    n_tiles = max(10, round(width_est / tile_pitch))
    du = 2.0 / n_tiles
    u_prof = []
    h_prof = []
    for i in range(n_tiles):
        u0 = -1.0 + i * du
        u_prof.append(u0)
        h_prof.append(0.0)
        u_prof.append(u0 + 0.5 * du)
        h_prof.append(rib_h)
    u_prof.append(1.0)
    h_prof.append(0.0)
    stride = len(u_prof)

    p00 = Vector(surface_fn(0.0, 0.0))
    p10 = Vector(surface_fn(0.1, 0.0))
    p01 = Vector(surface_fn(0.0, 0.1))
    nat_n = (p10 - p00).cross(p01 - p00)
    flip = nat_n.y < 0.0

    grid = []
    for r in range(rows + 1):
        t = r / rows
        row_vs = []
        for ci in range(stride):
            u = u_prof[ci]
            dh = h_prof[ci]
            x, y, z = surface_fn(u, t)
            is_crest = (ci % 2 == 1)
            c_hex = GIWA_RIB if is_crest else GIWA_VALLEY
            shade = (0.94 + 0.10 * t) * (1.04 if is_crest else 0.94)
            c = hex_rgb(c_hex, shade)
            row_vs.append(roof._v((x, y + dh, z), (c[0], c[1], c[2], 1.0)))
        grid.append(row_vs)

    for r in range(rows):
        for ci in range(stride - 1):
            v00 = grid[r][ci]
            v10 = grid[r][ci + 1]
            v11 = grid[r + 1][ci + 1]
            v01 = grid[r + 1][ci]
            if not flip:
                roof._face((v00, v10, v11, v01), smooth=True)
            else:
                roof._face((v00, v01, v11, v10), smooth=True)

    # Scalloped eave fascia closing front tile edge
    eave_top = []
    eave_bot = []
    c_eave = hex_rgb(GIWA_EAVE, 0.96)
    r_eave = (c_eave[0], c_eave[1], c_eave[2], 1.0)
    for ci in range(stride):
        u = u_prof[ci]
        dh = h_prof[ci]
        x, y, z = surface_fn(u, 0.0)
        eave_top.append(roof._v((x, y + dh, z), r_eave))
        eave_bot.append(roof._v((x, y - 0.14, z), r_eave))
    for ci in range(stride - 1):
        if not flip:
            roof._face((eave_bot[ci], eave_bot[ci + 1], eave_top[ci + 1], eave_top[ci]), smooth=False)
        else:
            roof._face((eave_top[ci], eave_top[ci + 1], eave_bot[ci + 1], eave_bot[ci]), smooth=False)

    # Dark timber eave soffit directly beneath roof slope (facing downward!)
    sof_u = 8
    sof_r = 3
    sof_grid = []
    c_sof = hex_rgb(WOOD_DARK, 0.90)
    r_sof = (c_sof[0], c_sof[1], c_sof[2], 1.0)
    for r in range(sof_r + 1):
        t = r / sof_r
        row_vs = []
        for ci in range(sof_u + 1):
            u = -1.0 + 2.0 * (ci / sof_u)
            x, y, z = surface_fn(u, t)
            row_vs.append(timber._v((x, y - soffit_drop, z), r_sof))
        sof_grid.append(row_vs)
    for r in range(sof_r):
        for ci in range(sof_u):
            v00 = sof_grid[r][ci]
            v10 = sof_grid[r][ci + 1]
            v11 = sof_grid[r + 1][ci + 1]
            v01 = sof_grid[r + 1][ci]
            if not flip:
                timber._face((v00, v01, v11, v10), smooth=False)
            else:
                timber._face((v00, v10, v11, v01), smooth=False)

    if not add_rafters:
        return

    # 겹처마: 평고대 fascia + upper square 부연 + lower smooth circular 서까래
    fascia_pts = [surface_fn(-1.0 + 2.0 * i / 10.0, 0.02) for i in range(11)]
    timber.tube([(x, y - 0.15, z) for x, y, z in fascia_pts], 0.068, DAN_GREEN, segs=4, shade=0.98, smooth=False)
    timber.tube([(x, y - 0.25, z) for x, y, z in fascia_pts], 0.058, RED_DARK, segs=4, shade=0.96, smooth=False)

    n_rafters = max(6, round(width_est / rafter_pitch))
    for ri in range(n_rafters):
        u = -0.94 + 1.88 * (ri + 0.5) / n_rafters
        p_out = surface_fn(u, 0.01)
        p_mid = surface_fn(u, 0.19)
        p_in = surface_fn(u, 0.42)
        timber.tube(
            [(p_out[0], p_out[1] - 0.16, p_out[2]), (p_mid[0], p_mid[1] - 0.22, p_mid[2])],
            0.056, DAN_OCHRE, segs=4, shade=1.00, cap_start=True, smooth=False,
        )
        timber.tube(
            [(p_mid[0], p_mid[1] - 0.28, p_mid[2]), (p_in[0], p_in[1] - 0.44, p_in[2])],
            0.066, DAN_TEAL, segs=5, shade=0.98, cap_start=False, smooth=True,
        )


def add_palace_ridge(roof, pts, radius=0.19, add_lime=True):
    """Crisp stacked Korean palace roof ridge (용마루/내림마루/추녀마루) with white-lime 양성바름."""
    if add_lime:
        roof.tube([(x, y + radius * 0.55, z) for x, y, z in pts], radius * 0.96, RIDGE_LIME,
                  segs=4, shade=1.03, cap_start=True, cap_end=True, smooth=False)
        roof.tube([(x, y + radius * 1.28, z) for x, y, z in pts], radius * 0.52, GIWA_MAIN,
                  segs=4, shade=0.98, cap_start=True, cap_end=True, smooth=False)
    else:
        roof.tube([(x, y + radius * 0.65, z) for x, y, z in pts], radius * 0.92, RIDGE_TILE,
                  segs=4, shade=1.00, cap_start=True, cap_end=True, smooth=False)


def add_japsang_and_yongdu(roof, diag_pts, count=5):
    """Sculpted 용두 (dragon head) and 잡상 (royal guardian figurines) along a hip ridge."""
    n = len(diag_pts)
    for idx in range(count):
        t = 0.06 + idx * 0.072
        f_idx = min(n - 2, int(t * (n - 1)))
        frac = t * (n - 1) - f_idx
        p0, p1 = diag_pts[f_idx], diag_pts[f_idx + 1]
        px = p0[0] + (p1[0] - p0[0]) * frac
        py = p0[1] + (p1[1] - p0[1]) * frac + 0.24
        pz = p0[2] + (p1[2] - p0[2]) * frac
        if idx == 0:
            roof.slim_box(px, py, pz, 0.20, 0.22, 0.20, GUARDIAN_DARK, 1.04)
            roof.slim_box(px, py + 0.22, pz, 0.14, 0.16, 0.14, RIDGE_LIME, 1.05)
        else:
            fh = 0.22 - idx * 0.012
            roof.lathe(px, pz, [(py, 0.072), (py + fh, 0.032)],
                       4, GUARDIAN_DARK, 1.02, smooth=False, cap_top=True)


def add_chwidu(roof, x, y, z, side_x):
    """Sculpted 취두 (dragon/owl-tail finial) crowning both ends of the main ridge."""
    profile = [
        (-0.20, 0.0),
        (0.24, 0.0),
        (0.36, 0.24),
        (0.26, 0.54),
        (-0.08, 0.50),
        (-0.22, 0.28),
    ]
    roof.extrude_profile(profile, 0.15, "x", side_x, (x, y, z), GUARDIAN_DARK, 1.05)
    roof.slim_box(x, y, z, 0.44, 0.11, 0.34, RIDGE_LIME, 1.04)


def build_lower_roof(roof, timber):
    """Sweeping lower heavy-eave hip roof (1층 처마지붕, w=29.4 m, d=15.6 m, base y=5.76 m).
    Tucks cleanly underneath the 2nd-story balcony deck (y=7.12 m) so the carved gyejanangan
    balustrade (y=7.50..8.38 m) stands 100% unobstructed around all four elevations.
    """
    hx, hz = 14.70, 7.80
    tx, tz = 9.40, 4.20
    y_eave = 5.76
    rise = 1.42
    corner_lift = 0.68

    def front_rear(u, t, side_z):
        x = u * (hx + (tx - hx) * t)
        z = side_z * (hz + (tz - hz) * t)
        y = y_eave + rise * (0.42 * t + 0.58 * (t ** 1.65)) + corner_lift * (abs(u) ** 5) * (1.0 - t)
        return (x, y, z)

    def east_west(u, t, side_x):
        x = side_x * (hx + (tx - hx) * t)
        z = u * (hz + (tz - hz) * t)
        y = y_eave + rise * (0.42 * t + 0.58 * (t ** 1.65)) + corner_lift * (abs(u) ** 5) * (1.0 - t)
        return (x, y, z)

    for side_z in (-1, 1):
        add_corrugated_slope(roof, timber, lambda u, t, sz=side_z: front_rear(u, t, sz),
                             width_est=2.0 * hx, rows=4, tile_pitch=0.52, rib_h=0.072,
                             add_rafters=True, rafter_pitch=1.08, soffit_drop=0.22)
    for side_x in (-1, 1):
        add_corrugated_slope(roof, timber, lambda u, t, sx=side_x: east_west(u, t, sx),
                             width_est=2.0 * hz, rows=4, tile_pitch=0.52, rib_h=0.072,
                             add_rafters=True, rafter_pitch=1.08, soffit_drop=0.22)

    for sx in (-1, 1):
        for sz in (-1, 1):
            diag = [front_rear(float(sx), i / 9.0, sz) for i in range(10)]
            add_palace_ridge(roof, diag, radius=0.17, add_lime=True)
            timber.tube([(x, y - 0.24, z) for x, y, z in diag[:6]], 0.14, RED_COL, segs=5, shade=0.98)
            add_japsang_and_yongdu(roof, diag, count=5)


def build_upper_roof(roof, timber, bronze):
    """Grand upper Paljak hip-and-gable roof (2층 팔작지붕, w=25.8 m, d=13.4 m, ridge y~16.1 m)."""
    hx, hz = 12.90, 6.70
    gx, gz = 7.45, 3.25
    y_eave = 12.02
    y_shoulder = 13.64
    y_ridge = 15.66
    corner_lift = 0.76

    def long_slope(u, t, side_z):
        if t <= 0.48:
            s = t / 0.48
            x = u * (hx + (gx - hx) * s)
            z = side_z * (hz + (gz - hz) * s)
            y = y_eave + (y_shoulder - y_eave) * (0.38 * s + 0.62 * (s ** 1.65))
            y += corner_lift * (abs(u) ** 5) * (1.0 - 0.68 * s)
            return (x, y, z)
        s = (t - 0.48) / 0.52
        x = u * gx
        z = side_z * gz * (1.0 - s)
        y = y_shoulder + (y_ridge - y_shoulder) * (0.36 * s + 0.64 * (s ** 1.45))
        y += (1.0 - s) * 0.22 * (abs(u) ** 5) + s * 0.22 * (abs(u) ** 3)
        return (x, y, z)

    def hip_slope(u, t, side_x):
        cx_p, cy_p, cz_p = long_slope(float(side_x), 0.48 * t, 1)
        x = cx_p
        z = u * cz_p
        lift_at_t = corner_lift * (1.0 - 0.68 * t)
        y = cy_p - (1.0 - abs(u) ** 5) * lift_at_t
        return (x, y, z)

    for side_z in (-1, 1):
        add_corrugated_slope(roof, timber, lambda u, t, sz=side_z: long_slope(u, t, sz),
                             width_est=2.0 * hx, rows=5, tile_pitch=0.50, rib_h=0.074,
                             add_rafters=True, rafter_pitch=1.06, soffit_drop=0.22)
    for side_x in (-1, 1):
        add_corrugated_slope(roof, timber, lambda u, t, sx=side_x: hip_slope(u, t, sx),
                             width_est=2.0 * hz, rows=4, tile_pitch=0.50, rib_h=0.074,
                             add_rafters=True, rafter_pitch=1.06, soffit_drop=0.22)

    for sx in (-1, 1):
        apex = long_slope(float(sx), 1.0, 1)
        s_front = long_slope(float(sx), 0.48, +1)
        s_rear = long_slope(float(sx), 0.48, -1)
        mid_base = hip_slope(0.0, 1.0, sx)
        gx_in = sx * (gx - 0.14)
        p_a = (gx_in, apex[1] - 0.06, 0.0)
        p_f = (gx_in, s_front[1] - 0.05, s_front[2])
        p_m = (gx_in, mid_base[1] - 0.04, 0.0)
        p_r = (gx_in, s_rear[1] - 0.05, s_rear[2])
        if sx > 0:
            timber.add_tri(p_f, p_m, p_a, WALL_PLASTER, 0.98)
            timber.add_tri(p_m, p_r, p_a, WALL_PLASTER, 0.94)
        else:
            timber.add_tri(p_m, p_f, p_a, WALL_PLASTER, 0.94)
            timber.add_tri(p_r, p_m, p_a, WALL_PLASTER, 0.90)
        for k in range(-3, 4):
            u = k / 4.0
            _, by, bz = hip_slope(u, 1.0, sx)
            ry = apex[1] - (apex[1] - s_front[1]) * abs(u) - 0.12
            if ry > by + 0.15:
                timber.slim_box(gx_in + sx * 0.04, by, bz, 0.06, ry - by, 0.08,
                                RED_DARK if k % 2 == 0 else WALL_BRICK, 0.98, cap_top=False)
        for sz in (-1, 1):
            rake_pts = [long_slope(float(sx), 0.48 + 0.52 * i / 6.0, sz) for i in range(7)]
            timber.tube([(x + sx * 0.06, y - 0.14, z) for x, y, z in rake_pts],
                        0.12, WOOD_DARK, segs=4, shade=0.96, smooth=False)
            add_palace_ridge(roof, rake_pts, radius=0.17, add_lime=True)
        timber.box(sx * (gx + 0.04), apex[1] - 0.68, 0.0, 0.12, 0.50, 0.32, DAN_OCHRE, 1.03)
        bronze.slim_box(sx * (gx + 0.08), apex[1] - 0.58, 0.0, 0.08, 0.22, 0.15, BRONZE_GOLD, 1.05)

    ridge_pts = [long_slope(-1.0 + 2.0 * i / 12.0, 1.0, 1) for i in range(13)]
    add_palace_ridge(roof, ridge_pts, radius=0.24, add_lime=True)
    for sx in (-1, 1):
        end_pt = ridge_pts[0] if sx < 0 else ridge_pts[-1]
        add_chwidu(roof, end_pt[0], end_pt[1] + 0.08, end_pt[2], sx)

    for sx in (-1, 1):
        for sz in (-1, 1):
            hip_diag = [long_slope(float(sx), 0.48 * i / 9.0, sz) for i in range(10)]
            add_palace_ridge(roof, hip_diag, radius=0.18, add_lime=True)
            timber.tube([(x, y - 0.26, z) for x, y, z in hip_diag[:6]], 0.14, RED_COL, segs=5, shade=0.98)
            add_japsang_and_yongdu(roof, hip_diag, count=6)


def build_donhwamun():
    """Assemble all 5 merged PBR buckets of Changdeokgung Donhwamun."""
    stone = BucketBuilder("Stone_Granite", roughness=0.88, metallic=0.02)
    timber = BucketBuilder("Timber_Dancheong", roughness=0.70, metallic=0.04)
    roof = BucketBuilder("Roof_Giwa", roughness=0.80, metallic=0.05)
    bronze = BucketBuilder("Bronze_Hardware", roughness=0.38, metallic=0.82)
    em = BucketBuilder(
        "Night_Emissive",
        roughness=0.35,
        metallic=0.05,
        emissive_rgb=(1.0, 0.78, 0.44),
        emissive_strength=1.55,
    )

    build_podiums_and_stairs(stone, bronze, em)
    build_wing_walls(stone, timber, roof)
    build_ground_floor(stone, timber, bronze, em)
    build_upper_story(timber, bronze, em)
    build_lower_roof(roof, timber)
    build_upper_roof(roof, timber, bronze)

    objs = [b.to_object() for b in (stone, timber, roof, bronze, em)]
    total_tris = 0
    total_verts = 0
    for obj in objs:
        t_cnt = len(obj.data.polygons)
        v_cnt = len(obj.data.vertices)
        total_tris += t_cnt
        total_verts += v_cnt
        print(f"[donhwamun] {obj.name:18s}: {t_cnt:6d} tris, {v_cnt:6d} verts")
    print(f"[donhwamun] TOTAL            : {total_tris:6d} tris, {total_verts:6d} verts (v/t={total_verts / max(1, total_tris):.2f})")
    return objs


def render_review(glb_path, review_dir):
    """Re-import quantized GLB, run ray-cast structural probes, and render 4 inspection PNGs."""
    review_path = Path(review_dir)
    review_path.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.ops.import_scene.gltf(filepath=str(glb_path))

    scene = bpy.context.scene
    mesh_objs = [o for o in scene.objects if o.type == "MESH"]
    all_pts = []
    for o in mesh_objs:
        for v in o.data.vertices:
            all_pts.append(o.matrix_world @ v.co)
    min_x = min(p.x for p in all_pts)
    max_x = max(p.x for p in all_pts)
    min_z_three = min(-p.y for p in all_pts)
    max_z_three = max(-p.y for p in all_pts)
    min_y_three = min(p.z for p in all_pts)
    max_y_three = max(p.z for p in all_pts)
    print(
        f"[review] Re-imported bounds (Three.js frame): "
        f"X=[{min_x:.3f}, {max_x:.3f}], Y=[{min_y_three:.3f}, {max_y_three:.3f}], Z=[{min_z_three:.3f}, {max_z_three:.3f}]"
    )
    assert min_x >= -15.801 and max_x <= 16.501, f"localX out of clearance [-15.8, +16.5]: [{min_x}, {max_x}]"
    assert min_y_three <= -3.45, f"skirt too shallow: {min_y_three}"
    assert 15.8 <= max_y_three <= 17.0, f"ridge height unexpected: {max_y_three}"

    depsgraph = bpy.context.evaluated_depsgraph_get()

    def ray(p_three, d_three, dist=50.0):
        origin = Vector(to_b(*p_three))
        direction = Vector(to_b(*d_three)).normalized()
        hit, loc, norm, *_ = scene.ray_cast(depsgraph, origin, direction, distance=dist)
        return (loc.x, loc.z, -loc.y) if hit else None

    for bx in (-4.4, 0.0, +4.4):
        hit = ray((bx, 1.8, +5.0), (0.0, 0.0, -1.0), dist=10.0)
        assert hit is None, f"Central bay x={bx} blocked at {hit}"
    hit_w = ray((-9.5, 4.0, +4.5), (0.0, -1.0, 0.0), dist=5.0)
    hit_e = ray((+9.5, 4.0, +4.5), (0.0, -1.0, 0.0), dist=5.0)
    assert hit_w and abs(hit_w[1] - Y_WEST) < 0.08, f"West podium top mismatch: {hit_w}"
    assert hit_e and abs(hit_e[1] - Y_EAST) < 0.08, f"East podium top mismatch: {hit_e}"
    hit_top = ray((0.0, 22.0, 0.0), (0.0, -1.0, 0.0), dist=10.0)
    assert hit_top and 16.0 <= hit_top[1] <= 16.8, f"Upper roof ridge mismatch: {hit_top}"
    hit_sign = ray((0.0, 10.6, +6.5), (0.0, 0.0, -1.0), dist=3.0)
    assert hit_sign and 4.1 <= hit_sign[2] <= 4.5, f"Signboard probe mismatch: {hit_sign}"
    # 5. Verify gyejanangan handrail at y = 8.28 m, z = +4.55 is unobstructed by lower roof
    hit_rail = ray((0.0, 8.28, +7.0), (0.0, 0.0, -1.0), dist=3.0)
    assert hit_rail and 4.40 <= hit_rail[2] <= 4.70, f"Gyejanangan rail probe mismatch: {hit_rail}"
    print("[review] All Blender ray-cast structural probes PASSED!")

    scene.world = bpy.data.worlds.new("ReviewSky")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.76, 0.85, 0.98, 1.0)
    bg.inputs[1].default_value = 0.72

    bpy.ops.mesh.primitive_plane_add(size=180.0, location=(0.0, 0.0, -0.35))
    g_mat = bpy.data.materials.new("GroundPlaza")
    g_mat.use_nodes = True
    g_bsdf = g_mat.node_tree.nodes.get("Principled BSDF")
    g_bsdf.inputs["Base Color"].default_value = (0.34, 0.32, 0.28, 1.0)
    g_bsdf.inputs["Roughness"].default_value = 0.92
    bpy.context.object.data.materials.append(g_mat)

    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(48), math.radians(-22), math.radians(-38)))
    bpy.context.object.data.energy = 3.2
    bpy.context.object.data.angle = math.radians(4.0)

    bpy.ops.object.camera_add()
    cam = bpy.context.object
    scene.camera = cam
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 12
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.05
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.cycles.transmission_bounces = 0
    scene.cycles.volume_bounces = 0
    scene.cycles.transparent_max_bounces = 2
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 960
    scene.render.resolution_y = 600
    scene.render.image_settings.file_format = "PNG"

    # Views defined in Three.js (lx, ly, lz), converted via to_b()
    views = [
        ("front_34.png", (-21.0, 11.5, +27.5), (0.0, 6.2, 0.0), 36),
        ("rear_34.png", (+22.0, 11.8, -27.5), (0.0, 6.2, 0.0), 36),
        ("closeup_dapo_roof.png", (-9.8, 9.6, +17.5), (0.0, 9.4, +3.2), 42),
        ("top_plan.png", (0.0, 44.0, +4.0), (0.0, 5.0, 0.0), 38),
    ]
    for fname, eye_t, tgt_t, lens in views:
        cam.location = Vector(to_b(*eye_t))
        tgt = Vector(to_b(*tgt_t))
        cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        out_png = review_path / fname
        scene.render.filepath = str(out_png)
        bpy.ops.render.render(write_still=True)
        print(f"[review] Rendered {out_png}")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opts = {"raw": None, "out": str(DEFAULT_OUT), "review_dir": None, "no_pack": False, "review_only": False}
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--raw" and i + 1 < len(argv):
            opts["raw"] = argv[i + 1]
            i += 2
        elif a == "--out" and i + 1 < len(argv):
            opts["out"] = argv[i + 1]
            i += 2
        elif a == "--review-dir" and i + 1 < len(argv):
            opts["review_dir"] = argv[i + 1]
            i += 2
        elif a == "--no-pack":
            opts["no_pack"] = True
            i += 1
        elif a == "--review-only":
            opts["review_only"] = True
            i += 1
        else:
            i += 1
    return opts


def main():
    opts = parse_args()
    out_path = Path(opts["out"]).resolve()
    if opts["review_only"]:
        if opts["review_dir"]:
            render_review(out_path, opts["review_dir"])
        return

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build_donhwamun()

    out_path.parent.mkdir(parents=True, exist_ok=True)

    if opts["raw"]:
        raw_path = Path(opts["raw"]).resolve()
        raw_path.parent.mkdir(parents=True, exist_ok=True)
        cleanup_raw = False
    else:
        tmp = tempfile.NamedTemporaryFile(suffix=".glb", delete=False)
        tmp.close()
        raw_path = Path(tmp.name)
        cleanup_raw = True

    bpy.ops.export_scene.gltf(
        filepath=str(raw_path),
        export_format="GLB",
        export_yup=True,
        export_normals=True,
        export_attributes=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_tangents=False,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )
    print(f"[donhwamun] Exported raw GLB: {raw_path} ({raw_path.stat().st_size} B)")

    if not opts["no_pack"]:
        gltfpack_bin = ROOT / "node_modules" / ".bin" / "gltfpack"
        cmd = [
            str(gltfpack_bin),
            "-i", str(raw_path),
            "-o", str(out_path),
            "-kn", "-km", "-vp", "14", "-vt", "12", "-vn", "8",
        ]
        subprocess.run(cmd, check=True)
        print(f"[donhwamun] Quantized GLB: {out_path} ({out_path.stat().st_size} B)")
        if cleanup_raw and raw_path.exists():
            os.remove(raw_path)

    if opts["review_dir"]:
        render_review(out_path, opts["review_dir"])


if __name__ == "__main__":
    main()
