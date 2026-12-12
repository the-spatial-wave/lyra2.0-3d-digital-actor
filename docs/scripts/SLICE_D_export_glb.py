"""SLICE fase D — export GLB (desktop, non compresso) + reimport di controllo.

Uso:
  blender.exe -b blender/realtime/lyra2_REALTIME_v00e_slice_occhi.blend \
      --python docs/scripts/SLICE_D_export_glb.py
"""
import bpy, os, json, time

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
# Ingresso e uscita: default = ultima slice documentata; sovrascrivibili via variabili d'ambiente
SLICE_IN = os.environ.get("SLICE_IN", "lyra2_REALTIME_v00e_slice_occhi.blend")
SLICE_GLB = os.environ.get("SLICE_GLB", "lyra2_desktop_v00b_slice.glb")
GLB = os.path.join(WS, r"exports\glb\desktop", SLICE_GLB)
assert bpy.data.filepath.endswith(SLICE_IN), bpy.data.filepath
if os.path.exists(GLB):
    raise SystemExit("GLB già esistente: non sovrascrivo")

EXCLUDE = {"Genesis 9 Tear Mesh"}  # velo lacrimale trasparente: escluso dalla slice
rig = bpy.data.objects["Genesis 9"]
for o in bpy.context.view_layer.objects:
    o.select_set(False)
sel = [rig] + [o for o in bpy.data.objects if o.type == "MESH" and o.name not in EXCLUDE]
for o in sel:
    o.hide_set(False)
    o.select_set(True)
bpy.context.view_layer.objects.active = rig

wanted = dict(
    filepath=GLB, export_format="GLB", use_selection=True,
    export_skins=True, export_influence_nb=4, export_all_influences=False,
    export_def_bones=True, export_morph=True, export_morph_normal=False,
    export_animations=False, export_apply=False, export_yup=True,
    export_texcoord=True, export_normals=True, export_tangents=False,
    export_image_format="AUTO", export_cameras=False, export_lights=False,
)
# SLICE_POSE=1: esporta la posa corrente dello scheletro come trasformazioni dei nodi (es. piedi in posa da tacco
# e personaggio rialzato, SHOES_1_decollete.py); le matrici di bind restano quelle della posa di riposo
if os.environ.get("SLICE_POSE", "0") == "1":
    wanted["export_rest_position_armature"] = False
# SLICE_ALL_BONES=1 (L8 M3.0, v33): esporta anche le ossa senza deformazione (hip, thigh, upperarm, forearm, (drv)…)
# → gerarchia identica al rig Genesis 9. Pesi/morph/materiali invariati (quelle ossa hanno peso 0).
# Senza la variabile il comportamento resta quello di sempre (solo ossa di deformazione, gerarchia appiattita).
if os.environ.get("SLICE_ALL_BONES", "0") == "1":
    wanted["export_def_bones"] = False
print("OSSA: solo deformazione =", wanted["export_def_bones"])
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
args = {k: v for k, v in wanted.items() if k in props}
print("OPZIONI IGNORATE (non esistono in questa versione):", [k for k in wanted if k not in props])
t = time.time()
bpy.ops.export_scene.gltf(**args)
print("EXPORT", round(time.time() - t, 1), "s", os.path.getsize(GLB), "B")

# Reimport in una scena vuota
bpy.ops.wm.read_homefile(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
rep = {"glb_bytes": os.path.getsize(GLB), "objects": []}
for o in bpy.data.objects:
    e = {"name": o.name, "type": o.type}
    if o.type == "MESH":
        e["tris"] = sum(len(p.vertices) - 2 for p in o.data.polygons)
        e["materials"] = len(o.material_slots)
        sk = o.data.shape_keys
        e["shape_keys"] = [k.name for k in sk.key_blocks[1:]] if sk else []
        e["armature_mod"] = any(m.type == "ARMATURE" for m in o.modifiers)
    if o.type == "ARMATURE":
        e["bones"] = len(o.data.bones)
    rep["objects"].append(e)
rep["dimensions_m"] = [round(max(o.dimensions[i] for o in bpy.data.objects if o.type == "MESH"), 3) for i in range(3)]
with open(os.path.join(WS, r"reports\lyra2", "slice_D_reimport_" + SLICE_GLB.replace(".glb", ".json")), "w", encoding="utf-8") as f:
    json.dump(rep, f, indent=1)
print(json.dumps(rep, indent=1))
