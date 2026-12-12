"""CAPELLI 1 — prove di colore "rosa con punte bionde sfumate" (riferimento: video 4, di spalle).
Riscrive la rampa (lungo la ciocca: 0 = radice, 1 = punta) solo in memoria; v08 non salvata.
L'ultimo tratto (0,97 -> 1) mantiene la dissolvenza in trasparenza delle punte già presente.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v08_pelle_capelli.blend \
      --python docs/scripts/CAPELLI_1_colore_prove.py
"""
import bpy, os, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
assert bpy.data.filepath.endswith("lyra2_MASTER_v08_pelle_capelli.blend"), bpy.data.filepath

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

RAMPS = {  # (posizione, colore sRGB) — alfa 1 ovunque tranne la punta estrema
    "0_attuale_v08": None,
    "1_rosa_oro":    [(0.0, "C47A78"), (0.35, "E59A9A"), (0.70, "EEC3A8"), (0.95, "F3DDB8")],
    "2_rosa":        [(0.0, "C8707E"), (0.40, "E691A0"), (0.75, "F0C9B0"), (0.95, "F5E0BE")],
    "3_corallo_rosa":[(0.0, "E0807A"), (0.40, "EC9A92"), (0.75, "F2C8AA"), (0.95, "F4DCB8")],
}
hm = bpy.data.materials["Lyra_Rosa_PunteBionde"]
ramps = [n for n in hm.node_tree.nodes if n.bl_idname == "ShaderNodeValToRGB"]
orig = [[(e.position, tuple(e.color)) for e in r.color_ramp.elements] for r in ramps]
print("rampa v08:", orig[0])

def set_ramp(key):
    for r, o in zip(ramps, orig):
        els = r.color_ramp.elements
        while len(els) > 1:
            els.remove(els[-1])
        stops = o if RAMPS[key] is None else \
            [(p, (*lin(h), 1.0)) for p, h in RAMPS[key]] + [(1.0, (*lin(RAMPS[key][-1][1]), 0.0))]
        els[0].position, els[0].color = stops[0]
        for p, c in stops[1:]:
            e = els.new(p); e.color = c

sc = bpy.context.scene
RIG = bpy.data.objects["Genesis 9"]
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 420, 600
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
cd = bpy.data.cameras.new("HCam"); cam = bpy.data.objects.new("HCam", cd)
sc.collection.objects.link(cam); sc.camera = cam
# controluce da dietro per la vista di spalle (come nel video)
ld = bpy.data.lights.new("TmpBack", "AREA"); ld.energy = 80; ld.size = 1.0
lb = bpy.data.objects.new("TmpBack", ld); sc.collection.objects.link(lb)
lb.location = head + Vector((0, 1.4, 0.6)); lb.rotation_euler = (head - lb.location).to_track_quat("-Z", "Y").to_euler()
def shot(path, ang, tgt, dist, lens):
    a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
files = {}
for k in RAMPS:
    set_ramp(k)
    files[(k, "s")] = os.path.join(SCR, f"CAP_{k}_spalle.png"); shot(files[(k, "s")], 180, head + Vector((0, 0, -0.2)), 1.6, 50)
    files[(k, "f")] = os.path.join(SCR, f"CAP_{k}_fronte.png"); shot(files[(k, "f")], 0, head + Vector((0, 0, -0.1)), 1.4, 50)
    print("RENDER", k)

def load(p, crop=None, size=(420, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
K = list(RAMPS)
row_s = np.concatenate([load(files[(k, "s")]) for k in K], axis=1)
row_f = np.concatenate([load(files[(k, "f")]) for k in K], axis=1)
g = np.concatenate([row_f, row_s], axis=0)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "CAP_colore_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
