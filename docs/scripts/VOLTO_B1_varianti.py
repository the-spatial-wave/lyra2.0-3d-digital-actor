"""VOLTO B1 — forma del viso verso i video, fatta in Blender con i morph DAZ originali.

- Legge i .dsf di Head Asymmetry (solo delta di vertici, nessuna formula sulle ossa).
- Verifica prima che ordine dei vertici e conversione di assi/scala siano corretti
  confrontando facs_bs_CheekPuffLeft.dsf con la shape key già importata da Diffeomorphic.
- Crea 3 varianti come shape keys di prova (TEST_Volto_*) e le trasferisce a ciglia,
  sopracciglia e lacrime; gli occhi seguono in modo rigido.
- Render Cycles (capelli nascosti) affiancati ai fotogrammi dei video.
- Non salva sopra la v05: salva solo blender/checkpoints/lyra2_MASTER_v05_test_volto.blend

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v05_neutro.blend \
      --python docs/scripts/VOLTO_B1_varianti.py
"""
import bpy, os, gzip, json, math
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
LIB = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Base\Morphs\Daz 3D"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
CKP = os.path.join(WS, r"blender\checkpoints\lyra2_MASTER_v05_test_volto.blend")
assert bpy.data.filepath.endswith("lyra2_MASTER_v05_neutro.blend"), bpy.data.filepath
if os.path.exists(CKP):
    raise SystemExit("Checkpoint già esistente: non sovrascrivo")

RIG = bpy.data.objects["Genesis 9"]
BODY = bpy.data.objects["Genesis 9 Mesh"]
N = len(BODY.data.vertices)

def dsf_delta(rel, shape_only=True):
    raw = open(os.path.join(LIB, rel), "rb").read()
    try:
        raw = gzip.decompress(raw)
    except OSError:
        pass
    m = json.loads(raw)["modifier_library"][0]
    if shape_only:  # i morph di forma non devono muovere ossa
        assert not m.get("formulas"), f"{rel}: ha formule (ossa)"
    d = np.zeros((N, 3), dtype=np.float32)
    for i, x, y, z in m["morph"]["deltas"]["values"]:
        d[int(i)] = (x, -z, y)          # DAZ Y-up (cm) -> Blender Z-up
    return d * 0.01                     # cm -> m (scala dell'importer 0.01)

def key_delta(name):
    kb = BODY.data.shape_keys.key_blocks
    a = np.empty(N * 3, dtype=np.float32); kb[name].data.foreach_get("co", a)
    b = np.empty(N * 3, dtype=np.float32); kb[0].data.foreach_get("co", b)
    return (a - b).reshape(-1, 3)

# 1. Verifica di ordine e assi
ref = dsf_delta(r"FACS\facs_bs_CheekPuffLeft.dsf", shape_only=False)  # solo per la verifica
got = key_delta("facs_bs_CheekPuffLeft")
err = float(np.abs(ref - got).max()) * 1000
print("VERIFICA CheekPuff: max delta", round(float(np.abs(ref).max()) * 1000, 2), "mm, errore", round(err, 4), "mm")
assert err < 0.05, "Ordine dei vertici o assi non corrispondono: mi fermo"

# 2. Morph di forma (valori DAZ attuali, salvati nella scena v05)
CUR = {"FaceHeart": -60, "FaceRound": -70, "CheekSize": -40}
VARIANTS = {
    "A_meta":     {"FaceHeart": -30, "FaceRound": -55, "CheekSize": -28},
    "B_proposta": {"FaceHeart":   0, "FaceRound": -40, "CheekSize": -15},
    "C_video":    {"FaceHeart":  15, "FaceRound": -25, "CheekSize":   0},
}
D = {k: sum(dsf_delta(fr"Head Asymmetry\head_bs_Asymmetry{k}{s}.dsf") for s in ("Left", "Right"))
     for k in CUR}

def variant_delta(v):
    return sum((VARIANTS[v][k] - CUR[k]) / 100.0 * D[k] for k in CUR)

# 3. Trasferimento alle mesh del volto
subs = {}
for o in bpy.data.objects:
    if o.type == "MESH":
        for m in o.modifiers:
            if m.type == "SUBSURF":
                subs[(o.name, m.name)] = m.show_viewport; m.show_viewport = False
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = True; o.hide_render = True
bpy.context.view_layer.update()

def basis_of(o):
    a = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
    o.data.shape_keys.key_blocks[0].data.foreach_get("co", a) if o.data.shape_keys else o.data.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)

nb = basis_of(BODY)
kd = KDTree(N)
for i, c in enumerate(nb):
    kd.insert(c, i)
kd.balance()
def nn_weights(pts, k=4):
    out = []
    for c in pts:
        h = kd.find_n(c, k)
        w = np.array([1 / max(x[2], 1e-5) for x in h]); out.append(([x[1] for x in h], w / w.sum()))
    return out

