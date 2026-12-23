"""
scripts/blender/gen_a56_yongsan_station.py -- Blender 4.3.2 Headless Hero Landmark Generator (MIT License)

A56 Yongsan-gu Hangang-daero 23-gil 55 Yongsan Station & I'Park Mall (용산역 & 아이파크몰 민자역사)
(37.530007, 126.964924, ry = +0.728 rad, demY = 15.21 m, h = 38.5 m)
Zero-JS GLB Hero Asset (`public/models/heroes/yongsan-station.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["yongsan-station"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

OpenStreetMap contributors (https://www.openstreetmap.org/copyright), ODbL 1.0.
The +X axis follows the tracks northeast. +Z faces the southeast plaza.
Plan outlines and seven platform axes follow the OSM ways listed below.
The facade, roof, platform ends and heights are estimates. The station deck
spans the rail corridor so exit 2 and the tracks stay clear at ground level.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_and_Cladding       (roughness 0.57, metallic 0.22, non-emissive)
  2. Silver_Steel_Vault_Ribs    (roughness 0.30, metallic 0.76, non-emissive)
  3. Cyan_Concourse_Glass       (roughness 0.19, metallic 0.52, non-emissive)
  4. Night_Glow_Bronze_Wash     (roughness 0.44, metallic 0.35, recessed amber lights)
  5. Night_Glow_Concourse_Warm  (roughness 0.22, metallic 0.06, warm concourse & retail vitrine glow)
  6. Night_Glow_KTX_Arch_LED    (roughness 0.18, metallic 0.10, white station name, arch ribs and canopy)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a56_yongsan_station.py
"""
import json
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "yongsan-station.glb")
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"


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


SKIRT_GRANITE   = 0x67696e
GRANITE_PLAZA   = 0xcbc7be
GRANITE_LIGHT   = 0xdcd8cf
GRANITE_DARK    = 0x454950

STEEL_SILVER    = 0xc4ccd6
STEEL_BRIGHT    = 0xdbe2eb
STEEL_DARK      = 0x3b444f

GLASS_CYAN      = 0x2f6a86
GLASS_DEEP      = 0x1d4056
GLASS_BAL       = 0x4b87a3

CLAD_LIGHT      = 0xd8d5ce
CLAD_LOUVER     = 0x9aa3ae
CLAD_WARM_FIN   = 0xb88b62
DECK_WOOD       = 0x8e6b4a

DAY_WARM_GLOW   = 0x354b5c
DAY_CYAN_LED    = 0x7cb6cc

