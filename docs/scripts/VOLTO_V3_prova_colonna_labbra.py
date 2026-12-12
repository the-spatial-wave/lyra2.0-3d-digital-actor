import bpy, os, json, gzip, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; LIB = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Base\Morphs\Daz 3D"
if bpy.data.is_dirty: bpy.ops.wm.revert_mainfile()
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dJ = co(kb["jawOpen"]) - P0; dPP = co(kb["viseme_PP"]) - P0; dSm = co(kb["mouthSmileLeft"]) - P0 + co(kb["mouthSmileRight"]) - P0
def dsf(rel):
    raw = open(os.path.join(LIB, rel), "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    mod = json.loads(raw)["modifier_library"][0]; d = np.zeros((N, 3))
    for i, x, y, z in mod["morph"]["deltas"]["values"]: d[int(i)] = (x, -z, y)
    return d*0.01
U = dsf(r"Head Asymmetry\head_bs_AsymmetryLipUpperThicknessLeft.dsf") + dsf(r"Head Asymmetry\head_bs_AsymmetryLipUpperThicknessRight.dsf")
L = dsf(r"Head Asymmetry\head_bs_AsymmetryLipLowerThicknessLeft.dsf") + dsf(r"Head Asymmetry\head_bs_AsymmetryLipLowerThicknessRight.dsf")
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
im = bpy.data.images.load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg"), check_existing=False); w, h = im.size; Hd = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1]; bpy.data.images.remove(im)
sel = np.where((np.abs(P0[:,0]) < 0.0015) & (P0[:,1] < -0.085) & (P0[:,2] > 1.500) & (P0[:,2] < 1.550))[0]
rows = []
for i in sel[np.argsort(-P0[sel,2])]:
    c = Hd[int((1-vuv[i][1])*h) % h, int(vuv[i][0]*w) % w, :3] if i in vuv else (0,0,0)
    rows.append([int(i), round(P0[i,2]*1000,1), round(P0[i,1]*1000,1), round(dJ[i,2]*1000,1), round(dPP[i,2]*1000,1), round(np.linalg.norm(U[i])*1000,2), round(np.linalg.norm(L[i])*1000,2), round(float(c[0]-0.5*(c[1]+c[2])),3)])
print("PROBE " + json.dumps({"cols": "id z y jaw_dz PP_dz U L red", "rows": rows}))
# anche la bocca interna: estremi
Mo = bpy.data.objects["Genesis 9 Mouth Mesh"]; q = np.empty(len(Mo.data.vertices)*3, np.float32); Mo.data.vertices.foreach_get("co", q); Q = q.reshape(-1,3)
c = (np.abs(Q[:,0]) < 0.004); print("MOUTH " + json.dumps({"n_centro": int(c.sum()), "y_min_centro": round(float(Q[c,1].min())*1000,1), "z_at_front": sorted(set(round(float(z)*1000) for z in Q[c & (Q[:,1] < Q[c,1].min()+0.003), 2]))}))
