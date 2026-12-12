import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
WIP = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend"); assert bpy.data.filepath == WIP
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); x, y, z = P0[:,0], P0[:,1], P0[:,2]
nrm = np.empty(N*3, np.float32); B.data.vertices.foreach_get("normal", nrm); NR = nrm.reshape(-1,3).astype(np.float64)
DAZ = np.load(os.path.join(SCR, "daz_face_morphs.npy"))   # copia durevole: docs/scripts/VOLTO_V1_daz_face_morphs.npy
def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t*t*(3-2*t)
def gauss(d, r): return np.exp(-0.5*(d/r)**2)
w_top = 1 - ss(1.555, 1.580, z); w_neck = ss(1.440, 1.470, z); w_front = 1 - ss(-0.012, 0.012, y); w_face = w_top*w_neck*w_front
lip = np.sqrt((x/0.034)**2 + ((z-1.5255)/0.020)**2); w_lip = ss(0.85, 1.25, lip)
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885])
de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1)); w_eye = ss(0.020, 0.030, de); w_prot = w_lip*w_eye
ax = np.abs(x); sgn = np.sign(x)
g_lat = ss(0.015, 0.045, ax); w_jaw = ss(1.470, 1.495, z)*(1-ss(1.545, 1.575, z))
taper = np.zeros((N,3)); taper[:,0] = -sgn*g_lat*w_jaw
def blob(cx, cz, r, front=-0.03):
    d = np.sqrt((ax-cx)**2 + (z-cz)**2); return gauss(d, r)*(1-ss(front, front+0.02, y))
hollow = blob(0.047, 1.543, 0.014); zyg_old = blob(0.057, 1.571, 0.011); chin_soft = blob(0.030, 1.488, 0.012)
# nuovo termine zigomo con maschera propria (non tagliata da w_top)
w_ztop = 1 - ss(1.585, 1.600, z)
zyg_new = blob(0.055, 1.573, 0.012) * w_ztop * w_neck * w_front * w_prot
# accorciamento mento: spinta verso l'alto attorno alla punta del mento
front = (y < -0.015) & (z > 1.38)
chin_tip_z = float(z[front & (ax < 0.004)].min()); print("punta mento z", round(chin_tip_z,4))
chin_up = gauss(np.sqrt((ax/1.6)**2 + (z-chin_tip_z)**2), 0.014) * (1-ss(-0.04, -0.02, y)) * w_front * w_prot
# misure
def width(P, zz, tol=0.0026):
    b = front & (np.abs(z-zz) < tol); return float((P[b,0].max()-P[b,0].min())*1000)
zy = (np.abs(ax-0.056) < 0.006) & (np.abs(z-1.571) < 0.009) & (y < -0.03)
hol = (np.abs(ax-0.047) < 0.008) & (np.abs(z-1.543) < 0.008) & (y < -0.03)
LV = (("zig",1.573),("sotto",1.55),("bocca",1.5235),("-15",1.508),("mento",1.49))
def meas(d):
    r = {k: round(width(P0+d, zz) - width(P0, zz), 1) for k, zz in LV}
    nd = (d*NR).sum(1); r["zig_n"] = round(float(nd[zy].mean()*1000), 2); r["hol_n"] = round(float(nd[hol].mean()*1000), 2)
    r["max"] = round(float(np.linalg.norm(d,axis=1).max())*1000, 2)
    mid = front & (ax < 0.004) & (z < 1.49); r["mento_dz"] = round(float(d[mid,2].max()*1000), 2)
    return r
base = {k: round(width(P0, zz), 1) for k, zz in LV}; print("BASE", base)
M = (w_face*w_prot)[:,None]
terms = {"FaceHeart+1": DAZ[0]*M, "FaceRound+1": DAZ[1]*M, "FaceSquare+1": DAZ[2]*M, "CheekSize+1": DAZ[3]*M,
         "taper 1mm": taper*0.001*M, "hollow 1mm": -NR*(hollow*0.001)[:,None]*M, "zyg_old 1mm": NR*(zyg_old*0.001)[:,None]*M,
         "zyg_new 1mm": NR*(zyg_new*0.001)[:,None], "chin_soft 1mm": -NR*(chin_soft*0.001)[:,None]*M,
         "chin_up 1mm": np.stack([np.zeros(N), np.zeros(N), chin_up*0.001], 1)*w_neck[:,None]}
for n, d in terms.items(): print(f"{n:14s}", meas(d))
# punto di partenza dell'utente
def build(dw, k_taper, k_hollow, k_zyg, k_chin_soft, k_chin_up):
    d = sum(wv*DAZ[i] for i, wv in enumerate(dw)) + taper*k_taper - NR*(hollow*k_hollow)[:,None] - NR*(chin_soft*k_chin_soft)[:,None]
    d = d*M + NR*(zyg_new*k_zyg)[:,None] + np.stack([np.zeros(N), np.zeros(N), chin_up*k_chin_up*w_neck], 1)
    return d
C0 = build([0.40, 0.15, -0.40, 0.15], 0.0025, 0.0, 0.0015, 0.0, 0.0)
print("C0 utente   ", meas(C0))
C0b = build([0.40, 0.15, -0.40, 0.15], 0.0025, 0.0, 0.0015, 0.0, 0.0018)
print("C0 + mento  ", meas(C0b))
np.save(os.path.join(SCR, "c_fields.npy"), np.stack([zyg_new, chin_up*w_neck], 0))
