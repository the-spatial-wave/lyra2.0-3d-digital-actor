import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"; TEX = os.path.join(WS, r"exports\glb\textures_v12_V2")
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v77_sguardo_wip.blend")
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, folder):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(folder, name + ".png"); im.filepath_raw = p; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im); return p
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dB = np.linalg.norm(co(kb["eyeBlinkLeft"])-P0, axis=1) + np.linalg.norm(co(kb["eyeBlinkRight"])-P0, axis=1)
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885]); de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1))
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
front = P0[:,1] < -0.05
up = np.where((dB > 0.006) & (de > 0.0129) & (de < 0.0136) & (P0[:,2] > 1.5885) & front)[0]
upL = [v for v in up if P0[v,0] > 0]
uv = np.array([vuv[v] for v in upL if v in vuv]); rep = {"n_up": len(up), "n_upL": len(upL)}
rep["uv_islands"] = [[round(float(a),3), round(float(b),3)] for a, b in uv]
rep["z_mm"] = [round(float(P0[v,2]*1000),1) for v in upL]; rep["y_mm"] = [round(float(P0[v,1]*1000),1) for v in upL]
# crop around the main island of the left eye margin
H0 = load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")); H2 = load(os.path.join(TEX, "head_d_v2.jpg")); HH, HW = H0.shape[:2]
for name, sel in (("isola_principale", uv[uv[:,1] < 0.8]), ("isola_striscia", uv[uv[:,1] >= 0.8])):
    if len(sel) == 0: continue
    x0, x1 = int(sel[:,0].min()*HW)-120, int(sel[:,0].max()*HW)+120; y0, y1 = int((1-sel[:,1].max())*HH)-120, int((1-sel[:,1].min())*HH)+120
    x0, y0 = max(0, x0), max(0, y0); c0 = H0[y0:y1, x0:x1]; c2 = H2[y0:y1, x0:x1]
    both = np.concatenate([c0, np.ones((c0.shape[0], 8, 4)), c2], 1); both = np.repeat(np.repeat(both, 2, 0), 2, 1)
    save("grid_diag_" + name, both, os.path.join(SCR, "v2")); rep[name] = [x0, y0, x1, y1]
# render blink 1 with ORIGINAL head texture only
sc = bpy.context.scene; sc.cycles.samples = 24
def img(p): return bpy.data.images.load(p, check_existing=True)
def set_head(p):
    for n in bpy.data.materials["Head"].node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and "head_d" in n.image.name: n.image = img(p)
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]:
            base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
            k.value = {"LYRA_V1_C": 1.0, "eyeBlink": 1.0}.get(k.name, {"LYRA_V1_C": 1.0, "eyeBlink": 1.0}.get(base, 0.0))
try:
    set_head(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg"))
    sc.camera = bpy.data.objects["V2_cam_occhi"]; sc.render.resolution_x = 1000; sc.render.resolution_y = 440; sc.render.filepath = os.path.join(SCR, "v2r", "ciglia_orig_blink1.png"); bpy.ops.render.render(write_still=True)
finally:
    set_head(os.path.join(TEX, "head_d_v2.jpg"))
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
print(json.dumps(rep)); print("DIAG DONE")
