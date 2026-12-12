"""HAIR 1 (L4) — campiona le ciocche dei capelli MASTER per costruire le hair cards.

Dalla v11 (sola lettura): sceglie ~N ciocche distribuite in modo uniforme sullo scalpo
(una per cella di griglia sulle radici, la più lunga), le ricampiona a K punti a passo costante
e salva coordinate MONDO in blender/realtime/lyra2_capelli_campioni.npz.

Uso:
  blender.exe -b blender/master/lyra2_MASTER_v11_pelle.blend --python docs/scripts/HAIR_1_campiona.py
"""
import bpy, os
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\realtime", os.environ.get("HAIR_NPZ", "lyra2_capelli_campioni.npz"))
N, K, CELL = int(os.environ.get("HAIR_N", "900")), int(os.environ.get("HAIR_K", "12")), float(os.environ.get("HAIR_CELL", "0.005"))           # ciocche, punti per ciocca, lato cella (m)
assert bpy.data.filepath.endswith("lyra2_MASTER_v11_pelle.blend"), bpy.data.filepath

hair = [o for o in bpy.data.objects if o.type == "CURVES"][0]
cv = hair.data
P = np.empty(len(cv.points) * 3, np.float32); cv.attributes["position"].data.foreach_get("vector", P)
M = np.array(hair.matrix_world)
P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
off = np.empty(len(cv.curves) + 1, np.int32); cv.curve_offset_data.foreach_get("value", off)
roots = P[off[:-1]]
seglen = np.linalg.norm(np.diff(P, axis=0), axis=1)
starts, ends = off[:-1], off[1:]
lengths = np.array([seglen[s:e - 1].sum() for s, e in zip(starts, ends)])

# esclude le ciocche "ribelli" che salgono sopra la radice (righe scure sopra la testa)
rise = np.array([P[s:e, 2].max() - P[s, 2] for s, e in zip(starts, ends)])
ok = rise < 0.012
print("ciocche escluse perché salgono:", int((~ok).sum()))
# una ciocca per cella (la più lunga), poi riduzione a N tenendo la copertura
cells = {}
for i, r in enumerate(roots):
    if not ok[i]:
        continue
    k = tuple((r / CELL).astype(int))
    if k not in cells or lengths[i] > lengths[cells[k]]:
        cells[k] = i
pick = np.array(list(cells.values()))
rng = np.random.default_rng(7)
if len(pick) > N:
    pick = rng.choice(pick, N, replace=False)
print("celle", len(cells), "scelte", len(pick), "lunghezza media scelta (m)", round(float(lengths[pick].mean()), 3))

def resample(pts, k):
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    t = np.linspace(0, d[-1], k)
    return np.stack([np.interp(t, d, pts[:, j]) for j in range(3)], 1)
S = np.stack([resample(P[starts[i]:ends[i]], K) for i in pick])
rig = bpy.data.objects["Genesis 9"]
head = np.array(rig.matrix_world @ rig.data.bones["head"].head_local)
np.savez_compressed(OUT, strands=S.astype(np.float32), head=head, lengths=lengths[pick])
print("SALVATO", OUT, S.shape)
