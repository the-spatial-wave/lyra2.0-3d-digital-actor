import bpy, os, json, gzip, math, time, numpy as np, colorsys
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"; OUT = os.path.join(SCR, "v3f"); os.makedirs(OUT, exist_ok=True)
LIB = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Base\Morphs\Daz 3D"
TEX3 = os.path.join(WS, r"exports\glb\textures_v13_V3"); os.makedirs(TEX3, exist_ok=True); OLD = os.path.join(WS, r"exports\glb\textures_v11_L3b"); TEX2 = os.path.join(WS, r"exports\glb\textures_v12_V2")
V78 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v78_sguardo_x128.blend"); V79 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v79_labbra.blend")
assert bpy.data.filepath == V79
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
seam_w = 1 - ss(0.001, 0.006, dseam)          # 1 sulla rima, 0 oltre 4 mm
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
above = np.where((~cav) & (P0[:,1] < -0.085) & (np.abs(P0[:,0]) < 0.022) & (P0[:,2] > 1.5255) & (P0[:,2] < 1.548))[0]
dzb = P0[above,2] - interp(bU, P0[above,0])
wb = np.where(dzb >= 0, 1 - ss(0.0, 0.005, dzb), ss(-0.004, -0.001, dzb))*(1 - inner[above])
dist_c = np.full(N, 1.0)
for s_, ci in sm_corner.items(): dist_c = np.minimum(dist_c, np.linalg.norm(P0 - P0[ci], axis=1))
inner_c = inner & (dist_c > 0.008)      # dentro la bocca, oltre 8 mm dalla piega delle commessure: non si muove mai
d = np.zeros((N, 3))
# (a) DAZ x0,8 davanti al contatto e fuori dalla rima; nella banda del bordo superiore la sua componente verticale e' tolta (il bordo lo controlla il termine (c))
dA = 0.8*(UP + LO)*(front_w*(1 - seam_w))[:,None]; dA[above,2] *= (1 - wb); d += dA
# (b) eversione: avanti lungo la normale, profilo sin(pi t), t = posizione fra rima (0) e bordo (1)
tU = np.zeros(N); tL = np.zeros(N)
tU[vU] = np.clip((P0[vU,2] - zseam(P0[vU,0]))/np.maximum(interp(bU, P0[vU,0]) - zseam(P0[vU,0]), 1e-4), 0, 1)
tL[vL] = np.clip((zseam(P0[vL,0]) - P0[vL,2])/np.maximum(zseam(P0[vL,0]) - interp(bL, P0[vL,0]), 1e-4), 0, 1)
lat = lambda idx: 1 - ss(0.014, 0.021, np.abs(P0[idx,0]))      # si spegne verso le commessure
fU = np.zeros(N); fL = np.zeros(N); fU[vU] = 1e-3*np.sin(math.pi*tU[vU])*lat(vU); fL[vL] = 1e-3*np.sin(math.pi*tL[vL])*lat(vL)
nn = nrm.copy(); nn[:,2] = 0; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6)   # normale orizzontale: niente spinta verticale
dBU = (fU*(1 - seam_w)*front_w)[:,None]*nn; dBL = (fL*(1 - seam_w)*front_w)[:,None]*nn; dBU[inner] = 0; dBL[inner] = 0
cU = vU[np.abs(P0[vU,0]) < 0.003]; cL = vL[np.abs(P0[vL,0]) < 0.003]
dA_ = dA.copy(); dA_[inner] = 0
def calib(dB, cc, target):
    for a in np.linspace(0, 3, 301):
        if float(-(dA_ + a*dB)[cc,1].min()) >= target: return float(a)
    return 3.0
