"""SLICE fase C — materiali glTF semplici + texture ridotte (copie).

- Ogni materiale diventa: Image(Base Color[+Alpha]) -> Principled, Normal Map, Roughness.
- Alpha clip (sopracciglia, ciglia, gonna/cintura): Alpha -> Math ROUND -> Alpha (glTF MASK).
- Occhi: sclera + iride composte in un'unica texture (come nel nodo Mix originale).
- UV del corpo (UDIM 1001..1005) riportate nel riquadro 0-1, tile per tile.
- Texture salvate come COPIE in exports/glb/textures_slice/ (originali intatti).

Uso:
  blender.exe -b blender/realtime/lyra2_REALTIME_v00c_slice_forme.blend \
      --python docs/scripts/SLICE_C_materiali.py
"""
import bpy, os, json, math
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
OUT = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v00d_slice_materiali.blend")
TEX = os.path.join(WS, r"exports\glb\textures_slice")
assert bpy.data.filepath.endswith("lyra2_REALTIME_v00c_slice_forme.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("Output già esistente: non sovrascrivo")
os.makedirs(TEX, exist_ok=True)

I = bpy.data.images
_cache = {}

def px(name, size):
    """Pixel RGBA float32 (h, w, 4) dell'immagine `name` ridotta a size x size."""
    key = (name, size)
    if key not in _cache:
        src = I[name]
        im = src.copy()
        im.scale(size, size)
        a = np.empty(size * size * 4, dtype=np.float32)
        im.pixels.foreach_get(a)
        I.remove(im)
        _cache[key] = a.reshape(size, size, 4)
    return _cache[key]

def save(arr, fname, noncolor=False):
    h, w, _ = arr.shape
    im = I.new(fname, w, h, alpha=True)
    im.pixels.foreach_set(arr.astype(np.float32).ravel())
    path = os.path.join(TEX, fname)
    fmt = "PNG" if fname.endswith(".png") else "JPEG"
    im.filepath_raw = path
    im.file_format = fmt
    im.save()
    im.source = "FILE"
    im.filepath = path
    im.reload()
    if noncolor:
        im.colorspace_settings.name = "Non-Color"
    return im

def tex(name, size, fname, noncolor=False):
    return save(px(name, size), fname, noncolor)

def build(mat, base=None, normal=None, rough=None, alpha_clip=False,
          base_color=None, rough_value=None, alpha_value=None, metallic=0.0):
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(p.outputs["BSDF"], out.inputs["Surface"])
    p.inputs["Metallic"].default_value = metallic
    if base is not None:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = base
        nt.links.new(n.outputs["Color"], p.inputs["Base Color"])
        if alpha_clip:
            r = nt.nodes.new("ShaderNodeMath"); r.operation = "ROUND"
            nt.links.new(n.outputs["Alpha"], r.inputs[0])
            nt.links.new(r.outputs[0], p.inputs["Alpha"])
    elif base_color is not None:
        p.inputs["Base Color"].default_value = base_color
    if normal is not None:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = normal
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(n.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    if rough is not None:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = rough
        nt.links.new(n.outputs["Color"], p.inputs["Roughness"])
    elif rough_value is not None:
        p.inputs["Roughness"].default_value = rough_value
    if alpha_value is not None:
        p.inputs["Alpha"].default_value = alpha_value
        mat.surface_render_method = "BLENDED"
    elif alpha_clip:
        mat.surface_render_method = "DITHERED"
    else:
        mat.surface_render_method = "DITHERED"
    return mat

M = bpy.data.materials
log = {}

# --- Pelle (un set di texture per tile UDIM) ---
SKIN = {  # materiale: (D, nm, r, size)
    "Head":        ("lyra_v1_ft_g9f_Head_D_1001", "g9feminine02_head_nm_1001", "g9feminine02_head_r_1001", 2048),
    "Body":        ("lyra_v1_ft_g9f_Body_D_1002", "g9feminine02_body_nm_1002", "g9feminine02_body_r_1002", 1024),
    "Legs":        ("lyra_v1_ft_g9f_Legs_D_1003", "g9feminine02_legs_nm_1003", "g9feminine02_legs_r_1003", 1024),
    "Arms":        ("lyra_v1_ft_g9f_Arms_D_1004", "g9feminine02_arms_nm_1004", "g9feminine02_arms_r_1004", 1024),
    "Fingernails": ("lyra_v1_ft_g9f_Nails_D_1005", "genesis9_nails_nm_1005", "g9feminine02_nails_r_1005", 512),
}
done = {}
for mname, (d, n, r, s) in SKIN.items():
    tag = mname.lower()
    done[mname] = (tex(d, s, f"{tag}_d.jpg"), tex(n, s, f"{tag}_n.jpg", True), tex(r, s, f"{tag}_r.jpg", True))
    build(M[mname], *done[mname])
build(M["Toenails"], *done["Fingernails"])
build(M["Mouth Cavity"], *done["Head"])

# --- Bocca e denti ---
mouth = (tex("genesis9_mouth_d_1001", 1024, "mouth_d.jpg"),
         tex("genesis9_mouth_nm_1001", 1024, "mouth_n.jpg", True),
         tex("genesis9_mouth_r_1001", 1024, "mouth_r.jpg", True))
build(M["Mouth"], *mouth)
build(M["Teeth"], *mouth)

# --- Occhi: iride sopra sclera, fattore = alfa dell'iride ---
scl = px("genesis9_eyes_sclera_01", 1024)
iri = px("Genesis9_Eyes_Iris_09", 1024)
a = iri[..., 3:4]
eye = scl.copy(); eye[..., :3] = scl[..., :3] * (1 - a) + iri[..., :3] * a; eye[..., 3] = 1
build(M["Eye Left"], save(eye, "eyes_d.jpg"), rough_value=0.1)
build(M["EyeMoisture Left-1"], base_color=(1, 1, 1, 1), rough_value=0.0, alpha_value=0.0)
log["occhi_alpha_iride_media"] = float(a.mean())

# --- Sopracciglia: albedo medio + ritaglio ---
alb = px("AlbedoVariation02_Medium_Thin", 1024).copy()
alb[..., 3] = px("OpacityCutout01_Thin", 1024)[..., 0]
brow = save(alb, "eyebrows_d.png")
brow_n = tex("NormalMap01_Thin", 1024, "eyebrows_n.jpg", True)
for mn in ("Eyebrows_Primary-1", "Eyebrows_Secondary-1"):
    build(M[mn], brow, brow_n, alpha_clip=True, rough_value=0.7)

# --- Ciglia: nero + ritaglio dalla mappa _c ---
c = px("genesis9_eyelashes01_c", 1024)
lash = np.zeros_like(c); lash[..., 3] = c[..., 0]
build(M["Eyelashes Lower-1"], save(lash, "eyelashes_d.png"), alpha_clip=True, rough_value=0.42)

# --- Abito: colore + opacità, normale, roughness ---
dc = px("Base_color_02", 1024).copy()
dc[..., 3] = px("Opacity_02", 1024)[..., 0]
log["abito_opacita_min"] = float(dc[..., 3].min())
dress = (save(dc, "dress_d.png"), tex("Normal", 1024, "dress_n.jpg", True), tex("Roughness", 1024, "dress_r.jpg", True))
for mn in ("Skirt-1", "Belt-1"):
    build(M[mn], *dress, alpha_clip=True, metallic=0.0)
for mn in ("Puller-3", "Slider-3"):
    build(M[mn], base_color=(0.05, 0.05, 0.05, 1), rough_value=0.3, metallic=1.0)

# --- UV del corpo: UDIM -> 0..1 ---
body = bpy.data.objects["Genesis 9 Mesh"].data
uv = body.uv_layers.active.data
shifted = 0
for poly in body.polygons:
    us = [uv[li].uv[0] for li in poly.loop_indices]
    vs = [uv[li].uv[1] for li in poly.loop_indices]
    tu = math.floor(sum(us) / len(us)); tv = math.floor(sum(vs) / len(vs))
    if tu or tv:
        shifted += 1
        for li in poly.loop_indices:
            uv[li].uv = (uv[li].uv[0] - tu, uv[li].uv[1] - tv)
log["poligoni_uv_spostati"] = shifted

# --- Pulizia: immagini non più usate (solo nel file copia) ---
bpy.data.orphans_purge(do_recursive=True)
log["immagini_rimaste"] = sorted(i.name for i in I if i.users)
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
with open(os.path.join(WS, r"reports\lyra2\slice_C_materiali.json"), "w", encoding="utf-8") as f:
    json.dump(log, f, indent=1)
print("SALVATO", OUT)
print(json.dumps(log, indent=1))
