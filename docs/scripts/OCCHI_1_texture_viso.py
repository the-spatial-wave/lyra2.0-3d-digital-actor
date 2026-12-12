"""OCCHI 1 — copia corretta della texture del viso (Face Transfer):
toglie occhi/ciglia e sopracciglia "fotografati" sulla pelle (l'alone scuro) e li
sostituisce con pelle ricostruita, conservando la grana della pelle.
L'originale non viene toccato: si scrive una COPIA in blender/textures/.

Modalità:
  ANTEPRIMA=1 -> salva solo un ritaglio con la maschera sovrapposta (scratchpad)
Uso:
  blender.exe -b --factory-startup --python docs/scripts/OCCHI_1_texture_viso.py
"""
import bpy, os
import numpy as np

SRC = r"C:\Users\Public\Documents\My DAZ 3D Library\Runtime\Textures\edyta1480\Face Transfer\lyra v1\lyra v1_ft_g9f_Head_D_1001.jpg"
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUTDIR = os.path.join(WS, r"blender\textures")
OUT = os.path.join(OUTDIR, "lyra2_head_D_v06_occhi.jpg")
PREV = os.environ.get("ANTEPRIMA_DIR", "")

# Zone in coordinate 1024 (dall'alto): (cx, cy, rx, ry, intensità)
ZONES = [
    (424, 443, 62, 38, 1.0),   # occhio sx (immagine)
    (602, 443, 62, 38, 1.0),   # occhio dx
    (434, 396, 72, 22, 1.0),   # sopracciglio sx
    (592, 396, 72, 22, 1.0),   # sopracciglio dx
]
S = 4  # 1024 -> 4096
X0, X1, Y0, Y1 = 1400, 2700, 1380, 2020   # ritaglio di lavoro (4096, dall'alto)

im = bpy.data.images.load(SRC)
W, H = im.size
a = np.empty(W * H * 4, dtype=np.float32); im.pixels.foreach_get(a)
img = a.reshape(H, W, 4)[::-1]          # dall'alto
crop = img[Y0:Y1, X0:X1, :3].copy()
h, w = crop.shape[:2]
yy, xx = np.mgrid[Y0:Y1, X0:X1].astype(np.float32)

mask = np.zeros((h, w), np.float32)
for cx, cy, rx, ry, k in ZONES:
    d = ((xx - cx * S) / (rx * S)) ** 2 + ((yy - cy * S) / (ry * S)) ** 2
    mask = np.maximum(mask, np.clip((1.15 - d) / 0.3, 0, 1) * k)   # bordo sfumato

def box(x, r):
    """Sfocatura box separabile (raggio r), 3 passate ~ gaussiana."""
    for _ in range(3):
        for ax in (0, 1):
            c = np.cumsum(np.pad(x, [(r + 1, r) if i == ax else (0, 0) for i in range(x.ndim)], mode="edge"), axis=ax)
            sl_hi = [slice(None)] * x.ndim; sl_lo = [slice(None)] * x.ndim
            sl_hi[ax] = slice(2 * r + 1, None); sl_lo[ax] = slice(0, -(2 * r + 1))
            x = (c[tuple(sl_hi)] - c[tuple(sl_lo)]) / (2 * r + 1)
    return x

hard = (mask > 0.02).astype(np.float32)
wgt = 1 - hard
# Colore della pelle ricostruito a più scale: per ogni pixel si usa la scala più fine
# che "vede" abbastanza pelle valida fuori dalle zone (normalized convolution).
low = crop.copy()
done = wgt > 0.5
for R in (24, 48, 96, 192, 320):
    num = box(crop * wgt[..., None], R); den = box(wgt, R)
    ok = (den > 0.35) & ~done
    low[ok] = num[ok] / den[ok][:, None]
    done |= ok
low = box(low, 10)
# grana della pelle presa dalla fronte (240 px più in alto)
SH = 240
src = img[Y0 - SH:Y1 - SH, X0:X1, :3]
detail = src - box(src, 6)
fill = low + detail * 0.9
m = box(mask, 6)[..., None]
res = crop * (1 - m) + fill * m

if PREV:
    ov = crop.copy(); ov[..., 0] = np.maximum(ov[..., 0], mask * 0.9)
    prev = np.concatenate([ov, res], axis=0)
    ph, pw = prev.shape[:2]
    out = bpy.data.images.new("p", pw, ph)
    rgba = np.concatenate([prev, np.ones((ph, pw, 1), np.float32)], axis=2)[::-1]
    out.pixels.foreach_set(rgba.ravel())
    out.filepath_raw = os.path.join(PREV, "occhi_anteprima.png"); out.file_format = "PNG"; out.save()
    print("ANTEPRIMA", out.filepath_raw)
else:
    if os.path.exists(OUT):
        raise SystemExit("Esiste già: non sovrascrivo")
    os.makedirs(OUTDIR, exist_ok=True)
    img[Y0:Y1, X0:X1, :3] = res
    a = img[::-1].ravel()
    out = bpy.data.images.new("lyra2_head_D_v06_occhi", W, H)
    out.pixels.foreach_set(a)
    out.filepath_raw = OUT; out.file_format = "JPEG"
    bpy.context.scene.render.image_settings.quality = 95
    out.save()
    print("SALVATA", OUT)
