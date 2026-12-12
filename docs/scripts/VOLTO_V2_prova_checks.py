import bpy, os, json, numpy as np, colorsys
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2"
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend") and not bpy.data.is_dirty
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); px = px.copy(); px[...,3] = 1
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(OUT, name+".png"); im.filepath_raw = p; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im); return p
rep = {}
def hsv(c): h = colorsys.rgb_to_hsv(*[float(v) for v in c[:3]]); return [round(h[0]*360), round(h[1],2), round(h[2],2)]
# 1a. colore iride nel face transfer: anello attorno al centro (escludendo pupilla e riflessi)
FT = load(os.path.join(WS, r"references\moodboard\lyra2_face_transfer_source_v01.png"))
for lab, (cx, cy) in (("ft_L", (191, 162)), ("ft_R", (270, 160))):
    yy, xx = np.mgrid[cy-8:cy+9, cx-8:cx+9]; rr = np.sqrt((xx-cx)**2+(yy-cy)**2); patch = FT[cy-8:cy+9, cx-8:cx+9, :3]
    m = (rr > 2) & (rr < 6) & (patch.max(-1) < 0.85) & (patch.max(-1) > 0.12); c = patch[m].mean(0)
    rep["iride_"+lab] = {"srgb": [round(float(v),3) for v in c], "hsv": hsv(c), "n": int(m.sum())}
# 1b. turnaround sheet
tp = os.path.join(WS, r"references\moodboard\lyra2_turnaround_sheet_v01.webp")
if os.path.exists(tp):
    TS = load(tp); rep["turnaround_size"] = list(TS.shape[:2]); save("turnaround_x1", TS)
# 2. diametro iride sul mesh: vertici dell'occhio sinistro con UV entro 89 px dal centro iride UV
o = bpy.data.objects["Genesis 9 Eyes Mesh"]; m = o.data; uv = m.uv_layers.active.data
n = len(m.vertices); co = np.empty(n*3, np.float32); m.vertices.foreach_get("co", co); co = co.reshape(-1,3); mw = np.array(o.matrix_world); cw = co @ mw[:3,:3].T + mw[:3,3]
cu, cv = 255.2/1024, 1-253.4/1024
for side, (cuu, sgn) in (("R", (255.2/1024, -1)), ("L", (767.8/1024, 1))):
    vs = set()
    for p in m.polygons:
        for vi, li in zip(p.vertices, p.loop_indices):
            u, v = uv[li].uv
            if sgn*cw[vi,0] > 0 and np.hypot((u-cuu)*1024, (v-cv)*1024) < 89: vs.add(vi)
    P = cw[list(vs)]; rep["iride_mesh_"+side] = {"n": len(vs), "diametro_x_mm": round(float(P[:,0].max()-P[:,0].min())*1000,2), "diametro_z_mm": round(float(P[:,2].max()-P[:,2].min())*1000,2), "sporgenza_y_mm": round(float(P[:,1].max()-P[:,1].min())*1000,2)}
