import sys, numpy as np
sys.path.insert(0, r"C:\Users\utente\LYRA_3D_WORKSPACE\docs\scripts")
import importlib.util; spec = importlib.util.spec_from_file_location("c", r"C:\Users\utente\LYRA_3D_WORKSPACE\docs\scripts\V34_C_confronto_glb.py")
src = open(spec.origin, encoding="utf-8").read().split("A = prims(")[0]; exec(src)
A = prims(r"exports\glb\desktop\lyra2_desktop_v33_L8_ossa_complete.glb"); B = prims(r"exports\glb\desktop\lyra2_desktop_v34_L8_volto.glb")
for k in ("G9EyebrowCards#0", "G9EyebrowCards#1"):
    ta = np.sort(A[k]["IDX"].reshape(-1, 3), axis=1); tb = np.sort(B[k]["IDX"].reshape(-1, 3), axis=1)
    sa = set(map(tuple, ta)); sb = set(map(tuple, tb))
    print(k, "tris", len(ta), len(tb), "stesso insieme di triangoli:", sa == sb, "ordine identico:", np.array_equal(ta, tb))
k = "Lyra_Capelli_Cards.001#0"; a, b = A[k], B[k]
print(k, "verts", len(a["POS"]), len(b["POS"]), "tris", len(a["IDX"]) // 3, len(b["IDX"]) // 3, "targets", len(a["T"]), len(b["T"]), "skin", a["J"] is not None, b["J"] is not None)
# zuppa di triangoli: posizioni dei vertici per triangolo, confronto dopo l'ordinamento
def soup(d):
    t = d["POS"][d["IDX"].reshape(-1, 3)].reshape(-1, 9); return t[np.lexsort(t.T[::-1])]
sa, sb = soup(a), soup(b); dz = np.abs(sa - sb).max(axis=1)
print("triangoli identici (<0,01 mm):", int((dz < 1e-5).sum()), "/", len(dz), " spostamento max mm:", round(float(dz.max())*1000, 3))
# sopracciglia: le differenze sono solo la diagonale scelta per triangolare i quad (Blender sceglie la diagonale piu' corta)?
from collections import defaultdict
for k in ("G9EyebrowCards#0", "G9EyebrowCards#1"):
    ta = [tuple(sorted(t)) for t in A[k]["IDX"].reshape(-1, 3).tolist()]; tb = [tuple(sorted(t)) for t in B[k]["IDX"].reshape(-1, 3).tolist()]
    sa, sb = set(ta), set(tb); da, db = sa - sb, sb - sa
    e2t = defaultdict(list)
    for t in da:
        for e in ((t[0], t[1]), (t[0], t[2]), (t[1], t[2])): e2t[e].append(t)
    quads = {frozenset(x[0]) | frozenset(x[1]) for x in e2t.values() if len(x) == 2}
    ok = all(any(set(t) <= q for q in quads) for t in db)
    print(k, "triangoli diversi", len(db), "su", len(tb), "- tutti ri-triangolazioni degli stessi quad:", ok)
