"""PELLE 2 — varianti di tono più chiaro (la v10 risultava troppo abbronzata sul Quest).
Cambia solo il colore dei nodi LYRA_Pelle_Tono, in memoria: la v10 non viene salvata.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v10_colore_capelli.blend \
      --python docs/scripts/PELLE_2_prove_chiare.py
"""
import bpy, os, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
assert bpy.data.filepath.endswith("lyra2_MASTER_v10_colore_capelli.blend"), bpy.data.filepath
TONES = {"0_v10_abbronzata": (0.88, 0.74, 0.58), "1_dorata_media": (0.94, 0.86, 0.74),
         "2_dorata_chiara": (0.97, 0.92, 0.84), "3_originale": None}

nodes = [bpy.data.materials[m].node_tree.nodes["LYRA_Pelle_Tono"]
         for m in ("Head", "Body", "Arms", "Legs", "Fingernails", "Toenails")]
def set_tone(t):
    for n in nodes:
        n.inputs["Factor"].default_value = 0.0 if t is None else 1.0
        if t: n.inputs[7].default_value = (*t, 1.0)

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
sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 420, 600
cd = bpy.data.cameras.new("PCam"); cd.lens = 55
cam = bpy.data.objects.new("PCam", cd); sc.collection.objects.link(cam); sc.camera = cam
tgt = head + Vector((0, 0, -0.03))
cam.location = tgt + Vector((0, -1.05, 0))
cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
files = []
for k, t in TONES.items():
    set_tone(t)
    sc.render.filepath = os.path.join(SCR, f"PELLE2_{k}.png"); bpy.ops.render.render(write_still=True)
    files.append(sc.render.filepath); print("RENDER", k)

def load(p, crop=None, size=(420, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
g = np.concatenate([load(os.path.join(FR, "video5_09.6s.png"), (0, 0, 480, 690))] + [load(f) for f in files], axis=1)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "PELLE2_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
