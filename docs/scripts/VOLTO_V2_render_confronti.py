import bpy, os, time
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v2r"; TEX = os.path.join(WS, r"exports\glb\textures_v12_V2"); OLD = os.path.join(WS, r"exports\glb\textures_v11_L3b")
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v77_sguardo_wip.blend")
sc = bpy.context.scene; sc.cycles.samples = 24; sc.cycles.use_denoising = True
def img(p): return bpy.data.images.load(p, check_existing=True)
SETS = {"orig": {"Eye Left": ("eyes_d", os.path.join(OLD, "eyes_d.jpg")), "Head": ("head_d", os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")), "Eyebrows_Primary-1": ("eyebrows_d", os.path.join(OLD, "eyebrows_d.png")), "Eyebrows_Secondary-1": ("eyebrows_d", os.path.join(OLD, "eyebrows_d.png")), "Eyelashes Lower-1": ("eyelashes_d", os.path.join(OLD, "eyelashes_d.png"))},
        "x122": {"Eye Left": ("eyes_d", os.path.join(TEX, "eyes_d_x122.png")), "Head": ("head_d", os.path.join(TEX, "head_d_v2.jpg")), "Eyebrows_Primary-1": ("eyebrows_d", os.path.join(TEX, "eyebrows_d_v2.png")), "Eyebrows_Secondary-1": ("eyebrows_d", os.path.join(TEX, "eyebrows_d_v2.png")), "Eyelashes Lower-1": ("eyelashes_d", os.path.join(TEX, "eyelashes_d_v2.png"))}}
SETS["x128"] = dict(SETS["x122"]); SETS["x128"]["Eye Left"] = ("eyes_d", os.path.join(TEX, "eyes_d_x128.png"))
def apply(setname):
    for mn, (match, path) in SETS[setname].items():
        for n in bpy.data.materials[mn].node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image and match in n.image.name: n.image = img(path)
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
def render(name, cam, w, h):
    sc.camera = bpy.data.objects[cam]; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True); print(name, round(time.time()-t0), "s")
C = {"LYRA_V1_C": 1.0}; RIP = dict(C, eyeBlink=0.12, mouthSmile=0.15, cheekSquint=0.10); D = dict(C, mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
t0 = time.time()
for s in ("orig", "x122", "x128"):
    apply(s)
    set_morphs(C); render(f"occhi_{s}_neutro", "V2_cam_occhi", 1000, 440)
    set_morphs(dict(C, eyeBlink=0.12)); render(f"occhi_{s}_blink012", "V2_cam_occhi", 1000, 440)
    set_morphs(RIP); render(f"volto_{s}_riposo", "V1_cam_front", 700, 900)
apply("x122")
for k in ("LYRA_V2_sopracciglia_1mm", "LYRA_V2_sopracciglia_2mm"):
    set_morphs(dict(C, **{k: 1.0})); render(f"occhi_x122_{k[-3:]}", "V2_cam_occhi", 1000, 440)
# luce simmetrica
lights = [o for o in bpy.data.objects if o.type == "LIGHT"]
for o in lights: o.hide_render = not o.name.startswith("V2_")   # NB: nel mosaico finale la riga "luce simmetrica" viene da VOLTO_V2_verifica_v77_luce_simmetrica.py con le luci V2 a 1/3
for s in ("orig", "x122"):
    apply(s); set_morphs(C); render(f"occhi_{s}_luce_simmetrica", "V2_cam_occhi", 1000, 440)
for o in lights: o.hide_render = o.name.startswith("V2_")
# controlli ciglia (x122)
apply("x122")
for name, w in (("blink1", dict(C, eyeBlink=1.0)), ("wink", dict(C, eyeBlinkLeft=1.0)), ("eyeSquint1", dict(C, eyeSquint=1.0)), ("cheekSquint1", dict(C, cheekSquint=1.0)), ("sorrisoD", D)):
    set_morphs(w); render(f"ciglia_x122_{name}", "V2_cam_occhi", 1000, 440)
set_morphs({}); apply("x122")
print("RENDER V2 DONE", round(time.time()-t0), "s; dirty", bpy.data.is_dirty)
