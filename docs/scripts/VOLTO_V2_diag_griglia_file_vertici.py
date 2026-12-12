import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dB = np.linalg.norm(co(kb["eyeBlinkLeft"])-P0, axis=1) + np.linalg.norm(co(kb["eyeBlinkRight"])-P0, axis=1)
dS = np.linalg.norm(co(kb["eyeSquintLeft"])-P0, axis=1) + np.linalg.norm(co(kb["eyeSquintRight"])-P0, axis=1)
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885]); de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1))
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
front = P0[:,1] < -0.05
up = np.where((dB > 0.006) & (de > 0.0129) & (de < 0.0136) & (P0[:,2] > 1.5885) & front)[0]
lo = np.where((dS > 0.003) & (de < 0.0145) & (P0[:,2] < 1.5885) & front)[0]
out = {}
for nm, sel in (("up", up), ("lo", lo)):
    for side, sgn in (("L", 1), ("R", -1)):
        rows = sorted([(round(vuv[v][1],4), round(vuv[v][0],3), round(dB[v]*1000,1), round(dS[v]*1000,1), round(de[v]*1000,1), int(v)) for v in sel if v in vuv and P0[v,0]*sgn > 0])
        out[nm+side] = rows
print(json.dumps(out)); print("ROWS DONE")
