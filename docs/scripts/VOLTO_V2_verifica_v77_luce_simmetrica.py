import bpy, os, json, time
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2r"; TEX = os.path.join(WS, r"exports\glb\textures_v12_V2"); OLD = os.path.join(WS, r"exports\glb\textures_v11_L3b")
V77 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v77_sguardo_wip.blend"); assert bpy.data.filepath == V77
bpy.ops.wm.revert_mainfile(); rep = {"dirty_after_revert": bpy.data.is_dirty}
# 1. chiavi ciglia
lash = [o for o in bpy.data.objects if o.type == "MESH" and "ash" in o.name.lower()]
rep["lash_objects"] = {o.name: {"n_keys_incl_basis": len(o.data.shape_keys.key_blocks), "basis": o.data.shape_keys.key_blocks[0].name, "names": [k.name for k in o.data.shape_keys.key_blocks[1:]]} for o in lash if o.data.shape_keys}
# 2. valori delle chiavi
nz = []
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]:
            if abs(k.value) > 1e-6: nz.append((o.name, k.name, k.value))
rep["chiavi_non_zero"] = nz
# 3. materiali
mats = {}
for mn in ("Eye Left", "Head", "Eyebrows_Primary-1", "Eyebrows_Secondary-1", "Eyelashes Lower-1", "EyeMoisture Left-1"):
    mt = bpy.data.materials.get(mn)
    if not mt: mats[mn] = "MISSING"; continue
    mats[mn] = {"nodes": sorted(n.type for n in mt.node_tree.nodes), "images": [(n.image.name, n.image.filepath, bool(n.image.packed_file)) for n in mt.node_tree.nodes if n.type == "TEX_IMAGE" and n.image]}
rep["materiali"] = mats
rep["luci"] = {o.name: (o.data.type, o.data.energy, o.hide_render) for o in bpy.data.objects if o.type == "LIGHT"}
rep["render"] = {"samples": bpy.context.scene.cycles.samples, "camera": bpy.context.scene.camera.name if bpy.context.scene.camera else None, "res": (bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y)}
print("VERIFY " + json.dumps(rep))
# 4. luce simmetrica a 1/3 di potenza (solo in memoria), poi revert
sc = bpy.context.scene; sc.cycles.samples = 24; sc.cycles.use_denoising = True
def img(p): return bpy.data.images.load(p, check_existing=True)
SETS = {"orig": {"Eye Left": ("eyes_d", os.path.join(OLD, "eyes_d.jpg")), "Head": ("head_d", os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")), "Eyebrows_Primary-1": ("eyebrows_d", os.path.join(OLD, "eyebrows_d.png")), "Eyebrows_Secondary-1": ("eyebrows_d", os.path.join(OLD, "eyebrows_d.png")), "Eyelashes Lower-1": ("eyelashes_d", os.path.join(OLD, "eyelashes_d.png"))},
        "x122": {"Eye Left": ("eyes_d", os.path.join(TEX, "eyes_d_x122.png")), "Head": ("head_d", os.path.join(TEX, "head_d_v2.jpg")), "Eyebrows_Primary-1": ("eyebrows_d", os.path.join(TEX, "eyebrows_d_v2.png")), "Eyebrows_Secondary-1": ("eyebrows_d", os.path.join(TEX, "eyebrows_d_v2.png")), "Eyelashes Lower-1": ("eyelashes_d", os.path.join(TEX, "eyelashes_d_v2.png"))}}
def apply(setname):
    for mn, (match, path) in SETS[setname].items():
        for n in bpy.data.materials[mn].node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image and match in n.image.name: n.image = img(path)
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
t0 = time.time()
try:
    lights = [o for o in bpy.data.objects if o.type == "LIGHT"]
    for o in lights:
        o.hide_render = not o.name.startswith("V2_")
        if o.name.startswith("V2_"): o.data.energy = o.data.energy/3.0
    for s in ("orig", "x122"):
        apply(s); set_morphs({"LYRA_V1_C": 1.0}); sc.camera = bpy.data.objects["V2_cam_occhi"]; sc.render.resolution_x = 1000; sc.render.resolution_y = 440
        sc.render.filepath = os.path.join(OUT, f"occhi_{s}_luce_simmetrica.png"); bpy.ops.render.render(write_still=True); print(s, round(time.time()-t0), "s")
finally:
    bpy.ops.wm.revert_mainfile()
print("VERIFY DONE dirty", bpy.data.is_dirty)
