"""PELLE e CAPELLI 2 — MASTER v08 (scelta dell'utente 2026-11-23: pelle abbronzata + capelli corallo).

Parte dalla v07 (non la modifica) e salva blender/master/lyra2_MASTER_v08_pelle_capelli.blend:
- pelle: nodo LYRA_Pelle_Tono (Mix MULTIPLY, colore lineare 0,88/0,74/0,58) dopo il colore base
  in Head, Body, Arms, Legs, Fingernails, Toenails — si spegne con Factor = 0;
- capelli: radice della rampa del materiale Lyra_Rosa_PunteBionde (copia nel file di lavoro)
  da CE8492 a F08A6C (corallo); punte F2D8B9 invariate. Valore originale salvato nella
  proprietà del materiale "lyra_radice_originale". L'asset in Documents\\Lyra_Assets non si tocca.
Render di verifica con confronto al video.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v07_trucco.blend \
      --python docs/scripts/PELLE_CAPELLI_2_master_v08.py
"""
import bpy, os, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\master\lyra2_MASTER_v08_pelle_capelli.blend")
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
SKIN_TINT = (0.88, 0.74, 0.58)
HAIR_ROOT = "F08A6C"
assert bpy.data.filepath.endswith("lyra2_MASTER_v07_trucco.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("v08 esiste già: non sovrascrivo")

def srgb(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

for mn in ("Head", "Body", "Arms", "Legs", "Fingernails", "Toenails"):
    nt = bpy.data.materials[mn].node_tree
    p = [n for n in nt.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled"][0]
    l = p.inputs["Base Color"].links[0]
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
    mix.name = mix.label = "LYRA_Pelle_Tono"
    mix.location = p.location + Vector((-250, 150))
    mix.inputs["Factor"].default_value = 1.0; mix.inputs[7].default_value = (*SKIN_TINT, 1.0)
    nt.links.new(l.from_socket, mix.inputs[6]); nt.links.new(mix.outputs[2], p.inputs["Base Color"])

hm = bpy.data.materials["Lyra_Rosa_PunteBionde"]
for r in [n for n in hm.node_tree.nodes if n.bl_idname == "ShaderNodeValToRGB"]:
    e = r.color_ramp.elements[0]
    hm["lyra_radice_originale"] = list(e.color)
    e.color = (*srgb(HAIR_ROOT), e.color[3])

bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("SALVATO", OUT)

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 600, 750
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
face = head + Vector((0, -0.02, 0.06))
cd = bpy.data.cameras.new("V08Cam"); cam = bpy.data.objects.new("V08Cam", cd)
sc.collection.objects.link(cam); sc.camera = cam
shots = {}
for ang, tag, dist, lens, tgt in ((0, "fronte", 1.0, 70, face), (35, "tre_quarti", 1.0, 70, face),
                                  (0, "busto", 2.0, 50, face + Vector((0, 0, -0.25)))):
    a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = shots[tag] = os.path.join(SCR, f"V08_{tag}.png")
    bpy.ops.render.render(write_still=True); print("RENDER", tag)

def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
g = np.concatenate([load(os.path.join(FR, "video1_08.5s_E2_frontale_sorriso_sicuro.png"), (0, 0, 480, 600)),
                    load(shots["fronte"]), load(shots["tre_quarti"]), load(shots["busto"])], axis=1)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "V08_confronto_video.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
