"""Bake the Dongdaemun Design Plaza at the game's existing 37.5665, 127.0092 anchor.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_ddp.py
Requires Blender 4.3, Pillow and the repository's Node dependencies.

Local X east, Y up, Z south. The full multisite Overture footprint (2026-11-18.0,
data/gwanghwamun/overture-ddp.json, OSM contributors, ODbL) extends about 200 m
north into separately occupied chunks. This model compresses the main halls into
the existing central site and preserves its collision rectangle and DEM anchor.
Heights, panel layout, profile, roof gardens and architectural lighting are estimates.
Original procedural materials. Public photographs used for visual reference only:
https://commons.wikimedia.org/wiki/File:Dongdaemun_Design_Plaza_-_DDP2376.jpg
https://commons.wikimedia.org/wiki/File:Dongdaemun_Design_Plaza_%26_Park.jpg
https://commons.wikimedia.org/wiki/File:20240601_144028_Dongdaemun_Design_Plaza,_Seoul_08.jpg
https://commons.wikimedia.org/wiki/File:Dongdaemun_Design_Plaza_grass.jpg
"""
import math
import random
import subprocess
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/heroes/ddp.glb'
N = 128
TAU = math.tau


def clamp(n):
    return min(1, max(0, n))


def rgb(base, k):
    return tuple(max(0, min(255, round(v*k))) for v in base)


def aluminium():
    """A repeat of 16 columns. V travels from the underside to the roof garden.

    The pores, seams and pools of window light share UVs. No individual panel
    geometry or separate lamps. The slight directional tint suggests brushed metal.
    """
    rng = random.Random(1616)
    day = Image.new('RGB', (512, 1024), '#777c80')
    night = Image.new('RGB', day.size, '#171e2a')
    a, b = ImageDraw.Draw(day), ImageDraw.Draw(night)
    # Continuous tone along each course. Broad lower bounce, cool reflected
    # sky above the leading edge, warm pinpricks under the perforated sheet.
    for row in range(32):
        for col in range(16):
            x, y = 32*col, 32*(31-row)
            k = rng.uniform(.911, 1.043)
            perforated = 3 <= row < 21 and rng.random() < (.73 if 9 <= row < 16 else .24)
            warm = rng.random() > .25
            peak = rng.uniform(.65, 1.08)
            cx = rng.randrange(8, 23)
            for j in range(32):
                h = row + (31-j)/32
                glow = (.44*math.exp(-((h-2)/4)**2) + .30*math.exp(-((h-13)/3.2)**2)
                        + .17*math.exp(-((h-18)/6)**2))
                color = tuple(round(k*(v+glow*light)) for v, light in zip((24, 31, 49), (196, 176, 136)))
                b.line((x, y+j, x+31, y+j), fill=color)
            a.rectangle((x, y, x+31, y+31), fill=rgb((224, 230, 236), k))
            a.line((x+1, y+1, x+31, y+1), fill=rgb((240, 245, 250), k))
            if perforated:
                for j in range(3, 32, 3):
                    for i in range(2+(j%2), 31, 3):
                        a.point((x+i, y+j), fill=(83, 91, 103))
                if rng.random() < .52:
                    lamp = (248, 216, 172) if warm else (174, 213, 255)
                    for j in range(3, 31, 3):
                        for i in range(2+(j%2), 31, 3):
                            f = peak*math.exp(-((i-cx)/8)**2-((j-23)/10)**2)
                            if f < .10:
                                continue
                            v = night.getpixel((x+i, y+j))
                            b.rectangle((x+i, y+j, x+i+1, y+j+1),
                                        tuple(min(255, v[q]+round(f*lamp[q])) for q in range(3)))
            for sheet, ink in ((a, (105, 113, 121)), (b, (18, 23, 34))):
                sheet.line((x+31, y, x, y, x, y+31), fill=ink)
    # A slim horizontal reveal sits just below the widest part of the rolled edge.
    a.rectangle((0, 687, 511, 691), '#677279')
    b.rectangle((0, 687, 511, 691), '#293342')
    a.line((0, 686, 511, 686), '#f2f6f8', 2)
    b.line((0, 686, 511, 686), '#aea293', 1)
    return day, night


