import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend")
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); x, y, z = P0[:,0], P0[:,1], P0[:,2]; ax = np.abs(x); sgn = np.sign(x)
nrm = np.empty(N*3, np.float32); B.data.vertices.foreach_get("normal", nrm); NR = nrm.reshape(-1,3).astype(np.float64)
DAZ = np.load(os.path.join(SCR, "daz_face_morphs.npy"))   # copia durevole: docs/scripts/VOLTO_V1_daz_face_morphs.npy
def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t*t*(3-2*t)
def gauss(d, r): return np.exp(-0.5*(d/r)**2)
w_top = 1 - ss(1.555, 1.580, z); w_neck = ss(1.440, 1.470, z); w_front = 1 - ss(-0.012, 0.012, y); w_face = w_top*w_neck*w_front
lip = np.sqrt((x/0.034)**2 + ((z-1.5255)/0.020)**2); w_lip = ss(0.85, 1.25, lip)
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885])
de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1)); w_eye = ss(0.020, 0.030, de); w_prot = w_lip*w_eye
M = (w_face*w_prot)[:,None]; g_lat = ss(0.015, 0.045, ax)
def blob(cx, cz, r, front=-0.03):
    d = np.sqrt((ax-cx)**2 + (z-cz)**2); return gauss(d, r)*(1-ss(front, front+0.02, y))
zyg = blob(0.055, 1.573, 0.012)*(1 - ss(1.585, 1.600, z))*w_neck*w_front*w_prot
chin_up = gauss(np.sqrt((ax/1.6)**2 + (z-1.4768)**2 + ((y+0.050)/1.5)**2), 0.014)*w_front*w_prot*w_neck
front = (y < -0.015) & (z > 1.38)
def width(P, zz, tol=0.0026):
    b = front & (np.abs(z-zz) < tol); return float((P[b,0].max()-P[b,0].min())*1000)
zy = (np.abs(ax-0.056) < 0.006) & (np.abs(z-1.571) < 0.009) & (y < -0.03); hol = (np.abs(ax-0.047) < 0.008) & (np.abs(z-1.543) < 0.008) & (y < -0.03)
sel = (ax < 0.006) & (y < -0.05) & (z > 1.43) & (z < 1.50)
def build(dw, k_taper, top, k_zyg, k_chin):
    w_jaw = ss(1.470, 1.495, z)*(1-ss(top[0], top[1], z)); taper = np.zeros((N,3)); taper[:,0] = -sgn*g_lat*w_jaw
    d = (sum(wv*DAZ[i] for i, wv in enumerate(dw)) + taper*k_taper)*M + NR*(zyg*k_zyg)[:,None] + np.stack([np.zeros(N), np.zeros(N), chin_up*k_chin], 1)
    return d
def meas(d):
    r = {k: round(width(P0+d, zz), 1) for k, zz in (("zig",1.573),("sotto",1.55),("bocca",1.5235),("-15",1.508),("mento49",1.49),("mento48",1.48))}
    nd = (d*NR).sum(1); r["zig_n"] = round(float(nd[zy].mean()*1000), 2); r["hol_n"] = round(float(nd[hol].mean()*1000), 2)
    P = P0+d; r["punta_dz"] = round(float(P[sel,2].min()-P0[sel,2].min())*1000, 2); r["max"] = round(float(np.linalg.norm(d,axis=1).max())*1000, 2)
    return r
CANDS = {
 "C1 attuale": ([0.40, 0.15, -0.40, 0.15], 0.0025, (1.545, 1.575), 0.0015, 0.0),
 "C2 taper basso 3.0, zyg 2.0": ([0.40, 0.15, -0.40, 0.15], 0.0030, (1.535, 1.565), 0.0020, 0.0018),
 "C3 C2 + guance +": ([0.40, 0.20, -0.40, 0.25], 0.0030, (1.535, 1.565), 0.0020, 0.0018),
 "C4 taper 3.5 basso": ([0.40, 0.20, -0.40, 0.25], 0.0035, (1.530, 1.560), 0.0020, 0.0018),
 "C5 taper 3.0 molto basso": ([0.40, 0.20, -0.40, 0.25], 0.0030, (1.525, 1.555), 0.0020, 0.0018),
}
print("base", meas(np.zeros((N,3))))
for n, a in CANDS.items(): print(n, meas(build(*a)))
