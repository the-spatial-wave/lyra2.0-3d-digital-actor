"""ANIM 1 (L8, sperimentale) — retargeting di una clip Mixamo (FBX senza skin) sullo scheletro Genesis 9 di Lyra
ed export di un GLB con SOLA animazione (nessuna mesh), da applicare nel viewer alla v33 per nome d'osso.

Metodo: per ogni osso mappato, la rotazione in spazio mondo della sorgente RELATIVA AL SUO PRIMO FOTOGRAMMA
viene applicata alla posa base dell'osso di Lyra (indipendente da T-pose/A-pose e dagli assi delle ossa).
Esclusi: anche (traslazione e rotazione), gambe, piedi, dita. Il file .blend NON viene salvato.

Uso:
  blender.exe -b --enable-autoexec blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend \
      --python docs/scripts/ANIM_1_mixamo_retarget.py
Variabili: ANIM_FBX (default references/animation/Idle.fbx), ANIM_OUT (default exports/glb/anim/lyra2_anim_idle_mixamo_v01.glb)
"""
import bpy, os
from mathutils import Matrix

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
FBX = os.path.join(WS, os.environ.get("ANIM_FBX", r"references\animation\Idle.fbx"))
OUT = os.path.join(WS, os.environ.get("ANIM_OUT", r"exports\glb\anim\lyra2_anim_idle_mixamo_v01.glb"))
assert bpy.data.filepath.endswith("lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend"), bpy.data.filepath
assert not os.path.exists(OUT), "file già esistente: non sovrascrivo " + OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)

# Mixamo → Genesis 9 (ordine: genitori prima dei figli). Collo e testa esportati ma il viewer li lascia a alive.js.
MAP = [("Spine", "spine1"), ("Spine1", "spine2"), ("Spine2", "spine3"), ("Neck", "neck1"), ("Head", "head"),
       ("LeftShoulder", "l_shoulder"), ("LeftArm", "l_upperarm"), ("LeftForeArm", "l_forearm"), ("LeftHand", "l_hand"),
       ("RightShoulder", "r_shoulder"), ("RightArm", "r_upperarm"), ("RightForeArm", "r_forearm"), ("RightHand", "r_hand")]

rig = bpy.data.objects["Genesis 9"]; A = rig.matrix_world
before = set(bpy.data.objects)
bpy.ops.import_scene.fbx(filepath=FBX)
src = [o for o in bpy.data.objects if o not in before and o.type == "ARMATURE"][0]
pre = next(b.name for b in src.data.bones if b.name.endswith("Hips")).replace("Hips", "")
act = src.animation_data.action
f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
sc = bpy.context.scene; vl = bpy.context.view_layer
sc.render.fps = 30; sc.frame_start, sc.frame_end = f0, f1

wq = lambda arm, pb: (arm.matrix_world @ pb.matrix).to_3x3().normalized().to_quaternion()
sc.frame_set(f0)
src_q0 = {s: wq(src, src.pose.bones[pre + s]) for s, _ in MAP}
base_q = {t: wq(rig, rig.pose.bones[t]) for _, t in MAP}          # posa base di Lyra (quella del file v75)
for _, t in MAP: rig.pose.bones[t].rotation_mode = "QUATERNION"
Ai = A.inverted().to_3x3().to_quaternion()
for f in range(f0, f1 + 1):
    sc.frame_set(f)
    for s, t in MAP:
        d = wq(src, src.pose.bones[pre + s]) @ src_q0[s].inverted()   # variazione in spazio mondo dal 1° fotogramma
        target = d @ base_q[t]
        pb = rig.pose.bones[t]
        m = (Ai @ target).to_matrix().to_4x4(); m.translation = pb.matrix.translation
        pb.matrix = m; vl.update()
        pb.keyframe_insert("rotation_quaternion", frame=f)
print("KEYFRAME", f1 - f0 + 1, "fotogrammi ×", len(MAP), "ossa")

bpy.data.objects.remove(src); bpy.data.actions.remove(act)   # solo la clip di Lyra nel GLB
for o in bpy.context.view_layer.objects: o.select_set(False)
rig.select_set(True); vl.objects.active = rig
wanted = dict(filepath=OUT, export_format="GLB", use_selection=True, export_animations=True, export_def_bones=False,
              export_skins=False, export_morph=False, export_materials="NONE", export_yup=True,
              export_force_sampling=True, export_frame_range=True, export_cameras=False, export_lights=False)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
bpy.ops.export_scene.gltf(**{k: v for k, v in wanted.items() if k in props})
print("ESPORTATO", OUT, os.path.getsize(OUT), "B")
