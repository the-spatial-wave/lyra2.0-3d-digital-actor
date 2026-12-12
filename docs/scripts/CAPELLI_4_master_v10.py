"""CAPELLI 4 — MASTER v10: colore "corallo-pesca, biondo solo sulle punte" (scelta dell'utente 2026-11-23).

Parte dalla v09 (non la modifica) e salva blender/master/lyra2_MASTER_v10_colore_capelli.blend.
Rampa (0 = radice, 1 = punta): corallo-pesca quasi fino in fondo, schiarimento caldo solo
nell'ultimo 15 %; la dissolvenza in trasparenza della punta estrema resta come nell'asset.
La rampa precedente è salvata nella proprietà del materiale "lyra_rampa_v09".
Render di verifica di fronte e di spalle accanto al video 5.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v09_fronte.blend \
      --python docs/scripts/CAPELLI_4_master_v10.py
"""
import bpy, os, math, json
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\master\lyra2_MASTER_v10_colore_capelli.blend")
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
RAMP = [(0.0, "EE8C70"), (0.60, "F09C86"), (0.85, "F2B596"), (0.97, "F3D0AE")]
assert bpy.data.filepath.endswith("lyra2_MASTER_v09_fronte.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("v10 esiste già: non sovrascrivo")

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
hm = bpy.data.materials["Lyra_Rosa_PunteBionde"]
ramps = [n for n in hm.node_tree.nodes if n.bl_idname == "ShaderNodeValToRGB"]
hm["lyra_rampa_v09"] = json.dumps([[e.position, list(e.color)] for e in ramps[0].color_ramp.elements])
stops = [(p, (*lin(h), 1.0)) for p, h in RAMP] + [(1.0, (*lin(RAMP[-1][1]), 0.0))]
for r in ramps:
    els = r.color_ramp.elements
    while len(els) > 1: els.remove(els[-1])
    els[0].position, els[0].color = stops[0]
    for p, c in stops[1:]:
        e = els.new(p); e.color = c
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("SALVATO", OUT)

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 420, 600
cd = bpy.data.cameras.new("C10"); cam = bpy.data.objects.new("C10", cd)
sc.collection.objects.link(cam); sc.camera = cam
ld = bpy.data.lights.new("TmpBack", "AREA"); ld.energy = 80; ld.size = 1.0
lb = bpy.data.objects.new("TmpBack", ld); sc.collection.objects.link(lb)
lb.location = head + Vector((0, 1.4, 0.6)); lb.rotation_euler = (head - lb.location).to_track_quat("-Z", "Y").to_euler()
def shot(path, ang, tgt, dist, lens):
    a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True); return path
f_f = shot(os.path.join(SCR, "V10_fronte.png"), 0, head + Vector((0, 0, -0.03)), 1.05, 55)
f_t = shot(os.path.join(SCR, "V10_tre_quarti.png"), 35, head + Vector((0, 0, -0.03)), 1.05, 55)
f_s = shot(os.path.join(SCR, "V10_spalle.png"), 180, head + Vector((0, 0, -0.2)), 1.6, 50)
def load(p, crop=None, size=(420, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
g = np.concatenate([load(os.path.join(FR, "video5_09.6s.png"), (0, 0, 480, 690)), load(f_f), load(f_t),
                    load(os.path.join(FR, "video5_05.4s.png"), (90, 60, 390, 490)), load(f_s)], axis=1)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "V10_confronto_video.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
