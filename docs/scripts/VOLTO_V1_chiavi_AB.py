"""VOLTO V1 — chiavi correttive del terzo inferiore (A/B) su lyra2_REALTIME_v76_volto_wip.blend.
Eseguito il 2026-12-03 dentro il Blender GUI tramite il socket dell'add-on MCP (127.0.0.1:9876) con un client Python;
richiede daz_face_morphs.npy (delta dei morph DAZ FaceHeart/FaceRound/FaceSquare/CheekSize, da s10) e il file v76_wip aperto.
Non modifica il Basis: aggiunge solo LYRA_V1_A e LYRA_V1_B. Vedi reports/lyra2/L8_V1_volto_terzo_inferiore_2026-12-03.md.
"""
import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
WIP = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend")
assert bpy.data.filepath == WIP, bpy.data.filepath
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); names = [k.name for k in kb]
nrm = np.empty(N*3, np.float32); B.data.vertices.foreach_get("normal", nrm); NR = nrm.reshape(-1,3).astype(np.float64)
x, y, z = P0[:,0], P0[:,1], P0[:,2]
DAZ = np.load(os.path.join(SCR, "daz_face_morphs.npy"))   # FaceHeart, FaceRound, FaceSquare, CheekSize
def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t*t*(3-2*t)
def gauss(d, r): return np.exp(-0.5*(d/r)**2)
# --- campi di peso comuni
w_top = 1 - ss(1.555, 1.580, z)          # 1 sotto gli zigomi, 0 dall'orbita in su
w_neck = ss(1.440, 1.470, z)             # dissolve verso il collo sotto il mento
w_front = 1 - ss(-0.012, 0.012, y)       # 1 davanti (viso), 0 dietro (orecchie, nuca)
w_face = w_top * w_neck * w_front
# zone protette: labbra (ellisse), margini delle palpebre, occhi
lip = np.sqrt(((x)/0.034)**2 + ((z-1.5255)/0.020)**2) ; w_lip = ss(0.85, 1.25, lip)      # 0 dentro, 1 fuori
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885])
de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1)); w_eye = ss(0.020, 0.030, de)
w_prot = w_lip * w_eye
# --- componenti artistiche
ax = np.abs(x); sgn = np.sign(x)
g_lat = ss(0.015, 0.045, ax)                                     # mandibola laterale, non il centro del mento
w_jaw = ss(1.470, 1.495, z) * (1 - ss(1.545, 1.575, z))          # banda fra mento e sotto-zigomo
taper = np.zeros((N,3)); taper[:,0] = -sgn * g_lat * w_jaw         # 1 unità = 1 m verso l'interno (scala dopo)
def blob(cx, cz, r, front=-0.03):
    d = np.sqrt((ax-cx)**2 + (z-cz)**2); return gauss(d, r) * (1 - ss(front, front+0.02, y))
hollow = blob(0.047, 1.543, 0.014)        # incavo sotto lo zigomo (lungo la normale, verso l'interno)
zyg = blob(0.057, 1.571, 0.011)           # zigomo (lungo la normale, verso l'esterno)
chin_soft = blob(0.030, 1.488, 0.012)     # ammorbidisce l'angolo mento-mandibola
def build(daz_w, k_taper, k_hollow, k_zyg, k_chin):
    d = sum(wv*DAZ[i] for i, wv in enumerate(daz_w))             # metri
    d = d + taper*k_taper - NR*(hollow*k_hollow)[:,None] + NR*(zyg*k_zyg)[:,None] - NR*(chin_soft*k_chin)[:,None]
    return d * (w_face*w_prot)[:,None]
#               FaceHeart FaceRound FaceSquare CheekSize   taper   hollow   zigomo  mento
VAR = {"LYRA_V1_A": ([+0.30, -0.30, -0.60, -0.30], 0.0025, 0.0008, 0.0006, 0.0004),
       "LYRA_V1_B": ([+0.50, -0.50, -1.00, -0.50], 0.0045, 0.0014, 0.0010, 0.0007)}