SKIRT_Y = -4.00


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}
        self.shells = []

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        if cap_bot and cap_top and min(w, h, d) > 4 and not self.emissive_rgb:
            self.shells.append(((x0, -z1, y0), (x1, -z0, y1)))
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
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

    def arch_strip_z(self, z0, z1, half_w, y_spring, rise, n_seg, hex_c, shade=1.0, thick=0.0, smooth=True):
        """Shared-vertex barrel-vault curved shell or structural rib."""
        c_out = hex_rgb(hex_c, shade)
        r_out = (c_out[0], c_out[1], c_out[2], 1.0)
        o0, o1 = [], []
        for i in range(n_seg + 1):
            a = math.pi * (i / n_seg)
            x, y = math.cos(a) * half_w, y_spring + math.sin(a) * rise
            o0.append(self._v((x, y, z0), r_out))
            o1.append(self._v((x, y, z1), r_out))
        for i in range(n_seg):
            try:
                self.bm.faces.new((o0[i], o0[i + 1], o1[i + 1], o1[i])).smooth = smooth
            except ValueError:
                pass
        if thick > 0.0:
            c_in = hex_rgb(hex_c, shade * 0.86)
            r_in = (c_in[0], c_in[1], c_in[2], 1.0)
            i0, i1 = [], []
            for i in range(n_seg + 1):
                a = math.pi * (i / n_seg)
                x, y = math.cos(a) * (half_w - thick), y_spring + math.sin(a) * (rise - thick)
                i0.append(self._v((x, y, z0), r_in))
                i1.append(self._v((x, y, z1), r_in))
            for i in range(n_seg):
                for vs, sm in (((i0[i + 1], i0[i], i1[i], i1[i + 1]), smooth),
                               ((o1[i], o1[i + 1], i1[i + 1], i1[i]), False),
                               ((o0[i + 1], o0[i], i0[i], i0[i + 1]), False)):
                    try:
                        self.bm.faces.new(vs).smooth = sm
                    except ValueError:
                        pass

    def to_object(self, shells):
        # Omit hidden trim (mostly the backs of fins). A face must fit
        # entirely in ONE closed, opaque box. Keep its boundary faces.
        def buried(face):
            p = face.calc_center_median()
            return any(all(lo[i]+.01 < p[i] < hi[i]-.01 for i in range(3)) and
                       all(lo[i] <= v.co[i] <= hi[i] for v in face.verts for i in range(3))
                       for lo, hi in shells)

        unseen = [f for f in self.bm.faces if buried(f)]
        bmesh.ops.delete(self.bm, geom=unseen, context='FACES')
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

        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def build_yongsan_station(steel, glass, clad, glow_warm, glow_cyan, amber):
    granite = clad
    build_complex(granite, steel, glass, clad, glow_warm, amber)
    plaza_entrance(granite, steel, glass, clad, glow_warm, amber)
    forecourt(granite, steel)
    airship(steel, glass, clad, glow_warm, glow_cyan, amber)

    # 2. Sweeping Vaulted Silver-Steel & Cyan-Glass Barrel-Arch Grand Concourse Roof
    glass.box(0.0, 9.00, -2.0, 47.4, 12.40, 86.0, GLASS_CYAN, 1.04, cap_top=False)
    glow_warm.box(0.0, 9.60, 41.15, 43.2, 11.2, 0.35, DAY_WARM_GLOW, 1.08, cap_top=False)
    glow_warm.box(0.0, 9.60, -45.15, 43.2, 11.2, 0.35, DAY_WARM_GLOW, 1.00, cap_top=False)

    z_back, z_front = -46.5, 43.5
    n_bays = 8
    bay_len = (z_front - z_back) / n_bays
    n_arch_seg = 18
    for bi in range(n_bays):
        zb0 = z_back + bi * bay_len
        zb1 = zb0 + bay_len
        if bi % 2 == 0:
            steel.arch_strip_z(zb0 + 0.35, zb1 - 0.35, 24.6, 21.0, 16.4, n_arch_seg, STEEL_SILVER, 1.04, thick=0.0, smooth=True)
        else:
            glass.arch_strip_z(zb0 + 0.35, zb1 - 0.35, 24.4, 21.0, 16.2, n_arch_seg, GLASS_CYAN, 1.08, thick=0.0, smooth=True)
            glow_warm.arch_strip_z(zb0 + 1.5, zb1 - 1.5, 24.1, 21.0, 15.9, n_arch_seg, DAY_WARM_GLOW, 0.95, thick=0.0, smooth=True)

    # 9 Bold Sculpted Parabolic External Silver-Steel Structural Arch Ribs + Signature KTX Cyan LED Strips
    for ri in range(n_bays + 1):
        zr = z_back + ri * bay_len
        rib_half_t = 0.58 if ri in (0, n_bays) else 0.44
        steel.arch_strip_z(zr - rib_half_t, zr + rib_half_t, 25.4, 20.8, 17.6, n_arch_seg, STEEL_BRIGHT, 1.08, thick=1.15, smooth=True)
        if ri % 2 == 0:
            glow_cyan.arch_strip_z(zr - 0.16, zr + 0.16, 25.58, 21.2, 17.78, n_arch_seg, DAY_CYAN_LED, 1.10, thick=0.0, smooth=True)

    # Longitudinal brushed-steel roof purlins
    for ang_deg in (25, 60, 90, 120, 155):
        a = math.radians(ang_deg)
        steel.box(math.cos(a) * 24.85, 21.0 + math.sin(a) * 16.65 - 0.28, (z_back + z_front) * 0.5,
                  0.52, 0.56, z_front - z_back, STEEL_DARK, 1.02)

    # Monumental Arched Cyan-Glass Curtainwall Gable Portals closing Front SE (+Z = 42.2) & Rear NW (-Z = -45.2)
    for gz, gsign in ((42.2, 1.0), (-45.2, -1.0)):
        c_hub = (0.0, 21.0, gz)
        for i in range(n_arch_seg):
            a0, a1 = math.pi * (i / n_arch_seg), math.pi * ((i + 1) / n_arch_seg)
            p0 = (math.cos(a0) * 24.3, 21.0 + math.sin(a0) * 16.1, gz)
            p1 = (math.cos(a1) * 24.3, 21.0 + math.sin(a1) * 16.1, gz)
            glass.tri(c_hub, p0, p1, GLASS_CYAN, 1.06) if gsign > 0 else glass.tri(c_hub, p1, p0, GLASS_CYAN, 1.02)
        for mx in (-16.0, -8.0, 0.0, 8.0, 16.0):
            mh = math.sqrt(max(0.0, 1.0 - (mx / 24.3) ** 2)) * 16.1
            steel.box(mx, 9.0, gz + gsign * 0.16, 0.44, 12.0 + mh, 0.44, STEEL_DARK, 1.00, cap_top=False)
        for my in (15.0, 21.0, 27.6, 33.0):
            mw = math.sqrt(max(0.0, 1.0 - max(0.0, (my - 21.0) / 16.1) ** 2)) * 48.2
            steel.box(0.0, my, gz + gsign * 0.16, mw, 0.44, 0.44, STEEL_DARK, 1.02, cap_top=False)
        glow_warm.box(0.0, 22.0, gz + gsign * 0.25, 42.0, 4.2, 0.22, DAY_WARM_GLOW, 1.02, cap_top=False)
        glow_cyan.box(0.0, 20.6, gz + gsign * 0.36, 46.8, 0.72, 0.26, DAY_CYAN_LED, 1.10, cap_top=False)

    # Cantilevered Silver-Steel Front Entrance Visor Canopy projecting SE over the stairs
    steel.box(0.0, 19.6, 46.5, 48.6, 0.95, 8.2, STEEL_BRIGHT, 1.08, cap_top=True, cap_bot=True)
    glow_cyan.box(0.0, 19.45, 50.45, 48.0, 0.32, 0.28, DAY_CYAN_LED, 1.12, cap_top=False)
    for cx_s in (-21.0, -7.0, 7.0, 21.0):
        steel.box(cx_s, 9.0, 46.5, 0.72, 10.7, 0.72, STEEL_SILVER, 1.04, cap_top=False)

    # 3. Elevated passage to the southeast retail buildings
    granite.box(0, 8.8, 49, 59, .6, 13, GRANITE_LIGHT, cap_bot=True)
    glass.box(-19, 10, 61, 29, 9, 20, GLASS_CYAN, cap_bot=True)
    steel.box(-19, 19, 61, 30, .6, 20, STEEL_SILVER)

    # 4. Flanking Terraced Modern Retail Wings: HDC I'Park Mall (SW -X & NE +X)
    for sx in (-1.0, 1.0):
        wx = sx * 44.8
        clad.box(wx, 9.00, -2.5, 41.0, 14.50, 85.0, CLAD_LIGHT, 1.01)
        for fy in (10.2, 14.8, 19.4):
            glass.box(wx, fy, -2.5, 41.4, 3.10, 85.4, GLASS_DEEP, 1.03, cap_top=False)
            clad.box(wx, fy + 3.15, -2.5, 42.2, 0.65, 86.2, CLAD_LOUVER, 1.06)
            if fy != 14.8:
                glow_warm.box(wx, fy + 0.35, 40.32, 37.6, 2.35, 0.22, DAY_WARM_GLOW, 1.00, cap_top=False)
                glow_warm.box(wx + sx * 20.82, fy + 0.35, -2.5, 0.22, 2.35, 76.0, DAY_WARM_GLOW, 0.96, cap_top=False)
        for fx_off in (-14.0, 0.0, 14.0):
            clad.box(wx + fx_off, 9.20, 40.6, 1.45, 14.60, 1.40, CLAD_WARM_FIN, 1.04)
        clad.box(wx, 23.50, 31.0, 39.0, 0.35, 18.0, DECK_WOOD, 1.04)
        glass.box(wx, 23.85, 39.8, 39.4, 1.45, 0.22, GLASS_BAL, 1.06, cap_top=False)
        steel.box(wx, 25.25, 39.8, 39.6, 0.18, 0.28, STEEL_BRIGHT, 1.08)

        clad.box(wx, 23.50, -11.5, 38.6, 8.30, 65.0, CLAD_LIGHT, 1.02)
        glass.box(wx, 25.00, -11.5, 39.0, 4.60, 65.4, GLASS_DEEP, 1.04, cap_top=False)
        glow_warm.box(wx, 25.60, 21.32, 34.0, 3.40, 0.22, DAY_WARM_GLOW, 1.02, cap_top=False)
        clad.box(wx, 30.20, -11.5, 39.8, 1.65, 66.2, CLAD_LOUVER, 1.06)
        glow_cyan.box(wx, 31.35, 21.75, 38.2, 0.48, 0.24, DAY_CYAN_LED, 1.06, cap_top=False)
        steel.box(wx, 31.80, -18.0, 24.0, 3.00, 34.0, STEEL_DARK, 1.00)


