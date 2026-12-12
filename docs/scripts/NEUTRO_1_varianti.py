"""NEUTRO fase 1-2 — diagnosi del sorriso nel neutro + 4 varianti correttive.

Lavora sulla v04 aperta in background; NON salva sopra la v04: salva solo la copia
di prova blender/checkpoints/lyra2_MASTER_v04_test_neutro.blend (varianti a 0).
Render Workbench in reports/lyra2/screens/NEUTRO_*.png + mosaici.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v04.blend \
      --python docs/scripts/NEUTRO_1_varianti.py
"""
import bpy, os, json, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
CKP = os.path.join(WS, r"blender\checkpoints\lyra2_MASTER_v04_test_neutro.blend")
assert bpy.data.filepath.endswith("lyra2_MASTER_v04.blend"), bpy.data.filepath
if os.path.exists(CKP):
    raise SystemExit("Checkpoint già esistente: non sovrascrivo")

RIG = bpy.data.objects["Genesis 9"]
sc = bpy.context.scene

# Capelli esclusi dalla valutazione e dal render (solo in questa sessione)
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = True
        o.hide_render = True
# Subdivision a 1 per il render (come in viewport)
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == RIG]

def coords(o):
    dg = bpy.context.evaluated_depsgraph_get()
    oe = o.evaluated_get(dg)
    me = oe.to_mesh()
    a = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", a)
    oe.to_mesh_clear()
    return a.reshape(-1, 3)

def with_subsurf(on):
    for o in meshes:
        for m in o.modifiers:
            if m.type == "SUBSURF":
                m.show_viewport = on

def refresh():
    RIG.update_tag(); bpy.context.view_layer.update()

def set_props(d):
    for k, v in d.items():
        RIG[k] = v
    refresh()

base = {k: RIG[k] for k in RIG.keys() if k.startswith("facs_")}
def reset():
    set_props(base)

# --- Delta reali (ossa + shape keys), senza Subdivision ---
with_subsurf(False)
reset()
neutral = {o.name: coords(o) for o in meshes}
def delta(props):
    set_props(props)
    d = {o.name: coords(o) - neutral[o.name] for o in meshes}
    reset()
    return d
d_smile = delta({"facs_ctrl_MouthSmile": 1.0})
d_cheek = delta({"facs_ctrl_CheekSquint": 1.0})
d_eyesq = delta({"facs_ctrl_EyesSquint": 1.0})

BODY = "Genesis 9 Mesh"
ds = np.linalg.norm(d_smile[BODY], axis=1)
nb = neutral[BODY]
# angoli della bocca = vertice più spostato dal sorriso su ciascun lato
iL = int(np.argmax(np.where(nb[:, 0] > 0, ds, 0)))
iR = int(np.argmax(np.where(nb[:, 0] < 0, ds, 0)))
# centro labbra: vertice sulla linea mediana (|x|<1 mm) più vicino in altezza agli angoli e più avanti
zc = (nb[iL, 2] + nb[iR, 2]) / 2
mid = np.where(np.abs(nb[:, 0]) < 0.001)[0]
mid = mid[np.abs(nb[mid, 2] - zc) < 0.01]
iC = int(mid[np.argmin(nb[mid, 1])])  # -Y = davanti
def corner_height(co):
    return float(((co[iL, 2] + co[iR, 2]) / 2 - co[iC, 2]) * 1000)

VARIANTS = {
    "orig": {},
    "A": {"smile": 0.20},
    "B": {"smile": 0.35},
    "C": {"smile": 0.50},
    "D": {"smile": 0.35, "cheek": 0.15},
}
SRC = {"smile": d_smile, "cheek": d_cheek, "eyesq": d_eyesq}

def variant_delta(v, oname):
    out = np.zeros_like(neutral[oname])
    for k, w in VARIANTS[v].items():
        out -= w * SRC[k][oname]
    return out

