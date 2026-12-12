"""SHOES 3 — adatta a Lyra (realtime) le décolleté fornite dall'utente come GLB (una scarpa sola, sinistra).

1) Importa il GLB (`references/scarpe/decollete_utente_originale.glb`), misura la soletta: retro interno del tallone,
   punta interna, quota della soletta lungo la scarpa.
2) Scala: lunghezza interna = lunghezza del piede di Lyra + SH_ALLOW.
3) Posa: il piede viene inclinato (asse laterale alla caviglia, dita di nuovo orizzontali) dell'angolo per cui la
   linea tallone→pianta del piede ha la stessa pendenza della soletta; poi la scarpa viene messa con la pianta
   SH_SKIN sotto la pelle e tutto il personaggio rialzato (osso `hip`) finché la scarpa poggia a terra.
4) Piede destro = copia specchiata. Le due scarpe in un solo oggetto `Lyra_Decollete` (1 draw call), legate
   rigidamente all'osso del piede (`l_foot` / `r_foot`), geometria riportata in posa di riposo.
Il file di ingresso non viene modificato: si salva una nuova versione (SH_OUT).

Uso:
  blender.exe -b --enable-autoexec blender/realtime/lyra2_REALTIME_v66_L4_capelli_manuale.blend \
      --python docs/scripts/SHOES_3_adatta_glb.py
"""
import bpy, bmesh, os, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
E = lambda k, d: float(os.environ.get(k, d))
GLB = os.path.join(WS, r"references\scarpe\decollete_utente_originale.glb")
OUT = os.path.join(WS, r"blender\realtime", os.environ.get("SH_OUT", "lyra2_REALTIME_v73_L4_scarpe_glb.blend"))
ALLOW, SKIN, DEC, GAP = E("SH_ALLOW", "0.012"), E("SH_SKIN", "0.002"), E("SH_DEC", "1.0"), E("SH_GAP", "0.002")
WALL, KMAX, TOE, PUSH_IT = E("SH_WALL", "0.0032"), E("SH_KMAX", "1.5"), E("SH_TOE", "0.005"), int(E("SH_PUSH_IT", "3"))
YAWR, LATS, PUSH_R = E("SH_YAW", "8"), E("SH_LATS", "0.006"), E("SH_PUSH_R", "0.012")
SIDE_GLB = os.environ.get("SH_SIDE", "l")            # lato della scarpa nel GLB
assert not os.path.exists(OUT), "file già esistente: non sovrascrivo " + OUT

rig = bpy.data.objects["Genesis 9"]; body = bpy.data.objects["Genesis 9 Mesh"]
A = rig.matrix_world.copy(); Ai = A.inverted(); UP = Vector((0, 0, 1)); vl = bpy.context.view_layer
for pb in rig.pose.bones:                              # vincoli di piedi e dita: il realtime non ne ha
    if any(k in pb.name for k in ("foot", "toe", "metatarsal")):
        for c in pb.constraints: c.mute = True
for m in body.modifiers:                               # come nel GLB: skinning lineare
    if m.type == "ARMATURE": m.use_deform_preserve_volume = False

def posed(obj):
    sub = [m for m in obj.modifiers if m.type == "SUBSURF"]; st = [m.show_viewport for m in sub]
    for m in sub: m.show_viewport = False
    vl.update(); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    e = obj.evaluated_get(dg); me = e.to_mesh(); M = obj.matrix_world
    co = np.array([M @ v.co for v in me.vertices]); e.to_mesh_clear()
    for m, s in zip(sub, st): m.show_viewport = s
    return co

# ---------- 1) scarpa: import e misure
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=GLB)
new = [o for o in bpy.data.objects if o not in before]
src = [o for o in new if o.type == "MESH"][0]
for o in new:
    if o is not src: bpy.data.objects.remove(o)
src.parent = None
sm = src.data; sm.transform(src.matrix_world); src.matrix_world = Matrix.Identity(4)
sco = np.array([v.co[:] for v in sm.vertices]); sm.calc_loop_triangles()
sbvh = BVHTree.FromPolygons([Vector(c) for c in sco], [t.vertices[:] for t in sm.loop_triangles])
xc = (sco[:, 0].min() + sco[:, 0].max()) / 2; zmin_s = sco[:, 2].min()
def insole(y):                                        # quota della soletta: 2° colpo dal basso al centro
    pos = Vector((xc, y, zmin_s - 1)); hits = []
    for _ in range(6):
        h_ = sbvh.ray_cast(pos, UP, 5)
        if h_[0] is None: break
        hits.append(h_[0].z); pos = h_[0] + UP * 1e-4
    return hits[1] if len(hits) > 1 else None
