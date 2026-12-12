"""FRONTE 2 — MASTER v09: fronte più bassa di 16 mm (scelta dell'utente 2026-11-23) + prove di colore.

Parte dalla v08 (non la modifica) e salva blender/master/lyra2_MASTER_v09_fronte.blend con:
- shape key LYRA_FronteBassa su corpo e sopracciglia Card (stesso metodo di FRONTE_1_prove.py:
  sopra la linea delle sopracciglia la calotta scende fino a 16 mm, rampa morbida di 45 mm), valore 1, bloccata;
- capelli: ogni ciocca spostata in giù come la pelle sotto la sua radice (posizioni scritte nella
  copia dei capelli del file di lavoro; l'asset in Documents\\Lyra_Assets resta invariato).
Dopo il salvataggio, SOLO render (non salvati) di 3 rampe "pesca-rosa, biondo più in basso".

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v08_pelle_capelli.blend \
      --python docs/scripts/FRONTE_2_master_v09.py
"""
import bpy, os, math, json
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\master\lyra2_MASTER_v09_fronte.blend")
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
D, RAMP = 0.016, 0.045
assert bpy.data.filepath.endswith("lyra2_MASTER_v08_pelle_capelli.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("v09 esiste già: non sovrascrivo")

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
Bb = basis(body)
zb = float(basis(brow)[:, 2].max()) + 0.003
def smooth(x):
    t = np.clip(x, 0, 1); return t * t * (3 - 2 * t)
inhead = (Bb[:, 2] > zb) & (np.abs(Bb[:, 0]) < 0.14) & (np.abs(Bb[:, 1] - head.y) < 0.16)
S = np.where(inhead, smooth((Bb[:, 2] - zb) / RAMP), 0.0)
kd = KDTree(len(Bb))
for i, c in enumerate(Bb): kd.insert(c, i)
kd.balance()
def follow(pts):
    out = np.zeros(len(pts))
    for j, c in enumerate(pts):
        h = kd.find_n(c, 4); w = np.array([1 / max(x[2], 1e-5) for x in h]); w /= w.sum()
        out[j] = (S[[x[1] for x in h]] * w).sum()
    return out

def add_key(o, s):
    if not o.data.shape_keys: o.shape_key_add(name="Basis", from_mix=False)
    b = basis(o); d = np.zeros_like(b); d[:, 2] = -s * D
    kb = o.shape_key_add(name="LYRA_FronteBassa", from_mix=False)
    kb.data.foreach_set("co", (b + d).astype(np.float32).ravel())
    kb.value = 1.0
    if hasattr(kb, "lock_shape"): kb.lock_shape = True
add_key(body, S)
sb = follow(basis(brow))
if sb.max() > 1e-4: add_key(brow, sb)

cv = hair.data; N = len(cv.points)
P0 = np.empty(N * 3, np.float32); cv.attributes["position"].data.foreach_get("vector", P0); P0 = P0.reshape(-1, 3)
off = np.empty(len(cv.curves) + 1, np.int32); cv.curve_offset_data.foreach_get("value", off)
roots = off[:-1]; seg = np.repeat(np.arange(len(roots)), np.diff(off))
Mhb = np.linalg.inv(np.array(body.matrix_world)) @ np.array(hair.matrix_world)
Sroot = follow(P0[roots] @ Mhb[:3, :3].T + Mhb[:3, 3])
dir_h = np.linalg.inv(Mhb)[:3, :3] @ np.array([0, 0, -1.0])
P = P0 + (Sroot[seg][:, None] * D) * dir_h[None, :]
cv.attributes["position"].data.foreach_set("vector", P.astype(np.float32).ravel())
cv.update_tag(); bpy.context.view_layer.update()
info = {"fronte_mm": D * 1000, "vertici_corpo": int((S > 0).sum()), "sopracciglia_max_mm": round(float(sb.max() * D * 1000), 2),
        "ciocche": len(roots), "spostamento_capelli_medio_mm": round(float(Sroot.mean() * D * 1000), 2)}
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("SALVATO", OUT, json.dumps(info))

# ---- Prove di colore (solo render) ----
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
RAMPS = {
    "0_corallo_v08": None,
    "1_pesca_rosa":  [(0.0, "E8907E"), (0.55, "EEA090"), (0.80, "F2C6AC"), (0.96, "F4DDBE")],
    "2_rosa_pesca":  [(0.0, "E2848A"), (0.55, "EC9CA0"), (0.80, "F2C8B4"), (0.96, "F5DFC2")],
    "3_corallo_pesca": [(0.0, "EE8C70"), (0.55, "F09C86"), (0.82, "F3C6A8"), (0.96, "F4DCB8")],
}
hm = bpy.data.materials["Lyra_Rosa_PunteBionde"]
ramps = [n for n in hm.node_tree.nodes if n.bl_idname == "ShaderNodeValToRGB"]
orig = [[(e.position, tuple(e.color)) for e in r.color_ramp.elements] for r in ramps]
def set_ramp(k):
    for r, o in zip(ramps, orig):
        els = r.color_ramp.elements
        while len(els) > 1: els.remove(els[-1])
        stops = o if RAMPS[k] is None else [(p, (*lin(h), 1.0)) for p, h in RAMPS[k]] + [(1.0, (*lin(RAMPS[k][-1][1]), 0.0))]
        els[0].position, els[0].color = stops[0]
        for p, c in stops[1:]:
            e = els.new(p); e.color = c

sc = bpy.context.scene
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 420, 600
cd = bpy.data.cameras.new("CCam"); cam = bpy.data.objects.new("CCam", cd)
sc.collection.objects.link(cam); sc.camera = cam
ld = bpy.data.lights.new("TmpBack", "AREA"); ld.energy = 80; ld.size = 1.0
lb = bpy.data.objects.new("TmpBack", ld); sc.collection.objects.link(lb)
lb.location = head + Vector((0, 1.4, 0.6)); lb.rotation_euler = (head - lb.location).to_track_quat("-Z", "Y").to_euler()
def shot(path, ang, tgt, dist, lens):
    a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
files = {}
for k in RAMPS:
    set_ramp(k)
    files[(k, "f")] = os.path.join(SCR, f"V09COL_{k}_fronte.png"); shot(files[(k, "f")], 0, head + Vector((0, 0, -0.03)), 1.05, 55)
    files[(k, "s")] = os.path.join(SCR, f"V09COL_{k}_spalle.png"); shot(files[(k, "s")], 180, head + Vector((0, 0, -0.2)), 1.6, 50)
    print("RENDER", k)
def load(p, crop=None, size=(420, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
K = list(RAMPS)
ref_f = load(os.path.join(FR, "video5_09.6s.png"), (0, 0, 480, 690))
ref_s = load(os.path.join(FR, "video5_05.4s.png"), (90, 60, 390, 490))
row_f = np.concatenate([ref_f] + [load(files[(k, "f")]) for k in K], axis=1)
row_s = np.concatenate([ref_s] + [load(files[(k, "s")]) for k in K], axis=1)
g = np.concatenate([row_s, row_f], axis=0); H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "V09COL_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
with open(os.path.join(WS, r"reports\lyra2\V09_fronte.json"), "w", encoding="utf-8") as fh:
    json.dump(info, fh, indent=1)
print("MOSAICO", out)
