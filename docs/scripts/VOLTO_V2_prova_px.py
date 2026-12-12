import bpy, os, json, numpy as np
OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2"
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
rep = {}; MMPX = 0.42*36/100/1000*1000  # mm per pixel sul piano degli occhi
for nm in ("occhi_C_attuale", "occhi_C_test3", "occhi_C_test3_blink012"):
    R = load(os.path.join(OUT, nm+".png")); r, g, b = R[...,0], R[...,1], R[...,2]
    skin = (r > g+0.04) & (r > b+0.06)          # pelle: dominante rossa
    sclera = (R[...,:3].min(-1) > 0.70) & ~skin
    iris = ~skin & ~sclera & (R[...,:3].max(-1) < 0.75)
    for lab, x0 in (("occhio_dx_viewer", 720), ("occhio_sx_viewer", 275)):
        # colonna: cerca centro iride come colonna con più pixel 'iris' fra x0-80..x0+80
        cols = iris[:, x0-80:x0+80].sum(0); cx = x0-80+int(np.argmax(cols))
        col = ~skin[:, cx]; ys = np.where(col[150:320])[0]+150; fiss = (ys.max()-ys.min()) if len(ys) else 0
        rowy = int(np.median(np.where(iris[:, cx])[0])); rw = iris[rowy, cx-80:cx+80]; xs = np.where(rw)[0]; irw = (xs.max()-xs.min()) if len(xs) else 0
        cy_ir = np.where(iris[:, cx])[0]; irh = (cy_ir.max()-cy_ir.min()) if len(cy_ir) else 0
        rep[nm+"_"+lab] = {"fessura_h_mm": round(fiss*MMPX,1), "iride_w_mm": round(irw*MMPX,1), "iride_visibile_h_mm": round(irh*MMPX,1), "cx": cx}
print(json.dumps(rep, indent=1))
