import bpy, os, json, math, numpy as np, colorsys
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
V76 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend"); V77 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v77_sguardo_wip.blend")
TEX = os.path.join(WS, r"exports\glb\textures_v12_V2"); os.makedirs(TEX, exist_ok=True)
assert bpy.data.filepath == V76 and not bpy.data.is_dirty
assert not os.path.exists(V77), "v77 esiste già"
bpy.ops.wm.save_as_mainfile(filepath=V77, copy=False); assert bpy.data.filepath == V77
rep = {"file": V77}
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, folder=TEX, fmt="PNG"):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(folder, name + (".png" if fmt == "PNG" else ".jpg")); im.filepath_raw = p; im.file_format = fmt
    if fmt == "JPEG": bpy.context.scene.render.image_settings.quality = 95
    im.save(); bpy.data.images.remove(im); return p
# ---------------- 1. OCCHI: due texture (x1,22 e x1,28) ----------------
T = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\eyes_d.jpg")); H, W = T.shape[:2]; RI = 89.0
def eye_tex(K):
    T2 = T.copy()
    for cx, cy in ((255.2, 253.4), (767.8, 254.3)):
        R = 150; y0, y1, x0, x1 = int(cy-R), int(cy+R)+1, int(cx-R), int(cx+R)+1
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64); d = np.sqrt((xx-cx)**2 + (yy-cy)**2)
        rs = np.where(d < RI*K, d/K, RI + (d-RI*K)*(R-RI)/(R-RI*K)); rs = np.minimum(rs, R); ang = np.arctan2(yy-cy, xx-cx)
        sx = cx + rs*np.cos(ang); sy = cy + rs*np.sin(ang); ix0 = np.clip(np.floor(sx).astype(int), 0, W-2); iy0 = np.clip(np.floor(sy).astype(int), 0, H-2); fx = (sx-ix0)[...,None]; fy = (sy-iy0)[...,None]
        S = T[iy0, ix0]*(1-fx)*(1-fy) + T[iy0, ix0+1]*fx*(1-fy) + T[iy0+1, ix0]*(1-fx)*fy + T[iy0+1, ix0+1]*fx*fy
        blk = T2[y0:y1, x0:x1]; m = d < R; blk[m] = S[m]
        # bordo esterno dell'iride (sfumato, non circolare netto): peso 1 dentro RI*K-10, 0 oltre RI*K+8
        w_ir = np.clip(1 - (d - (RI*K-10))/18.0, 0, 1); irm = w_ir > 0
        rgb = blk[irm][:, :3]; hsv = np.array([colorsys.rgb_to_hsv(*p) for p in rgb]); dd = d[irm]; rad = np.clip(dd/(RI*K), 0, 1)
        # tinta: dal verde-grigio al centro (78°) al grigio-azzurro al bordo (102°), conservando le variazioni locali della texture (hue originale ~215°)
        hue = (78 + 24*rad + (hsv[:,0]*360 - 215)*0.5) % 360; hsv[:,0] = hue/360
        hsv[:,1] = np.clip(hsv[:,1]*0.42, 0.10, 0.20)               # saturazione 0,10–0,20, conserva la modulazione
        hsv[:,2] = np.clip(hsv[:,2]*0.72, 0.0, 0.46)                # luminosità ~0,36–0,42 nel medio
        out = np.array([colorsys.hsv_to_rgb(*p) for p in hsv])
        warm = np.clip(1 - (dd-26)/26, 0, 1)[:,None]; out = out*(1-0.40*warm) + np.array([0.50, 0.40, 0.24])*0.40*warm*(out.mean(1, keepdims=True)/0.33).clip(0.5, 1.5)
        limb = np.exp(-0.5*((dd-(RI*K-4))/9.0)**2)[:,None]; out = out*(1-0.35*limb)   # limbo scuro morbido (gaussiano)
        pup = (dd < 24)[:,None]; out = np.where(pup, blk[irm][:, :3], out)           # pupilla invariata
        blk[irm, :3] = blk[irm, :3]*(1-w_ir[irm][:,None]) + np.clip(out, 0, 1)*w_ir[irm][:,None]
        scl = (d >= RI*K-10) & (d < R); blk[scl, :3] = blk[scl, :3]*np.array([0.985, 0.965, 0.95])*(1 - 0.06*np.clip(1-(d[scl]-RI*K)/28, 0, 1))[:,None]
        T2[y0:y1, x0:x1] = blk
    return T2
