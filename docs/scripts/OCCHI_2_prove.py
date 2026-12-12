"""OCCHI 2 — prove su occhi e sopracciglia (copia di prova della v05):
- texture del viso corretta (blender/textures/lyra2_head_D_v06_occhi.jpg: niente alone);
- colore delle sopracciglia Card: da quasi nero a castano;
- ciglia più lunghe con i morph DAZ originali di Genesis 9 Eyelashes.
Render Cycles (capelli nascosti) affiancati al video. La v05 NON viene salvata.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v05_neutro.blend \
      --python docs/scripts/OCCHI_2_prove.py
"""
import bpy, os, gzip, json, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
TEX = os.path.join(WS, r"blender\textures\lyra2_head_D_v06_occhi.jpg")
LASH = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Genesis 9 Eyelashes\Morphs\Daz 3D\Base"
CKP = os.path.join(WS, r"blender\checkpoints\lyra2_MASTER_v05_test_occhi.blend")
assert bpy.data.filepath.endswith("lyra2_MASTER_v05_neutro.blend"), bpy.data.filepath

RIG = bpy.data.objects["Genesis 9"]
sc = bpy.context.scene
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = True; o.hide_render = True

# --- Texture del viso: originale <-> corretta ---
orig_img = bpy.data.images["lyra_v1_ft_g9f_Head_D_1001"]
new_img = bpy.data.images.load(TEX); new_img.colorspace_settings.name = orig_img.colorspace_settings.name
head_nodes = [n for m in bpy.data.materials if m.use_nodes for n in m.node_tree.nodes
              if n.bl_idname == "ShaderNodeTexImage" and n.image == orig_img]
print("nodi texture viso:", len(head_nodes))
def set_tex(fixed):
    for n in head_nodes:
        n.image = new_img if fixed else orig_img

# --- Sopracciglia: colore del primo Mix (moltiplica l'albedo) ---
brow_mix = []
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
    m = bpy.data.materials[mn]
    for n in m.node_tree.nodes:
        if n.bl_idname == "ShaderNodeMix" and n.name == "Mix":
            brow_mix.append((n, tuple(n.inputs["A"].default_value)))
def set_brow(col):
    for n, orig in brow_mix:
        n.inputs["A"].default_value = orig if col is None else (*col, 1.0)

# --- Ciglia più lunghe: morph DAZ (verifica del numero di vertici) ---
lash = bpy.data.objects["Genesis 9 Eyelashes Mesh"]
NL = len(lash.data.vertices)
def dsf(name):
    raw = open(os.path.join(LASH, name), "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    m = json.loads(raw)["modifier_library"][0]
    d = np.zeros((NL, 3), np.float32)
    for i, x, y, z in m["morph"]["deltas"]["values"]:
        assert int(i) < NL, "indice fuori dalla mesh delle ciglia"
        d[int(i)] = (x, -z, y)
    return d * 0.01
dl = dsf("head_bs_EyelashesLengthUniformUpper.dsf") + 0.6 * dsf("head_bs_EyelashesLengthUniformLower.dsf")
kb0 = lash.data.shape_keys.key_blocks[0]
b = np.empty(NL * 3, np.float32); kb0.data.foreach_get("co", b)
kb = lash.shape_key_add(name="TEST_CigliaLunghe", from_mix=False)
kb.data.foreach_set("co", (b.reshape(-1, 3) + dl).ravel()); kb.value = 0.0
print("ciglia: delta max", round(float(np.linalg.norm(dl, axis=1).max()) * 1000, 2), "mm")

VARIANTS = {
    "0_attuale":        dict(tex=False, brow=None,               lash=0.0),
    "1_pelle":          dict(tex=True,  brow=None,               lash=0.0),
    "2_pelle_castano":  dict(tex=True,  brow=(0.12, 0.06, 0.03), lash=0.0),
    "3_castano_ciglia": dict(tex=True,  brow=(0.12, 0.06, 0.03), lash=0.6),
}
def apply(v):
    p = VARIANTS[v]; set_tex(p["tex"]); set_brow(p["brow"]); kb.value = p["lash"]
    bpy.context.view_layer.update()

# --- Render ---
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
eyes = bpy.data.objects["Genesis 9 Eyes Mesh"]
eye_c = sum((eyes.matrix_world @ v.co for v in eyes.data.vertices), Vector()) / len(eyes.data.vertices)
cd = bpy.data.cameras.new("OCam"); cam = bpy.data.objects.new("OCam", cd)
sc.collection.objects.link(cam); sc.camera = cam
def shot(path, target, dist, lens, res):
    sc.render.resolution_x, sc.render.resolution_y = res
    cd.lens = lens
    cam.location = target + Vector((0, -dist, 0))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
files = {}
for v in VARIANTS:
    apply(v)
    files[(v, "volto")] = os.path.join(SCR, f"OCCHI_{v}_volto.png")
    shot(files[(v, "volto")], head + Vector((0, -0.02, 0.075)), 0.75, 85, (480, 600))
    files[(v, "occhi")] = os.path.join(SCR, f"OCCHI_{v}_occhi.png")
    shot(files[(v, "occhi")], eye_c + Vector((0, 0, 0.005)), 0.45, 100, (480, 240))
    print("RENDER", v)

# --- Mosaico ---
def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
ref_f = load(os.path.join(FR, "video1_08.5s_E2_frontale_sorriso_sicuro.png"), (60, 110, 420, 560))
ref_e = load(os.path.join(FR, "video1_08.5s_E2_frontale_sorriso_sicuro.png"), (90, 270, 390, 380), (480, 240))
V = list(VARIANTS)
rows = [np.concatenate([ref_e] + [load(files[(v, "occhi")], size=(480, 240)) for v in V], axis=1),
        np.concatenate([ref_f] + [load(files[(v, "volto")]) for v in V], axis=1)]
g = np.concatenate(rows, axis=0)
H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "OCCHI_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)

# Copia di prova con la variante 3 applicata (capelli di nuovo visibili)
apply("3_castano_ciglia")
bpy.data.objects.remove(cam)
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = False; o.hide_render = False
if not os.path.exists(CKP):
    bpy.ops.wm.save_as_mainfile(filepath=CKP, copy=True)
print("FATTO")
