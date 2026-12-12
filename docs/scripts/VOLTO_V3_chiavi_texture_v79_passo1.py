import bpy, os, json, gzip, math, time, numpy as np, colorsys
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"; OUT = os.path.join(SCR, "v3f"); os.makedirs(OUT, exist_ok=True)
LIB = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Base\Morphs\Daz 3D"
TEX3 = os.path.join(WS, r"exports\glb\textures_v13_V3"); os.makedirs(TEX3, exist_ok=True); OLD = os.path.join(WS, r"exports\glb\textures_v11_L3b"); TEX2 = os.path.join(WS, r"exports\glb\textures_v12_V2")
V78 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v78_sguardo_x128.blend"); V79 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v79_labbra.blend")
assert bpy.data.filepath == V78
if bpy.data.is_dirty: bpy.ops.wm.revert_mainfile()
rep = {}
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); nrm = np.empty(N*3, np.float32); m.vertices.foreach_get("normal", nrm); nrm = nrm.reshape(-1,3).astype(np.float64)
dJ = co(kb["jawOpen"]) - P0; dSm = co(kb["mouthSmileLeft"]) - P0 + co(kb["mouthSmileRight"]) - P0
def dsf(rel):
    raw = open(os.path.join(LIB, rel), "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    mod = json.loads(raw)["modifier_library"][0]; assert not mod.get("formulas"), rel
    d = np.zeros((N, 3))
    for i, x, y, z in mod["morph"]["deltas"]["values"]: d[int(i)] = (x, -z, y)
    return d*0.01
UP = dsf(r"Head Asymmetry\head_bs_AsymmetryLipUpperThicknessLeft.dsf") + dsf(r"Head Asymmetry\head_bs_AsymmetryLipUpperThicknessRight.dsf")
LO = dsf(r"Head Asymmetry\head_bs_AsymmetryLipLowerThicknessLeft.dsf") + dsf(r"Head Asymmetry\head_bs_AsymmetryLipLowerThicknessRight.dsf")
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
# ---- regioni ----
cav_idx = [s.material.name for s in B.material_slots].index("Mouth Cavity"); cav = np.zeros(N, bool)
for p in m.polygons:
    if p.material_index == cav_idx: cav[list(p.vertices)] = True
lipsR = np.where((np.abs(P0[:,0]) < 0.035) & (P0[:,2] > 1.495) & (P0[:,2] < 1.545) & (P0[:,1] < -0.080) & ~cav)[0]
up_all = lipsR[dJ[lipsR,2] >= -0.003]; lo_all = lipsR[dJ[lipsR,2] < -0.003]
kd = KDTree(len(lo_all)); [kd.insert(Vector(P0[i]), j) for j, i in enumerate(lo_all)]; kd.balance(); d_up = np.array([kd.find(Vector(P0[i]))[2] for i in up_all])
kd2 = KDTree(len(up_all)); [kd2.insert(Vector(P0[i]), j) for j, i in enumerate(up_all)]; kd2.balance(); d_lo = np.array([kd2.find(Vector(P0[i]))[2] for i in lo_all])
seam = np.concatenate([up_all[d_up < 0.003], lo_all[d_lo < 0.003]]); dseam = np.full(N, 1.0); dseam[up_all] = d_up; dseam[lo_all] = d_lo
seam_w = 1 - ss(0.002, 0.004, dseam)          # 1 sulla rima, 0 oltre 4 mm
# contatto locale (y) per colonna -> superficie interna = dietro il contatto
ys = {}
for x in range(-25, 26):
    s_ = seam[np.abs(P0[seam,0] - x/1000) < 0.0025]
    if len(s_): ys[x] = float(P0[s_,1].mean())
def y_contact(x):
    xs = np.array(sorted(ys)); return np.interp(np.clip(x*1000, xs.min(), xs.max()), xs, [ys[k] for k in xs])
inner = np.zeros(N, bool); inner[lipsR] = P0[lipsR,1] > y_contact(P0[lipsR,0]) + 0.0015   # dietro il contatto: NON si muove
front_w = np.zeros(N); front_w[lipsR] = 1 - ss(-0.0005, 0.0015, P0[lipsR,1] - y_contact(P0[lipsR,0]))   # 1 davanti, 0 dentro
# vermiglio dalla tonalita della texture
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, folder, fmt="PNG"):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(folder, name + (".png" if fmt == "PNG" else ".jpg")); im.filepath_raw = p; im.file_format = fmt
    if fmt == "JPEG": bpy.context.scene.render.image_settings.quality = 95
    im.save(); bpy.data.images.remove(im); return p