eye122 = save("eyes_d_x122", eye_tex(1.22)); eye128 = save("eyes_d_x128", eye_tex(1.28)); rep["occhi"] = [eye122, eye128]
# ---------------- 2. VOLTO: eyeliner ridotto, linea superiore, ombra palpebra, margine inferiore ----------------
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
edges = np.empty(len(m.edges)*2, np.int32); m.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
Hd = load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")); HH, HW = Hd.shape[:2]; yy, xx = np.mgrid[0:HH, 0:HW]
paint = np.zeros((HH, HW)); keep = np.zeros((HH, HW))
def line(p, q, sigma, strength, buf):
    (u0,v0),(u1,v1) = vuv[p], vuv[q]; x0,y0,x1,y1 = u0*HW,(1-v0)*HH,u1*HW,(1-v1)*HH
    if abs(x1-x0) > 60 or abs(y1-y0) > 60: return
    X0,X1,Y0,Y1 = int(min(x0,x1)-3*sigma), int(max(x0,x1)+3*sigma)+1, int(min(y0,y1)-3*sigma), int(max(y0,y1)+3*sigma)+1
    px, py = xx[Y0:Y1,X0:X1], yy[Y0:Y1,X0:X1]; dx, dy = x1-x0, y1-y0; L2 = dx*dx+dy*dy+1e-9
    t = np.clip(((px-x0)*dx + (py-y0)*dy)/L2, 0, 1); d2 = (px-(x0+t*dx))**2 + (py-(y0+t*dy))**2
    buf[Y0:Y1,X0:X1] = np.maximum(buf[Y0:Y1,X0:X1], np.exp(-0.5*d2/sigma**2)*strength)
def loop_lines(vs, sigma, strength, buf):
    S = set(int(v) for v in vs if int(v) in vuv)
    for a, b in edges:
        if int(a) in S and int(b) in S: line(int(a), int(b), sigma, strength, buf)
def splat(vs, sigma, strength, buf):
    for vi in vs:
        if vi not in vuv: continue
        u, v = vuv[vi]; px, py = u*HW, (1-v)*HH; y0, y1, x0, x1 = int(py-3*sigma), int(py+3*sigma)+1, int(px-3*sigma), int(px+3*sigma)+1
        g = np.exp(-0.5*(((xx[y0:y1,x0:x1]-px)**2 + (yy[y0:y1,x0:x1]-py)**2)/sigma**2)); buf[y0:y1, x0:x1] = np.maximum(buf[y0:y1, x0:x1], g*strength)
front = P0[:,1] < -0.05
up_margin = np.where((dB > 0.003) & (de < 0.0140) & (P0[:,2] > 1.5885) & front)[0]      # solo il loop del margine (a contatto col bulbo)
lo_margin = np.where((dS > 0.0015) & (de < 0.0140) & (P0[:,2] < 1.5885) & front)[0]
lid = np.where((dB > 0.0008) & (dB <= 0.0045) & (de < 0.026) & (P0[:,2] > 1.590) & front)[0]
rep["guide"] = {"margine_sup": int(len(up_margin)), "margine_inf": int(len(lo_margin)), "palpebra": int(len(lid))}
loop_lines(up_margin, 3.2, 0.60, paint); loop_lines(lo_margin, 2.4, 0.22, paint); splat(lid, 26, 0.13, paint)
loop_lines(up_margin, 7.0, 1.0, keep)     # zona da conservare (linea ciglia) quando riduco il trucco esistente
# riduzione del trucco esistente (virgola e liner pesante): pixel scuri nella regione degli occhi -> 50% verso la pelle sfocata locale
eye_px = np.zeros((HH, HW), bool)
for vi in np.concatenate([up_margin, lo_margin, lid]):
    if vi in vuv: u, v = vuv[vi]; px, py = int(u*HW), int((1-v)*HH); eye_px[max(0,py-70):py+70, max(0,px-70):px+70] = True
lum = Hd[..., :3].mean(-1)
# pelle locale: media mobile grossolana (box 41 px) dei pixel non scuri
def box(a, r):
    c = np.cumsum(np.cumsum(np.pad(a, ((r+1, r), (r+1, r))), 0), 1); return (c[2*r+1:, 2*r+1:] - c[:-2*r-1, 2*r+1:] - c[2*r+1:, :-2*r-1] + c[:-2*r-1, :-2*r-1])
