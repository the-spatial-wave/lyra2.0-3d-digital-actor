"""HAIR 6 (L4) — render finale dei capelli realtime (Cycles, alta risoluzione) affiancato alla foto di riferimento.

Viste: ritratto (inquadratura come references/moodboard/2LYRA.png), tre quarti, retro. File realtime non salvato.
Uso:
  blender.exe -b <file realtime> --python docs/scripts/HAIR_6_render_finale.py -- <prefisso>
Uscita: reports/lyra2/screens/<prefisso>_finale.png (+ una immagine per vista)
"""
import bpy, os, sys, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
REF = os.path.join(WS, r"references\moodboard\2LYRA.png")
TAG = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "HAIR_FINALE"
W, H = int(os.environ.get("FIN_W", "760")), int(os.environ.get("FIN_H", "1000"))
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
sc.render.engine = "CYCLES"; sc.cycles.samples = int(os.environ.get("FIN_SPP", "96")); sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.film_transparent = False
cd = bpy.data.cameras.new("FIN"); cam = bpy.data.objects.new("FIN", cd); sc.collection.objects.link(cam); sc.camera = cam
views = [("ritratto", 0, -0.13, 1.25, 60), ("tre_quarti", 35, -0.16, 1.35, 55), ("retro", 180, -0.28, 1.75, 50)]
tiles = []
for name, ang, tz, dist, lens in views:
    tgt = head + Vector((0, 0, tz)); a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0.02))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    p = os.path.join(SCR, f"{TAG}_{name}.png"); sc.render.filepath = p
    bpy.ops.render.render(write_still=True); print("RENDER", name)
    im = bpy.data.images.load(p); w, h = im.size
    a_ = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a_); tiles.append(a_.reshape(h, w, 4)); bpy.data.images.remove(im)

def fit(a, W, H):
    h, w = a.shape[:2]; s = min(W / w, H / h); nw, nh = int(w * s), int(h * s)
    yi = (np.arange(nh) / s).astype(int).clip(0, h - 1); xi = (np.arange(nw) / s).astype(int).clip(0, w - 1)
    out = np.ones((H, W, 4), np.float32) * np.array([0.1, 0.1, 0.1, 1], np.float32)
    oy, ox = (H - nh) // 2, (W - nw) // 2; out[oy:oy + nh, ox:ox + nw] = a[yi][:, xi]; out[..., 3] = 1
    return out
if os.path.exists(REF):
    im = bpy.data.images.load(REF); w, h = im.size
    a_ = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a_); tiles.insert(0, fit(a_.reshape(h, w, 4), W, H))
g = np.concatenate(tiles, 1); Hh, Ww = g.shape[:2]
im = bpy.data.images.new("fin", Ww, Hh); im.pixels.foreach_set(g.astype(np.float32).ravel())
out = os.path.join(SCR, f"{TAG}_finale.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("FINALE", out)
