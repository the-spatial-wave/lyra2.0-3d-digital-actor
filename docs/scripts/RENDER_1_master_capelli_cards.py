"""RENDER 1 — render di qualità di Lyra con i capelli realtime approvati (v29).

Corpo/viso/pelle/trucco dal MASTER v11 (SSS, texture 4K–8K); capelli = card della v29
(`Lyra_Capelli_Cards` dal file realtime manuale), con un materiale da render: atlante come colore/alfa,
riflesso anisotropo lungo i fili, sheen e un po' di subsurface per la traslucenza; molti rimbalzi di trasparenza
(le card sono a strati). Gli Hair Curves del MASTER vengono nascosti.
Il MASTER e il file realtime NON vengono modificati: si salva una nuova scena.

Uso:
  blender.exe -b blender/master/lyra2_MASTER_v11_pelle.blend --python docs/scripts/RENDER_1_master_capelli_cards.py -- <prefisso>
Variabili: RND_SRC (file realtime con le card), RND_OUT (scena salvata), RND_W/RND_H, RND_SPP, RND_VIEWS (es. "ritratto,tre_quarti,retro")
"""
import bpy, os, sys, math
import numpy as np
from mathutils import Vector

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
SCR = os.path.join(WS, r"reports\lyra2\screens")
TAG = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "RENDER"
SRC = os.path.join(WS, r"blender\realtime", os.environ.get("RND_SRC", "lyra2_REALTIME_v66_L4_capelli_manuale.blend"))
OUT = os.path.join(WS, r"blender\master", os.environ.get("RND_OUT", "lyra2_MASTER_v12_render_capelli_v29.blend"))
assert bpy.data.filepath.endswith("lyra2_MASTER_v11_pelle.blend"), bpy.data.filepath

sc = bpy.context.scene
rig = bpy.data.objects["Genesis 9"]
head = rig.matrix_world @ rig.data.bones["head"].head_local
# 1) capelli MASTER nascosti
for o in bpy.data.objects:
    if o.type == "CURVES":
        o.hide_render = True; o.hide_viewport = True
# 2) card della v29 (append), rese statiche nella posa di riposo
with bpy.data.libraries.load(SRC, link=False) as (src, dst):
    dst.objects = ["Lyra_Capelli_Cards"]
cards = dst.objects[0]
sc.collection.objects.link(cards)
dg = bpy.context.evaluated_depsgraph_get()
mw = cards.matrix_world.copy()
for m in list(cards.modifiers):
    if m.type == "ARMATURE": cards.modifiers.remove(m)
cards.parent = None; cards.matrix_world = mw
# rimuove eventuale armatura realtime trascinata dall'append
for o in list(bpy.data.objects):
    if o.type == "ARMATURE" and o != rig and o.users_collection == ():
        bpy.data.objects.remove(o)
print("card:", len(cards.data.polygons), "facce")
# 3) materiale capelli da render
mat = cards.data.materials[0].copy(); mat.name = "Lyra_Capelli_Cards_RENDER"; cards.data.materials[0] = mat
nt = mat.node_tree; img = [n.image for n in nt.nodes if n.bl_idname == "ShaderNodeTexImage"][0]
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial"); p = nt.nodes.new("ShaderNodeBsdfPrincipled")
tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = img; tx.interpolation = "Cubic"
tg = nt.nodes.new("ShaderNodeTangent"); tg.direction_type = "UV_MAP"; tg.uv_map = "UVMap"
nt.links.new(tx.outputs["Color"], p.inputs["Base Color"]); nt.links.new(tx.outputs["Alpha"], p.inputs["Alpha"])
nt.links.new(tg.outputs["Tangent"], p.inputs["Tangent"])
def setin(name, val):
    if name in p.inputs: p.inputs[name].default_value = val
