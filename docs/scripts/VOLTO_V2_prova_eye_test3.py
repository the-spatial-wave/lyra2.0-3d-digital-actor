import bpy, os, json, numpy as np, colorsys
from mathutils import Vector
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2"
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend") and not bpy.data.is_dirty
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True); px = px.copy(); px[...,3] = 1
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(OUT, name+".png"); im.filepath_raw = p; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im); return p
rep = {}
# ---------- 1. texture occhi: iride x1.25, scura, verde-grigia, anello caldo interno, limbo più marcato, sclera leggermente calda
T = load(os.path.join(WS, r"exports\glb\textures_v11_L3b\eyes_d.jpg")); H, W = T.shape[:2]; T2 = T.copy()
K = 1.25; RI = 89.0
for cx, cy in ((255.2, 253.4), (767.8, 254.3)):
    R = 150; y0, y1, x0, x1 = int(cy-R), int(cy+R)+1, int(cx-R), int(cx+R)+1
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64); d = np.sqrt((xx-cx)**2 + (yy-cy)**2)
    rs = np.where(d < RI*K, d/K, RI + (d-RI*K)*(R-RI)/(R-RI*K)); rs = np.minimum(rs, R); ang = np.arctan2(yy-cy, xx-cx)
    sx = cx + rs*np.cos(ang); sy = cy + rs*np.sin(ang); ix0 = np.clip(np.floor(sx).astype(int), 0, W-2); iy0 = np.clip(np.floor(sy).astype(int), 0, H-2); fx = (sx-ix0)[...,None]; fy = (sy-iy0)[...,None]
    S = T[iy0, ix0]*(1-fx)*(1-fy) + T[iy0, ix0+1]*fx*(1-fy) + T[iy0+1, ix0]*(1-fx)*fy + T[iy0+1, ix0+1]*fx*fy
    blk = T2[y0:y1, x0:x1]; m = d < R; blk[m] = S[m]
    irm = d < RI*K; rgb = blk[irm][:, :3]; hsv = np.array([colorsys.rgb_to_hsv(*p) for p in rgb])
    hsv[:,0] = 118/360.0; hsv[:,1] = np.clip(hsv[:,1]*0.60, 0.14, 0.32); hsv[:,2] = hsv[:,2]*0.42
    out = np.array([colorsys.hsv_to_rgb(*p) for p in hsv]); dd = d[irm]
    warm = np.clip(1 - (dd-30)/25, 0, 1)[:,None]; out = out*(1-0.55*warm) + np.array([0.46, 0.36, 0.20])*0.55*warm*(out.mean(1, keepdims=True)/0.22).clip(0.4, 1.6)
    limb = np.clip((dd-(RI*K-14))/14, 0, 1)[:,None]; out = out*(1-0.55*limb)          # anello limbare scuro largo 14 px
    pup = (dd < 24)[:,None]; out = np.where(pup, out*0.15, out)
    blk[irm, :3] = np.clip(out, 0, 1)
    scl = (d >= RI*K) & (d < R); blk[scl, :3] = (blk[scl, :3]*np.array([0.97, 0.94, 0.92]))*(1 - 0.08*np.clip(1-(d[scl]-RI*K)/30, 0, 1))[:,None]   # sclera calda + ombra sotto il limbo
    T2[y0:y1, x0:x1] = blk
eye_tex = save("eyes_d_V2test3", T2)
# ---------- 2. texture volto: contorno occhi (linea ciglia superiore, piega, margine inferiore) disegnato in UV con guide dalla mesh
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dB = np.linalg.norm(co(kb["eyeBlinkLeft"]) - P0, axis=1) + np.linalg.norm(co(kb["eyeBlinkRight"]) - P0, axis=1)
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885]); de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1))
head_idx = [s.material.name for s in B.material_slots].index("Head")
uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index != head_idx: continue
    for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
Hd = load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")); HH, HW = Hd.shape[:2]
paint = np.zeros((HH, HW), np.float64); yy, xx = np.mgrid[0:HH, 0:HW]
edges = np.empty(len(m.edges)*2, np.int32); m.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
def line(p, q, sigma_px, strength):
    global paint
    (u0,v0),(u1,v1) = vuv[p], vuv[q]; x0,y0,x1,y1 = u0*HW,(1-v0)*HH,u1*HW,(1-v1)*HH
    if abs(x1-x0) > 80 or abs(y1-y0) > 80: return
    X0,X1,Y0,Y1 = int(min(x0,x1)-3*sigma_px), int(max(x0,x1)+3*sigma_px)+1, int(min(y0,y1)-3*sigma_px), int(max(y0,y1)+3*sigma_px)+1
    if X0 < 0 or Y0 < 0 or X1 > HW or Y1 > HH: return
    px, py = xx[Y0:Y1,X0:X1], yy[Y0:Y1,X0:X1]; dx, dy = x1-x0, y1-y0; L2 = dx*dx+dy*dy+1e-9
    t = np.clip(((px-x0)*dx + (py-y0)*dy)/L2, 0, 1); d2 = (px-(x0+t*dx))**2 + (py-(y0+t*dy))**2
    paint[Y0:Y1,X0:X1] = np.maximum(paint[Y0:Y1,X0:X1], np.exp(-0.5*d2/sigma_px**2)*strength)
