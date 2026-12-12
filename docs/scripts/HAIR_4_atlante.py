"""HAIR 4 (L4, v08) — atlante delle hair cards "cotto" dai capelli VERI del MASTER.

Dal MASTER v11 (sola lettura, NON salvato): sceglie NCOL gruppi di ciocche reali (Hair Curves
RosaPerla, materiale Lyra_Rosa_PunteBionde), le "raddrizza" sulla curva media del gruppo
(coordinate: v = arco / lunghezza media, u = scostamento laterale) e le dispone in piano, una
colonna per gruppo. Render Cycles ortografico con sfondo trasparente → atlante RGBA.
Post: colore medio di ogni riga riportato sulla rampa approvata (EE8C70 → F09C86 → F2B596 → F3D0AE,
schiarita con HAIR_LIGHT) conservando la variazione tra i fili; pixel trasparenti riempiti col colore
della riga (niente aloni nelle mipmap); ultime NINNER colonne = strato interno (più scuro e denso).

Uso:
  blender.exe -b blender/master/lyra2_MASTER_v11_pelle.blend --python docs/scripts/HAIR_4_atlante.py
Variabili: HAIR_ATLAS (nome png), HAIR_NCOL (8), HAIR_NINNER (2), HAIR_LIGHT (0.6), HAIR_R (0.015),
           HAIR_MAXS (380 fili per colonna), HAIR_RADIUS (moltiplicatore spessore fili, 1.6)
"""
import bpy, os, math
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
TEXD = os.path.join(WS, r"exports\glb\textures_capelli"); os.makedirs(TEXD, exist_ok=True)
NAME = os.environ.get("HAIR_ATLAS", "capelli_atlas_v08_d.png")
OUT = os.path.join(TEXD, NAME)
PREV = os.path.join(WS, r"reports\lyra2\screens", NAME.replace(".png", "_anteprima.png"))
NCOL, NINNER = int(os.environ.get("HAIR_NCOL", "8")), int(os.environ.get("HAIR_NINNER", "2"))
LIGHT = float(os.environ.get("HAIR_LIGHT", "0.6"))
RG = float(os.environ.get("HAIR_R", "0.015")); MAXS = int(os.environ.get("HAIR_MAXS", "380"))
RADM = float(os.environ.get("HAIR_RADIUS", "1.6"))
EDGE = float(os.environ.get("HAIR_EDGE", "0.22"))
TIPX = float(os.environ.get("HAIR_TIPX", "1.2")); SPREADMAX = float(os.environ.get("HAIR_SPREAD", "2.5"))
SZ = 2048; WC = 0.04; H = NCOL * WC            # colonna larga 4 cm; atlante quadrato
RAMP = [(0.0, "EE8C70"), (0.60, "F09C86"), (0.85, "F2B596"), (0.97, "F3D0AE")]
assert bpy.data.filepath.endswith("lyra2_MASTER_v11_pelle.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("Esiste già: non sovrascrivo " + OUT)

hair = bpy.data.objects["Lyra_Capelli_RosaPerla"]; cv = hair.data
P = np.empty(len(cv.points) * 3, np.float32); cv.attributes["position"].data.foreach_get("vector", P)
M = np.array(hair.matrix_world); P = (P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]).astype(np.float64)
off = np.empty(len(cv.curves) + 1, np.int32); cv.curve_offset_data.foreach_get("value", off)
rig = bpy.data.objects["Genesis 9"]; head = np.array(rig.matrix_world @ rig.data.bones["head"].head_local)
c = head + np.array([0, 0, 0.08])
NS = len(off) - 1
seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
L = np.array([seg[off[i]:off[i + 1] - 1].sum() for i in range(NS)])
roots = P[off[:-1]]
rise = np.array([P[off[i]:off[i + 1], 2].max() - P[off[i], 2] for i in range(NS)])

def strand(i):
    return P[off[i]:off[i + 1]]
def arc(p):
    return np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
def at(p, a, s):
    return np.stack([np.interp(s, a, p[:, j]) for j in range(3)], -1)

# semi: ciocche lunghe (onde complete) ben distribuite sullo scalpo (campionamento del punto più lontano)
rng = np.random.default_rng(11)
cand = np.nonzero((L > np.percentile(L, 70)) & (rise < 0.012))[0]
seeds = [cand[np.argmin(roots[cand, 2] * -1)]]   # parte dal più alto
d = np.linalg.norm(roots[cand] - roots[seeds[0]], axis=1)
while len(seeds) < NCOL:
    k = cand[np.argmax(d)]; seeds.append(k)
    d = np.minimum(d, np.linalg.norm(roots[cand] - roots[k], axis=1))
