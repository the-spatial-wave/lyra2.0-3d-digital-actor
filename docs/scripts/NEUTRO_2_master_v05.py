"""NEUTRO fase 3 — MASTER v05: shape key correttiva LYRA_NeutralFix (variante C,
scelta dall'utente il 2026-11-23: −0,50 × facs_ctrl_MouthSmile) sempre attiva.

- Delta reale (ossa facciali + shape keys) valutato senza Subdivision.
- Shape key senza driver, valore 1, bloccata. FACS e JCM intatti.
- Salva anche i delta in blender/master/lyra2_neutralfix_C.npz (per la pipeline REALTIME).
- La v04 non viene toccata.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v04.blend \
      --python docs/scripts/NEUTRO_2_master_v05.py
"""
import bpy, os, json, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\master\lyra2_MASTER_v05_neutro.blend")
NPZ = os.path.join(WS, r"blender\master\lyra2_neutralfix_C.npz")
SCR = os.path.join(WS, r"reports\lyra2\screens")
FIX = {"facs_ctrl_MouthSmile": -0.50}   # variante C
KEY = "LYRA_NeutralFix"
assert bpy.data.filepath.endswith("lyra2_MASTER_v04.blend"), bpy.data.filepath
for p in (OUT, NPZ):
    if os.path.exists(p):
        raise SystemExit(f"Esiste già: {p}")

RIG = bpy.data.objects["Genesis 9"]
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == RIG]
hair = [o for o in bpy.data.objects if o.type == "CURVES"]
for o in hair:
    o.hide_viewport = True   # solo per velocità di valutazione; ripristinato prima del salvataggio

subs = {}
for o in meshes:
    for m in o.modifiers:
        if m.type == "SUBSURF":
            subs[(o.name, m.name)] = m.show_viewport
            m.show_viewport = False

def refresh():
    RIG.update_tag(); bpy.context.view_layer.update()
def coords(o):
    dg = bpy.context.evaluated_depsgraph_get()
    oe = o.evaluated_get(dg); me = oe.to_mesh()
    a = np.empty(len(me.vertices) * 3, dtype=np.float32); me.vertices.foreach_get("co", a)
    oe.to_mesh_clear(); return a.reshape(-1, 3)

base = {k: RIG[k] for k in FIX}
refresh()
neutral = {o.name: coords(o) for o in meshes}
# delta di +1 sorriso, poi scalato (le FACS di G9 sono lineari sul singolo controllo)
for k in FIX: RIG[k] = 1.0
refresh()
smile = {o.name: coords(o) - neutral[o.name] for o in meshes}
for k in FIX: RIG[k] = base[k]
refresh()

fix = {n: -0.50 * d for n, d in smile.items()}
saved = {}
for o in meshes:
    d = fix[o.name]
    if np.abs(d).max() < 1e-5:
        continue
    if not o.data.shape_keys:
        o.shape_key_add(name="Basis", from_mix=False)
    kb0 = o.data.shape_keys.key_blocks[0]
    b = np.empty(len(o.data.vertices) * 3, dtype=np.float32); kb0.data.foreach_get("co", b)
    kb = o.data.shape_keys.key_blocks.get(KEY) or o.shape_key_add(name=KEY, from_mix=False)
    kb.slider_min, kb.slider_max = 0.0, 1.0
    kb.data.foreach_set("co", (b.reshape(-1, 3) + d).ravel())
    kb.value = 1.0
    if hasattr(kb, "lock_shape"):
        kb.lock_shape = True
    saved[o.name] = d
refresh()

# Verifica: nuovo neutro = vecchio neutro + correzione
check = {n: round(float(np.abs(coords(bpy.data.objects[n]) - (neutral[n] + d)).max()) * 1000, 4)
         for n, d in saved.items()}
np.savez_compressed(NPZ, **{n.replace(" ", "_"): d for n, d in saved.items()})

# Render di controllo (Workbench) con la correzione attiva: neutro fronte/3-4, Smile, JawOpen
for (on, mn), v in subs.items():
    bpy.data.objects[on].modifiers[mn].show_viewport = v
sc = bpy.context.scene
nb = neutral["Genesis 9 Mesh"]
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
target = head + Vector((0, -0.02, 0.06))
cd = bpy.data.cameras.new("V05Cam"); cd.lens = 100
cam = bpy.data.objects.new("V05Cam", cd); sc.collection.objects.link(cam); sc.camera = cam
prev = (sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath)
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "TEXTURE"
sc.render.resolution_x, sc.render.resolution_y = 480, 560
def shot(name, ang, props=None):
    a = math.radians(ang)
    cam.location = target + Vector((0.62 * math.sin(a), -0.62 * math.cos(a), 0))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    old = {k: RIG[k] for k in (props or {})}
    for k, v in (props or {}).items(): RIG[k] = v
    refresh()
    sc.render.filepath = os.path.join(SCR, f"V05_{name}.png")
    bpy.ops.render.render(write_still=True)
    for k, v in old.items(): RIG[k] = v
    refresh()
shot("neutro_front", 0); shot("neutro_34", 35)
shot("smile", 0, {"facs_ctrl_MouthSmile": 1.0}); shot("jaw", 0, {"facs_bs_JawOpen": 0.6})

# Ripristino impostazioni della scena e salvataggio come nuova versione
bpy.data.objects.remove(cam); bpy.data.cameras.remove(cd)
sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = prev
for o in hair:
    o.hide_viewport = False
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
rep = {"variante": "C", "fix": FIX, "mesh_corrette": {n: round(float(np.abs(d).max()) * 1000, 2) for n, d in saved.items()},
       "verifica_scarto_mm": check}
with open(os.path.join(WS, r"reports\lyra2\NEUTRO_v05.json"), "w", encoding="utf-8") as f:
    json.dump(rep, f, indent=1)
print("SALVATO", OUT); print(json.dumps(rep, indent=1))
