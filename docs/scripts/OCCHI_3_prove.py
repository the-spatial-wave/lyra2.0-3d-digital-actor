"""OCCHI 3 — secondo giro di prove (copia della v05 in memoria, la v05 non viene salvata):
- luce "da ritratto" (key + fill + controluce) per confrontare in modo equo con i video;
- pelle senza trucco stampato (blender/textures/lyra2_head_D_v06_occhi.jpg);
- sopracciglia castane e più sottili (ritaglio dell'opacità più stretto);
- ciglia più lunghe (morph DAZ Genesis 9 Eyelashes);
- iride: 09 (attuale), 13, 10.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v05_neutro.blend \
      --python docs/scripts/OCCHI_3_prove.py
"""
import bpy, os, gzip, json
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
FR = os.path.join(WS, r"references\moodboard\video\frames")
TEX = os.path.join(WS, r"blender\textures\lyra2_head_D_v06_occhi.jpg")
IRIS = r"C:\Users\Public\Documents\My DAZ 3D Library\Runtime\Textures\DAZ\Characters\Genesis9\Base\Eyes\Split\Genesis9_Eyes_Iris_{:02d}.png"
LASH = r"C:\Users\Public\Documents\My DAZ 3D Library\data\Daz 3D\Genesis 9\Genesis 9 Eyelashes\Morphs\Daz 3D\Base"
assert bpy.data.filepath.endswith("lyra2_MASTER_v05_neutro.blend"), bpy.data.filepath

RIG = bpy.data.objects["Genesis 9"]
sc = bpy.context.scene
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_viewport = True; o.hide_render = True

# Pelle
orig_img = bpy.data.images["lyra_v1_ft_g9f_Head_D_1001"]
new_img = bpy.data.images.load(TEX); new_img.colorspace_settings.name = orig_img.colorspace_settings.name
head_nodes = [n for m in bpy.data.materials if m.use_nodes for n in m.node_tree.nodes
              if n.bl_idname == "ShaderNodeTexImage" and n.image == orig_img]
def set_skin(fixed):
    for n in head_nodes: n.image = new_img if fixed else orig_img

# Sopracciglia: colore + opacità più stretta (POWER inserito prima del Math esistente)
brow = []
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
    nt = bpy.data.materials[mn].node_tree
    mix = nt.nodes["Mix"]
    cut = [n for n in nt.nodes if n.bl_idname == "ShaderNodeTexImage" and n.image and n.image.name.startswith("OpacityCutout")][0]
    link = [l for l in nt.links if l.from_node == cut][0]
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 1.0
    nt.links.new(cut.outputs["Color"], pw.inputs[0]); nt.links.new(pw.outputs[0], link.to_socket)
    brow.append((mix, tuple(mix.inputs["A"].default_value), pw))
def set_brow(col, power):
    for mix, orig, pw in brow:
        mix.inputs["A"].default_value = orig if col is None else (*col, 1.0)
        pw.inputs[1].default_value = power

# Iride: tutte le immagini Iris_09 (colore e traslucenza) dentro i gruppi degli occhi
iris_nodes = []
for ng in bpy.data.node_groups:
    for n in ng.nodes:
        if n.bl_idname == "ShaderNodeTexImage" and n.image and n.image.name == "Genesis9_Eyes_Iris_09":
            iris_nodes.append(n)
iris_orig = iris_nodes[0].image
iris_imgs = {9: iris_orig}
for k in (13, 10):
    iris_imgs[k] = bpy.data.images.load(IRIS.format(k)); iris_imgs[k].colorspace_settings.name = iris_orig.colorspace_settings.name
print("nodi iride:", len(iris_nodes))
def set_iris(k):
    for n in iris_nodes: n.image = iris_imgs[k]

# Ciglia
lash = bpy.data.objects["Genesis 9 Eyelashes Mesh"]; NL = len(lash.data.vertices)
def dsf(name):
    raw = open(os.path.join(LASH, name), "rb").read()
    try: raw = gzip.decompress(raw)
    except OSError: pass
    d = np.zeros((NL, 3), np.float32)
    for i, x, y, z in json.loads(raw)["modifier_library"][0]["morph"]["deltas"]["values"]:
        d[int(i)] = (x, -z, y)
    return d * 0.01
dl = dsf("head_bs_EyelashesLengthUniformUpper.dsf") + 0.6 * dsf("head_bs_EyelashesLengthUniformLower.dsf")
b = np.empty(NL * 3, np.float32); lash.data.shape_keys.key_blocks[0].data.foreach_get("co", b)
kb = lash.shape_key_add(name="TEST_CigliaLunghe", from_mix=False)
kb.data.foreach_set("co", (b.reshape(-1, 3) + dl).ravel()); kb.value = 0.0