def build_complex(granite, steel, glass, clad, warm, amber):
    # Local outlines from OpenStreetMap contributors, ODbL 1.0, api/0.6/map
    # 126.9605,37.5268,126.969,37.5334. Heights, facade bays and finishes estimated.
    # Station 210309806. Span the tracks, leave the existing road loop open below.
    for x, z, w, d in [(-174, -2, 68, 99), (-105, -2, 70, 117), (0, -1, 140, 115), (103, -4, 44, 111)]:
        granite.box(x, 8.2, z, w, 1.05, d, GRANITE_DARK, cap_bot=True)
    # Seven island platforms, approximated along the long axes of OSM ways
    # 428895606, 458500958, 458500959, 458500957, 624089663, 624089662, 624089661.
    # Use the DEM grade at each end. Narrow the edges for clearance of existing rails.
    for lo, hi, z, slope, width in [
        (-245, 181, -59.2, -.014, 6), (-238, 181, -38, -.011, 4),
        (-275, 143, -19.9, -.011, 6), (-226, 140, -1, -.014, 6),
        (-208, 140, 16.6, -.013, 4), (-208, 140, 34.1, -.005, 5),
        (-208, 139, 51.9, -.014, 3)]:
        for x in range(-195, 130, 32):
            # Keep the northeast service ramp clear at road and deck height.
            if x >= 81 and z in (-59.2, -1):
                continue
            steel.box(x, -6, z + slope*x, 1.15, 14.25, .92, STEEL_DARK, cap_top=False)
        for a, b, y in [(lo, -208, 2.2), (136, hi, -1.65)]:
            if b-a < 8:
                continue
            x = (a+b)/2
            v = z + slope*x
            granite.box(x, -6, v, b-a, y+6, width, GRANITE_PLAZA)
            for s in (-1, 1):
                steel.box(x, y, v+s*(width/2-.32), b-a, .06, .22, 0xf3ba40)
            for u in range(a+5, b, 12):
                steel.box(u, y, v, .36, 4, .36, STEEL_DARK)
            steel.box(x, y+4, v, b-a, .42, width+.3, STEEL_SILVER, cap_bot=True)
            warm.box(x, y+3.83, v, b-a, .17, .28, DAY_WARM_GLOW, cap_bot=True)

    def wing(x, z, w, d, bottom, top, color):
        # Recessed glazing, staggered night windows, projecting parapets.
        clad.box(x, bottom, z, w, top-bottom, d, color, cap_bot=True)
        for i, y in enumerate(range(11, top-2, 5)):
            glass.box(x, y, z, w+.36, 2.65, d+.36, GLASS_DEEP, cap_top=False)
            steel.box(x, y+2.7, z, w+.89, .46, d+.89, STEEL_SILVER)
            for side in (-1, 1):
                # A thin outer plane suffices over the solid glass box.
                # Split the old full-height light bars into groups of bays.
                for j in range(4):
                    room = (i+j+side)%4
                    header = room == 2
                    mat = warm if header else amber
                    v = y+(2.08 if header else .62)
                    top_edge = y+2.22
                    a = ((-1)**i*.17+(j-2)*.101)*w
                    b = a+.091*w
                    u = z+side*(d/2+.26)
                    fade(mat, (x+side*a,v,u), (x+side*b,v,u), (x+side*b,top_edge,u),
                         (x+side*a,top_edge,u), 0x243a4a, 0x58788b)
                    a = ((-1)**i*.19+(j-2)*.093)*d
                    b = a+.083*d
                    u = x+side*(w/2+.26)
                    fade(mat, (u,v,z-side*a), (u,v,z-side*b), (u,top_edge,z-side*b),
                         (u,top_edge,z-side*a), 0x233a47, 0x4f6579)
        for side in (-1, 1):
            for j in range(1, int(w/6)+1):
                clad.box(x-w/2+j*6, bottom, z+side*(d/2+.4), .65, top-bottom, .92, CLAD_LOUVER)
            for j in range(1, int(d/8)+1):
                clad.box(x+side*(w/2+.4), bottom, z-d/2+j*8, .92, top-bottom, .85, CLAD_LOUVER)
            steel.box(x, top, z+side*(d/2-.3), w, 1.1, .6, STEEL_BRIGHT)
            steel.box(x+side*(w/2-.3), top, z, .6, 1.1, d, STEEL_BRIGHT)
        steel.box(x, top, z, w*.54, 1.55, d*.43, CLAD_LOUVER)
        for j in range(-2,3):
            glass.box(x+w*.09*j, top+1.55, z, w*.072, .38, d*.37, GLASS_BAL)

    # I'Park Mall, digital / duty-free 492727625, 492727626 and Living Park
    # 492723094. Preserve the approach path and the subway exit at (-67,98).
    wing(-105, 18, 68, 79, 9, 38, CLAD_LIGHT)
    wing(-105, -41, 68, 39, 9, 33, 0xa6afb9)
    wing(-105, 72, 54, 29, 9, 34, 0xd3c6b2)
    glass.box(-105, -4, 78, 54, 13, 16, GLASS_CYAN)
    # Low station decks on the two ends. Shallow screened edges and skylights.
    for x, z, w, d in [(-174, -2, 68, 99), (103, -4, 44, 111)]:
        wing(x, z, w, d, 9, 16, CLAD_LOUVER)
        for side in (-1, 1):
            steel.box(x, 16, z+side*d*.34, w*.84, .35, 6, STEEL_SILVER)
            glass.box(x, 16.35, z+side*d*.34, w*.80, .32, 5.5, GLASS_BAL)
    # Short high-level gallery over the north access road.
    glass.box(73, 15, 20, 18, 6.8, 18, GLASS_CYAN, cap_bot=True)
    steel.box(73, 21.8, 20, 18, .48, 19, STEEL_BRIGHT)
    for z in (11, 29):
        warm.box(73, 15, z, 18, .28, .3, DAY_WARM_GLOW)
    # Fashion Park 492722395 and rounded Airship 492705276.
    wing(36.5, 82.5, 73, 37, 8, 30, CLAD_LIGHT)
    glass.box(36.5, -4, 82.5, 73, 12, 37, GLASS_DEEP)
    glass.box(34, 10, 52, 48, 8, 25, GLASS_BAL, cap_bot=True)
    steel.box(34, 18, 52, 49, .7, 25, STEEL_SILVER)
    # Continue the curtain wall past the shops without posts projecting
    # into the walkable plaza outside the station footprint (z = 101).
    for a, b, bays in ((0, 3.5, 2), (50.5, 73, 11)):
        for j in range(bays):
            x = a+(b-a)*j/bays
            u = x+(b-a)/bays
            pane(glass, x, u, -.5, 7.94, 101.019, 0x172d39, 0x65828c if j < 5 else 0x435e6c)
            if j%5 in (1,2,3):
                pane(amber, x+.13, u-.1, 3.56, 5.3, 101.045, 0x253445, 0x576b71)
                pane(warm, x+.2, u-.2, 4.88, 5, 101.077, 0x627988)
        for i in range(1, bays):
            x = a + (b-a)*i/bays
            quad(steel, (x,-1,101.04), (x+.09,-1,101.04), (x+.09,8,101.04),
                 (x,8,101.04), STEEL_DARK)
        for y in (1.1, 3.4, 5.6, 7.6):
            quad(steel, (a,y,101.07), (b,y,101.07), (b,y+.11,101.07),
                 (a,y+.11,101.07), CLAD_LOUVER)


