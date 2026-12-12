"""V35-A1: texture testa v35 = pelle V4 (stessa formula di VOLTO_V4_texture_pelle_labbra_v80.py) con le LABBRA di v78.
Sola lettura di v78 (nessun salvataggio .blend). Scrive due candidati nella cartella d'uscita:
  A = labbra identiche a v78 (head_d_v2 / head_r originali) dentro la maschera V4 del vermiglio;
  B = labbra con il solo tono globale della pelle V4 (S +0,06, V x0,95), senza i ritocchi specifici V4 delle labbra.
Le maschere si calcolano sulla Basis NON integrata (come V4): va eseguito prima dell'integrazione delle chiavi d'identita'.
Uso: blender -b --factory-startup blender/realtime/lyra2_REALTIME_v78_sguardo_x128.blend --python docs/scripts/V35_A1_texture_testa.py -- <cartella_uscita>
"""
import bpy, os, sys, json, numpy as np, colorsys
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUTD = sys.argv[-1]; os.makedirs(OUTD, exist_ok=True); T4 = OUTD
V11 = os.path.join(WS, r"exports\glb\textures_v11_L3b"); V12 = os.path.join(WS, r"exports\glb\textures_v12_V2")
assert bpy.data.filepath.endswith("lyra2_REALTIME_v78_sguardo_x128.blend")
rep = {}
# ---- helper immagini ----
def load(p):
    im = bpy.data.images.load(p, check_existing=False); im.colorspace_settings.name = "Non-Color"; w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, cs):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=False); im.pixels = np.ascontiguousarray(np.clip(px, 0, 1)[::-1]).ravel().tolist(); p = os.path.join(T4, name + ".jpg"); im.filepath_raw = p; im.file_format = "JPEG"; im.save(quality=95); bpy.data.images.remove(im)
    im = bpy.data.images.load(p, check_existing=True); im.colorspace_settings.name = cs; return im
def box(a, r):
    c = np.cumsum(np.cumsum(np.pad(a, ((r+1, r), (r+1, r)), mode="edge"), 0), 1); return (c[2*r+1:, 2*r+1:] - c[:-2*r-1, 2*r+1:] - c[2*r+1:, :-2*r-1] + c[:-2*r-1, :-2*r-1])/((2*r+1)**2)
