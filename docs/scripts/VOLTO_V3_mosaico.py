import bpy, os, numpy as np
exec(open(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\s50_mosaico_v3.py", encoding="utf-8").read().split("CW, CH = 700, 350")[0].replace(r'\v3r"', r'\v3f"'))
CW, CH = 466, 233; L = lambda n: load(os.path.join(R, n + ".png"))
rows = [hrow([cell(L("bocca_riposo_k0.0"), CW, CH, "Riposo · LYRA_V3_labbra 0 (nuovi materiali)"), cell(L("bocca_riposo_k0.65"), CW, CH, "Riposo · chiave 0,65"), cell(L("bocca_riposo_k1.0"), CW, CH, "Riposo · chiave 1")]),
        hrow([cell(L("bocca_D_k0.0"), CW, CH, "Sorriso D · chiave 0, correttivo 0"), cell(L("bocca_D_k0.65"), CW, CH, "Sorriso D · chiave 0,65 + correttivo 0,65"), cell(L("bocca_D_k1.0"), CW, CH, "Sorriso D · chiave 1 + correttivo 1")]),
        hrow([cell(L("bocca_D_k1_senza_corr"), CW, CH, "Sorriso D · chiave 1 SENZA correttivo"), cell(FT[215:305, 150:315], CW, CH, "Riferimento Lyra AI: labbra a riposo"), cell(V1s, CW, CH, "Riferimento espressione: video 1 (sorriso)")]),
        hrow([cell(L("volto_D_k0.0"), 347, 446, "Volto · sorriso D · chiave 0"), cell(L("volto_D_k1.0"), 347, 446, "Volto · sorriso D · chiave 1 + corr."), cell(L("volto_riposo_k1"), 347, 446, "Volto · riposo · chiave 1"), cell(FT[0:560, 0:465], 347, 446, "Riferimento Lyra AI")])]
save("L8_V3_labbra_sorriso_2026-12-03", vstack(rows), REP); print("MOSAICO V3 FINALE DONE")
