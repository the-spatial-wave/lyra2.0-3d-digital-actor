import bpy, os, json, numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
WIP = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend"); assert bpy.data.filepath == WIP
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(o, k):
    n = len(o.data.vertices); a = np.empty(n*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(B, kb[0]); x, y, z = P0[:,0], P0[:,1], P0[:,2]
nrm = np.empty(N*3, np.float32); B.data.vertices.foreach_get("normal", nrm); NR = nrm.reshape(-1,3).astype(np.float64)
DAZ = np.load(os.path.join(SCR, "daz_face_morphs.npy"))   # copia durevole: docs/scripts/VOLTO_V1_daz_face_morphs.npy
def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t*t*(3-2*t)
def gauss(d, r): return np.exp(-0.5*(d/r)**2)
w_top = 1 - ss(1.555, 1.580, z); w_neck = ss(1.440, 1.470, z); w_front = 1 - ss(-0.012, 0.012, y); w_face = w_top*w_neck*w_front
lip = np.sqrt((x/0.034)**2 + ((z-1.5255)/0.020)**2); w_lip = ss(0.85, 1.25, lip)
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885])
de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1)); w_eye = ss(0.020, 0.030, de); w_prot = w_lip*w_eye
M = (w_face*w_prot)[:,None]
ax = np.abs(x); sgn = np.sign(x)
g_lat = ss(0.015, 0.045, ax); w_jaw = ss(1.470, 1.495, z)*(1-ss(1.535, 1.565, z))   # C: la banda del restringimento finisce piu in basso (sotto-zigomo quasi libero)
taper = np.zeros((N,3)); taper[:,0] = -sgn*g_lat*w_jaw
def blob(cx, cz, r, front=-0.03):
    d = np.sqrt((ax-cx)**2 + (z-cz)**2); return gauss(d, r)*(1-ss(front, front+0.02, y))
w_ztop = 1 - ss(1.585, 1.600, z)
zyg = blob(0.055, 1.573, 0.012)*w_ztop*w_neck*w_front*w_prot          # zigomo: maschera propria, non tagliata da w_top
front = (y < -0.015) & (z > 1.38)
chin_sel = (ax < 0.006) & (y < -0.05) & (z > 1.43) & (z < 1.50)   # punta del mento vera (davanti)
chin_tip_z = float(z[chin_sel].min()); print("punta del mento z", round(chin_tip_z, 4), "y", round(float(y[chin_sel][np.argmin(z[chin_sel])]), 4))
chin_tip_y = float(y[chin_sel][np.argmin(z[chin_sel])])
chin_up = gauss(np.sqrt((ax/1.6)**2 + (z-chin_tip_z)**2 + ((y-chin_tip_y)/1.5)**2), 0.014)*w_front*w_prot*w_neck
PAR = dict(daz=[0.40, 0.20, -0.40, 0.25], taper=0.0030, hollow=0.0, zyg=0.0020, chin_up=0.0018, taper_top=(1.535, 1.565))
d = sum(wv*DAZ[i] for i, wv in enumerate(PAR["daz"])) + taper*PAR["taper"]
d = d*M + NR*(zyg*PAR["zyg"])[:,None] + np.stack([np.zeros(N), np.zeros(N), chin_up*PAR["chin_up"]], 1)
# ---- chiave C
if "LYRA_V1_C" in kb: B.shape_key_remove(kb["LYRA_V1_C"])
k = B.shape_key_add(name="LYRA_V1_C", from_mix=False); k.value = 0.0; k.relative_key = kb[0]
k.data.foreach_set("co", (P0 + d).astype(np.float32).ravel())
# ---- misure (metodo V1)
def width(P, zz, tol=0.0026):
    b = front & (np.abs(z-zz) < tol); return round(float((P[b,0].max()-P[b,0].min())*1000), 1)
zy = (np.abs(ax-0.056) < 0.006) & (np.abs(z-1.571) < 0.009) & (y < -0.03)
hol = (np.abs(ax-0.047) < 0.008) & (np.abs(z-1.543) < 0.008) & (y < -0.03)
rep = {"parametri": PAR}
for lab, zz in (("zigomi 1.573",1.573),("sotto zigomi 1.55",1.55),("bocca 1.5235",1.5235),("sotto bocca 1.508",1.508),("mento 1.49",1.49),("mento 1.48",1.48)):
    rep["larghezza_"+lab] = f"{width(P0,zz)} -> {width(P0+d,zz)}"
