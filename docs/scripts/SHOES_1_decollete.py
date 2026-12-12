"""SHOES 1 — décolleté nere a punta con tacco a spillo, modellate in Blender sul piede di Lyra (realtime).

1) Posa da tacco: piede ruotato verso il basso di SH_ALPHA gradi attorno alla caviglia (asse laterale del piede),
   dita riportate orizzontali, tutto il personaggio rialzato (osso `hip`) finché l'avampiede poggia a SH_SOLE dal suolo.
2) Tomaia: guscio ricavato dalla pelle del piede in posa (stessi vertici di Genesis 9, spostati di SH_OFF lungo
   la normale), tagliata con una linea da décolleté (tallone alto SH_H_BACK, lati che scendono fino a SH_H_VAMP,
   scollo a U sul collo del piede a SH_S_VAMP della lunghezza), punta allungata e assottigliata (SH_TOE_EXT).
3) Tacco a spillo: tronco ellittico dal tallone al suolo, che si assottiglia rapidamente (punta SH_TIP).
4) Pesi copiati vertice per vertice dalla pelle (tacco = osso del piede); geometria riportata in posa di riposo
   con l'inverso dello skinning lineare, quindi le scarpe seguono lo scheletro come il corpo (anche nel GLB).
5) Spessore (solidify, SH_THK) applicato, materiale nero lucido `Lyra_Decollete_Nero`.
Il file di ingresso non viene modificato: si salva una nuova versione (SH_OUT).

Uso:
  blender.exe -b --enable-autoexec blender/realtime/lyra2_REALTIME_v66_L4_capelli_manuale.blend \
      --python docs/scripts/SHOES_1_decollete.py
"""
import bpy, bmesh, os, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
E = lambda k, d: float(os.environ.get(k, d))
OUT = os.path.join(WS, r"blender\realtime", os.environ.get("SH_OUT", "lyra2_REALTIME_v67_L4_scarpe.blend"))
ALPHA = math.radians(E("SH_ALPHA", "32"))
SOLE, OFF, THK = E("SH_SOLE", "0.005"), E("SH_OFF", "0.003"), E("SH_THK", "0.002")
H_BACK, H_VAMP, S_VAMP = E("SH_H_BACK", "0.055"), E("SH_H_VAMP", "0.026"), E("SH_S_VAMP", "0.60")
EXT, TOE_ZONE, PINCH, FLAT = E("SH_TOE_EXT", "0.022"), E("SH_TOE_ZONE", "0.045"), E("SH_PINCH", "0.0"), E("SH_FLAT", "0.3")
STEP, M_AROUND, TIP_Z, DEC, VLEN = E("SH_STEP", "0.008"), E("SH_M", "20"), E("SH_TIP_Z", "0.008"), E("SH_DEC", "1.0"), E("SH_VAMP_LEN", "0.12")
TIP, TOP_W, TOP_D =E("SH_TIP", "0.0045"), E("SH_TOP_W", "0.013"), E("SH_TOP_D", "0.017")
assert not os.path.exists(OUT), "file già esistente: non sovrascrivo " + OUT

rig = bpy.data.objects["Genesis 9"]; body = bpy.data.objects["Genesis 9 Mesh"]
A = rig.matrix_world.copy(); Ai = A.inverted()
UP = Vector((0, 0, 1))
vl = bpy.context.view_layer

# --- 0) vincoli su piedi e dita: disattivati (il realtime non ha vincoli; potrebbero limitare la posa)
muted = []
for pb in rig.pose.bones:
    if any(k in pb.name for k in ("foot", "toe", "metatarsal")):
        for c in pb.constraints:
            if not c.mute: c.mute = True; muted.append(pb.name)
print("VINCOLI DISATTIVATI:", sorted(set(muted)))
# il GLB usa skinning lineare: il corpo in Blender viene valutato allo stesso modo
for m in body.modifiers:
    if m.type == "ARMATURE": m.use_deform_preserve_volume = False

def posed(obj):
    sub = [m for m in obj.modifiers if m.type == "SUBSURF"]; st = [m.show_viewport for m in sub]
    for m in sub: m.show_viewport = False
    vl.update(); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    e = obj.evaluated_get(dg); me = e.to_mesh(); M = obj.matrix_world; R = M.to_3x3()
    co = np.array([M @ v.co for v in me.vertices]); nr = np.array([(R @ v.normal).normalized() for v in me.vertices])
    e.to_mesh_clear()
    for m, s in zip(sub, st): m.show_viewport = s
    return co, nr

