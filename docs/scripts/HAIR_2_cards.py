"""HAIR 2 (L4) — hair cards per il realtime dalle ciocche campionate (HAIR_1_campiona.py).

Nel realtime L3 (non modificato) costruisce l'oggetto "Lyra_Capelli_Cards":
- una striscia per ciocca (12 punti → 11 segmenti), larga 2,2 cm alla radice e rastremata,
  orientata con il lato piatto verso l'esterno (radiale dalla testa; sotto la testa radiale orizzontale),
  staccata 1,5 mm dalla superficie;
- UV: v = radice→punta (come la rampa del MASTER), u = una delle 4 colonne dell'atlante;
- texture procedurale 1024² (26 capelli per colonna, ondulati, colore dalla rampa approvata
  EE8C70 → F09C86 → F2B596 → F3D0AE, punte che sfumano) in exports/glb/textures_capelli/;
- skin sull'osso "head" (peso 1), materiale doppia faccia con alfa.
Salva blender/realtime/lyra2_REALTIME_v09_L4_capelli.blend.

Uso:
  blender.exe -b blender/realtime/lyra2_REALTIME_v08_L3_arkit.blend --python docs/scripts/HAIR_2_cards.py
"""
import bpy, os, math
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
NPZ = os.path.join(WS, r"blender\realtime", os.environ.get("HAIR_NPZ", "lyra2_capelli_campioni.npz"))
OUT = os.path.join(WS, r"blender\realtime", os.environ.get("HAIR_OUT", "lyra2_REALTIME_v09_L4_capelli.blend"))
TEXD = os.path.join(WS, r"exports\glb\textures_capelli"); os.makedirs(TEXD, exist_ok=True)
W0, TAPER, LIFT, COLS = float(os.environ.get("HAIR_W", "0.022")), float(os.environ.get("HAIR_TAPER", "0.45")), 0.0015, 4
LIGHT = float(os.environ.get("HAIR_LIGHT", "1.0"))   # <1 = colore più chiaro (esponente sul lineare)
RAMP = [(0.0, "EE8C70"), (0.60, "F09C86"), (0.85, "F2B596"), (0.97, "F3D0AE")]
assert bpy.data.filepath.endswith("lyra2_REALTIME_v08_L3_arkit.blend"), bpy.data.filepath
if os.path.exists(OUT):
    raise SystemExit("Esiste già: non sovrascrivo")

d = np.load(NPZ); S = d["strands"].astype(np.float64); head = d["head"]
NS, K, _ = S.shape
rng = np.random.default_rng(3)
# ciocche davanti al collo -> dietro il collo (feedback Quest 2026-11-24), con passaggio graduale
if os.environ.get("HAIR_NECK", "0") == "1":
    z0, z1 = head[2] - 0.22, head[2] - 0.01          # dalla base del collo al mento
    ymin = head[1] + 0.05                            # dietro la nuca (Lyra guarda verso -Y)
    moved = 0
    for si in range(NS):
        off = 0.0; touched = False
        for k in range(K):
            x, y, z = S[si, k] - [head[0], 0, 0]
            wx = np.clip((0.09 - abs(x)) / 0.035, 0, 1)
            if z0 < S[si, k, 2] < z1 and wx > 0 and S[si, k, 1] + off < ymin:
                off = max(off, (ymin - S[si, k, 1]) * wx); touched = True
            S[si, k, 1] += off
        moved += touched
    print("ciocche spostate dietro il collo:", moved)
