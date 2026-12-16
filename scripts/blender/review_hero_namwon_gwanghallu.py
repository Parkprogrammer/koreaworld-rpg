"""Compare the packed pond elevation and Yoseongak rail. Pass -- baseline.glb for before."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
stem = "namwon-gwanghallu"
baseline = "--" in sys.argv
asset = (Path(sys.argv[sys.argv.index("--") + 1]).resolve() if baseline else
         root / "public/models/heroes" / f"{stem}.glb")
mode = "before" if baseline else "after"
output = root / "audit/regional-landmarks" / f"{stem}-wing-rail-{mode}"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset))
scene = bpy.context.scene
depsgraph = bpy.context.evaluated_depsgraph_get()


def cast(origin, direction, distance):
    hit, point, *_ = scene.ray_cast(depsgraph, Vector(origin), Vector(direction), distance=distance)
    return point if hit else None


ridges = [cast((x, 0, 15), (0, 0, -1), 6).z for x in (-7, 0, 7)]
assert all(abs(z-target) < .003 for z, target in zip(ridges, (11.996, 11.403, 11.996)))
pitch = (17.72 - 7.65)/15
shoulders = bands = 0
for i in range(15):
    x = 7.65 + pitch*i
    for side in (-1, 1):
        shoulders += cast((x + side*.061, -6, 2.985), (0, 1, 0), .23) is not None
    bands += cast((x, -6, 3.05), (0, 1, 0), .179) is not None
    assert cast((x + pitch/2, -6, 2.555), (0, 1, 0), .35) is None
print("Ridges, shoulder hits, band hits:", ridges, shoulders, bands)
assert (shoulders, bands) == ((0, 0) if baseline else (30, 15))
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 91
scene.world = bpy.data.worlds.new("Daylight")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.77, 0.82, 0.90, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
bpy.ops.object.light_add(type="SUN", rotation=(0.62, -0.48, -0.25))
bpy.context.object.data.energy = 1.65

views = (
    ("pond", (2, -47, 2.3), (4.5, 0, 5.6), 43, (1080, 480)),
    ("detail", (11.6, -10.6, 2.52), (10.8, -5.75, 2.75), 48, (960, 390)),
)
for label, eye, aim, lens, resolution in views:
    bpy.ops.object.camera_add(location=eye)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = resolution
    scene.render.filepath = f"{output}-{label}.jpg"
    bpy.ops.render.render(write_still=True)
