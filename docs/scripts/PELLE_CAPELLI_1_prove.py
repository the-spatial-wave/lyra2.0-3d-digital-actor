"""PELLE e CAPELLI 1 — prove di tono della pelle e colore dei capelli (v07 in memoria, non salvata).

Pelle: un nodo Mix MULTIPLY (colore caldo) dopo il colore base in TUTTI i materiali della pelle
       (viso, corpo, braccia, gambe, unghie), così viso e corpo restano coerenti.
Capelli: radice della rampa del materiale Lyra_Rosa_PunteBionde (copia dentro il file di lavoro;
       l'asset Documents\\Lyra_Assets\\Lyra_Capelli_RosaPerla.blend NON viene toccato).

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v07_trucco.blend \
      --python docs/scripts/PELLE_CAPELLI_1_prove.py
"""
import bpy, os, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
assert bpy.data.filepath.endswith("lyra2_MASTER_v07_trucco.blend"), bpy.data.filepath

def srgb(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

SKIN = {"S0": None, "S1": (1.00, 0.92, 0.80), "S2": (0.95, 0.84, 0.68), "S3": (0.88, 0.74, 0.58)}
HAIR = {"H0": "CE8492", "H1": "E9967A", "H2": "F08A6C", "H3": "F2A487"}
LOOKS = [("0_attuale", "S0", "H0"), ("1_S1_pesca", "S1", "H1"), ("2_S2_pesca", "S2", "H1"),
         ("3_S2_corallo", "S2", "H2"), ("4_S3_pescachiaro", "S3", "H3")]

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]

# Pelle: tinta dopo il nodo che entra nel Base Color del Principled
tints = []
for mn in ("Head", "Body", "Arms", "Legs", "Fingernails", "Toenails"):
    nt = bpy.data.materials[mn].node_tree
    p = [n for n in nt.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled"][0]
    l = p.inputs["Base Color"].links[0]
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 0.0
    nt.links.new(l.from_socket, mix.inputs[6]); nt.links.new(mix.outputs[2], p.inputs["Base Color"])
    tints.append(mix)
def set_skin(k):
    for m in tints:
        if SKIN[k] is None:
            m.inputs["Factor"].default_value = 0.0
        else:
            m.inputs["Factor"].default_value = 1.0; m.inputs[7].default_value = (*SKIN[k], 1.0)

hm = bpy.data.materials["Lyra_Rosa_PunteBionde"]
ramps = [n for n in hm.node_tree.nodes if n.bl_idname == "ShaderNodeValToRGB"]
def set_hair(k):
    for r in ramps:
        e = r.color_ramp.elements[0]; e.color = (*srgb(HAIR[k]), e.color[3])

try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 480, 600
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
face = head + Vector((0, -0.02, 0.06))
cd = bpy.data.cameras.new("PCam"); cd.lens = 70
cam = bpy.data.objects.new("PCam", cd); sc.collection.objects.link(cam); sc.camera = cam
a = math.radians(15)
cam.location = face + Vector((1.0 * math.sin(a), -1.0 * math.cos(a), -0.02))
cam.rotation_euler = (face - cam.location).to_track_quat("-Z", "Y").to_euler()

files = []
for name, s, h in LOOKS:
    set_skin(s); set_hair(h)
    sc.render.filepath = os.path.join(SCR, f"PC_{name}.png"); bpy.ops.render.render(write_still=True)
    files.append(sc.render.filepath); print("RENDER", name)

def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); w, hh0 = im.size
    a = np.empty(w * hh0 * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(hh0, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[hh0 - y1:hh0 - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
ref = load(os.path.join(FR, "video1_08.5s_E2_frontale_sorriso_sicuro.png"), (0, 0, 480, 600))
g = np.concatenate([ref] + [load(f) for f in files], axis=1)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "PC_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
