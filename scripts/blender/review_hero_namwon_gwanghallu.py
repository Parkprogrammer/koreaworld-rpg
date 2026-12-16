"""Compare the packed pond silhouette and main pond pole bases. Pass -- baseline.glb for before."""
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
output = root / "audit/regional-landmarks" / f"{stem}-pond-shoes-{mode}"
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
assert (shoulders, bands) == (30, 15)

pitch = 11.5 / 17
shoulders = bands = 0
for i in range(17):
    y = -5.75 + pitch*i
    assert cast((-8.028, y+pitch/2, 2.555), (1, 0, 0), .076) is None
    if i == 0:
        continue
    for side in (-1, 1):
        shoulders += cast((-8.24, y+side*.061, 2.985), (1, 0, 0), .23) is not None
    bands += cast((-8.24, y, 3.05), (1, 0, 0), .179) is not None
print("West shoulder and band hits:", shoulders, bands)
assert (shoulders, bands) == (32, 16)

pitch = 5.99 / 9
shoulders = bands = 0
for i in range(9):
    y = -5.75 + pitch*i
    assert cast((17.758, y+pitch/2, 2.555), (-1, 0, 0), .076) is None
    if i == 0:
        continue
    for side in (-1, 1):
        shoulders += cast((17.97, y+side*.061, 2.985), (-1, 0, 0), .23) is not None
    bands += cast((17.97, y, 3.05), (-1, 0, 0), .179) is not None
print("East shoulder and band hits:", shoulders, bands)
assert (shoulders, bands) == (16, 8)

# Probe each exposed edge immediately below and above the ledge.
for y in (-6.71, 1.27):
    for sign in (-1, 1):
        radii = []
        for z in (.11, .135, .145, .22, .48, .62):
            point = cast((18.40+sign*.44, y, z), (-sign, 0, 0), .44)
            radii.append(round(sign*(point.x-18.40), 4))
        print("Wing pole radii", y, sign, radii)
        assert abs(radii[1]-radii[2] - .040) < .005
        assert .085 < radii[-1] < .095

# Compare the two mouldings and the necks between them on the packed mesh.
for x, y in ((-9.16, -7.52), (9.16, -7.34)):
    for sign in (-1, 1):
        radii = []
        for z in (.070, .125, .165, .205, .33, .64, .75):
            hit = cast((x+sign*.4, y, z), (-sign, 0, 0), .4)
            radii.append(round(sign*(hit.x-x), 4))
        print("Pond shoe", x, sign, radii)
        low, waist, upper, neck, body, tip, shaft = radii
        if baseline:
            assert abs(low-waist) < .003 and upper < waist
        else:
            assert low > waist+.022 and upper > max(waist, neck)+.015
            assert body > neck and body > tip > shaft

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
    ("pond", (6, -53, 2.1), (4.6, 0, 5.8), 51, (1152, 540)),
    ("detail", (10.12, -9.32, .66), (9.16, -7.34, .38), 68, (800, 620)),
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