# ciocche che incorniciano il viso (riferimento utente 2026-11-24): duplicati delle ciocche
# dell'attaccatura frontale, portati sui lati della fronte e del viso, occhi liberi, staccati dalla pelle
if os.environ.get("HAIR_FRAME", "0") == "1":
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector as _V
    body = bpy.data.objects["Genesis 9 Mesh"]
    dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromObject(body.evaluated_get(dg), dg)
    Mb = body.matrix_world; Mbi = Mb.inverted(); Nb = Mb.to_3x3()
    ze = head[2] + float(os.environ.get("HAIR_EYE_DZ", "0.065"))      # quota degli occhi
    def xmin(z):
        # distanza minima dal centro: lati della fronte coperti, occhi liberi, collo libero
        pts = [(ze + 0.08, 0.030), (ze + 0.03, 0.050), (ze - 0.02, 0.060), (ze - 0.10, 0.066), (ze - 0.14, 0.085), (ze - 0.40, 0.095)]
        zs = [q[0] for q in pts][::-1]; xs = [q[1] for q in pts][::-1]
        return float(np.interp(z, zs, xs))
    r0 = S[:, 0, :]
    front = (r0[:, 1] < head[1] - 0.045) & (np.abs(r0[:, 0] - head[0]) > 0.008) & (np.abs(r0[:, 0] - head[0]) < 0.07)
    idx = np.nonzero(front)[0]
    reps = int(os.environ.get("HAIR_FRAME_REP", "2"))
    extra = []
    for rep in range(reps):
        for si in idx:
            q = S[si].copy()
            sgn = 1.0 if q[0, 0] >= head[0] else -1.0
            jitter = rng.uniform(-0.006, 0.006)
            for k in range(1, K):
                z = q[k, 2]
                if z > ze + 0.10: continue
                xm = xmin(z) + jitter
                x = q[k, 0] - head[0]
                q[k, 0] = head[0] + sgn * max(abs(x) * 0.8, xm)
                # davanti al viso/spalle: tira un po' in avanti (verso -Y) le ciocche in alto
                if z > ze - 0.12: q[k, 1] = min(q[k, 1], head[1] - 0.02)
                # fuori dalla pelle di almeno 5 mm
                hit = bvh.find_nearest(Mbi @ _V(q[k]))
                if hit[0] is not None:
                    hp = np.array(Mb @ hit[0]); n = np.array(Nb @ hit[1]); n /= np.linalg.norm(n) + 1e-9
                    dd = np.dot(q[k] - hp, n)
                    if dd < 0.005: q[k] = q[k] + n * (0.005 - dd)
            extra.append(q)
    if extra:
        S = np.concatenate([S, np.array(extra)], 0); NS = len(S)
    print("ciocche frontali aggiunte:", len(extra))
# variante 2: ciocche NUOVE che seguono il profilo del viso (raggi verso la pelle, 6 mm fuori)
if os.environ.get("HAIR_FRAME", "0") == "2":
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector as _V
    body = bpy.data.objects["Genesis 9 Mesh"]
    dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromObject(body.evaluated_get(dg), dg)
    Mb = body.matrix_world; Mbi = Mb.inverted()
    ze = head[2] + float(os.environ.get("HAIR_EYE_DZ", "0.065"))
    zs = np.linspace(ze + 0.095, ze - 0.30, K)                 # dalla fronte al petto
    xm_tab = [(ze + 0.095, None), (ze + 0.05, 0.048), (ze + 0.01, 0.060), (ze - 0.04, 0.062), (ze - 0.10, 0.068), (ze - 0.14, 0.085), (ze - 0.30, 0.105)]
    def xmin(z):
        zz = [q[0] for q in xm_tab[1:]][::-1]; xx = [q[1] for q in xm_tab[1:]][::-1]
        return float(np.interp(z, zz, xx))
    def front_y(x, z, prev):
        o = Mbi @ _V((x, head[1] - 0.4, z)); dvec = (Mbi.to_3x3() @ _V((0, 1, 0))).normalized()
        hit = bvh.ray_cast(o, dvec, 0.6)
        if hit[0] is None: return prev
        return min((Mb @ hit[0]).y - 0.006, prev if prev is not None else 1e9)
    extra = []
    nper = int(os.environ.get("HAIR_FRAME_N", "45"))
    for sgn in (-1.0, 1.0):
        for j in range(nper):
            x0 = rng.uniform(0.010, 0.052); jit = rng.uniform(-0.007, 0.010); wav = rng.uniform(0.002, 0.006); ph = rng.uniform(0, 6.3)
            pts = []; prev = None
            for k, z in enumerate(zs):
                t = k / (K - 1)
                ax = x0 if k == 0 else max(xmin(z) + jit, x0 * (1 - t) + (xmin(z) + jit) * t)
                ax += (wav + 0.010 * max(0, t - 0.45)) * np.sin(ph + t * 11) * t   # onde più ampie in basso
                y = front_y(head[0] + sgn * ax, z, prev)
                if y is None: y = head[1] - 0.06
                if k < 2: y += 0.018 - 0.009 * k     # le radici nascono sotto la chioma, non davanti alla fronte
                # sotto il mento la ciocca scende sulle spalle: non oltre il petto
                prev = y
                pts.append((head[0] + sgn * ax, y, z))
            extra.append(np.array(pts))
    S = np.concatenate([S, np.array(extra)], 0); NS = len(S)
    print("ciocche frontali nuove (profilo del viso):", len(extra))
c = head + np.array([0, 0.0, 0.08])
rng = np.random.default_rng(3)