def storefront():
    """Smoky reflections on the outside, varying bays of light behind mullions."""
    day = Image.new('RGB', (512, 384), '#101c29')
    night = Image.new('RGB', day.size, '#132332')
    a, b = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(917)
    for i in range(16):
        x = i * 32
        k = .77 + rng.random()*.19
        lamp = rng.choice([(217, 183, 143), (170, 162, 147), (145, 172, 193), (98, 105, 114)])
        for j in range(256):
            h = 1-j/256
            sky = .42 + .47*h + .22*math.exp(-((h-.56)/.073)**2)
            a.line((x, j, x+31, j), fill=rgb((90, 133, 159), sky*k))
            b.line((x, j, x+31, j), fill=rgb(lamp, k*(.31+.42*h)))
        # Recessed transoms and reflected skyline, including unlit office bays.
        for q in range(3):
            dx = x + q*11
            height = rng.randint(43, 116)
            a.rectangle((dx, height, dx+7, 144), rgb((49, 78, 96), k))
            b.rectangle((dx, height, dx+7, 144), rgb(lamp, .27*k))
            for y in range(height+4, 137, 8):
                if rng.random() > .55:
                    b.line((dx+2, y, dx+5, y), fill=rgb(lamp, .62*k))
        for y in (3, 62, 145, 231):
            a.rectangle((x, y, x+31, y+2), '#203342')
            b.rectangle((x, y, x+31, y+2), '#121a24')
        for y in (31, 152):
            a.line((x+1, y, x+30, y), '#93afbb', 1)
            b.line((x+1, y, x+30, y), '#ffe5b6', 3)
        a.line((x, 0, x, 255), '#23323e', 2)
        b.line((x, 0, x, 255), '#17212b', 2)
    # Poured-concrete sign wall and a narrow warm cove in the same atlas.
    for j in range(112):
        a.line((0, 256+j, 511, 256+j), rgb((202, 195, 183), rng.uniform(.975, 1)))
        for i in range(512):
            t = j/112
            beam = math.cos(TAU*i/128)**2
            light = .48 + .149*beam*t + .22*(1-t)
            b.point((i, 256+j), rgb((186, 169, 139), light))
    for i in range(8):
        a.line((64*i, 256, 64*i, 367), '#989892')
        b.line((64*i, 256, 64*i, 367), '#544c3e')
        for x in (12, 52):
            for y in (272, 309, 349):
                a.ellipse((64*i+x, y, 64*i+x+2, y+2), '#98958e')
                b.ellipse((64*i+x, y, 64*i+x+2, y+2), '#725e4b')
    a.rectangle((0, 368, 511, 383), '#d1c7a6')
    b.rectangle((0, 368, 511, 383), '#ffe6bf')
    return day, night


class Batch:
    """A single indexed mesh with smooth seams, optional tiling UVs and baked color."""
    def __init__(self, name, rough, metal):
        self.name, self.rough, self.metal = name, rough, metal
        self.vertices, self.faces, self.colors, self.uvs = [], [], [], []

    def vertex(self, p, color):
        x, y, z = p
        self.vertices.append((x, -z, y))
        self.colors.append((*color, 1))
        return len(self.vertices) - 1

    def quad(self, points, color):
        self.faces.append(tuple(self.vertex(p, color) for p in points))

    def panel(self, points, left=0, right=1, low=.02, high=.02):
        self.quad(points, (1, 1, 1))
        self.uvs.extend([(left, low), (right, low), (right, high), (left, high)])

    def grid(self, rows, u_repeat=1, closed=True):
        # Every row wraps to the start and shares the seam normals. UVs are
        # per face corner, avoiding both coincident rings and wrapping cracks.
        ids = [[self.vertex(pt, color) for pt, color in row] for _, row in rows]
        for j in range(len(rows)-1):
            lower, upper = ids[j], ids[j+1]
            bottom, top = rows[j][0], rows[j+1][0]
            count = len(lower) if closed else len(lower)-1
            for i in range(count):
                q = (i+1) % len(lower)
                self.faces.append((lower[i], lower[q], upper[q], upper[i]))
                repeat = u_repeat[j] if isinstance(u_repeat, list) else u_repeat
                u, v = i*repeat/count, (i+1)*repeat/count
                self.uvs.extend([(u, bottom), (v, bottom), (v, top), (u, top)])
        return ids[-1]

    def emit(self, folder, textures=None, strength=0):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.polygons.foreach_set('use_smooth', [True]*len(self.faces))
        attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        attr.data.foreach_set('color', [c for rgba in self.colors for c in rgba])
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        shader = nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = self.rough
        shader.inputs['Metallic'].default_value = self.metal
        if textures:
            assert len(self.uvs) == len(mesh.loops)
            uv = mesh.uv_layers.new(name='Skin')
            uv.data.foreach_set('uv', [c for pair in self.uvs for c in pair])
            for key, image, dest in zip(('day','night'), textures,
                                        (shader.inputs['Base Color'], shader.inputs['Emission Color'])):
                path = folder / (self.name + '-' + key + '.png')
                image.save(path)
                tex = nodes.new('ShaderNodeTexImage')
                tex.image = bpy.data.images.load(str(path))
                links.new(tex.outputs['Color'], dest)
            shader.inputs['Emission Strength'].default_value = strength
        else:
            vcol = nodes.new('ShaderNodeVertexColor')
            vcol.layer_name = 'Color'
            links.new(vcol.outputs['Color'], shader.inputs['Base Color'])
        mesh.materials.append(mat)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)