def to_hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn; v = mx; s = np.where(mx > 1e-6, d/np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[...,0], rgb[...,1], rgb[...,2]; h = np.zeros_like(mx); nz = d > 1e-6
    hr = ((g - b)/np.maximum(d, 1e-6)) % 6; hg = (b - r)/np.maximum(d, 1e-6) + 2; hb = (r - g)/np.maximum(d, 1e-6) + 4
    h = np.where(mx == r, hr, np.where(mx == g, hg, hb)); h = np.where(nz, h/6.0, 0); return h, s, v
def to_rgb(h, s, v):
    i = np.floor(h*6).astype(int) % 6; f = h*6 - np.floor(h*6); p = v*(1-s); q = v*(1-s*f); t = v*(1-s*(1-f))
    r = np.choose(i, [v, q, p, p, t, v]); g = np.choose(i, [t, v, v, q, p, p]); b = np.choose(i, [p, p, t, v, v, q]); return np.stack([r, g, b], -1)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
# ---- trasformazione GLOBALE pelle (identica su tutte le mappe) ----
def skin_global(rgb):
    h, s, v = to_hsv(rgb); wl = np.clip((v - 0.35)/0.25, 0, 1)      # non tocca trucco/narici scure
    return to_rgb(h, np.clip(s + 0.06*wl, 0, 1), v*0.95)
# ---- mesh / UV della testa ----
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; N = len(m.vertices); P = np.empty(N*3, np.float32); m.vertices.foreach_get("co", P); P = P.reshape(-1, 3).astype(np.float64)
names = [s.material.name for s in B.material_slots]; hid = names.index("Head"); cid = names.index("Mouth Cavity"); uvl = m.uv_layers.active.data
vuv = {}; hpolys = []
for p in m.polygons:
    if p.material_index == hid:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
        hpolys.append(([int(v) for v in p.vertices], [tuple(uvl[li].uv) for li in p.loop_indices]))
Hd = load(os.path.join(V12, "head_d_v2.jpg")); HH, HW = Hd.shape[:2]
# pesi di zona per vertice (simmetrici in |x|, solo cromatici/roughness; 0 sotto z 1,47)
ax = np.abs(P[:,0]); z = P[:,2]; y = P[:,1]
front = y < -0.060
w_zig = np.exp(-0.5*(((ax - 0.040)/0.016)**2 + ((z - 1.556)/0.016)**2))*front
w_t = np.maximum(ss(0.0, 1.0, (z > 1.600)*(1 - ss(0.030, 0.045, ax))*front), (1 - ss(0.010, 0.016, ax))*(z > 1.530)*(z < 1.600)*front)
w_t = np.where(ax < 0.045, w_t, 0.0)
low = ss(1.45, 1.47, z); w_zig *= low; w_t *= low
# rasterizza pesi per vertice -> texture (grid 512, poi upsample)
G = 512
def raster(vals, polys, grid=G, default=0.0):
    img = np.full((grid, grid), default, np.float32)
    for verts, uvs in polys:
        pts = np.array([(u*grid, (1-v)*grid) for u, v in uvs]); vv = np.array([vals[i] for i in verts])
        x0, y0 = np.floor(pts.min(0)).astype(int); x1, y1 = np.ceil(pts.max(0)).astype(int)
        if x1 - x0 > grid//4 or y1 - y0 > grid//4: continue
        ys, xs = np.mgrid[max(y0,0):min(y1+1,grid), max(x0,0):min(x1+1,grid)]; pc = np.stack([xs.ravel()+0.5, ys.ravel()+0.5], 1)
        for tri in ((0, 1, 2), (0, 2, 3)) if len(pts) == 4 else ((0, 1, 2),):
            a, b_, c = pts[list(tri)]; d = (b_[1]-c[1])*(a[0]-c[0]) + (c[0]-b_[0])*(a[1]-c[1])
            if abs(d) < 1e-9: continue
            l1 = ((b_[1]-c[1])*(pc[:,0]-c[0]) + (c[0]-b_[0])*(pc[:,1]-c[1]))/d; l2 = ((c[1]-a[1])*(pc[:,0]-c[0]) + (a[0]-c[0])*(pc[:,1]-c[1]))/d; l3 = 1 - l1 - l2
            inside = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
            val = l1*vv[tri[0]] + l2*vv[tri[1]] + l3*vv[tri[2]]
            img[ys.ravel()[inside], xs.ravel()[inside]] = val[inside]
    return img
def up(img):  # 512 -> 2048 con sfumatura
    big = np.kron(img, np.ones((HH//G, HW//G), np.float32)); return box(big, 6)
Wz = up(raster(w_zig, hpolys)); Wt = up(raster(w_t, hpolys)); Wh = up(raster(np.ones(N), hpolys)) > 0.5    # Wh = isole UV della testa
rep["zone_px"] = {"zigomi>0.3": int((Wz > 0.3).sum()), "tzone>0.3": int((Wt > 0.3).sum())}
# ---- vermiglio dalla mesh: vertici con tonalita' labbra, poligoni rasterizzati ----
cav = np.zeros(N, bool)
for p in m.polygons:
    if p.material_index == cid: cav[list(p.vertices)] = True
def hue_of(vi):
    u, v = vuv[vi]; c = Hd[int((1-v)*HH) % HH, int(u*HW) % HW, :3]; h, s, _ = colorsys.rgb_to_hsv(*c); h *= 360; return (h if h < 180 else h - 360), s
lipbox = (ax < 0.035) & (z > 1.495) & (z < 1.545) & (y < -0.080) & ~cav
verm = np.zeros(N, bool)
for i in np.where(lipbox)[0]:
    if i in vuv:
        h, s = hue_of(i); verm[i] = (-6 < h < 9) and s > 0.15
kb = m.shape_keys.key_blocks; J = np.empty(N*3, np.float32); kb["jawOpen"].data.foreach_get("co", J); dJz = J.reshape(-1,3)[:,2] - P[:,2]
lip_polys = [(vs, uvs) for vs, uvs in hpolys if sum(verm[v] for v in vs) >= 3]
upper_v = verm & (dJz >= -0.003); lower_v = verm & (dJz < -0.003)
Ml = up(raster(verm.astype(float), lip_polys)); Ml = np.clip(box(np.clip(Ml*1.3, 0, 1), 3), 0, 1)        # maschera labbra, bordo sfumato ~6+ px
Mu = up(raster(upper_v.astype(float), lip_polys)); Mu = np.clip(box(Mu, 3), 0, 1)
rep["labbra"] = {"vertici_vermiglio": int(verm.sum()), "poligoni": len(lip_polys), "px_maschera>0.5": int((Ml > 0.5).sum())}

# ---- pelle V4 (identica a V4) ----
orig = Hd[..., :3].copy(); out = skin_global(orig)
h, s, v = to_hsv(out); h = (h - (3/360)*Wz) % 1.0; s = np.clip(s + 0.05*Wz, 0, 1); skin = to_rgb(h, s, v)
Hr = load(os.path.join(V11, "head_r.jpg")); r0 = Hr[..., 0]
mult = np.where(Wh, 0.93, 1.0)*(1 - 0.19*Wt)*(1 - 0.09*Wz); r4 = r0*mult
M = Ml[..., None]
cand = {"A": (skin*(1 - M) + orig*M, r4*(1 - Ml) + r0*Ml), "B": (skin*(1 - M) + skin_global(orig)*M, r4*(1 - Ml) + r0*Ml)}
for k, (d, r) in cand.items():
    D = Hd.copy(); D[..., :3] = d; R = np.repeat(r[..., None], 4, -1); R[..., 3] = 1
    save(f"head_d_v35{k}", D, "sRGB"); save(f"head_r_v35{k}", R, "Non-Color")
# confronto con head_d_v4 fuori maschera (deve essere ~0 a parte la compressione JPEG)
H4 = load(os.path.join(WS, r"exports\glb\textures_v14_V4\head_d_v4.jpg"))[..., :3]
far = box((Ml > 0.001).astype(np.float32), 4) < 1e-6
rep["diff_vs_v4_fuori_labbra_max"] = round(float(np.abs(skin[far] - H4[far]).max()), 4)
rep["diff_vs_v4_fuori_labbra_p99"] = round(float(np.percentile(np.abs(skin[far] - H4[far]), 99)), 4)
ys, xs = np.where(Ml > 0.02); y0, y1, x0, x1 = max(ys.min()-40, 0), ys.max()+40, max(xs.min()-60, 0), xs.max()+60
rep["bbox_labbra_px"] = [int(y0), int(y1), int(x0), int(x1)]
crops = [orig, H4, cand["A"][0], cand["B"][0]]
row = np.concatenate([c[y0:y1, x0:x1] for c in crops], 1)
save("crop_labbra_v78_v4_A_B", np.concatenate([row, np.ones(row.shape[:2] + (1,), np.float32)], -1), "sRGB")
def med(img, m):
    hh, ss_, vv = to_hsv(img[m]); return [round(float(np.median(hh))*360, 1), round(float(np.median(ss_)), 3), round(float(np.median(vv)), 3)]
lipm = Ml > 0.5
ring = (box(lipm.astype(np.float32), 12) > 0.01) & (Ml < 0.02) & Wh
rep["HSV_labbra"] = {k: med(im, lipm) for k, im in (("v78", orig), ("v4", H4), ("A", cand["A"][0]), ("B", cand["B"][0]))}
rep["HSV_pelle_attorno"] = {k: med(im, ring) for k, im in (("v78", orig), ("v4", H4), ("A", cand["A"][0]), ("B", cand["B"][0]))}
rep["roughness_labbra"] = {"v78": round(float(r0[lipm].mean()), 3), "v35": round(float((r4*(1 - Ml) + r0*Ml)[lipm].mean()), 3)}
json.dump(rep, open(os.path.join(OUTD, "v35_A1.json"), "w"), indent=1, default=float)
print("V35_A1 OK", json.dumps(rep))