mask_skin = (lum > 0.42).astype(np.float64); cnt = box(mask_skin, 20) + 1e-6
skin = np.stack([box(Hd[...,i]*mask_skin, 20)/cnt for i in range(3)], -1)
dark = np.clip((0.40 - lum)/0.20, 0, 1)*eye_px*(1 - keep)      # quanto è trucco (scuro), fuori dalla linea ciglia
red = 0.5*dark[...,None]
Hd2 = Hd.copy(); Hd2[..., :3] = Hd[..., :3]*(1-red) + skin*red
tint = np.array([0.22, 0.14, 0.11]); pw = paint[...,None]
Hd2[..., :3] = Hd2[..., :3]*(1-pw) + tint*pw*(Hd2[..., :3].mean(-1, keepdims=True)/0.6).clip(0.35, 1.1)
head_v2 = save("head_d_v2", Hd2, fmt="JPEG"); rep["volto"] = head_v2; save("head_d_v2_maschera_debug", np.repeat(np.clip(paint + 0.5*dark, 0, 1)[...,None], 4, -1), folder=os.path.join(SCR, "v2"))
# ---------------- 3. SOPRACCIGLIA e CIGLIA: texture ----------------
Eb = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\eyebrows_d.png")); Eb2 = Eb.copy(); Eb2[..., 3] = np.clip(Eb[..., 3]*1.6, 0, 1); Eb2[..., :3] = Eb[..., :3]*np.array([0.60, 0.47, 0.38])
brow_v2 = save("eyebrows_d_v2", Eb2); rep["sopracciglia_tex"] = brow_v2
El = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\eyelashes_d.png")); El2 = El.copy(); hl = El.shape[0]
El2[:hl//2, :, 3] = np.clip(El[:hl//2, :, 3]*1.22, 0, 1); El2[hl//2:, :, 3] = np.clip(El[hl//2:, :, 3]*1.08, 0, 1); El2[..., :3] = El[..., :3]*0.85
lash_v2 = save("eyelashes_d_v2", El2); rep["ciglia_tex"] = lash_v2
# ---------------- 4. materiali -> copie (solo il nodo immagine; nessun nodo di prova) ----------------
def set_img(matname, match, path):
    img = bpy.data.images.load(path, check_existing=True)
    for n in bpy.data.materials[matname].node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and match in n.image.name: n.image = img
set_img("Eye Left", "eyes_d", eye122); set_img("Head", "head_d", head_v2)
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"): set_img(mn, "eyebrows_d", brow_v2)
set_img("Eyelashes Lower-1", "eyelashes_d", lash_v2)
rep["materiali"] = {mn: [n.image.filepath for n in bpy.data.materials[mn].node_tree.nodes if n.type == "TEX_IMAGE" and n.image] for mn in ("Eye Left", "Head", "Eyebrows_Primary-1", "Eyelashes Lower-1")}
# ---------------- 5. SOPRACCIGLIA: chiavi -1 mm e -2 mm lungo la superficie della pelle ----------------
Hb = bpy.data.objects["G9 Eyebrows Card Style 12 Mesh"]; nb = len(Hb.data.vertices); a = np.empty(nb*3, np.float32); Hb.data.shape_keys.key_blocks[0].data.foreach_get("co", a); BP = a.reshape(-1,3).astype(np.float64)
polys = [list(p.vertices) for p in m.polygons if all(P0[v,2] > 1.55 and P0[v,1] < 0.0 for v in p.vertices)]
bvh = BVHTree.FromPolygons([Vector(v) for v in P0], polys, all_triangles=False)
def brow_key(name, dz):
    Q = BP.copy()
    for i in range(nb):
        loc, nrm, _, dist = bvh.find_nearest(Vector(BP[i]), 0.02)
        if loc is None: continue
        off = (Vector(BP[i]) - loc).dot(nrm)                  # distanza firmata dalla pelle
        tgt = Vector(BP[i]) - Vector((0, 0, dz))
        loc2, nrm2, _, _ = bvh.find_nearest(tgt, 0.02)
        if loc2 is None: continue
        Q[i] = np.array(loc2 + nrm2*off)
    hk = Hb.data.shape_keys.key_blocks
    if name in hk: Hb.shape_key_remove(hk[name])
    k = Hb.shape_key_add(name=name, from_mix=False); k.value = 0.0; k.data.foreach_set("co", Q.astype(np.float32).ravel())
    D = Q - BP; return {"dz_medio_mm": round(float(D[:,2].mean())*1000, 2), "max_mm": round(float(np.linalg.norm(D,axis=1).max())*1000, 2)}
rep["sopracciglia_chiavi"] = {"LYRA_V2_sopracciglia_1mm": brow_key("LYRA_V2_sopracciglia_1mm", 0.001), "LYRA_V2_sopracciglia_2mm": brow_key("LYRA_V2_sopracciglia_2mm", 0.002)}
# ---------------- 6. CIGLIA: chiavi mancanti trasferite dalla pelle (tutte quelle con pelle alle radici > 0,5 mm) ----------------
L = bpy.data.objects["Genesis 9 Eyelashes Mesh"]; nl = len(L.data.vertices); a = np.empty(nl*3, np.float32); L.data.shape_keys.key_blocks[0].data.foreach_get("co", a); LP = a.reshape(-1,3).astype(np.float64)
kd = KDTree(N)
for i, c in enumerate(P0): kd.insert(Vector(c), i)
kd.balance()
near = np.array([kd.find(Vector(LP[i]))[1] for i in range(nl)]); dist = np.array([kd.find(Vector(LP[i]))[2] for i in range(nl)])
roots = dist < 0.004; lower_root = roots & (P0[near,2] < 1.5875); upper_root = roots & (P0[near,2] >= 1.5875)
have = set(k.name for k in L.data.shape_keys.key_blocks); added = {}
for k in kb[1:]:
    if k.name.startswith("LYRA_") or k.name in have: continue
    D = co(k) - P0; ml = float(np.linalg.norm(D[near[lower_root]], axis=1).max())*1000; mu = float(np.linalg.norm(D[near[upper_root]], axis=1).max())*1000
    if max(ml, mu) <= 0.5: continue
    nk = L.shape_key_add(name=k.name, from_mix=False); nk.value = 0.0; nk.data.foreach_set("co", (LP + D[near]).astype(np.float32).ravel())
    added[k.name] = {"inf_mm": round(ml,2), "sup_mm": round(mu,2)}
rep["ciglia_chiavi_aggiunte"] = {"n": len(added), "nomi": added, "totale_chiavi_ciglia": len(L.data.shape_keys.key_blocks)}
# ---------------- 7. luci simmetriche (collezione spenta in render) + camere ----------------
rep["luci_esistenti"] = [(o.name, o.data.type, round(o.data.energy,1), [round(v,2) for v in o.location]) for o in bpy.data.objects if o.type == "LIGHT"]
coll = bpy.data.collections.new("V2_luci_simmetriche"); bpy.context.scene.collection.children.link(coll)
rig = bpy.data.objects["Genesis 9"]; eL = rig.matrix_world @ rig.pose.bones["l_eye"].head; eR = rig.matrix_world @ rig.pose.bones["r_eye"].head; Tc = (eL+eR)/2
for nm, ang, en in (("V2_key_sx", -35, 60), ("V2_key_dx", 35, 60), ("V2_fill", 0, 25)):
    ld = bpy.data.lights.new(nm, "AREA"); ld.energy = en; ld.size = 0.5; lo = bpy.data.objects.new(nm, ld); coll.objects.link(lo)
    a = math.radians(ang); pos = Vector((Tc.x + 0.8*math.sin(a), Tc.y - 0.8*math.cos(a), Tc.z + (0.25 if nm != "V2_fill" else -0.1))); lo.location = pos; lo.rotation_euler = (Tc - pos).to_track_quat('-Z', 'Y').to_euler(); lo.hide_render = True
sc = bpy.context.scene
for nm, ang in (("V2_cam_occhi", 0), ("V2_cam_occhi34", 40)):
    cd = bpy.data.cameras.new(nm); cam = bpy.data.objects.new(nm, cd); sc.collection.objects.link(cam); a = math.radians(ang)
    pos = Vector((Tc.x + 0.42*math.sin(a), Tc.y - 0.42*math.cos(a), Tc.z + 0.005)); cam.location = pos; cam.rotation_euler = (Tc - pos).to_track_quat('-Z', 'Y').to_euler(); cd.lens = 100; cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
bpy.ops.wm.save_mainfile(); rep["salvato"] = bpy.data.filepath
print(json.dumps(rep, indent=1, ensure_ascii=False))
