import bpy, os, time
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v1"
assert bpy.data.filepath == os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend")
sc = bpy.context.scene; H = bpy.data.objects["Lyra_Capelli_Cards"]
def set_morphs(w):
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                base = k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value = w.get(k.name, w.get(base, 0.0))
CAMS = {v: bpy.data.objects["V1_cam_"+v] for v in ("front", "34", "profilo")}
RIPOSO = dict(eyeBlink=0.12, mouthSmile=0.15, cheekSquint=0.10)
D = dict(mouthSmile=1, cheekSquint=0.75, eyeSquint=0.5, eyeBlink=0.15, noseSneer=0.15, mouthUpperUp=0.5, mouthDimple=0.2, jawOpen=0.05)
SHOTS = [("neutro", {}, ["front", "34", "profilo"], False), ("riposo", RIPOSO, ["front", "34"], False), ("D", D, ["front", "34"], False), ("jawOpen", dict(jawOpen=0.7), ["front"], False),
         ("neutro", {}, ["front", "34", "profilo"], True), ("jawOpen", dict(jawOpen=0.7), ["34"], True)]
t0 = time.time(); sc.render.resolution_x = 700; sc.render.resolution_y = 900
for en, ew, views, nohair in SHOTS:
    set_morphs(dict(ew, LYRA_V1_C=1.0)); H.hide_render = nohair
    for view in views:
        sc.camera = CAMS[view]; name = f"C_{en}_{view}" + ("_nocapelli" if nohair else "")
        sc.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True); print(name, round(time.time()-t0), "s")
set_morphs({}); H.hide_render = False
print("RENDER C DONE")
import bpy, os, numpy as np, gpu, blf
from gpu_extras.batch import batch_for_shader
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v1"
REP = os.path.join(WS, r"reports\lyra2")
FR = os.path.join(WS, r"references\moodboard\video\frames")
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); px[..., 3] = 1; return px
def save(name, px, folder):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); im.filepath_raw = os.path.join(folder, name + ".png"); im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)
def resize(px, W, H):
    h, w = px.shape[:2]; ys = (np.arange(H) + 0.5) * h / H - 0.5; xs = (np.arange(W) + 0.5) * w / W - 0.5
    y0 = np.clip(np.floor(ys).astype(int), 0, h-1); y1 = np.clip(y0+1, 0, h-1); x0 = np.clip(np.floor(xs).astype(int), 0, w-1); x1 = np.clip(x0+1, 0, w-1)
    fy = (ys - y0)[:, None, None]; fx = (xs - x0)[None, :, None]
    return (px[y0][:, x0]*(1-fy)*(1-fx) + px[y0][:, x1]*(1-fy)*fx + px[y1][:, x0]*fy*(1-fx) + px[y1][:, x1]*fy*fx).astype(np.float32)
CW, CH = 360, 480   # cella
def cell_render(name):
    p = os.path.join(OUT, name + ".png")
    if not os.path.exists(p): return np.full((CH, CW, 4), (0.12, 0.12, 0.12, 1), np.float32)
    px = load(p)            # 700x900: volto al centro; ritaglio 500x667 (stesso rapporto 3:4)
    return resize(px[115:782, 100:600], CW, CH)
def cell_ref(rel, box):
    px = load(os.path.join(WS, rel)); x0, y0, x1, y1 = box; c = px[y0:y1, x0:x1]
    h, w = c.shape[:2]; s = min(CW/w, CH/h); r = resize(c, int(w*s), int(h*s))
    out = np.full((CH, CW, 4), (0.12, 0.12, 0.12, 1), np.float32); oy = (CH - r.shape[0])//2; ox = (CW - r.shape[1])//2
    out[oy:oy+r.shape[0], ox:ox+r.shape[1]] = r; return out