def loop_lines(vs, sigma_px, strength):
    S = set(int(v) for v in vs if int(v) in vuv)
    for a, b in edges:
        if int(a) in S and int(b) in S: line(int(a), int(b), sigma_px, strength)
def splat(vs, sigma_px, strength):
    global paint
    for vi in vs:
        if vi not in vuv: continue
        u, v = vuv[vi]; px, py = u*HW, (1-v)*HH
        y0, y1, x0, x1 = int(py-3*sigma_px), int(py+3*sigma_px)+1, int(px-3*sigma_px), int(px+3*sigma_px)+1
        if y0 < 0 or x0 < 0 or y1 > HH or x1 > HW: continue
        g = np.exp(-0.5*(((xx[y0:y1,x0:x1]-px)**2 + (yy[y0:y1,x0:x1]-py)**2)/sigma_px**2))
        paint[y0:y1, x0:x1] = np.maximum(paint[y0:y1, x0:x1], g*strength)
dS = np.linalg.norm(co(kb["eyeSquintLeft"]) - P0, axis=1) + np.linalg.norm(co(kb["eyeSquintRight"]) - P0, axis=1)
upper_margin = np.where((dB > 0.0045) & (de < 0.022) & (P0[:,2] > 1.5885) & (P0[:,1] < -0.05))[0]
upper_lid = np.where((dB > 0.0008) & (dB <= 0.0045) & (de < 0.026) & (P0[:,2] > 1.590) & (P0[:,1] < -0.05))[0]
lower_margin = np.where((dS > 0.0025) & (de < 0.020) & (P0[:,2] < 1.5885) & (P0[:,1] < -0.05))[0]
rep["guide_vertici"] = {"sup_margine": int(len(upper_margin)), "sup_palpebra": int(len(upper_lid)), "inf_margine": int(len(lower_margin))}
loop_lines(upper_margin, 4.5, 0.75); splat(upper_lid, 24, 0.16); loop_lines(lower_margin, 3.0, 0.28)
tint = np.array([0.20, 0.13, 0.11])   # bruno scuro
Hd2 = Hd.copy(); Hd2[..., :3] = Hd[..., :3]*(1-paint[...,None]) + tint*paint[...,None]*Hd[..., :3].mean(-1, keepdims=True).clip(0.25, 1)/0.6
head_tex = save("head_d_V2test3", Hd2); save("head_V2test3_maschera", np.repeat(paint[...,None], 4, -1))
# ---------- 3. applica in memoria
img = bpy.data.images.load(eye_tex)
for n in bpy.data.materials["Eye Left"].node_tree.nodes:
    if n.type == "TEX_IMAGE": n.image = img
himg = bpy.data.images.load(head_tex)
for n in bpy.data.materials["Head"].node_tree.nodes:
    if n.type == "TEX_IMAGE" and n.image and "head_d" in n.image.name: n.image = himg
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
    nt = bpy.data.materials[mn].node_tree; bsdf = [n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"][0]; tex = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "eyebrows_d" in n.image.name][0]
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1.0; mix.inputs[7].default_value = (0.20, 0.14, 0.11, 1.0)
    nt.links.new(tex.outputs["Color"], mix.inputs[6]); nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
# ciglia: più scure e opache
nt = bpy.data.materials["Eyelashes Lower-1"].node_tree; bsdf = [n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"][0]; tex = [n for n in nt.nodes if n.type == "TEX_IMAGE"][0]
mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1.0; mix.inputs[7].default_value = (0.25, 0.20, 0.18, 1.0)
nt.links.new(tex.outputs["Color"], mix.inputs[6]); nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
mth = nt.nodes.new("ShaderNodeMath"); mth.operation = "MULTIPLY"; mth.inputs[1].default_value = 1.6; mth.use_clamp = True
nt.links.new(tex.outputs["Alpha"], mth.inputs[0]); nt.links.new(mth.outputs[0], bsdf.inputs["Alpha"])
# ---------- 4. camera e render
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
try:
    set_morphs({"LYRA_V1_C": 1.0}); sc.render.filepath = os.path.join(OUT, "occhi_C_test3.png"); bpy.ops.render.render(write_still=True)
    set_morphs({"LYRA_V1_C": 1.0, "eyeBlink": 0.12}); sc.render.filepath = os.path.join(OUT, "occhi_C_test3_blink012.png"); bpy.ops.render.render(write_still=True)
    set_morphs({"LYRA_V1_C": 1.0, "eyeBlink": 0.12, "mouthSmile": 0.15, "cheekSquint": 0.10}); sc.camera = bpy.data.objects["V1_cam_front"]; sc.render.resolution_x = 700; sc.render.resolution_y = 900
    sc.render.filepath = os.path.join(OUT, "volto_C_test3_riposo_front.png"); bpy.ops.render.render(write_still=True)
    print(json.dumps(rep))
finally:
    bpy.ops.wm.revert_mainfile(); print("REVERTED dirty", bpy.data.is_dirty, "cam_test", "V2_cam_occhi" in bpy.data.objects)
