"""V35B (06/12 variante senza soft heart, richiesta utente): come V35-A2 ma SENZA integrare LYRA_V1_C e LYRA_V2_sopracciglia_2mm (volto e sopracciglia come visti in v78 con le chiavi a 0); le chiavi V1/V2 vengono tolte nella copia.
Basata su V35-A2: v78 -> copia tecnica v83 per il GLB v35 = volto v78 (V1 C + occhi/sopracciglia V2), pelle V4, denti V3, LABBRA v78.
- Materiali: Head -> head_d_v35 / head_r_v35 (V35_A1 candidato B: pelle V4, labbra di v78 con il solo tono globale della pelle V4),
  normal testa 1,15 (V4); Body/Arms/Legs/Fingernails/Toenails -> mappe V4 esistenti; Mouth/Teeth -> mouth_d_v3 / mouth_r_v3 (Non-Color).
- Geometria: integrazione nella Basis di LYRA_V1_C e LYRA_V2_sopracciglia_2mm (come V34_A, SENZA LYRA_V3_labbra);
  nessun LYRA_V3_sorriso_angoli (non esiste in v78). v78 su disco non viene modificato.
Uso: blender -b --factory-startup blender/realtime/lyra2_REALTIME_v78_sguardo_x128.blend --python docs/scripts/V35_A2_build_v83.py -- <cartella candidati V35_A1>
"""
import bpy, os, sys, json, shutil, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; CAND = sys.argv[-1]
V83 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v84_v35b_da_v78_senza_softheart.blend")
T35 = os.path.join(WS, r"exports\glb\textures_v16_V35"); T4 = os.path.join(WS, r"exports\glb\textures_v14_V4"); T3 = os.path.join(WS, r"exports\glb\textures_v13_V3")
assert bpy.data.filepath.endswith("lyra2_REALTIME_v78_sguardo_x128.blend") and not os.path.exists(V83) and os.path.exists(os.path.join(T35, "head_d_v35.jpg"))
bpy.ops.wm.save_as_mainfile(filepath=V83, copy=False); assert bpy.data.filepath == V83
rep = {"v83": V83}
# ---- texture testa v35 (candidato B) ----
# texture testa: riuso di textures_v16_V35 (stessa Basis non integrata usata per le maschere)
def img(path, cs):
    im = bpy.data.images.load(path, check_existing=True); im.colorspace_settings.name = cs; return im
def tex_nodes(mat):
    return {l.to_socket.name: n for n in bpy.data.materials[mat].node_tree.nodes if n.type == "TEX_IMAGE" and n.image for l in n.outputs[0].links}
ASSIGN = {
 "Head": (os.path.join(T35, "head_d_v35.jpg"), os.path.join(T35, "head_r_v35.jpg")),
 "Body": (os.path.join(T4, "body_d_v4.jpg"), os.path.join(T4, "body_r_v4.jpg")),
 "Arms": (os.path.join(T4, "arms_d_v4.jpg"), os.path.join(T4, "arms_r_v4.jpg")),
 "Legs": (os.path.join(T4, "legs_d_v4.jpg"), os.path.join(T4, "legs_r_v4.jpg")),
 "Fingernails": (os.path.join(T4, "fingernails_d_v4.jpg"), None),
 "Toenails": (os.path.join(T4, "fingernails_d_v4.jpg"), None),
 "Mouth": (os.path.join(T3, "mouth_d_v3.jpg"), os.path.join(T3, "mouth_r_v3.jpg")),
 "Teeth": (os.path.join(T3, "mouth_d_v3.jpg"), os.path.join(T3, "mouth_r_v3.jpg")),
}
for mat, (d, r) in ASSIGN.items():
    tn = tex_nodes(mat); tn["Base Color"].image = img(d, "sRGB")
    if r: tn["Roughness"].image = img(r, "Non-Color")
