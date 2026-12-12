"""SLICE fase B2 — render Workbench di controllo delle forme cotte (sola lettura:
il file non viene salvato). Output: reports/lyra2/screens/SLICE_B_<forma>.png"""
import bpy, os
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SHOTS = ["neutro", "jawOpen", "eyeBlinkLeft", "mouthSmileLeft", "browInnerUp",
         "viseme_aa", "viseme_O", "viseme_U"]
sc = bpy.context.scene
rig = bpy.data.objects["Genesis 9"]
head = rig.matrix_world @ rig.data.bones["head"].head_local
target = head + Vector((0, 0, 0.09))

cam_data = bpy.data.cameras.new("SliceCam")
cam_data.lens = 85
cam = bpy.data.objects.new("SliceCam", cam_data)
sc.collection.objects.link(cam)
# Genesis 9 guarda verso -Y in Blender
cam.location = target + Vector((0.12, -0.75, 0.02))
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.camera = cam

sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"
sc.display.shading.color_type = "MATERIAL"
sc.render.resolution_x = sc.render.resolution_y = 600
sc.render.film_transparent = False

meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.data.shape_keys]
for s in SHOTS:
    for o in meshes:
        for kb in o.data.shape_keys.key_blocks[1:]:
            kb.value = 1.0 if kb.name == s else 0.0
    sc.render.filepath = os.path.join(WS, r"reports\lyra2\screens", f"SLICE_B_{s}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDER", s)