def lettering(bucket, text, width, project, spacing=1.0, color=STEEL_BRIGHT):
    """Bake Noto Sans CJK Bold outlines into the LED mesh. No canvas at runtime."""
    if not os.path.exists(FONT):
        # Same outlines, already flattened, for machines without the font.
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                               "yongsan_station_glyphs.json"), encoding="utf-8") as f:
            glyph = json.load(f)["glyphs"][text]
        points = [project(u*width, v*width) for u, v in glyph["pts"]]
        for i in range(0, len(glyph["tri"]), 3):
            bucket.tri(*(points[j] for j in glyph["tri"][i:i+3]), color)
        return
    curve = bpy.data.curves.new("Station name", "FONT")
    curve.font = bpy.data.fonts.load(FONT, check_existing=True)
    curve.body = text
    curve.space_character = spacing
    curve.resolution_u = 2
    curve.fill_mode = "FRONT"
    obj = bpy.data.objects.new(curve.name, curve)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
    cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
    scale = width / (max(xs)-min(xs))
    points = [project((u-cx)*scale, (v-cy)*scale) for u, v in zip(xs, ys)]
    for tri in mesh.loop_triangles:
        bucket.tri(*(points[j] for j in tri.vertices), color)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def quad(bucket, a, b, c, d, color, shade=1):
    bucket.tri(a, b, c, color, shade)
    bucket.tri(c, d, a, color, shade)


def plaza_entrance(granite, steel, glass, clad, warm, amber):
    # OSM way 406447428 begins at the west edge of this approach. Leave
    # the existing ground passage x=-70 and the subway exit x=-67 clear.
    # The shipped DEM is 16 m along the bottom tread, .792 above the
    # station origin. Match the baked walk surfaces (fit-yongsan-plaza.mjs).
    # Yongsansta01.jpg (Wikimedia Commons) shows the broad approach and
    # entrance. Tread depth, count, handrails and the upper landing are estimates.
    left, right = -65.1, -45.2
    x = (left+right)/2
    granite.box(x, 8.15, 60.75, right-left, 1.10, 9.5, GRANITE_PLAZA, cap_bot=True)
    base = .792
    h, z = base, 95.5
    step, rise = .5, (9.25-base)/54
    for flight in range(3):
        # Three flights with two level landings. Small nosings catch grazing light.
        for j in range(18):
            back = z-step-(1.5 if j == 17 and flight < 2 else 0)
            bottom = h if j+flight else -2
            # Dark riser joints and the recessed edge under each nosing.
            fade(granite, (left,bottom,z), (right,bottom,z), (right,h+rise,z), (left,h+rise,z),
                 0x8d8d89, 0x515350)
            h += rise
            fade(granite, (left,h,z), (right,h,z), (right,h,back), (left,h,back),
                 0xd0cec6, 0xa09f9c if j != 17 else 0xbcbab3)
            # Approximate the night contrast of the six yellow edge
            # strips with the existing low-intensity amber material.
            tip = j in (0, 17)
            quad(amber if tip else clad, (left,h+.01,z), (right,h+.01,z), (right,h+.01,z-.06), (left,h+.01,z-.06),
                 0xe4b854 if tip else GRANITE_LIGHT)
            z = back

    # Folded aluminium handrails and granite cheek walls, with an escalator
    # lane along the right. Keep the break in pitch at each landing.
    def ribbon(u, v, za, zb, ha, hb, base, top, mat, color):
        a0 = -2 if base is None else ha+base
        b0 = -2 if base is None else hb+base
        a1, b1 = ha+top, hb+top
        quad(mat, (u,b0,zb), (u,a0,za), (u,a1,za), (u,b1,zb), color, .83)
        quad(mat, (v,a0,za), (v,b0,zb), (v,b1,zb), (v,a1,za), color, .87)
        quad(mat, (u,a1,za), (v,a1,za), (v,b1,zb), (u,b1,zb), color)
        if za == 95.5:
            quad(mat, (u,a0,za), (v,a0,za), (v,a1,za), (u,a1,za), color)

    for j in range(6):
        ha, za = base+(j+1)//2 * 18*rise, 95.5-(j//2*10.5 + j%2*9)
        hb, zb = (ha, 62.1 if j == 5 else za-1.5) if j%2 else (ha+18*rise, za-9)
        for k, u in enumerate((left, -60, -54.7, -49.4, -47.3, right)):
            if j == 5 and k not in (0, 5):
                continue
            if k in (0, 5):
                ribbon(u-.14, u+.14, za, zb, ha, hb, None, .32, granite, GRANITE_PLAZA)
            if k >= 3:
                ribbon(u-.10, u+.10, za, zb, ha, hb, .04, 1.07, glass, GLASS_DEEP)
                ribbon(u-.11, u+.11, za, zb, ha, hb, 1.07, 1.12, warm, STEEL_SILVER)
            else:
                count = 2 if j%2 else 5
                if k:
                    # A low wash under the existing handrail, within its collision band.
                    ribbon(u-.07, u+.07, za, zb, ha, hb, 1.055, 1.12, amber, CLAD_LOUVER)
                else:
                    ribbon(u-.15, u+.15, za, zb, ha, hb, .32, .41, warm, STEEL_BRIGHT)
                for i in range(count):
                    steel.box(u, ha+(hb-ha)*i/count, za+(zb-za)*i/count,
                              .09, 1.13, .09, STEEL_DARK, cap_top=False)
            ribbon(u-.08, u+.08, za, zb, ha, hb, 1.12, 1.22, steel, STEEL_SILVER)

    # The upper entrance and projecting, softly lit canopy.
    glass.box(-56.5, 9.25, 51, 29, 12, 21.96, GLASS_DEEP, cap_bot=True)
    steel.box(-56, 21, 57, 31, 1, 34, STEEL_BRIGHT, cap_bot=True)
    for z in (62.25, 68, 73.6):
        clad.box(-56, 20.55, z, 30, .48, .44, CLAD_LOUVER, cap_bot=True)
        warm.box(-56, 20.50, z, 29, .05, .12, STEEL_BRIGHT, cap_bot=True)
    # The three entrances follow the existing light bars. Glazing, seams
    # and the aluminium door rails are estimates. The physical backing ends
    # at z=61.949. The lower frames must stay within the z=62.12 view wall.
    for i in range(16):
        u = -70.9+i*1.92
        steel.box(u, 9.25, 62.035, .12, 11.4, .08, STEEL_DARK, cap_top=False)
        if i == 15:
            break
        a, b = u+.06, u+1.86
        pane(glass, a, b, 13.56, 20.5, 62.01, 0x253945, 0x58798c if i < 9 else 0x466375)
        if i in (0, 1, 5, 6, 7, 11, 12, 13):
            pane(amber, a, b, 15.22, 15.84, 62.045, 0x2c4452, 0x628092)
            pane(warm, a+.18, b-.18, 15.56, 15.65, 62.075, 0x668592)
        if i < 3 or i >= 12:
            pane(amber, a, b, 9.6, 12.5, 62.01, 0x162d37, 0x436065)
            pane(glass, a, b, 9.6, 10.4+(i%3)*.39, 62.045, 0x192930, 0x45606c)
            pane(warm, a, b, 12.08, 12.25, 62.045, 0x7895a6)
    for y in (12.9, 13.43, 15.9, 18.2):
        steel.box(-56.5, y, 62.16, 29, .14, .23, STEEL_SILVER)

    for u in (-62.26, -56.5, -50.74):
        pane(steel, u-2.82, u+2.82, 12.38, 12.9, 62.08, 0x333934, 0x697375)
        pane(amber, u-2.82, u+2.82, 11.8, 12.36, 62.01, 0x193441, 0x85a3ad)
        pane(warm, u-2.54, u+2.54, 12.05, 12.16, 62.04, 0x7d929e)
        warm.box(u, 13.12, 62.32, 4.72, .19, .14, STEEL_BRIGHT)
        # Pair the two sliding leaves. The outer panes pick up the canopy
        # and two narrow reflections while the central joint stays dark.
        for d in (-1, 1):
            a, b = sorted((u+.04*d, u+2.82*d))
            pane(glass, a, b, 9.28, 11.79, 62.01, 0x173141, 0x55737e)
            for offset in (1.34, 2.72):
                p = u+d*offset
                pane(steel, p-.05, p+.05, 9.25, 12.38, 62.09, 0x53585e, STEEL_BRIGHT)
            p = u+d*1.64
            pane(amber, p-.17, p+.17, 9.57, 11.7, 62.04, 0x28373a, 0x96a39c)
            pane(steel, a, b, 10.19, 10.29, 62.075, 0x4f6069, STEEL_BRIGHT)
            pane(steel, a, b, 9.25, 9.43, 62.075, 0x475156, 0x9faba9)
        pane(steel, u-.055, u+.055, 9.25, 12.38, 62.095, 0x283440, 0x384a59)
        pane(steel, u-2.82, u+2.82, 11.72, 11.83, 62.095, 0x434d50, STEEL_SILVER)
    for u in (left-.35, right+.35):
        steel.box(u, -2, 72.8, .64, 22.6, .64, STEEL_SILVER)


