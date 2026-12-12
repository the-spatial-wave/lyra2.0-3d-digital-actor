"""SHOES 2 — render di controllo delle scarpe (Cycles): riferimento (vista destra della tavola turnaround),
corpo intero fronte / fianco, piedi da vicino di fianco e di tre quarti. File non salvato.

Uso:
  blender.exe -b <file realtime con scarpe> --python docs/scripts/SHOES_2_render.py -- <prefisso>
Uscita: reports/lyra2/screens/<prefisso>_scarpe.png
"""
import bpy, os, sys, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
TAG = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "SCARPE"
REF = os.path.join(WS, r"references\moodboard\lyra2_turnaround_sheet_v01.webp")
W, H = 420, 900
sc = bpy.context.scene
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = int(os.environ.get("SR_SPP", "48")); sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
# pavimento chiaro per vedere appoggio e ombra del tacco
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0)); fl = bpy.context.active_object
fm = bpy.data.materials.new("pavimento"); fm.use_nodes = True
[n for n in fm.node_tree.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled"][0].inputs["Base Color"].default_value = (0.45, 0.45, 0.45, 1)
fl.data.materials.append(fm)
cd = bpy.data.cameras.new("SR"); cam = bpy.data.objects.new("SR", cd); sc.collection.objects.link(cam); sc.camera = cam
# (nome, angolo, centro z, orto scale, rialzo camera) — angolo 0 = davanti (Lyra guarda -Y), 270 = fianco sinistro di Lyra
views = [("fronte", 0, 0.9, 2.0, 0), ("fianco", 270, 0.9, 2.0, 0), ("piede_fianco", 270, 0.1, 0.42, 0.15), ("piede_34", 320, 0.1, 0.42, 0.15),
         ("piede_alto", 335, 0.05, 0.5, 1.3)]
tiles = []
for name, ang, z, osc, dzc in views:
    a = math.radians(ang); tgt = Vector((0, 0, z)); cd.type = "ORTHO"; cd.ortho_scale = osc
    cam.location = tgt + Vector((4 * math.sin(a), -4 * math.cos(a), dzc))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    p = os.path.join(SCR, f"{TAG}_{name}.png"); sc.render.filepath = p
    bpy.ops.render.render(write_still=True); print("RENDER", name)
    im = bpy.data.images.load(p); w, h = im.size
    a_ = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a_); tiles.append(a_.reshape(h, w, 4)); bpy.data.images.remove(im)

def fit(a):
    h, w = a.shape[:2]; s = min(W / w, H / h); nw, nh = int(w * s), int(h * s)
    yi = (np.arange(nh) / s).astype(int).clip(0, h - 1); xi = (np.arange(nw) / s).astype(int).clip(0, w - 1)
    out = np.ones((H, W, 4), np.float32) * np.array([0.1, 0.1, 0.1, 1], np.float32)
    oy, ox = (H - nh) // 2, (W - nw) // 2; out[oy:oy + nh, ox:ox + nw] = a[yi][:, xi]; out[..., 3] = 1
    return out
if os.path.exists(REF):
    im = bpy.data.images.load(REF); w, h = im.size
    a_ = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a_); a_ = a_.reshape(h, w, 4)
    # vista "RIGHT" (riquadro in alto a destra; le righe dei pixel partono dal basso)
    r = a_[int(h * 0.555):int(h * 0.995), int(w * 0.68):int(w * 0.99)]
    tiles.insert(0, fit(r))
g = np.concatenate(tiles, 1); Hh, Ww = g.shape[:2]
im = bpy.data.images.new("sr", Ww, Hh); im.pixels.foreach_set(g.astype(np.float32).ravel())
out = os.path.join(SCR, f"{TAG}_scarpe.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