Hd = load(os.path.join(TEX2, "head_d_v2.jpg")); HH, HW = Hd.shape[:2]
def hue_of(vi):
    u, v = vuv[vi]; c = Hd[int((1-v)*HH) % HH, int(u*HW) % HW, :3]; h, s, _ = colorsys.rgb_to_hsv(*c); return (h*360 if h*360 < 180 else h*360-360), s
verm = np.array([i for i in lipsR if i in vuv and not inner[i] and -6 < hue_of(i)[0] < 9 and hue_of(i)[1] > 0.15])
vU = np.intersect1d(verm, up_all); vL = np.intersect1d(verm, lo_all)
rep["regioni"] = {"labbra": int(len(lipsR)), "rima": int(len(seam)), "interni": int(inner.sum()), "vermiglio_sup": int(len(vU)), "vermiglio_inf": int(len(vL))}
zs0 = float(P0[seam[np.abs(P0[seam,0]) < 0.0025], 2].mean())
# bordo del vermiglio per colonna (z max sup / z min inf) -> parametro t in [0,1] dalla rima al bordo
def border(idx, sign):
    out = {}
    for x in range(-25, 26):
        s_ = idx[np.abs(P0[idx,0] - x/1000) < 0.0015]
        if len(s_): out[x] = float(P0[s_,2].max() if sign > 0 else P0[s_,2].min())
    return out
bU, bL = border(vU, 1), border(vL, -1)
def interp(d, x):
    xs = np.array(sorted(d)); return np.interp(np.clip(x*1000, xs.min(), xs.max()), xs, [d[k] for k in xs])
def zseam(x):
    xs = np.array(sorted(ys)); zz = {k: float(P0[seam[np.abs(P0[seam,0]-k/1000) < 0.0025],2].mean()) for k in ys}; return np.interp(np.clip(x*1000, xs.min(), xs.max()), xs, [zz[k] for k in xs])