def fade(mat, a, b, c, d, bottom, top):
    """Bake a two-colour reflection or recess into the existing vertex colours."""
    lo, hi = (*hex_rgb(bottom), 1.), (*hex_rgb(top), 1.)
    mat.bm.faces.new((mat._v(a, lo), mat._v(b, lo), mat._v(c, hi), mat._v(d, hi)))


def pane(mat, x, end, y, top, z, lo, hi=None):
    """Front-facing trim on the plaza, within the original wall envelope."""
    fade(mat, (x,y,z), (end,y,z), (end,top,z), (x,top,z), lo, hi or lo)



def forecourt(granite, steel):
    """Keep the open walking strip of OSM 926264165 and both mapped footprints.

    Wikimedia Commons File:용산역.jpg shows three silver round units beside
    the arcade. File:20261029_용산역_역사.jpg shows planting towards the kerb.
    Their exact use, placement on slots 188 and 189, and profiles are inferred.
    Local DEM is lower than the stair apron. Skirts stop below the lowest
    measured point of each footprint. fit-yongsan-plaza.mjs seats the colliders.
    """
    # A narrow joint, coping and reveal inset inside the old house bounds.
    def base(x, z, w, d, bottom, top):
        granite.box(x, bottom, z, w-.11, top-.18-bottom, d-.11, 0x787771, cap_top=False)
        granite.box(x, top-.18, z, w-.1, .065, d-.1, 0x373836, cap_top=False)
        granite.box(x, top-.12, z, w, .12, d, 0xc1bcb0)
        for i in range(-3, 4):
            for s in (-1, 1):
                u, v = x+i*w/8, z+s*(d/2-.036)
                pane(granite, u-s*.014, u+s*.014, bottom, top-.18, v, 0x424443)

    def profile(mat, x, z, n, shape, color, tilt=0):
        # Shared vertices around each circular profile. The flat lid has
        # its own normal, so the silver band stays bright against the sky.
        previous = None
        for y, rx, rz, light in shape:
            current = []
            for i in range(n):
                t = i*math.tau/n
                u, v = rx*math.cos(t), rz*math.sin(t)
                if mat is steel:
                    glint = .83 + .17*math.cos(t*2+.6)
                    p = (x+u, y+tilt*u*max(0, y-1.03), z+v)
                else:
                    # Differentiate the two irregular rows without billboards.
                    glint = 1 + .36*math.cos(t*5+x*9+z*13+y*11)
                    p = (x+u*glint**.24, y+.055*math.sin(i*37+x*13+z+y*15), z+v*glint**.24)
                current.append(mat._v(p, (*hex_rgb(color, light*glint), 1.)))
            if previous:
                for i in range(n):
                    mat.bm.faces.new((previous[i-1], current[i-1], current[i], previous[i])).smooth = True
            previous = current
        mat.bm.faces.new(tuple(reversed(previous))).smooth = mat is not steel

    base(-32.7, 128.15, 7.2, 2.9, -1.26, -.07)
    granite.box(-32.7, -.07, 128.15, 6.76, .03, 2.46, 0x443c30)
    # A low evergreen bed. Interlocking clumps keep the former opaque
    # building out of a pedestrian's sightline across the plaza.
    for i in range(8):
        for j in range(2):
            x = -35.49+.78*i+.14*j+.1*math.sin(i*5+j)
            z = 127.66+1.03*j+.1*math.sin(i*2+j)
            h = .46+.115*math.cos(2*i+4*j)
            profile(granite, x, z, 8, [(-.1,.38,.4,.19),(.09,.55,.66,.52),
                    (h-.16,.49,.55,.79),(h,.25,.33,1.18)],
                    (0x617044,0x566940,0x627744,0x465e3e,0x6e7644)[(i*2+j)%5])

    base(-1.36, 116.66, 7.72, 3.5, -1.77, -.59)
    # The three units stand together on one low plinth. The recessed
    # bands and shallow bevels use existing vertex colours, no new material.
    for i, x in enumerate((-3.84, -1.36, 1.12)):
        body = [(-.6,1.04,1.04,.38),(-.43,1.04,1.04,.72)]
        for y in (-.38,.17,.72):
            body.extend([(y,1.01,1.01,.86),(y+.38,.99,.99,.15),
                         (y+.45,1.08,1.08,1.14),(y+.5,1.08,1.08,.89)])
        body.extend([(1.4,1.02,1.02,.11),(1.42,1.09,1.09,1.02),
                     (1.79,1.09,1.09,1.17),(1.82,1.04,1.04,.78)])
        profile(steel, x, 116.66, 16, body, 0xaaa799, (.18,-.08,-.24)[i])