FOLLOW = ["G9 Eyebrows Card Style 12 Mesh", "Genesis 9 Eyelashes Mesh", "Genesis 9 Tear Mesh"]
RIGID = ["Genesis 9 Eyes Mesh"]
nnw = {n: nn_weights(basis_of(bpy.data.objects[n])) for n in FOLLOW + RIGID}

def add_key(o, name, delta):
    if not o.data.shape_keys:
        o.shape_key_add(name="Basis", from_mix=False)
    b = basis_of(o)
    kb = o.shape_key_add(name=name, from_mix=False)
    kb.data.foreach_set("co", (b + delta).ravel()); kb.value = 0.0

info = {}
for v in VARIANTS:
    dv = variant_delta(v)
    add_key(BODY, f"TEST_Volto_{v}", dv)
    info[v] = {"corpo_max_mm": round(float(np.linalg.norm(dv, axis=1).max()) * 1000, 2)}
    for n in FOLLOW:
        o = bpy.data.objects[n]
        d = np.array([(dv[idx] * w[:, None]).sum(0) for idx, w in nnw[n]], dtype=np.float32)
        add_key(o, f"TEST_Volto_{v}", d)
        info[v][n] = round(float(np.linalg.norm(d, axis=1).max()) * 1000, 2)
    for n in RIGID:  # ogni occhio si sposta in blocco (media dei vicini), senza deformarsi
        o = bpy.data.objects[n]; b = basis_of(o)
        d = np.array([(dv[idx] * w[:, None]).sum(0) for idx, w in nnw[n]], dtype=np.float32)
        out = np.zeros_like(d)
        for side in (b[:, 0] > 0, b[:, 0] <= 0):
            out[side] = d[side].mean(0)
        add_key(o, f"TEST_Volto_{v}", out)
        info[v][n] = round(float(np.linalg.norm(out, axis=1).max()) * 1000, 2)
print(json.dumps(info, indent=1))

def set_variant(v):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                if kb.name.startswith("TEST_Volto_"):
                    kb.value = 1.0 if kb.name == f"TEST_Volto_{v}" else 0.0
    bpy.context.view_layer.update()

# 4. Render Cycles (GPU se disponibile)
for (on, mn), val in subs.items():
    bpy.data.objects[on].modifiers[mn].show_viewport = val
sc = bpy.context.scene
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices:
        dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU non disponibile:", e)
sc.render.engine = "CYCLES"
sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 480, 600
sc.render.resolution_percentage = 100
sc.render.film_transparent = False

head = RIG.matrix_world @ RIG.data.bones["head"].head_local
target = head + Vector((0, -0.02, 0.075))
cd = bpy.data.cameras.new("B1Cam"); cd.lens = 85
cam = bpy.data.objects.new("B1Cam", cd); sc.collection.objects.link(cam); sc.camera = cam
def place(ang):
    a = math.radians(ang)
    cam.location = target + Vector((0.75 * math.sin(a), -0.75 * math.cos(a), 0.0))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

files = {}
for v in ["orig"] + list(VARIANTS):
    set_variant(v)
    for ang, tag in ((0, "front"), (35, "34")):
        place(ang)
        sc.render.filepath = os.path.join(SCR, f"B1_{v}_{tag}.png")
        bpy.ops.render.render(write_still=True)
        files[(v, tag)] = sc.render.filepath
        print("RENDER", v, tag)
set_variant("orig")

# 5. Mosaico: fotogramma del video + originale + 3 varianti
def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop                  # coordinate dall'alto
        a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
vid_front = load(os.path.join(FR, "video1_08.5s_E2_frontale_sorriso_sicuro.png"), (60, 110, 420, 560))
vid_34 = load(os.path.join(FR, "video1_24.5s_E1_tre_quarti.png"), (40, 60, 440, 560))
cols = ["orig"] + list(VARIANTS)
row_f = np.concatenate([vid_front] + [load(files[(v, "front")]) for v in cols], axis=1)
row_3 = np.concatenate([vid_34] + [load(files[(v, "34")]) for v in cols], axis=1)
g = np.concatenate([row_3, row_f], axis=0)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "B1_mosaico_volto.png")
im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)

# 6. Copia di prova (varianti a 0, capelli di nuovo visibili)
bpy.data.objects.remove(cam)
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = False; o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=CKP, copy=True)
with open(os.path.join(WS, r"reports\lyra2\B1_volto_varianti.json"), "w", encoding="utf-8") as f:
    json.dump({"verifica_errore_mm": round(err, 4), "attuale": CUR, "varianti": VARIANTS, "spostamenti_mm": info}, f, indent=1)
print("FATTO", CKP)