setin("Roughness", float(os.environ.get("RND_HAIR_ROUGH", "0.38")))
setin("Anisotropic", 0.85); setin("Anisotropic Rotation", 0.25)       # riflesso lungo i fili (i fili corrono lungo V)
setin("Sheen Weight", 0.35); setin("Sheen Roughness", 0.5)
setin("Subsurface Weight", 0.25); setin("Subsurface Radius", (0.6, 0.35, 0.25)); setin("Subsurface Scale", 0.003)
setin("Specular IOR Level", 0.45)
nt.links.new(p.outputs["BSDF"], out.inputs["Surface"])
mat.use_backface_culling = False
# 3b) FILI VERI dalle card (RND_STRANDS=1): per ogni card (isola di vertici, 3 per riga: sinistra, centro, destra)
# si distribuiscono N fili sulla sua superficie, che seguono curve e onde della card; materiale e profilo dei
# capelli MASTER (rampa corallo → punte chiare). Le card vengono nascoste. Solo per il render.
if os.environ.get("RND_STRANDS", "0") == "1":
    import bmesh
    rng = np.random.default_rng(42)
    me = cards.data; Mw = np.array(cards.matrix_world)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3) @ Mw[:3, :3].T + Mw[:3, 3]
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    seen = np.zeros(len(bm.verts), bool); islands = []
    for v in bm.verts:
        if seen[v.index]: continue
        st = [v]; seen[v.index] = True; comp = []
        while st:
            x = st.pop(); comp.append(x.index)
            for e in x.link_edges:
                o = e.other_vert(x)
                if not seen[o.index]: seen[o.index] = True; st.append(o)
        islands.append(sorted(comp))
    NO, NI = int(os.environ.get("RND_N_OUT", "55")), int(os.environ.get("RND_N_IN", "18"))
    PTS = int(os.environ.get("RND_PTS", "40"))
    strands = []
    for comp in islands:
        if len(comp) % 3 or len(comp) < 12: continue
        R = co[comp].reshape(-1, 3, 3)                     # righe x (sinistra, centro, destra)
        inner = len(comp) <= 45                            # card interne: 10 righe
        L, C, Rt = R[:, 0], R[:, 1], R[:, 2]
        seg = np.linalg.norm(np.diff(C, axis=0), axis=1); arc = np.concatenate([[0], np.cumsum(seg)])
        if arc[-1] < 0.02: continue
        n = NI if inner else NO
        for _ in range(n):
            u = float(np.clip(rng.normal(0, 0.42), -0.95, 0.95))            # posizione nella larghezza (più fitti al centro)
            # quadratica per sinistra (-1), centro (0), destra (+1)
            P = C + u * (Rt - L) / 2 + (u * u) * ((L + Rt) / 2 - C)
            nrm = np.cross(np.gradient(C, axis=0), Rt - L); nrm /= np.linalg.norm(nrm, axis=1)[:, None] + 1e-9
            P = P + nrm * rng.normal(0, 0.0012)                               # un po' di spessore
            ln = arc[-1] * (rng.uniform(0.80, 1.0) if not inner else rng.uniform(0.6, 0.95))
            t = np.linspace(0, ln, PTS)
            S = np.stack([np.interp(t, arc, P[:, j]) for j in range(3)], 1)
            fr = rng.uniform(0.0008, 0.0025); ph = rng.uniform(0, 6.28)       # micro-ondulazione del singolo filo
            S = S + np.outer(np.sin(np.linspace(0, rng.uniform(6, 14), PTS) + ph) * fr * np.linspace(0.2, 1, PTS), (Rt[0] - L[0]) / (np.linalg.norm(Rt[0] - L[0]) + 1e-9))
            strands.append(S.astype(np.float32))
    hc = bpy.data.hair_curves.new("LYRA_fili_da_card")
    hc.add_curves([PTS] * len(strands))
    hc.attributes["position"].data.foreach_set("vector", np.concatenate(strands).ravel())
    if "radius" not in hc.attributes: hc.attributes.new("radius", "FLOAT", "POINT")
    rad = np.tile(np.linspace(1.0, 0.45, PTS), len(strands)) * float(os.environ.get("RND_RADIUS", "0.00009"))
    hc.attributes["radius"].data.foreach_set("value", rad.astype(np.float32))
    hm = bpy.data.materials.get("Lyra_Rosa_PunteBionde"); hc.materials.append(hm)
    ho = bpy.data.objects.new("LYRA_fili_da_card", hc); sc.collection.objects.link(ho)
    cards.hide_render = True; cards.hide_viewport = True
    print("fili generati:", len(strands), "punti:", len(strands) * PTS)
# 4) impostazioni di render
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for dev in pr.devices: dev.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU:", e)
sc.render.engine = "CYCLES"; sc.cycles.samples = int(os.environ.get("RND_SPP", "192")); sc.cycles.use_denoising = True
sc.cycles.transparent_max_bounces = 128; sc.cycles.max_bounces = 16
sc.render.resolution_x, sc.render.resolution_y = int(os.environ.get("RND_W", "1200")), int(os.environ.get("RND_H", "1500"))
sc.render.resolution_percentage = 100; sc.render.film_transparent = False
try: sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
except Exception: pass
cd = bpy.data.cameras.new("RND"); cam = bpy.data.objects.new("RND", cd); sc.collection.objects.link(cam); sc.camera = cam
cd.dof.use_dof = True; cd.dof.aperture_fstop = 4.0
if not os.path.exists(OUT):
    bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True); print("SCENA SALVATA", OUT)
VIEWS = {"ritratto": (0, -0.12, 1.05, 70), "tre_quarti": (32, -0.12, 1.1, 65), "profilo": (75, -0.15, 1.25, 60),
         "retro": (180, -0.27, 1.6, 55)}
names = os.environ.get("RND_VIEWS", "ritratto,tre_quarti,retro").split(",")
tiles = []
for name in names:
    ang, tz, dist, lens = VIEWS[name]
    tgt = head + Vector((0, 0, tz)); a = math.radians(ang); cd.lens = lens
    cam.location = tgt + Vector((dist * math.sin(a), -dist * math.cos(a), 0.03))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    cd.dof.focus_distance = (head - cam.location).length
    pth = os.path.join(SCR, f"{TAG}_{name}.png"); sc.render.filepath = pth
    bpy.ops.render.render(write_still=True); print("RENDER", name, pth)
    im = bpy.data.images.load(pth); w, h = im.size
    a_ = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a_); tiles.append(a_.reshape(h, w, 4)); bpy.data.images.remove(im)
g = np.concatenate(tiles, 1); H, W = g.shape[:2]
im = bpy.data.images.new("m", W, H); im.pixels.foreach_set(g.ravel())
outp = os.path.join(SCR, f"{TAG}_mosaico.png"); im.filepath_raw = outp; im.file_format = "PNG"; im.save()
print("MOSAICO", outp)
