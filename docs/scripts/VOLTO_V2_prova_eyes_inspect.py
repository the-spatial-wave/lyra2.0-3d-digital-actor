import bpy, json, numpy as np
out = {}
def nodes(mat):
    r = []
    for n in mat.node_tree.nodes:
        d = {"type": n.type, "name": n.name}
        if n.type == "TEX_IMAGE" and n.image: d["img"] = n.image.name + " " + str(tuple(n.image.size)) + " " + n.image.filepath[-60:]
        if n.type == "MAPPING": d["scale"] = tuple(round(v,3) for v in n.inputs["Scale"].default_value); d["loc"] = tuple(round(v,3) for v in n.inputs["Location"].default_value)
        if n.type == "BSDF_PRINCIPLED":
            d["base"] = tuple(round(v,3) for v in n.inputs["Base Color"].default_value); d["base_linked"] = n.inputs["Base Color"].is_linked
            d["rough"] = round(n.inputs["Roughness"].default_value,3); d["alpha_linked"] = n.inputs["Alpha"].is_linked
        if n.type in ("MIX_RGB", "MIX", "HUE_SAT", "BRIGHTCONTRAST", "RGBCURVE", "VALTORGB", "GAMMA", "MATH", "VECT_MATH"): d["inputs"] = {i.name: (round(i.default_value,3) if isinstance(i.default_value, float) else "linked" if i.is_linked else str(tuple(round(v,3) for v in i.default_value))[:40]) for i in n.inputs if hasattr(i, "default_value")}
        r.append(d)
    links = [(l.from_node.name+":"+l.from_socket.name, l.to_node.name+":"+l.to_socket.name) for l in mat.node_tree.links]
    return {"nodes": r, "links": links}
for on in ("Genesis 9 Eyes Mesh", "Genesis 9 Eyelashes Mesh", "G9 Eyebrows Card Style 12 Mesh", "Genesis 9 Tear Mesh"):
    o = bpy.data.objects[on]; m = o.data
    out[on] = {"verts": len(m.vertices), "mats": [s.material.name for s in o.material_slots], "keys": [k.name for k in m.shape_keys.key_blocks] if m.shape_keys else None, "mods": [(x.type, x.name) for x in o.modifiers]}
    for s in o.material_slots: out[on]["mat_"+s.material.name] = nodes(s.material)
# materiale pelle volto: nodi principali
B = bpy.data.objects["Genesis 9 Mesh"]
out["skin_mats"] = [s.material.name for s in B.material_slots]
for s in B.material_slots:
    if "Face" in s.material.name or "Head" in s.material.name: out["mat_"+s.material.name] = nodes(s.material)
# geometria occhio: iride e sclera dall'oggetto occhi (vertex groups / material index)
o = bpy.data.objects["Genesis 9 Eyes Mesh"]; m = o.data
n = len(m.vertices); co = np.empty(n*3, np.float32); m.vertices.foreach_get("co", co); co = co.reshape(-1,3)
mi = np.empty(len(m.polygons), np.int32); m.polygons.foreach_get("material_index", mi)
pv = {}
for p in m.polygons: pv.setdefault(p.material_index, set()).update(p.vertices)
for i, vs in pv.items():
    P = co[list(vs)]; left = P[P[:,0] > 0]
    out["eye_mat_%d_%s" % (i, o.material_slots[i].material.name)] = {"n": len(vs), "bbox_L_mm": (np.round((left.max(0)-left.min(0))*1000, 1).tolist() if len(left) else None), "center_L": (np.round(left.mean(0)*1000, 1).tolist() if len(left) else None)}
print(json.dumps(out, indent=1, ensure_ascii=False, default=str))
