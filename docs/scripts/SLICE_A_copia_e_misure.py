"""SLICE fase A — apre la v02 (già caricata da riga di comando), salva la copia
di lavoro e stampa le misure "prima". Non salva mai sopra la v02.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v02.blend \
      --python docs/scripts/SLICE_A_copia_e_misure.py
"""
import bpy, os, json

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v00_slice.blend")

assert bpy.data.filepath.endswith("lyra2_MASTER_v02.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("La copia esiste già: non la sovrascrivo")
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("COPIA SALVATA", OUT)

dg = bpy.context.evaluated_depsgraph_get()
rep = {"objects": [], "images": []}
for o in bpy.data.objects:
    e = {"name": o.name, "type": o.type,
         "parent": o.parent.name if o.parent else None,
         "hide_render": o.hide_render, "hide_viewport": o.hide_get() if o.name in bpy.context.view_layer.objects else None}
    if o.type == "MESH":
        me = o.data
        e["verts"] = len(me.vertices)
        e["tris"] = sum(len(p.vertices) - 2 for p in me.polygons)
        e["materials"] = [s.material.name if s.material else None for s in o.material_slots]
        e["modifiers"] = [(m.type, m.name, getattr(m, "levels", None), getattr(m, "render_levels", None)) for m in o.modifiers]
        sk = me.shape_keys
        e["shape_keys"] = len(sk.key_blocks) if sk else 0
        e["sk_drivers"] = len(sk.animation_data.drivers) if sk and sk.animation_data else 0
        if sk:
            e["sk_sample"] = [k.name for k in sk.key_blocks][:400]
        e["vgroups"] = len(o.vertex_groups)
    if o.type == "ARMATURE":
        e["bones"] = len(o.data.bones)
        e["deform_bones"] = sum(b.use_deform for b in o.data.bones)
        e["props"] = len(o.keys())
        e["drivers"] = len(o.animation_data.drivers) if o.animation_data else 0
        e["facs_props"] = sorted(k for k in o.keys() if k.startswith("facs_"))
    rep["objects"].append(e)
for im in bpy.data.images:
    rep["images"].append({"name": im.name, "size": list(im.size), "src": im.source})

p = os.path.join(WS, r"reports\lyra2\slice_A_misure_prima.json")
with open(p, "w", encoding="utf-8") as f:
    json.dump(rep, f, indent=1, ensure_ascii=False)
print("REPORT", p)
