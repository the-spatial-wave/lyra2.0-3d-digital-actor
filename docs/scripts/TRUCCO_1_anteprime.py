"""TRUCCO 1 — anteprima dei trucchi occhi DAZ (Makeup System G9) sulla pelle di Lyra.
Compone D (colore) usando il suo canale alfa come maschera sulla texture pulita della v06, nella zona occhi.
Output: reports/lyra2/screens/TRUCCO_anteprime.png (griglia con riquadri numerati nell'ordine di LOOKS).

Uso:
  blender.exe -b --factory-startup --python docs/scripts/TRUCCO_1_anteprime.py
"""
import bpy, os
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SKIN = os.path.join(WS, r"blender\textures\lyra2_head_D_v06_occhi.jpg")
MU = r"C:\Users\Public\Documents\My DAZ 3D Library\Runtime\Textures\DAZ\Characters\Genesis9"
OUT = os.path.join(WS, r"reports\lyra2\screens\TRUCCO_anteprime.png")
X0, X1, Y0, Y1 = 1400, 2700, 1380, 2020   # zona occhi (4096, dall'alto)

LOOKS = [  # (etichetta, [(file D, file maschera)])
    ("pelle", []),
    ("A_liner04", [("Amelia9/Makeup/Amelia9_MUEyeliner04_D_1001.png", "Amelia9/Makeup/Amelia9_MUEyeliner04_WM_1001.png")]),
    ("SQ_liner02", [("SnowQueen9/Makeup/SnowQueen9_MUEyeliner02_D_1001.png", "SnowQueen9/Makeup/SnowQueen9_MUEyeliner02_WM_1001.png")]),
    ("A_shadow01", [("Amelia9/Makeup/Amelia9_MUEyeshadow01_D_1001.png", "Amelia9/Makeup/Amelia9_MUEyeshadow01_MW_1001.png")]),
    ("A_shadow02", [("Amelia9/Makeup/Amelia9_MUEyeshadow02_D_1001.png", "Amelia9/Makeup/Amelia9_MUEyeshadow02_WM_1001.png")]),
    ("A_shadow03", [("Amelia9/Makeup/Amelia9_MUEyeshadow03_D_1001.png", "Amelia9/Makeup/Amelia9_MUEyeshadow03_WM_1001.png")]),
    ("A_shadow05", [("Amelia9/Makeup/Amelia9_MUEyeshadow05_D_1001.png", "Amelia9/Makeup/Amelia9_MUEyeshadow05_WM_1001.png")]),
    ("SQ_shadow01", [("SnowQueen9/Makeup/SnowQueen9_MUEyeshadow01_D_1001.png", "SnowQueen9/Makeup/SnowQueen9_MUEyeshadow01_WM_1001.png")]),
    ("SQ_shadow02", [("SnowQueen9/Makeup/SnowQueen9_MUEyeshadow02_D_1001.png", "SnowQueen9/Makeup/SnowQueen9_MUEyeshadow02_WM_1001.png")]),
    ("SQ_shadow03", [("SnowQueen9/Makeup/SnowQueen9_MUEyeshadow03_D_1001.png", "SnowQueen9/Makeup/SnowQueen9_MUEyeshadow03_WM_1001.png")]),
    ("SQ_shadow04", [("SnowQueen9/Makeup/SnowQueen9_MUEyeshadow04_D_1001.png", None)]),
    ("A05+liner04", [("Amelia9/Makeup/Amelia9_MUEyeshadow05_D_1001.png", "Amelia9/Makeup/Amelia9_MUEyeshadow05_WM_1001.png"),
                     ("Amelia9/Makeup/Amelia9_MUEyeliner04_D_1001.png", "Amelia9/Makeup/Amelia9_MUEyeliner04_WM_1001.png")]),
]

def crop(path, alpha_as_mask=False):
    im = bpy.data.images.load(path); W, H = im.size
    a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(H, W, 4)[::-1]
    s = W / 4096
    c = a[int(Y0 * s):int(Y1 * s), int(X0 * s):int(X1 * s)]
    h, w = Y1 - Y0, X1 - X0
    yi = (np.arange(h // 2) * c.shape[0] / (h // 2)).astype(int); xi = (np.arange(w // 2) * c.shape[1] / (w // 2)).astype(int)
    return c[yi][:, xi]

skin = crop(SKIN)[..., :3]
tiles = []
for label, layers in LOOKS:
    t = skin.copy()
    for d, m in layers:
        D = crop(os.path.join(MU, d))
        M = D[..., 3:4]   # il trucco DAZ sta nel canale alfa del colore (le WM sono bianche)
        t = t * (1 - M) + D[..., :3] * M
        print(label, os.path.basename(d), "maschera max", round(float(M.max()), 2))
    tiles.append(t)
cols = 3
rows = [np.concatenate(tiles[r * cols:(r + 1) * cols], axis=1) for r in range(len(tiles) // cols)]
g = np.concatenate(rows, axis=0)[::-1]
g = np.concatenate([g, np.ones(g.shape[:2] + (1,), np.float32)], axis=2)
h, w = g.shape[:2]
o = bpy.data.images.new("t", w, h); o.pixels.foreach_set(g.ravel())
o.filepath_raw = OUT; o.file_format = "PNG"; o.save(); print("OK", OUT)
