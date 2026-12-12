"""CAPELLI 2 — prove per abbassare l'attaccatura (v08 in memoria, non salvata).

Metodo: rotazione in avanti dei capelli attorno a un perno sulla nuca (la fronte scende,
la nuca quasi non si muove), poi ogni ciocca viene traslata rigidamente perché la sua radice
torni sullo scalpo (punto più vicino della mesh della testa, valutata).
Varianti: 0°, 4°, 8°. Misura dell'attaccatura al centro della fronte. Render fronte e 3/4.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v08_pelle_capelli.blend \
      --python docs/scripts/CAPELLI_2_attaccatura_prove.py
"""
import bpy, os, math, json
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
assert bpy.data.filepath.endswith("lyra2_MASTER_v08_pelle_capelli.blend"), bpy.data.filepath
ANGLES = [0, 4, 8]

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
hair = [o for o in bpy.data.objects if o.type == "CURVES"][0]
body = bpy.data.objects["Genesis 9 Mesh"]
dg = bpy.context.evaluated_depsgraph_get()
be = body.evaluated_get(dg)
bvh = BVHTree.FromObject(be, dg)            # coordinate locali del corpo
Mb, Mbi = body.matrix_world, body.matrix_world.inverted()

cv = hair.data
N = len(cv.points)
P0 = np.empty(N * 3, np.float32); cv.attributes["position"].data.foreach_get("vector", P0); P0 = P0.reshape(-1, 3)
off = np.empty(len(cv.curves) + 1, np.int32); cv.curve_offset_data.foreach_get("value", off)
roots = off[:-1]
Mh = np.array(hair.matrix_world); Mhi = np.linalg.inv(Mh)
def to_world(P): return P @ Mh[:3, :3].T + Mh[:3, 3]
def to_local(P): return P @ Mhi[:3, :3].T + Mhi[:3, 3]
W0 = to_world(P0)

head = RIG.matrix_world @ RIG.data.bones["head"].head_local
top = float(W0[:, 2].max())
pivot = np.array([head.x, float(W0[roots, 1].max()) - 0.02, top - 0.06])   # nuca, sotto la sommità
print("perno", pivot.round(3), "ciocche", len(roots), "punti", N)

seg = np.repeat(np.arange(len(roots)), np.diff(off))
def variant(deg):
    t = math.radians(deg)
    R = np.array([[1, 0, 0], [0, math.cos(t), -math.sin(t)], [0, math.sin(t), math.cos(t)]])
    W = (W0 - pivot) @ R.T + pivot
    # radici di nuovo sullo scalpo
    d = np.zeros((len(roots), 3))
    for i, r in enumerate(roots):
        q = Mbi @ Vector(W[r]); hit = bvh.find_nearest(q)
        if hit[0] is not None:
            d[i] = np.array(Mb @ hit[0]) - W[r]
    W = W + d[seg]
    return W, float(np.linalg.norm(d, axis=1).mean() * 1000)

def hairline(W):
    r = W[roots]
    front = r[(np.abs(r[:, 0] - head.x) < 0.02) & (r[:, 1] < head.y - 0.05)]
    return float(front[:, 2].min()) if len(front) else float("nan")

try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 480, 600
face = head + Vector((0, -0.02, 0.06))
cd = bpy.data.cameras.new("ACam"); cd.lens = 70
cam = bpy.data.objects.new("ACam", cd); sc.collection.objects.link(cam); sc.camera = cam
def shot(path, ang):
    a = math.radians(ang)
    cam.location = face + Vector((1.0 * math.sin(a), -1.0 * math.cos(a), 0))
    cam.rotation_euler = (face - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

rep = {}; files = []
base_line = hairline(W0)
for deg in ANGLES:
    W, snap = variant(deg)
    cv.attributes["position"].data.foreach_set("vector", to_local(W).astype(np.float32).ravel())
    cv.update_tag(); bpy.context.view_layer.update()
    hl = hairline(W)
    rep[deg] = {"attaccatura_z_m": round(hl, 4), "abbassata_mm": round((base_line - hl) * 1000, 1), "correzione_radici_media_mm": round(snap, 2)}
    for ang, tag in ((0, "fronte"), (35, "tq")):
        f = os.path.join(SCR, f"ATT_{deg:02d}gradi_{tag}.png"); shot(f, ang); files.append((deg, tag, f))
    print("RENDER", deg, rep[deg])

def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
ref = load(os.path.join(FR, "video5_09.6s.png"), (0, 0, 480, 600))
row_f = np.concatenate([ref] + [load(f) for d, t, f in files if t == "fronte"], axis=1)
row_t = np.concatenate([np.zeros_like(ref)] + [load(f) for d, t, f in files if t == "tq"], axis=1)
g = np.concatenate([row_t, row_f], axis=0); H, Wd = g.shape[:2]
im = bpy.data.images.new("m", Wd, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "ATT_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
with open(os.path.join(WS, r"reports\lyra2\ATT_attaccatura.json"), "w", encoding="utf-8") as fh:
    json.dump(rep, fh, indent=1)
print("MOSAICO", out)