# The eave is offset from a nearly rectangular ground course. The corners roll
# into the main facade while both long elevations dip to form opposing saddles.
GROUND = [
    (-42, 25), (-23, 27.5), (-3, 26.8), (18, 27.3), (40, 25.8),
    (49, 17), (49.4, 0), (48, -19), (40, -26), (20, -27.2),
    (-1, -26.5), (-22, -27.3), (-41, -25), (-48.7, -16), (-49.4, 0), (-49, 17),
]
EAVE = [
    (-49, 32), (-25, 36), (1, 29.8), (19, 34), (43, 33),
    (56, 22), (59, 2), (55, -15), (42, -29), (20, -35),
    (-2, -28), (-22, -33), (-44, -33), (-57, -25), (-62, -5), (-60, 16),
]


def spline(points, t):
    k = int(t) % len(points)
    u = t-math.floor(t)
    a, b, c, d = (Vector(points[(k+q) % len(points)]) for q in (-1, 0, 1, 2))
    return b + .5*u*((c-a) + u*((2*a-5*b+4*c-d) + u*(3*b-a-3*c+d)))


def pulse(t, centre, span):
    return math.exp(-(((t-centre+8) % 16-8)/span)**2)


def plan(i):
    t = (i % N)*16/N
    base, lip = spline(GROUND, t), spline(EAVE, t)
    x, z = base
    base = Vector((min(49.87, max(-49.87, x)), min(27.89, max(-27.89, z))))
    # Curved solid piers reach down to the ground at the corners.
    pier = max(pulse(t, 15.85, 1.068), *(pulse(t, u, .73) for u in (4.3, 7.82, 12.25)))
    clearance = 10.28 + 1.61*math.cos(t*TAU/8) - .825*math.sin(t*TAU/4) - 5.69*pier
    # Terrain rises on the north side. Keep the underside above a standing
    # pedestrian beyond the existing 50 m x 28 m collision half-extents.
    clearance += 1.66*pulse(t, 12.28, 1.03)
    crown = 16.29 + 1.7*math.cos((t-.18)*TAU/8) + .98*math.sin(t*TAU/4)
    return base, lip, pier, clearance, crown


def pos(p, y):
    return Vector((p.x, y, p.y))


def shade(value):
    return (value,) * 3


def roof_height(p):
    x, z = p
    return (18.3 + 10.55*math.exp(-((x+26)/31)**2-((z+2)/31)**2)
            + 7.21*math.exp(-((x-30)/28)**2-((z-8)/31)**2)
            - 5.325*math.exp(-((x-3)/14)**2))