# ciocche che si raccolgono in fondo (clump) e chioma che si restringe verso il basso
if float(os.environ.get("HAIR_CLUMP", "0")) > 0 or float(os.environ.get("HAIR_NARROW", "0")) > 0:
    CL, NA = float(os.environ.get("HAIR_CLUMP", "0")), float(os.environ.get("HAIR_NARROW", "0"))
    vv = np.linspace(0, 1, K)
    wcl = CL * np.clip((vv - 0.45) / 0.55, 0, 1) ** 1.2
    keys = [tuple((S[i, 0, :2] / float(os.environ.get("HAIR_CLUMP_CELL", "0.012"))).astype(int)) for i in range(NS)]
    groups = {}
    for i, k in enumerate(keys): groups.setdefault(k, []).append(i)
    S2 = S.copy()
    for k, ids in groups.items():
        if len(ids) < 2: continue
        mean = S[ids].mean(0)
        for i in ids:
            S2[i, :, :2] = S[i, :, :2] + wcl[:, None] * (mean[:, :2] - S[i, :, :2])
    axis2 = np.array([head[0], head[1] + 0.01])
    shrink = 1 - NA * np.clip((vv - 0.35) / 0.65, 0, 1) ** 1.5
    S2[:, :, :2] = axis2 + (S2[:, :, :2] - axis2) * shrink[None, :, None]
    # nessun punto dentro corpo o abito: spinti fuori di 6 mm
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector as _V
    dg = bpy.context.evaluated_depsgraph_get()
    pushed = 0
    for oname in ("Genesis 9 Mesh", "Dancing Queen Dress Mesh"):
        ob_ = bpy.data.objects[oname]; bvh_ = BVHTree.FromObject(ob_.evaluated_get(dg), dg)
        M_ = ob_.matrix_world; Mi_ = M_.inverted(); N_ = M_.to_3x3()
        for i in range(NS):
            for k in range(1, K):
                hit = bvh_.find_nearest(Mi_ @ _V(S2[i, k]))
                if hit[0] is None: continue
                hp = np.array(M_ @ hit[0]); n = np.array(N_ @ hit[1]); n /= np.linalg.norm(n) + 1e-9
                dd = float(np.dot(S2[i, k] - hp, n))
                if dd < 0.006:
                    S2[i, k] += n * (0.006 - dd); pushed += 1
    S = S2
    print("clump", CL, "restringimento", NA, "gruppi", len(groups), "punti spinti fuori", pushed)
# ---- geometria ----
verts, faces, uvs = [], [], []
for s in range(NS):
    p = S[s]
    t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    axis = np.stack([np.full(K, c[0]), np.full(K, c[1]), np.minimum(p[:, 2], c[2])], 1)
    r = p - axis; r /= np.linalg.norm(r, axis=1)[:, None] + 1e-9
    side = np.cross(t, r); side /= np.linalg.norm(side, axis=1)[:, None] + 1e-9
    v = np.linspace(0, 1, K)
    if os.environ.get("HAIR_WAVE") == "1":       # onde morbide come in foto: ciocche vicine in fase
        cid = tuple((p[0] / 0.02).astype(int)); ph = (hash(cid) % 628) / 100.0
        arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        amp = float(os.environ.get("HAIR_WAVE_A", "0.011")) * np.clip((v - 0.3) / 0.3, 0, 1)
        p = p + side * (amp * np.sin(2 * np.pi * arc / float(os.environ.get("HAIR_WAVE_L", "0.075")) + ph))[:, None]
    w = W0 * (1 - TAPER * v) * rng.uniform(0.8, 1.2)
    if os.environ.get("HAIR_ROOTRAMP") == "1":
        w = w * (0.35 + 0.65 * np.clip(v / 0.12, 0, 1))
    col = rng.integers(COLS); u0, u1 = col / COLS, (col + 1) / COLS
    # volume sulla calotta: la ciocca si stacca un po' dalla testa subito dopo la radice
    VOL = float(os.environ.get("HAIR_VOL", "0"))
    lift = LIFT + VOL * np.sin(np.pi * np.clip(v / 0.35, 0, 1)) * (p[:, 2] > head[2] + 0.03)
    def card(nk, wk, lk, vmax=1.0):
        base = len(verts)
        for k in range(nk):
            q = p[k] + r[k] * lk[k]
            verts.append(q - side[k] * wk[k] / 2); verts.append(q + side[k] * wk[k] / 2)
        for k in range(nk - 1):
            a = base + 2 * k
            faces.append((a, a + 1, a + 3, a + 2))
            for (i, uu) in ((0, u0), (1, u1), (3, u1), (2, u0)):
                vv = v[k + (1 if i >= 2 else 0)] * vmax / v[nk - 1] if vmax < 1 else v[k + (1 if i >= 2 else 0)]
                uvs.append((uu, 1 - vv))        # radice in alto nella texture
    card(K, w, lift)
    if os.environ.get("HAIR_INNER") == "1":     # strato interno corto e largo: copre il cuoio capelluto
        ki = max(3, int(K * 0.45))
        card(ki, w * 1.6, np.full(K, LIFT * 0.4), vmax=0.45)