def label(text, W, H=34, size=20):
    off = gpu.types.GPUOffScreen(W, H)
    with off.bind():
        fb = gpu.state.active_framebuffer_get(); fb.clear(color=(0.08, 0.08, 0.08, 1.0))
        with gpu.matrix.push_pop():
            gpu.matrix.load_matrix(gpu.matrix.get_projection_matrix()); gpu.matrix.load_projection_matrix(__import__("mathutils").Matrix.OrthoProjection('XY', 4))
            gpu.matrix.load_identity()
            import mathutils
            proj = mathutils.Matrix(((2/W, 0, 0, -1), (0, 2/H, 0, -1), (0, 0, -1, 0), (0, 0, 0, 1)))
            gpu.matrix.load_projection_matrix(proj)
            blf.size(0, size); blf.color(0, 1, 1, 1, 1); blf.position(0, 8, 9, 0); blf.draw(0, text)
        buf = np.array(fb.read_color(0, 0, W, H, 4, 0, 'FLOAT').to_list(), np.float32)
    off.free()
    return buf[::-1]
REFS = {("neutro", "front"): (r"references\moodboard\lyra2_face_transfer_source_v01.png", (105, 50, 360, 350)),
        ("neutro", "34"): (r"references\moodboard\video\frames\video1_24.5s_E1_tre_quarti.png", (70, 230, 300, 480)),
        ("neutro", "profilo"): (r"references\moodboard\video\frames\video2_44.5s_testa_profilo.png", (440, 90, 660, 300)),
        ("riposo", "front"): (r"references\moodboard\video\frames\video5_00.4s.png", (180, 130, 300, 250)),
        ("D", "front"): (r"references\moodboard\video\frames\video5_02.9s.png", (180, 130, 300, 250))}
ROWS = [("neutro", "front", "Neutro · frontale"), ("neutro", "34", "Neutro · tre quarti"), ("neutro", "profilo", "Neutro · profilo"),
        ("riposo", "front", "Ricetta riposo · frontale"), ("riposo", "34", "Ricetta riposo · tre quarti"),
        ("D", "front", "Sorriso D · frontale"), ("D", "34", "Sorriso D · tre quarti"), ("jawOpen", "front", "jawOpen 0,7 · frontale"),
        ("neutro", "front_nocapelli", "Senza capelli · frontale"), ("neutro", "34_nocapelli", "Senza capelli · tre quarti"), ("neutro", "profilo_nocapelli", "Senza capelli · profilo"), ("jawOpen", "34_nocapelli", "Senza capelli · jawOpen 0,7 · ¾")]
COLS = [("ref", "Lyra AI (riferimento)"), ("orig", "Lyra originale (v75)"), ("A", "Variante A"), ("B", "Variante B"), ("C", "Variante C · soft heart")]
gap = 6
blocks = []
head = np.concatenate([label(" ", 190)] + [np.concatenate([label(t, CW), np.full((34, gap, 4), 0.08, np.float32)], axis=1) for _, t in COLS], axis=1)
blocks.append(head)
for en, view, rt in ROWS:
    cells = []
    for cn, _ in COLS:
        if cn == "ref":
            c = cell_ref(*REFS[(en, view)]) if (en, view) in REFS else np.full((CH, CW, 4), (0.12, 0.12, 0.12, 1), np.float32)
        else:
            c = cell_render(f"{cn}_{en}_{view}")
        cells.append(c); cells.append(np.full((CH, gap, 4), 0.08, np.float32))
    rl = np.rot90(label(rt, CH, 34, 18), 1) if False else resize(np.rot90(label(rt, CH, 34, 18), 1), 190, CH)
    blocks.append(np.concatenate([rl] + cells, axis=1)); blocks.append(np.full((gap, blocks[-1].shape[1], 4), 0.08, np.float32))
mos = np.concatenate(blocks, axis=0)
save("L8_V1C_volto_mosaico_ABC_2026-12-03", mos, REP)
# mosaico compatto: solo neutro front/34/profilo per la lettura rapida
mos2 = np.concatenate(blocks[:7], axis=0)
save("L8_V1C_volto_neutro_ABC_2026-12-03", mos2, REP)
mos3 = np.concatenate([blocks[0]] + blocks[-8:], axis=0)
save("L8_V1C_volto_senza_capelli_ABC_2026-12-03", mos3, REP)
print("MOSAICO DONE", mos.shape)
