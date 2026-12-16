"""Beolgyo Honggyo, historic section. Run with Blender -b -P ... -- --review."""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_goseong_geonbongsa_neungpagyo import (
    AUDIT, ROOT, clip, colors, faces, prism, strip, vertices,
)

ASSET = "boseong-beolgyo-honggyo"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
# Center, horizontal radius, exposed rise, left and right masonry limits.
BAYS = [(-8.15, 3.10, 3.23, -13.8, -4.35),
        (0, 3.63, 3.58, -4.35, 4.27),
        (8.52, 3.55, 3.36, 4.27, 13.8)]
STONE = (.34, .322, .29)
OCHRE = (.305, .215, .145)
JOINT = (.10, .087, .07)


def deck(x):
    return 4.38 - .0036 * x*x


def dragon(x, crown):
    # Faceted relief, facing the bed. All carving dimensions are estimates.
    def relief(outline, y, depth, color):
        prism([(x + u, crown - v) for u, v in outline], y-depth, y+depth, color)

    relief([(-.16,-.09),(.16,-.09),(.17,.23),(.11,.47),(-.11,.47),(-.17,.23)],
           0, .205, (.18,.142,.11))
    for side in (-1,1):
        def pair(points, y, depth, color):
            relief([(side*u,v) for u,v in points], y, depth, color)
        pair([(.09,.18),(.26,.05),(.23,.24),(.14,.33)], 0,.12,OCHRE)
        for face in (-1,1):
            pair([(.01,.18),(.19,.11),(.17,.21),(.06,.26)],face*.206,.035,OCHRE)
            pair([(.06,.26),(.1,.24),(.14,.27),(.11,.31),(.07,.30)],
                 face*.21,.022,JOINT)
    relief([(-.13,.33),(.13,.33),(.15,.405),(.09,.46),(-.09,.46),(-.15,.405)],
           0,.255,(.25,.185,.13))
    for side in (-1,1):
        u = .064*side
        relief([(u-.032,.39),(u,.37),(u+.032,.39),(u,.42)],0,.26,JOINT)


def bay(center, radius, rise, left, right):
    def arc(t, d):
        return center + (radius+d)*math.cos(t), (rise+d)*math.sin(t)

    angles = [math.pi*i/54 for i in range(55)]
    prism([arc(t,.02) for t in angles] + [arc(t,.41) for t in reversed(angles)],
          -1.97,1.97,JOINT)
    for i in range(27):
        ts = [angles[2*i]+.002, angles[2*i+1], angles[2*i+2]-.002]
        wedge = [arc(t,0) for t in ts] + [arc(t,.425) for t in reversed(ts)]
        for j in range(4):
            y = j-2
            prism(wedge,y+.006,y+.994,OCHRE,.26)
    dragon(center,rise)

    for side, end in [(-1,left),(1,right)]:
        curve = [arc(t,.407) for t in angles[:28]]
        profile = [(end,0)] + [(center+side*(x-center),z) for x,z in curve]
        profile += [(center,deck(center)-.12),(end,deck(end)-.12)]
        prism(profile,-1.96,1.96,JOINT)
        for row in range(13):
            low = .335*row
            course = clip(clip(profile,1,low+.007,1),1,low+.328,-1)
            if not course:
                continue
            for j in range(6):
                a = j*1.18 - .53*(row%2)
                block = clip(clip(course,0,center+side*(a+.009),side),
                             0,center+side*(a+1.171),-side)
                if len(block) >= 3:
                    tint = tuple(c*min(1,.47+.105*row) for c in STONE)
                    for y in (-1.99,1.95):
                        prism(block,y,y+.04,tint,.16)


# Photo 02 shows independent cross joints on either side of the narrow strip.
# Estimated offsets drift along the run. All three courses end at the abutments.
PAVING = ((-1.94, -.19, -.16), (-.18, .18, 0), (.19, 1.94, .12))


def joint(i, offset):
    shift = offset * (1 + .35 * math.sin(.73*i)) if 0 < i < 48 else 0
    return -13.8 + .575*i + shift