ys = np.linspace(sco[:, 1].min() + 0.01, sco[:, 1].max() - 0.01, 200)
prof = [(y, insole(y)) for y in ys]; prof = [(y, z) for y, z in prof if z is not None]
yb_guess = sco[:, 1].max() - 0.06
zin_back = insole(yb_guess) or prof[-1][1]
hb = sbvh.ray_cast(Vector((xc, yb_guess - 0.15, zin_back + 0.05)), Vector((0, 1, 0)), 2)    # retro interno
zin_toe = insole(sco[:, 1].min() + 0.06) or prof[0][1]
ht = sbvh.ray_cast(Vector((xc, 0.0, zin_toe + 0.02)), Vector((0, -1, 0)), 2)              # punta interna
y_back_in, y_toe_in = hb[0].y, ht[0].y
L_in = y_back_in - y_toe_in
print("SCARPA GLB: lunghezza esterna %.3f, interna %.3f (unità del GLB)" % (np.ptp(sco[:, 1]), L_in))

# ---------- 2) piede di Lyra (riposo): lunghezza e punti di appoggio
rest = np.array([body.matrix_world @ v.co for v in body.data.vertices])
sideX = {"l": 1, "r": -1}
FOOT = {}
for X, sx in sideX.items():
    idx = np.where((rest[:, 2] < 0.05) & (rest[:, 0] * sx > 0.03))[0]
    yh, yt = rest[idx, 1].max(), rest[idx, 1].min(); Lf = yh - yt
    s = (yh - rest[idx, 1]) / Lf
    heel_i = idx[s < 0.15][np.argmin(rest[idx[s < 0.15], 2])]
    bsel = idx[(s > 0.66) & (s < 0.76)]; ball_i = bsel[np.argmin(rest[bsel, 2])]
    FOOT[X] = dict(idx=idx, Lf=Lf, heel=heel_i, ball=ball_i, s_heel=(yh - rest[heel_i, 1]) / Lf, s_ball=(yh - rest[ball_i, 1]) / Lf)
Lf = FOOT["l"]["Lf"]
SC = (Lf + ALLOW) / L_in
F0 = FOOT["l"]
def shoe_pt(sfrac):                                    # punto della soletta alla frazione sfrac della lunghezza del piede
    y = y_back_in - sfrac * Lf / SC; return np.array([xc, y, insole(y)])
Qh, Qb = shoe_pt(F0["s_heel"]), shoe_pt(F0["s_ball"])
beta = math.atan2(Qh[2] - Qb[2], Qh[1] - Qb[1])        # pendenza della soletta (tallone più alto)
print("SCALA %.4f  (piede %.3f m)  pendenza soletta %.1f°  tacco interno %.1f cm" % (SC, Lf, math.degrees(beta), 100 * SC * (Qh[2] - Qb[2])))

# ---------- 3) posa: angolo del piede che dà la stessa pendenza
base = {pb.name: pb.matrix_basis.copy() for pb in rig.pose.bones}
def set_pose(alpha):
    for pb in rig.pose.bones: pb.matrix_basis = base[pb.name]
    vl.update()
    for X in sideX:
        pf, pt = rig.pose.bones[X + "_foot"], rig.pose.bones[X + "_toes"]
        hf, ht_ = A @ pf.head, A @ pt.head
        f = Vector((ht_.x - hf.x, ht_.y - hf.y, 0)).normalized(); tw = (A @ pt.matrix).copy()
        R = Matrix.Rotation(alpha, 4, UP.cross(f))
        pf.matrix = Ai @ (Matrix.Translation(hf) @ R @ Matrix.Translation(-hf) @ (A @ pf.matrix)); vl.update()
        m = tw.copy(); m.translation = A @ pt.head; pt.matrix = Ai @ m; vl.update()
def foot_slope(co, X):
    P_h, P_b = co[FOOT[X]["heel"]], co[FOOT[X]["ball"]]
    return math.atan2(P_h[2] - P_b[2], math.hypot(P_h[0] - P_b[0], P_h[1] - P_b[1]))
