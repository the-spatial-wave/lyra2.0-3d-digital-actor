"""CAPELLI 3 — abbassare l'attaccatura facendo scivolare le radici frontali sullo scalpo.

Per ogni ciocca: peso w (1 sull'attaccatura di fronte/tempie, 0 dalla sommità in giù verso
la nuca), poi la radice scende lungo la superficie della testa di w × D in 5 passi (direzione
"giù" proiettata sul piano tangente, con riaggancio alla superficie a ogni passo).
La ciocca intera segue la radice (traslazione rigida), così la forma della piega resta.
Varianti: D = 0, 15, 25 mm. Copia in memoria: la v08 non viene salvata.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v08_pelle_capelli.blend \
      --python docs/scripts/CAPELLI_3_attaccatura_scivola.py
"""
import bpy, os, math, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
assert bpy.data.filepath.endswith("lyra2_MASTER_v08_pelle_capelli.blend"), bpy.data.filepath
DISTS = [0, 15, 25]   # mm

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
hair = [o for o in bpy.data.objects if o.type == "CURVES"][0]
body = bpy.data.objects["Genesis 9 Mesh"]
dg = bpy.context.evaluated_depsgraph_get()
bvh = BVHTree.FromObject(body.evaluated_get(dg), dg)
Mb, Mbi = body.matrix_world, body.matrix_world.inverted()
Nb = Mb.to_3x3().normalized()

cv = hair.data; N = len(cv.points)
P0 = np.empty(N * 3, np.float32); cv.attributes["position"].data.foreach_get("vector", P0); P0 = P0.reshape(-1, 3)
off = np.empty(len(cv.curves) + 1, np.int32); cv.curve_offset_data.foreach_get("value", off)
roots = off[:-1]; seg = np.repeat(np.arange(len(roots)), np.diff(off))
Mh = np.array(hair.matrix_world); Mhi = np.linalg.inv(Mh)
W0 = P0 @ Mh[:3, :3].T + Mh[:3, 3]
R0 = W0[roots].astype(np.float64)

head = np.array(RIG.matrix_world @ RIG.data.bones["head"].head_local)
c = head + np.array([0, 0.0, 0.09])                  # centro approssimato del cranio
u = R0 - c; u /= np.linalg.norm(u, axis=1)[:, None]
fwd = -u[:, 1]                                      # 1 = davanti (G9 guarda verso -Y)
def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
w = smooth(fwd, 0.05, 0.75) * (1 - smooth(u[:, 2], 0.85, 0.98))   # fronte e tempie, non la sommità
print("ciocche", len(roots), "con peso > 0,5:", int((w > 0.5).sum()))

def slide(Dm):
    R = R0.copy()
    for _ in range(5):
        for i in np.nonzero(w > 1e-3)[0]:
            q = Mbi @ Vector(R[i]); loc, nrm, _, _ = bvh.find_nearest(q)
            n = np.array(Nb @ nrm); n /= np.linalg.norm(n)
            down = np.array([0, 0, -1.0]) - n * (-n[2]); down /= max(np.linalg.norm(down), 1e-6)
            R[i] = np.array(Mb @ loc) + down * (w[i] * Dm / 5)
        # riaggancio finale alla superficie
    for i in np.nonzero(w > 1e-3)[0]:
        q = Mbi @ Vector(R[i]); R[i] = np.array(Mb @ bvh.find_nearest(q)[0])
    return W0 + (R - R0)[seg]

def hairline(W):
    r = W[roots]
    f = r[(np.abs(r[:, 0] - head[0]) < 0.02) & (r[:, 1] < head[1] - 0.05)]
    return float(f[:, 2].min())

try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 480, 600
face = Vector(head) + Vector((0, -0.02, 0.06))
cd = bpy.data.cameras.new("SCam"); cd.lens = 70
cam = bpy.data.objects.new("SCam", cd); sc.collection.objects.link(cam); sc.camera = cam
def shot(path, ang):
    a = math.radians(ang)
    cam.location = face + Vector((1.0 * math.sin(a), -1.0 * math.cos(a), 0))
    cam.rotation_euler = (face - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

base = hairline(W0); rep = {}; files = []
for D in DISTS:
    W = slide(D / 1000.0) if D else W0
    cv.attributes["position"].data.foreach_set("vector", (W @ Mhi[:3, :3].T + Mhi[:3, 3]).astype(np.float32).ravel())
    cv.update_tag(); bpy.context.view_layer.update()
    rep[D] = {"attaccatura_abbassata_mm": round((base - hairline(W)) * 1000, 1)}
    for ang, tag in ((0, "fronte"), (35, "tq")):
        f = os.path.join(SCR, f"SCIV_{D:02d}mm_{tag}.png"); shot(f, ang); files.append((D, tag, f))
    print("RENDER", D, rep[D])

def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); ww, h = im.size
    a = np.empty(ww * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, ww, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, w2 = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * w2 / size[0]).astype(int)
    return a[yi][:, xi]
ref = load(os.path.join(FR, "video5_09.6s.png"), (0, 0, 480, 600))
row_f = np.concatenate([ref] + [load(f) for d, t, f in files if t == "fronte"], axis=1)
row_t = np.concatenate([np.zeros_like(ref)] + [load(f) for d, t, f in files if t == "tq"], axis=1)
g = np.concatenate([row_t, row_f], axis=0); H, Wd = g.shape[:2]
im = bpy.data.images.new("m", Wd, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "SCIV_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
with open(os.path.join(WS, r"reports\lyra2\SCIV_attaccatura.json"), "w", encoding="utf-8") as fh:
    json.dump(rep, fh, indent=1)
print("MOSAICO", out)