lines = []                                       # (colonna, punti 2D)
# semi di riserva: se un gruppo si apre troppo (es. sopra l'orecchio) si passa al seme successivo
extra = [k for k in cand[np.argsort(-L[cand])] if k not in seeds]
col = 0; si = 0
while col < NCOL:
    sd = seeds[si] if si < len(seeds) else extra[si - len(seeds)]; si += 1
    grp = np.nonzero((np.linalg.norm(roots - roots[sd], axis=1) < RG) & (L > 0.5 * L[sd]) & (rise < 0.012))[0]
    if len(grp) > MAXS: grp = rng.choice(grp, MAXS, replace=False)
    # curva media (a frazione d'arco) e suo sistema di riferimento
    F = np.linspace(0, 1, 64)
    R = np.stack([at(strand(i), arc(strand(i)), F * L[i]) for i in grp])
    mean = R.mean(0); am = arc(mean); Lm = am[-1]
    t = np.gradient(mean, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    ax_ = np.stack([np.full(64, c[0]), np.full(64, c[1]), np.minimum(mean[:, 2], c[2])], 1)
    r = mean - ax_; r /= np.linalg.norm(r, axis=1)[:, None]
    side = np.cross(t, r); side /= np.linalg.norm(side, axis=1)[:, None]
    half = WC / 2 * 0.86
    mine = []
    for i in grp:
        p = strand(i); a = arc(p); s = np.linspace(0, a[-1], 96)
        q = at(p, a, s); sm = np.clip(s, 0, Lm)
        mp = at(mean, am, sm); sd_ = at(side, am, sm)
        u = np.einsum("ij,ij->i", q - mp, sd_)
        if np.abs(u).max() > half * 1.6: continue         # filo che esce dal gruppo: scartato (niente accumuli ai bordi)
        mine.append((u, np.clip(s / (TIPX * Lm), 0, 1.0)))   # TIPX>1: le punte si distribuiscono prima del bordo (niente punte tagliate)
    if len(mine) < int(os.environ.get("HAIR_MINS", "140")):
        print("seme", int(sd), "scartato: fili nel gruppo", len(mine)); continue
    # ricentra il gruppo sulla sua mediana (le onde restano nella geometria della card)
    vb = np.linspace(0, 1, 41)
    U = np.array([np.interp(vb, v_, u_, right=np.nan) for u_, v_ in mine])
    cen = np.nanmedian(U, 0); cen = np.where(np.isnan(cen), np.nanmedian(U[:, :20]), cen)
    cen = np.convolve(np.pad(cen, 4, mode="edge"), np.ones(9) / 9, "valid")
    U2 = [u_ - np.interp(v_, vb, cen) for u_, v_ in mine]
    if os.environ.get("HAIR_ATLAS_STRAIGHT") == "1":      # capelli pettinati: fili quasi paralleli (onde dei fili tolte)
        def _sm(a, n=31):
            for _ in range(3): a = np.convolve(np.pad(a, n // 2, mode="edge"), np.ones(n) / n, "valid")
            return a
        U2 = [np.mean(u2[: max(3, len(u2) // 3)]) * (1 - 0.3 * v_) + (u2 - _sm(u2, 3)) * 0.3 for u2, (_, v_) in zip(U2, mine)]
    p90 = np.percentile(np.abs(np.concatenate(U2)), 90)
    spread = float(np.clip(0.8 * half / max(p90, 1e-4), 1.0, SPREADMAX))   # il gruppo riempie la card
    kept = []
    for u2, (u_, v_) in zip(U2, mine):
        u2 = u2 * spread
        if np.abs(u2).max() > half * 1.1: continue
        kept.append((col, np.stack([(col + 0.5) * WC + np.clip(u2, -half, half), -v_ * H], 1)))
    mine = kept
    lines += mine
    print("colonna", col, "seme", int(sd), "fili", len(mine), "di", len(grp), "lunghezza media (m)", round(Lm, 3))
    col += 1

# oggetto Hair Curves piatto (copia dell'oggetto: stesso materiale e stesso profilo dei fili)
hc = bpy.data.hair_curves.new("LYRA_atlante") if hasattr(bpy.data, "hair_curves") else None
sizes = [len(l[1]) for l in lines]
hc.add_curves(sizes)
pos = np.concatenate([np.stack([l[1][:, 0], np.zeros(len(l[1])), l[1][:, 1]], 1) for l in lines]).astype(np.float32)
hc.attributes["position"].data.foreach_set("vector", pos.ravel())
ob = hair.copy(); ob.data = hc; ob.parent = None; ob.parent_type = "OBJECT"
ob.matrix_parent_inverse.identity(); ob.location = (0, 0, 0); ob.rotation_euler = (0, 0, 0)
ob.scale = (RADM, RADM, RADM)        # fili più spessi (×RADM); le posizioni vengono divise per RADM
hc.attributes["position"].data.foreach_set("vector", (pos / RADM).ravel())
if hc.materials: hc.materials.clear()
for m in hair.data.materials: hc.materials.append(m)

sc = bpy.data.scenes.new("ATLANTE"); sc.collection.objects.link(ob)
wd = bpy.data.worlds.new("ATL"); wd.use_nodes = True
bg = [n for n in wd.node_tree.nodes if n.bl_idname == "ShaderNodeBackground"][0]
bg.inputs["Color"].default_value = (1, 1, 1, 1); bg.inputs["Strength"].default_value = 0.9
sc.world = wd
sd = bpy.data.lights.new("ATL_sun", "SUN"); sd.energy = 1.5; sl = bpy.data.objects.new("ATL_sun", sd)
sl.rotation_euler = (math.radians(70), 0, math.radians(-15)); sc.collection.objects.link(sl)
cd = bpy.data.cameras.new("ATL"); cd.type = "ORTHO"; cd.ortho_scale = H
cam = bpy.data.objects.new("ATL", cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (H / 2, -1.0, -H / 2); cam.rotation_euler = (math.radians(90), 0, 0)
sc.render.engine = "CYCLES"
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.cycles.samples = 128; sc.cycles.use_denoising = False
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = SZ; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
raw = OUT.replace(".png", "_raw.png"); sc.render.filepath = raw
bpy.ops.render.render(write_still=True, scene=sc.name)
print("RENDER", raw)

# ---- post: colore sulla rampa approvata, riempimento, strato interno ----
im = bpy.data.images.load(raw); im.colorspace_settings.name = "Non-Color"
a = np.empty(SZ * SZ * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(SZ, SZ, 4)[::-1].copy()   # riga 0 = radice
def srgb2lin(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def lin2srgb(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
def lin(h): return srgb2lin(np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]))
vv = np.linspace(0, 1, SZ)
tgt = np.stack([np.interp(vv, [p for p, _ in RAMP], [lin(h)[j] for _, h in RAMP]) for j in range(3)], -1) ** LIGHT
rgb = srgb2lin(a[..., :3]); al = a[..., 3]
cw = SZ // NCOL; k = np.ones(41) / 41
outp = np.zeros_like(a)
for ci in range(NCOL):
    sl_ = slice(ci * cw, (ci + 1) * cw)
    src = ci if ci < NCOL - NINNER else 2 * (ci - (NCOL - NINNER)) + 2   # strato interno: dalle colonne piene 2, 4
    ss = slice(src * cw, (src + 1) * cw)
    A = al[:, ss]; C = rgb[:, ss]
    w = A.sum(1) + 1e-4
    mrow = (C * A[..., None]).sum(1) / w[:, None]
    mrow = np.stack([np.convolve(np.pad(mrow[:, j], 20, mode="edge"), k, "valid") for j in range(3)], -1)
    # tinta = rampa approvata; dai fili si tiene solo la variazione di luminosità
    lum = C @ np.array([0.2126, 0.7152, 0.0722]); lrow = mrow @ np.array([0.2126, 0.7152, 0.0722])
    shade = np.clip(lum / np.maximum(lrow[:, None], 1e-4), 0.55, 1.35)
    C2 = np.clip(tgt[:, None, :] * shade[..., None], 0, 1)
    A2 = np.clip(A * 1.35, 0, 1)
    if ci >= NCOL - NINNER:                       # strato interno: più denso e più scuro
        Ab = A2.copy()
        for dx in (-3, -2, -1, 1, 2, 3): Ab = np.maximum(Ab, np.roll(A2, dx, 1) * 0.8)
        A2 = Ab; C2 = C2 * 0.72
    # bordi della colonna e punte sfumati: niente bordi netti delle card, punte che si stringono
    xr = (np.arange(cw) + 0.5) / cw
    edge = np.clip(np.minimum(xr, 1 - xr) / EDGE, 0, 1) ** 1.5
    tip = np.clip((0.985 - vv) / 0.22, 0, 1) ** 0.8
    A2 = A2 * edge[None, :] * tip[:, None] * np.clip(vv / 0.006, 0, 1)[:, None]
    C2 = np.where(A2[..., None] > 0.02, C2, tgt[:, None, :] * (0.72 if ci >= NCOL - NINNER else 1))
    outp[:, sl_, :3] = lin2srgb(C2); outp[:, sl_, 3] = A2
    print("colonna", ci, "copertura alfa media", round(float(A2.mean()), 3))
img = bpy.data.images.new("atlas", SZ, SZ, alpha=True); img.colorspace_settings.name = "Non-Color"
img.pixels.foreach_set(outp[::-1].ravel()); img.filepath_raw = OUT; img.file_format = "PNG"; img.save()
# anteprima su sfondo scuro (per il mosaico)
bgc = np.array([0.08, 0.08, 0.1])
pv = outp[..., :3] * outp[..., 3:] + bgc * (1 - outp[..., 3:])
pim = bpy.data.images.new("prev", SZ, SZ); pim.colorspace_settings.name = "Non-Color"
pim.pixels.foreach_set(np.concatenate([pv, np.ones((SZ, SZ, 1))], -1)[::-1].astype(np.float32).ravel())
pim.filepath_raw = PREV; pim.file_format = "PNG"; pim.save()
print("SALVATO", OUT, "anteprima", PREV)
