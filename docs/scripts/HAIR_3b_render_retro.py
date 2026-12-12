"""HAIR 3b (L4) — render di controllo del RETRO delle hair cards (spalle e scapole, da dietro a 3/4),
per trovare ciocche che escono dal gruppo. File realtime non salvato.

Uso:
  blender.exe -b <file realtime> --python docs/scripts/HAIR_3b_render_retro.py -- <prefisso>
Uscita: reports/lyra2/screens/<prefisso>_retro.png (3 viste affiancate: 3/4 dx, spalle, 3/4 sx)
"""
import bpy, os, sys, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
TAG = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "HAIRCARDS"
sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 420, 600
cd = bpy.data.cameras.new("HB"); cam = bpy.data.objects.new("HB", cd); sc.collection.objects.link(cam); sc.camera = cam
# posa di prova: testa e collo girati come nel viewer con "Sguardo e testa" (rotazione attorno all'asse dell'osso)
YAW = float(os.environ.get("HAIR_POSE_YAW", "0"))
if YAW:
    for bn, f in (("head", 0.5), ("neck2", 0.25), ("neck1", 0.25)):
        pb = RIG.pose.bones[bn]; pb.rotation_mode = "XYZ"; pb.rotation_euler = (0, math.radians(YAW * f), 0)
    bpy.context.view_layer.update()
tiles = []
for ang in [int(a) for a in os.environ.get("HAIR_ANG", "145,180,215").split(",")]:
    tgt = head + Vector((0, 0, -0.25)); a = math.radians(ang); cd.lens = 50
    cam.location = tgt + Vector((1.3 * math.sin(a), -1.3 * math.cos(a), float(os.environ.get("HAIR_CAM_DZ", "0.1"))))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    p = os.path.join(SCR, f"{TAG}_retro_{ang}.png"); sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(p); w, h = im.size
    a_ = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a_); tiles.append(a_.reshape(h, w, 4)); bpy.data.images.remove(im)
g = np.concatenate(tiles, 1); H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, f"{TAG}_retro.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("RETRO", out)
