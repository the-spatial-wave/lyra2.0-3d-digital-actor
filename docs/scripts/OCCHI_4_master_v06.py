"""OCCHI 4 — MASTER v06: occhi e sopracciglia verso i video (scelte dell'utente 2026-11-23).

Parte dalla v05 (non la modifica) e salva blender/master/lyra2_MASTER_v06_occhi.blend con:
- pelle senza trucco/occhi stampati: blender/textures/lyra2_head_D_v06_occhi.jpg
  (testa e cavità orale; l'originale DAZ resta collegabile: immagine non rimossa);
- sopracciglia Card castano medio-scuro e un po' più sottili (nodo POWER sull'opacità);
- ciglia più lunghe: shape key LYRA_CigliaLunghe (morph DAZ Genesis 9 Eyelashes) a 0,6, bloccata;
- iride Genesis9_Eyes_Iris_13 (azzurro-grigio) al posto della 09;
- collezione Lyra2_Luci_Ritratto (key + fill + rim); la luce puntiforme originale resta ma
  non viene renderizzata; intensità del mondo dimezzata (valore originale salvato in una proprietà).
Render di verifica con i capelli in reports/lyra2/screens/V06_*.png.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v05_neutro.blend \
      --python docs/scripts/OCCHI_4_master_v06.py
"""
import bpy, os, gzip, json, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\master\lyra2_MASTER_v06_occhi.blend")
SCR = os.path.join(WS, r"reports\lyra2\screens")
TEX = os.path.join(WS, r"blender\textures\lyra2_head_D_v06_occhi.jpg")
IRIS13 = r"C:\Users\Public\Documents\My DAZ 3D Library\Runtime\Textures\DAZ\Characters\Genesis9\Base\Eyes\Split\Genesis9_Eyes_Iris_13.png"
LASH = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Genesis 9 Eyelashes\Morphs\Daz 3D\Base"
BROW_COL = (0.10, 0.055, 0.03)   # castano medio-scuro (lineare)
BROW_POW = 1.4                    # >1 = sopracciglia più sottili
LASH_VAL = 0.6
assert bpy.data.filepath.endswith("lyra2_MASTER_v05_neutro.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("v06 esiste già: non sovrascrivo")

RIG = bpy.data.objects["Genesis 9"]
sc = bpy.context.scene
log = {}

# Pelle
orig = bpy.data.images["lyra_v1_ft_g9f_Head_D_1001"]
new = bpy.data.images.load(TEX); new.colorspace_settings.name = orig.colorspace_settings.name
n_skin = 0
for m in bpy.data.materials:
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.bl_idname == "ShaderNodeTexImage" and n.image == orig:
                n.image = new; n_skin += 1
orig.use_fake_user = True   # l'originale resta nel file, per tornare indietro
log["nodi_pelle"] = n_skin

# Sopracciglia
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
    nt = bpy.data.materials[mn].node_tree
    nt.nodes["Mix"].inputs["A"].default_value = (*BROW_COL, 1.0)
    cut = [n for n in nt.nodes if n.bl_idname == "ShaderNodeTexImage" and n.image and n.image.name.startswith("OpacityCutout")][0]
    link = [l for l in nt.links if l.from_node == cut][0]
    pw = nt.nodes.new("ShaderNodeMath"); pw.name = pw.label = "LYRA_Sopracciglia_Spessore"
    pw.operation = "POWER"; pw.inputs[1].default_value = BROW_POW
    nt.links.new(cut.outputs["Color"], pw.inputs[0]); nt.links.new(pw.outputs[0], link.to_socket)
log["sopracciglia"] = {"colore": BROW_COL, "power": BROW_POW}

# Ciglia
lash = bpy.data.objects["Genesis 9 Eyelashes Mesh"]; NL = len(lash.data.vertices)
def dsf(name):
    raw = open(os.path.join(LASH, name), "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    d = np.zeros((NL, 3), np.float32)
    for i, x, y, z in json.loads(raw)["modifier_library"][0]["morph"]["deltas"]["values"]:
        assert int(i) < NL
        d[int(i)] = (x, -z, y)
    return d * 0.01
dl = dsf("head_bs_EyelashesLengthUniformUpper.dsf") + 0.6 * dsf("head_bs_EyelashesLengthUniformLower.dsf")
b = np.empty(NL * 3, np.float32); lash.data.shape_keys.key_blocks[0].data.foreach_get("co", b)
kb = lash.shape_key_add(name="LYRA_CigliaLunghe", from_mix=False)
kb.data.foreach_set("co", (b.reshape(-1, 3) + dl).ravel())
kb.value = LASH_VAL
if hasattr(kb, "lock_shape"): kb.lock_shape = True
log["ciglia_max_mm"] = round(float(np.linalg.norm(dl, axis=1).max()) * LASH_VAL * 1000, 2)

# Iride
i13 = bpy.data.images.load(IRIS13)
n_iris = 0
for ng in bpy.data.node_groups:
    for n in ng.nodes:
        if n.bl_idname == "ShaderNodeTexImage" and n.image and n.image.name == "Genesis9_Eyes_Iris_09":
            i13.colorspace_settings.name = n.image.colorspace_settings.name
            n.image = i13; n_iris += 1
log["nodi_iride"] = n_iris

# Luci da ritratto
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
face = head + Vector((0, -0.02, 0.075))
col = bpy.data.collections.new("Lyra2_Luci_Ritratto"); sc.collection.children.link(col)
for name, off, power, size, c in (("Lyra_Key", (-0.55, -0.9, 0.45), 70, 0.9, (1.0, 0.96, 0.92)),
                                  ("Lyra_Fill", (0.7, -0.8, 0.05), 25, 1.2, (0.92, 0.96, 1.0)),
                                  ("Lyra_Rim", (0.4, 0.8, 0.5), 35, 0.5, (1.0, 0.85, 0.9))):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = power; ld.size = size; ld.color = c
    lo = bpy.data.objects.new(name, ld); col.objects.link(lo)
    lo.location = face + Vector(off)
    lo.rotation_euler = (face - lo.location).to_track_quat("-Z", "Y").to_euler()
for o in bpy.data.objects:
    if o.type == "LIGHT" and o.name not in col.objects:
        o.hide_render = True
bg = [n for n in sc.world.node_tree.nodes if n.bl_idname == "ShaderNodeBackground"]
if bg:
    sc.world["lyra_strength_originale"] = bg[0].inputs["Strength"].default_value
    bg[0].inputs["Strength"].default_value *= 0.5

bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
print("SALVATO", OUT)

# Render di verifica (con capelli), non salvati nel file
prev = (sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath, sc.camera)
cd = bpy.data.cameras.new("V06Cam"); cam = bpy.data.objects.new("V06Cam", cd)
sc.collection.objects.link(cam); sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y = 600, 750
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
for ang, tag, dist, lens, tgt in ((0, "fronte", 0.9, 85, face), (35, "tre_quarti", 0.9, 85, face),
                                  (0, "primo_piano", 0.5, 100, face + Vector((0, 0, 0.03)))):
    a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(SCR, f"V06_{tag}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDER", tag)
with open(os.path.join(WS, r"reports\lyra2\V06_occhi.json"), "w", encoding="utf-8") as f:
    json.dump(log, f, indent=1)
print(json.dumps(log))