lo, hi = math.radians(15), math.radians(50)
for _ in range(14):                                    # bisezione
    mid = (lo + hi) / 2; set_pose(mid)
    if foot_slope(posed(body), "l") < beta: lo = mid
    else: hi = mid
ALPHA = (lo + hi) / 2; set_pose(ALPHA); co = posed(body)
print("ANGOLO PIEDE %.1f°" % math.degrees(ALPHA))

# ---------- 4) collocazione delle scarpe sui piedi
def place(X):
    F = FOOT[X]; idx = F["idx"]
    P_h, P_b = Vector(co[F["heel"]]), Vector(co[F["ball"]])
    fwd = P_b - P_h; fwd.z = 0; fwd.normalize()       # direzione del piede (orizzontale)
    lat = fwd.cross(UP)
    # centro laterale della pianta in posa
    bs = idx[np.abs(((rest[idx, 1].max() - rest[idx, 1]) / F["Lf"]) - F["s_ball"]) < 0.03]
    lc = np.array([(Vector(co[i]) - P_b).dot(lat) for i in bs]); lat_c = (lc.min() + lc.max()) / 2
    mirror = (X != SIDE_GLB)
    # scarpa: -Y del GLB = avanti; scala; specchio sull'asse X se serve
    S_ = Matrix.Diagonal((-SC if mirror else SC, SC, SC, 1.0))
    # colonne di R: dove vanno gli assi X, Y, Z del GLB → -lat (= +X se il piede guarda -Y), -fwd, su
    R = Matrix(((-lat.x, -fwd.x, 0), (-lat.y, -fwd.y, 0), (0, 0, 1))).to_4x4()
    q = Vector(Qb); qb_w = R @ S_ @ q
    target = P_b + lat * lat_c + Vector((0, 0, -SKIN))
    T = Matrix.Translation(target - qb_w)
    return T @ R @ S_, mirror, fwd, target

_BINS = np.arange(sco[:, 1].min(), sco[:, 1].max() + 0.02, 0.02)
_BAND = []                                              # per sezione: (ztop, quota soletta, x min, x max della tomaia)
for y0 in _BINS:
    ss = sco[np.abs(sco[:, 1] - y0) < 0.012]; zin = insole(y0) if len(ss) >= 8 else None
    band = ss[ss[:, 2] > zin] if zin is not None else ss[:0]
    _BAND.append((ss[:, 2].max(), zin, band[:, 0].min(), band[:, 0].max()) if len(band) >= 4 else None)

def lateral_fit(M, X, scale):
    """Allarga la scarpa (in coordinate del GLB) sezione per sezione, separatamente per lato, dove il piede in posa
    è più largo dell'interno della scarpa (parete SH_WALL, gioco SH_GAP). Restituisce i coefficienti per sezione."""
    Mi = np.array(M.inverted())
    allf = np.where((rest[:, 2] < 0.13) & (rest[:, 0] * sideX[X] > 0.03))[0]
    pts = co[allf] @ Mi[:3, :3].T + Mi[:3, 3]
    k = np.ones((len(_BINS), 2))      # colonna 0: lato x<centro, 1: lato x>centro
    wall, gap = WALL / scale, GAP / scale
    for j, y0 in enumerate(_BINS):
        if _BAND[j] is None: continue
        ztop, zin, bmin, bmax = _BAND[j]
        sp = pts[(np.abs(pts[:, 1] - y0) < 0.012) & (pts[:, 2] < ztop) & (pts[:, 2] > zin - 0.02)]
        if len(sp) == 0: continue
        inner_l, inner_r = xc - bmin - wall, bmax - xc - wall
        need_l, need_r = xc - sp[:, 0].min() + gap, sp[:, 0].max() - xc + gap
        k[j, 0] = max(1.0, need_l / max(inner_l, 1e-3)); k[j, 1] = max(1.0, need_r / max(inner_r, 1e-3))
    k = np.minimum(k, KMAX)
    for _ in range(3): k[1:-1] = np.maximum(k[1:-1], (k[:-2] + k[1:-1] + k[2:]) / 3)   # niente gradini
    for _ in range(3): k[1:-1] = (k[:-2] + 2 * k[1:-1] + k[2:]) / 4
    return _BINS, k

