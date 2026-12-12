import bpy, os, json, math, numpy as np, colorsys
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
V76 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend"); V77 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v77_sguardo_wip.blend")
TEX = os.path.join(WS, r"exports\glb\textures_v12_V2"); os.makedirs(TEX, exist_ok=True)
assert bpy.data.filepath == V77
rep = {"file": V77}
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, folder=TEX, fmt="PNG"):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(folder, name + (".png" if fmt == "PNG" else ".jpg")); im.filepath_raw = p; im.file_format = fmt
    if fmt == "JPEG": bpy.context.scene.render.image_settings.quality = 95
    im.save(); bpy.data.images.remove(im); return p
# ---------------- 1. OCCHI: due texture (x1,22 e x1,28) ----------------
T = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\eyes_d.jpg")); H, W = T.shape[:2]; RI = 89.0
def eye_tex(K):
    T2 = T.copy()
    for cx, cy in ((255.2, 253.4), (767.8, 254.3)):
        R = 150; y0, y1, x0, x1 = int(cy-R), int(cy+R)+1, int(cx-R), int(cx+R)+1
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64); d = np.sqrt((xx-cx)**2 + (yy-cy)**2)
        rs = np.where(d < RI*K, d/K, RI + (d-RI*K)*(R-RI)/(R-RI*K)); rs = np.minimum(rs, R); ang = np.arctan2(yy-cy, xx-cx)
        sx = cx + rs*np.cos(ang); sy = cy + rs*np.sin(ang); ix0 = np.clip(np.floor(sx).astype(int), 0, W-2); iy0 = np.clip(np.floor(sy).astype(int), 0, H-2); fx = (sx-ix0)[...,None]; fy = (sy-iy0)[...,None]
        S = T[iy0, ix0]*(1-fx)*(1-fy) + T[iy0, ix0+1]*fx*(1-fy) + T[iy0+1, ix0]*(1-fx)*fy + T[iy0+1, ix0+1]*fx*fy
        blk = T2[y0:y1, x0:x1]; m = d < R; blk[m] = S[m]
        # bordo esterno dell'iride (sfumato, non circolare netto): peso 1 dentro RI*K-10, 0 oltre RI*K+8
        w_ir = np.clip(1 - (d - (RI*K-10))/18.0, 0, 1); irm = w_ir > 0
        rgb = blk[irm][:, :3]; hsv = np.array([colorsys.rgb_to_hsv(*p) for p in rgb]); dd = d[irm]; rad = np.clip(dd/(RI*K), 0, 1)
        # tinta: dal verde-grigio al centro (78°) al grigio-azzurro al bordo (102°), conservando le variazioni locali della texture (hue originale ~215°)
        hue = (78 + 24*rad + (hsv[:,0]*360 - 215)*0.5) % 360; hsv[:,0] = hue/360
        hsv[:,1] = np.clip(hsv[:,1]*0.42, 0.10, 0.20)               # saturazione 0,10–0,20, conserva la modulazione
        hsv[:,2] = np.clip(hsv[:,2]*0.72, 0.0, 0.46)                # luminosità ~0,36–0,42 nel medio
        out = np.array([colorsys.hsv_to_rgb(*p) for p in hsv])
        warm = np.clip(1 - (dd-26)/26, 0, 1)[:,None]; out = out*(1-0.40*warm) + np.array([0.50, 0.40, 0.24])*0.40*warm*(out.mean(1, keepdims=True)/0.33).clip(0.5, 1.5)
        limb = np.exp(-0.5*((dd-(RI*K-4))/9.0)**2)[:,None]; out = out*(1-0.35*limb)   # limbo scuro morbido (gaussiano)
        pupw = np.clip(1 - (dd - (24*K+1))/4.0, 0, 1)[:,None]; out = out*(1-pupw) + blk[irm][:, :3]*pupw   # pupilla invariata (raggio scalato con K, bordo morbido)
        blk[irm, :3] = blk[irm, :3]*(1-w_ir[irm][:,None]) + np.clip(out, 0, 1)*w_ir[irm][:,None]
        scl = (d >= RI*K-10) & (d < R); blk[scl, :3] = blk[scl, :3]*np.array([0.985, 0.965, 0.95])*(1 - 0.06*np.clip(1-(d[scl]-RI*K)/28, 0, 1))[:,None]
        T2[y0:y1, x0:x1] = blk
    return T2
eye122 = save("eyes_d_x122", eye_tex(1.22)); eye128 = save("eyes_d_x128", eye_tex(1.28)); rep["occhi"] = [eye122, eye128]

for p in (eye122, eye128):
    im = bpy.data.images.load(p, check_existing=True); im.reload()
print(json.dumps(rep)); print("EYES FIX DONE")