nd = (d*NR).sum(1); rep["zigomo_netto_normale_mm"] = {"media": round(float(nd[zy].mean()*1000),2), "max": round(float(nd[zy].max()*1000),2)}
rep["incavo_netto_normale_mm"] = round(float(nd[hol].mean()*1000), 2)
rep["mento_dz_mm"] = round(float(d[chin_sel,2].max()*1000), 2)
rep["max_mm"] = round(float(np.linalg.norm(d,axis=1).max())*1000, 2); rep["vertici_mossi"] = int((np.linalg.norm(d,axis=1) > 1e-5).sum())
rep["labbra_max_mm"] = round(float(np.linalg.norm(d[lip < 0.85],axis=1).max())*1000, 3)
rep["palpebre_max_mm"] = round(float(np.linalg.norm(d[de < 0.020],axis=1).max())*1000, 3)
rep["sopra_occhi_max_mm_z>1.60"] = round(float(np.linalg.norm(d[z > 1.60],axis=1).max())*1000, 3)
rep["collo_max_mm_z<1.44"] = round(float(np.linalg.norm(d[z < 1.44],axis=1).max())*1000, 3)
edges = np.empty(len(B.data.edges)*2, np.int32); B.data.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
g = np.linalg.norm(d[edges[:,0]] - d[edges[:,1]], axis=1); i = int(np.argmax(g))
rep["gradiente_max_mm_per_spigolo"] = {"mm": round(float(g[i])*1000, 3), "spigolo_mm": round(float(np.linalg.norm(P0[edges[i,0]]-P0[edges[i,1]])*1000), 2), "pos": P0[edges[i,0]].round(3).tolist()}
band = (z > 1.49) & (z < 1.55) & (ax > 0.055)
rep["mandibola_laterale_mm"] = {lab: round(float(np.linalg.norm(d[m],axis=1).mean()*1000), 2) for lab, m in (("y<-0.012", band & (y < -0.012)), ("|y|<0.012", band & (np.abs(y) < 0.012)), ("y>0.012", band & (y > 0.012)))}
# ---- capelli: chiave che segue la pelle (come V1)
H = bpy.data.objects["Lyra_Capelli_Cards"]; nh = len(H.data.vertices)
HP = co(H, H.data.shape_keys.key_blocks[0])
moved = np.where(np.linalg.norm(d, axis=1) > 1e-6)[0]
kd = KDTree(len(moved))
for j, i in enumerate(moved): kd.insert(Vector(P0[i]), j)
kd.balance()
wgt = np.zeros(nh); idx = np.zeros(nh, int)
for i in np.where((HP[:,2] > 1.42) & (HP[:,2] < 1.62) & (HP[:,1] < 0.03))[0]:
    _, j, dist = kd.find(Vector(HP[i]))
    if dist < 0.040:
        t = np.clip((dist-0.012)/(0.040-0.012), 0, 1); wgt[i] = 1 - t*t*(3-2*t); idx[i] = moved[j]
hk = H.data.shape_keys.key_blocks
if "LYRA_V1_C" in hk: H.shape_key_remove(hk["LYRA_V1_C"])
k2 = H.shape_key_add(name="LYRA_V1_C", from_mix=False); k2.value = 0.0
k2.data.foreach_set("co", (HP + d[idx]*wgt[:,None]).astype(np.float32).ravel())
rep["capelli"] = {"vertici_che_seguono": int((wgt > 0).sum()), "max_mm": round(float((np.linalg.norm(d[idx],axis=1)*wgt).max())*1000, 2)}
# ---- bocca interna vs pelle mossa (riposo, jawOpen 0.7, sorriso D), lineare
Mo = bpy.data.objects["Genesis 9 Mouth Mesh"]; mk = Mo.data.shape_keys.key_blocks; M0 = co(Mo, mk[0])
def mix(o, P, keys, w):
    P = P.copy()
    for n, val in w.items():
        for s in ("", "Left", "Right"):
            if n+s in keys: P += val*(co(o, keys[n+s]) - (P0 if o is B else M0))
    return P
Dr = dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
movedC = np.where(np.linalg.norm(d, axis=1) > 0.0005)[0]
for lab, w in (("riposo", {}), ("jawOpen0.7", dict(jawOpen=0.7)), ("D", Dr)):
    MP = mix(Mo, M0, mk, w); r = {}
    for v in (None, "C"):
        P = mix(B, P0, kb, w) + (d if v else 0); kd2 = KDTree(len(movedC))
        for j, i in enumerate(movedC): kd2.insert(Vector(P[i]), j)
        kd2.balance(); r[v or "base"] = round(min(kd2.find(Vector(q))[2] for q in MP[::3])*1000, 2)
    rep["bocca_vs_pelle_mossa_min_mm_"+lab] = r
# ---- pelle vicina alle mesh di contorno
kd3 = KDTree(N)
for i, c in enumerate(P0): kd3.insert(Vector(c), i)
kd3.balance(); foll = {}
for on in ("Genesis 9 Eyelashes Mesh", "G9 Eyebrows Card Style 12 Mesh", "Genesis 9 Tear Mesh", "Genesis 9 Eyes Mesh"):
    o = bpy.data.objects[on]; Q = co(o, o.data.shape_keys.key_blocks[0]) if o.data.shape_keys else None
    if Q is None:
        n = len(o.data.vertices); a = np.empty(n*3, np.float32); o.data.vertices.foreach_get("co", a); Q = a.reshape(-1,3)
    m = 0.0
    for q in Q[::max(1, len(Q)//3000)]:
        _, i, dist = kd3.find(Vector(q))
        if dist < 0.01: m = max(m, float(np.linalg.norm(d[i])))
    foll[on] = round(m*1000, 3)
rep["pelle_vicina_mesh_contorno_mm"] = foll
print(json.dumps(rep, indent=1, ensure_ascii=False))
assert all(kb[n].value == 0 for n in ("LYRA_V1_A", "LYRA_V1_B", "LYRA_V1_C"))
bpy.ops.wm.save_mainfile(); print("SAVED", [k.name for k in kb if k.name.startswith("LYRA_V1")], [k.name for k in hk if k.name.startswith("LYRA_V1")])
