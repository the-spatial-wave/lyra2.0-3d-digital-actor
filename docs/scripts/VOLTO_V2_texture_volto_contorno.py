import bpy, os, json, math, numpy as np, colorsys
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"; SCR = r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad"
V76 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v76_volto_wip.blend"); V77 = os.path.join(WS, r"blender\realtime\lyra2_REALTIME_v77_sguardo_wip.blend")
TEX = os.path.join(WS, r"exports\glb\textures_v12_V2"); os.makedirs(TEX, exist_ok=True)
assert bpy.data.filepath == V77
rep = {"file": V77}
def load(p):
    im = bpy.data.images.load(p, check_existing=False); w, h = im.size
    px = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return px
def save(name, px, folder=TEX, fmt="PNG"):
    h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels = np.ascontiguousarray(px[::-1]).ravel().tolist(); p = os.path.join(folder, name + (".png" if fmt == "PNG" else ".jpg")); im.filepath_raw = p; im.file_format = fmt
    if fmt == "JPEG": bpy.context.scene.render.image_settings.quality = 95
    im.save(); bpy.data.images.remove(im); return p
# ---------------- 2. VOLTO: eyeliner ridotto, linea superiore, ombra palpebra, margine inferiore ----------------
B = bpy.data.objects["Genesis 9 Mesh"]; m = B.data; kb = m.shape_keys.key_blocks; N = len(m.vertices)
def co(k):
    a = np.empty(N*3, np.float32); k.data.foreach_get("co", a); return a.reshape(-1,3).astype(np.float64)
P0 = co(kb[0]); dB = np.linalg.norm(co(kb["eyeBlinkLeft"])-P0, axis=1) + np.linalg.norm(co(kb["eyeBlinkRight"])-P0, axis=1)
dS = np.linalg.norm(co(kb["eyeSquintLeft"])-P0, axis=1) + np.linalg.norm(co(kb["eyeSquintRight"])-P0, axis=1)
eyeL = np.array([0.0319, -0.0736, 1.5885]); eyeR = np.array([-0.0319, -0.0736, 1.5885]); de = np.minimum(np.linalg.norm(P0-eyeL, axis=1), np.linalg.norm(P0-eyeR, axis=1))
head_idx = [s.material.name for s in B.material_slots].index("Head"); uvl = m.uv_layers.active.data; vuv = {}
for p in m.polygons:
    if p.material_index == head_idx:
        for vi, li in zip(p.vertices, p.loop_indices): vuv[vi] = tuple(uvl[li].uv)
edges = np.empty(len(m.edges)*2, np.int32); m.edges.foreach_get("vertices", edges); edges = edges.reshape(-1,2)
Hd = load(os.path.join(WS, r"exports\glb\textures_capelli\head_d_cuoio.jpg")); HH, HW = Hd.shape[:2]; yy, xx = np.mgrid[0:HH, 0:HW]
paint = np.zeros((HH, HW)); keep = np.zeros((HH, HW))
def line(p, q, sigma, strength, buf):
    (u0,v0),(u1,v1) = vuv[p], vuv[q]; x0,y0,x1,y1 = u0*HW,(1-v0)*HH,u1*HW,(1-v1)*HH
    if abs(x1-x0) > 60 or abs(y1-y0) > 60: return
    X0,X1,Y0,Y1 = int(min(x0,x1)-3*sigma), int(max(x0,x1)+3*sigma)+1, int(min(y0,y1)-3*sigma), int(max(y0,y1)+3*sigma)+1
    px, py = xx[Y0:Y1,X0:X1], yy[Y0:Y1,X0:X1]; dx, dy = x1-x0, y1-y0; L2 = dx*dx+dy*dy+1e-9
    t = np.clip(((px-x0)*dx + (py-y0)*dy)/L2, 0, 1); d2 = (px-(x0+t*dx))**2 + (py-(y0+t*dy))**2
    buf[Y0:Y1,X0:X1] = np.maximum(buf[Y0:Y1,X0:X1], np.exp(-0.5*d2/sigma**2)*strength)
def loop_lines(vs, sigma, strength, buf):
    S = set(int(v) for v in vs if int(v) in vuv)
    for a, b in edges:
        if int(a) in S and int(b) in S: line(int(a), int(b), sigma, strength, buf)
