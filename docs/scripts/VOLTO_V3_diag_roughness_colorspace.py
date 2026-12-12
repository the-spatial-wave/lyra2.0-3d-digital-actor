import bpy, os, numpy as np
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; OLD = os.path.join(WS, r"exports\glb\textures_v11_L3b"); TEX3 = os.path.join(WS, r"exports\glb\textures_v13_V3")
def raw(path, cs):
    im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = cs; w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1][..., 0].copy(); bpy.data.images.remove(im); return px
for a, b in (("head_r.jpg", "head_r_v3.jpg"), ("mouth_r.jpg", "mouth_r_v3.jpg")):
    for cs in ("Non-Color", "sRGB"):
        o = raw(os.path.join(OLD, a), cs); n = raw(os.path.join(TEX3, b), cs); m = np.abs(o - n) > 0.03
        print(b, cs, "px modificati", int(m.sum()), "orig", round(float(o[m].mean()), 3), "v3", round(float(n[m].mean()), 3))
# nodo roughness: c'e' un fattore/colorramp fra immagine e Principled?
for mn in ("Head", "Teeth"):
    for n in bpy.data.materials[mn].node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and "_r_" in n.image.name:
            for l in n.outputs[0].links: print(mn, "roughness ->", l.to_node.type, l.to_socket.name)
print("DIAG DONE")