def fashion_park(steel, glass, clad, warm, led, amber):
    # Plaza frontage on the shared OSM edge of 492722395 and 926264165.
    # Ground-floor backing in scripts/fit-yongsan-plaza.mjs. Heights, mullion
    # spacing and shop lights estimated from the same April 2023 plaza view.
    def at(x, y, d):
        return (x, y, 106.957 - .07475*x + d)

    def panel(mat, x, end, y, top, d, lo, hi=None):
        fade(mat, at(x,y,d), at(end,y,d), at(end,top,d), at(x,top,d), lo, hi or lo)

    def reveal(mat, x, y, top, d, lip, color):
        quad(mat, at(x,y,d), at(x,top,d), at(x,top,lip), at(x,y,lip), color)

    def soffit(mat, x, end, y, d, lip, color):
        quad(mat, at(x,y,d), at(end,y,d), at(end,y,lip), at(x,y,lip), color)

    # Set back the upper cladding and wrap the ends back to the mall. Both
    # station names remain in their original bays. No ad or tenant graphics.
    panel(clad, 1, 53, 8, 30, -.45, 0x928d89, CLAD_LIGHT)
    reveal(clad, 1, 8, 30, -.45, 101-at(1,0,0)[2], CLAD_LIGHT)
    reveal(clad, 53, 8, 30, 101-at(53,0,0)[2], -.45, CLAD_LIGHT)
    quad(clad, (1,30,101), at(1,30,-.45), at(53,30,-.45), (53,30,101), CLAD_LIGHT)
    quad(clad, (1,8,101), (53,8,101), at(53,8,-.45), at(1,8,-.45), CLAD_LOUVER)
    # Narrow aluminium joints run under the letters. Dark metal keeps
    # the small sign legible by day, while its LEDs still light at night.
    for i in range(1, 20):
        u = 1+2.6*i
        panel(clad, u-.045, u+.045, 16, 29, -.41, 0x8b8882, 0xb1aea8)
    for y in (16, 20.7, 25.7, 29):
        panel(steel, 1, 53 if y != 25.7 else 36, y, y+.14, -.37, 0x68696d, STEEL_SILVER)
    panel(amber, 1.3, 52.7, 28.1, 28.99, -.39, 0x7b7a78, CLAD_LIGHT)
    panel(warm, 1.3, 52.7, 28.85, 28.92, -.36, STEEL_SILVER)
    soffit(clad, 1, 53, 29.12, -.45, .12, 0xa4a3a0)
    panel(steel, 1, 53, 29.12, 29.37, .12, 0x72797e, STEEL_SILVER)
    lettering(led, "용산역", 11, lambda u,v: at(44+u, 26.3+v, -.12), 1.32, 0x223443)

    # Three stacked louvres between Airship and Fashion Park. See
    # https://commons.wikimedia.org/wiki/File:20261029_용산역_역사.jpg
    # Keep the walkway open below the existing soffit. All offsets estimated.
    pane(clad, -8, 1, 9.9, 29.78, 103.7, 0x858689, 0xc7c7c2)
    quad(clad, (-8,9.9,101), (1,9.9,101), (1,9.9,103.7), (-8,9.9,103.7), 0x9e9ea2)
    quad(clad, (-8,29.78,103.7), (1,29.78,103.7), (1,29.78,101), (-8,29.78,101), CLAD_LIGHT)
    for floor in range(3):
        y = 11.85+floor*5.98
        pane(steel, -8, .28, y, y+4.24, 103.78, 0x363b40, 0x191c20)
        for j in range(5):
            v = y+1.04*j
            pane(steel, -8, .38, v, v+.13, 103.9, 0x606772, STEEL_BRIGHT)
        for u in (-4.98, -2.45, .2):
            pane(clad, u, u+.14, y, y+4.24, 103.99, 0x777f87, CLAD_LIGHT)
        pane(clad, -8, 1, y-.25, y-.04, 104.07, 0x686d76, CLAD_LIGHT)
    for j in range(5):
        x = -6+j*1.4
        quad(warm, (x,9.86,102.9), (x+.23,9.86,102.9), (x+.23,9.86,103.1),
             (x,9.86,103.1), STEEL_BRIGHT)

    left, right = 3.5, 50.5
    for x in (left, right):
        back = 101-at(x,0,0)[2]
        d, lip = (0, back) if x == left else (back, 0)
        reveal(clad, x, -3, 8, d, lip, STEEL_DARK)
    panel(glass, left, right, -3, 6, 0, 0x0f1e25, 0x4a6878)
    panel(clad, left, right, 5.4, 16, -.32, 0x342924, 0x51433b)
    soffit(clad, left, right, 5.6, -.32, .35, 0x4b413c)
    soffit(clad, left, right, 16, .35, -.5, 0x8f8981)
    panel(steel, left, right, 5.6, 6.3, .30, 0x342a25, 0x614b3b)
    panel(steel, left, right, 15.4, 16, .30, 0x322921, 0x715b4e)
    panel(amber, left, right, 5.68, 5.82, .32, 0xb9a588, 0xcabea9)

    step = (right-left)/9
    for i in range(10):
        x = left+i*step
        # Bronze fins with deep side returns, warm recessed coves, dark heads.
        panel(clad, x-.15, x+.15, -3, 15.98, .18, 0x664637, 0xad8f75)
        panel(amber, x-.14, x-.06, .13, 15.5, .195, 0x9b7b56, 0xd2ac88)
        reveal(clad, x-.15, 5.6, 16, .18, -.32, 0x544035)
        reveal(clad, x+.15, 5.6, 16, -.32, .18, 0x846248)
        if i == 9:
            break
        a, b = x+.16, x+step-.16
        panel(clad, a, b, 6.27, 15.5, -.24, 0xb88a56, 0x3b3530)
        panel(amber, a, a+.095, 6.49, 15.22, -.18, 0xe1ba84, 0x765640)
        panel(amber, b-.095, b, 6.49, 15.22, -.18, 0xe1ba84, 0x765640)
        reveal(amber, a+.04, 6.38, 15.24, -.22, .115, 0xc89d70)
        reveal(amber, b-.04, 6.38, 15.24, .115, -.22, 0xba9367)
        panel(amber, a, b, 6.35, 6.96, -.22, 0xeece90, 0xd3a876)
        panel(amber, a, b, 14.94, 15.30, -.22, 0x5e4a38, CLAD_WARM_FIN)
        panel(warm, a, b, 6.55, 6.67, -.18, CLAD_WARM_FIN)
        panel(warm, a, b, 15.22, 15.29, -.18, CLAD_WARM_FIN)
        panel(steel, a, b, 6.24, 6.31, .17, 0xdaae79)
        # Recessed glass. Keep the aisles dark behind paired doors and vary
        # the transoms and counter silhouettes instead of a luminous wall.
        middle = (a+b)/2
        panel(amber, a+.07, b-.07, 3.58, 4.57, .04, 0x2c424d, 0x547381)
        if i in (1, 4, 7):
            panel(amber, a+.2, b-.2, 1.2, 2.98, .04, 0x152b3d, 0x355b6b)
            for dx in (-.16, .09):
                panel(warm, middle+dx, middle+dx+.07, 1, 2.3, .16, STEEL_BRIGHT)
            panel(led, a+.44, b-.44, 3.98, 4.13, .08, STEEL_BRIGHT)
        else:
            panel(warm, a+.15, b-.15, .6, 3.45, .04, DAY_WARM_GLOW)
            panel(amber, a+.15, b-.15, 2.97, 3.16, .07, 0x7393a3)
            for j in range(3):
                u = a+.18+j*1.53
                high = 1.36+(i+j*2)%5*.28
                panel(glass, u, u+1.04, .51, high, .075, 0x213342, 0x507482)
                panel(amber, u, u+1.04, high-.17, high, .092, 0xb89c70)
                panel(steel, u+.27, u+.88, high, high+.24, .083, 0x2a3a43)
        for dx in (-1.16, 0, 1.16):
            panel(steel, middle+dx-.05, middle+dx+.05, -.9, 5.64, .13, 0x372c22, 0x8c8076)
        for y in (1.1, 3.4, 4.6):
            panel(steel, a, b, y, y+.1, .145, 0x393c40, 0x84786c)
        for j in range(4):
            u = a+.37+j*1.2
            panel(led, u, u+.32, 4.19, 4.34, .09, STEEL_BRIGHT)
        panel(warm, a+.23, b-.23, 5.11, 5.23, .07, STEEL_SILVER)