def best_orient(M, X, scale, target, fwd):
    """Rotazione attorno alla verticale (±SH_YAW gradi) e spostamento laterale (±SH_LATS) che richiedono il minimo
    allargamento: la scarpa segue l'asse vero del piede."""
    lat = fwd.cross(UP); best = None
    for yaw in np.radians(np.arange(-YAWR, YAWR + 0.01, 1.0)):
        Rz = Matrix.Translation(target) @ Matrix.Rotation(float(yaw), 4, "Z") @ Matrix.Translation(-target)
        for d in np.arange(-LATS, LATS + 1e-6, 0.001):
            M2 = Matrix.Translation(lat * float(d)) @ Rz @ M
            _, k = lateral_fit(M2, X, scale)
            s_ = float(((k - 1) ** 2).sum() + 5 * (k.max() - 1) ** 2)
            if best is None or s_ < best[0]: best = (s_, M2, math.degrees(yaw), d, k.max())
    return best

def build(M, bins, k, mirror):
    me = sm.copy()
    for v in me.vertices:
        c_ = 0 if v.co.x < xc else 1; kk = float(np.interp(v.co.y, bins, k[:, c_])); v.co.x = xc + (v.co.x - xc) * kk
    me.transform(M)
    if mirror: me.flip_normals()
    return me

def gaps(me, X, fwd):
    """Spazio (m) tra il retro del tallone e l'interno del contrafforte, e tra la punta delle dita e la punta interna."""
    me.calc_loop_triangles()
    b = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [t.vertices[:] for t in me.loop_triangles])
    F = FOOT[X]; idx = F["idx"]
    zr_ = rest[idx, 2] - rest[idx, 2].min(); sb = (rest[idx, 1].max() - rest[idx, 1]) / F["Lf"]
    cand = idx[(sb < 0.15) & (zr_ > 0.012) & (zr_ < 0.035)]
    dh = []
    for i in cand:                                     # i punti più arretrati del tallone
        p = Vector(co[i])
        if p.dot(-fwd) < max(Vector(co[j]).dot(-fwd) for j in cand) - 0.004: continue
        h_ = b.ray_cast(p - fwd * 1e-4, -fwd, 0.15); dh.append(h_[3] if h_[0] is not None else 0.15)
    tip = max((Vector(co[i]) for i in idx), key=lambda p_: p_.dot(fwd))
    ht_ = b.ray_cast(tip + fwd * 1e-4, fwd, 0.15)
    return min(dh), (ht_[3] if ht_[0] is not None else -1.0)

def along(X, fwd):
    """coordinate lungo il piede del retro del tallone e della punta delle dita (pelle in posa)"""
    F = FOOT[X]; idx = F["idx"]
    zr_ = rest[idx, 2] - rest[idx, 2].min(); sb = (rest[idx, 1].max() - rest[idx, 1]) / F["Lf"]
    cand = idx[(sb < 0.15) & (zr_ > 0.012) & (zr_ < 0.035)]
    return min(Vector(co[i]).dot(fwd) for i in cand), max(Vector(co[i]).dot(fwd) for i in idx)

def vgap(me_bvh, i):
    """distanza verticale pelle → soletta sotto il punto i (negativa = pelle sotto la soletta)"""
    p = Vector(co[i]); h_ = me_bvh.ray_cast(p + UP * 0.03, -UP, 0.1)
    return (h_[3] - 0.03) if h_[0] is not None else 0.1