def roadway():
    def slab(a,b,low,high):
        return strip(a,b,lambda x: deck(x)+low,lambda x: deck(x)+high)

    # The concealed bed follows the curb segments, independent of slab seams.
    for i in range(16):
        a = -13.8 + 1.725*i
        prism(slab(a, a+1.725, -.26, -.035), -2.17, 2.17, STONE)
    for i in range(48):
        for y0, y1, offset in PAVING:
            a, b = joint(i, offset), joint(i+1, offset)
            prism(slab(a+.006, b-.006, -.11, 0), y0, y1, STONE, .11)
    for side in (-1,1):
        for i in range(16):
            a = -13.8 + 1.725*i
            prism(slab(a+.006,a+1.719,-.29,.055),
                  *sorted((side*1.93,side*2.25)),STONE,.15)
        for i in range(-8,9):
            x = (1.63 if i < 0 else 1.704)*i
            bottom = next((h - deck(x) for c, _, h, *_ in BAYS if abs(c-x) < .01), -.59)
            prism(slab(x-.165,x+.165,bottom,-.26),
                  *sorted((side*1.88,side*2.22)),STONE,.20)


def export():
    for params in BAYS:
        bay(*params)
    roadway()
    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    tint = mesh.color_attributes.new(name="StoneColor", type="FLOAT_COLOR", domain="CORNER")
    for polygon, color in zip(mesh.polygons, colors):
        for loop in polygon.loop_indices:
            tint.data[loop].color = color
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "StoneColor"
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True,
                             use_selection=True)


def review(baseline=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    mesh, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
    for axis, size in enumerate((27.6,4.5,4.435)):
        values = [p[axis] for p in points]
        assert abs(max(values)-min(values)-size) < .002
        assert abs(min(values) + (size/2 if axis != 2 else 0)) < .002
    depsgraph = bpy.context.evaluated_depsgraph_get()

    def ray(origin, direction):
        hit, loc, *_ = scene.ray_cast(depsgraph,origin,direction)
        return loc if hit else None

    for x,r,h,left,right in BAYS:
        for side in (-1,1):
            assert ray((x+side*(r-.04),-4,.22),(0,1,0)) is None
            assert ray((x+side*(r+.04),-4,.22),(0,1,0)) is not None
            assert abs(ray((x,side*.72,0),(0,0,1)).z-h) < .005
        assert abs(ray((x,0,0),(0,0,1)).z-h+.47) < .005
    print("Verified bounds, three unequal openings, soffits and three crown pendants")
    if not baseline:
        for i in range(1, 48):
            for _, _, offset in PAVING:
                x = joint(i, offset)
                for y0, y1, lane in PAVING:
                    hit = ray((x, (y0+y1)/2, 5), (0, 0, -1))
                    depth = deck(x) - hit.z
                    if lane == offset:
                        assert .032 < depth < .041, (i, lane, depth)
                    else:
                        assert abs(depth) < .003, (i, lane, depth)
        print("Verified 141 staggered joints and adjacent slab surfaces")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.55, .58, .64, 1)
    background.inputs["Strength"].default_value = .65
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 460
    scene.render.image_settings.file_format = "JPEG"
    bpy.ops.object.light_add(type="SUN", rotation=(.58, -.46, -.30))
    bpy.context.object.data.energy = 2.2
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    views = (
        ("elevation", (0, -40, 4), (0, 0, 2.2), 30),
        ("approach", (-23, -25, 11), (0, 0, 2.2), 28),
        ("crown", (2, -6, .1), (0, 0, 3.33), 2.75),
        ("paving", (-6, -1.1, 7.4), (0, 0, 4.35), 6.8),
    )
    for name, location, target, scale in views:
        if baseline:
            if name != "paving":
                continue
            name = "paving-before"
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{name}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    if "--baseline" in sys.argv or "--review-only" in sys.argv:
        review(baseline="--baseline" in sys.argv)
    else:
        export()
        if "--review" in sys.argv:
            review()