[n for n in bpy.data.materials["Head"].node_tree.nodes if n.type == "NORMAL_MAP"][0].inputs["Strength"].default_value = 1.15
# ---- integrazione delle chiavi d'identita' (logica di V34_A_bake_v82.py) ----
BAKE = ()
DROP = ("LYRA_V1_A", "LYRA_V1_B", "LYRA_V1_C", "LYRA_V2_sopracciglia_1mm", "LYRA_V2_sopracciglia_2mm")
BASE = {k: 1.0 for k in BAKE}
REC = {
 "neutro": {}, "blink": {"eyeBlink": 1}, "wink_L": {"eyeBlinkLeft": 1}, "PP": {"viseme_PP": 1}, "FF": {"viseme_FF": 1},
 "aa": {"viseme_aa": 1}, "E": {"viseme_E": 1}, "I": {"viseme_I": 1}, "O": {"viseme_O": 1}, "U": {"viseme_U": 1}, "jawOpen": {"jawOpen": 1},
 "sorriso_D": dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05),
 "sorriso_E": dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.65, mouthDimple=0.2, mouthPress=0.1, jawOpen=0.08),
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
rep["meshes"] = {}
for o in bpy.data.objects:
    if o.type != "MESH" or not o.data.shape_keys: continue
    kb = o.data.shape_keys.key_blocks; names = [k.name for k in kb]
    if not any(n in names for n in BAKE + DROP): continue
    assert all(k.relative_key.name == "Basis" and not k.vertex_group for k in kb) and kb[0].name == "Basis"
    n = len(o.data.vertices); K = {k.name: arr(k, n) for k in kb}
    me = o.data; CN = None
    if me.has_custom_normals:
        CN = np.empty(len(me.loops)*3, np.float32); me.corner_normals.foreach_get("vector", CN); CN = CN.reshape(-1, 3)
    pre = {r: mix(K, dict(BASE, **w)) for r, w in REC.items()}
    B0 = K["Basis"]; D = sum((K[b] - B0 for b in BAKE if b in K), np.zeros_like(B0))
    for k in kb:
        if k.name in BAKE or k.name in DROP: continue
        k.data.foreach_set("co", (K[k.name] + D).astype(np.float32).ravel())
    o.data.vertices.foreach_set("co", (B0 + D).astype(np.float32).ravel())
    if CN is not None:   # normali libere FLOAT_VECTOR (come V34_A: evita la divisione dei vertici dei capelli)
        me.attributes.remove(me.attributes["custom_normal"])
        me.attributes.new("custom_normal", "FLOAT_VECTOR", "CORNER").data.foreach_set("vector", CN.ravel()); me.update()
        CN2 = np.empty(len(me.loops)*3, np.float32); me.corner_normals.foreach_get("vector", CN2); cn_err = float(np.abs(CN2.reshape(-1, 3) - CN).max())
    else: cn_err = None
    for nm in BAKE + DROP:
        if nm in o.data.shape_keys.key_blocks: o.shape_key_remove(o.data.shape_keys.key_blocks[nm])
    kb = o.data.shape_keys.key_blocks; K2 = {k.name: arr(k, n) for k in kb}; B2 = K2["Basis"]
    dd = max((float(np.abs((K2[x] - B2) - (K[x] - B0)).max()) for x in K2 if x != "Basis"), default=0.0)
    post = {r: mix(K2, w) for r, w in REC.items()}
    rep["meshes"][o.name] = {"baked": [b for b in BAKE if b in K], "dropped": [d for d in DROP if d in K], "keys_before": len(K), "keys_after": len(kb),
        "basis_shift_max_mm": round(float(np.linalg.norm(D, axis=1).max()) * 1000, 3), "moved_verts": int((np.linalg.norm(D, axis=1) > 1e-7).sum()),
        "rel_delta_err_max_mm": round(dd * 1000, 6), "recipe_err_mm": {r: round(float(np.abs(post[r] - pre[r]).max()) * 1000, 6) for r in REC},
        "keys_left_LYRA": [k.name for k in kb if k.name.startswith("LYRA")], "custom_normals_maxerr": cn_err}
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
bpy.ops.wm.save_as_mainfile(filepath=V83, copy=False)
bpy.ops.wm.revert_mainfile()
rep["materiali_dopo_revert"] = {m: {n.image.name: n.image.colorspace_settings.name for n in bpy.data.materials[m].node_tree.nodes if n.type == "TEX_IMAGE" and n.image} for m in ASSIGN}
rep["normal_testa"] = round(float([n for n in bpy.data.materials["Head"].node_tree.nodes if n.type == "NORMAL_MAP"][0].inputs["Strength"].default_value), 3)
rep["dirty"] = bpy.data.is_dirty
json.dump(rep, open(os.path.join(WS, r"reports\lyra2\V35B_build_v84.json"), "w"), indent=1)
print("V35B OK", json.dumps(rep))