def solve_side(X):
    M, mirror, fwd, target = place(X); scale = SC; f_tot = 1.0
    for it in range(8):
        if it in (0, 2):                               # orientamento sull'asse vero del piede
            bo = best_orient(M, X, scale, target, fwd); M = bo[1]; target = target + fwd.cross(UP) * float(bo[3])
            print("  %s orientamento: rotazione %+.0f°  spostamento laterale %+.1f mm  allargamento max %.3f" % (X, bo[2], 1000 * bo[3], bo[4]))
        bins, k = lateral_fit(M, X, scale)
        me = build(M, bins, k, mirror); dh, dt = gaps(me, X, fwd)
        me.calc_loop_triangles()
        bv = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [t.vertices[:] for t in me.loop_triangles])
        db, dhh = vgap(bv, FOOT[X]["ball"]), vgap(bv, FOOT[X]["heel"])
        print("  %s giro %d scala %.4f  tallone %.1f mm  dita %.1f mm  pianta %.1f mm  sotto-tallone %.1f mm" % (X, it, scale, 1000 * dh, 1000 * dt, 1000 * db, 1000 * dhh))
        ok = abs(dh - GAP) < 0.001 and dt > 0 and abs(dt - TOE) < 0.002 and abs(db - SKIN) < 0.001
        if ok or it == 7: return me, scale, dhh - db, k.max()
        bpy.data.meshes.remove(me)
        Ht, Pt = along(X, fwd)
        if dt < 0:                                     # dita fuori: allunga un poco
            f = 1.04; shift_t = 0.0
        else:
            Bc, Tc = Ht - dh, Pt + dt                  # retro interno e punta interna attuali
            f = (Pt + TOE - (Ht - GAP)) / (Tc - Bc)
        c = target
        M = Matrix.Translation(c) @ Matrix.Scale(f, 4) @ Matrix.Translation(-c) @ M; scale *= f
        if dt >= 0:
            Bn = c.dot(fwd) + f * (Bc - c.dot(fwd))
            M = Matrix.Translation(fwd * ((Ht - GAP) - Bn)) @ M
        M = Matrix.Translation(UP * (db - SKIN)) @ M   # pianta sulla soletta (db > SKIN: la scarpa sale)
    return me, scale, dhh - db, k.max()

for outer in range(4):                                  # inclinazione del piede: anche il tallone sulla soletta
    res = {X: solve_side(X) for X in sideX}
    dv = res["l"][2]
    Lhb = (Vector(co[FOOT["l"]["heel"]]) - Vector(co[FOOT["l"]["ball"]])).length
    print("ANGOLO %.1f°  tallone sopra la soletta di %.1f mm rispetto alla pianta" % (math.degrees(ALPHA), 1000 * dv))
    if abs(dv) < 0.0015 or outer == 3: break
    for X in res: bpy.data.meshes.remove(res[X][0])
    ALPHA -= math.atan2(dv, Lhb); set_pose(ALPHA); co = posed(body)
def push_out(me, X):
    """Spinge fuori dalla pelle (in posa) la tomaia dove ci entra. Lo spostamento richiesto per vertice (lato interno
    della parete a SH_GAP, lato esterno a SH_GAP + SH_WALL) viene distribuito con una media gaussiana nello spazio
    (raggio SH_PUSH_R): superficie liscia, parete di spessore costante. Suola esclusa (normale della pelle in giù)."""
    from mathutils.kdtree import KDTree
    allf = np.where((rest[:, 2] < 0.14) & (rest[:, 0] * sideX[X] > 0.02))[0]; allset = set(allf.tolist())
    polys = [p.vertices[:] for p in body.data.polygons if all(v in allset for v in p.vertices)]
    bb = BVHTree.FromPolygons([Vector(c) for c in co], polys)
    n = len(me.vertices); kd = KDTree(n)
    for v in me.vertices: kd.insert(v.co, v.index)
    kd.balance()
    sig = PUSH_R / 2.5; moved = set()
    for _ in range(PUSH_IT * 2):
        need = {}
        for v in me.vertices:
            q, nn, _i, d = bb.find_nearest(v.co, 0.03)
            if q is None or nn.z < -0.5: continue
            sd = (v.co - q).dot(nn); req = GAP + (WALL if v.normal.dot(nn) > 0 else 0.0)
            if sd < req: need[v.index] = nn * (req - sd)
        if not need: break
        acc = {}
        for i, d_ in need.items():                    # ogni richiesta si spalma sui vicini (gaussiana)
            for (_c, j, dist) in kd.find_range(me.vertices[i].co, PUSH_R):
                w = math.exp(-(dist / sig) ** 2 / 2)
                a = acc.setdefault(j, [Vector(), 0.0]); a[0] += d_ * w; a[1] += w
        for j, (s_, wsum) in acc.items():
            me.vertices[j].co += s_ / max(wsum, 1.0); moved.add(j)   # media pesata, mai più della richiesta locale
        me.update()
    return len(moved)

parts = []
for X in sideX:
    me, scale, _, kmax = res[X]
    mv = push_out(me, X)
    print("SCARPA", X, "scala finale %.4f  allargamento max %.3f  spinte fuori dalla pelle: %d" % (scale, kmax, mv))
    parts.append((X, me))