rig = bpy.data.objects["Genesis 9"]
Mi = np.linalg.inv(np.array(rig.matrix_world))
V = (np.array(verts) @ Mi[:3, :3].T + Mi[:3, 3])
me = bpy.data.meshes.new("Lyra_Capelli_Cards")
me.from_pydata(V.tolist(), [], faces); me.update()
uvl = me.uv_layers.new(name="UVMap")
uvl.data.foreach_set("uv", np.array(uvs, np.float32).ravel())
if os.environ.get("HAIR_SOFTNORM") == "1":
    Vw = np.array(verts); ax = np.stack([np.full(len(Vw), c[0]), np.full(len(Vw), c[1]), np.minimum(Vw[:, 2], c[2])], 1)
    nr = Vw - ax; nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-9
    nr = nr @ np.linalg.inv(Mi[:3, :3]).T if False else nr
    me.normals_split_custom_set_from_vertices([tuple(x) for x in nr])
ob = bpy.data.objects.new("Lyra_Capelli_Cards", me)
bpy.context.scene.collection.objects.link(ob)
ob.parent = rig
vg = ob.vertex_groups.new(name="head"); vg.add(list(range(len(V))), 1.0, "REPLACE")
mod = ob.modifiers.new("Armature", "ARMATURE"); mod.object = rig
print("card", NS, "vertici", len(V), "triangoli", 2 * len(faces))

# ---- texture procedurale ----
def lin(h):
    x = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def ramp(v):
    ps = [p for p, _ in RAMP]; cs = [lin(h) for _, h in RAMP]
    return np.stack([np.interp(v, ps, [cc[j] for cc in cs]) for j in range(3)], -1) ** LIGHT
SZ = 1024; cw = SZ // COLS
yy = np.linspace(0, 1, SZ)[:, None]            # 0 = radice (in alto), 1 = punta
img = np.zeros((SZ, SZ, 4), np.float32)
base_col = ramp(yy[:, 0])                       # (SZ,3)
for ci in range(COLS):
    x0 = ci * cw; xs = np.arange(cw)[None, :]
    alpha = np.zeros((SZ, cw)); colr = np.zeros((SZ, cw, 3))
    for _ in range(int(os.environ.get("HAIR_STRANDS", "26"))):
        xc = float(np.clip(rng.normal(cw / 2, cw / 5), 4, cw - 4)) if os.environ.get("HAIR_SOFT") == "1" else rng.uniform(4, cw - 4); wid = rng.uniform(1.2, 2.6) * float(os.environ.get("HAIR_STRAND_W", "1"))
        amp = rng.uniform(0.5, 3.0); fr = rng.uniform(2, 6); ph = rng.uniform(0, 6.3)
        end = rng.uniform(0.92, 1.0) if os.environ.get("HAIR_TIPCLEAN") == "1" else rng.uniform(0.82, 1.0); a0 = rng.uniform(0.55, 1.0); br = rng.uniform(0.85, 1.15)
        xcv = xc + amp * np.sin(fr * 2 * np.pi * yy + ph)
        prof = np.exp(-((xs - xcv) / wid) ** 2)
        fade = np.clip((end - yy) / 0.12, 0, 1)
        a = a0 * prof * fade
        colr += (a[..., None] * np.clip(base_col[:, None, :] * br, 0, 1))
        alpha = alpha + a * (1 - alpha)
    if os.environ.get("HAIR_SOFT") == "1":        # bordi della card sfumati: niente ciocche "squadrate"
        alpha = alpha * np.sin(np.pi * (xs + 0.5) / cw) ** 0.8
    fill = float(os.environ.get("HAIR_FILL", "0.35")) * (1 - 0.6 * yy) * np.clip((cw / 2 - np.abs(xs - cw / 2)) / (cw / 2), 0, 1) ** 0.5   # densità alla radice
    alpha = alpha + fill * (1 - alpha)
    colr = colr / np.maximum(colr.sum(-1, keepdims=True) / np.maximum(base_col.sum(-1)[:, None, None], 1e-6), 1e-6)
    colr = np.where(alpha[..., None] > 1e-3, colr, base_col[:, None, :])
    img[:, x0:x0 + cw, :3] = np.clip(colr, 0, 1); img[:, x0:x0 + cw, 3] = np.clip(alpha, 0, 1)
