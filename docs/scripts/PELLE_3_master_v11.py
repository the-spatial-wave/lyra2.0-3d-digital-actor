"""PELLE 3 — MASTER v11: tono della pelle "dorata chiara" (scelta dell'utente dopo la prova sul Quest).
Dalla v10 (non modificata): LYRA_Pelle_Tono = 0,97 / 0,92 / 0,84 su tutti i materiali della pelle.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v10_colore_capelli.blend \
      --python docs/scripts/PELLE_3_master_v11.py
"""
import bpy, os
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\master\lyra2_MASTER_v11_pelle.blend")
TONE = (0.97, 0.92, 0.84)
assert bpy.data.filepath.endswith("lyra2_MASTER_v10_colore_capelli.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("v11 esiste già: non sovrascrivo")
for m in ("Head", "Body", "Arms", "Legs", "Fingernails", "Toenails"):
    n = bpy.data.materials[m].node_tree.nodes["LYRA_Pelle_Tono"]
    n.inputs["Factor"].default_value = 1.0
    n.inputs[7].default_value = (*TONE, 1.0)
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("SALVATO", OUT)