# rialzo: la scarpa più bassa poggia a terra
zlow = min(min((v.co.z for v in me.vertices)) for _, me in parts)
dz = -zlow
hip = rig.pose.bones["hip"]; hip.matrix = Ai @ (Matrix.Translation((0, 0, dz)) @ (A @ hip.matrix)); vl.update()
for _, me in parts: me.transform(Matrix.Translation((0, 0, dz)))
co = posed(body)
print("RIALZO hip %.4f m" % dz)

# ---------- 5) un solo oggetto, legato all'osso del piede, in posa di riposo
bm = bmesh.new(); groups = []
for X, me in parts:
    D = rig.pose.bones[X + "_foot"].matrix @ rig.data.bones[X + "_foot"].matrix_local.inverted()
    me.transform(A @ D.inverted() @ Ai)               # posa → riposo (osso del piede, peso 1)
    n0 = len(bm.verts); bm.from_mesh(me); groups.append((X + "_foot", list(range(n0, len(bm.verts)))))
    bpy.data.meshes.remove(me)
out_me = bpy.data.meshes.new("Lyra_Decollete"); bm.to_mesh(out_me); bm.free()
for mt in sm.materials: out_me.materials.append(mt)
ob = bpy.data.objects.new("Lyra_Decollete", out_me)
for c in body.users_collection: c.objects.link(ob)
ob.parent = rig; ob.matrix_parent_inverse = Ai
for gname, ids in groups:
    g = ob.vertex_groups.new(name=gname); g.add(ids, 1.0, "REPLACE")
am = ob.modifiers.new("Armature", "ARMATURE"); am.object = rig; am.use_deform_preserve_volume = False
# normali: quelle del GLB non valgono più dopo scala/allargamento/spinta → ricalcolate (lisce, spigoli oltre SH_SHARP gradi)
with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob], selected_editable_objects=[ob]):
    try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception as e_: print("normali personalizzate:", e_)
ob.data.shade_smooth()
try: ob.data.set_sharp_from_angle(angle=math.radians(E("SH_SHARP", "40")))
except Exception as e_: print("spigoli:", e_)
if DEC < 0.999:
    dm = ob.modifiers.new("Alleggerisci", "DECIMATE"); dm.ratio = DEC
    with bpy.context.temp_override(object=ob, active_object=ob):
        bpy.ops.object.modifier_move_to_index(modifier="Alleggerisci", index=0)
        bpy.ops.object.modifier_apply(modifier="Alleggerisci")
bpy.data.objects.remove(src)
for mt in ob.data.materials:
    mt.name = "Lyra_Decollete_GLB"
    for n in mt.node_tree.nodes:
        if n.bl_idname == "ShaderNodeTexImage" and n.image:
            n.image.name = "Lyra_Decollete_colore"
            if not n.image.packed_file: n.image.pack()

# ---------- 6) controlli
pc = posed(ob)
print("SCARPE z min %.4f  altezza tacco esterno %.1f cm" % (pc[:, 2].min(), 100 * (pc[:, 2].max() - pc[:, 2].min())))
ob.data.calc_loop_triangles()
bvh = BVHTree.FromPolygons([Vector(x) for x in pc], [t.vertices[:] for t in ob.data.loop_triangles])
# pelle del piede che sta FUORI dalla scarpa ma sotto il bordo: raggio verso l'alto e verso il basso
out = 0; chk = 0
for X in sideX:
    for i in FOOT[X]["idx"]:
        p = Vector(co[i]); up_hit = bvh.ray_cast(p + UP * 1e-4, UP, 0.3); dn_hit = bvh.ray_cast(p - UP * 1e-4, -UP, 0.3)
        if dn_hit[0] is None: continue                  # non sopra la scarpa
        chk += 1
        if dn_hit[1].dot(UP) < 0: out += 1                 # la superficie sotto guarda in giù: pelle sotto la suola
print("PELLE SOTTO LA SOLETTA (compenetrazioni dal basso):", out, "su", chk)
tri = sum(len(p.vertices) - 2 for p in ob.data.polygons)
print("SCARPE triangoli", tri, "vertici", len(ob.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True); print("SALVATO", OUT)
