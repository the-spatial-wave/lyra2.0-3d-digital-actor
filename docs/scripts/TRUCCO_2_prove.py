"""TRUCCO 2 — prove di trucco occhi sul volto 3D (v06 in memoria, non salvata).
Il trucco è un livello nello shader della testa: Mix(pelle, colore trucco, alfa × intensità),
quindi non distruttivo. Render Cycles con la luce da ritratto della v06, affiancati al video.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v06_occhi.blend \
      --python docs/scripts/TRUCCO_2_prove.py
"""
import bpy, os
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
MU = r"C:\Users\Public\Documents\My DAZ 3D Library\Runtime\Textures\DAZ\Characters\Genesis9"
LAYERS = {
    "sh_A02": r"Amelia9\Makeup\Amelia9_MUEyeshadow02_D_1001.png",
    "sh_A05": r"Amelia9\Makeup\Amelia9_MUEyeshadow05_D_1001.png",
    "li_SQ02": r"SnowQueen9\Makeup\SnowQueen9_MUEyeliner02_D_1001.png",
    "li_A04": r"Amelia9\Makeup\Amelia9_MUEyeliner04_D_1001.png",
}
LOOKS = {   # intensità per livello (0 = spento)
    "0_nessuno":         {},
    "1_A02_SQliner":     {"sh_A02": 0.55, "li_SQ02": 0.9},
    "2_A05_SQliner":     {"sh_A05": 0.6, "li_SQ02": 0.9},
    "3_A02_Aliner":      {"sh_A02": 0.4, "li_A04": 0.8},
}
assert bpy.data.filepath.endswith("lyra2_MASTER_v06_occhi.blend"), bpy.data.filepath

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = True; o.hide_render = True

# Livelli di trucco nel materiale Head, subito dopo la texture della pelle
nt = bpy.data.materials["Head"].node_tree
skin = [n for n in nt.nodes if n.bl_idname == "ShaderNodeTexImage" and n.image and n.image.name.startswith("lyra2_head_D_v06")][0]
out_links = [(l.to_socket) for l in nt.links if l.from_node == skin and l.from_socket.name == "Color"]
prev = skin.outputs["Color"]
strength = {}
for key, rel in LAYERS.items():
    img = bpy.data.images.load(os.path.join(MU, rel)); img.alpha_mode = "STRAIGHT"
    tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = img; tex.label = f"Trucco {key}"
    # stessa mappatura UV della pelle
    for l in nt.links:
        if l.to_node == skin and l.to_socket.name == "Vector":
            nt.links.new(l.from_socket, tex.inputs["Vector"])
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 0.0
    nt.links.new(tex.outputs["Alpha"], mul.inputs[0])
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MIX"
    nt.links.new(mul.outputs[0], mix.inputs["Factor"])
    nt.links.new(prev, mix.inputs[6]); nt.links.new(tex.outputs["Color"], mix.inputs[7])
    prev = mix.outputs[2]
    strength[key] = mul
for s in out_links:
    nt.links.new(prev, s)
print("livelli trucco:", len(strength), "-> collegati a", len(out_links), "ingressi")

def apply(look):
    for k, m in strength.items():
        m.inputs[1].default_value = LOOKS[look].get(k, 0.0)

try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
face = head + Vector((0, -0.02, 0.075))
eyes = bpy.data.objects["Genesis 9 Eyes Mesh"]
eye_c = sum((eyes.matrix_world @ v.co for v in eyes.data.vertices), Vector()) / len(eyes.data.vertices)
cd = bpy.data.cameras.new("TCam"); cam = bpy.data.objects.new("TCam", cd)
sc.collection.objects.link(cam); sc.camera = cam
def shot(path, target, dist, lens, res):
    sc.render.resolution_x, sc.render.resolution_y = res; cd.lens = lens
    cam.location = target + Vector((0, -dist, 0))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
files = {}
for lk in LOOKS:
    apply(lk)
    files[(lk, "v")] = os.path.join(SCR, f"TRUCCO_{lk}_volto.png"); shot(files[(lk, "v")], face, 0.75, 85, (480, 600))
    files[(lk, "o")] = os.path.join(SCR, f"TRUCCO_{lk}_occhi.png"); shot(files[(lk, "o")], eye_c + Vector((0, 0, 0.005)), 0.45, 100, (480, 240))
    print("RENDER", lk)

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
L = list(LOOKS)
rows = [np.concatenate([load(F, (90, 270, 390, 380), (480, 240))] + [load(files[(l, "o")], size=(480, 240)) for l in L], axis=1),
        np.concatenate([load(F, (60, 110, 420, 560))] + [load(files[(l, "v")]) for l in L], axis=1)]
g = np.concatenate(rows, axis=0); H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "TRUCCO_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
