import bpy, os, json, numpy as np, colorsys
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; out = {}
print("FILE", bpy.data.filepath.split("\\")[-1], "dirty", bpy.data.is_dirty)
B = bpy.data.objects["Genesis 9 Mesh"]
def socket_val(n, name):
    s = n.inputs.get(name); 
    if s is None: return None
    if s.is_linked: return "LINK:" + s.links[0].from_node.type + ":" + (s.links[0].from_node.image.name if s.links[0].from_node.type == "TEX_IMAGE" and s.links[0].from_node.image else s.links[0].from_node.name)
    v = s.default_value; return [round(float(x), 3) for x in v] if hasattr(v, "__len__") else round(float(v), 3)
mats = {}
for sl in B.material_slots:
    m = sl.material; nt = m.node_tree; nodes = {n.type: n for n in nt.nodes}
    pr = [n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"]
    d = {"nodi": sorted(set(n.type for n in nt.nodes)), "immagini": [(n.image.name, list(n.image.size), n.image.colorspace_settings.name, [l.to_socket.name for l in n.outputs[0].links]) for n in nt.nodes if n.type == "TEX_IMAGE" and n.image]}
    if pr:
        p = pr[0]; d["principled"] = {k: socket_val(p, k) for k in ("Base Color", "Roughness", "Metallic", "IOR", "Subsurface Weight", "Subsurface Radius", "Subsurface Scale", "Specular IOR Level", "Specular Tint", "Coat Weight", "Sheen Weight", "Normal", "Alpha")}
    d["poligoni"] = sum(1 for p_ in B.data.polygons if p_.material_index == sl.slot_index); d["blend"] = (m.blend_method if hasattr(m, "blend_method") else None)
    mats[m.name] = d
out["materiali"] = mats
# altri oggetti con materiali pelle? (Mouth mesh, occhi, ciglia)
out["oggetti"] = {o.name: [s.material.name for s in o.material_slots] for o in bpy.data.objects if o.type == "MESH"}
# luci e camere
out["luci"] = {o.name: (o.data.type, round(o.data.energy, 1), [round(c, 2) for c in o.data.color], [round(v, 3) for v in o.location]) for o in bpy.data.objects if o.type == "LIGHT"}
out["camere"] = [o.name for o in bpy.data.objects if o.type == "CAMERA"]
sc = bpy.context.scene; out["render"] = {"engine": sc.render.engine, "samples": sc.cycles.samples, "exposure": sc.view_settings.exposure, "view": sc.view_settings.view_transform, "look": sc.view_settings.look, "world": (sc.world.name if sc.world else None)}
# statistiche colore delle diffuse della pelle (media in sRGB dei pixel non trasparenti, per quantili)
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size; px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
stats = {}
seen = set()
for mn, d in mats.items():
    for nm, sz, cs, dst in d["immagini"]:
        if "Base Color" in dst and nm not in seen:
            seen.add(nm); im = bpy.data.images[nm]; px = load(bpy.path.abspath(im.filepath)); rgb = px[..., :3][px[..., 3] > 0.5] if px[..., 3].min() < 0.5 else px[..., :3].reshape(-1, 3)
            rgb = rgb[::37]; hsv = np.array([colorsys.rgb_to_hsv(*c) for c in rgb[::50]])
            stats[nm] = {"media_srgb": [round(float(v), 3) for v in rgb.mean(0)], "q10_q90_V": [round(float(np.quantile(hsv[:,2], q)), 3) for q in (0.1, 0.9)], "H_med": round(float(np.median(hsv[:,0])*360), 1), "S_med": round(float(np.median(hsv[:,1])), 3), "file": im.filepath}
out["diffuse_stats"] = stats
# riferimento AI: campioni pelle
FT = load(os.path.join(WS, r"references\moodboard\lyra2_face_transfer_source_v01.png")); H, W = FT.shape[:2]; out["ft_size"] = [W, H]
def samp(name, x0, y0, x1, y1):
    c = FT[y0:y1, x0:x1, :3].reshape(-1, 3).mean(0); h, s_, v = colorsys.rgb_to_hsv(*c); return {"srgb": [round(float(t), 3) for t in c], "HSV": [round(h*360, 1), round(s_, 3), round(v, 3)]}
json.dump(out, open(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v4_isp.json", "w"), indent=1, default=str)
print("ISP DONE")
