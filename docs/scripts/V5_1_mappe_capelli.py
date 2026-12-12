"""V5-1 (04/12) — mappe "Natural Hair" derivate dall'atlante approvato v08d (stesso layout: UV, card e ritocchi invariati).

Sorgenti (sola lettura): exports/glb/textures_capelli/capelli_atlas_v08d_lisci_d.png (colore+alpha in uso nella v34)
                         e capelli_atlas_v08d_lisci_d_raw.png (render Cycles grezzo dei fili veri, stesso layout).
Layout dell'atlante (HAIR_4_atlante.py): 8 colonne da 256 px, fili VERTICALI (v = lungo il filo), colonne 6–7 = strato interno.
Nell'array di Blender la riga 0 è la PUNTA, l'ultima la RADICE.

Uscite in exports/glb/textures_v15_V5/ (+ copie WebP per la pagina di prova in web/lyra-slice/public/v5/):
  capelli_v5_d.png    colore + alpha (stesso atlante RGBA): fibre chiare/scure lungo il filo, ombre fra le ciocche,
                      radici un po' più scure; media di ogni riga e colonna riportata a quella originale (identità cromatica).
                      Alpha: le zone semitrasparenti diventano fibre (soglia su un campo di fili) con copertura media invariata.
  capelli_v5_n.png    normal map tangente (X = attraverso il filo, Y = lungo il filo): rilievo dei fili + ciocca "tonda".
  capelli_v5_orm.png  1024², R = occlusione (solo luce ambiente), G = roughness 0,32–0,70 variabile per filo.
Uso: blender.exe -b --factory-startup --python docs/scripts/V5_1_mappe_capelli.py
Variante: V5_VAR=51 → file capelli_v51_* (V5.1, 04/12: fibre più morbide e meno uniformi, radici e strato interno più
profondi, punte bionde luminose, roughness più alta, ciocca meno "tonda" e bordi a fibre più ampi contro lo zig-zag).
V5_VAR=52 → capelli_v52_* (V5.2, 04/12: V5.1 più uniforme — inDark 0,95, rootAO 0,18, clumpVar 0,04, tilt 0,20).
La V5 (V5_VAR vuota) resta identica: stessi parametri e stesso seme.
"""
import bpy, os, json
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SRC = os.path.join(WS, r"exports\glb\textures_capelli")
OUT = os.path.join(WS, r"exports\glb\textures_v15_V5"); os.makedirs(OUT, exist_ok=True)
WEB = os.path.join(WS, r"web\lyra-slice\public\v5"); os.makedirs(WEB, exist_ok=True)
SZ, NCOL, NINNER = 2048, 8, 2; CW = SZ // NCOL
VAR = os.environ.get("V5_VAR", "")
TAG = ("v" + VAR) if VAR else "v5"                 # v5 | v51
P = dict(fiber=0.15, gapAO=0.30, rootAO=0.16, hue=0.035, nStr=0.55, tilt=0.42, tiltIn=0.2, ditherW=0.18,
         rough=0.47, roughVar=0.10, roughTip=0.06, roughIn=0.08,
         # parametri aggiunti per V5.1 (con questi valori neutri la V5 non cambia)
         mix=(0.35, 0.30, 0.20, 0.35), clumpVar=0.0, rootLen=0.18, inDark=1.0, tipBlond=0.0, tipFrom=0.65, sat=1.0, edgeFib=0.0)
if VAR == "51":
    P.update(fiber=0.09, mix=(0.12, 0.30, 0.45, 0.25), clumpVar=0.10, gapAO=0.38, rootAO=0.32, rootLen=0.28, inDark=0.82,
             tipBlond=0.55, tipFrom=0.6, sat=1.06, hue=0.025, nStr=0.40, tilt=0.30, tiltIn=0.15, ditherW=0.24,
             rough=0.53, roughVar=0.07, roughTip=0.05, roughIn=0.07, edgeFib=0.14)
if VAR == "52":   # V5.2 (04/12): V5.1 più uniforme per v1_ok — interno quasi come l'esterno, radici più leggere, meno chiazze, riflesso meno a nastro
    P.update(fiber=0.09, mix=(0.12, 0.30, 0.45, 0.25), clumpVar=0.04, gapAO=0.38, rootAO=0.18, rootLen=0.28, inDark=0.95,
             tipBlond=0.55, tipFrom=0.6, sat=1.06, hue=0.025, nStr=0.40, tilt=0.20, tiltIn=0.15, ditherW=0.24,
             rough=0.53, roughVar=0.07, roughTip=0.05, roughIn=0.07, edgeFib=0.14)
rng = np.random.default_rng(20261204)