def canopy(shell, profiles):
    rows = []
    # Each row is (panel course, projection, roll, daylight attenuation).
    # The underside curls continuously from the recessed curtain wall.
    for course, width, height, ao in [
        (.03, 0, 0, .518), (.79, .13, .019, .537), (1.6, .255, .06, .596),
        (2.85, .407, .138, .63), (4.6, .585, .233, .74),
        (6.35, .746, .325, .86), (8.12, .873, .433, .94),
        (9.83, .946, .55, .984), (11.61, .985, .677, 1),
        (13.21, 1, .82, 1), (14.5, .996, .957, 1.01),
    ]:
        row = []
        for i, (base, lip, pier, bottom, crest) in enumerate(profiles):
            t = i*16/N
            xz = base.lerp(lip, width)
            y = bottom + height*(crest-bottom)
            row.append((pos(xz, y), shade(ao*(.965+.03*math.sin(3*t)))))
        rows.append((course/32, row))
    # The upper return softens into two ridges and a lower connecting saddle.
    for course, fraction, lift in [
        (15.4,.984,.098), (16.6,.957,.241), (17.9,.913,.403),
        (19.45,.856,.553), (21.03,.783,.704), (22.92,.694,.857),
        (24.87,.593,.967), (26.54,.484,1), (27.98,.373,1),
        (29.38,.255,1), (30.52,.149,1), (31.87,.058,1),
    ]:
        row = []
        for base, lip, pier, bottom, crest in profiles:
            p = lip*fraction
            y = crest + (roof_height(p)-crest)*lift
            row.append((pos(p, y), shade(1)))
        rows.append((course/32, row))
    # Reduce the number of panels as the circumference contracts. The position
    # and normal stay shared even where the UV seam changes density.
    repeats = [16]*16 + [12, 10, 8, 5, 3, 2]
    inner = shell.grid(rows, repeats)
    centre = shell.vertex((0, roof_height((0,0)), 0), shade(1))
    for i in range(N):
        shell.faces.append((inner[i], inner[(i+1) % N], centre))
        shell.uvs.extend([(i/64, .996), ((i+1)/64, .996), ((i+.5)/64, .999)])
    return rows


def beam(batch, a, b, w, d, color):
    a, b = Vector(a), Vector(b)
    v = (b-a).normalized()
    ref = Vector((0,1,0)) if abs(v.y) < .96 else Vector((0,0,1))
    side = v.cross(ref).normalized() * w/2
    out = v.cross(side).normalized() * d/2
    ring = [side+out, -side+out, -side-out, side-out]
    for i in range(4):
        c, e = ring[i-1], ring[i]
        batch.quad((a+c, a+e, b+e, b+c), color)
    batch.quad([a+q for q in reversed(ring)], color)
    batch.quad([b+q for q in ring], color)


def frame_point(profiles, i, v, outset=0):
    base, lip, _, bottom, _ = profiles[i % N]
    return pos(base + (lip-base).normalized()*outset, -3.21 + (bottom+3.21)*v)


def entrance(shell, glass, frame, profiles):
    # A continuous perimeter. Metal cores take over from glazing where the
    # sweeping canopy approaches the ground. Discrete seams are shadow reveals.
    for start, end, core in [
        (0, 12, True), (12, 27, False), (27, 39, True), (39, 57, False),
        (57, 69, True), (69, 92, False), (92, 105, True), (105, 115, False),
        (115, 128, True),
    ]:
        rows = []
        for v in (0, .252, .417, .62, .817, .94, 1):
            row = []
            for i in range(start, end+1):
                # Neck the solid cores in at eye level. The endpoints and top
                # stay welded to the curtain wall and the rolled underside.
                q = (i-start)/(end-start)
                inset = .891*math.sin(math.pi*q)*math.sin(math.pi*v**2) if core else 0
                p = frame_point(profiles, i, v, -inset)
                ambient = (.71+.28*math.sin(math.pi*v)-.36*v**6) if core else .9
                row.append((p, shade(ambient)))
            # The cores use the same lower panel courses, tapering back into
            # the soffit. The lobby repeats its own full-height glass pattern.
            rows.append(((.002+.228*(1-v)) if core else .336+.662*v, row))
        (shell if core else glass).grid(rows, (end-start)/8, False)
        if core:
            continue
        for i in range(start, end):
            glass.panel([frame_point(profiles, k, v, .17) for k, v in
                         ((i,.961),(i+1,.961),(i+1,.976),(i,.976))])
        for i in range(start, end+1):
            beam(frame, frame_point(profiles, i, .04, .048),
                 frame_point(profiles, i, 1, .048), .084, .145, (.081,.102,.119))
        for v, thickness in ((.69,.101), (.941,.162), (.99,.105)):
            for i in range(start, end):
                beam(frame, frame_point(profiles, i, v, .084),
                     frame_point(profiles, i+1, v, .084), .161, thickness, (.12,.149,.174))
        # Cast-in-place branched supports, set inside the collision rectangle.
        for i in range(start+2, end-1, 5):
            root = frame_point(profiles, i, .205, .15)
            waist = frame_point(profiles, i, .567, .14)
            for s in (-1, 1):
                arm = frame_point(profiles, i+s, .887, .18)
                beam(frame, waist, arm, .368, .393, (.41,.415,.397))
            beam(frame, root, waist, .488, .448, (.341,.358,.347))


