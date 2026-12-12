import bpy, os, json, math, time, numpy as np, colorsys
from mathutils import Vector
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"; OUT = os.path.join(SCR, "v4f"); os.makedirs(OUT, exist_ok=True)
V11 = os.path.join(WS, r"exports\glb\textures_v11_L3b"); V12 = os.path.join(WS, r"exports\glb\textures_v12_V2"); T4 = os.path.join(WS, r"exports\glb\textures_v14_V4"); os.makedirs(T4, exist_ok=True)
V79 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v79_labbra.blend"); V80 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v80_pelle.blend")
assert bpy.data.filepath == V79
if bpy.data.is_dirty: bpy.ops.wm.revert_mainfile()
bpy.ops.wm.save_as_mainfile(filepath=V80, copy=False); assert bpy.data.filepath == V80
rep = {"v80": V80}
# ---- tag colorspace corretti (bug v79: _r_v3 salvate come sRGB) ----
for nm in ("head_r_v3.jpg", "mouth_r_v3.jpg"): bpy.data.images[nm].colorspace_settings.name = "Non-Color"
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
# ---- DIFFUSE testa V4 ----
rgb = Hd[..., :3].copy(); out = skin_global(rgb)
h, s, v = to_hsv(out)
# zigomi: +S 0,05 e tonalita' -3 gradi (piu' rosa), nessun cambio di valore
h = (h - (3/360)*Wz) % 1.0; s = np.clip(s + 0.05*Wz, 0, 1); out = to_rgb(h, s, v)
# labbra: piu' calde (verso 10-12 gradi), piu' sature, un po' piu' scure, 30% verso corallo; labbro sup/inf equalizzati al 50%
h, s, v = to_hsv(out); h = (h + (7/360)*Ml) % 1.0; s = np.clip(s + 0.14*Ml, 0, 1); v = v*(1 - 0.12*Ml)
lips = to_rgb(h, s, v); coral = np.array([0.80, 0.43, 0.38], np.float32); lips = lips*(1 - 0.30) + coral*0.30*(lips.mean(-1, keepdims=True)/np.maximum(coral.mean(), 1e-6)).clip(0.7, 1.15)
vm_u = float((v*Mu*(Ml > 0.5)).sum()/max(1, (Mu*(Ml > 0.5)).sum())); vm_l = float((v*(1-Mu)*(Ml > 0.5)).sum()/max(1, ((1-Mu)*(Ml > 0.5)).sum())); target = 0.5*(vm_u + vm_l)
gain = np.where(Mu > 0.5, target/max(vm_u, 1e-6), target/max(vm_l, 1e-6)); gain = 1 + 0.5*(gain - 1)
lips = lips*gain[..., None]
out = out*(1 - Ml[..., None]) + lips*Ml[..., None]
rep["labbra"]["V_sup_inf_prima"] = [round(vm_u, 3), round(vm_l, 3)]
Hd4 = Hd.copy(); Hd4[..., :3] = out
# ---- ROUGHNESS testa V4 (da head_r.jpg originale) ----
Hr = load(os.path.join(V11, "head_r.jpg")); r0 = Hr[..., 0]
mult = np.where(Wh, 0.93, 1.0)*(1 - 0.19*Wt)*(1 - 0.09*Wz)          # T-zone ~0,52, zigomi ~0,58, resto ~0,64
r4 = r0*mult; r4 = r4*(1 - Ml) + 0.28*Ml
Hr4 = np.repeat(r4[..., None], 4, -1); Hr4[..., 3] = 1
rep["roughness"] = {"testa_q50_prima": round(float(np.median(r0[Wh])), 3), "testa_q50_dopo": round(float(np.median(r4[Wh])), 3), "tzone_media": round(float(r4[Wt > 0.5].mean()), 3), "zigomi_media": round(float(r4[Wz > 0.5].mean()), 3), "labbra_media": round(float(r4[Ml > 0.5].mean()), 3)}
# ---- continuita' giunzione testa/corpo: campiona colore ai vertici vicini alla cucitura, prima e dopo ----
Bd = load(os.path.join(V11, "body_d.jpg")); Bd4 = Bd.copy(); Bd4[..., :3] = skin_global(Bd[..., :3])
bid = names.index("Body"); buv = {}
for p in m.polygons:
    if p.material_index == bid:
        for vi, li in zip(p.vertices, p.loop_indices): buv[vi] = tuple(uvl[li].uv)
def samp(img, uvd, idxs):
    HHi, WWi = img.shape[:2]; c = [img[int((1-uvd[i][1])*HHi) % HHi, int(uvd[i][0]*WWi) % WWi, :3] for i in idxs if i in uvd]; return np.array(c).mean(0)
