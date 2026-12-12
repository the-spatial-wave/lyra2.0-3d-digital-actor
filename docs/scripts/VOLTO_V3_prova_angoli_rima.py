import bpy, os, json, numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
if bpy.data.is_dirty: bpy.ops.wm.revert_mainfile()
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dJ = co(kb["jawOpen"]) - P0; dS = co(kb["mouthSmileLeft"]) - P0 + co(kb["mouthSmileRight"]) - P0
cav_idx = [s.material.name for s in B.material_slots].index("Mouth Cavity"); cav = np.zeros(N, bool)
for p in m.polygons:
    if p.material_index == cav_idx: cav[list(p.vertices)] = True
R = np.where((np.abs(P0[:,0]) < 0.035) & (P0[:,2] > 1.495) & (P0[:,2] < 1.545) & (P0[:,1] < -0.080) & ~cav)[0]
sm = np.linalg.norm(dS, axis=1); out = {}
for s, nm in ((1, "sx"), (-1, "dx")):
    side = R[P0[R,0]*s > 0.010]; c = side[np.argmax(sm[side])]
    out[f"angolo_{nm}"] = {"id": int(c), "x": round(float(P0[c,0])*1000,1), "y": round(float(P0[c,1])*1000,1), "z": round(float(P0[c,2])*1000,2), "smile_mm": round(float(sm[c])*1000,2), "jaw_dz": round(float(dJ[c,2])*1000,1)}
# rima con soglia 3 mm
up = R[dJ[R,2] >= -0.003]; lo = R[dJ[R,2] < -0.003]
kd = KDTree(len(lo)); [kd.insert(Vector(P0[i]), j) for j, i in enumerate(lo)]; kd.balance()
d_up = np.array([kd.find(Vector(P0[i]))[2] for i in up]); seam = up[d_up < 0.003]
cz = np.mean([P0[seam[np.abs(P0[seam,0]) < 0.0025],2]])
out["rima_3mm"] = {"n": int(len(seam)), "x_min": round(float(P0[seam,0].min())*1000,1), "x_max": round(float(P0[seam,0].max())*1000,1), "z_centro": round(float(cz)*1000,2)}
out["angoli_vs_rima_centro_mm"] = round(float(0.5*(out["angolo_sx"]["z"] + out["angolo_dx"]["z"]) - cz*1000), 2)
out["larghezza_bocca_mm"] = round(out["angolo_sx"]["x"] - out["angolo_dx"]["x"], 1)
# profilo della rima (z lungo x) per leggere la curva
prof = {}
for x in range(-22, 23, 2):
    s_ = seam[np.abs(P0[seam,0] - x/1000) < 0.0012]
    if len(s_): prof[x] = round(float(P0[s_,2].mean())*1000 - cz*1000, 2)
out["profilo_rima_dz"] = prof
print("CORN " + json.dumps(out))
