"""VOLTO V1 — setup (v76 da v75, verifica ordine vertici, delta DAZ) · chiavi capelli + render · mosaico. Eseguiti via socket add-on MCP il 2026-12-03."""
# ===== s10_setup.py =====
import bpy, os, gzip, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
LIB = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Base\Morphs\Daz 3D"
SRC = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend")
WIP = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend")
assert bpy.data.filepath == WIP, bpy.data.filepath
print("file:", bpy.data.filepath)
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0])
def dsf(rel, shape_only=True):
    raw = open(os.path.join(LIB, rel), "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    m = json.loads(raw)["modifier_library"][0]
    assert (not shape_only) or (not m.get("formulas")), rel
    d = np.zeros((N, 3))
    for i, x, y, z in m["morph"]["deltas"]["values"]: d[int(i)] = (x, -z, y)
    return d * 0.01
# verifica ordine dei vertici e assi
ref = dsf(r"FACS\facs_bs_CheekPuffLeft.dsf", False) + dsf(r"FACS\facs_bs_CheekPuffRight.dsf", False); got = co(kb["cheekPuff"]) - P0
err = float(np.abs(ref-got).max())*1000; print("VERIFICA cheekPuff L+R: max", round(float(np.abs(ref).max())*1000,2), "mm, errore", round(err,4), "mm")
assert err < 0.05
M = {}
for n in ("FaceHeart", "FaceRound", "FaceSquare", "CheekSize"):
    M[n] = dsf(fr"Head Asymmetry\head_bs_Asymmetry{n}Left.dsf") + dsf(fr"Head Asymmetry\head_bs_Asymmetry{n}Right.dsf")
np.save(os.path.join(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad", "daz_face_morphs.npy"), np.stack([M[n] for n in ("FaceHeart","FaceRound","FaceSquare","CheekSize")]))
front = (P0[:,1] < -0.015) & (P0[:,2] > 1.38)
def width(P, z, tol=0.0026):
    b = front & (np.abs(P0[:,2]-z) < tol); return float((P[b,0].max()-P[b,0].min())*1000)
zs = {"fronte 1.62": 1.62, "tempie 1.60": 1.60, "zigomi 1.573": 1.573, "sotto zigomi 1.55": 1.55, "bocca 1.5235": 1.5235, "sotto bocca 1.508": 1.508, "mento 1.49": 1.49, "mento 1.48": 1.48}
rep = {"base": {k: round(width(P0, z), 1) for k, z in zs.items()}}
mid = front & (np.abs(P0[:,0]) < 0.0025)
for n, d in M.items():
    P = P0 + d
    r = {k: round(width(P, z) - width(P0, z), 1) for k, z in zs.items()}
    nz = np.linalg.norm(d, axis=1) > 1e-5
    r["z_range"] = [round(float(P0[nz,2].min()),3), round(float(P0[nz,2].max()),3)]
    r["max_mm"] = round(float(np.linalg.norm(d,axis=1).max())*1000, 1)
    r["mento_dz_mm"] = round(float(d[mid & (P0[:,2] < 1.49), 2].mean())*1000, 2)
    r["mento_dy_mm"] = round(float(-d[mid & (P0[:,2] < 1.49), 1].mean())*1000, 2)
    r["labbra_max_mm"] = round(float(np.linalg.norm(d[mid & (P0[:,2] > 1.51) & (P0[:,2] < 1.545)], axis=1).max())*1000, 2)
    r["occhi_max_mm"] = round(float(np.linalg.norm(d[(np.abs(np.abs(P0[:,0])-0.032) < 0.02) & (np.abs(P0[:,2]-1.5885) < 0.012) & front], axis=1).max())*1000, 2)
    rep[n] = r
print(json.dumps(rep, indent=1))

# ===== s13_render.py (chiavi capelli, controllo bocca, render) =====
import bpy, os, json, time, math, numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v1"
os.makedirs(OUT, exist_ok=True)
WIP = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend")
assert bpy.data.filepath == WIP
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(o, k):
    n = len(o.data.vertices); a = np.empty(n*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(B, kb[0]); DA = co(B, kb["LYRA_V1_A"]) - P0; DB = co(B, kb["LYRA_V1_B"]) - P0
# ---- 1. capelli: chiavi che seguono la pelle (piena entro 12 mm, nulla oltre 40 mm)
H = bpy.data.objects["Lyra_Capelli_Cards"]; nh = len(H.data.vertices)
a = np.empty(nh*3, np.float32); H.data.vertices.foreach_get("co", a); HP = a.reshape(-1,3).astype(np.float64)
moved = np.where(np.linalg.norm(DB, axis=1) > 1e-6)[0]
kd = KDTree(len(moved))
for j, i in enumerate(moved): kd.insert(Vector(P0[i]), j)
kd.balance()
wgt = np.zeros(nh); idx = np.zeros(nh, int)
cand = np.where((HP[:,2] > 1.42) & (HP[:,2] < 1.60) & (HP[:,1] < 0.03))[0]
for i in cand:
    _, j, dist = kd.find(Vector(HP[i]))
    if dist < 0.040:
        t = np.clip((dist-0.012)/(0.040-0.012), 0, 1); wgt[i] = 1 - t*t*(3-2*t); idx[i] = moved[j]
if H.data.shape_keys is None: H.shape_key_add(name="Basis", from_mix=False)
for name, D in (("LYRA_V1_A", DA), ("LYRA_V1_B", DB)):
    hk = H.data.shape_keys.key_blocks
    if name in hk: H.shape_key_remove(hk[name])
    k = H.shape_key_add(name=name, from_mix=False); k.value = 0.0
    k.data.foreach_set("co", (HP + D[idx]*wgt[:,None]).astype(np.float32).ravel())
print("capelli: vertici che seguono", int((wgt > 0).sum()), "max mm", round(float((np.linalg.norm(DB[idx],axis=1)*wgt).max())*1000, 2))
# ---- 2. bocca interna: distanza minima fra la mesh Mouth e la pelle esterna della guancia, prima/dopo
M = bpy.data.objects["Genesis 9 Mouth Mesh"]; MP = co(M, M.data.shape_keys.key_blocks[0])
cheek = np.where((P0[:,1] < -0.02) & (np.abs(P0[:,0]) > 0.025) & (P0[:,2] > 1.49) & (P0[:,2] < 1.56))[0]
def mindist(P):
    kd2 = KDTree(len(cheek))
    for j, i in enumerate(cheek): kd2.insert(Vector(P[i]), j)
    kd2.balance(); return round(min(kd2.find(Vector(q))[2] for q in MP[::5])*1000, 2)
print("distanza minima bocca-guancia mm: base", mindist(P0), "A", mindist(P0+DA), "B", mindist(P0+DB))
bpy.ops.wm.save_mainfile(); print("SAVED con chiavi capelli")
# ---- 3. render
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "GPU"; sc.cycles.samples = 64; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.image_settings.file_format = "PNG"; sc.view_settings.exposure = -0.6
for o in bpy.data.objects:
    for m in o.modifiers:
        if m.type == "SUBSURF": m.show_render = False
rig = bpy.data.objects["Genesis 9"]
eL = rig.matrix_world @ rig.pose.bones["l_eye"].head; eR = rig.matrix_world @ rig.pose.bones["r_eye"].head
T = (eL + eR) / 2; T.z -= 0.035
def cam(name, ang, dist=1.0, lens=100):
    c = bpy.data.objects.get(name)
    if c is None:
        cd = bpy.data.cameras.new(name); c = bpy.data.objects.new(name, cd); sc.collection.objects.link(c)
    a = math.radians(ang); pos = Vector((T.x + dist*math.sin(a), T.y - dist*math.cos(a), T.z))
    c.location = pos; c.rotation_euler = (T - pos).to_track_quat('-Z', 'Y').to_euler()
    c.data.lens = lens; c.data.sensor_fit = "VERTICAL"; c.data.sensor_height = 36; return c
CAMS = {"front": cam("V1_cam_front", 0), "34": cam("V1_cam_34", 40), "profilo": cam("V1_cam_profilo", 90)}
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
RIPOSO = dict(eyeBlink=0.12, mouthSmile=0.15, cheekSquint=0.10)
D = dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
JAW = dict(jawOpen=0.7)
VARS = {"orig": {}, "A": {"LYRA_V1_A": 1.0}, "B": {"LYRA_V1_B": 1.0}}
SHOTS = [("neutro", {}, ["front", "34", "profilo"]), ("riposo", RIPOSO, ["front", "34"]), ("D", D, ["front", "34"]), ("jawOpen", JAW, ["front"])]
t0 = time.time()
for vn, vw in VARS.items():
    for en, ew, views in SHOTS:
        set_morphs(dict(ew, **vw))
        for view in views:
            sc.camera = CAMS[view]; sc.render.resolution_x = 700; sc.render.resolution_y = 900
            sc.render.filepath = os.path.join(OUT, f"{vn}_{en}_{view}.png"); bpy.ops.render.render(write_still=True)
            print(vn, en, view, round(time.time()-t0), "s")
set_morphs({})
print("RENDER V1 DONE")

# ===== s14_mosaico.py =====
import bpy, os, numpy as np, gpu, blf
from gpu_extras.batch import batch_for_shader
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v1"
REP = os.path.join(WS, r"reports\lyra2")
FR = os.path.join(WS, r"references\moodboard\video\frames")
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); px[..., 3] = 1; return px
def save(name, px, folder):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); im.filepath_raw = os.path.join(folder, name + ".png"); im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)
def resize(px, W, H):
    h, w = px.shape[:2]; ys = (np.arange(H) + 0.5) * h / H - 0.5; xs = (np.arange(W) + 0.5) * w / W - 0.5
    y0 = np.clip(np.floor(ys).astype(int), 0, h-1); y1 = np.clip(y0+1, 0, h-1); x0 = np.clip(np.floor(xs).astype(int), 0, w-1); x1 = np.clip(x0+1, 0, w-1)
    fy = (ys - y0)[:, None, None]; fx = (xs - x0)[None, :, None]
    return (px[y0][:, x0]*(1-fy)*(1-fx) + px[y0][:, x1]*(1-fy)*fx + px[y1][:, x0]*fy*(1-fx) + px[y1][:, x1]*fy*fx).astype(np.float32)
CW, CH = 420, 560   # cella
def cell_render(name):
    p = os.path.join(OUT, name + ".png")
    if not os.path.exists(p): return np.full((CH, CW, 4), (0.12, 0.12, 0.12, 1), np.float32)
    px = load(p)            # 700x900: volto al centro; ritaglio 500x667 (stesso rapporto 3:4)
    return resize(px[115:782, 100:600], CW, CH)
def cell_ref(rel, box):
    px = load(os.path.join(WS, rel)); x0, y0, x1, y1 = box; c = px[y0:y1, x0:x1]
    h, w = c.shape[:2]; s = min(CW/w, CH/h); r = resize(c, int(w*s), int(h*s))
    out = np.full((CH, CW, 4), (0.12, 0.12, 0.12, 1), np.float32); oy = (CH - r.shape[0])//2; ox = (CW - r.shape[1])//2
    out[oy:oy+r.shape[0], ox:ox+r.shape[1]] = r; return out
def label(text, W, H=34, size=20):
    off = gpu.types.GPUOffScreen(W, H)
    with off.bind():
        fb = gpu.state.active_framebuffer_get(); fb.clear(color=(0.08, 0.08, 0.08, 1.0))
        with gpu.matrix.push_pop():
            gpu.matrix.load_matrix(gpu.matrix.get_projection_matrix()); gpu.matrix.load_projection_matrix(__import__("mathutils").Matrix.OrthoProjection('XY', 4))
            gpu.matrix.load_identity()
            import mathutils
            proj = mathutils.Matrix(((2/W, 0, 0, -1), (0, 2/H, 0, -1), (0, 0, -1, 0), (0, 0, 0, 1)))
            gpu.matrix.load_projection_matrix(proj)
            blf.size(0, size); blf.color(0, 1, 1, 1, 1); blf.position(0, 8, 9, 0); blf.draw(0, text)
        buf = np.array(fb.read_color(0, 0, W, H, 4, 0, 'FLOAT').to_list(), np.float32)
    off.free()
    return buf[::-1]
REFS = {("neutro", "front"): (r"references\moodboard\lyra2_face_transfer_source_v01.png", (105, 50, 360, 350)),
        ("neutro", "34"): (r"references\moodboard\video\frames\video1_24.5s_E1_tre_quarti.png", (70, 230, 300, 480)),
        ("neutro", "profilo"): (r"references\moodboard\video\frames\video2_44.5s_testa_profilo.png", (440, 90, 660, 300)),
        ("riposo", "front"): (r"references\moodboard\video\frames\video5_00.4s.png", (180, 130, 300, 250)),
        ("D", "front"): (r"references\moodboard\video\frames\video5_02.9s.png", (180, 130, 300, 250))}
ROWS = [("neutro", "front", "Neutro · frontale"), ("neutro", "34", "Neutro · tre quarti"), ("neutro", "profilo", "Neutro · profilo"),
        ("riposo", "front", "Ricetta riposo · frontale"), ("riposo", "34", "Ricetta riposo · tre quarti"),
        ("D", "front", "Sorriso D · frontale"), ("D", "34", "Sorriso D · tre quarti"), ("jawOpen", "front", "jawOpen 0,7 · frontale")]
COLS = [("ref", "Lyra AI (riferimento)"), ("orig", "Lyra originale (v75)"), ("A", "Variante A · conservativa"), ("B", "Variante B · più vicina alla Lyra AI")]
gap = 6
blocks = []
head = np.concatenate([label(" ", 190)] + [np.concatenate([label(t, CW), np.full((34, gap, 4), 0.08, np.float32)], axis=1) for _, t in COLS], axis=1)
blocks.append(head)
for en, view, rt in ROWS:
    cells = []
    for cn, _ in COLS:
        if cn == "ref":
            c = cell_ref(*REFS[(en, view)]) if (en, view) in REFS else np.full((CH, CW, 4), (0.12, 0.12, 0.12, 1), np.float32)
        else:
            c = cell_render(f"{cn}_{en}_{view}")
        cells.append(c); cells.append(np.full((CH, gap, 4), 0.08, np.float32))
    rl = np.rot90(label(rt, CH, 34, 18), 1) if False else resize(np.rot90(label(rt, CH, 34, 18), 1), 190, CH)
    blocks.append(np.concatenate([rl] + cells, axis=1)); blocks.append(np.full((gap, blocks[-1].shape[1], 4), 0.08, np.float32))
mos = np.concatenate(blocks, axis=0)
save("L8_V1_volto_terzo_inferiore_mosaico_2026-12-03", mos, REP)
# mosaico compatto: solo neutro front/34/profilo per la lettura rapida
mos2 = np.concatenate(blocks[:7], axis=0)
save("L8_V1_volto_terzo_inferiore_neutro_2026-12-03", mos2, REP)
print("MOSAICO DONE", mos.shape)

# ===== s15_nohair.py (misure silhouette/zigomo/bocca, render senza capelli) =====
import bpy, os, json, time, numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v1"
WIP = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend")
assert bpy.data.filepath == WIP
B = bpy.data.objects["Genesis 9 Mesh"]; kb = B.data.shape_keys.key_blocks; N = len(B.data.vertices)
def co(o, k):
    n = len(o.data.vertices); a = np.empty(n*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(B, kb[0]); x, y, z = P0[:,0], P0[:,1], P0[:,2]
nrm = np.empty(N*3, np.float32); B.data.vertices.foreach_get("normal", nrm); NR = nrm.reshape(-1,3).astype(np.float64)
D = {v: co(B, kb["LYRA_V1_"+v]) - P0 for v in ("A", "B")}
rep = {}
# 1. silhouette frontale completa (tutti i vertici della testa, orecchie comprese) e solo viso (davanti alle orecchie)
head = z > 1.42
def width(P, zz, mask, tol=0.0026):
    b = mask & (np.abs(z-zz) < tol); return round(float((P[b,0].max()-P[b,0].min())*1000), 1)
for lab, zz in (("zigomi 1.573",1.573),("sotto zigomi 1.55",1.55),("bocca 1.5235",1.5235),("sotto bocca 1.508",1.508),("mento 1.49",1.49)):
    rep["silhouette_completa_"+lab] = {"base": width(P0, zz, head), "A": width(P0+D["A"], zz, head), "B": width(P0+D["B"], zz, head)}
# 2. spostamento netto lungo la normale sullo zigomo (|x| 50–62 mm, z 1,562–1,580, davanti)
zy = (np.abs(np.abs(x)-0.056) < 0.006) & (np.abs(z-1.571) < 0.009) & (y < -0.03)
for v in ("A", "B"):
    nd = (D[v]*NR).sum(1)[zy]; rep["zigomo_normale_mm_"+v] = {"media": round(float(nd.mean()*1000), 2), "max": round(float(nd.max()*1000), 2), "min": round(float(nd.min()*1000), 2), "n": int(zy.sum())}
    hol = (np.abs(np.abs(x)-0.047) < 0.008) & (np.abs(z-1.543) < 0.008) & (y < -0.03)
    rep["incavo_normale_mm_"+v] = round(float((D[v]*NR).sum(1)[hol].mean()*1000), 2)
# 3. gradino davanti all'orecchio: delta lungo y attorno a y=0 sulla mandibola
band = (z > 1.49) & (z < 1.55) & (np.abs(x) > 0.055)
for v in ("A", "B"):
    for lab, m in (("y<-0.012", band & (y < -0.012)), ("-0.012<y<0.012", band & (np.abs(y) < 0.012)), ("y>0.012", band & (y > 0.012))):
        rep[f"mandibola_laterale_{v}_{lab}_mm"] = round(float(np.linalg.norm(D[v][m],axis=1).mean()*1000), 2) if m.any() else None
# 4. bocca interna vs pelle mossa: a riposo, jawOpen 0,7, sorriso D (combinazione lineare su corpo e bocca)
M = bpy.data.objects["Genesis 9 Mouth Mesh"]; mk = M.data.shape_keys.key_blocks; M0 = co(M, mk[0])
def body(w, v=None):
    P = P0.copy()
    for n, val in w.items():
        for s in ("", "Left", "Right"):
            if n+s in kb: P += val*(co(B, kb[n+s]) - P0)
    if v: P += D[v]
    return P
def mouth(w):
    P = M0.copy()
    for n, val in w.items():
        for s in ("", "Left", "Right"):
            if n+s in mk: P += val*(co(M, mk[n+s]) - M0)
    return P
moved = np.where(np.linalg.norm(D["B"], axis=1) > 0.0005)[0]
Dr = dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
for lab, w in (("riposo", {}), ("jawOpen0.7", dict(jawOpen=0.7)), ("D", Dr)):
    MP = mouth(w); r = {}
    for v in (None, "A", "B"):
        P = body(w, v); kd = KDTree(len(moved))
        for j, i in enumerate(moved): kd.insert(Vector(P[i]), j)
        kd.balance()
        dmin = min(kd.find(Vector(q))[2] for q in MP[::3]); r[v or "base"] = round(dmin*1000, 2)
    rep["bocca_vs_pelle_mossa_min_mm_"+lab] = r
print(json.dumps(rep, indent=1, ensure_ascii=False))
# 5. render senza capelli
sc = bpy.context.scene; H = bpy.data.objects["Lyra_Capelli_Cards"]; H.hide_render = True
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
CAMS = {"front": bpy.data.objects["V1_cam_front"], "34": bpy.data.objects["V1_cam_34"], "profilo": bpy.data.objects["V1_cam_profilo"]}
VARS = {"orig": {}, "A": {"LYRA_V1_A": 1.0}, "B": {"LYRA_V1_B": 1.0}}
t0 = time.time()
for vn, vw in VARS.items():
    for en, ew, views in (("neutro", {}, ["front", "34", "profilo"]), ("jawOpen", dict(jawOpen=0.7), ["34"])):
        set_morphs(dict(ew, **vw))
        for view in views:
            sc.camera = CAMS[view]; sc.render.resolution_x = 700; sc.render.resolution_y = 900
            sc.render.filepath = os.path.join(OUT, f"{vn}_{en}_{view}_nocapelli.png"); bpy.ops.render.render(write_still=True)
            print(vn, en, view, "nocapelli", round(time.time()-t0), "s")
set_morphs({}); H.hide_render = False
print("RENDER NOHAIR DONE")
