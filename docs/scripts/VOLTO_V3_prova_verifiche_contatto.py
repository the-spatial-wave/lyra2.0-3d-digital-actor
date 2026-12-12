import bpy, os, json, gzip, numpy as np, colorsys
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"; R3 = os.path.join(SCR, "v3r")
if bpy.data.is_dirty: bpy.ops.wm.revert_mainfile()
rep = {}
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def srgb(c): return np.where(c <= 0.0031308, 12.92*c, 1.055*np.power(np.clip(c,0,1), 1/2.4) - 0.055)
# ---------- A. vermiglio in pixel: stesso metodo su render (riposo) e face transfer ----------
def lip_band(img, x0, x1, y0, y1, label):
    """colonna centrale: saturazione HSV per riga; pelle = mediana fuori dalla bocca; labbra = sat > pelle*1,25 attorno alla riga piu scura (rima)."""
    strip = img[y0:y1, x0:x1, :3].mean(1); mx = strip.max(1); mn = strip.min(1); sat = (mx - mn)/np.maximum(mx, 1e-6); val = mx
    seam = int(np.argmin(val)); skin_rows = np.r_[0:max(1, seam-60), min(len(val)-1, seam+60):len(val)]
    sk_sat = float(np.median(sat[skin_rows])); sk_val = float(np.median(val[skin_rows]))
    lip = (sat > sk_sat*1.25) | (val < sk_val*0.88)
    top = seam
    while top > 0 and lip[top-1]: top -= 1
    bot = seam
    while bot < len(lip)-1 and lip[bot+1]: bot += 1
    # larghezza: lungo la riga della rima, estensione dei pixel scuri (val < pelle*0,85)
    row = img[y0+seam, :, :3]; rv = row.max(1); dark = np.where(rv < sk_val*0.85)[0]
    cx = (x0+x1)//2; left = cx; right = cx
    while left > 0 and (rv[left-1] < sk_val*0.92): left -= 1
    while right < len(rv)-1 and (rv[right+1] < sk_val*0.92): right += 1
    out = {"riga_rima": y0+seam, "sup_px": seam-top, "inf_px": bot-seam, "larghezza_px": right-left, "pelle_sat": round(sk_sat,3), "pelle_val": round(sk_val,3)}
    w = max(out["larghezza_px"], 1); out["sup/larghezza"] = round(out["sup_px"]/w, 3); out["inf/larghezza"] = round(out["inf_px"]/w, 3); return out
RR = load(os.path.join(R3, "bocca_base_riposo.png")); rep["render_riposo"] = lip_band(RR, 495, 505, 120, 420, "render"); rep["render_riposo"]["mm_per_px"] = 0.151
RC = load(os.path.join(R3, "bocca_C2_riposo.png")); rep["render_C2"] = lip_band(RC, 495, 505, 120, 420, "C2")
FT = load(os.path.join(WS, r"references\moodboard\lyra2_face_transfer_source_v01.png")); rep["face_transfer"] = lip_band(FT, 229, 237, 200, 330, "ft")
# denti esposti in D (px): dal bordo inferiore del labbro superiore alla fine dei pixel chiari/poco saturi
RD = load(os.path.join(R3, "bocca_base_D.png")); col = RD[100:420, 495:505, :3].mean(1); mx = col.max(1); mn = col.min(1); sat = (mx-mn)/np.maximum(mx,1e-6)
teeth = np.where((mx > 0.55) & (sat < 0.12))[0]; rep["render_D_denti_px"] = {"righe_denti": [int(teeth.min())+100, int(teeth.max())+100] if len(teeth) else None, "altezza_px": int(teeth.max()-teeth.min()+1) if len(teeth) else 0, "mm": round(float(teeth.max()-teeth.min()+1)*0.151, 1) if len(teeth) else None}
# ---------- B. mesh: classificatore texture con tonalita, vertici di contatto, PP, labbra-denti ----------
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dJ = co(kb["jawOpen"]) - P0
cav_idx = [s.material.name for s in B.material_slots].index("Mouth Cavity"); cav = np.zeros(N, bool)
for p in m.polygons:
    if p.material_index == cav_idx: cav[list(p.vertices)] = True
