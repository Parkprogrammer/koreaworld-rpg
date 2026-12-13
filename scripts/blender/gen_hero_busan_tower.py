"""blender -b --factory-startup --python scripts/blender/gen_hero_busan_tower.py

The 120 m height is published. Section radii, bay spacing and finishes are
estimates based on the VisitKorea overview in audit/regional-landmarks/busan-tower.md.
Local south is Blender -Y, exported as +Z. No texture or lighting dependencies.
"""
from math import atan, cos, pi, sin, tan
from pathlib import Path

import bpy

OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes/busan-tower.glb"
STONE, WHITE, GLASS, RED, ROOF = range(5)


def material(name, color, roughness):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = result.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return result


class Tower:
    def __init__(self):
        self.verts, self.faces, self.finishes = [], [], []

    def face(self, ids, finish, smooth=False):
        self.faces.append(ids)
        self.finishes.append((finish, smooth))

    def profile(self, sides, rings, bands, smooth=(), cap=False):
        """One continuous lathed surface. Only cap the exposed ends of the tower."""
        assert len(rings) == len(bands) + 1
        base = len(self.verts)
        for z, r in rings:
            for i in range(sides):
                angle = (i + .5) * 2 * pi / sides
                self.verts.append((r*cos(angle), r*sin(angle), z))
        for k, finish in enumerate(bands):
            start = base + k * sides
            for i in range(sides):
                a, b = start + i, start + (i+1) % sides
                self.face((a, b, b+sides, a+sides), finish, k in smooth)
        if cap:
            self.face(tuple(range(len(self.verts)-sides, len(self.verts))), WHITE)

    def strip(self, angle, z0, z1, r0, r1, width, depth, finish):
        """Three exposed faces of an upright, with its back embedded in the wall."""
        x, y = cos(angle), sin(angle)
        base = len(self.verts)
        for z, r in ((z0, r0), (z1, r1)):
            for radius, offset in ((r-depth, -width/2), (r, -width/2),
                                   (r, width/2), (r-depth, width/2)):
                self.verts.append((x*radius-y*offset, y*radius+x*offset, z))
        for k in range(base, base+3):
            self.face((k, k+1, k+5, k+4), finish)

    def build(self):
        # Retain the placed 21.58 m footprint, with two recessed lobby levels,
        # a shadow reveal, overhanging fascia and a parapet on the upper terrace.
        self.profile(16, [
            (0, 11), (.35, 11), (.35, 9.2), (2.95, 9.2), (3.21, 9.2),
            (3.4, 9.65), (3.85, 9.65), (3.85, 7.2), (4.24, 7.2),
            (5.8, 7.2), (5.8, 7.7), (6.3, 7.7), (6.3, 5.4),
        ], [STONE, STONE, GLASS, STONE, ROOF, WHITE, WHITE, STONE, GLASS, ROOF, WHITE, WHITE])
        for i in range(16):
            a = (i + .5)*pi/8
            self.strip(a, .35, 3.4, 9.37, 9.37, .52, .36, STONE)
            self.strip(a, 4.24, 5.8, 7.28, 7.28, .26, .23, WHITE)

        self.face(tuple(reversed(range(16))), STONE)

        # Smooth shaft with shadow lines cut into the foot and collar.
        self.profile(32, [
            (6.28, 5.8), (6.65, 5.8), (6.65, 5.25), (7.35, 5.25), (7.75, 4.25),
            (95.7, 3.8), (95.85, 4.03), (96.2, 4.03), (97.45, 4.65),
            (98.1, 5.6), (99.1, 6.65),
        ], [WHITE, WHITE, STONE, WHITE, WHITE, ROOF, WHITE, WHITE, WHITE, WHITE],
            smooth=(0, 2, 3, 4, 6, 7, 8, 9))
        # The collar overlaps the transition from the round core to the octagon.
        self.profile(8, [
            (98.92, 5.8), (98.92, 7.37), (99.27, 7.58), (99.58, 7.58), (99.58, 7.35),
            (100.38, 7.52), (100.55, 7.78), (101.0, 7.78),
            (102.68, 8.15), (102.88, 8.2), (105.0, 8.73), (105.2, 8.78),
            (107.65, 9.4), (107.94, 9.55),
        ], [WHITE, ROOF, WHITE, WHITE, STONE, WHITE, WHITE, GLASS, ROOF, RED, WHITE, GLASS, ROOF])
        for i in range(8):
            a = (i+.5)*pi/4
            self.strip(a, 100.74, 108.02, 7.94, 9.78, .48, .41, WHITE)
            # Mid-bay bars stop at the two edges of the opaque red belt.
            for z0, z1, r0, r1 in ((101., 102.7, 7.78, 8.15), (105.2, 107.7, 8.78, 9.4)):
                for fraction in (-.5, 0, .5):
                    offset = atan(fraction*tan(pi/8))
                    scale = cos(pi/8)/cos(offset)
                    self.strip(i*pi/4 + offset, z0, z1, r0*scale+.07,
                               r1*scale+.07, .105, .14, ROOF)

        self.profile(8, [
            (107.94, 9.55), (108.24, 10.3), (108.56, 10.45), (108.72, 10.32),
            (109.22, 10.45), (109.37, 10.45), (109.52, 9.85), (109.8, 5.12),
            (110.12, 5.12), (110.12, 4.28), (110.61, 4.28), (110.61, 4.6),
            (111.08, 4.6), (111.47, 3.65), (113.41, 1.65), (114.04, 1.5), (114.04, 1.14),
        ], [STONE, WHITE, ROOF, WHITE, ROOF, WHITE, ROOF, WHITE, WHITE, STONE,
            ROOF, WHITE, ROOF, WHITE, WHITE, WHITE])
        # Layered spire and recessed neck. The finial is intentionally not emissive.
        self.profile(12, [
            (113.98, 1.36), (114.58, 1.36), (114.7, 1.13), (115.53, 1.13),
            (115.87, 1.76), (116.34, 1.76), (116.57, 1.07), (117.13, .9),
            (117.66, .61), (118.12, .8), (118.86, .68), (119.41, .29), (120, .13),
        ], [WHITE, ROOF, GLASS, WHITE, WHITE, ROOF, WHITE, WHITE, WHITE, WHITE,
            WHITE, WHITE], smooth=(0, 2, 4, 6, 7, 8, 9, 10, 11), cap=True)

    def export(self):
        mesh = bpy.data.meshes.new("Busan Tower")
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        for mat in [
            material("Buff podium stone", (.45, .385, .31), .86),
            material("Warm white concrete", (.79, .77, .72), .78),
            material("Muted blue gray glass", (.044, .098, .152), .30),
            material("Muted red brown spandrel", (.33, .043, .029), .68),
            material("Pale gray roof", (.34, .375, .38), .66),
        ]:
            mesh.materials.append(mat)
        for poly, (finish, smooth) in zip(mesh.polygons, self.finishes):
            poly.material_index, poly.use_smooth = finish, smooth
        obj = bpy.data.objects.new("Observation tower", mesh)
        bpy.context.collection.objects.link(obj)
        mesh.calc_loop_triangles()
        assert len(mesh.loop_triangles) <= 2420
        bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                                  export_yup=True, export_apply=True, export_texcoords=False)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    tower = Tower()
    tower.build()
    tower.export()
