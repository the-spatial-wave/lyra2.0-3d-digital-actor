"""L2.3 — Aggiunge le unità FACS principali (con i visemi vAA…vW) a un Genesis 9
già importato con Diffeomorphic DAZ Importer 5.3, senza rifare l'import.

Uso: in Blender, con il file MASTER aperto (rig "Genesis 9"), eseguire nel
Text Editor oppure via MCP. Tempo osservato il 2026-11-22: 3,9 s.
Risultato atteso: ~285 morph FACS sul corpo; Eyelashes 2, Eyes 1, Mouth 21, Tear 18.
"""
import bpy, time

RIG = "Genesis 9"

rig = bpy.data.objects[RIG]
if bpy.context.mode != 'OBJECT':
    bpy.ops.object.mode_set(mode='OBJECT')
for o in bpy.context.selected_objects:
    o.select_set(False)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig

t = time.time()
res = bpy.ops.daz.import_standard_morphs(
    useFacs=True, useFacsdetails=False, useJcms=False, useTransferFace=True)
print(res, round(time.time() - t, 1), "s")

# Verifica
facs = [k for k in rig.keys() if k.startswith("facs_")]
print("proprietà facs sul rig:", len(facs))
print("visemi:", sorted(k for k in facs if k.startswith("facs_ctrl_v")))
for name in ("JawOpen", "EyeBlinkLeft", "MouthSmileLeft"):
    print(name, any(name in k for k in facs))
