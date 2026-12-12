"""V34-A: v81 -> copia tecnica v82 con le chiavi d'identita' integrate nella Basis.
Uso: blender -b --factory-startup blender/realtime/lyra2_REALTIME_v81_luce.blend --python docs/scripts/V34_A_bake_v82.py
"""
import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
V82 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v82_export_v34.blend")
assert bpy.data.filepath.endswith("lyra2_REALTIME_v81_luce.blend") and not os.path.exists(V82)
BAKE = ("LYRA_V1_C", "LYRA_V2_sopracciglia_2mm", "LYRA_V3_labbra")
DROP = ("LYRA_V1_A", "LYRA_V1_B", "LYRA_V2_sopracciglia_1mm")
BASE = {k: 1.0 for k in BAKE}
REC = {
 "neutro": {}, "blink": {"eyeBlink": 1}, "wink_L": {"eyeBlinkLeft": 1}, "PP": {"viseme_PP": 1}, "FF": {"viseme_FF": 1},
 "aa": {"viseme_aa": 1}, "E": {"viseme_E": 1}, "I": {"viseme_I": 1}, "O": {"viseme_O": 1}, "U": {"viseme_U": 1}, "jawOpen": {"jawOpen": 1},
 "sorriso_D": dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05, LYRA_V3_sorriso_angoli=0.65),
 "sorriso_E": dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.65, mouthDimple=0.2, mouthPress=0.1, jawOpen=0.08, LYRA_V3_sorriso_angoli=0.65),
}
def arr(k, n):
    a = np.empty(n*3, np.float64); f = np.empty(n*3, np.float32); k.data.foreach_get("co", f); a[:] = f; return a.reshape(-1, 3)
def wt(name, w):
    b = name[:-4] if name.endswith("Left") else (name[:-5] if name.endswith("Right") else name)
    return w.get(name, w.get(b, 0.0))
def mix(K, w):
    B = K["Basis"]; out = B.copy()
    for nm, a in K.items():
        if nm != "Basis":
            v = wt(nm, w)
            if v: out += v * (a - B)
    return out
rep = {"meshes": {}}
for o in bpy.data.objects:
    if o.type != "MESH" or not o.data.shape_keys: continue
    kb = o.data.shape_keys.key_blocks; names = [k.name for k in kb]
    if not any(n in names for n in BAKE + DROP): continue
    assert all(k.relative_key.name == "Basis" and not k.vertex_group for k in kb) and kb[0].name == "Basis"
    n = len(o.data.vertices); K = {k.name: arr(k, n) for k in kb}
    me = o.data; CN = None
    if me.has_custom_normals:  # le normali personalizzate dipendono dalla geometria: si salvano e si riapplicano identiche
        CN = np.empty(len(me.loops)*3, np.float32); me.corner_normals.foreach_get("vector", CN); CN = CN.reshape(-1, 3)
    pre = {r: mix(K, dict(BASE, **w)) for r, w in REC.items()}
    B0 = K["Basis"]; D = sum((K[b] - B0 for b in BAKE if b in K), np.zeros_like(B0))
    for k in kb:
        if k.name in BAKE or k.name in DROP: continue
        k.data.foreach_set("co", (K[k.name] + D).astype(np.float32).ravel())
    o.data.vertices.foreach_set("co", (B0 + D).astype(np.float32).ravel())
    if CN is not None:
        # normali "libere" (FLOAT_VECTOR sui corner, Blender 5): esatte e indipendenti dalla geometria.
        # La codifica INT16_2D originale e' relativa allo spazio delle normali automatiche: spostando i vertici
        # le normali ruotano e l'exporter divide piu' vertici (capelli 110.754 -> 120.217 nella prima prova).
        me.attributes.remove(me.attributes["custom_normal"])
        me.attributes.new("custom_normal", "FLOAT_VECTOR", "CORNER").data.foreach_set("vector", CN.ravel()); me.update()
        CN2 = np.empty(len(me.loops)*3, np.float32); me.corner_normals.foreach_get("vector", CN2); cn_err = float(np.abs(CN2.reshape(-1, 3) - CN).max())
    else: cn_err = None
    for nm in BAKE + DROP:
        if nm in o.data.shape_keys.key_blocks: o.shape_key_remove(o.data.shape_keys.key_blocks[nm])
    kb = o.data.shape_keys.key_blocks; K2 = {k.name: arr(k, n) for k in kb}
    B2 = K2["Basis"]
    dd = max((float(np.abs((K2[x] - B2) - (K[x] - B0)).max()) for x in K2 if x != "Basis"), default=0.0)
    post = {r: mix(K2, w) for r, w in REC.items()}
    rec_err = {r: round(float(np.abs(post[r] - pre[r]).max()) * 1000, 6) for r in REC}
    rep["meshes"][o.name] = {"baked": [b for b in BAKE if b in K], "dropped": [d for d in DROP if d in K], "keys_before": len(K), "keys_after": len(kb),
        "basis_shift_max_mm": round(float(np.linalg.norm(D, axis=1).max()) * 1000, 3), "moved_verts": int((np.linalg.norm(D, axis=1) > 1e-7).sum()),
        "rel_delta_err_max_mm": round(dd * 1000, 6), "recipe_err_mm": rec_err, "keys_left_LYRA": [k.name for k in kb if k.name.startswith("LYRA")], "custom_normals_maxerr": cn_err}
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
bpy.ops.wm.save_as_mainfile(filepath=V82, copy=False)
rep["v82"] = V82
json.dump(rep, open(os.path.join(WS, r"reports\lyra2\V34_A_bake_v82.json"), "w"), indent=1)
print("BAKE OK", json.dumps(rep, indent=1))