im = bpy.data.images.new("capelli_cards_d", SZ, SZ, alpha=True)
im.pixels.foreach_set(img[::-1].ravel())
path = os.path.join(TEXD, "capelli_cards_d.png"); im.filepath_raw = path; im.file_format = "PNG"; im.save()
im.source = "FILE"; im.filepath = path; im.reload()

# ---- materiale ----
mat = bpy.data.materials.new("Lyra_Capelli_Cards"); mat.use_nodes = True
nt = mat.node_tree; nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial"); p = nt.nodes.new("ShaderNodeBsdfPrincipled")
tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = im
nt.links.new(tx.outputs["Color"], p.inputs["Base Color"]); nt.links.new(tx.outputs["Alpha"], p.inputs["Alpha"])
nt.links.new(p.outputs["BSDF"], out.inputs["Surface"])
p.inputs["Roughness"].default_value = 0.45
mat.surface_render_method = "BLENDED"; mat.use_backface_culling = False
me.materials.append(mat)
# ---- cuoio capelluto: colore delle radici dipinto sulla texture del viso sotto i capelli ----
if os.environ.get("HAIR_SCALP", "1") == "1":
    from mathutils.kdtree import KDTree
    body = bpy.data.objects["Genesis 9 Mesh"]; bm = body.data
    roots = S[:, 0, :]
    kd = KDTree(len(roots))
    for i, r0 in enumerate(roots): kd.insert(r0, i)
    kd.balance()
    Mb = np.array(body.matrix_world)
    co = np.empty(len(bm.vertices) * 3, np.float32); bm.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3) @ Mb[:3, :3].T + Mb[:3, 3]
    wv = np.zeros(len(co))
    for i, q in enumerate(co):
        if q[2] < head[2]: continue
        wv[i] = np.clip((0.012 - kd.find(q)[2]) / 0.006, 0, 1)
    head_mat = [i for i, m in enumerate(bm.materials) if m and m.name == "Head"][0]
    himg = [n.image for n in bm.materials[head_mat].node_tree.nodes
            if n.bl_idname == "ShaderNodeTexImage" and n.image and "head_d" in n.image.name][0]
    HW, HH = himg.size
    hp = np.empty(HW * HH * 4, np.float32); himg.pixels.foreach_get(hp); hp = hp.reshape(HH, HW, 4)
    mask = np.zeros((HH, HW), np.float32)
    uvd = bm.uv_layers.active.data
    for poly in bm.polygons:
        if poly.material_index != head_mat: continue
        vs = list(poly.vertices); ls = list(poly.loop_indices)
        if max(wv[v] for v in vs) <= 0: continue
        for k in range(1, len(vs) - 1):
            tri = [0, k, k + 1]
            P2 = np.array([[uvd[ls[t]].uv[0] * HW, uvd[ls[t]].uv[1] * HH] for t in tri])
            Wt = np.array([wv[vs[t]] for t in tri])
            x0, y0 = np.floor(P2.min(0)).astype(int); x1, y1 = np.ceil(P2.max(0)).astype(int)
            x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, HW - 1), min(y1, HH - 1)
            if x1 < x0 or y1 < y0: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            (ax, ay), (bx, by), (cx, cy) = P2
            den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(den) < 1e-9: continue
            l1 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / den
            l2 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / den
            l3 = 1 - l1 - l2
            inside = (l1 >= -0.01) & (l2 >= -0.01) & (l3 >= -0.01)
            val = np.where(inside, l1 * Wt[0] + l2 * Wt[1] + l3 * Wt[2], 0)
            sub = mask[y0:y1 + 1, x0:x1 + 1]; np.maximum(sub, val, out=sub)
    rootc = ramp(np.array([0.05]))[0] * 0.8
    a = (mask * 0.85)[..., None]
    hp[..., :3] = hp[..., :3] * (1 - a) + rootc * a
    nim = bpy.data.images.new("head_d_cuoio", HW, HH)
    nim.pixels.foreach_set(hp.ravel())
    pth = os.path.join(TEXD, "head_d_cuoio.jpg"); nim.filepath_raw = pth; nim.file_format = "JPEG"; nim.save()
    nim.source = "FILE"; nim.filepath = pth; nim.reload()
    for m in bpy.data.materials:
        if m.node_tree:
            for n in m.node_tree.nodes:
                if n.bl_idname == "ShaderNodeTexImage" and n.image == himg: n.image = nim
    print("cuoio capelluto: vertici", int((wv > 0).sum()), "pixel", int((mask > 0.05).sum()))

bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SALVATO", OUT)
