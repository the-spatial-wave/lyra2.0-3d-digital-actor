import bpy, os, numpy as np
exec(open(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\s14_mosaico.py", encoding="utf-8").read().split("REFS = {")[0])
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; R = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v3r"; REP = os.path.join(WS, r"reports\lyra2")
G = 6; dark = lambda h, w: np.full((h, w, 4), 0.08, np.float32)
def fit(px, W, H):
    h, w = px.shape[:2]; s = min(W/w, H/h); r = resize(px, int(w*s), int(h*s)); out = np.full((H, W, 4), (0.12,0.12,0.12,1), np.float32); oy=(H-r.shape[0])//2; ox=(W-r.shape[1])//2; out[oy:oy+r.shape[0], ox:ox+r.shape[1]] = r; return out
def cell(px, W, H, text): return np.concatenate([label(text, W, 30, 17), fit(px, W, H)], axis=0)
def hrow(cells):
    parts = []
    for c in cells: parts += [c, dark(c.shape[0], G)]
    return np.concatenate(parts[:-1], axis=1)
def vstack(rows):
    W0 = max(r.shape[1] for r in rows); parts = []
    for r in rows:
        if r.shape[1] < W0: r = np.concatenate([r, dark(r.shape[0], W0 - r.shape[1])], axis=1)
        parts += [r, dark(G, W0)]
    return np.concatenate(parts[:-1], axis=0)
FT = load(os.path.join(WS, r"references\moodboard\lyra2_face_transfer_source_v01.png")); TS = load(os.path.join(WS, r"references\moodboard\lyra2_turnaround_sheet_v01.webp"))
V1s = load(os.path.join(WS, r"references\moodboard\video\frames\video1_08.5s_E2_frontale_sorriso_sicuro.png"))
CW, CH = 700, 350
rows = [hrow([cell(FT[215:305, 150:315], CW, CH, "Riferimento: face transfer (labbra a riposo)"), cell(TS[215:300, 540:710], CW, CH, "Riferimento: turnaround close-up")]),
        hrow([cell(V1s, CW, CH, "Riferimento espressione: video 1 a 8,5 s (sorriso; obiettivo corto, solo per l'espressione)"), cell(load(os.path.join(R, "volto_base_D.png"))[330:560, 150:550], CW, CH, "Lyra oggi: sorriso D (ritaglio del volto)")])]
for nm, t in (("riposo", "ricetta riposo"), ("D", "sorriso D"), ("E", "sorriso E")):
    rows.append(hrow([cell(load(os.path.join(R, f"bocca_base_{nm}.png")), CW, CH, f"Base (C + sopracciglia -2 mm) · {t}"), cell(load(os.path.join(R, f"bocca_C2_{nm}.png")), CW, CH, f"Prova LYRA_V3_labbra C2 · {t}")]))
rows.append(hrow([cell(load(os.path.join(R, "volto_base_D.png")), 466, 600, "Base · sorriso D · iride x1,28 ritoccata"), cell(load(os.path.join(R, "volto_C2_D.png")), 466, 600, "Prova C2 · sorriso D"), cell(FT[0:560, 0:465], 466, 600, "Riferimento AI")]))
save("L8_V3_proposta_labbra_prova_2026-12-03", vstack(rows), REP); print("MOSAICO V3 DONE")
