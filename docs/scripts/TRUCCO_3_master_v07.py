"""TRUCCO 3 — MASTER v07: trucco occhi "look 1 intenso" (scelta dell'utente 2026-11-23).

Parte dalla v06 (non la modifica) e salva blender/master/lyra2_MASTER_v07_trucco.blend.
Livelli nello shader "Head" (non distruttivi; intensità nei nodi LYRA_Trucco_*_Intensita):
  - ombretto Amelia 9 Eyeshadow 02 (marrone caldo)      0,80
  - eyeliner Snow Queen 9 Eyeliner 02 (sottile, con coda) 1,00
  - eyeliner Amelia 9 Eyeliner 04 (rima superiore e inferiore) 0,35 -> scuro sotto l'occhio
Render di verifica con capelli + mosaico con il video.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v06_occhi.blend \
      --python docs/scripts/TRUCCO_3_master_v07.py
"""
import bpy, os, json, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\master\lyra2_MASTER_v07_trucco.blend")
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
MU = r"C:\Users\Public\Documents\My DAZ 3D Library\Runtime\Textures\DAZ\Characters\Genesis9"
LAYERS = [  # (nome, file, intensità) — nell'ordine di applicazione
    ("Ombretto_A02", r"Amelia9\Makeup\Amelia9_MUEyeshadow02_D_1001.png", 0.80),
    ("Eyeliner_SQ02", r"SnowQueen9\Makeup\SnowQueen9_MUEyeliner02_D_1001.png", 1.00),
    ("Rima_A04", r"Amelia9\Makeup\Amelia9_MUEyeliner04_D_1001.png", 0.35),
]
assert bpy.data.filepath.endswith("lyra2_MASTER_v06_occhi.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("v07 esiste già: non sovrascrivo")

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
nt = bpy.data.materials["Head"].node_tree
skin = [n for n in nt.nodes if n.bl_idname == "ShaderNodeTexImage" and n.image and n.image.name.startswith("lyra2_head_D_v06")][0]
targets = [l.to_socket for l in nt.links if l.from_node == skin and l.from_socket.name == "Color"]
uv_src = [l.from_socket for l in nt.links if l.to_node == skin and l.to_socket.name == "Vector"]
prev = skin.outputs["Color"]
for i, (name, rel, k) in enumerate(LAYERS):
    img = bpy.data.images.load(os.path.join(MU, rel)); img.alpha_mode = "STRAIGHT"
    tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = img
    tex.name = tex.label = f"LYRA_Trucco_{name}"
    tex.location = skin.location + Vector((0, -300 * (i + 1)))
    for s in uv_src:
        nt.links.new(s, tex.inputs["Vector"])
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = k
    mul.name = mul.label = f"LYRA_Trucco_{name}_Intensita"
    mul.location = tex.location + Vector((300, 0))
    nt.links.new(tex.outputs["Alpha"], mul.inputs[0])
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MIX"
    mix.name = mix.label = f"LYRA_Trucco_{name}_Mix"
    mix.location = tex.location + Vector((500, 0))
    nt.links.new(mul.outputs[0], mix.inputs["Factor"])
    nt.links.new(prev, mix.inputs[6]); nt.links.new(tex.outputs["Color"], mix.inputs[7])
    prev = mix.outputs[2]
for s in targets:
    nt.links.new(prev, s)
print("collegati a", len(targets), "ingressi")
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("SALVATO", OUT)

# Verifica (con capelli)
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
face = head + Vector((0, -0.02, 0.075))
cd = bpy.data.cameras.new("V07Cam"); cam = bpy.data.objects.new("V07Cam", cd)
sc.collection.objects.link(cam); sc.camera = cam
shots = {}
for ang, tag, dist, lens, tgt, res in ((0, "fronte", 0.9, 85, face, (600, 750)),
                                       (35, "tre_quarti", 0.9, 85, face, (600, 750)),
                                       (0, "primo_piano", 0.5, 100, face + Vector((0, 0, 0.03)), (600, 750))):
    a = math.radians(ang); cd.lens = lens
    sc.render.resolution_x, sc.render.resolution_y = res
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = shots[tag] = os.path.join(SCR, f"V07_{tag}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDER", tag)

def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
F = os.path.join(FR, "video1_08.5s_E2_frontale_sorriso_sicuro.png")
g = np.concatenate([load(F, (40, 60, 440, 560)), load(shots["fronte"], (60, 80, 540, 680)),
                    load(shots["tre_quarti"], (60, 80, 540, 680))], axis=1)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "V07_confronto_video.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
with open(os.path.join(WS, r"reports\lyra2\V07_trucco.json"), "w", encoding="utf-8") as f:
    json.dump({"livelli": [(n, r, k) for n, r, k in LAYERS]}, f, indent=1)
print("MOSAICO", out)