def rot_world(pb, center, R):
    pb.matrix = Ai @ (Matrix.Translation(center) @ R.to_4x4() @ Matrix.Translation(-center) @ (A @ pb.matrix))
    vl.update()

# --- 1) posa da tacco
rest = np.array([body.matrix_world @ v.co for v in body.data.vertices])
for X in ("l", "r"):
    pf, pt = rig.pose.bones[X + "_foot"], rig.pose.bones[X + "_toes"]
    hf, ht = A @ pf.head, A @ pt.head
    f = Vector((ht.x - hf.x, ht.y - hf.y, 0)).normalized()
    toes_w = (A @ pt.matrix).copy()
    rot_world(pf, hf, Matrix.Rotation(ALPHA, 3, UP.cross(f)))
    nt = A @ pt.head                                           # dita: di nuovo orizzontali (rotazione originale)
    m = toes_w.copy(); m.translation = nt; pt.matrix = Ai @ m; vl.update()
    got = (A @ pt.matrix).to_3x3(); print("DITA", X, "errore rotazione", round(max(abs(a - b) for r1, r2 in zip(got, toes_w.to_3x3()) for a, b in zip(r1, r2)), 5))
co, nr = posed(body)
# avampiede = parte anteriore del piede (in riposo: y < y del metatarso)
front = (rest[:, 2] < 0.06) & (rest[:, 1] < -0.02) & (np.abs(rest[:, 0]) > 0.03)
dz = SOLE - co[front, 2].min()
hip = rig.pose.bones["hip"]
hip.matrix = Ai @ (Matrix.Translation((0, 0, dz)) @ (A @ hip.matrix)); vl.update()
co, nr = posed(body)
print("RIALZO hip %.4f m" % dz)

# --- 2) tomaia
S = {}
names = [g.name for g in body.vertex_groups]
deform = {b.name for b in rig.data.bones if b.use_deform}
VW = [[(names[g.group], g.weight) for g in v.groups if names[g.group] in deform and g.weight > 1e-4] for v in body.data.vertices]

def norm_w(ws):
    ws = sorted(ws, key=lambda x: -x[1])[:4]; s = sum(w for _, w in ws)
    return [(n, w / s) for n, w in ws]

