
import bpy, os, numpy as np
exec(open(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\s14_mosaico.py", encoding="utf-8").read().split("REFS = {")[0])
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; R = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2r"; REP = os.path.join(WS, r"reports\lyra2")
G = 6; dark = lambda h, w: np.full((h, w, 4), 0.08, np.float32)
def cell(path, W, H, text=None):
    px = load(path); h, w = px.shape[:2]; s = min(W/w, H/h); r = resize(px, int(w*s), int(h*s)); out = np.full((H, W, 4), (0.12,0.12,0.12,1), np.float32)
    oy = (H-r.shape[0])//2; ox = (W-r.shape[1])//2; out[oy:oy+r.shape[0], ox:ox+r.shape[1]] = r
    return np.concatenate([label(text, W, 30, 17), out], axis=0) if text else out
def hrow(cells): 
    parts = []
    for c in cells: parts += [c, dark(c.shape[0], G)]
    return np.concatenate(parts[:-1], axis=1)
def vstack(rows):
    parts = []
    for r in rows: parts += [r, dark(G, r.shape[1])]
    return np.concatenate(parts[:-1], axis=0)
FT = load(os.path.join(WS, r"references\moodboard\lyra2_face_transfer_source_v01.png")); TS = load(os.path.join(WS, r"references\moodboard\lyra2_turnaround_sheet_v01.webp"))
V3 = load(os.path.join(WS, r"references\moodboard\video\frames\video3_02.0s_occhio.png"))
def img_cell(px, W, H, text):
    h, w = px.shape[:2]; s = min(W/w, H/h); r = resize(px, int(w*s), int(h*s)); out = np.full((H, W, 4), (0.12,0.12,0.12,1), np.float32); oy=(H-r.shape[0])//2; ox=(W-r.shape[1])//2; out[oy:oy+r.shape[0], ox:ox+r.shape[1]] = r
    return np.concatenate([label(text, W, 30, 17), out], axis=0)
CW, CH = 700, 308
ref = hrow([img_cell(FT[135:185, 170:300], CW, CH, "Riferimento: face transfer"), img_cell(TS[120:220, 540:710], CW, CH, "Riferimento: turnaround close-up")])
rows = [ref]
for s, t in (("orig", "Variante C, materiali originali (v11)"), ("x122", "V2 iride x1,22"), ("x128", "V2 iride x1,28")):
    rows.append(hrow([cell(os.path.join(R, f"occhi_{s}_neutro.png"), CW, CH, t + " · neutro"), cell(os.path.join(R, f"occhi_{s}_blink012.png"), CW, CH, t + " · eyeBlink 0,12")]))
FW, FH = 347, 450
faces = hrow([img_cell(FT[0:560, 0:465], FW, FH, "Riferimento AI"), cell(os.path.join(R, "volto_orig_riposo.png"), FW, FH, "C · materiali originali · riposo"), cell(os.path.join(R, "volto_x122_riposo.png"), FW, FH, "V2 x1,22 · riposo"), cell(os.path.join(R, "volto_x128_riposo.png"), FW, FH, "V2 x1,28 · riposo")])
rows.append(np.concatenate([faces, dark(faces.shape[0], rows[0].shape[1]-faces.shape[1])], axis=1) if faces.shape[1] < rows[0].shape[1] else faces[:, :rows[0].shape[1]])
mos = vstack(rows); save("L8_V2_sguardo_confronto_2026-12-03", mos, REP)
# controlli
rows2 = [hrow([cell(os.path.join(R, "occhi_x122_neutro.png"), 466, 205, "x1,22 · sopracciglia 0 mm (base)"), cell(os.path.join(R, "occhi_x122_1mm.png"), 466, 205, "x1,22 · sopracciglia -1 mm"), cell(os.path.join(R, "occhi_x122_2mm.png"), 466, 205, "x1,22 · sopracciglia -2 mm")]),
         hrow([cell(os.path.join(R, "occhi_orig_luce_simmetrica.png"), CW, CH, "Luce simmetrica (3 luci V2 a 1/3) · materiali originali"), cell(os.path.join(R, "occhi_x122_luce_simmetrica.png"), CW, CH, "Luce simmetrica (3 luci V2 a 1/3) · V2 x1,22")])]
SW, SH = 466, 205
lash = hrow([cell(os.path.join(R, f"ciglia_x122_{n}.png"), SW, SH, t) for n, t in (("blink1", "eyeBlink 1"), ("wink", "wink (eyeBlinkLeft 1)"), ("eyeSquint1", "eyeSquint 1"))])
lash2 = hrow([cell(os.path.join(R, f"ciglia_x122_{n}.png"), SW, SH, t) for n, t in (("cheekSquint1", "cheekSquint 1"), ("sorrisoD", "sorriso D"))])
W0 = rows2[1].shape[1]
rows2[0] = np.concatenate([rows2[0], dark(rows2[0].shape[0], W0-rows2[0].shape[1])], axis=1) if rows2[0].shape[1] < W0 else rows2[0][:, :W0]
for l in (lash, lash2): rows2.append(np.concatenate([l, dark(l.shape[0], W0-l.shape[1])], axis=1) if l.shape[1] < W0 else l[:, :W0])
save("L8_V2_sguardo_controlli_2026-12-03", vstack(rows2), REP); print("MOSAICO V2 DONE")