def roof_garden(frame, rows):
    """Interpolate the planting between the shell courses on both ridges."""
    rng = random.Random(1924)
    for center, span in ((106, 18), (48, 20)):
        # Raised rims on the two ridges. Draw an open patch between two
        # eased lines of the roof grid, closing its visible edge with coping.
        garden = []
        for i in range(center-span, center+span+1):
            u = (i-center)/span
            spread = .03 + 1.83*math.sqrt(max(0, 1-u*u))
            line = []
            mid = 17.04 + .56*math.sin(u*2+.68)
            for k in range(13):
                f = (k-6)/6
                j = mid + spread*f
                j0 = int(j)
                p = rows[j0][1][i%N][0].lerp(rows[j0+1][1][i%N][0], j-j0)
                line.append(p + Vector((0,.369,0)))
            garden.append(line)
        # Join the strips, softening the planting edge with a silver reveal.
        for i in range(1, len(garden)):
            a, b = garden[i-1], garden[i]
            for j in range(12):
                pts = [a[j], b[j], b[j+1], a[j+1]]
                color = (.368,.399,.435) if j in (0,11) else (.078, rng.uniform(.162,.187), .051)
                frame.quad(pts, color)
            for q in (0,-1):
                d = Vector((0,.708,0))
                frame.quad([a[q]-d,b[q]-d,b[q],a[q]], (.22,.257,.274))


def south_entry(frame, glass):
    """Three plain raised lowercase letters on the curved concrete return."""
    def wall(x, y, inset=0):
        return Vector((x, y, 27.77 - .00224*(x+24)**2 + inset))

    for i in range(8):
        x = -34 + i*2.375
        w = 2.356
        low, high = -2.5, 6.48
        a, b, c, d = wall(x,low), wall(x+w,low), wall(x+w,high), wall(x,high)
        glass.panel([a,b,c,d], i/8, (i+1)/8, .045, .328)
        glass.panel([wall(q, h, .036) for q, h in
                     [(x,6.352), (x+w,6.352), (x+w,6.412), (x,6.412)]])
        off = Vector((0,0,-1.72))
        frame.quad([d,c,c+off,d+off], (.491,.485,.448))
        for edge in ((a,d),(b,c)):
            p,q = edge
            frame.quad([p,p+off,q+off,q], (.228,.229,.222))
    for i in range(3):
        x, y = -26.23+i*1.52, 4.651
        dark = (.088,.11,.127)
        for j in range(24):
            def ring(q, r, depth):
                t = q*TAU/24
                return wall(x+r*math.cos(t), y+r*math.sin(t), depth)
            frame.quad([ring(j,.66,.184), ring(j+1,.66,.184),
                        ring(j+1,.464,.184), ring(j,.464,.184)], dark)
            frame.quad([ring(j,.66,.184), ring(j,.66,.008),
                        ring(j+1,.66,.008), ring(j+1,.66,.184)], (.19,.211,.226))
        s = -1 if i == 2 else 1
        beam(frame, wall(x+.565*s,y,.101), wall(x+.565*s,y+s*1.27,.101), .19, .169, dark)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell = Batch('DDP_Skin', .35, .34)
    glass = Batch('DDP_Glass', .224, .262)
    frame = Batch('DDP_Structure', .73, .106)
    profiles = [plan(i) for i in range(N)]
    rows = canopy(shell, profiles)
    entrance(shell, glass, frame, profiles)
    roof_garden(frame, rows)
    south_entry(frame, glass)
    with tempfile.TemporaryDirectory() as folder:
        temp = Path(folder)
        shell.emit(temp, aluminium(), 1.27)
        glass.emit(temp, storefront(), 1.13)
        frame.emit(temp)
        raw = temp / 'ddp.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                                  export_animations=False, export_cameras=False, export_lights=False)
        subprocess.run(['node','scripts/compress-heroes.mjs',raw], cwd=ROOT, check=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_bytes(raw.read_bytes())
        print('DDP', OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