hs = [i for i in vuv if 1.39 < P[i,2] < 1.43]; bs = [i for i in buv if 1.39 < P[i,2] < 1.43]
pre = samp(Hd, vuv, hs) - samp(Bd, buv, bs); post = samp(Hd4, vuv, hs) - samp(Bd4, buv, bs)
rep["giunzione_testa_corpo"] = {"n_vertici": [len(hs), len(bs)], "testa_meno_corpo_prima": [round(float(x), 4) for x in pre], "dopo": [round(float(x), 4) for x in post], "zone_alla_giunzione_max": round(float(max(w_zig[hs].max() if hs else 0, w_t[hs].max() if hs else 0)), 4)}
# ---- salva tutte le mappe V4 ----
imgs = {}
imgs["head_d_v4"] = save("head_d_v4", Hd4, "sRGB"); imgs["head_r_v4"] = save("head_r_v4", Hr4, "Non-Color"); imgs["body_d_v4"] = save("body_d_v4", Bd4, "sRGB")
for part in ("arms", "legs", "fingernails"):
    px = load(os.path.join(V11, part + "_d.jpg")); px[..., :3] = skin_global(px[..., :3]); imgs[part + "_d_v4"] = save(part + "_d_v4", px, "sRGB")
for part in ("body", "arms", "legs"):
    px = load(os.path.join(V11, part + "_r.jpg")); px[..., :3] *= 0.93; imgs[part + "_r_v4"] = save(part + "_r_v4", px, "Non-Color")
stats = {}
for k, im in imgs.items():
    if k.endswith("_d_v4"):
        px = load(im.filepath)[..., :3][::16, ::16].reshape(-1, 3); hh, s_, v_ = to_hsv(px); stats[k] = {"H": round(float(np.median(hh))*360, 1), "S": round(float(np.median(s_)), 3), "V": round(float(np.median(v_)), 3)}
rep["diffuse_dopo_mediane"] = stats
# ---- assegnazione materiali (set A = v79, set B = V4) ----
def tex_nodes(mat):
    return {l.to_socket.name: n for n in bpy.data.materials[mat].node_tree.nodes if n.type == "TEX_IMAGE" and n.image for l in n.outputs[0].links}
SETA = {}; SETB = {}
for mat, d, r in (("Head", "head_d_v4", "head_r_v4"), ("Body", "body_d_v4", "body_r_v4"), ("Arms", "arms_d_v4", "arms_r_v4"), ("Legs", "legs_d_v4", "legs_r_v4"), ("Fingernails", "fingernails_d_v4", None), ("Toenails", "fingernails_d_v4", None)):
    tn = tex_nodes(mat); SETA[mat] = (tn["Base Color"].image, tn["Roughness"].image); SETB[mat] = (imgs[d], imgs[r] if r else tn["Roughness"].image)
def apply(S):
    for mat, (d, r) in S.items():
        tn = tex_nodes(mat); tn["Base Color"].image = d; tn["Roughness"].image = r
NMnode = [n for n in bpy.data.materials["Head"].node_tree.nodes if n.type == "NORMAL_MAP"][0]
# ---- render ----
sc = bpy.context.scene; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.resolution_x = 700; sc.render.resolution_y = 900
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
BASE = {"LYRA_V1_C": 1.0, "LYRA_V2_sopracciglia_2mm": 1.0, "LYRA_V3_labbra": 1.0}
RIP = dict(BASE, eyeBlink=0.12, mouthSmile=0.15, cheekSquint=0.10)
D = dict(BASE, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05, LYRA_V3_sorriso_angoli=0.65)
t0 = time.time()
for tag, S, nstr in (("v79", SETA, 1.0), ("V4", SETB, 1.15)):
    apply(S); NMnode.inputs["Strength"].default_value = nstr
    for cam in ("V1_cam_front", "V1_cam_34"):
        for en, w in (("riposo", RIP), ("D", D)):
            set_morphs(w); sc.camera = bpy.data.objects[cam]; sc.render.filepath = os.path.join(OUT, f"{tag}_{cam[-5:].strip('_')}_{en}.png"); bpy.ops.render.render(write_still=True); print(tag, cam, en, round(time.time()-t0), "s")
# ---- stato finale di v80: set V4, normal 1,15, chiavi a 0 ----
apply(SETB); NMnode.inputs["Strength"].default_value = 1.15
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
bpy.ops.wm.save_as_mainfile(filepath=V80, copy=False)
bpy.ops.wm.revert_mainfile()
rep["colorspace_dopo_revert"] = {im.name: im.colorspace_settings.name for im in bpy.data.images if im.name.endswith(("_v4.jpg", "_v3.jpg"))}
rep["materiali_dopo_revert"] = {mat: [n.image.name for n in bpy.data.materials[mat].node_tree.nodes if n.type == "TEX_IMAGE" and n.image] for mat in ("Head", "Body", "Arms", "Legs", "Fingernails", "Mouth Cavity", "Teeth")}
rep["normal_strength"] = round(float([n for n in bpy.data.materials["Head"].node_tree.nodes if n.type == "NORMAL_MAP"][0].inputs["Strength"].default_value), 3)
json.dump(rep, open(os.path.join(SCR, "v4_build.json"), "w"), indent=1, default=float)
print("V4 BUILD DONE dirty", bpy.data.is_dirty)