# --- verifiche e creazione
edges = np.empty(len(B.data.edges)*2, np.int32); B.data.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
front = (y < -0.015) & (z > 1.38)
def width(P, zz, tol=0.0026):
    b = front & (np.abs(z-zz) < tol); return float((P[b,0].max()-P[b,0].min())*1000)
rep = {}
for name, args in VAR.items():
    d = build(*args)
    if name in names: B.shape_key_remove(kb[name])
    k = B.shape_key_add(name=name, from_mix=False); k.value = 0.0
    k.data.foreach_set("co", (P0 + d).astype(np.float32).ravel())
    r = {"max_mm": round(float(np.linalg.norm(d,axis=1).max())*1000, 2), "vertici_mossi": int((np.linalg.norm(d,axis=1) > 1e-5).sum())}
    for lab, zz in (("zigomi 1.573",1.573),("sotto zigomi 1.55",1.55),("bocca 1.5235",1.5235),("sotto bocca 1.508",1.508),("mento 1.49",1.49),("mento 1.48",1.48)):
        r["larghezza_"+lab] = f"{width(P0,zz):.1f} -> {width(P0+d,zz):.1f} mm"
    # zone protette
    lipm = (lip < 0.85); eyem = de < 0.020
    r["labbra_max_mm"] = round(float(np.linalg.norm(d[lipm],axis=1).max())*1000, 3)
    r["palpebre_max_mm"] = round(float(np.linalg.norm(d[eyem],axis=1).max())*1000, 3)
    r["sopra_occhi_max_mm"] = round(float(np.linalg.norm(d[z > 1.59],axis=1).max())*1000, 3)
    r["collo_max_mm_z<1.44"] = round(float(np.linalg.norm(d[z < 1.44],axis=1).max())*1000, 3)
    # continuità: differenza massima del delta fra vertici adiacenti
    g = np.linalg.norm(d[edges[:,0]] - d[edges[:,1]], axis=1); r["gradiente_max_mm_per_spigolo"] = round(float(g.max())*1000, 3)
    # mandibola con jawOpen: il delta non deve cambiare la cinematica (chiave additiva) -> misura apertura mento con jawOpen=1 prima/dopo
    dj = co(kb["jawOpen"]) - P0; mid = front & (np.abs(x) < 0.0025) & (z < 1.49)
    r["jawOpen_mento_dz_mm"] = f"{dj[mid,2].mean()*1000:.2f} (invariato per costruzione: chiave relativa al Basis)"
    rep[name] = r
# mesh di contorno: quanto si muove la pelle vicino ai loro vertici
from mathutils.kdtree import KDTree
kd = KDTree(N)
for i, c in enumerate(P0): kd.insert(c, i)
kd.balance()
dA = co(kb["LYRA_V1_B"]) - P0
foll = {}
for on in ("Genesis 9 Eyelashes Mesh", "G9 Eyebrows Card Style 12 Mesh", "Genesis 9 Tear Mesh", "Genesis 9 Eyes Mesh", "Genesis 9 Mouth Mesh", "Lyra_Capelli_Cards"):
    o = bpy.data.objects[on]; n = len(o.data.vertices); a = np.empty(n*3, np.float32)
    (o.data.shape_keys.key_blocks[0].data if o.data.shape_keys else o.data.vertices).foreach_get("co", a); Q = a.reshape(-1,3)
    step = max(1, n // 3000); m = 0.0
    for q in Q[::step]:
        _, idx, dist = kd.find(q)
        if dist < 0.01: m = max(m, float(np.linalg.norm(dA[idx])))
    foll[on] = round(m*1000, 3)
rep["pelle_vicina_alle_mesh_di_contorno_B_mm"] = foll
print(json.dumps(rep, indent=1, ensure_ascii=False))
bpy.ops.wm.save_mainfile()
print("SAVED", bpy.data.filepath, "keys:", [k.name for k in kb if k.name.startswith("LYRA_V1")])