def splat(vs, sigma, strength, buf):
    for vi in vs:
        if vi not in vuv: continue
        u, v = vuv[vi]; px, py = u*HW, (1-v)*HH; y0, y1, x0, x1 = int(py-3*sigma), int(py+3*sigma)+1, int(px-3*sigma), int(px+3*sigma)+1
        g = np.exp(-0.5*(((xx[y0:y1,x0:x1]-px)**2 + (yy[y0:y1,x0:x1]-py)**2)/sigma**2)); buf[y0:y1, x0:x1] = np.maximum(buf[y0:y1, x0:x1], g*strength)
front = P0[:,1] < -0.05
up_margin = np.where((dB > 0.006) & (de > 0.0129) & (de < 0.0136) & (P0[:,2] > 1.5885) & front)[0]   # un solo anello: il margine a contatto col bulbo
lo_margin = np.where((dS > 0.003) & (de < 0.0145) & (P0[:,2] < 1.5885) & front)[0]
lid = np.where((dB > 0.001) & (dB <= 0.005) & (de < 0.026) & (P0[:,2] > 1.5905) & front)[0]
# solo la fila a contatto con la fessura: le file sopra (v UV 0,568-0,578) sono pelle della palpebra che si vede a occhio chiuso -> griglia
_v = np.array([vuv.get(int(v), (0, 0))[1] for v in up_margin]); up_margin = up_margin[_v < 0.566]
_v = np.array([vuv.get(int(v), (0, 0))[1] for v in lo_margin]); lo_margin = lo_margin[_v > 0.554]
rep["guide"] = {"margine_sup": int(len(up_margin)), "margine_inf": int(len(lo_margin)), "palpebra": int(len(lid))}
loop_lines(up_margin, 3.4, 0.62, paint); loop_lines(lo_margin, 2.4, 0.20, paint); splat(lid, 34, 0.10, paint)
loop_lines(up_margin, 7.0, 1.0, keep)     # zona da conservare (linea ciglia) quando riduco il trucco esistente
# riduzione del trucco esistente (virgola e liner pesante): pixel scuri nella regione degli occhi -> 50% verso la pelle sfocata locale
eye_px = np.zeros((HH, HW), bool)
for vi in np.concatenate([up_margin, lo_margin, lid]):
    if vi in vuv: u, v = vuv[vi]; px, py = int(u*HW), int((1-v)*HH); eye_px[max(0,py-70):py+70, max(0,px-70):px+70] = True
lum = Hd[..., :3].mean(-1)
# pelle locale: media mobile grossolana (box 41 px) dei pixel non scuri
def box(a, r):
    c = np.cumsum(np.cumsum(np.pad(a, ((r+1, r), (r+1, r))), 0), 1); return (c[2*r+1:, 2*r+1:] - c[:-2*r-1, 2*r+1:] - c[2*r+1:, :-2*r-1] + c[:-2*r-1, :-2*r-1])
mask_skin = (lum > 0.42).astype(np.float64); cnt = box(mask_skin, 20) + 1e-6
skin = np.stack([box(Hd[...,i]*mask_skin, 20)/cnt for i in range(3)], -1)
dark = np.clip((0.40 - lum)/0.20, 0, 1)*eye_px      # quanto è trucco (scuro): ridotto ovunque in modo uniforme (la linea ciglia viene ridisegnata sopra)
red = 0.5*dark[...,None]
Hd2 = Hd.copy(); Hd2[..., :3] = Hd[..., :3]*(1-red) + skin*red
tint = np.array([0.22, 0.14, 0.11]); pw = paint[...,None]
Hd2[..., :3] = Hd2[..., :3]*(1-pw) + tint*pw*(Hd2[..., :3].mean(-1, keepdims=True)/0.6).clip(0.35, 1.1)
head_v2 = save("head_d_v2", Hd2, fmt="JPEG"); rep["volto"] = head_v2; save("head_d_v2b_maschera_debug", np.repeat(np.clip(paint + 0.5*dark, 0, 1)[...,None], 4, -1), folder=os.path.join(SCR, "v2"))

img = bpy.data.images.load(head_v2, check_existing=True); img.reload()
print(json.dumps(rep)); print("HEAD V2B DONE")
