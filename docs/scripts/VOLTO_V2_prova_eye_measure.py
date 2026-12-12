import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2"; os.makedirs(OUT, exist_ok=True)
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); px = px.copy(); px[...,3] = 1
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); im.filepath_raw = os.path.join(OUT, name+".png"); im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)
def up(px, k): return np.repeat(np.repeat(px, k, 0), k, 1)
rep = {}
# 1. texture occhi: iride per colore (blu: b > r*1.15), centro e raggio per metà
T = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\eyes_d.jpg")); H, W = T.shape[:2]
for lab, sl in (("L", slice(0, W//2)), ("R", slice(W//2, W))):
    sub = T[:, sl]; r, g, b = sub[...,0], sub[...,1], sub[...,2]
    iris = (b > r*1.15) & (b > 0.12); ys, xs = np.nonzero(iris)
    cx, cy = xs.mean() + (0 if lab == "L" else W//2), ys.mean(); rad = np.sqrt(iris.sum()/np.pi)
    pupil = (sub.max(-1) < 0.08) & (np.abs(np.arange(sub.shape[1])[None,:] - xs.mean()) < 150) & (np.abs(np.arange(H)[:,None] - cy) < 150)
    rep["iris_"+lab] = {"centro_px": [round(float(cx),1), round(float(cy),1)], "raggio_px": round(float(rad),1), "pupilla_raggio_px": round(float(np.sqrt(pupil.sum()/np.pi)),1),
                        "colore_medio_iride_srgb": [round(float(v),3) for v in sub[iris & ~pupil].mean(0)[:3]]}
    # sclera visibile: raggio del disco chiaro (sclera) attorno
    scl = (sub.min(-1) > 0.55); rep["iris_"+lab]["sclera_raggio_px"] = round(float(np.sqrt(scl.sum()/np.pi)),1)
# 2. UV dell'occhio: dove cade l'iride nella UV (per ciascun occhio), dal mesh
o = bpy.data.objects["Genesis 9 Eyes Mesh"]; m = o.data; uv = m.uv_layers.active.data
n = len(m.vertices); co = np.empty(n*3, np.float32); m.vertices.foreach_get("co", co); co = co.reshape(-1,3)
mw = np.array(o.matrix_world); cw = co @ mw[:3,:3].T + mw[:3,3]
for side, sgn in (("L", 1), ("R", -1)):
    us = []; 
    for p in m.polygons:
        if p.material_index != 1: continue
        if all(sgn*cw[v,0] > 0 for v in p.vertices):
            for li in p.loop_indices: us.append(tuple(uv[li].uv))
    us = np.array(us); rep["uv_occhio_"+side] = {"u": [round(float(us[:,0].min()),3), round(float(us[:,0].max()),3)], "v": [round(float(us[:,1].min()),3), round(float(us[:,1].max()),3)], "centro_bulbo_mondo_mm": np.round(cw[(sgn*cw[:,0] > 0)].mean(0)*1000, 1).tolist(), "raggio_bulbo_mm": round(float((cw[(sgn*cw[:,0] > 0)].max(0)-cw[(sgn*cw[:,0] > 0)].min(0)).max()/2*1000), 2)}
# 3. ritagli: riferimento e render, zona occhi
FT = load(os.path.join(WS, r"references\moodboard\lyra2_face_transfer_source_v01.png"))
save("ref_facetransfer_occhi_x6", up(FT[135:185, 170:300], 6))
for nm in ("orig_neutro_front", "C_neutro_front", "orig_riposo_front", "orig_D_front"):
    R = load(os.path.join(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v1", nm+".png"))
    save("render_"+nm+"_occhi_x3", up(R[300:420, 190:510], 3))
# campioni di colore iride nel riferimento (pixel intorno al centro dell'iride, da stimare a vista: FT occhio sx ~ (x=205,y=160), dx ~ (x=268,y=160))
for lab, (x0, y0) in (("ref_L", (205, 160)), ("ref_R", (268, 160))):
    patch = FT[y0-3:y0+4, x0-3:x0+4, :3]; rep["colore_rif_"+lab] = [round(float(v),3) for v in patch.reshape(-1,3).mean(0)]
print(json.dumps(rep, indent=1))
