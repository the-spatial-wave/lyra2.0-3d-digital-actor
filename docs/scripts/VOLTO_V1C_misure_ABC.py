import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend")
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); x, y, z = P0[:,0], P0[:,1], P0[:,2]; ax = np.abs(x)
nrm = np.empty(N*3, np.float32); B.data.vertices.foreach_get("normal", nrm); NR = nrm.reshape(-1,3).astype(np.float64)
front = (y < -0.015) & (z > 1.38)
def width(P, zz, tol=0.0026):
    b = front & (np.abs(z-zz) < tol); return round(float((P[b,0].max()-P[b,0].min())*1000), 1)
zy = (np.abs(ax-0.056) < 0.006) & (np.abs(z-1.571) < 0.009) & (y < -0.03)
hol = (np.abs(ax-0.047) < 0.008) & (np.abs(z-1.543) < 0.008) & (y < -0.03)
rep = {"valori_chiavi": {k.name: k.value for k in kb if k.name.startswith("LYRA_V1")}, "dirty": bpy.data.is_dirty}
for v in ("A", "B", "C"):
    d = co(kb["LYRA_V1_"+v]) - P0; r = {}
    for lab, zz in (("zig 1.573",1.573),("sotto 1.55",1.55),("bocca 1.5235",1.5235),("-15 1.508",1.508),("mento 1.49",1.49),("mento 1.48",1.48),("mento 1.47",1.47)):
        r[lab] = f"{width(P0,zz)} -> {width(P0+d,zz)}"
    nd = (d*NR).sum(1); r["zig_n"] = round(float(nd[zy].mean()*1000), 2); r["hol_n"] = round(float(nd[hol].mean()*1000), 2)
    # punto del mento: vertice frontale più basso (y < -0.05) e sua risalita
    sel = (ax < 0.006) & (y < -0.05) & (z > 1.43) & (z < 1.50); i = np.where(sel)[0][np.argmin(z[sel])]
    r["punta_mento_basis_mm"] = [round(float(P0[i,1])*1000,1), round(float(P0[i,2])*1000,1)]
    P = P0 + d; j = np.where(sel)[0][np.argmin(P[sel,2])]
    r["punta_mento_dz_mm"] = round(float(P[sel,2].min()-P0[sel,2].min())*1000, 2); r["punta_mento_dy_mm"] = round(float(d[i,1])*1000, 2)
    # profilo sotto il mento: curva y(z) al centro, basis vs variante, per cercare gradini (z 1.43–1.50)
    c = (ax < 0.004) & (y < -0.01) & (z > 1.43) & (z < 1.50)
    idx = np.where(c)[0]; order = idx[np.argsort(z[idx])]
    r["profilo_centrale_z_y_mm"] = [[round(float(z[i])*1000,1), round(float(y[i])*1000,1), round(float((y[i]+d[i,1]))*1000,1), round(float((z[i]+d[i,2]))*1000,1)] for i in order]
    rep[v] = r
print(json.dumps(rep, indent=0, ensure_ascii=False))
