import bpy, os, json, numpy as np, colorsys
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; TEX = os.path.join(WS, r"exports\glb\textures_v12_V2")
V77 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v77_sguardo_wip.blend"); V78 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v78_sguardo_x128.blend")
assert bpy.data.filepath == V77 and not bpy.data.is_dirty
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, folder=TEX):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(folder, name + ".png"); im.filepath_raw = p; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im); return p
T = load(os.path.join(TEX, "eyes_d_x128.png")); H, W = T.shape[:2]; K = 1.28; RI = 89.0; T2 = T.copy(); rep = {}
yy, xx = np.mgrid[0:H, 0:W]
mask = np.zeros((H, W))
for cx, cy in ((255.2, 253.4), (767.8, 254.3)):
    d = np.hypot(xx-cx, yy-cy)
    w = np.clip(1 - (d - (RI*K-10))/18.0, 0, 1) * np.clip((d - (24*K+1))/4.0, 0, 1)   # anello dell'iride, pupilla esclusa, bordi morbidi come nella texture
    mask = np.maximum(mask, w)
sel = mask > 0; rgb = T[sel][:, :3]
hsv = np.array([colorsys.rgb_to_hsv(*p) for p in rgb]); hsv2 = hsv.copy()
hsv2[:,1] = np.clip(hsv[:,1] + 0.05, 0, 1); hsv2[:,2] = hsv[:,2]*0.80
out = np.array([colorsys.hsv_to_rgb(*p) for p in hsv2]); wsel = mask[sel][:,None]
T2[sel, :3] = rgb*(1-wsel) + out*wsel
p = save("eyes_d_x128_ritocco", T2)
# verifiche numeriche
diff = np.abs(T2[..., :3] - T[..., :3]).max(-1); rep["diff_max_fuori_maschera"] = float(diff[mask == 0].max())
core = mask > 0.99; h0 = np.array([colorsys.rgb_to_hsv(*q) for q in T[core][:, :3]]); h1 = np.array([colorsys.rgb_to_hsv(*q) for q in T2[core][:, :3]])
rep["iride_prima_SV"] = [round(float(h0[:,1].mean()),3), round(float(h0[:,2].mean()),3)]; rep["iride_dopo_SV"] = [round(float(h1[:,1].mean()),3), round(float(h1[:,2].mean()),3)]
for cx, cy in ((255.2, 253.4), (767.8, 254.3)):
    d = np.hypot(xx-cx, yy-cy); pup = d < 24*K-2; rep.setdefault("diff_max_pupilla", []).append(float(diff[pup].max()))
rep["file"] = p
# v78: Eye Left -> texture ritoccata, tutte le chiavi a 0
img = bpy.data.images.load(p, check_existing=True)
for n in bpy.data.materials["Eye Left"].node_tree.nodes:
    if n.type == "TEX_IMAGE" and n.image and "eyes_d" in n.image.name: n.image = img
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]: k.value = 0.0
bpy.ops.wm.save_as_mainfile(filepath=V78, copy=False)
rep["v78"] = bpy.data.filepath; rep["eye_img"] = [(n.image.name, n.image.filepath) for n in bpy.data.materials["Eye Left"].node_tree.nodes if n.type == "TEX_IMAGE"]
print("RITOCCO " + json.dumps(rep)); print("RITOCCO DONE")