# apertura palpebrale: dal corpo, vertici del margine sup/inf (eyeBlink > 4.5 mm e eyeSquint > 2.5 mm) al centro dell'occhio sinistro
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; NB = len(B.data.vertices)
def cob(k):
    a = np.empty(NB*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = cob(kb[0]); dBl = np.linalg.norm(cob(kb["eyeBlinkLeft"]) - P0, axis=1); dSq = np.linalg.norm(cob(kb["eyeSquintLeft"]) - P0, axis=1)
eyeL = np.array([0.0319, -0.0736, 1.5885]); de = np.linalg.norm(P0-eyeL, axis=1)
up = (dBl > 0.0045) & (de < 0.022) & (P0[:,2] > 1.5885) & (P0[:,1] < -0.05); lo = (dSq > 0.0025) & (de < 0.020) & (P0[:,2] < 1.5885) & (P0[:,1] < -0.05)
mid = np.abs(P0[:,0]-0.0319) < 0.003
rep["apertura_L_mm"] = {"altezza_centro": round(float(P0[up & mid,2].min()-P0[lo & mid,2].max())*1000,2) if (up&mid).any() and (lo&mid).any() else None, "larghezza": round(float(P0[up,0].max()-P0[up,0].min())*1000,2)}
# 3b. le due regioni UV del margine superiore: cosa sono
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = B.data.uv_layers.active.data; vuv = {}
for p in B.data.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
upv = np.where(up)[0]; A = [v for v in upv if v in vuv and vuv[v][1] > 0.75]; Bv = [v for v in upv if v in vuv and vuv[v][1] <= 0.75]
for lab, vs in (("uv_alto", A), ("uv_centro", Bv)):
    if vs: Q = P0[vs]; rep["margine_sup_"+lab] = {"n": len(vs), "y_medio_mm": round(float(Q[:,1].mean())*1000,1), "z_medio_mm": round(float(Q[:,2].mean())*1000,1), "uv_medio": [round(float(np.mean([vuv[v][0] for v in vs])),3), round(float(np.mean([vuv[v][1] for v in vs])),3)]}
# 3c. ritaglio della texture del volto attorno alle due regioni
Hd = load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg"))
for lab, key in (("uv_alto", "margine_sup_uv_alto"), ("uv_centro", "margine_sup_uv_centro")):
    if key in rep:
        u, v = rep[key]["uv_medio"]; px, py = int(u*2048), int((1-v)*2048); save("head_tex_ritaglio_"+lab, np.repeat(np.repeat(Hd[max(0,py-120):py+120, max(0,px-160):px+160], 3, 0), 3, 1))
# 4. ciglia: spostamento della pelle alle radici per ogni chiave (ciglia sup e inf)
L = bpy.data.objects["Genesis 9 Eyelashes Mesh"]; nl = len(L.data.vertices); a = np.empty(nl*3, np.float32); L.data.shape_keys.key_blocks[0].data.foreach_get("co", a); LP = a.reshape(-1,3)
kd = KDTree(NB)
for i, c in enumerate(P0): kd.insert(Vector(c), i)
kd.balance()
near = {}; 
for i in range(nl):
    _, j, d = kd.find(Vector(LP[i]))
    if d < 0.004: near[i] = j
lower = [i for i, j in near.items() if P0[j,2] < 1.5875]; upper = [i for i, j in near.items() if P0[j,2] >= 1.5875]
rep["ciglia_radici"] = {"n_vicine": len(near), "inf": len(lower), "sup": len(upper)}
have = set(k.name for k in L.data.shape_keys.key_blocks); miss = {}
for k in kb[1:]:
    if k.name.startswith("LYRA_"): continue
    D = cob(k) - P0; ml = float(np.linalg.norm(D[[near[i] for i in lower]], axis=1).max())*1000 if lower else 0; mu = float(np.linalg.norm(D[[near[i] for i in upper]], axis=1).max())*1000
    if (ml > 0.5 or mu > 0.5) and k.name not in have: miss[k.name] = {"inf_mm": round(ml,2), "sup_mm": round(mu,2)}
rep["chiavi_mancanti_sulle_ciglia_(pelle_alle_radici_>0.5mm)"] = miss
# 5. render di controllo con la texture di prova 3 (in memoria, revert alla fine)
sc = bpy.context.scene; rig = bpy.data.objects["Genesis 9"]
eL = rig.matrix_world @ rig.pose.bones["l_eye"].head; eR = rig.matrix_world @ rig.pose.bones["r_eye"].head; Tc = (eL+eR)/2
cd = bpy.data.cameras.new("V2_cam_occhi"); cam = bpy.data.objects.new("V2_cam_occhi", cd); sc.collection.objects.link(cam)
pos = Vector((Tc.x, Tc.y - 0.42, Tc.z + 0.005)); cam.location = pos; cam.rotation_euler = (Tc - pos).to_track_quat('-Z', 'Y').to_euler(); cd.lens = 100; cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36
cd2 = bpy.data.cameras.new("V2_cam_occhi34"); cam2 = bpy.data.objects.new("V2_cam_occhi34", cd2); sc.collection.objects.link(cam2)
import math; a = math.radians(40); pos2 = Vector((Tc.x + 0.42*math.sin(a), Tc.y - 0.42*math.cos(a), Tc.z + 0.005)); cam2.location = pos2; cam2.rotation_euler = (Tc - pos2).to_track_quat('-Z', 'Y').to_euler(); cd2.lens = 100; cd2.sensor_fit = "HORIZONTAL"; cd2.sensor_width = 36
def set_morphs(w):
    for ob in bpy.data.objects:
        if ob.type == "MESH" and ob.data.shape_keys:
            for k in ob.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
img = bpy.data.images.load(os.path.join(OUT, "eyes_d_V2test3.png"))
for nd in bpy.data.materials["Eye Left"].node_tree.nodes:
    if nd.type == "TEX_IMAGE": nd.image = img
sc.render.resolution_x = 1000; sc.render.resolution_y = 440
try:
    for name, w, c in (("chk_iris_34", {"LYRA_V1_C": 1}, cam2), ("chk_iris_lookOut", {"LYRA_V1_C": 1, "eyeLookOut": 1.0}, cam), ("chk_iris_lookIn", {"LYRA_V1_C": 1, "eyeLookIn": 1.0}, cam)):
        set_morphs(w); sc.camera = c; sc.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True)
    # umidità spenta
    mo = bpy.data.materials["EyeMoisture Left-1"]; bs = [nd for nd in mo.node_tree.nodes if nd.type == "BSDF_PRINCIPLED"][0]; bs.inputs["Alpha"].default_value = 0.0
    set_morphs({"LYRA_V1_C": 1}); sc.camera = cam; sc.render.filepath = os.path.join(OUT, "chk_iris_senza_umidita.png"); bpy.ops.render.render(write_still=True)
    bs.inputs["Alpha"].default_value = 1.0
    # sopracciglia: verifica nodo + guadagno alpha
    for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
        nt = bpy.data.materials[mn].node_tree; bsdf = [nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED"][0]; tex = [nd for nd in nt.nodes if nd.type == "TEX_IMAGE" and nd.image and "eyebrows_d" in nd.image.name][0]
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1.0; mix.inputs[7].default_value = (0.20, 0.14, 0.11, 1.0)
        nt.links.new(tex.outputs["Color"], mix.inputs[6]); nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        mth = nt.nodes.new("ShaderNodeMath"); mth.operation = "MULTIPLY"; mth.inputs[1].default_value = 2.0; mth.use_clamp = True
        nt.links.new(tex.outputs["Alpha"], mth.inputs[0]); nt.links.new(mth.outputs[0], bsdf.inputs["Alpha"])
        rep["nodo_sopracciglia_"+mn] = {"base_color_da": bsdf.inputs["Base Color"].links[0].from_node.type, "alpha_da": bsdf.inputs["Alpha"].links[0].from_node.type, "blend": bpy.data.materials[mn].blend_method if hasattr(bpy.data.materials[mn], "blend_method") else None}
    sc.render.filepath = os.path.join(OUT, "chk_sopracciglia_alpha2.png"); bpy.ops.render.render(write_still=True)
    print(json.dumps(rep, indent=1, ensure_ascii=False))
finally:
    bpy.ops.wm.revert_mainfile(); print("REVERTED dirty", bpy.data.is_dirty, "cam", "V2_cam_occhi" in bpy.data.objects)