# Luce da ritratto
head = RIG.matrix_world @ RIG.data.bones["head"].head_local
face = head + Vector((0, -0.02, 0.075))
scene_lights = [o for o in bpy.data.objects if o.type == "LIGHT"]
rig_lights = []
for name, off, power, size, col in (("Key", (-0.55, -0.9, 0.45), 70, 0.9, (1.0, 0.96, 0.92)),
                                    ("Fill", (0.7, -0.8, 0.05), 25, 1.2, (0.92, 0.96, 1.0)),
                                    ("Rim", (0.4, 0.8, 0.5), 35, 0.5, (1.0, 0.85, 0.9))):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = power; ld.size = size; ld.color = col
    lo = bpy.data.objects.new(name, ld); sc.collection.objects.link(lo)
    lo.location = face + Vector(off)
    lo.rotation_euler = (face - lo.location).to_track_quat("-Z", "Y").to_euler()
    rig_lights.append(lo)
world_strength = None
bg = [n for n in sc.world.node_tree.nodes if n.bl_idname == "ShaderNodeBackground"]
if bg: world_strength = bg[0].inputs["Strength"].default_value
def set_light(portrait):
    for o in rig_lights: o.hide_render = not portrait
    for o in scene_lights: o.hide_render = portrait
    if bg: bg[0].inputs["Strength"].default_value = (world_strength * 0.5) if portrait else world_strength

VARIANTS = {
    "0_attuale":         dict(light=False, skin=False, brow=None, pw=1.0, lash=0.0, iris=9),
    "1_luce":            dict(light=True,  skin=False, brow=None, pw=1.0, lash=0.0, iris=9),
    "2_luce_ritocchi":   dict(light=True,  skin=True,  brow=(0.20, 0.11, 0.06), pw=1.8, lash=0.6, iris=9),
    "3_iride13":         dict(light=True,  skin=True,  brow=(0.20, 0.11, 0.06), pw=1.8, lash=0.6, iris=13),
    "4_iride10":         dict(light=True,  skin=True,  brow=(0.20, 0.11, 0.06), pw=1.8, lash=0.6, iris=10),
}
def apply(v):
    p = VARIANTS[v]
    set_light(p["light"]); set_skin(p["skin"]); set_brow(p["brow"], p["pw"]); kb.value = p["lash"]; set_iris(p["iris"])
    bpy.context.view_layer.update()

try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_percentage = 100; sc.render.film_transparent = False
eyes = bpy.data.objects["Genesis 9 Eyes Mesh"]
eye_c = sum((eyes.matrix_world @ v.co for v in eyes.data.vertices), Vector()) / len(eyes.data.vertices)
cd = bpy.data.cameras.new("OCam"); cam = bpy.data.objects.new("OCam", cd)
sc.collection.objects.link(cam); sc.camera = cam
def shot(path, target, dist, lens, res):
    sc.render.resolution_x, sc.render.resolution_y = res; cd.lens = lens
    cam.location = target + Vector((0, -dist, 0))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
files = {}
for v in VARIANTS:
    apply(v)
    files[(v, "v")] = os.path.join(SCR, f"OCCHI3_{v}_volto.png"); shot(files[(v, "v")], face, 0.75, 85, (480, 600))
    files[(v, "o")] = os.path.join(SCR, f"OCCHI3_{v}_occhi.png"); shot(files[(v, "o")], eye_c + Vector((0, 0, 0.005)), 0.45, 100, (480, 240))
    print("RENDER", v)

def load(p, crop=None, size=(480, 600)):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)
    if crop:
        x0, y0, x1, y1 = crop; a = a[h - y1:h - y0, x0:x1]
    hh, ww = a.shape[:2]
    yi = (np.arange(size[1]) * hh / size[1]).astype(int); xi = (np.arange(size[0]) * ww / size[0]).astype(int)
    return a[yi][:, xi]
F = os.path.join(FR, "video1_08.5s_E2_frontale_sorriso_sicuro.png")
V = list(VARIANTS)
rows = [np.concatenate([load(F, (90, 270, 390, 380), (480, 240))] + [load(files[(v, "o")], size=(480, 240)) for v in V], axis=1),
        np.concatenate([load(F, (60, 110, 420, 560))] + [load(files[(v, "v")]) for v in V], axis=1)]
g = np.concatenate(rows, axis=0); H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
out = os.path.join(SCR, "OCCHI3_mosaico.png"); im.filepath_raw = out; im.file_format = "PNG"; im.save()
print("MOSAICO", out)
