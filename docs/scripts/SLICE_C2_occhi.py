"""SLICE fase C2 — correzione texture occhi: l'iride (immagine 2:1) occupa la
metà superiore delle UV, sopra la sclera. Prima era stirata su tutto il quadrato.

Uso:
  blender.exe -b blender/realtime/lyra2_REALTIME_v00d_slice_materiali.blend \
      --python docs/scripts/SLICE_C2_occhi.py
"""
import bpy, os
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v00e_slice_occhi.blend")
TEXF = os.path.join(WS, r"exports\glb\textures_slice\eyes_d_v2.jpg")
assert bpy.data.filepath.endswith("lyra2_REALTIME_v00d_slice_materiali.blend")
for p in (OUT, TEXF):
    if os.path.exists(p):
        raise SystemExit(f"Esiste già: {p}")

def load(path, w, h):
    im = bpy.data.images.load(path, check_existing=False)
    im.scale(w, h)
    a = np.empty(w * h * 4, dtype=np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)

# Percorsi originali (le immagini sono state rimosse dal file in fase C: le ricarico dalla v02)
with bpy.data.libraries.load(os.path.join(WS, r"blender\master\lyra2_MASTER_v02.blend")) as (src, dst):
    dst.images = ["genesis9_eyes_sclera_01", "Genesis9_Eyes_Iris_09"]
paths = {i.name: bpy.path.abspath(i.filepath, library=i.library) for i in dst.images}
for i in dst.images:
    bpy.data.images.remove(i)
print(paths)

S = 1024
scl = load(paths["genesis9_eyes_sclera_01"], S, S)
iri = load(paths["Genesis9_Eyes_Iris_09"], S, S // 2)
eye = scl.copy()
top = eye[S // 2:]                      # righe Blender: dal basso verso l'alto -> metà superiore
a = iri[..., 3:4]
top[..., :3] = top[..., :3] * (1 - a) + iri[..., :3] * a
eye[..., 3] = 1

im = bpy.data.images.new("eyes_d_v2.jpg", S, S, alpha=True)
im.pixels.foreach_set(eye.ravel())
im.filepath_raw = TEXF; im.file_format = "JPEG"; im.save()
im.source = "FILE"; im.filepath = TEXF; im.reload()

mat = bpy.data.materials["Eye Left"]
for n in mat.node_tree.nodes:
    if n.bl_idname == "ShaderNodeTexImage":
        n.image = im
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("SALVATO", OUT)