shoe_bm = bmesh.new(); shoe_w = []; tgt = []; upper_ids = []      # posizioni in posa e pesi per vertice
report = {}
# pelle dei piedi in posa (per spingere l'involucro fuori dalla pelle)
fz = rest[:, 2] < 0.16
fpolys = [p_.vertices[:] for p_ in body.data.polygons if all(fz[v] for v in p_.vertices)]
bvh_body = BVHTree.FromPolygons([Vector(x) for x in co], fpolys)
inner_all = np.zeros(len(rest), bool)   # pelle ben dentro la scarpa (1 cm sotto il bordo)
for X, sx in (("l", 1), ("r", -1)):
    zone = (rest[:, 2] < 0.13) & (rest[:, 0] * sx > 0.03)
    idx = np.where(zone)[0]
    foot = idx[rest[idx, 2] < 0.05]
    y_heel, y_toe = rest[foot, 1].max(), rest[foot, 1].min(); z0 = rest[foot, 2].min()
    s = (y_heel - rest[:, 1]) / (y_heel - y_toe)
    zr = rest[:, 2] - z0
    def h(s_):
        if s_ < 0.3: return H_BACK
        if s_ < S_VAMP: return H_BACK + (H_VAMP - H_BACK) * (s_ - 0.3) / (S_VAMP - 0.3)
        return H_VAMP + (0.12 - H_VAMP) * min(1.0, (s_ - S_VAMP) / 0.07)
    cov = np.zeros(len(rest), bool)
    for i in idx:
        cov[i] = zr[i] < h(s[i]); inner_all[i] = zr[i] < h(s[i]) - 0.01
    # tomaia a SEZIONI: ogni SH_STEP lungo il piede si prende il contorno della pelle sotto la linea della scarpa
    # (funzione di supporto = involucro convesso, quindi niente solchi tra le dita e pianta piatta di traverso),
    # si leviga, si taglia esattamente all'altezza della linea da décolleté e si collegano le sezioni.
    heel_pt = Vector(co[foot[np.argmax(rest[foot, 1])]]); tip_i = foot[np.argmin(rest[foot, 1])]
    fwd = Vector(co[tip_i]) - heel_pt; fwd.z = 0; fwd.normalize(); lat = fwd.cross(UP)
    F_, L_ = np.array(fwd), np.array(lat)
    pts = np.array([i for i in idx if zr[i] < h(s[i]) + 0.015 or (s[i] > S_VAMP - 0.04 and zr[i] < 0.11)])
    ap = (co[pts] - np.array(heel_pt)) @ F_; lp = (co[pts] - np.array(heel_pt)) @ L_; zp = co[pts, 2]
    amin, amax = ap.min(), ap.max()
    NS = int((amax - amin) / STEP) + 1; a_s = np.linspace(amin + 0.003, amax - 0.002, NS)
    TH = np.linspace(-math.pi, math.pi, 73)[:-1]; U = np.stack([np.sin(TH), -np.cos(TH)], 1)    # θ=0 verso il basso
    C = np.zeros((NS, 2)); R = np.zeros((NS, len(TH)))
    for k, ak in enumerate(a_s):
        da = 0.006
        while True:
            sel = np.abs(ap - ak) < da
            if sel.sum() >= 12 or da > 0.02: break
            da *= 1.4
        q = np.stack([lp[sel], zp[sel]], 1); c = (q.min(0) + q.max(0)) / 2; C[k] = c
        R[k] = ((q - c) @ U.T).max(0) + OFF
    for _ in range(3):                                   # levigatura attorno e lungo il piede
        R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
        R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    # punta: le ultime sezioni si stringono verso l'asse della punta; poi sezioni di prolungamento fino al vertice
    c_tip = np.array([(Vector(co[tip_i]) - heel_pt).dot(lat), 0.0])
    secs = []                                            # (a, centro, raggi, quota linea)
    def Hs(a_):
        return h(float(np.clip((a_ - amin) / (amax - amin), 0, 1)))
    # nella zona dello scollo le sezioni sono 4 volte più fitte (interpolate), così il fondo della U viene rotondo
    fine = []
    for k in range(NS):
        k2 = min(k + 1, NS - 1); f1 = (a_s[k] - amin) / (amax - amin)
        sub = 4 if (k2 != k and S_VAMP - 0.03 <= f1 <= S_VAMP + VLEN + 0.01) else 1
        for q in range(sub):
            t = q / sub
            fine.append((a_s[k] + (a_s[k2] - a_s[k]) * t, C[k] * (1 - t) + C[k2] * t, R[k] * (1 - t) + R[k2] * t))
    for ak, c, r in fine:
        r = r.copy(); c = c.copy()
        if ak > amax - TOE_ZONE:
            u = (ak - (amax - TOE_ZONE)) / TOE_ZONE
            r = r * (1 - PINCH * u * u * np.abs(np.sin(TH)))          # stringe solo ai lati
        secs.append((ak, c, r, Hs(ak)))
    # dietro il tallone: due sezioni che si chiudono (contrafforte arrotondato)
    for f_, d_ in ((0.7, 0.003), (0.35, 0.005)):
        secs.insert(0, (a_s[0] - d_, C[0].copy(), R[0] * f_, Hs(a_s[0])))
    ak, c, r, _ = secs[-1]; zbot = c[1] - r[len(TH) // 2]
    tip_c = np.array([c_tip[0], zbot + TIP_Z])
    NE = 6
    for e in range(1, NE + 1):
        t = e / NE; f_ = (1 - 0.92 * t ** 0.9) * (1 - FLAT * t)
        secs.append((ak + EXT * t, c * (1 - t) + tip_c * t, r * f_, 1.0))
    # contorno tagliato alla linea: arco dal bordo sinistro, sotto la pianta, al bordo destro
    MM = int(M_AROUND); rows = []
    i0 = len(TH) // 2                                    # θ = 0 (in basso)
    def frac(a_): return float(np.clip((a_ - amin) / (amax - amin), 0, 1))
    CR = []
    for ak, c, r, H_ in secs:
        Zz = c[1] - r * np.cos(TH); hg = Zz - Zz[i0]
        def cross(direction):
            j = i0
            for _ in range(len(TH) // 2):
                jn = (j + direction) % len(TH)
                if hg[jn] >= H_:
                    t = (H_ - hg[j]) / (hg[jn] - hg[j] + 1e-12); return TH[j] + direction * t * (TH[1] - TH[0])
                j = jn
            return direction * math.pi
        CR.append([cross(-1), cross(1)])
    CR = np.array(CR)
    # scollo a U: dopo SH_S_VAMP l'angolo del bordo sale con continuità fino a chiudere la punta (lungo SH_VAMP_LEN)
    fr = np.array([frac(sc_[0]) for sc_ in secs]); kv = int(np.searchsorted(fr, S_VAMP)) - 1
    for k in range(len(secs)):
        if fr[k] > S_VAMP:
            u = min(1.0, (fr[k] - S_VAMP) / VLEN); g = math.sqrt(1 - u)   # fondo della U arrotondato (chiusura a tangente verticale)
            CR[k] = np.array([-math.pi, math.pi]) - (np.array([-math.pi, math.pi]) - CR[kv]) * g
    for _ in range(2):                                   # bordo senza scalini
        CR[1:kv] = (CR[:kv - 1] + 2 * CR[1:kv] + CR[2:kv + 1]) / 4
    for (ak, c, r, H_), (tl, tr) in zip(secs, CR):
        th = np.linspace(tl, tr, MM + 1)
        rr = np.interp(th, np.concatenate([TH - 2 * math.pi, TH, TH + 2 * math.pi]), np.concatenate([r, r, r]))
        base = heel_pt + fwd * float(ak)
        rows.append([base + lat * float(c[0] + rr_ * math.sin(t_)) + Vector((0, 0, float(c[1] - rr_ * math.cos(t_)) - base.z))
                     for t_, rr_ in zip(th, rr)])
    # posizione verticale: c[1] e Zz sono quote assolute (z mondo)
    vrows = []
    for row in rows:
        vr = []
        for p in row:
            vr.append(shoe_bm.verts.new(p)); tgt.append(p); upper_ids.append(len(tgt) - 1)
        vrows.append(vr)
    for k in range(len(vrows) - 1):
        for j in range(MM):
            shoe_bm.faces.new([vrows[k][j], vrows[k][j + 1], vrows[k + 1][j + 1], vrows[k + 1][j]])
    for row_i, end in ((0, heel_pt + fwd * float(secs[0][0] - 0.002) + lat * float(secs[0][1][0]) + Vector((0, 0, float(secs[0][1][1]) - heel_pt.z))),
                       (len(vrows) - 1, heel_pt + fwd * float(secs[-1][0] + 0.002) + Vector((0, 0, float(tip_c[1]) - heel_pt.z)) + lat * float(tip_c[0]))):
        cv = shoe_bm.verts.new(end); tgt.append(end); upper_ids.append(len(tgt) - 1)
        for j in range(MM):
            shoe_bm.faces.new([vrows[row_i][j], vrows[row_i][j + 1], cv])
    # pesi: media pesata (inverso della distanza) dei 4 vertici di pelle più vicini
    from mathutils.kdtree import KDTree
    cand = [i for i in idx if zr[i] < h(s[i]) + 0.03]
    kd = KDTree(len(cand))
    for n_, i in enumerate(cand): kd.insert(Vector(co[i]), n_)
    kd.balance()
    n_new = len(tgt) - len(shoe_w)
    for p in tgt[-n_new:]:
        acc = {}
        for (_, n_, d_) in kd.find_n(p, 4):
            for bn, w in VW[cand[n_]]: acc[bn] = acc.get(bn, 0) + w / (d_ + 1e-4)
        shoe_w.append(norm_w(list(acc.items())))
    used = cand
    P = {i: Vector(co[i]) for i in cand}
    # --- 3) tacco a spillo sotto il tallone
    back = [i for i in used if s[i] < 0.22]; zc = np.percentile([P[i].z for i in back], 25)
    seat = [i for i in back if P[i].z <= zc]
    Hc = Vector(np.mean([P[i] for i in seat], 0)); top = Hc + Vector((0, 0, 0.004)); tipc = Vector((Hc.x, Hc.y, 0.0))
    K, N = 12, 16; rings = []
    for k in range(K + 1):
        t = k / K; e_ = (1 - t) ** 2.4
        c = top.lerp(tipc, t); rw, rd = TIP + (TOP_W - TIP) * e_, TIP + (TOP_D - TIP) * e_
        ring = []
        for j in range(N):
            th = 2 * math.pi * j / N
            q = c + lat * (rw * math.cos(th)) + fwd * (rd * math.sin(th))
            ring.append(shoe_bm.verts.new(q)); shoe_w.append([(X + "_foot", 1.0)]); tgt.append(q)
        rings.append(ring)
    for k in range(K):
        for j in range(N):
            shoe_bm.faces.new([rings[k][j], rings[k][(j + 1) % N], rings[k + 1][(j + 1) % N], rings[k + 1][j]])
    cap = shoe_bm.verts.new(tipc); shoe_w.append([(X + "_foot", 1.0)]); tgt.append(tipc)
    for j in range(N):
        shoe_bm.faces.new([rings[K][j], rings[K][(j + 1) % N], cap])
    report[X] = dict(tomaia_vertici=len(used), tacco_cm=round(100 * (Hc.z), 1), punta_cm=round(100 * EXT, 1))
bmesh.ops.recalc_face_normals(shoe_bm, faces=shoe_bm.faces)

# --- 4) riporta in posa di riposo (inverso dello skinning lineare)
D = {b.name: rig.pose.bones[b.name].matrix @ b.matrix_local.inverted() for b in rig.data.bones if b.use_deform}
shoe_bm.verts.ensure_lookup_table()
for v, ws in zip(shoe_bm.verts, shoe_w):
    M = Matrix(((0,) * 4,) * 4)
    for n, w in ws: M = M + D[n] * w
    v.co = A @ (M.inverted() @ (Ai @ v.co))
me = bpy.data.meshes.new("Lyra_Decollete"); shoe_bm.to_mesh(me); shoe_bm.free()
for p in me.polygons: p.use_smooth = True
ob = bpy.data.objects.new("Lyra_Decollete", me)
for c in body.users_collection: c.objects.link(ob)
ob.parent = rig; ob.matrix_parent_inverse = A.inverted()
for i, ws in enumerate(shoe_w):
    for n, w in ws:
        g = ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n); g.add([i], w, "REPLACE")
am = ob.modifiers.new("Armature", "ARMATURE"); am.object = rig; am.use_deform_preserve_volume = False
# verifica: la scarpa in posa coincide con il guscio calcolato
pc, _ = posed(ob); err = np.abs(pc - np.array(tgt)).max(); print("ERRORE SKIN max %.5f m" % err)
# --- 5) alleggerimento della sola tomaia (il tacco resta intatto), spessore e materiale
gu = ob.vertex_groups.new(name="SH_tomaia"); gu.add(upper_ids, 1.0, "REPLACE")
bm2 = bmesh.new(); bm2.from_mesh(ob.data)        # cuciture delle sezioni chiuse (inizio = fine del contorno)
bmesh.ops.remove_doubles(bm2, verts=bm2.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
bm2.to_mesh(ob.data); bm2.free()
if DEC < 0.999:
    dm = ob.modifiers.new("Alleggerisci", "DECIMATE"); dm.ratio = DEC; dm.vertex_group = "SH_tomaia"
sm = ob.modifiers.new("Spessore", "SOLIDIFY"); sm.thickness = THK; sm.offset = -1; sm.use_even_offset = False
bpy.ops.object.select_all(action="DESELECT"); vl.objects.active = ob
with bpy.context.temp_override(object=ob, active_object=ob):
    for nm in [m.name for m in ob.modifiers if m.type in ("DECIMATE", "SOLIDIFY")]:
        bpy.ops.object.modifier_move_to_index(modifier=nm, index=0)
        bpy.ops.object.modifier_apply(modifier=nm)
ob.vertex_groups.remove(ob.vertex_groups["SH_tomaia"])
mat = bpy.data.materials.new("Lyra_Decollete_Nero"); mat.use_nodes = True
p = [n for n in mat.node_tree.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled"][0]
p.inputs["Base Color"].default_value = (0.012, 0.012, 0.014, 1); p.inputs["Roughness"].default_value = 0.24
ob.data.materials.append(mat)

# --- compenetrazioni: pelle coperta che esce dalla scarpa (raggio lungo la normale: dentro = 2 intersezioni)
pc, _ = posed(ob); tris = []
mm = ob.data; mm.calc_loop_triangles()
bvh = BVHTree.FromPolygons([Vector(x) for x in pc], [t.vertices[:] for t in mm.loop_triangles])
out = 0; chk = 0
covered = np.where(inner_all)[0]
for i in covered:
    o = Vector(co[i]); d = Vector(nr[i]); hits = 0; pos = o + d * 1e-5
    for _ in range(6):
        hit = bvh.ray_cast(pos, d, 0.05)
        if hit[0] is None: break
        hits += 1; pos = hit[0] + d * 1e-5
    chk += 1; out += (hits == 0 or hits % 2 == 1)
print("COMPENETRAZIONI piede (pelle bassa fuori dalla scarpa):", out, "su", chk)
tri = sum(len(p_.vertices) - 2 for p_ in ob.data.polygons)
print("SCARPE", report, "triangoli", tri, "vertici", len(ob.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True); print("SALVATO", OUT)
