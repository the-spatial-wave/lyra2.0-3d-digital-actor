"""RT v10 — versione realtime (slice) dal MASTER v10, pronta per l'export GLB.

Dalla v10 (non modificata) salva blender/realtime/lyra2_REALTIME_v01_slice_v10.blend:
 1. capelli rimossi dalla copia (in realtime serviranno le hair cards, L4); Subdivision spento;
 2. NEUTRO = mesh valutata con LYRA_NeutralFix, LYRA_FronteBassa, LYRA_CigliaLunghe → diventa il Basis;
 3. 12 forme cotte (come SLICE_B): 6 ARKit + 6 visemi, sopracciglia Card che seguono la pelle;
    driver e shape keys originali rimossi SOLO nella copia;
 4. materiali glTF semplici con texture cotte in exports/glb/textures_v10/:
    viso = pelle pulita + trucco (livelli LYRA_Trucco_*) × tono (LYRA_Pelle_Tono) · corpo = D × tono ·
    occhi = sclera + Iris_13 (iride nella metà alta delle UV) · sopracciglia castane, ritaglio ^1,4 ·
    ciglia nere · abito come nella slice; UV UDIM → 0–1.
Poi: SLICE_D_export_glb.py con SLICE_IN=lyra2_REALTIME_v01_slice_v10.blend.

Uso:
  blender.exe -b --enable-autoexec blender/master/lyra2_MASTER_v10_colore_capelli.blend \
      --python docs/scripts/RT_v10_slice.py
"""
import bpy, os, json, math
import numpy as np
from mathutils.kdtree import KDTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
# sorgente e uscite sovrascrivibili con variabili d'ambiente (default = v10)
RT_IN = os.environ.get("RT_IN", "lyra2_MASTER_v10_colore_capelli.blend")
OUT = os.path.join(WS, r"blender\realtime", os.environ.get("RT_OUT", "lyra2_REALTIME_v01_slice_v10.blend"))
TEX = os.path.join(WS, r"exports\glb", os.environ.get("RT_TEX", "textures_v10"))
assert bpy.data.filepath.endswith(RT_IN), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("Esiste già: non sovrascrivo")
os.makedirs(TEX, exist_ok=True)
log = {}

RIG = bpy.data.objects["Genesis 9"]
for o in [o for o in bpy.data.objects if o.type == "CURVES"]:
    bpy.data.objects.remove(o)
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.parent in (RIG,) or (o.type == "MESH" and o.parent and o.parent.type == "MESH")]
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
for o in meshes:
    for m in o.modifiers:
        if m.type == "SUBSURF":
            m.show_viewport = m.show_render = False

def eval_co(o):
    dg = bpy.context.evaluated_depsgraph_get(); oe = o.evaluated_get(dg); me = oe.to_mesh()
    a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", a); oe.to_mesh_clear()
    return a.reshape(-1, 3)
def refresh():
    RIG.update_tag(); bpy.context.view_layer.update()

# ---------- 1-3: neutro e forme ----------
SHAPES = {
    "jawOpen": {"facs_bs_JawOpen": 1.0}, "eyeBlinkLeft": {"facs_bs_EyeBlinkLeft": 1.0},
    "eyeBlinkRight": {"facs_bs_EyeBlinkRight": 1.0}, "mouthSmileLeft": {"facs_bs_MouthSmileLeft": 1.0},
    "mouthSmileRight": {"facs_bs_MouthSmileRight": 1.0}, "browInnerUp": {"facs_ctrl_BrowInnerUp": 1.0},
    "viseme_sil": {}, "viseme_aa": {"facs_ctrl_vAA": 1.0}, "viseme_E": {"facs_ctrl_vEH": 1.0},
    "viseme_I": {"facs_ctrl_vIY": 1.0}, "viseme_O": {"facs_ctrl_vOW": 1.0}, "viseme_U": {"facs_ctrl_vUW": 1.0},
}
if os.environ.get("RT_SHAPES_JSON"):   # L3: ARKit-52 + 15 visemi da docs/L3_mappa_arkit_visemi.json
    mp = json.load(open(os.environ["RT_SHAPES_JSON"], encoding="utf-8"))
    SHAPES = {**mp["arkit"], **mp["visemi_oculus"]}
    missing = {s: [k for k in p if k not in RIG.keys()] for s, p in SHAPES.items()}
    missing = {s: m for s, m in missing.items() if m}
    log["controlli_mancanti"] = missing
    SHAPES = {s: p for s, p in SHAPES.items() if s not in missing}
    print("FORME", len(SHAPES), "MANCANTI", missing)