sm_corner = {s: lipsR[P0[lipsR,0]*s > 0.010][np.argmax(np.linalg.norm(dSm, axis=1)[lipsR[P0[lipsR,0]*s > 0.010]])] for s in (1, -1)}
rep["commessure"] = {str(s): int(v) for s, v in sm_corner.items()}
# ---- chiave LYRA_V3_labbra ----
d = np.zeros((N, 3))
# (a) DAZ x0,8 solo sulla parte davanti al contatto e fuori dalla rima
d += 0.8*(UP + LO)*(front_w*(1 - seam_w))[:,None]
# (b) eversione: avanti lungo la normale, profilo sin(pi t), t = posizione fra rima (0) e bordo (1)
tU = np.zeros(N); tL = np.zeros(N)
tU[vU] = np.clip((P0[vU,2] - zseam(P0[vU,0]))/np.maximum(interp(bU, P0[vU,0]) - zseam(P0[vU,0]), 1e-4), 0, 1)
tL[vL] = np.clip((zseam(P0[vL,0]) - P0[vL,2])/np.maximum(zseam(P0[vL,0]) - interp(bL, P0[vL,0]), 1e-4), 0, 1)
lat = lambda idx: 1 - ss(0.014, 0.021, np.abs(P0[idx,0]))      # si spegne verso le commessure
fwd = np.zeros(N); fwd[vU] = 1.5e-3*np.sin(math.pi*tU[vU])*lat(vU); fwd[vL] = 1.2e-3*np.sin(math.pi*tL[vL])*lat(vL)
nn = nrm.copy(); nn[:,2] = 0; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6)   # normale orizzontale: niente spinta verticale
d += (fwd*(1 - seam_w)*front_w)[:,None]*nn
# (c) bordo superiore +0,8 mm: vertici del vermiglio sup. con t > 0,6 e pelle fino a 3 mm sopra il bordo (dissolvenza)
above = np.where((~cav) & (P0[:,1] < -0.085) & (np.abs(P0[:,0]) < 0.022) & (P0[:,2] > 1.5255) & (P0[:,2] < 1.545))[0]
dzb = P0[above,2] - interp(bU, P0[above,0])
wb = np.where(dzb >= 0, 1 - ss(0.0, 0.003, dzb), ss(-0.004, -0.001, dzb))   # 1 al bordo, 0 a 3 mm sopra, 0 a 4 mm sotto
d[above,2] += 0.8e-3*wb*lat(above)*(1 - inner[above])
# (d) arco di Cupido: due picchi +0,6 mm a |x| 4-8 mm sul bordo superiore (gaussiana in x, sigma 2 mm, centro 6 mm)
gx = np.exp(-0.5*((np.abs(P0[above,0]) - 0.006)/0.002)**2)
d[above,2] += 0.6e-3*wb*gx*(1 - inner[above])
# (e) angoli a riposo +1,5 mm, gaussiana r 6 mm sulle commessure vere (non interna)
cw = np.zeros(N)
for s, ci in sm_corner.items(): cw = np.maximum(cw, np.exp(-0.5*(np.linalg.norm(P0 - P0[ci], axis=1)/0.006)**2))
cw *= (~cav) & (P0[:,1] < -0.080); cw[inner] = 0
d[:,2] += 1.5e-3*cw
d[inner] = 0; d[cav] = 0
# ---- correttivo del sorriso ----
dc = np.zeros((N, 3)); cw2 = np.zeros(N)
for s, ci in sm_corner.items(): cw2 = np.maximum(cw2, np.exp(-0.5*(np.linalg.norm(P0 - P0[ci], axis=1)/0.008)**2))
cw2 *= (~cav) & (P0[:,1] < -0.080); cw2[inner] = 0; dc[:,2] = 2.0e-3*cw2
# ---- misure della chiave ----
mag = np.linalg.norm(d, axis=1); moved = np.where(mag > 1e-5)[0]
edges = np.empty(len(m.edges)*2, np.int32); m.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
e = edges[(mag[edges[:,0]] > 1e-5) | (mag[edges[:,1]] > 1e-5)]; step = np.linalg.norm(d[e[:,0]] - d[e[:,1]], axis=1); el = np.linalg.norm(P0[e[:,0]] - P0[e[:,1]], axis=1)
P1 = P0 + d
rep["chiave_labbra"] = {"max_mm": round(float(mag.max())*1000, 2), "vertici_mossi": int(len(moved)), "interni_max_mm": round(float(mag[inner].max())*1000, 4), "rima_contatto_max_mm": round(float(max(mag[[2870,2871,2791,2790,11848,11839]]))*1000, 4),
    "continuita_max_mm_su_spigolo": [round(float(step.max())*1000, 2), round(float(el[np.argmax(step)])*1000, 1)],
    "sporgenza_sup_centro_dy": round(float((P1[vU[np.abs(P0[vU,0])<0.003],1].min() - P0[vU[np.abs(P0[vU,0])<0.003],1].min()))*1000, 2),
    "sporgenza_inf_centro_dy": round(float((P1[vL[np.abs(P0[vL,0])<0.003],1].min() - P0[vL[np.abs(P0[vL,0])<0.003],1].min()))*1000, 2),
    "bordo_sup_centro_dz": round(float(P1[vU[np.abs(P0[vU,0])<0.002],2].max() - P0[vU[np.abs(P0[vU,0])<0.002],2].max())*1000, 2),
    "cupido_picco_dz(|x|4-8)": round(float((P1[vU[(np.abs(P0[vU,0])>0.004)&(np.abs(P0[vU,0])<0.008)],2] - P0[vU[(np.abs(P0[vU,0])>0.004)&(np.abs(P0[vU,0])<0.008)],2]).max())*1000, 2),
    "angoli_dz": [round(float(d[sm_corner[1],2])*1000, 2), round(float(d[sm_corner[-1],2])*1000, 2)],
    "naso_z>1545_max": round(float(mag[P0[:,2] > 1.545].max())*1000, 3), "mento_z<1495_max": round(float(mag[P0[:,2] < 1.495].max())*1000, 3)}
