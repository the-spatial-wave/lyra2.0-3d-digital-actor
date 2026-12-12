import bpy, os, json, gzip, math, time, numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"; OUT = os.path.join(SCR, "v3r"); os.makedirs(OUT, exist_ok=True)
LIB = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Base\Morphs\Daz 3D"
V78 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v78_sguardo_x128.blend"); assert bpy.data.filepath == V78
if bpy.data.is_dirty: bpy.ops.wm.revert_mainfile()
rep = {}
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0])
def dsf(rel):
    raw = open(os.path.join(LIB, rel), "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    mod = json.loads(raw)["modifier_library"][0]; assert not mod.get("formulas"), rel
    d = np.zeros((N, 3))
    for i, x, y, z in mod["morph"]["deltas"]["values"]: d[int(i)] = (x, -z, y)
    return d*0.01
M = {n: dsf(fr"Head Asymmetry\head_bs_Asymmetry{n}Left.dsf") + dsf(fr"Head Asymmetry\head_bs_Asymmetry{n}Right.dsf") for n in ("LipUpperThickness", "LipLowerThickness", "MouthAngle", "MouthMidCurve")}
dJ = co(kb["jawOpen"]) - P0
lipmag = np.linalg.norm(M["LipUpperThickness"], axis=1) + np.linalg.norm(M["LipLowerThickness"], axis=1)
cav_idx = [s_.material.name for s_ in B.material_slots].index("Mouth Cavity"); cav = np.zeros(N, bool)
for p in m.polygons:
    if p.material_index == cav_idx: cav[list(p.vertices)] = True
lipsR = np.where((np.abs(P0[:,0]) < 0.035) & (P0[:,2] > 1.495) & (P0[:,2] < 1.545) & (P0[:,1] < -0.080) & ~cav)[0]   # labbra, rima e parte interna del labbro; esclusa la cavita (materiale Mouth Cavity) e il naso (z >= 1545)
# vermiglio dalla texture (rossore per vertice)
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
Hd = load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")); HH, HW = Hd.shape[:2]
def tex(vi, img):
    u, v = vuv[vi]; return img[int((1-v)*HH) % HH, int(u*HW) % HW, :3]
rep["vermiglio"] = {"nota": "proxy = regione dei morph DAZ LipUpper/LowerThickness (>0,3 / >0,2 mm); il rossore della texture non separa vermiglio e pelle abbronzata"}
up_all = lipsR[dJ[lipsR,2] >= -0.003]; lo_all = lipsR[dJ[lipsR,2] < -0.003]
# rima: vicinanza fra labbro superiore e inferiore
def near(src, dst, r):
    kd = KDTree(len(dst)); [kd.insert(Vector(P0[i]), j) for j, i in enumerate(dst)]; kd.balance()
    return np.array([kd.find(Vector(P0[i]))[2] for i in src])
d_up = near(up_all, lo_all, 0); d_lo = near(lo_all, up_all, 0)
seam = np.concatenate([up_all[d_up < 0.002], lo_all[d_lo < 0.002]]); dist_seam = np.concatenate([d_up, d_lo]); allv = np.concatenate([up_all, lo_all])
assert len(seam) > 20, {"n_seam": int(len(seam)), "n_region": int(len(lipsR)), "n_up": int(len(up_all)), "n_lo": int(len(lo_all))}
rep["rima"] = {"n_vertici(<2mm)": int(len(seam)), "n_regione": int(len(lipsR)), "larghezza_rima": round(float(P0[seam,0].max() - P0[seam,0].min())*1000, 1)}
corners = {1: seam[np.argmax(P0[seam,0])], -1: seam[np.argmin(P0[seam,0])]}
def y_seam_local(x):
    s_ = seam[np.abs(P0[seam,0] - x) < 0.003]; return float(P0[s_,1].mean()) if len(s_) else float("nan")
ys_cache = {}
def front(idx):   # superficie visibile: davanti al punto di contatto locale (+1,5 mm)
    keep = []
    for i in idx:
        xb_ = round(float(P0[i,0])*1000)
        if xb_ not in ys_cache: ys_cache[xb_] = y_seam_local(xb_/1000)
        if not np.isnan(ys_cache[xb_]) and P0[i,1] < ys_cache[xb_] + 0.0015: keep.append(i)
    return np.array(keep, int)
yfront = P0[lipsR,1].min()
upV = front(up_all[np.linalg.norm(M["LipUpperThickness"][up_all], axis=1) > 0.0003]); loV = front(lo_all[np.linalg.norm(M["LipLowerThickness"][lo_all], axis=1) > 0.0002]); verm = np.concatenate([upV, loV]); rep["vermiglio"].update({"n_sup": int(len(upV)), "n_inf": int(len(loV))})
def seam_z(P, x): 
    s = seam[np.abs(P0[seam,0] - x) < 0.0025]; return float(P[s,2].mean()) if len(s) else float("nan")
def measures(P):
    out = {}
    upc = upV[np.abs(P0[upV,0]) < 0.003]; loc = loV[np.abs(P0[loV,0]) < 0.003]
    zs0 = seam_z(P, 0); out["rima_z_centro"] = round(zs0*1000, 2)
    out["larghezza"] = round(float(P[corners[1],0] - P[corners[-1],0])*1000, 1)
    out["angoli_vs_rima_centro"] = round((0.5*(P[corners[1],2] + P[corners[-1],2]) - zs0)*1000, 2)
    out["vermiglio_sup_centro"] = round((float(P[upc,2].max()) - zs0)*1000, 2) if len(upc) else None
    out["vermiglio_inf_centro"] = round((zs0 - float(P[loc,2].min()))*1000, 2) if len(loc) else None
    # arco di Cupido: bordo superiore del vermiglio a x=0 e picchi a |x| 4-9 mm
    def top(xa, xb): 
        s = upV[(np.abs(P0[upV,0]) >= xa) & (np.abs(P0[upV,0]) < xb)]; return float(P[s,2].max()) if len(s) else float("nan")
    out["cupido_profondita"] = round((top(0.004, 0.009) - top(0, 0.002))*1000, 2)
    out["sporgenza_y_min"] = round(float(P[lipsR,1].min())*1000, 2)
    return out
dbg = {"n_up_all": int(len(up_all)), "n_lo_all": int(len(lo_all)), "n_upV": int(len(upV)), "n_loV": int(len(loV)), "yfront": round(float(yfront)*1000,1), "U_in_up_all_max": round(float(np.linalg.norm(M["LipUpperThickness"][up_all], axis=1).max())*1000,2) if len(up_all) else None, "seam_z0": seam_z(P0,0), "corners_x": [round(float(P0[corners[1],0])*1000,1), round(float(P0[corners[-1],0])*1000,1)]}
print("DBG " + json.dumps(dbg)); assert len(upV[np.abs(P0[upV,0]) < 0.003]) and len(loV[np.abs(P0[loV,0]) < 0.003]), dbg
rep["riposo_geometrico"] = measures(P0)
eff = {}
upc = upV[np.abs(P0[upV,0]) < 0.003]; loc = loV[np.abs(P0[loV,0]) < 0.003]
for n, d in M.items():
    P = P0 + d; mm_ = measures(P); base = rep["riposo_geometrico"]
    eff[n] = {"max_mm": round(float(np.linalg.norm(d, axis=1).max())*1000, 2), "delta_vermiglio_sup": round(mm_["vermiglio_sup_centro"] - base["vermiglio_sup_centro"], 2), "delta_vermiglio_inf": round(mm_["vermiglio_inf_centro"] - base["vermiglio_inf_centro"], 2),
               "delta_angoli": round(mm_["angoli_vs_rima_centro"] - base["angoli_vs_rima_centro"], 2), "delta_cupido": round(mm_["cupido_profondita"] - base["cupido_profondita"], 2), "delta_sporgenza": round(mm_["sporgenza_y_min"] - base["sporgenza_y_min"], 2),
               "rima_centro_dz": round((seam_z(P, 0) - seam_z(P0, 0))*1000, 2), "rima_max_mm": round(float(np.linalg.norm(d[seam], axis=1).max())*1000, 2), "fuori_regione_max": round(float(np.delete(np.linalg.norm(d, axis=1), lipsR).max())*1000, 2)}
rep["daz_+1"] = eff
# candidato: morph DAZ + sollevamento angoli; rima ferma tranne agli angoli
seam_w = np.zeros(N); seam_w[seam] = 1.0
for i, dd in zip(allv, dist_seam): seam_w[i] = max(seam_w[i], float(np.clip(1 - (dd - 0.002)/0.002, 0, 1)))
corner_w = np.zeros(N)
for s in (1, -1):
    r = np.linalg.norm(P0 - P0[corners[s]], axis=1); corner_w = np.maximum(corner_w, np.exp(-0.5*(r/0.006)**2))
def candidate(a_up, a_lo, d_mid, lift_mm):
    d = a_up*M["LipUpperThickness"] + a_lo*M["LipLowerThickness"] + d_mid*M["MouthMidCurve"]
    d *= (1 - seam_w)[:,None]                       # rima ferma (chiusura, visemi PP/FF/sil intatti)
    d[:,2] += lift_mm*0.001*corner_w*(P0[:,1] < -0.04)   # solo gli angoli salgono
    return d
CANDS = {"C1": (0.5, 0.4, 0.2, 1.0), "C2": (0.7, 0.5, 0.3, 1.5)}
rep["candidati"] = {}
for name, prm in CANDS.items():
    d = candidate(*prm); P = P0 + d; mm_ = measures(P); base = rep["riposo_geometrico"]
    rep["candidati"][name] = {"param(up,lo,mid,lift)": prm, "max_mm": round(float(np.linalg.norm(d, axis=1).max())*1000, 2), "n_mossi>0.1mm": int((np.linalg.norm(d, axis=1) > 0.0001).sum()),
        "delta": {k: round(mm_[k] - base[k], 2) for k in ("vermiglio_sup_centro", "vermiglio_inf_centro", "angoli_vs_rima_centro", "cupido_profondita", "sporgenza_y_min")},
        "rima_centro_max_mm": round(float((np.linalg.norm(d[seam], axis=1)*(np.abs(P0[seam,0]) < 0.012)).max())*1000, 3), "fuori_regione_max": round(float(np.delete(np.linalg.norm(d, axis=1), lipsR).max())*1000, 2)}
np.save(os.path.join(SCR, "v3_cand_C2.npy"), candidate(*CANDS["C2"])); np.save(os.path.join(SCR, "v3_cand_C1.npy"), candidate(*CANDS["C1"]))
# sorrisi: apertura visibile, denti, labbra-denti
Mo = bpy.data.objects["Genesis 9 Mouth Mesh"]; mm = Mo.data; NM = len(mm.vertices); MK = mm.shape_keys.key_blocks
def mco(k):
    a = np.empty(NM*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
Q0 = mco(MK[0])
def blend(P, keys, w, d_extra=None):
    out = P.copy()
    for k in keys[1:]:
        base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
        v = w.get(k.name, w.get(base, 0.0))
        if v:
            a = np.empty(len(P)*3, np.float32); k.data.foreach_get("co", a); out += v*(a.reshape(-1,3).astype(np.float64) - P)
    return out if d_extra is None else out + d_extra
BASE = {"LYRA_V1_C": 1.0, "LYRA_V2_sopracciglia_2mm": 1.0}
RIP = dict(BASE, eyeBlink=0.12, mouthSmile=0.15, cheekSquint=0.10)
D = dict(BASE, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
E = dict(BASE, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.65, mouthDimple=0.2, mouthPress=0.1, jawOpen=0.08)
JAW = dict(BASE, jawOpen=0.7); PP = dict(BASE, viseme_PP=1.0); FF = dict(BASE, viseme_FF=1.0)
zs0 = seam_z(P0, 0); tf = Q0[:,1] < Q0[:,1].min() + 0.010; teeth_up = np.where(tf & (Q0[:,2] > zs0))[0]; teeth_lo = np.where(tf & (Q0[:,2] <= zs0))[0]
rep["bocca_mesh"] = {"y_min": round(float(Q0[:,1].min())*1000,1), "z_range": [round(float(Q0[:,2].min())*1000,1), round(float(Q0[:,2].max())*1000,1)], "n_front": int(tf.sum())}
assert len(teeth_up), rep["bocca_mesh"]
rep["denti"] = {"n_sup_frontali": int(len(teeth_up)), "bordo_incisale_sup_z": round(float(Q0[teeth_up,2].min())*1000, 2), "rima_z": round(zs0*1000, 2), "bordo_incisale_inf_z": round(float(Q0[teeth_lo,2].max())*1000, 2) if len(teeth_lo) else None}
dC2 = np.load(os.path.join(SCR, "v3_cand_C2.npy")); dC1 = np.load(os.path.join(SCR, "v3_cand_C1.npy"))
rep["sorrisi"] = {}
for nm, w in (("riposo", RIP), ("D", D), ("E", E), ("jawOpen0.7", JAW), ("PP", PP), ("FF", FF)):
    Q = blend(Q0, MK, w); tz_up = float(Q[teeth_up,2].min()); tz_lo = float(Q[teeth_lo,2].max()) if len(teeth_lo) else None
    kd = KDTree(len(Q)); [kd.insert(Vector(q), i) for i, q in enumerate(Q)]; kd.balance()
    for tag, dx in (("base", None), ("C1", dC1), ("C2", dC2)):
        P = blend(P0, kb, w, dx); up_edge = float(P[upc,2].min()); lo_edge = float(P[loc,2].max())
        rep["sorrisi"][f"{nm}_{tag}"] = {"apertura_centro": round((up_edge - lo_edge)*1000, 2), "denti_sup_esposti": round((up_edge - tz_up)*1000, 2), "denti_inf_esposti": round((tz_lo - lo_edge)*1000, 2) if tz_lo else None,
            "angoli_vs_rima": round((0.5*(P[corners[1],2]+P[corners[-1],2]) - seam_z(P, 0))*1000, 2), "larghezza": round(float(P[corners[1],0]-P[corners[-1],0])*1000, 1), "min_labbra_denti": round(min(kd.find(Vector(P[i]))[2] for i in lipsR)*1000, 2)}
# materiali
Rg = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\head_r.jpg"))
vals = [tex(vi, Rg)[0] for vi in verm if vi in vuv]; rep["roughness_vermiglio_texture"] = {"media": round(float(np.mean(vals)), 3), "min": round(float(np.min(vals)), 3), "max": round(float(np.max(vals)), 3)}
skin = [tex(vi, Rg)[0] for vi in np.setdiff1d(lipsR, verm) if vi in vuv]; rep["roughness_pelle_vicina"] = round(float(np.mean(skin)), 3)
Td = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\mouth_d.jpg")); muv = {}
tidx = [s.material.name for s in Mo.material_slots].index("Teeth"); muvl = mm.uv_layers.active.data
for p in mm.polygons:
    if p.material_index == tidx:
        for vi, li in zip(p.vertices, p.loop_indices): muv[vi] = tuple(muvl[li].uv)
tc = np.array([Td[int((1-v)*Td.shape[0]) % Td.shape[0], int(u*Td.shape[1]) % Td.shape[1], :3] for vi in teeth_up if vi in muv for u, v in [muv[vi]]])
rep["denti_colore_texture_sRGB"] = [round(float(x), 3) for x in tc.mean(0)] if len(tc) else None
json.dump(rep, open(os.path.join(SCR, "v3_misure2.json"), "w"), indent=1)
# render in memoria
sc = bpy.context.scene; sc.cycles.samples = 24; sc.cycles.use_denoising = True
dg = bpy.context.evaluated_depsgraph_get(); ev = B.evaluated_get(dg).data
Tc = Vector(np.mean([list(ev.vertices[int(i)].co) for i in seam], axis=0)); Tc = B.matrix_world @ Tc
cam = bpy.data.cameras.new("V3_cam_bocca"); cam.lens = 100; cam.sensor_fit = "HORIZONTAL"; cam.sensor_width = 36; co_ = bpy.data.objects.new("V3_cam_bocca", cam); sc.collection.objects.link(co_)
pos = Vector((Tc.x, Tc.y - 0.42, Tc.z + 0.01)); co_.location = pos; co_.rotation_euler = (Tc - pos).to_track_quat('-Z', 'Y').to_euler()
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
key = B.shape_key_add(name="LYRA_V3_labbra_C2_test", from_mix=False); key.relative_key = kb[0]; key.data.foreach_set("co", (P0 + dC2).astype(np.float32).ravel()); key.value = 0.0
t0 = time.time()
def render(name, camname, w, h):
    sc.camera = bpy.data.objects[camname]; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True); print(name, round(time.time()-t0), "s")
try:
    for tag, extra in (("base", {}), ("C2", {"LYRA_V3_labbra_C2_test": 1.0})):
        for nm, w in (("riposo", RIP), ("D", D), ("E", E)):
            set_morphs(dict(w, **extra)); render(f"bocca_{tag}_{nm}", "V3_cam_bocca", 1000, 500)
        set_morphs(dict(D, **extra)); render(f"volto_{tag}_D", "V1_cam_front", 700, 900)
finally:
    bpy.ops.wm.revert_mainfile()
print("V3 MISURE2 DONE dirty", bpy.data.is_dirty)