aU = calib(dBU, cU, 1.5e-3); aL = calib(dBL, cL, 1.2e-3)
d += aU*dBU + aL*dBL
rep["calibrazione_eversione"] = {"daz_avanti_sup_mm": round(float(-dA_[cU,1].min())*1000, 3), "daz_avanti_inf_mm": round(float(-dA_[cL,1].min())*1000, 3), "ampiezza_sup_mm": round(aU, 3), "ampiezza_inf_mm": round(aL, 3)}
# (c) bordo superiore (banda calcolata sopra)
dC = np.zeros((N, 3)); dC[above,2] = wb*lat(above)                       # unita': 1 m -> si scala sotto
gx = np.exp(-0.5*((np.abs(P0[above,0]) - 0.006)/0.002)**2)
dD = np.zeros((N, 3)); dD[above,2] = wb*gx
# (e) angoli a riposo +1,5 mm: gaussiana r 6 mm sulle commessure vere; esclusa solo la cavita' (la piega della commessura si alza intera)
cw = np.zeros(N)
for s_, ci in sm_corner.items(): cw = np.maximum(cw, np.exp(-0.5*(np.linalg.norm(P0 - P0[ci], axis=1)/0.006)**2))
fin = np.where(inner, 1 - ss(0.003, 0.008, dist_c), 1.0)
cw *= (~cav) & (P0[:,1] < -0.080); cw *= fin; dE = np.zeros((N, 3)); dE[:,2] = 1.5e-3*cw
# calibrazione: bordo centrale (riga piu' alta del vermiglio sup., |x|<2 mm) deve salire di 0,8 mm in TOTALE; picchi di Cupido (|x| 4-8) di 1,4 mm in totale
d[inner] = 0; d[cav] = 0
top_c = vU[(np.abs(P0[vU,0]) < 0.002) & (tU[vU] > 0.85)]; top_k = vU[(np.abs(P0[vU,0]) > 0.004) & (np.abs(P0[vU,0]) < 0.008) & (tU[vU] > 0.85)]
base_c = float(d[top_c,2].mean()); aC = max(0.0, 0.8e-3 - base_c)/max(float(dC[top_c,2].mean()), 1e-6)
d += aC*dC; d[inner] = 0; d[cav] = 0
base_k = float(d[top_k,2].max()); aD = max(0.0, 1.4e-3 - base_k)/max(float(dD[top_k,2].max()), 1e-6)
d += aD*dD; d[inner] = 0; d[cav] = 0; d += dE
rep["calibrazione"] = {"daz_dz_bordo_centro_mm": round(base_c*1000, 3), "ampiezza_bordo_mm": round(aC*1000, 3), "ampiezza_cupido_mm": round(aD*1000, 3)}
d[inner_c] = 0; d[cav] = 0   # (dE ha gia' la dissolvenza; qui si azzera solo l'interno lontano)
# ---- correttivo del sorriso ----
dc = np.zeros((N, 3)); cw2 = np.zeros(N)
for s, ci in sm_corner.items(): cw2 = np.maximum(cw2, np.exp(-0.5*(np.linalg.norm(P0 - P0[ci], axis=1)/0.008)**2))
cw2 *= (~cav) & (P0[:,1] < -0.080); cw2 *= np.where(inner, 1 - ss(0.003, 0.010, dist_c), 1.0); dc[:,2] = 2.0e-3*cw2
# ---- misure della chiave ----
mag = np.linalg.norm(d, axis=1); moved = np.where(mag > 1e-5)[0]
edges = np.empty(len(m.edges)*2, np.int32); m.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
e = edges[(mag[edges[:,0]] > 1e-5) | (mag[edges[:,1]] > 1e-5)]; step = np.linalg.norm(d[e[:,0]] - d[e[:,1]], axis=1); el = np.linalg.norm(P0[e[:,0]] - P0[e[:,1]], axis=1)
P1 = P0 + d
mag2 = np.linalg.norm(d + dc, axis=1); e2 = edges[(mag2[edges[:,0]] > 1e-5) | (mag2[edges[:,1]] > 1e-5)]; el2 = np.linalg.norm(P0[e2[:,0]] - P0[e2[:,1]], axis=1)
rep["chiave_labbra"] = {"max_mm": round(float(mag.max())*1000, 2), "vertici_mossi": int(len(moved)), "interni_max_mm": round(float(mag[inner_c].max())*1000, 4), "interni_commessure_max_mm": round(float(mag[inner & ~inner_c].max())*1000, 3), "rima_vertice_max": [int(np.argmax(mag*np.isin(np.arange(N), seam))), round(float((mag*np.isin(np.arange(N), seam)).max())*1000, 3)], "step_max_dove": [int(e[np.argmax(step),0]), [round(float(v)*1000,1) for v in P0[e[np.argmax(step),0]]]], "rima_contatto_max_mm": round(float(max(mag[[2870,2871,2791,2790,11848,11839]]))*1000, 4),
    "continuita_max_mm_su_spigolo": [round(float(step.max())*1000, 2), round(float(el[np.argmax(step)])*1000, 1)],
    "continuita_con_correttivo": (lambda dd: (lambda ee, st: [round(float(st.max())*1000, 2), round(float(el2[np.argmax(st)])*1000, 1), [int(v) for v in ee[np.argmax(st)]], [round(float(x)*1000, 1) for x in P0[ee[np.argmax(st),0]]], bool(cav[ee[np.argmax(st)]].any()), bool(inner[ee[np.argmax(st)]].any())])(e2, np.linalg.norm(dd[e2[:,0]] - dd[e2[:,1]], axis=1)))(d + dc), "avanti_picco_sup_mm": round(float(-d[cU,1].min())*1000, 2), "avanti_picco_inf_mm": round(float(-d[cL,1].min())*1000, 2), "sporgenza_sup_centro_dy": round(float((P1[vU[np.abs(P0[vU,0])<0.003],1].min() - P0[vU[np.abs(P0[vU,0])<0.003],1].min()))*1000, 2),
    "sporgenza_inf_centro_dy": round(float((P1[vL[np.abs(P0[vL,0])<0.003],1].min() - P0[vL[np.abs(P0[vL,0])<0.003],1].min()))*1000, 2),
    "bordo_sup_centro_dz": round(float(P1[vU[np.abs(P0[vU,0])<0.002],2].max() - P0[vU[np.abs(P0[vU,0])<0.002],2].max())*1000, 2),
    "cupido_picco_dz(|x|4-8)": round(float((P1[vU[(np.abs(P0[vU,0])>0.004)&(np.abs(P0[vU,0])<0.008)],2] - P0[vU[(np.abs(P0[vU,0])>0.004)&(np.abs(P0[vU,0])<0.008)],2]).max())*1000, 2),
    "angoli_dz": [round(float(d[sm_corner[1],2])*1000, 2), round(float(d[sm_corner[-1],2])*1000, 2)],
    "naso_z>1545_max": round(float(mag[P0[:,2] > 1.545].max())*1000, 3), "mento_z<1495_max": round(float(mag[P0[:,2] < 1.495].max())*1000, 3)}