base_props = {k: RIG[k] for k in RIG.keys() if k.startswith("facs_")}
refresh()
neutral = {o.name: eval_co(o) for o in meshes}
deltas = {}
for s, props in SHAPES.items():
    for k, v in props.items(): RIG[k] = v
    refresh()
    for o in meshes:
        d = eval_co(o) - neutral[o.name]
        if np.abs(d).max() > 1e-5 or s == "viseme_sil":
            deltas.setdefault(o.name, {})[s] = d
    for k in props: RIG[k] = base_props[k]
    refresh()
# sopracciglia: seguono la pelle (4 vicini)
BODY, BROW = "Genesis 9 Mesh", "G9 Eyebrows Card Style 12 Mesh"
nb = neutral[BODY]; kd = KDTree(len(nb))
for i, c in enumerate(nb): kd.insert(c, i)
kd.balance()
nn = []
for c in neutral[BROW]:
    h = kd.find_n(c, 4); w = np.array([1 / max(x[2], 1e-5) for x in h]); nn.append(([x[1] for x in h], w / w.sum()))
for s in SHAPES:
    if s in deltas.get(BODY, {}):
        db = deltas[BODY][s]
        d = np.array([(db[i] * w[:, None]).sum(0) for i, w in nn], np.float32)
        if np.abs(d).max() > 1e-5 or s == "viseme_sil":
            deltas.setdefault(BROW, {})[s] = d
# via driver, pose e shape keys originali (solo nella copia)
if RIG.animation_data:
    for d in list(RIG.animation_data.drivers): RIG.animation_data.drivers.remove(d)
for pb in RIG.pose.bones:
    pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); pb.rotation_euler = (0, 0, 0); pb.scale = (1, 1, 1)
for o in meshes:
    sk = o.data.shape_keys
    if sk:
        if sk.animation_data:
            for d in list(sk.animation_data.drivers): sk.animation_data.drivers.remove(d)
        o.shape_key_clear()
    o.data.vertices.foreach_set("co", neutral[o.name].ravel()); o.data.update()   # neutro corretto = nuova base
for oname, dd in deltas.items():
    o = bpy.data.objects[oname]
    o.shape_key_add(name="Basis", from_mix=False)
    for s in SHAPES:
        if s in dd:
            kb = o.shape_key_add(name=s, from_mix=False)
            kb.data.foreach_set("co", (neutral[oname] + dd[s]).ravel()); kb.value = 0.0
refresh()
log["deriva_neutro_mm"] = {o.name: round(float(np.abs(eval_co(o) - neutral[o.name]).max()) * 1000, 3) for o in meshes}
log["forme"] = {o: list(d) for o, d in deltas.items()}

# ---------- 4: texture e materiali ----------
I = bpy.data.images
def pix(img, size, h=None):
    h = h or size
    im = img.copy(); im.scale(size, h)
    a = np.empty(size * h * 4, np.float32); im.pixels.foreach_get(a); I.remove(im)
    return a.reshape(h, size, 4)
def save(arr, fname, noncolor=False):
    h, w, _ = arr.shape
    im = I.new(fname, w, h, alpha=True); im.pixels.foreach_set(arr.astype(np.float32).ravel())
    path = os.path.join(TEX, fname); im.filepath_raw = path
    im.file_format = "PNG" if fname.endswith(".png") else "JPEG"; im.save()
    im.source = "FILE"; im.filepath = path; im.reload()
    if noncolor: im.colorspace_settings.name = "Non-Color"
    return im
def img_of(mat, pred):
    for n in bpy.data.materials[mat].node_tree.nodes:
        if n.bl_idname == "ShaderNodeTexImage" and n.image and pred(n.image.name): return n.image
    raise KeyError(f"{mat}: immagine non trovata")
