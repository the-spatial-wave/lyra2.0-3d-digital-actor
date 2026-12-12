"""FRONTE 1 — "fronte più bassa": la calotta sopra le sopracciglia scende di D mm.

Shape key sul corpo: per i vertici sopra la linea delle sopracciglia (z_b = punto più alto
della Card sopracciglia + 3 mm) lo spostamento verticale è -D × s(z), con s che sale in modo
morbido da 0 (z_b) a 1 (z_b + 45 mm) e resta 1 fino alla sommità: la fronte si accorcia di D,
il resto del cranio scende in blocco. Sotto z_b nulla cambia (occhi, sopracciglia, orecchie).
Le altre mesh del volto seguono (vertici vicini); ogni ciocca di capelli si sposta in blocco
come la pelle sotto la sua radice. Varianti in memoria: D = 0, 8, 12, 16 mm. v08 non salvata.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v08_pelle_capelli.blend \
      --python docs/scripts/FRONTE_1_prove.py
"""
import bpy, os, math, json
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
assert bpy.data.filepath.endswith("lyra2_MASTER_v08_pelle_capelli.blend"), bpy.data.filepath
DS = [0, 8, 12, 16]
RAMP = 0.045

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
body = bpy.data.objects["Genesis 9 Mesh"]
brow = bpy.data.objects["G9 Eyebrows Card Style 12 Mesh"]
hair = [o for o in bpy.data.objects if o.type == "CURVES"][0]
head = RIG.matrix_world @ RIG.data.bones["head"].head_local

def basis(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32)
    if o.data.shape_keys: o.data.shape_keys.key_blocks[0].data.foreach_get("co", a)
    else: o.data.vertices.foreach_get("co", a)
    return a.reshape(-1, 3).astype(np.float64)
# tutte le mesh sono figlie del rig con trasformazione identica: lavoro in coordinate locali
assert all(np.allclose(np.array(o.matrix_world), np.array(body.matrix_world)) for o in (brow,))
Bb = basis(body)
zb = float(basis(brow)[:, 2].max()) + 0.003
print("linea sopracciglia z_b =", round(zb, 4), "testa z =", round(head.z, 4))

def smooth(x):
    t = np.clip(x, 0, 1); return t * t * (3 - 2 * t)
inhead = (Bb[:, 2] > zb) & (np.abs(Bb[:, 0]) < 0.14) & (np.abs(Bb[:, 1] - head.y) < 0.16)
S = np.where(inhead, smooth((Bb[:, 2] - zb) / RAMP), 0.0)
print("vertici del cranio coinvolti:", int((S > 0).sum()))

kd = KDTree(len(Bb))
for i, c in enumerate(Bb): kd.insert(c, i)
kd.balance()
def follow(pts):
    out = np.zeros(len(pts))
    for j, c in enumerate(pts):
        h = kd.find_n(c, 4); w = np.array([1 / max(x[2], 1e-5) for x in h]); w /= w.sum()
        out[j] = (S[[x[1] for x in h]] * w).sum()
    return out
others = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == RIG and o != body
          and o.name in ("G9 Eyebrows Card Style 12 Mesh", "Genesis 9 Eyelashes Mesh", "Genesis 9 Tear Mesh", "Genesis 9 Eyes Mesh")]
Sothers = {o.name: follow(basis(o)) for o in others}

keys = {}
def add_key(o, s):
    if not o.data.shape_keys: o.shape_key_add(name="Basis", from_mix=False)
    b = basis(o); kb = o.shape_key_add(name="TEST_Fronte", from_mix=False)
    d = np.zeros_like(b); d[:, 2] = -s
    kb.data.foreach_set("co", (b + d).astype(np.float32).ravel()); kb.value = 0.0
    keys[o.name] = kb
add_key(body, S)
for o in others:
    if Sothers[o.name].max() > 1e-4: add_key(o, Sothers[o.name])
print("shape key su:", list(keys))

# capelli: ogni ciocca segue la pelle sotto la radice
cv = hair.data; N = len(cv.points)
P0 = np.empty(N * 3, np.float32); cv.attributes["position"].data.foreach_get("vector", P0); P0 = P0.reshape(-1, 3)
off = np.empty(len(cv.curves) + 1, np.int32); cv.curve_offset_data.foreach_get("value", off)
roots = off[:-1]; seg = np.repeat(np.arange(len(roots)), np.diff(off))
Mh = np.array(hair.matrix_world); Mb = np.array(body.matrix_world)
Mhb = np.linalg.inv(Mb) @ Mh                      # capelli -> spazio del corpo
Rb = P0[roots] @ Mhb[:3, :3].T + Mhb[:3, 3]
Sroot = follow(Rb)
dir_h = np.linalg.inv(Mhb)[:3, :3] @ np.array([0, 0, -1.0])   # "giù" nello spazio dei capelli
print("ciocche spostate (>50%):", int((Sroot > 0.5).sum()), "/", len(roots))

def set_D(D):
    for kb in keys.values(): kb.value = D / 1000.0   # la shape key vale 1 m: valore = D in metri
    P = P0 + (Sroot[seg][:, None] * (D / 1000.0)) * dir_h[None, :]
    cv.attributes["position"].data.foreach_set("vector", P.astype(np.float32).ravel())
    cv.update_tag(); bpy.context.view_layer.update()
for kb in keys.values():
    kb.slider_min, kb.slider_max = 0.0, 1.0

try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 480, 600
face = head + Vector((0, -0.02, 0.05))
cd = bpy.data.cameras.new("FCam"); cd.lens = 70
cam = bpy.data.objects.new("FCam", cd); sc.collection.objects.link(cam); sc.camera = cam
def shot(path, ang):
    a = math.radians(ang)
    cam.location = face + Vector((1.0 * math.sin(a), -1.0 * math.cos(a), 0))
    cam.rotation_euler = (face - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
files = []
for D in DS:
    set_D(D)
    for ang, tag in ((0, "fronte"), (90, "profilo")):
        f = os.path.join(SCR, f"FRONTE_{D:02d}mm_{tag}.png"); shot(f, ang); files.append((D, tag, f))
    print("RENDER", D)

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
row_p = np.concatenate([np.zeros_like(ref)] + [load(f) for d, t, f in files if t == "profilo"], axis=1)
g = np.concatenate([row_p, row_f], axis=0); H, Wd = g.shape[:2]
im = bpy.data.images.new("m", Wd, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "FRONTE_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
