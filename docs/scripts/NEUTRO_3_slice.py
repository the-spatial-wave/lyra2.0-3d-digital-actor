"""NEUTRO fase 4 — porta la correzione del neutro (variante C) nella slice realtime.

Somma il delta salvato in lyra2_neutralfix_C.npz a Basis e a TUTTE le shape keys
(così le forme cotte restano invariate rispetto al nuovo neutro), poi salva una
nuova versione ed esporta il GLB v00c.

Uso:
  blender.exe -b blender/realtime/lyra2_REALTIME_v00e_slice_occhi.blend \
      --python docs/scripts/NEUTRO_3_slice.py
"""
import bpy, os, sys, runpy
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
NPZ = os.path.join(WS, r"blender\master\lyra2_neutralfix_C.npz")
OUT = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v00f_slice_neutro.blend")
assert bpy.data.filepath.endswith("lyra2_REALTIME_v00e_slice_occhi.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("Output già esistente: non sovrascrivo")

fix = np.load(NPZ)
for key in fix.files:
    o = bpy.data.objects[key.replace("_", " ")]
    d = fix[key]
    assert len(o.data.vertices) == len(d), o.name
    for kb in o.data.shape_keys.key_blocks:
        a = np.empty(len(d) * 3, dtype=np.float32)
        kb.data.foreach_get("co", a)
        kb.data.foreach_set("co", (a.reshape(-1, 3) + d).ravel())
    # anche la mesh base (coordinate dei vertici) = Basis
    a = np.empty(len(d) * 3, dtype=np.float32)
    o.data.vertices.foreach_get("co", a)
    o.data.vertices.foreach_set("co", (a.reshape(-1, 3) + d).ravel())
    o.data.update()
    print("CORRETTA", o.name, round(float(np.abs(d).max()) * 1000, 2), "mm")

bpy.ops.wm.save_as_mainfile(filepath=OUT)  # da qui il file aperto è la v00f
print("SALVATO", OUT)

os.environ["SLICE_IN"] = "lyra2_REALTIME_v00f_slice_neutro.blend"
os.environ["SLICE_GLB"] = "lyra2_desktop_v00c_slice.glb"
runpy.run_path(os.path.join(WS, r"docs\scripts\SLICE_D_export_glb.py"))