def build(mat, base=None, normal=None, rough=None, clip=False, color=None, rv=None, alpha=None, metal=0.0, soft=False):
    m = bpy.data.materials[mat]; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial"); p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(p.outputs["BSDF"], out.inputs["Surface"]); p.inputs["Metallic"].default_value = metal
    if base:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = base; nt.links.new(n.outputs["Color"], p.inputs["Base Color"])
        if soft:   # trasparenza sfumata (glTF BLEND): i peli sottili non spariscono sul Quest
            nt.links.new(n.outputs["Alpha"], p.inputs["Alpha"])
        elif clip:
            r = nt.nodes.new("ShaderNodeMath"); r.operation = "ROUND"
            nt.links.new(n.outputs["Alpha"], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs["Alpha"])
    elif color: p.inputs["Base Color"].default_value = color
    if normal:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = normal; nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(n.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    if rough:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = rough; nt.links.new(n.outputs["Color"], p.inputs["Roughness"])
    elif rv is not None: p.inputs["Roughness"].default_value = rv
    if alpha is not None:
        p.inputs["Alpha"].default_value = alpha; m.surface_render_method = "BLENDED"
    elif soft:
        m.surface_render_method = "BLENDED"
    else:
        m.surface_render_method = "DITHERED"

# tono della pelle e livelli di trucco letti dalla v10
tint = np.array(bpy.data.materials["Head"].node_tree.nodes["LYRA_Pelle_Tono"].inputs[7].default_value[:3], np.float32)
if os.environ.get("RT_TONE"):   # tono solo per il realtime, es. "1,1,1" = pelle originale
    tint = np.array([float(x) for x in os.environ["RT_TONE"].split(",")], np.float32)
hn = bpy.data.materials["Head"].node_tree.nodes
layers = []
for n in hn:
    if n.name.startswith("LYRA_Trucco_") and n.bl_idname == "ShaderNodeTexImage":
        k = hn[n.name + "_Intensita"].inputs[1].default_value
        k *= float(os.environ.get("RT_TRUCCO", "1"))   # scala del trucco solo per il realtime
        layers.append((n.image, k))
log["tono"] = tint.tolist(); log["trucco"] = [(i.name, k) for i, k in layers]

SKIN = {"Head": ("lyra2_head_D_v06", "g9feminine02_head_nm", "g9feminine02_head_r", 2048),
        "Body": ("lyra_v1_ft_g9f_Body_D", "g9feminine02_body_nm", "g9feminine02_body_r", 1024),
        "Legs": ("lyra_v1_ft_g9f_Legs_D", "g9feminine02_legs_nm", "g9feminine02_legs_r", 1024),
        "Arms": ("lyra_v1_ft_g9f_Arms_D", "g9feminine02_arms_nm", "g9feminine02_arms_r", 1024),
        "Fingernails": ("lyra_v1_ft_g9f_Nails_D", "genesis9_nails_nm", "g9feminine02_nails_r", 512)}
made = {}
for mat, (d, n, r, s) in SKIN.items():
    D = pix(img_of(mat, lambda x, d=d: x.startswith(d)), s)
    if mat == "Head":
        for im, k in layers:
            M = pix(im, s); a = M[..., 3:4] * k
            D[..., :3] = D[..., :3] * (1 - a) + M[..., :3] * a
    D[..., :3] *= tint; D[..., 3] = 1
    tag = mat.lower()
    made[mat] = (save(D, f"{tag}_d.jpg"),
                 save(pix(img_of(mat, lambda x, n=n: x.startswith(n)), s), f"{tag}_n.jpg", True),
                 save(pix(img_of(mat, lambda x, r=r: x.startswith(r)), s), f"{tag}_r.jpg", True))
    build(mat, *made[mat])
build("Toenails", *made["Fingernails"]); build("Mouth Cavity", *made["Head"])
mo = (save(pix(img_of("Mouth", lambda x: "mouth_d" in x), 1024), "mouth_d.jpg"),
      save(pix(img_of("Mouth", lambda x: "mouth_nm" in x), 1024), "mouth_n.jpg", True),
      save(pix(img_of("Mouth", lambda x: "mouth_r" in x), 1024), "mouth_r.jpg", True))
build("Mouth", *mo); build("Teeth", *mo)

# occhi: immagini nei gruppi LIE
def grp_img(pred):
    for ng in bpy.data.node_groups:
        for n in ng.nodes:
            if n.bl_idname == "ShaderNodeTexImage" and n.image and pred(n.image.name): return n.image
scl = pix(grp_img(lambda x: x.startswith("genesis9_eyes_sclera_01") and "nm" not in x), 1024)
iri = pix(grp_img(lambda x: x.startswith("Genesis9_Eyes_Iris_13")), 1024, 512)
eye = scl.copy(); top = eye[512:]; a = iri[..., 3:4]
top[..., :3] = top[..., :3] * (1 - a) + iri[..., :3] * a; eye[..., 3] = 1
build("Eye Left", save(eye, "eyes_d.jpg"), rv=0.1)
build("EyeMoisture Left-1", color=(1, 1, 1, 1), rv=0.0, alpha=0.0)

# sopracciglia: albedo chiaro (luminanza) × castano, ritaglio ^1,4 (come nel MASTER)
alb = pix(img_of("Eyebrows_Primary-1", lambda x: x.startswith("AlbedoVariation01")), 1024)
lum = alb[..., :3].mean(2, keepdims=True); lum = lum / max(float(lum[lum > 0.05].mean()), 1e-3)
brown = np.array([float(x) for x in os.environ.get("RT_BROW_COL", "0.20,0.12,0.07").split(",")], np.float32)
br = np.zeros_like(alb); br[..., :3] = np.clip(lum * brown, 0, 1)
br[..., 3] = pix(img_of("Eyebrows_Primary-1", lambda x: x.startswith("OpacityCutout")), 1024)[..., 0] ** float(os.environ.get("RT_BROW_POW", "1.4"))
bn = save(pix(img_of("Eyebrows_Primary-1", lambda x: x.startswith("NormalMap01")), 1024), "eyebrows_n.jpg", True)
bimg = save(br, "eyebrows_d.png")
SOFT = os.environ.get("RT_PELI", "clip") == "blend"
for m in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"): build(m, bimg, bn, clip=True, rv=0.7, soft=SOFT)
c = pix(img_of("Eyelashes Lower-1", lambda x: x.startswith("genesis9_eyelashes01_c")), 1024)
la = np.zeros_like(c); la[..., 3] = c[..., 0]
build("Eyelashes Lower-1", save(la, "eyelashes_d.png"), clip=True, rv=0.42, soft=SOFT)
dc = pix(img_of("Skirt-1", lambda x: x.startswith("Base_color")), 1024).copy()
dc[..., 3] = pix(img_of("Skirt-1", lambda x: x.startswith("Opacity")), 1024)[..., 0]
dress = (save(dc, "dress_d.png"), save(pix(img_of("Skirt-1", lambda x: x == "Normal"), 1024), "dress_n.jpg", True),
         save(pix(img_of("Skirt-1", lambda x: x == "Roughness"), 1024), "dress_r.jpg", True))
for m in ("Skirt-1", "Belt-1"): build(m, *dress, clip=True)
for m in ("Puller-3", "Slider-3"): build(m, color=(0.05, 0.05, 0.05, 1), rv=0.3, metal=1.0)

# UV UDIM -> 0..1
uv = bpy.data.objects[BODY].data.uv_layers.active.data; moved = 0
for poly in bpy.data.objects[BODY].data.polygons:
    li = list(poly.loop_indices)
    tu = math.floor(sum(uv[i].uv[0] for i in li) / len(li)); tv = math.floor(sum(uv[i].uv[1] for i in li) / len(li))
    if tu or tv:
        moved += 1
        for i in li: uv[i].uv = (uv[i].uv[0] - tu, uv[i].uv[1] - tv)
log["poligoni_uv_spostati"] = moved
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
with open(os.path.join(WS, r"reports\lyra2\RT_v10_slice.json"), "w", encoding="utf-8") as f:
    json.dump(log, f, indent=1)
print("SALVATO", OUT); print(json.dumps(log))