# Shape key di prova per ogni variante (valore 0), solo dove serve
for o in meshes:
    if not o.data.shape_keys:
        continue
    kb0 = o.data.shape_keys.key_blocks[0]
    basis = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
    kb0.data.foreach_get("co", basis); basis = basis.reshape(-1, 3)
    for v in VARIANTS:
        if v == "orig":
            continue
        dv = variant_delta(v, o.name)
        if np.abs(dv).max() < 1e-5:
            continue
        kb = o.shape_key_add(name=f"TEST_NeutralFix_{v}", from_mix=False)
        kb.slider_min = 0.0
        kb.data.foreach_set("co", (basis + dv).ravel())
        kb.value = 0.0

def set_variant(v):
    for o in meshes:
        if o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                if kb.name.startswith("TEST_NeutralFix_"):
                    kb.value = 1.0 if kb.name == f"TEST_NeutralFix_{v}" else 0.0
    refresh()

# --- Misure ---
meas = {}
for v in VARIANTS:
    set_variant(v)
    co = coords(bpy.data.objects[BODY])
    meas[v] = {"angoli_vs_centro_mm": round(corner_height(co), 2),
               "spostamento_max_mm": round(float(np.linalg.norm(co - nb, axis=1).max()) * 1000, 2)}
set_variant("orig")

# --- Render Workbench ---
with_subsurf(True)
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
mouth = RIG.matrix_world @ Vector(nb[iC])
target = mouth + Vector((0, 0, 0.045))
cam_data = bpy.data.cameras.new("NeutroCam"); cam_data.lens = 100
cam = bpy.data.objects.new("NeutroCam", cam_data); sc.collection.objects.link(cam)
sc.camera = cam
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"
sc.display.shading.color_type = "TEXTURE"
sc.display.shading.show_cavity = True
sc.render.resolution_x = 480; sc.render.resolution_y = 560
sc.render.film_transparent = False

def place(angle_deg):
    a = math.radians(angle_deg); r = 0.62
    cam.location = target + Vector((r * math.sin(a), -r * math.cos(a), 0.0))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

def shot(name):
    sc.render.filepath = os.path.join(SCR, f"NEUTRO_{name}.png")
    bpy.ops.render.render(write_still=True)
    return sc.render.filepath

EXPR = {"smile": {"facs_ctrl_MouthSmile": 1.0}, "jaw": {"facs_bs_JawOpen": 0.6}, "visO": {"facs_ctrl_vOW": 1.0}}
files = {}
for v in VARIANTS:
    set_variant(v)
    for ang, tag in ((0, "front"), (35, "34")):
        place(ang); files[(v, tag)] = shot(f"{v}_{tag}")
    place(0)
    for e, props in EXPR.items():
        set_props(props); files[(v, e)] = shot(f"{v}_{e}"); reset()
set_variant("orig")

# --- Mosaici (numpy, senza PIL) ---
def load(p):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(a)
    bpy.data.images.remove(im); return a.reshape(h, w, 4)
def mosaic(rows, out):
    grid = [np.concatenate([load(files[k]) for k in row], axis=1) for row in rows]
    g = np.concatenate(grid[::-1], axis=0)  # pixel Blender: dal basso
    h, w, _ = g.shape
    im = bpy.data.images.new("m", w, h); im.pixels.foreach_set(g.ravel())
    im.filepath_raw = out; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)
V = list(VARIANTS)
mosaic([[(v, "front") for v in V], [(v, "34") for v in V]], os.path.join(SCR, "NEUTRO_mosaico_neutro.png"))
mosaic([[(v, e) for v in V] for e in EXPR], os.path.join(SCR, "NEUTRO_mosaico_espressioni.png"))

# --- Copia di prova (varianti a 0, capelli di nuovo visibili) ---
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = False; o.hide_render = False
bpy.data.objects.remove(cam)
bpy.ops.wm.save_as_mainfile(filepath=CKP, copy=True)

rep = {"vertici": {"angolo_sx": iL, "angolo_dx": iR, "centro": iC}, "misure": meas,
       "smile_delta_max_mm": round(float(ds.max()) * 1000, 2)}
with open(os.path.join(WS, r"reports\lyra2\NEUTRO_varianti.json"), "w", encoding="utf-8") as f:
    json.dump(rep, f, indent=1)
print("FATTO", CKP)
print(json.dumps(rep, indent=1))
