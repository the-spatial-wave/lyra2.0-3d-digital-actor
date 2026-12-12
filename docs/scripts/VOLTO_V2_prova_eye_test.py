import bpy, os, json, math, numpy as np, colorsys
from mathutils import Vector
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2"
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend") and not bpy.data.is_dirty
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, folder=OUT, fmt="PNG"):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); px = px.copy(); px[...,3] = 1
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); im.filepath_raw = os.path.join(folder, name+".png"); im.file_format = fmt; im.save(); bpy.data.images.remove(im); return im.filepath_raw if False else os.path.join(folder, name+".png")
rep = {}
# --- colore di riferimento: video3 primo piano (iride centrata ~ (x=430,y=185) in 848x480), anello interno ed esterno
V3 = load(os.path.join(WS, r"references\moodboard\video\frames\video3_02.0s_occhio.png")); h3, w3 = V3.shape[:2]
yy, xx = np.mgrid[0:h3, 0:w3]; rr = np.sqrt((xx-432)**2 + (yy-185)**2)
for lab, m in (("anello_interno", (rr > 22) & (rr < 38)), ("anello_esterno", (rr > 45) & (rr < 62))):
    c = V3[m][:, :3].mean(0); hsv = colorsys.rgb_to_hsv(*c); rep["rif_video3_"+lab] = {"srgb": [round(float(v),3) for v in c], "hsv": [round(hsv[0]*360), round(hsv[1],2), round(hsv[2],2)]}
# --- texture di prova: iride x1.22 attorno a ciascun centro, virata verde-grigia, anello interno caldo
T = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\eyes_d.jpg")); H, W = T.shape[:2]; T2 = T.copy()
K = 1.22
for cx, cy in ((255.2, 253.4), (767.8, 254.3)):
    R = 140  # raggio della zona rimappata (iride 89 px -> 108 px, sclera circostante compressa fra 108 e 140)
    y0, y1, x0, x1 = int(cy-R), int(cy+R)+1, int(cx-R), int(cx+R)+1
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64); d = np.sqrt((xx-cx)**2 + (yy-cy)**2)
    # mappa radiale: dentro R, raggio sorgente = f(d): d/K fino a 89*K, poi lineare fino a R->R
    rs = np.where(d < 89*K, d/K, 89 + (d-89*K)*(R-89)/(R-89*K)); rs = np.minimum(rs, R)
    ang = np.arctan2(yy-cy, xx-cx); sx = cx + rs*np.cos(ang); sy = cy + rs*np.sin(ang)
    ix0 = np.clip(np.floor(sx).astype(int), 0, W-2); iy0 = np.clip(np.floor(sy).astype(int), 0, H-2); fx = (sx-ix0)[...,None]; fy = (sy-iy0)[...,None]
    S = T[iy0, ix0]*(1-fx)*(1-fy) + T[iy0, ix0+1]*fx*(1-fy) + T[iy0+1, ix0]*(1-fx)*fy + T[iy0+1, ix0+1]*fx*fy
    m = d < R; blk = T2[y0:y1, x0:x1]; blk[m] = S[m]
    # colore: hue blu->verde-grigio solo sull'iride (d < 89*K), con anello caldo vicino alla pupilla
    irm = d < 89*K
    rgb = blk[irm][:, :3]; hsv = np.array([colorsys.rgb_to_hsv(*p) for p in rgb])
    hsv[:,0] = (hsv[:,0]*360 - 50) % 360 / 360   # 215 -> 165 gradi
    hsv[:,1] *= 0.75
    out = np.array([colorsys.hsv_to_rgb(*p) for p in hsv])
    warm = np.clip(1 - (d[irm]-26)/22, 0, 1)[:,None]  # 1 vicino alla pupilla (raggio 26-48 px), 0 oltre
    out = out*(1-0.45*warm) + np.array([0.62, 0.50, 0.30])*0.45*warm*(out.mean(1, keepdims=True)/0.35).clip(0.3, 1.4)
    blk[irm, :3] = np.clip(out, 0, 1)
    T2[y0:y1, x0:x1] = blk
tex_path = save("eyes_d_V2test", T2)
rep["texture_prova"] = tex_path
# --- scena: materiale occhi -> texture di prova; sopracciglia -> multiply scuro (in memoria, poi revert)
img = bpy.data.images.load(tex_path)
for mat in (bpy.data.materials["Eye Left"],):
    for n in mat.node_tree.nodes:
        if n.type == "TEX_IMAGE": n.image = img
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
    mat = bpy.data.materials[mn]; nt = mat.node_tree; bsdf = [n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"][0]; tex = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "eyebrows_d" in n.image.name][0]
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1.0
    mix.inputs[7].default_value = (0.42, 0.33, 0.28, 1.0)
    nt.links.new(tex.outputs["Color"], mix.inputs[6]); nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
# --- camera occhi
sc = bpy.context.scene; rig = bpy.data.objects["Genesis 9"]
eL = rig.matrix_world @ rig.pose.bones["l_eye"].head; eR = rig.matrix_world @ rig.pose.bones["r_eye"].head; Tc = (eL+eR)/2
cd = bpy.data.cameras.new("V2_cam_occhi"); cam = bpy.data.objects.new("V2_cam_occhi", cd); sc.collection.objects.link(cam)
pos = Vector((Tc.x, Tc.y - 0.42, Tc.z + 0.005)); cam.location = pos; cam.rotation_euler = (Tc - pos).to_track_quat('-Z', 'Y').to_euler(); cd.lens = 100; cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36
sc.camera = cam; sc.render.resolution_x = 1000; sc.render.resolution_y = 440
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
set_morphs({"LYRA_V1_C": 1.0})
sc.render.filepath = os.path.join(OUT, "occhi_C_test_materiali.png"); bpy.ops.render.render(write_still=True)
set_morphs({"LYRA_V1_C": 1.0, "eyeBlink": 0.12}); sc.render.filepath = os.path.join(OUT, "occhi_C_test_materiali_blink012.png"); bpy.ops.render.render(write_still=True)
# stato attuale (texture originale) con la stessa camera, per confronto
for n in bpy.data.materials["Eye Left"].node_tree.nodes:
    if n.type == "TEX_IMAGE": n.image = bpy.data.images["eyes_d.jpg"]
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
    nt = bpy.data.materials[mn].node_tree; bsdf = [n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"][0]; tex = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "eyebrows_d" in n.image.name][0]; nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
set_morphs({"LYRA_V1_C": 1.0}); sc.render.filepath = os.path.join(OUT, "occhi_C_attuale.png"); bpy.ops.render.render(write_still=True)
print(json.dumps(rep, indent=1))
bpy.ops.wm.revert_mainfile(); print("REVERTED", bpy.data.filepath, "dirty", bpy.data.is_dirty, "cam_test_presente", "V2_cam_occhi" in bpy.data.objects)
