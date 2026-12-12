import bpy, os, json, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dB = np.linalg.norm(co(kb["eyeBlinkLeft"])-P0, axis=1); dS = np.linalg.norm(co(kb["eyeSquintLeft"])-P0, axis=1)
eyeL = np.array([0.0319, -0.0736, 1.5885]); de = np.linalg.norm(P0-eyeL, axis=1); front = P0[:,1] < -0.05
edges = np.empty(len(m.edges)*2, np.int32); m.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
# distribuzione di de e dB per i vertici vicino all'occhio sinistro sopra il centro
sel = np.where((de < 0.0145) & front & (P0[:,2] > 1.5885) & (P0[:,0] > 0))[0]
print("sup: n", len(sel)); 
for lo, hi in ((0.0125,0.013),(0.013,0.0135),(0.0135,0.014),(0.014,0.0145)):
    s = sel[(de[sel] >= lo) & (de[sel] < hi)]; print(f" de {lo*1000:.1f}-{hi*1000:.1f} mm: n={len(s)}, dB medio={dB[s].mean()*1000 if len(s) else 0:.2f}, z medio={P0[s,2].mean()*1000 if len(s) else 0:.1f}")
# loop: componenti connesse per anello: usa la quota 'ring' = numero di passi dal bordo interno (vertici con de minimo locale)
inner = sel[dB[sel] > 0.006]; print("dB>6mm n", len(inner), "dB max", round(dB[sel].max()*1000,2))
for thr in (0.005, 0.006, 0.007, 0.0075):
    s = sel[dB[sel] > thr]; S = set(s.tolist()); ne = sum(1 for a, b in edges if a in S and b in S); print(f" dB>{thr*1000}: n={len(s)} spigoli interni={ne}")
sel2 = np.where((de < 0.0145) & front & (P0[:,2] < 1.5885) & (P0[:,0] > 0))[0]; print("inf: n", len(sel2), "dS max", round(dS[sel2].max()*1000,2))
for thr in (0.002, 0.003, 0.004, 0.005):
    s = sel2[dS[sel2] > thr]; S = set(s.tolist()); ne = sum(1 for a, b in edges if a in S and b in S); print(f" dS>{thr*1000}: n={len(s)} spigoli={ne}")