def airship(steel, glass, clad, warm, led, amber):
    # View from the plaza: https://commons.wikimedia.org/wiki/File:Yongsan_Station_20230408_006.jpg
    # Curved Korean / English / Hanja sign, splayed drum over a colonnade,
    # staggered bays, deep spandrels and pin lights. Proportions estimated.
    # The glazed drum, header and exposed grille are also visible at dusk
    # in Wikimedia Commons File:20261029_용산역_역사.jpg.
    def pt(a, y, r):
        return (-22+r*math.sin(a), y, 90+r*math.cos(a))

    n = 56
    for i in range(-n//2, n//2):
        a, b = i*math.tau/n, (i+1)*math.tau/n

        def strip(mat, y, h, r, color, shade=1, dr=0, inset=0):
            quad(mat, pt(a+inset,y,r), pt(b-inset,y,r), pt(b-inset,y+h,r+dr),
                 pt(a+inset,y+h,r+dr), color, shade)

        # Only add shopfront treatment to bays facing the plaza.
        fade(glass, pt(a,-4,18.1), pt(b,-4,18.1), pt(b,10,18.1), pt(a,10,18.1),
             0x183340, 0x44687b)
        strip(clad, -4, 4.68, 21.94, 0x777777)
        strip(clad, .68, 0, 21.94, GRANITE_PLAZA, dr=-3.84)
        strip(clad, 9.9, 0, 18.1, CLAD_LIGHT, dr=3.24)
        if abs(a) < 1.8:
            strip(amber, .54, .075, 21.96, STEEL_SILVER)
            strip(steel, 4.62, .19, 18.32, STEEL_SILVER)
            strip(steel, 7.81, .08, 18.23, STEEL_DARK)
            strip(amber, 4.91, .41, 18.18, STEEL_DARK)
            # Ceiling reflections and the high passage are warmer near
            # the middle. Keep the outer bays recessed behind the piers.
            if abs(a) < .96:
                strip(amber, 7.97, .91, 18.19, 0x536566, inset=.016)
                strip(warm, 8.76, .14, 18.23, STEEL_SILVER, inset=.021)
            strip(steel, 3.64, .10, 18.33, STEEL_DARK)
            for angle in (a, (a+b)/2):
                quad(steel, pt(angle-.0025,.68,18.32), pt(angle+.0025,.68,18.32),
                     pt(angle+.0025,9.9,18.32), pt(angle-.0025,9.9,18.32), STEEL_DARK)
            if -4 <= i < 4 or i%4 == 2:
                strip(amber, .77, 2.80, 18.17, 0x304858, inset=.005)
                strip(warm, 2.55, .87, 18.20, 0x54717d, inset=.009)
                strip(steel, 1.76, .13, 18.23, STEEL_DARK)
                strip(steel, 2.99, .09, 18.23, STEEL_DARK)
                strip(amber, 3.81, .65, 18.17, DAY_WARM_GLOW, inset=.008)
                strip(warm, 4.13, .16, 18.23, STEEL_BRIGHT, inset=.011)
            elif i%3:
                strip(amber, 3.8, .4, 18.17, DAY_WARM_GLOW, inset=.013)
            strip(amber, 9.87, 0, 18.17, 0x928782, dr=.62)
            # The lights are recessed into the soffit and face the ground.
            for r in (18.8, 19.8, 20.8):
                x, _, z = pt((a+b)/2, 0, r)
                w = .215 if r == 19.8 and i%4 in (0,3) else .065
                quad(led if w > .2 else warm, (x-w,9.85,z-w), (x+w,9.85,z-w),
                     (x+w,9.85,z+w), (x-w,9.85,z+w), STEEL_BRIGHT)
        if i%4 == 2:
            # Round piers with a recessed collar under the canopy.
            x, _, z = pt(a, 0, 20.9)
            rings = []
            for y, r, col in ((.6,.57,0x88878a), (9.5,.57,0xd4d2cb), (9.9,.66,0x595959)):
                rings.append([steel._v((x+r*math.sin(t*math.tau/10), y, z+r*math.cos(t*math.tau/10)),
                                       (*hex_rgb(col), 1.)) for t in range(10)])
            for lower, upper in zip(rings, rings[1:]):
                for j in range(10):
                    steel.bm.faces.new((lower[j-1], lower[j], upper[j], upper[j-1])).smooth = True
        fade(clad, pt(a,9.9,21.34), pt(b,9.9,21.34), pt(b,11.85,20.92),
             pt(a,11.85,20.92), 0xafb3b4, 0x676f78)
        strip(steel, 9.9, .13, 21.38, STEEL_BRIGHT)
        strip(steel, 11.63, .19, 21.09, STEEL_SILVER)
        # Follow the splay for every layer. A flat strip offset just at
        # the bottom would disappear behind the glass at the top.
        def radius(y):
            return 20.92 + (y-11.85)*.055

        def band(mat, y, h, offset, color, inset=0):
            strip(mat, y, h, radius(y)+offset, color, dr=.055*h, inset=inset)

        front = -14 <= i < 14
        sky = (0x638795, 0x547887, 0x39505c, 0x4a6876)[((i+2)//3)%4]
        fade(glass, pt(a,11.85,20.92), pt(b,11.85,20.92),
             pt(b,35.8,radius(35.8)), pt(a,35.8,radius(35.8)), 0x1e3541, sky)
        for floor in range(4):
            y = 11.85+floor*5.98
            if floor == 3 and -4 <= i < 4:
                band(glass, y+.02, 5.91, .17, 0x273b49 if i < 1 else 0x324856)
                band(steel, 31.36, .075, .27, 0x516573)
                continue
            # The dark spandrel follows the curved glazing. Only its
            # narrow edges catch the sky.
            band(clad, y+3.74, 2.24, .18, 0x29353e)
            for sy in (y+.06, y+3.74, y+4.27):
                band(steel, sy, .095, .26, STEEL_SILVER)
            band(steel, y+1.03, .09, .23, STEEL_DARK)
            band(steel, y+2.94, .07, .23, 0x728390)
            # These stripes suggest ceiling fixtures and shadowed counters
            # behind the window. Occupied groups get sparser up the drum.
            if front:
                lit = ((-9 <= i <= 7), (-10 <= i <= 5 and i != 2),
                       (-6 <= i <= -2 or 4 <= i <= 8), (-9 <= i <= -6))[floor]
            else:
                lit = (i//3 + 2*floor)%7 == 1
            if not lit:
                continue
            line = 2.65-.12*((i//3+floor)%3)
            if floor < 2:
                band(amber, y+1.16, line-1.1, .055, 0x455764, .006)
            band(warm if floor == 0 or i%6 < 4 else led, y+line, .14, .112,
                 0x8197a3, .01)
            if floor == 2 and i in (4, 5, 7, 8):
                band(amber, y+1.14, line-1.0, .065, 0x405b68, .007)
                band(led, y+1.83, .36, .11, 0x708d9c, .021)
            if front:
                band(glass, y+1.14, .27+.12*((i-floor)%4), .105, 0x21303a, .011)
                if (i+floor)%3 != 2:
                    band(warm if (i+floor)%4 else led, y+1.73, .21, .134, 0x6f8187, .031)
                if i%5 == 1:
                    band(steel, y+1.12, 1.78, .162, STEEL_DARK, .047)
        for angle in (a,(a+b)/2):
            end = 29.4 if -.4 < angle < .4 else 35.6
            quad(steel, pt(angle-.0016,11.85,21.13), pt(angle+.0016,11.85,21.13),
                 pt(angle+.0016,end,radius(end)+.21), pt(angle-.0016,end,radius(end)+.21),
                 0x596773 if angle == a else 0x27333e)
        strip(steel, 35.78, .65, 22.65, 0x868e97)
        strip(steel, 36.43, 0, 22.65, STEEL_SILVER, dr=-10.65)
        strip(glass, 36.43, 1.57, 12, GLASS_BAL, dr=-8)
        strip(steel, 36.43, 1.57, 12.07, STEEL_BRIGHT, dr=-8, inset=.047)
        steel.tri((-22,38,90), pt(a,38,4), pt(b,38,4), STEEL_DARK)

    lettering(led, "용산역", 15, lambda u,v: pt(u/23, 33.67+v, 23), 1.32)
    lettering(led, "Yongsan Station", 10.65, lambda u,v: pt((u-2.17)/22.52, 30.51+v, 22.52))
    lettering(led, "龍山驛", 3.34, lambda u,v: pt((u+5.65)/22.52, 30.51+v, 22.52))

    fashion_park(steel, glass, clad, warm, led, amber)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Granite and matte cladding share one PBR bucket so the indirect
    # amber fixtures need no additional draw or texture.
    clad      = BucketBuilder("Granite_and_Cladding",      roughness=0.57, metallic=0.22)
    steel     = BucketBuilder("Silver_Steel_Vault_Ribs",   roughness=0.30, metallic=0.76)
    glass     = BucketBuilder("Cyan_Concourse_Glass",      roughness=0.19, metallic=0.52)
    amber     = BucketBuilder("Night_Glow_Bronze_Wash",    roughness=0.44, metallic=0.35,
                              emissive_rgb=(1.00, 0.53, 0.23), emissive_strength=0.125)
    glow_warm = BucketBuilder("Night_Glow_Concourse_Warm", roughness=0.22, metallic=0.06,
                              emissive_rgb=(1.00, 0.80, 0.59), emissive_strength=0.72)
    glow_cyan = BucketBuilder("Night_Glow_KTX_Arch_LED",   roughness=0.18, metallic=0.10,
                              emissive_rgb=(0.82, 0.91, 1.00), emissive_strength=1.65)

    build_yongsan_station(steel, glass, clad, glow_warm, glow_cyan, amber)

    buckets = (clad, steel, glass, amber, glow_warm, glow_cyan)
    shells = [box for b in buckets for box in b.shells]
    objs = [b.to_object(shells) for b in buckets]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[yongsan-station] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[yongsan-station] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
