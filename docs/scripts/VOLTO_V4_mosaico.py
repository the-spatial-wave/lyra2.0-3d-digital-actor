import bpy, os, numpy as np
exec(open(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\s50_mosaico_v3.py", encoding="utf-8").read().split("CW, CH = 700, 350")[0].replace(r'\v3r"', r'\v4f"'))
L = lambda n: load(os.path.join(R, n + ".png")); W, H = 466, 600
crop = lambda px: px[150:750, 100:600]
rows = []
for cam, lab in (("front", "frontale"), ("am_34", "tre quarti")):
    for en, el in (("riposo", "riposo"), ("D", "sorriso D + correttivo 0,65")):
        ref = FT if en == "riposo" else V1s
        rows.append(hrow([cell(ref, W, H, "Riferimento Lyra AI" + ("" if en == "riposo" else " (video 1, sorriso)")), cell(crop(L(f"v79_{cam}_{en}")), W, H, f"Stato v79 · {lab} · {el}"), cell(crop(L(f"V4_{cam}_{en}")), W, H, f"Proposta V4 · {lab} · {el}")]))
save("L8_V4_pelle_labbra_confronto_2026-12-03", vstack(rows), REP); print("MOSAICO V4 DONE")