rep["chiave_sorriso"] = {"max_mm": round(float(np.linalg.norm(dc, axis=1).max())*1000, 2), "vertici_mossi": int((np.linalg.norm(dc, axis=1) > 1e-5).sum()), "interni_max": round(float(np.linalg.norm(dc, axis=1)[inner_c].max())*1000, 4)}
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
k1 = kb["LYRA_V3_labbra"]; k1.data.foreach_set("co", P1.astype(np.float32).ravel()); k1.value = 0.0; k1.slider_min = 0; k1.slider_max = 1
k2 = kb["LYRA_V3_sorriso_angoli"]; k2.data.foreach_set("co", (P0 + dc).astype(np.float32).ravel()); k2.value = 0.0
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
        P = blend(w, dx); dd = [(kdq.find(Vector(P[i]))[2], int(i)) for i in lipsR]; mind, vmin = min(dd)
        row[tag] = {"contatto_2870-2871": round(float(P[2870,2]-P[2871,2])*1000, 3), "apertura_vermiglio_centro": round(float(P[upc,2].min() - P[loc,2].max())*1000, 2), "min_labbra_denti": round(mind*1000, 2), "denti_sup_vs_labbro": round(float(P[upc,2].min() - tz_up)*1000, 2), "v_min": [vmin, round(float(dist_c[vmin])*1000, 1), bool(inner[vmin])]}
    rep["verifiche"][nm] = row
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
bpy.ops.wm.save_as_mainfile(filepath=V79, copy=False); rep["v79"] = bpy.data.filepath
for nm_ in ("head_r_v3.jpg", "mouth_r_v3.jpg"): bpy.data.images[nm_].colorspace_settings.name = "Non-Color"
def rawmean(path, box, mask=None):
    im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = "Non-Color"; w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1][box[1]:box[3], box[0]:box[2], 0]; bpy.data.images.remove(im)
    return round(float(px.mean() if mask is None else (px*mask).sum()/mask.sum()), 3)
# maschera labbra dalla diffuse v3 (hue) per leggere la roughness nello stesso riquadro
bx = rep["texture_bbox"] if "texture_bbox" in rep else None
rep["roughness_noncolor"] = {"head_r_orig_bbox_labbra": rawmean(os.path.join(OLD, "head_r.jpg"), (907, 1172, 1147, 1343)), "head_r_v3_bbox_labbra": rawmean(os.path.join(TEX3, "head_r_v3.jpg"), (907, 1172, 1147, 1343)), "mouth_r_orig_tutta": rawmean(os.path.join(OLD, "mouth_r.jpg"), (0, 0, 1024, 1024)), "mouth_r_v3_tutta": rawmean(os.path.join(TEX3, "mouth_r_v3.jpg"), (0, 0, 1024, 1024))}
rep["colorspace"] = {im.name: im.colorspace_settings.name for im in bpy.data.images if im.name.endswith("_v3.jpg")}
sc = bpy.context.scene
json.dump(rep, open(os.path.join(SCR, "v3_build5.json"), "w"), indent=1, default=float)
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
    set_morphs(dict(D, LYRA_V3_labbra=1.0, LYRA_V3_sorriso_angoli=1.0)); render("bocca_D_k1_zoom", "V3_cam_bocca", 2000, 1000)
finally:
    bpy.ops.wm.revert_mainfile()
print("V3 FIX4 DONE dirty", bpy.data.is_dirty)