def load(n):
    im = bpy.data.images.load(os.path.join(SRC, n)); im.colorspace_settings.name = "Non-Color"
    a = np.empty(SZ * SZ * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(SZ, SZ, 4).astype(np.float64)
def save(a, name, web=None, q=95):
    h, w = a.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=True); im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel())
    im.filepath_raw = os.path.join(OUT, name); im.file_format = "PNG"; im.save()
    if web:
        im.filepath_raw = os.path.join(WEB, web); im.file_format = "WEBP"; im.save(quality=q)
def s2l(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def l2s(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
def blur1(a, r, ax):   # media mobile (box) lungo un asse, bordi ripetuti
    if r < 1: return a
    pad = [(0, 0)] * a.ndim; pad[ax] = (r, r); p = np.pad(a, pad, mode="edge")
    c = np.cumsum(p, axis=ax); c = np.insert(c, 0, 0, axis=ax); n = 2 * r + 1
    return (np.take(c, range(n, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - n), axis=ax)) / n
def noise1d(n, corr):   # rumore 1D liscio, deviazione 1
    x = rng.standard_normal(n + 64); x = blur1(blur1(x, max(1, int(corr)), 0), max(1, int(corr)), 0)
    return (x - x.mean()) / (x.std() + 1e-9)

d = load("capelli_atlas_v08d_lisci_d.png"); raw = load("capelli_atlas_v08d_lisci_d_raw.png")
A = d[..., 3]; C = s2l(d[..., :3])
lumr = s2l(raw[..., :3]) @ np.array([0.2126, 0.7152, 0.0722])
yy = np.arange(SZ); s = 1 - yy / (SZ - 1)            # 0 = radice, 1 = punta
outC = np.zeros_like(C); outA = np.zeros_like(A); N = np.zeros((SZ, SZ, 3)); R = np.zeros((SZ, SZ)); G = np.zeros((SZ, SZ))
stats = []
for ci in range(NCOL):
    sl = slice(ci * CW, (ci + 1) * CW); inner = ci >= NCOL - NINNER
    a, c = A[:, sl], C[:, sl]
    u = np.arange(CW)[None, :].astype(float)
    # --- campo dei fili: rumore procedurale verticale con leggera deriva + struttura vera del render grezzo
    def fib(corr, drift):
        base = noise1d(CW + 64, corr); dv = noise1d(SZ, 180)[:SZ] * drift
        return np.interp(u + 32 + dv[:, None], np.arange(base.size), base)
    Ffine, Fmid, Fclump = fib(1, 1.5), fib(3, 3), fib(10, 6)
    lr = lumr[:, sl]; hp = lr - blur1(lr, 6, 1); hp = blur1(hp * raw[:, sl, 3], 20, 0)
    hp = (hp - hp.mean()) / (hp.std() + 1e-9)
    mx = P["mix"]; H = mx[0] * Ffine + mx[1] * Fmid + mx[2] * Fclump + mx[3] * hp; H = (H - H.mean()) / H.std()
    # --- colore: fibre, ombra fra le ciocche, radici; leggera tinta più calda sulle fibre chiare
    fiber = np.exp(P["fiber"] * np.clip(H, -2.5, 2.5))
    aoG = 1 - P["gapAO"] * (1 - blur1(a, 4, 1))
    aoR = 1 - P["rootAO"] * (1 - np.clip(s / P["rootLen"], 0, 1) ** 0.7)[:, None]
    if P["clumpVar"]:   # ciocche non uniformi: luminosità che varia lentamente lungo il filo, diversa per ciocca
        fiber = fiber * (1 + P["clumpVar"] * np.tanh(fib(14, 8) * 0.8 + noise1d(SZ, 260)[:SZ, None] * 0.6))
    h = np.clip(H, -2, 2)[..., None] * np.array([P["hue"], 0, -P["hue"] * 1.2])
    c2 = c * (fiber * aoG)[..., None] * (1 + h)
    # identità cromatica: media (pesata con alpha) di ogni riga della colonna = originale × ombra della radice
    w = a + 1e-4
    m0 = (c * w[..., None]).sum(1) / w.sum(1)[:, None]; m1 = (c2 * w[..., None]).sum(1) / w.sum(1)[:, None]
    m0s = blur1(m0, 15, 0); m1s = blur1(m1, 15, 0)
    c2 = c2 * (m0s / np.maximum(m1s, 1e-6))[:, None, :] * aoR[..., None]
    if inner: c2 = c2 * P["inDark"]
    if P["sat"] != 1:   # un filo più di saturazione (luminanza invariata)
        Y = (c2 @ np.array([0.2126, 0.7152, 0.0722]))[..., None]; c2 = np.clip(Y + (c2 - Y) * P["sat"], 0, None)
    if P["tipBlond"]:   # schiarimento biondo caldo verso le punte (F3D0AE della rampa approvata, un po' più luminoso)
        blond = s2l(np.array([0xF3, 0xD0, 0xAE]) / 255) * 1.06
        wt = (P["tipBlond"] * np.clip((s - P["tipFrom"]) / (1 - P["tipFrom"]), 0, 1) ** 1.3)[:, None, None]
        c2 = c2 * (1 - wt) + blond * (fiber[..., None] ** 0.5) * wt
    # --- alpha: zone semitrasparenti → fibre, copertura media invariata (soglia su campo quasi uniforme)
    T = Ffine * 0.7 + Fmid * 0.3; T = (np.argsort(np.argsort(T, axis=None)).reshape(T.shape) + 0.5) / T.size
    ad = np.clip((a - T) / P["ditherW"] + 0.5, 0, 1)
    a2 = np.where(a >= 0.97, a, ad)
    if P["edgeFib"]:   # bordi della ciocca a fibre su una fascia più larga: meno linea netta (zig-zag) lungo le onde
        xr0 = (np.arange(CW) + 0.5) / CW; ez = np.clip(np.minimum(xr0, 1 - xr0) / P["edgeFib"], 0, 1)[None, :]
        a2 = a2 * np.clip((0.35 + 0.65 * ez - T) / 0.1 + 0.5, 0, 1)
    # --- normali: rilievo dei fili (dH/du, poco dH/dv) + ciocca tonda attraverso la colonna
    xr = (np.arange(CW) + 0.5) / CW
    Hs = blur1(H, 1, 1)
    nx = -P["nStr"] * np.gradient(Hs, axis=1) + (P["tiltIn"] if inner else P["tilt"]) * (2 * xr - 1)[None, :]
    ny = -0.15 * P["nStr"] * np.gradient(blur1(Hs, 6, 0), axis=0)
    nz = np.ones_like(nx); nn = np.sqrt(nx * nx + ny * ny + nz * nz)
    # --- roughness e occlusione
    rough = P["rough"] - P["roughVar"] * np.tanh(H) + P["roughTip"] * s[:, None] + (P["roughIn"] if inner else 0)
    outC[:, sl] = c2; outA[:, sl] = a2; N[:, sl] = np.stack([nx, ny, nz], -1) / nn[..., None]
    R[:, sl] = aoG * aoR; G[:, sl] = np.clip(rough, 0.32, 0.70)
    cov0, cov1 = a.mean(), a2.mean(); rc = slice(int(SZ * 0.82), SZ)   # radici (ultime righe)
    stats.append(dict(colonna=ci, copertura_alpha=[round(cov0, 4), round(cov1, 4)], radici=[round(a[rc].mean(), 4), round(a2[rc].mean(), 4)],
                      rough_media=round(float(G[:, sl].mean()), 3)))

# --- controlli: layout (alpha > 0.1 negli stessi pixel), copertura, colore medio complessivo (pesato) in sRGB
wA, wB = A, outA
mean0 = (C * wA[..., None]).sum((0, 1)) / wA.sum(); mean1 = (outC * wB[..., None]).sum((0, 1)) / wB.sum()
same = ((A > 0.1) == (outA > 0.1)).mean()
rep = dict(copertura_alpha=[round(A.mean(), 4), round(outA.mean(), 4)], pixel_stessa_occupazione=round(float(same), 4),
           colore_medio_sRGB_v08d=[round(float(x), 4) for x in l2s(mean0)], colore_medio_sRGB_v5=[round(float(x), 4) for x in l2s(mean1)],
           colonne=stats, parametri=P)
print("V5_1", json.dumps(rep))
json.dump(rep, open(os.path.join(WS, rf"reports\lyra2\V5_1_mappe_capelli{VAR}.json"), "w"), indent=1)

col = np.concatenate([l2s(outC), outA[..., None]], -1)
save(col, f"capelli_{TAG}_d.png", f"capelli_{TAG}_d.webp", 95)
save(np.concatenate([N * 0.5 + 0.5, np.ones((SZ, SZ, 1))], -1), f"capelli_{TAG}_n.png", f"capelli_{TAG}_n.webp", 92)
orm = np.stack([R, G, np.zeros_like(R), np.ones_like(R)], -1).reshape(SZ // 2, 2, SZ // 2, 2, 4).mean((1, 3))
save(orm, f"capelli_{TAG}_orm.png", f"capelli_{TAG}_orm.webp", 92)
# anteprima per il controllo: v08d | v5 (sfondo scuro), ritaglio a piena risoluzione
bg = np.array([0.08, 0.08, 0.1])
def over(rgbs, al): return rgbs * al[..., None] + bg * (1 - al[..., None])
crop = (slice(900, 1156), slice(768, 1024)); tip = (slice(0, 256), slice(768, 1024))
pv = np.concatenate([np.concatenate([over(d[..., :3], A)[k], over(col[..., :3], outA)[k], (N * 0.5 + 0.5)[k]], 1) for k in (crop, tip)], 0)
if not VAR: save(np.concatenate([pv, np.ones(pv.shape[:2] + (1,))], -1), "V5_1_anteprima_crop.png")
print("FATTO")