lipsR = np.where((np.abs(P0[:,0]) < 0.035) & (P0[:,2] > 1.495) & (P0[:,2] < 1.545) & (P0[:,1] < -0.080) & ~cav)[0]
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
Hd = load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")); HH, HW = Hd.shape[:2]
def tex(vi):
    u, v = vuv[vi]; return Hd[int((1-v)*HH) % HH, int(u*HW) % HW, :3]
col = [i for i in lipsR if abs(P0[i,0]) < 0.0015 and P0[i,1] < -0.0995]
prof = []
for i in sorted(col, key=lambda i: -P0[i,2]):
    c = tex(i); h, s, v = colorsys.rgb_to_hsv(*c); prof.append([int(i), round(float(P0[i,2])*1000,1), round(float(c[1]-c[2]),3), round(h*360,1), round(s,3), round(v,3)])
rep["colonna_texture(id,z,G-B,hue,sat,val)"] = prof
# vertici di contatto e PP con il candidato C2
dC2 = np.load(os.path.join(SCR, "v3_cand_C2.npy")); contact = [2870, 2871, 2791, 2790, 11848, 11839]
rep["C2_delta_contatto_mm"] = {str(i): round(float(np.linalg.norm(dC2[i]))*1000, 3) for i in contact}
def blend(w, dx=None):
    out = P0.copy()
    for k in kb[1:]:
        base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
        v = w.get(k.name, w.get(base, 0.0))
        if v: out += v*(co(k) - P0)
    return out if dx is None else out + dx
BASE = {"LYRA_V1_C": 1.0, "LYRA_V2_sopracciglia_2mm": 1.0}
for nm, w in (("PP", dict(BASE, viseme_PP=1.0)), ("FF", dict(BASE, viseme_FF=1.0)), ("sil", dict(BASE, viseme_sil=1.0)), ("mouthClose", dict(BASE, mouthClose=1.0))):
    Pb = blend(w); Pc = blend(w, dC2)
    rep[f"{nm}_contatto_2870-2871_mm"] = {"base": round(float(Pb[2870,2]-Pb[2871,2])*1000, 3), "C2": round(float(Pc[2870,2]-Pc[2871,2])*1000, 3)}
# labbra-denti: dove sta il minimo
Mo = bpy.data.objects["Genesis 9 Mouth Mesh"]; mm_ = Mo.data; NM = len(mm_.vertices); MK = mm_.shape_keys.key_blocks
def mco(k):
    a = np.empty(NM*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
Q0 = mco(MK[0])
def mblend(w):
    out = Q0.copy()
    for k in MK[1:]:
        base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
        v = w.get(k.name, w.get(base, 0.0))
        if v: out += v*(mco(k) - Q0)
    return out
D = dict(BASE, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
E = dict(BASE, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.65, mouthDimple=0.2, mouthPress=0.1, jawOpen=0.08)
for nm, w in (("riposo", dict(BASE, eyeBlink=0.12, mouthSmile=0.15, cheekSquint=0.10)), ("D", D), ("E", E)):
    Q = mblend(w); kd = KDTree(len(Q)); [kd.insert(Vector(q), i) for i, q in enumerate(Q)]; kd.balance()
    for tag, dx in (("base", None), ("C2", dC2)):
        P = blend(w, dx); best = min(((kd.find(Vector(P[i]))[2], i) for i in lipsR), key=lambda t: t[0])
        i = best[1]; rep[f"labbra_denti_{nm}_{tag}"] = {"min_mm": round(best[0]*1000, 2), "vertice": int(i), "x": round(float(P0[i,0])*1000,1), "z": round(float(P0[i,2])*1000,1), "y": round(float(P0[i,1])*1000,1), "jaw_dz": round(float(dJ[i,2])*1000,1)}
json.dump(rep, open(os.path.join(SCR, "v3_check.json"), "w"), indent=1, default=float); print("CHECK DONE dirty", bpy.data.is_dirty)
