import bpy, os, numpy as np
exec(open(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\s14_mosaico.py", encoding="utf-8").read().split("REFS = {")[0])   # load/save/resize/label
V2 = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2"; WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
def row(path, text, W=1000, H=440):
    px = load(path); h, w = px.shape[:2]
    if (h, w) != (H, W):
        s = min(W/w, H/h); r = resize(px, int(w*s), int(h*s)); out = np.full((H, W, 4), (0.12,0.12,0.12,1), np.float32); oy=(H-r.shape[0])//2; ox=(W-r.shape[1])//2; out[oy:oy+r.shape[0], ox:ox+r.shape[1]] = r; px = out
    return np.concatenate([label(text, W), px, np.full((6, W, 4), 0.08, np.float32)], axis=0)
V3 = load(os.path.join(WS, r"references\moodboard\video\frames\video3_02.0s_occhio.png"))
FT = load(os.path.join(WS, r"references\moodboard\lyra2_face_transfer_source_v01.png"))[135:185, 170:300]
ref = np.concatenate([resize(FT, 500, 192), resize(V3[60:300, 150:650], 500, 240)[:192] if False else resize(V3[40:300, 180:700], 500, 192)], axis=1)
ref = np.concatenate([np.full((440-192, 1000, 4), (0.12,0.12,0.12,1), np.float32)[:0], ref], axis=0)
rows = [row(os.path.join(V2, "occhi_C_attuale.png"), "Stato attuale (C, materiali v11)"),
        row(os.path.join(V2, "occhi_C_test3.png"), "Prova V2 materiali: iride x1,25 verde-grigia scura · contorno · sopracciglia e ciglia più scure"),
        row(os.path.join(V2, "occhi_C_test3_blink012.png"), "Prova V2 materiali + eyeBlink 0,12 (ricetta riposo)")]
head = np.concatenate([label("Riferimento Lyra AI: face transfer (sx) · video 3 primo piano (dx)", 1000), ref, np.full((6, 1000, 4), 0.08, np.float32)], axis=0)
mos = np.concatenate([head] + rows, axis=0)
save("L8_V2_proposta_sguardo_prove_materiali_2026-12-03", mos, os.path.join(WS, r"reports\lyra2"))
print("MOSAICO V2 DONE", mos.shape)
