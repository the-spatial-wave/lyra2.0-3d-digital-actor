"""HAIR 3 (L4) — render di controllo delle hair cards (file realtime, non salvato) + mosaico
con i render del MASTER v10 (stesse inquadrature).

Uso:
  blender.exe -b <file realtime con le card> --python docs/scripts/HAIR_3_render.py -- <prefisso>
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
cd = bpy.data.cameras.new("HC"); cam = bpy.data.objects.new("HC", cd); sc.collection.objects.link(cam); sc.camera = cam
files = []
for ang, name, tz, dist, lens in ((0, "fronte", -0.03, 1.05, 55), (35, "tre_quarti", -0.03, 1.05, 55), (180, "spalle", -0.2, 1.6, 50)):
    tgt = head + Vector((0, 0, tz)); a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(SCR, f"{TAG}_{name}.png"); bpy.ops.render.render(write_still=True)
    files.append((name, sc.render.filepath)); print("RENDER", name)

def load(p, size=(420, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4); yi = (np.arange(size[1]) * h / size[1]).astype(int); xi = (np.arange(size[0]) * w / size[0]).astype(int)
    return a[yi][:, xi]
ref = {"fronte": "V10_fronte.png", "tre_quarti": "V10_tre_quarti.png", "spalle": "V10_spalle.png"}
top = np.concatenate([load(os.path.join(SCR, ref[n])) for n, _ in files], axis=1)
bot = np.concatenate([load(f) for _, f in files], axis=1)
g = np.concatenate([bot, top], axis=0); H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, f"{TAG}_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