rep["chiave_sorriso"] = {"max_mm": round(float(np.linalg.norm(dc, axis=1).max())*1000, 2), "vertici_mossi": int((np.linalg.norm(dc, axis=1) > 1e-5).sum()), "interni_max": round(float(np.linalg.norm(dc, axis=1)[inner].max())*1000, 4)}
# altre mesh vicine alla bocca
near_other = {}
for o in bpy.data.objects:
    if o.type == "MESH" and o is not B and o.name != "Genesis 9 Mouth Mesh":
        q = np.empty(len(o.data.vertices)*3, np.float32); o.data.vertices.foreach_get("co", q); Q = q.reshape(-1,3)
        if len(Q) == 0: continue
        kdm = KDTree(len(moved)); [kdm.insert(Vector(P0[i]), j) for j, i in enumerate(moved)]; kdm.balance()
        dm = min(kdm.find(Vector(v))[2] for v in Q[::max(1, len(Q)//3000)])
        if dm < 0.03: near_other[o.name] = round(dm*1000, 1)
rep["altre_mesh_entro_30mm_dai_vertici_mossi"] = near_other
# ---- scrive le chiavi ----
k1 = B.shape_key_add(name="LYRA_V3_labbra", from_mix=False); k1.relative_key = kb[0]; k1.data.foreach_set("co", P1.astype(np.float32).ravel()); k1.value = 0.0; k1.slider_min = 0; k1.slider_max = 1
k2 = B.shape_key_add(name="LYRA_V3_sorriso_angoli", from_mix=False); k2.relative_key = kb[0]; k2.data.foreach_set("co", (P0 + dc).astype(np.float32).ravel()); k2.value = 0.0
# ---- verifiche con chiavi (combinazione lineare = GLB) ----
Mo = bpy.data.objects["Genesis 9 Mouth Mesh"]; mm_ = Mo.data; NM = len(mm_.vertices); MK = mm_.shape_keys.key_blocks
def mco(k):
    a = np.empty(NM*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
Q0 = mco(MK[0])
def blend(w, dx=None):
    out = P0.copy()
    for k in kb[1:]:
        if k.name.startswith("LYRA_V3"): continue
        base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
        v = w.get(k.name, w.get(base, 0.0))
        if v: out += v*(co(k) - P0)
    return out if dx is None else out + dx
def mblend(w):
    out = Q0.copy()
    for k in MK[1:]:
        base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
        v = w.get(k.name, w.get(base, 0.0))
        if v: out += v*(mco(k) - Q0)
    return out
BASE = {"LYRA_V1_C": 1.0, "LYRA_V2_sopracciglia_2mm": 1.0}
D = dict(BASE, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
E = dict(BASE, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.65, mouthDimple=0.2, mouthPress=0.1, jawOpen=0.08)
RIP = dict(BASE, eyeBlink=0.12, mouthSmile=0.15, cheekSquint=0.10)
tests = {"riposo": RIP, "PP": dict(BASE, viseme_PP=1), "FF": dict(BASE, viseme_FF=1), "sil": dict(BASE, viseme_sil=1), "mouthClose": dict(BASE, mouthClose=1), "aa": dict(BASE, viseme_aa=1), "O": dict(BASE, viseme_O=1), "U": dict(BASE, viseme_U=1), "E_vis": dict(BASE, viseme_E=1), "jawOpen0.7": dict(BASE, jawOpen=0.7), "D": D, "E": E}
teeth_front = np.where(Q0[:,1] < Q0[:,1].min() + 0.010)[0]; tz_up = float(Q0[teeth_front[Q0[teeth_front,2] > zs0],2].min())
upc = vU[np.abs(P0[vU,0]) < 0.003]; loc = vL[np.abs(P0[vL,0]) < 0.003]
rep["verifiche"] = {}
for nm, w in tests.items():
    Q = mblend(w); kdq = KDTree(len(Q)); [kdq.insert(Vector(q), i) for i, q in enumerate(Q)]; kdq.balance()
    row = {}
    for tag, dx in (("base", None), ("V3", d), ("V3+corr", d + dc) if nm in ("D", "E") else (None, None)):
        if tag is None: continue
        P = blend(w, dx); mind = min(kdq.find(Vector(P[i]))[2] for i in lipsR)
        row[tag] = {"contatto_2870-2871": round(float(P[2870,2]-P[2871,2])*1000, 3), "apertura_vermiglio_centro": round(float(P[upc,2].min() - P[loc,2].max())*1000, 2), "min_labbra_denti": round(mind*1000, 2), "denti_sup_vs_labbro": round(float(P[upc,2].min() - tz_up)*1000, 2)}
    rep["verifiche"][nm] = row
# ---- texture V3 ----
def box(a, r):
    c = np.cumsum(np.cumsum(np.pad(a, ((r+1, r), (r+1, r))), 0), 1); return (c[2*r+1:, 2*r+1:] - c[:-2*r-1, 2*r+1:] - c[2*r+1:, :-2*r-1] + c[:-2*r-1, :-2*r-1])/((2*r+1)**2)
uvs = np.array([vuv[i] for i in verm]); x0, x1 = int(uvs[:,0].min()*HW)-12, int(uvs[:,0].max()*HW)+12; y0, y1 = int((1-uvs[:,1].max())*HH)-12, int((1-uvs[:,1].min())*HH)+12
sub = Hd[y0:y1, x0:x1, :3]; mx = sub.max(-1); mn = sub.min(-1); sat = (mx-mn)/np.maximum(mx, 1e-6)
r_, g_, b_ = sub[...,0], sub[...,1], sub[...,2]; hue = np.degrees(np.arctan2(math.sqrt(3)*(g_-b_), 2*r_-g_-b_)); hue = np.where(hue < 0, hue+360, hue)
lipmask = (((hue < 9) | (hue > 354)) & (sat > 0.15)).astype(np.float64)
# limita al poligono dei vertici del vermiglio (bbox gia' ristretto) e sfuma 3 px
lipmask = np.clip(box(lipmask, 3)*1.2, 0, 1); lipmask = box(lipmask, 1)
rep["texture_mask_px"] = int((lipmask > 0.5).sum()); rep["texture_bbox"] = [x0, y0, x1, y1]
Hd3 = Hd.copy(); region = Hd3[y0:y1, x0:x1, :3]
hsv = np.zeros_like(region); 
for yy in range(region.shape[0]):
    for xx in range(region.shape[1]):
        hsv[yy, xx] = colorsys.rgb_to_hsv(*region[yy, xx])
hsv[...,1] = np.clip(hsv[...,1] + 0.10*lipmask, 0, 1); hsv[...,2] = hsv[...,2]*(1 - 0.08*lipmask)
new = np.zeros_like(region)
for yy in range(region.shape[0]):
    for xx in range(region.shape[1]):
        new[yy, xx] = colorsys.hsv_to_rgb(*hsv[yy, xx])
coral = np.array([0.78, 0.45, 0.45]); new = new*(1 - 0.30*lipmask[...,None]) + coral*(0.30*lipmask[...,None])*(new.mean(-1, keepdims=True)/0.6).clip(0.6, 1.2)
Hd3[y0:y1, x0:x1, :3] = region*(1-lipmask[...,None]) + new*lipmask[...,None]
head_d3 = save("head_d_v3", Hd3, TEX3, "JPEG")
Rg = load(os.path.join(OLD, "head_r.jpg")); Rg3 = Rg.copy(); rr = Rg3[y0:y1, x0:x1, :3]; Rg3[y0:y1, x0:x1, :3] = rr*(1-lipmask[...,None]) + 0.32*lipmask[...,None]; head_r3 = save("head_r_v3", Rg3, TEX3, "JPEG")
rep["roughness_labbra_dopo"] = round(float((Rg3[y0:y1, x0:x1, 0]*(lipmask > 0.5)).sum()/max(1, (lipmask > 0.5).sum())), 3)
# denti
Td = load(os.path.join(OLD, "mouth_d.jpg")); Tr = load(os.path.join(OLD, "mouth_r.jpg")); TH, TW = Td.shape[:2]
tidx = [s.material.name for s in Mo.material_slots].index("Teeth"); muvl = mm_.uv_layers.active.data; tuv = []
for p in mm_.polygons:
    if p.material_index == tidx:
        for li in p.loop_indices: tuv.append(tuple(muvl[li].uv))
tuv = np.array(tuv); tx0, tx1 = int(tuv[:,0].min()*TW)-4, int(tuv[:,0].max()*TW)+4; ty0, ty1 = int((1-tuv[:,1].max())*TH)-4, int((1-tuv[:,1].min())*TH)+4
tsub = Td[ty0:ty1, tx0:tx1, :3]; tmx = tsub.max(-1); tmn = tsub.min(-1); tsat = (tmx-tmn)/np.maximum(tmx, 1e-6)
tmask = ((tmx > 0.45) & (tsat < 0.30)).astype(np.float64); tmask = np.clip(box(tmask, 2)*1.1, 0, 1)
thsv = np.zeros_like(tsub)
for yy in range(tsub.shape[0]):
    for xx in range(tsub.shape[1]): thsv[yy, xx] = colorsys.rgb_to_hsv(*tsub[yy, xx])
thsv[...,1] *= (1 - 0.35*tmask); thsv[...,2] = np.clip(thsv[...,2]*(1 + 0.12*tmask), 0, 1)
tnew = np.zeros_like(tsub)
for yy in range(tsub.shape[0]):
    for xx in range(tsub.shape[1]): tnew[yy, xx] = colorsys.hsv_to_rgb(*thsv[yy, xx])
Td3 = Td.copy(); Td3[ty0:ty1, tx0:tx1, :3] = tsub*(1-tmask[...,None]) + tnew*tmask[...,None]; mouth_d3 = save("mouth_d_v3", Td3, TEX3, "JPEG")
Tr3 = Tr.copy(); trr = Tr3[ty0:ty1, tx0:tx1, :3]; Tr3[ty0:ty1, tx0:tx1, :3] = trr*(1-tmask[...,None]) + 0.35*tmask[...,None]; mouth_r3 = save("mouth_r_v3", Tr3, TEX3, "JPEG")
rep["denti_colore_prima_dopo"] = [[round(float(v),3) for v in (tsub*(tmask>0.5)[...,None]).sum((0,1))/max(1,(tmask>0.5).sum())], [round(float(v),3) for v in (Td3[ty0:ty1, tx0:tx1, :3]*(tmask>0.5)[...,None]).sum((0,1))/max(1,(tmask>0.5).sum())]]
# ---- materiali -> copie ----
def img(p): return bpy.data.images.load(p, check_existing=True)
def swap(mat, match, path):
    for n in bpy.data.materials[mat].node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and match in n.image.name: n.image = img(path)
swap("Head", "head_d", head_d3); swap("Head", "head_r", head_r3)
for mn in ("Mouth", "Teeth"): swap(mn, "mouth_d", mouth_d3); swap(mn, "mouth_r", mouth_r3)
rep["materiali"] = {mn: [(n.image.name) for n in bpy.data.materials[mn].node_tree.nodes if n.type == "TEX_IMAGE" and n.image] for mn in ("Head", "Mouth", "Teeth")}
# ---- camera bocca (salvata) ----
sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); ev = B.evaluated_get(dg).data
Tc = B.matrix_world @ Vector(np.mean([list(ev.vertices[int(i)].co) for i in seam], axis=0))
cam = bpy.data.cameras.new("V3_cam_bocca"); cam.lens = 100; cam.sensor_fit = "HORIZONTAL"; cam.sensor_width = 36; cob = bpy.data.objects.new("V3_cam_bocca", cam); sc.collection.objects.link(cob)
pos = Vector((Tc.x, Tc.y - 0.42, Tc.z + 0.01)); cob.location = pos; cob.rotation_euler = (Tc - pos).to_track_quat('-Z', 'Y').to_euler()
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
bpy.ops.wm.save_as_mainfile(filepath=V79, copy=False); rep["v79"] = bpy.data.filepath
json.dump(rep, open(os.path.join(SCR, "v3_build.json"), "w"), indent=1, default=float)
# ---- render ----
sc.cycles.samples = 24; sc.cycles.use_denoising = True
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
t0 = time.time()
def render(name, camname, w, h):
    sc.camera = bpy.data.objects[camname]; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True); print(name, round(time.time()-t0), "s")
try:
    for kv in (0.0, 0.65, 1.0):
        set_morphs(dict(RIP, LYRA_V3_labbra=kv)); render(f"bocca_riposo_k{kv}", "V3_cam_bocca", 1000, 500)
        set_morphs(dict(D, LYRA_V3_labbra=kv, LYRA_V3_sorriso_angoli=kv)); render(f"bocca_D_k{kv}", "V3_cam_bocca", 1000, 500)
    set_morphs(dict(D, LYRA_V3_labbra=1.0, LYRA_V3_sorriso_angoli=0.0)); render("bocca_D_k1_senza_corr", "V3_cam_bocca", 1000, 500)
    for kv in (0.0, 1.0):
        set_morphs(dict(D, LYRA_V3_labbra=kv, LYRA_V3_sorriso_angoli=kv)); render(f"volto_D_k{kv}", "V1_cam_front", 700, 900)
    set_morphs(dict(RIP, LYRA_V3_labbra=1.0)); render("volto_riposo_k1", "V1_cam_front", 700, 900)
finally:
    bpy.ops.wm.revert_mainfile()
print("V3 BUILD DONE dirty", bpy.data.is_dirty)
