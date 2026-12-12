"""SLICE fase B — cuoce 12 forme (6 ARKit + 6 visemi Oculus) in shape keys
su tutte le mesh del volto, poi rimuove (SOLO nella copia slice) driver,
shape keys FACS/JCM originali e pose dei bone (drv).

Metodo: per ogni forma si imposta la proprietà FACS sul rig, si valuta il
depsgraph (ossa facciali + shape keys + driver) con Subdivision spento, e si
salva la differenza (posa − neutro) come nuova shape key sopra il Basis.

Uso:
  blender.exe -b --enable-autoexec blender/realtime/lyra2_REALTIME_v00_slice.blend \
      --python docs/scripts/SLICE_B_cottura_forme.py
"""
import bpy, os, json
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v00c_slice_forme.blend")
assert bpy.data.filepath.endswith("lyra2_REALTIME_v00_slice.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("Output già esistente: non sovrascrivo")

RIG = bpy.data.objects["Genesis 9"]
# nome glTF -> {proprietà del rig: valore}
SHAPES = {
    "jawOpen":         {"facs_bs_JawOpen": 1.0},
    "eyeBlinkLeft":    {"facs_bs_EyeBlinkLeft": 1.0},
    "eyeBlinkRight":   {"facs_bs_EyeBlinkRight": 1.0},
    "mouthSmileLeft":  {"facs_bs_MouthSmileLeft": 1.0},
    "mouthSmileRight": {"facs_bs_MouthSmileRight": 1.0},
    "browInnerUp":     {"facs_ctrl_BrowInnerUp": 1.0},
    "viseme_sil":      {},
    "viseme_aa":       {"facs_ctrl_vAA": 1.0},
    "viseme_E":        {"facs_ctrl_vEH": 1.0},
    "viseme_I":        {"facs_ctrl_vIY": 1.0},
    "viseme_O":        {"facs_ctrl_vOW": 1.0},
    "viseme_U":        {"facs_ctrl_vUW": 1.0},
}
EPS = 1e-5  # 0,01 mm: sotto questa soglia la mesh non viene toccata

meshes = [o for o in bpy.data.objects if o.type == "MESH"]

# 1. Subdivision spento (non applicato) su tutte le mesh
for o in meshes:
    for m in o.modifiers:
        if m.type == "SUBSURF":
            m.show_viewport = False
            m.show_render = False

def eval_coords(o):
    dg = bpy.context.evaluated_depsgraph_get()
    oe = o.evaluated_get(dg)
    me = oe.to_mesh()
    a = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", a)
    oe.to_mesh_clear()
    return a.reshape(-1, 3)

def refresh():
    RIG.update_tag()
    bpy.context.view_layer.update()

base_props = {k: RIG[k] for k in RIG.keys() if k.startswith("facs_")}
refresh()
neutral = {o.name: eval_coords(o) for o in meshes}
basis = {}
for o in meshes:
    a = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
    o.data.vertices.foreach_get("co", a)
    basis[o.name] = a.reshape(-1, 3)
    assert len(basis[o.name]) == len(neutral[o.name]), o.name

deltas = {}
log = {}
for sname, props in SHAPES.items():
    for k, v in props.items():
        assert k in RIG.keys(), k
        RIG[k] = v
    refresh()
    log[sname] = {}
    for o in meshes:
        d = eval_coords(o) - neutral[o.name]
        mx = float(np.abs(d).max())
        if mx > EPS or sname == "viseme_sil":
            deltas.setdefault(o.name, {})[sname] = d
            log[sname][o.name] = round(mx * 1000, 2)  # mm
    for k in props:
        RIG[k] = base_props[k]
    refresh()

# 2. Rimozione driver (rig + shape keys) e reset della posa
if RIG.animation_data:
    for d in list(RIG.animation_data.drivers):
        RIG.animation_data.drivers.remove(d)
for pb in RIG.pose.bones:
    pb.location = (0, 0, 0)
    pb.rotation_quaternion = (1, 0, 0, 0)
    pb.rotation_euler = (0, 0, 0)
    pb.scale = (1, 1, 1)

removed = {}
for o in meshes:
    sk = o.data.shape_keys
    if sk:
        if sk.animation_data:
            for d in list(sk.animation_data.drivers):
                sk.animation_data.drivers.remove(d)
        removed[o.name] = len(sk.key_blocks) - 1
        o.shape_key_clear()

# 2b. Sopracciglia Card: non hanno morph propri e per le forme "solo shape key"
# (es. browInnerUp) non si muovono. Copio il delta del corpo: media pesata
# (inverso della distanza) dei 4 vertici del corpo più vicini.
from mathutils.kdtree import KDTree
BROW, BODY = "G9 Eyebrows Card Style 12 Mesh", "Genesis 9 Mesh"
nb = neutral[BODY]
kd = KDTree(len(nb))
for i, c in enumerate(nb):
    kd.insert(c, i)
kd.balance()
nn = []
for c in neutral[BROW]:
    hits = kd.find_n(c, 4)
    w = np.array([1.0 / max(h[2], 1e-5) for h in hits]); w /= w.sum()
    nn.append(([h[1] for h in hits], w))
for sname in SHAPES:
    if sname not in deltas.get(BODY, {}):
        continue
    db = deltas[BODY][sname]
    d = np.array([(db[idx] * w[:, None]).sum(0) for idx, w in nn], dtype=np.float32)
    if float(np.abs(d).max()) > EPS or sname == "viseme_sil":
        deltas.setdefault(BROW, {})[sname] = d
        log[sname][BROW + " (trasferito)"] = round(float(np.abs(d).max()) * 1000, 2)

# 3. Nuove shape keys cotte (Basis = mesh originale)
for oname, dd in deltas.items():
    o = bpy.data.objects[oname]
    o.shape_key_add(name="Basis", from_mix=False)
    for sname in SHAPES:
        if sname not in dd:
            continue
        kb = o.shape_key_add(name=sname, from_mix=False)
        kb.slider_min, kb.slider_max = 0.0, 1.0
        kb.data.foreach_set("co", (basis[oname] + dd[sname]).ravel())
        kb.value = 0.0

refresh()
# 4. Controllo: nuovo neutro uguale al vecchio neutro?
drift_basis = {o.name: round(float(np.abs(eval_coords(o) - basis[o.name]).max()) * 1000, 3) for o in meshes}
drift = {o.name: round(float(np.abs(eval_coords(o) - neutral[o.name]).max()) * 1000, 3) for o in meshes}

bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
rep = {"max_delta_mm": log, "shape_keys_rimosse": removed, "drift_neutro_mm": drift, "drift_vs_basis_mm": drift_basis,
       "shape_keys_nuove": {o: list(d.keys()) for o, d in deltas.items()}}
p = os.path.join(WS, r"reports\lyra2\slice_B_cottura.json")
with open(p, "w", encoding="utf-8") as f:
    json.dump(rep, f, indent=1, ensure_ascii=False)
print("SALVATO", OUT)
print(json.dumps(rep, indent=1))
