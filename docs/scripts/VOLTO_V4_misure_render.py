import bpy, os, json, numpy as np, colorsys
S = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size; px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def samp(img, b): c = img[b[1]:b[3], b[0]:b[2], :3].reshape(-1, 3); m = c.mean(0); h, s, v = colorsys.rgb_to_hsv(*m); return [round(h*360, 1), round(s, 3), round(v, 3), round(float(c.std()), 3)]
boxes = {"fronte": (320, 300, 380, 330), "guancia_sx": (270, 430, 300, 470), "guancia_dx": (400, 430, 430, 470), "zigomo": (400, 400, 430, 420), "mento": (330, 560, 370, 590), "collo": (320, 660, 380, 720), "labbro_inf": (330, 530, 370, 545), "labbro_sup": (330, 505, 370, 515)}
out = {}
for tag in ("v79", "V4"):
    im = load(os.path.join(S, "v4f", f"{tag}_front_riposo.png")); out[tag] = {k: samp(im, b) for k, b in boxes.items()}
json.dump(out, open(os.path.join(S, "v4_misure_render.json"), "w"), indent=1, default=float); print("MIS DONE")
