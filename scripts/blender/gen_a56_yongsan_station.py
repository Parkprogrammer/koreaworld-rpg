"""
scripts/blender/gen_a56_yongsan_station.py -- Blender 4.3.2 Headless Hero Landmark Generator (MIT License)

A56 Yongsan-gu Hangang-daero 23-gil 55 Yongsan Station & I'Park Mall (용산역 & 아이파크몰 민자역사)
(37.530007, 126.964924, ry = +0.728 rad, demY = 15.98 m, h = 38.5 m)
Zero-JS GLB Hero Asset (`public/models/heroes/yongsan-station.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["yongsan-station"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

OpenStreetMap contributors (https://www.openstreetmap.org/copyright), ODbL 1.0.
The +X axis follows the tracks northeast. +Z faces the southeast plaza.
Plan outlines and seven platform axes follow the OSM ways listed below.
The facade, roof, platform ends and heights are estimates. The station deck
spans the rail corridor so exit 2 and the tracks stay clear at ground level.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Plaza_Stairs       (roughness 0.78, metallic 0.04, non-emissive)
  2. Silver_Steel_Vault_Ribs    (roughness 0.30, metallic 0.76, non-emissive)
  3. Cyan_Concourse_Glass       (roughness 0.14, metallic 0.64, non-emissive)
  4. Mall_Louver_Cladding       (roughness 0.54, metallic 0.26, non-emissive)
  5. Night_Glow_Concourse_Warm  (roughness 0.22, metallic 0.06, warm concourse & retail vitrine glow)
  6. Night_Glow_KTX_Arch_LED    (roughness 0.18, metallic 0.10, white station name, arch ribs and canopy)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a56_yongsan_station.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "yongsan-station.glb")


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


def build_yongsan_station(granite, steel, glass, clad, glow_warm, glow_cyan):
    build_complex(granite, steel, glass, clad, glow_warm)
    plaza_entrance(granite, steel, glass, clad, glow_warm, glow_cyan)
    airship(steel, glass, clad, glow_warm, glow_cyan)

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


def build_complex(granite, steel, glass, clad, warm):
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
                warm.box(x + (-1)**i*w*.17, y+.35, z+side*(d/2+.22), w*.39, 1.86, .14, DAY_WARM_GLOW)
                warm.box(x+side*(w/2+.22), y+.35, z-(-1)**i*d*.19, .14, 1.86, d*.35, DAY_WARM_GLOW)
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
    glass.box(36.5, -4, 82.5, 73, 12, 37, GLASS_CYAN)
    glass.box(34, 10, 52, 48, 8, 25, GLASS_BAL, cap_bot=True)
    steel.box(34, 18, 52, 49, .7, 25, STEEL_SILVER)
    for j in range(12):
        clad.box(4+j*6, -3, 101, .85, 11, 1, CLAD_WARM_FIN)

def lettering(bucket, text, width, project, spacing=1.0):
    """Bake Noto Sans CJK Bold outlines into the LED mesh. No canvas at runtime."""
    curve = bpy.data.curves.new("Station name", "FONT")
    curve.font = bpy.data.fonts.load("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
                                     check_existing=True)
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
        bucket.tri(*(points[j] for j in tri.vertices), STEEL_BRIGHT)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def quad(bucket, a, b, c, d, color, shade=1):
    bucket.tri(a, b, c, color, shade)
    bucket.tri(c, d, a, color, shade)


def plaza_entrance(granite, steel, glass, clad, warm, led):
    # OSM way 406447428 begins at the west edge of this approach. Leave
    # the existing ground passage x=-70 and the subway exit x=-67 clear.
    # The stair is scenery alongside the passage, not a new path collider.
    left, right = -65.1, -45.2
    x = (left+right)/2
    granite.box(x, 8.15, 59.25, right-left, 1.10, 6.5, GRANITE_PLAZA, cap_bot=True)
    h, z = 0, 95.5
    step, rise = .5, 9.25/54
    for flight in range(3):
        # Three flights with two level landings. Small nosings catch grazing light.
        for j in range(18):
            back = z-step-(3 if j == 17 and flight < 2 else 0)
            bottom = h if j+flight else -2
            quad(granite, (left,bottom,z), (right,bottom,z), (right,h+rise,z), (left,h+rise,z),
                 0x777879)
            h += rise
            quad(granite, (left,h,z), (right,h,z), (right,h,back), (left,h,back), GRANITE_PLAZA)
            quad(clad, (left,h+.01,z), (right,h+.01,z), (right,h+.01,z-.06), (left,h+.01,z-.06),
                 0xe4b854 if j in (0,17) else GRANITE_LIGHT)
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

    for j in range(5):
        ha, za = (j+1)//2 * 18*rise, 95.5-(j//2*12 + j%2*9)
        hb, zb = (ha, za-3) if j%2 else (ha+18*rise, za-9)
        for k, u in enumerate((left, -60, -54.7, -49.4, -47.3, right)):
            if k in (0, 5):
                ribbon(u-.14, u+.14, za, zb, ha, hb, None, .32, granite, GRANITE_PLAZA)
            if k >= 3:
                ribbon(u-.10, u+.10, za, zb, ha, hb, .04, 1.07, glass, GLASS_DEEP)
                ribbon(u-.11, u+.11, za, zb, ha, hb, 1.07, 1.12, warm, STEEL_SILVER)
            else:
                count = 2 if j%2 else 5
                if k == 0:
                    ribbon(u-.15, u+.15, za, zb, ha, hb, .32, .41, warm, STEEL_BRIGHT)
                for i in range(count):
                    steel.box(u, ha+(hb-ha)*i/count, za+(zb-za)*i/count,
                              .09, 1.13, .09, STEEL_DARK, cap_top=False)
            ribbon(u-.08, u+.08, za, zb, ha, hb, 1.12, 1.22, steel, STEEL_SILVER)

    # The upper entrance and projecting, softly lit canopy.
    glass.box(-56.5, 9.25, 51, 29, 12, 21.9, GLASS_DEEP, cap_bot=True)
    steel.box(-56, 21, 57, 31, 1, 34, STEEL_BRIGHT, cap_bot=True)
    for z in (62.25, 68, 73.6):
        clad.box(-56, 20.55, z, 30, .48, .44, CLAD_LOUVER, cap_bot=True)
        warm.box(-56, 20.50, z, 29, .05, .12, STEEL_BRIGHT, cap_bot=True)
    for i in range(16):
        u = -71+i*1.92
        steel.box(u, 9.25, 62.08, .12, 11.4, .23, STEEL_DARK, cap_top=False)
        if i in (0, 3, 4, 7, 8, 9, 12):
            warm.box(u+.96, 10, 62, 1.73, 2.8, .06, DAY_WARM_GLOW)
        if i in (1, 5, 6, 11, 13):
            glass.box(u+.96, 13.6, 62, 1.75, 6.6, .06, 0x40606b)
    for y in (12.9, 13.43, 15.9, 18.2):
        steel.box(-56.5, y, 62.16, 29, .14, .23, STEEL_SILVER)
    # Entrance door frames and warm overhead markers across the stair head.
    for i in range(10):
        u = -64.9+i*1.92
        steel.box(u, 9.25, 62.27, .095, 3.67, .12, STEEL_SILVER)
    for u in (-62.1, -56.4, -50.6):
        warm.box(u, 13.12, 62.32, 4.72, .19, .14, STEEL_BRIGHT)
    for u in (left-.35, right+.35):
        steel.box(u, -2, 72.8, .64, 22.6, .64, STEEL_SILVER)


def airship(steel, glass, clad, warm, led):
    # View from the plaza: https://commons.wikimedia.org/wiki/File:Yongsan_Station_20230408_006.jpg
    # Curved Korean / English / Hanja sign, splayed drum over a colonnade,
    # staggered bays, deep spandrels and pin lights. Proportions estimated.
    def pt(a, y, r):
        return (-22+r*math.sin(a), y, 90+r*math.cos(a))

    n = 56
    for i in range(-n//2, n//2):
        a, b = i*math.tau/n, (i+1)*math.tau/n

        def strip(mat, y, h, r, color, shade=1, dr=0, inset=0):
            quad(mat, pt(a+inset,y,r), pt(b-inset,y,r), pt(b-inset,y+h,r+dr),
                 pt(a+inset,y+h,r+dr), color, shade)

        # Recess entry doors behind the piers. The low perimeter plinth
        # keeps the ground silhouette aligned to the r=22 collision polygon.
        strip(glass, -4, 14, 18.1, GLASS_DEEP)
        strip(clad, -4, 4.68, 21.94, 0x757471)
        strip(clad, .68, 0, 21.94, GRANITE_PLAZA, dr=-3.84)
        if i%3:
            strip(warm, 1.15, 3.7, 18.17, DAY_WARM_GLOW, inset=.006)
        strip(steel, 4.63, .19, 18.32, STEEL_SILVER)
        strip(steel, 3.64, .10, 18.33, STEEL_DARK)
        if i%3:
            strip(steel, 1.15, 2.53, 18.22, STEEL_DARK, inset=.053)
        if i%4 == 2:
            x, _, z = pt(a, 0, 20.9)
            steel.box(x, .5, z, .91, 9.5, .91, 0xaeb3b3, cap_top=False)
            steel.box(x, 9.45, z, 1.24, .55, 1.24, STEEL_DARK)
        strip(clad, 9.9, 0, 18.1, CLAD_LIGHT, dr=3.24)
        if abs(a) < 1.8:
            for r in (18.8, 20.5):
                x, _, z = pt(a, 0, r)
                w = .33 if i%4 == 0 else .11
                quad(warm, (x-w,9.85,z-w), (x+w,9.85,z-w), (x+w,9.85,z+w),
                     (x-w,9.85,z+w), STEEL_BRIGHT)
        strip(clad, 9.9, 1.95, 21.34, 0x8c9399, dr=-.42)
        # Structural glazing is slightly flared towards the crown.
        def radius(y):
            return 20.92 + (y-11.85)*.055

        strip(glass, 11.85, 23.95, radius(11.85), 0x243b49, .91+(i*7%11)*.024, dr=23.95*.055)
        for floor in range(4):
            y = 11.85+floor*5.98
            r = radius(y)
            if floor == 3 and abs(a+.05)<.43:
                strip(clad, y+.02, 5.91, r+.17, 0x21303f, dr=.325)
                continue
            strip(clad, y+3.74, 2.24, r+.26, 0x313b46, dr=.125)
            for sy in (y+.06, y+3.74, y+4.27):
                strip(steel, sy, .105, radius(sy)+.29, STEEL_SILVER)
            seed = (i*13 + floor*5 + i*floor*3)%23
            if seed < 10:
                strip(glass, y+.19, 3.40, r+.08, 0x4c6875, .5+.07*seed, .19, .004)
            if seed < 4 or (floor == 0 and seed < 14):
                strip(warm, y+.54, 2.27, r+.14, DAY_WARM_GLOW, dr=.126, inset=.008)
            strip(steel, y+1.03, .09, r+.28, STEEL_DARK)
            strip(steel, y+2.94, .07, r+.32, STEEL_SILVER)
        for angle in (a,(a+b)/2):
            end = 29.4 if -.4 < angle < .4 else 35.6
            quad(steel, pt(angle-.002,11.85,21.08), pt(angle+.002,11.85,21.08),
                 pt(angle+.002,end,radius(end)+.16), pt(angle-.002,end,radius(end)+.16),
                 STEEL_SILVER if angle == a else STEEL_DARK)
        strip(steel, 35.78, .65, 22.65, 0x868e97)
        strip(steel, 36.43, 0, 22.65, STEEL_SILVER, dr=-10.65)
        strip(glass, 36.43, 1.57, 12, GLASS_BAL, dr=-8)
        strip(steel, 36.43, 1.57, 12.07, STEEL_BRIGHT, dr=-8, inset=.047)
        steel.tri((-22,38,90), pt(a,38,4), pt(b,38,4), STEEL_DARK)

    lettering(led, "용산역", 15, lambda u,v: pt(u/23, 33.67+v, 23), 1.32)
    lettering(led, "Yongsan Station", 10.65, lambda u,v: pt((u-2.17)/22.52, 30.51+v, 22.52))
    lettering(led, "龍山驛", 3.34, lambda u,v: pt((u+5.65)/22.52, 30.51+v, 22.52))

    # Flat wing beyond the rotunda. Keep the second station sign, omit ads.
    clad.box(27, 8, 101.9, 52, 22, .66, 0xc3b6aa, cap_bot=True)
    for y in (8, 16, 23, 28.9):
        steel.box(27, y, 102.3, 52, .16, .45, 0x888581)
    for i in range(10):
        u = 4+i*5.13
        glass.box(u, 1, 101.6, 4.92, 6.8, .54, 0x4b433b)
        warm.box(u, 1.56, 101.94, 4.19, 4.88, .08, DAY_WARM_GLOW)
        clad.box(u, 8.53, 102.28, 4.94, 6.79, .17, 0x756455, .7+.05*(i%4))
        for dx in (-2.16, 0, 2.16):
            steel.box(u+dx, .62, 102.06, .20, 7.38, .24, STEEL_DARK)
    clad.box(44, 23.54, 102.3, 16.8, 5.28, .2, STEEL_DARK)
    lettering(led, "용산역", 11, lambda u,v: (44+u,26.3+v,102.5), 1.32)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite   = BucketBuilder("Granite_Plaza_Stairs",      roughness=0.78, metallic=0.04)
    steel     = BucketBuilder("Silver_Steel_Vault_Ribs",   roughness=0.30, metallic=0.76)
    glass     = BucketBuilder("Cyan_Concourse_Glass",      roughness=0.14, metallic=0.64)
    clad      = BucketBuilder("Mall_Louver_Cladding",      roughness=0.54, metallic=0.26)
    glow_warm = BucketBuilder("Night_Glow_Concourse_Warm", roughness=0.22, metallic=0.06,
                              emissive_rgb=(1.00, 0.77, 0.52), emissive_strength=0.68)
    glow_cyan = BucketBuilder("Night_Glow_KTX_Arch_LED",   roughness=0.18, metallic=0.10,
                              emissive_rgb=(0.82, 0.91, 1.00), emissive_strength=1.65)

    build_yongsan_station(granite, steel, glass, clad, glow_warm, glow_cyan)

    objs = [b.to_object() for b in (granite, steel, glass, clad, glow_warm, glow_cyan)]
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
