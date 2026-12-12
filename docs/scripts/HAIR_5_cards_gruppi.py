"""HAIR 5 (L4, v08) — hair cards PER GRUPPI DI CIOCCHE con l'atlante cotto (HAIR_4_atlante.py).

Fase A (sul MASTER v11, sola lettura, non salvato): tutte le ciocche (tranne quelle che salgono)
ricampionate a K punti → k-means (radice + forma) in NCARD gruppi → per ogni gruppo curva media
e larghezza (dispersione laterale) → blender/realtime/<HAIR_NPZ>.
  blender.exe -b blender/master/lyra2_MASTER_v11_pelle.blend --python docs/scripts/HAIR_5_cards_gruppi.py

Fase B (sul realtime v19, salva una NUOVA versione): toglie le card v07, costruisce per ogni gruppo
- card ESTERNA: 3 vertici in larghezza, sezione curva (centro più in fuori), colonne 0..5 dell'atlante;
- card INTERNA: più larga, più vicina allo scalpo, colonne 6..7 (più scure e dense) → niente buchi;
punti tenuti fuori da corpo e abito, normali morbide radiali, skin sull'osso head, stesso nome
del materiale (il viewer lo riconosce: ritaglio + alpha-to-coverage).
  blender.exe -b blender/realtime/lyra2_REALTIME_v19_L4_capelli.blend --python docs/scripts/HAIR_5_cards_gruppi.py
Variabili: HAIR_NPZ, HAIR_OUT, HAIR_ATLAS, HAIR_NCARD (420), HAIR_K (16), HAIR_WMUL (2.6), HAIR_WMAX (0.045),
           HAIR_INNER (1), HAIR_BEND (0.18), HAIR_VOL (0.003)
"""
import bpy, os, math
import numpy as np

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
NPZ = os.path.join(WS, r"blender\realtime", os.environ.get("HAIR_NPZ", "lyra2_capelli_gruppi_v08.npz"))
NCARD, K = int(os.environ.get("HAIR_NCARD", "420")), int(os.environ.get("HAIR_K", "16"))
fp = bpy.data.filepath

def resample(p, k):
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    t = np.linspace(0, d[-1], k)
    return np.stack([np.interp(t, d, p[:, j]) for j in range(3)], 1)

if fp.endswith("lyra2_MASTER_v11_pelle.blend"):
    # ---------------- FASE A ----------------
    if os.path.exists(NPZ): raise SystemExit("Esiste già: " + NPZ)
    hair = bpy.data.objects["Lyra_Capelli_RosaPerla"]; cv = hair.data
    P = np.empty(len(cv.points) * 3, np.float32); cv.attributes["position"].data.foreach_get("vector", P)
    M = np.array(hair.matrix_world); P = (P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]).astype(np.float64)
    off = np.empty(len(cv.curves) + 1, np.int32); cv.curve_offset_data.foreach_get("value", off)
    rig = bpy.data.objects["Genesis 9"]; head = np.array(rig.matrix_world @ rig.data.bones["head"].head_local)
    S = []; keep = []
    for i in range(len(off) - 1):
        p = P[off[i]:off[i + 1]]
        if p[:, 2].max() - p[0, 2] >= 0.012: continue
        S.append(resample(p, 24)); keep.append(i)
    S = np.array(S); NS = len(S)
    print("ciocche usate", NS)
    Fi = [0, 6, 14, 23]; Wf = [3.0, 1.6, 1.0, 0.7]
    X = np.concatenate([S[:, f] * w for f, w in zip(Fi, Wf)], 1)
    rng = np.random.default_rng(5)
    C = X[rng.choice(NS, NCARD, replace=False)]
    for it in range(14):
        lab = np.empty(NS, np.int32)
        for a in range(0, NS, 4000):
            d = ((X[a:a + 4000, None, :] - C[None]) ** 2).sum(-1); lab[a:a + 4000] = d.argmin(1)
        for j in range(NCARD):
            m = lab == j
            C[j] = X[m].mean(0) if m.any() else X[rng.integers(NS)]
    cnt = np.bincount(lab, minlength=NCARD)
    c = head + np.array([0, 0, 0.08])
    means, widths = [], []
    for j in range(NCARD):
        G = S[lab == j]
        if len(G) < 8: continue
        mean = G.mean(0)
        t = np.gradient(mean, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
        ax = np.stack([np.full(24, c[0]), np.full(24, c[1]), np.minimum(mean[:, 2], c[2])], 1)
        r = mean - ax; r /= np.linalg.norm(r, axis=1)[:, None] + 1e-9
        sd = np.cross(t, r); sd /= np.linalg.norm(sd, axis=1)[:, None] + 1e-9
        u = np.einsum("nkj,kj->nk", G - mean[None], sd)
        sig = np.sqrt((u ** 2).mean(0))
        means.append(mean); widths.append(sig)
    np.savez_compressed(NPZ, means=np.array(means, np.float32), sig=np.array(widths, np.float32),
                        counts=cnt[cnt >= 8], head=head)
    print("SALVATO", NPZ, "gruppi", len(means), "fili per gruppo min/med/max", cnt.min(), int(np.median(cnt)), cnt.max())
    raise SystemExit(0)

# ---------------- FASE B ----------------
assert fp.endswith("lyra2_REALTIME_v19_L4_capelli.blend"), fp
OUT = os.path.join(WS, r"blender\realtime", os.environ.get("HAIR_OUT", "lyra2_REALTIME_v21_L4_capelli.blend"))
if os.path.exists(OUT): raise SystemExit("Esiste già: non sovrascrivo " + OUT)
ATLAS = os.path.join(WS, r"exports\glb\textures_capelli", os.environ.get("HAIR_ATLAS", "capelli_atlas_v08_d.png"))
WMUL, WMAX = float(os.environ.get("HAIR_WMUL", "2.6")), float(os.environ.get("HAIR_WMAX", "0.045"))
BEND, VOL = float(os.environ.get("HAIR_BEND", "0.18")), float(os.environ.get("HAIR_VOL", "0.003"))
INNER = os.environ.get("HAIR_INNER", "1") == "1"
VOLS = float(os.environ.get("HAIR_VOLS", "0"))
NCOL, NOUT = 8, 6
VEND = float(os.environ.get("HAIR_VEND", "0.95"))   # la card usa l'atlante da 0 a VEND (punte dentro la card)

d = np.load(NPZ); MEANS = d["means"].astype(np.float64); SIG = d["sig"].astype(np.float64); head = d["head"]
# collo libero (come HAIR_2 HAIR_NECK, feedback Quest v03 e v08): i gruppi che passano davanti/ai lati
# del collo vengono spostati dietro la nuca, con passaggio graduale; il resto della ciocca segue
if os.environ.get("HAIR_NECK", "1") == "1":
    z0, z1 = head[2] - 0.22, head[2] - float(os.environ.get("HAIR_NECK_TOP", "0.01"))
    ymin = head[1] + float(os.environ.get("HAIR_NECK_Y", "0.05")); XW = float(os.environ.get("HAIR_NECK_X", "0.09"))
    moved = 0
    for g in range(len(MEANS)):
        off_ = 0.0; touched = False; offs = []
        for k in range(MEANS.shape[1]):
            x = MEANS[g, k, 0] - head[0]
            wx = np.clip((XW - abs(x)) / 0.035, 0, 1)
            if z0 < MEANS[g, k, 2] < z1 and wx > 0 and MEANS[g, k, 1] + off_ < ymin:
                off_ = max(off_, (ymin - MEANS[g, k, 1]) * wx); touched = True
            offs.append(off_)
        offs = np.array(offs)                          # spostamento ammorbidito: niente gomiti nella ciocca
        offs = np.maximum(offs, np.convolve(np.pad(offs, (4, 0), mode="edge"), np.ones(5) / 5, "valid"))
        offs = np.convolve(np.pad(offs, (2, 2), mode="edge"), np.ones(5) / 5, "valid")
        MEANS[g, :, 1] += offs
        moved += touched
    print("gruppi spostati dietro il collo:", moved)
# capelli più lunghi (riferimento: metà schiena): sotto la quota zs la ciocca si allunga in verticale
# di HAIR_LEN (onde comprese); poi la curva media viene tenuta fuori da corpo e abito
LEN = float(os.environ.get("HAIR_LEN", "1.0"))
if LEN != 1.0:
    from mathutils.bvhtree import BVHTree as _B
    from mathutils import Vector as _Vv
    zs = head[2] - float(os.environ.get("HAIR_LEN_Z", "0.12"))
    MEANS[:, :, 2] = np.where(MEANS[:, :, 2] < zs, zs - (zs - MEANS[:, :, 2]) * LEN, MEANS[:, :, 2])
    dg0 = bpy.context.evaluated_depsgraph_get(); np_ = 0
    cols = []
    for oname in ("Genesis 9 Mesh", "Dancing Queen Dress Mesh"):
        ob_ = bpy.data.objects[oname]; cols.append((_B.FromObject(ob_.evaluated_get(dg0), dg0), ob_.matrix_world.copy()))
    low = MEANS[:, :, 2] < zs
    def _lp(A, n):
        A = A.copy()
        for _ in range(n): A[:, 1:-1] = 0.25 * A[:, :-2] + 0.5 * A[:, 1:-1] + 0.25 * A[:, 2:]
        return A
    WAVES = MEANS - _lp(MEANS, 6)        # onde (alta frequenza) da rimettere dopo la levigatura
    for it in range(int(os.environ.get("HAIR_LEN_IT", "4"))):   # spinta fuori + levigatura, alternate: niente zig-zag
        for bvh_, M_ in cols:
            Mi_ = M_.inverted(); N_ = M_.to_3x3()
            for g in range(len(MEANS)):
                for k in range(MEANS.shape[1]):
                    if not low[g, k]: continue
                    hit = bvh_.find_nearest(Mi_ @ _Vv(MEANS[g, k]), 0.10)
                    if hit[0] is None: continue
                    hp = np.array(M_ @ hit[0]); n = np.array(N_ @ hit[1]); n /= np.linalg.norm(n) + 1e-9
                    dd = float(np.dot(MEANS[g, k] - hp, n))
                    if dd < 0.012: MEANS[g, k] += n * (0.012 - dd); np_ += 1
        sm = MEANS.copy(); sm[:, 1:-1] = 0.25 * MEANS[:, :-2] + 0.5 * MEANS[:, 1:-1] + 0.25 * MEANS[:, 2:]
        MEANS = np.where(low[..., None], sm, MEANS)
        # niente ciocche tra braccio e busto (feedback v11): sotto l'ascella restano entro la larghezza del busto
        XC = float(os.environ.get("HAIR_XCLAMP", "0.135"))
        if XC > 0:
            xmax = np.interp(MEANS[:, :, 2], [head[2] - 0.32, head[2] - 0.20], [XC, 0.25])
            dx = MEANS[:, :, 0] - head[0]
            MEANS[:, :, 0] = head[0] + np.sign(dx) * np.minimum(np.abs(dx), xmax)
    MEANS = MEANS + WAVES * low[..., None] * float(os.environ.get("HAIR_LEN_WAVE", "0.9"))
    print("allungamento", LEN, "sotto z", round(zs, 3), "punti spinti fuori", np_)
# capelli LISCI (richiesta utente 2026-11-24): tolte le onde dal mento in giù (la calotta resta com'è);
# con HAIR_LEN_WAVE=0 la parte allungata è già liscia, qui si liscia anche il tratto tra tempie e mento
STRAIGHT = float(os.environ.get("HAIR_STRAIGHT", "0"))
if STRAIGHT > 0:
    A = MEANS.copy()
    for _ in range(int(os.environ.get("HAIR_STRAIGHT_N", "8"))): A[:, 1:-1] = 0.25 * A[:, :-2] + 0.5 * A[:, 1:-1] + 0.25 * A[:, 2:]
    wz = np.clip((head[2] - 0.02 - MEANS[:, :, 2]) / 0.08, 0, 1)[..., None] * STRAIGHT
    MEANS = MEANS * (1 - wz) + A * wz
    print("capelli lisciati", STRAIGHT)
# fuori dalla testa con un controllo radiale robusto (la lisciatura "taglia" la curva del cranio):
# raggio dall'esterno verso l'asse della testa; se la ciocca è più interna della pelle + margine, esce
if os.environ.get("HAIR_RADIAL", "1") == "1":
    from mathutils.bvhtree import BVHTree as _B3
    from mathutils import Vector as _V3
    _bo = bpy.data.objects["Genesis 9 Mesh"]; _dg = bpy.context.evaluated_depsgraph_get()
    _bvh = _B3.FromObject(_bo.evaluated_get(_dg), _dg); _M = _bo.matrix_world; _Mi = _M.inverted()
    RM = float(os.environ.get("HAIR_RADIAL_M", "0.004")); hc = head + np.array([0, 0.0, 0.03])
    def radial_out(q, m):
        d = q - np.array([hc[0], hc[1], q[2]]); r = np.linalg.norm(d)
        if r < 1e-6: return q
        d /= r; o = _V3((hc[0] + d[0] * 0.4, hc[1] + d[1] * 0.4, q[2]))
        hit = _bvh.ray_cast(_Mi @ o, (_Mi.to_3x3() @ _V3((-d[0], -d[1], 0))).normalized(), 0.45)
        if hit[0] is None: return q
        hs = np.array(_M @ hit[0]); rs = np.linalg.norm(hs[:2] - hc[:2])
        return q if r >= rs + m else np.array([hc[0] + d[0] * (rs + m), hc[1] + d[1] * (rs + m), q[2]])
    nr_ = 0
    for g in range(len(MEANS)):
        for k in range(1, MEANS.shape[1]):
            if MEANS[g, k, 2] < head[2] - 0.12: continue
            q2 = radial_out(MEANS[g, k], RM)
            if q2 is not MEANS[g, k] and np.any(q2 != MEANS[g, k]): MEANS[g, k] = q2; nr_ += 1
    print("punti riportati fuori dalla testa (radiale):", nr_)
# PETTINATI DIETRO LE SPALLE (richiesta utente 2026-11-24: "liscia tutti i capelli, come se fosse ben pettinata,
# ben sdraiati dietro le spalle; non voglio che i capelli attraversino la pelle e il vestito").
# La parte sulla calotta resta; dall'ancora in giù ogni ciocca viene "drappeggiata": lunghezze dei tratti
# conservate (follow-the-leader), gravità, spinta all'indietro, appoggio sulla schiena a strati, sempre fuori
# da corpo e abito con margine.
FILLS = set()
TRUNC = {}                                  # gruppo -> lunghezza massima della card (ciocche davanti tagliate)
if os.environ.get("HAIR_COMB") == "1":
    from mathutils.bvhtree import BVHTree as _B2
    from mathutils import Vector as _V2
    dgc = bpy.context.evaluated_depsgraph_get()
    COL = []
    for oname in ("Genesis 9 Mesh", "Dancing Queen Dress Mesh"):
        ob_ = bpy.data.objects[oname]; COL.append((_B2.FromObject(ob_.evaluated_get(dgc), dgc), ob_.matrix_world.copy()))
    hz, hy = head[2], head[1]
    ZA = hz + float(os.environ.get("HAIR_COMB_ZA", "0.02"))     # ancora: sotto questa quota la ciocca si pettina
    MARG = float(os.environ.get("HAIR_COMB_MARGIN", "0.010"))
    LAYER = float(os.environ.get("HAIR_COMB_LAYER", "0.016"))
    roots_z = MEANS[:, 0, 2]; rz = (roots_z - roots_z.min()) / max(1e-6, np.ptp(roots_z))
    def outside(q, m):
        for bvh_, M_ in COL:
            Mi_ = M_.inverted(); N_ = M_.to_3x3()
            hit = bvh_.find_nearest(Mi_ @ _V2(q), 0.12)
            if hit[0] is None: continue
            hp = np.array(M_ @ hit[0]); n = np.array(N_ @ hit[1]); n /= np.linalg.norm(n) + 1e-9
            dd = float(np.dot(q - hp, n))
            if dd < m: q = q + n * (m - dd)
        return q
    def back_y(x, z):
        best = None
        for bvh_, M_ in COL:
            Mi_ = M_.inverted()
            o = Mi_ @ _V2((x, hy + 0.6, z)); dvec = (Mi_.to_3x3() @ _V2((0, -1, 0))).normalized()
            hit = bvh_.ray_cast(o, dvec, 1.0)
            if hit[0] is not None:
                yv = (M_ @ hit[0]).y; best = yv if best is None else max(best, yv)
        return best
    NK = MEANS.shape[1]
    cx, cy = head[0], head[1] + float(os.environ.get("HAIR_COMB_CY", "0.0"))
    ZG = hz - float(os.environ.get("HAIR_COMB_ZG", "0.12"))     # "porta" sulla nuca
    XG = float(os.environ.get("HAIR_COMB_XG", "0.085")); XB = float(os.environ.get("HAIR_COMB_XB", "0.14"))
    for g in range(len(MEANS)):
        p = MEANS[g].copy()
        seg = np.linalg.norm(np.diff(p, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)])
        above = np.nonzero(p[:, 2] > ZA)[0]
        if len(above) and above.max() >= NK - 1: continue
        ka = int(above.max()) if len(above) else 0
        m_g = MARG + LAYER * rz[g]
        pa = p[ka]; sgn = 1.0 if pa[0] >= cx else -1.0
        # ciocche che incorniciano il viso (richiesta utente su v15): quelle davanti all'orecchio restano davanti,
        # lisce, e si tagliano all'altezza del petto alto
        if os.environ.get("HAIR_COMB_FRONT", "0") == "1" and pa[1] < cy - float(os.environ.get("HAIR_COMB_FY", "0.02"))                 and abs(pa[0] - cx) < 0.11:
            zc = hz - float(os.environ.get("HAIR_COMB_FZ", "0.30"))
            low_ = np.nonzero(p[:, 2] < zc)[0]
            if len(low_):
                k1 = int(low_[0]); z0_, z1_ = p[k1 - 1, 2], p[k1, 2]
                TRUNC[g] = cum[k1 - 1] + (cum[k1] - cum[k1 - 1]) * (z0_ - zc) / max(1e-6, z0_ - z1_)
            continue
        xg = float(np.clip((pa[0] - cx) * float(os.environ.get("HAIR_COMB_XF", "0.7")), -XG, XG))
        yb = back_y(cx + xg, ZG); yg = (yb if yb is not None else cy + 0.08) + m_g
        th_a = math.atan2(pa[1] - cy, pa[0] - cx); th_g = math.atan2(yg - cy, xg)
        if sgn < 0:                                             # lato sinistro: si gira passando da 180°
            th_a %= 2 * math.pi; th_g %= 2 * math.pi
        else:                                                   # lato destro: si gira passando da 0°
            if th_a > math.pi / 2 + 0.3: th_a -= 2 * math.pi
        ra = math.hypot(pa[0] - cx, pa[1] - cy); rg = math.hypot(xg, yg - cy)
        path = [pa]
        for t in np.linspace(0, 1, 40)[1:]:                     # giro attorno alla testa fino alla nuca
            e = t * t * (3 - 2 * t)                                   # scende e passa dietro la spalla insieme
            th = th_a + (th_g - th_a) * e; r = ra + (rg - ra) * e
            q = np.array([cx + r * math.cos(th), cy + r * math.sin(th), pa[2] + (ZG - pa[2]) * t])
            path.append(outside(q, m_g))
        need = cum[-1] - cum[ka]
        z = ZG; xs = xg; s_ = 0.0
        while s_ < need + 0.05:                                 # poi giù, dritta sulla schiena
            z -= 0.02; s_ += 0.02
            f = min(s_ / 0.15, 1.0)
            x = float(np.clip(xg * (1 + 0.6 * f), -XB, XB))
            yb = back_y(cx + x, z); y = (yb if yb is not None else path[-1][1]) + m_g
            path.append(outside(np.array([cx + x, y, z]), m_g))
        path = np.array(path)
        for _ in range(3): path[1:-1] = 0.25 * path[:-2] + 0.5 * path[1:-1] + 0.25 * path[2:]
        dp = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
        tgt = cum[ka:] - cum[ka]
        p[ka:] = np.stack([np.interp(tgt, dp, path[:, j]) for j in range(3)], 1)
        for k in range(ka + 1, NK): p[k] = outside(p[k], m_g)
        MEANS[g] = p
    print("capelli pettinati dietro le spalle: gruppi", len(MEANS), "ancora z", round(ZA, 3), "ciocche davanti", len(TRUNC))
old = bpy.data.objects.get("Lyra_Capelli_Cards")
mat = old.data.materials[0]
bpy.data.objects.remove(old, do_unlink=True)
c = head + np.array([0, 0, 0.08])
rng = np.random.default_rng(3)
verts, faces, uvs = [], [], []
v = np.linspace(0, 1, K)
CURL_A = float(os.environ.get("HAIR_CURL_A", "0"))           # ricci solo in fondo: ampiezza (m)
if CURL_A > 0 or os.environ.get("HAIR_TIPDENSE") == "1":    # più punti verso la punta (ricci definiti)
    v = 0.3 * v + 0.7 * (1 - (1 - v) ** 2)

def frame(p):
    t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    ax = np.stack([np.full(len(p), c[0]), np.full(len(p), c[1]), np.minimum(p[:, 2], c[2])], 1)
    r = p - ax; r /= np.linalg.norm(r, axis=1)[:, None] + 1e-9
    sd = np.cross(t, r); sd /= np.linalg.norm(sd, axis=1)[:, None] + 1e-9
    r = np.cross(sd, t); r /= np.linalg.norm(r, axis=1)[:, None] + 1e-9   # ortogonale alla ciocca
    return t, r, sd

def card(p, r, sd, w, lift, col, vend=None, idx=None):
    vend = VEND if vend is None else vend
    if idx is not None:                                       # card con meno punti (strato interno)
        return _card(p[idx], r[idx], sd[idx], w[idx], lift[idx], col, vend, v[idx])
    return _card(p, r, sd, w, lift, col, vend, v)

def _card(p, r, sd, w, lift, col, vend, vv):
    K = len(p)
    base = len(verts); u0, u1 = col / NCOL, (col + 1) / NCOL
    for k in range(K):
        q = p[k] + r[k] * lift[k]
        verts.append(q - sd[k] * w[k] / 2)
        verts.append(q + r[k] * BEND * w[k])                 # centro più in fuori: sezione curva
        verts.append(q + sd[k] * w[k] / 2)
    for k in range(K - 1):
        a = base + 3 * k
        for j in range(2):
            faces.append((a + j, a + j + 1, a + j + 4, a + j + 3))
            uj0, uj1 = u0 + (u1 - u0) * j / 2, u0 + (u1 - u0) * (j + 1) / 2
            uvs.extend([(uj0, 1 - vend * vv[k]), (uj1, 1 - vend * vv[k]), (uj1, 1 - vend * vv[k + 1]), (uj0, 1 - vend * vv[k + 1])])

# TAGLIO (richiesta utente su v16, disegni sul viewer): retro a V (più lungo al centro, corto ai lati),
# ciocche davanti tagliate sul petto con le punte girate un po' verso il centro
FRONT_IN = {}
if os.environ.get("HAIR_VCUT", "0") == "1":
    hz_ = head[2]
    ZC = hz_ - float(os.environ.get("HAIR_VCUT_C", "0.60"))    # punta della V (centro schiena, cintura)
    ZS = hz_ - float(os.environ.get("HAIR_VCUT_S", "0.38"))    # lati (fondo delle scapole)
    XS = float(os.environ.get("HAIR_VCUT_X", "0.13"))
    UPOW = float(os.environ.get("HAIR_VCUT_POW", "1.0"))       # 1 = V, 2 = U (fondo arrotondato)
    ZF = hz_ - float(os.environ.get("HAIR_FRONT_CUT", "0.33")) # ciocche davanti: altezza del taglio
    nb = nf = 0
    from mathutils.bvhtree import BVHTree as _B5
    from mathutils import Vector as _V5
    _dg5 = bpy.context.evaluated_depsgraph_get(); _COL5 = []
    for oname in ("Genesis 9 Mesh", "Dancing Queen Dress Mesh"):
        ob_ = bpy.data.objects[oname]; _COL5.append((_B5.FromObject(ob_.evaluated_get(_dg5), _dg5), ob_.matrix_world.copy()))
    def _settle(q, zp, m=0.012, its=4):
        """ciocca allungata: spinta fuori da corpo/abito e levigatura alternate (niente zig-zag sul seno)"""
        low = q[:, 2] < zp
        for _ in range(its):
            for k in range(1, len(q)):
                if not low[k]: continue
                for bvh_, M_ in _COL5:
                    Mi_ = M_.inverted(); N_ = M_.to_3x3(); hit = bvh_.find_nearest(Mi_ @ _V5(q[k]), 0.10)
                    if hit[0] is None: continue
                    hp = np.array(M_ @ hit[0]); n = np.array(N_ @ hit[1]); n /= np.linalg.norm(n) + 1e-9
                    dd = float(np.dot(q[k] - hp, n))
                    if dd < m: q[k] = q[k] + n * (m - dd)
            sm = q.copy(); sm[1:-1] = 0.25 * q[:-2] + 0.5 * q[1:-1] + 0.25 * q[2:]
            q = np.where(low[:, None], sm, q)
        return q
    for g in range(len(MEANS)):
        q = MEANS[g]; cum_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        front = q[-1, 1] < head[1] - 0.03
        if front:
            ztip = np.full(len(q), ZF); FRONT_IN[g] = 1.0 if q[-1, 0] >= head[0] else -1.0
            ZP = hz_ - 0.12                                   # punte davanti tutte alla stessa linea (allunga se corta)
            if os.environ.get("HAIR_FRONT_EVEN", "0") == "1" and ZF < q[-1, 2] < ZP - 0.02:
                f = (ZP - ZF + 0.01) / (ZP - q[-1, 2])
                q[:, 2] = np.where(q[:, 2] < ZP, ZP - (ZP - q[:, 2]) * f, q[:, 2])
                q = _settle(q, ZP); MEANS[g] = q
                cum_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        else:
            ztip = ZC + np.clip(np.abs(q[:, 0] - head[0]) / XS, 0, 1) ** UPOW * (ZS - ZC)
            ZP = hz_ - 0.15                                   # sotto questa quota la ciocca liscia si allunga in verticale
            zt = float(ZC + np.clip(abs(q[-1, 0] - head[0]) / XS, 0, 1) ** UPOW * (ZS - ZC))
            if q[-1, 2] > zt and q[-1, 2] < ZP - 0.02:
                f = (ZP - zt + 0.01) / (ZP - q[-1, 2])
                q[:, 2] = np.where(q[:, 2] < ZP, ZP - (ZP - q[:, 2]) * f, q[:, 2]); MEANS[g] = q
                cum_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
                ztip = ZC + np.clip(np.abs(q[:, 0] - head[0]) / XS, 0, 1) ** UPOW * (ZS - ZC)
        below = np.nonzero((q[:, 2] < ztip) & (np.arange(len(q)) > 0))[0]
        if len(below):
            k1 = int(below[0]); a0, a1 = q[k1 - 1, 2] - ztip[k1 - 1], q[k1, 2] - ztip[k1]
            TRUNC[g] = min(TRUNC.get(g, 1e9), cum_[k1 - 1] + (cum_[k1] - cum_[k1 - 1]) * a0 / max(1e-6, a0 - a1))
            nf += front; nb += (not front)
    print("taglio: ciocche davanti tagliate", nf, "retro a V tagliate", nb, "davanti totali", len(FRONT_IN))
# CIOCCHE DEL VISO (disegni dell'utente su v17): dalla riga, lungo il viso, poi dritte sul petto,
# vicine al centro (x ≈ ±HAIR_FACE_X), tagliate all'altezza del seno con punta netta
FACE = set()
if os.environ.get("HAIR_FACELOCK", "0") == "1":
    from mathutils.bvhtree import BVHTree as _B4
    from mathutils import Vector as _V4
    _dg4 = bpy.context.evaluated_depsgraph_get(); COL4 = []
    for oname in ("Genesis 9 Mesh", "Dancing Queen Dress Mesh"):
        ob_ = bpy.data.objects[oname]; COL4.append((_B4.FromObject(ob_.evaluated_get(_dg4), _dg4), ob_.matrix_world.copy()))
    def _out4(q, m):
        for bvh_, M_ in COL4:
            Mi_ = M_.inverted(); N_ = M_.to_3x3(); hit = bvh_.find_nearest(Mi_ @ _V4(q), 0.08)
            if hit[0] is None: continue
            hp = np.array(M_ @ hit[0]); n = np.array(N_ @ hit[1]); n /= np.linalg.norm(n) + 1e-9
            dd = float(np.dot(q - hp, n))
            if dd < m: q = q + n * (m - dd)
        return q
    def _front_y(x, z):
        best = None
        for bvh_, M_ in COL4:
            Mi_ = M_.inverted(); o = Mi_ @ _V4((x, head[1] - 0.6, z)); d = (Mi_.to_3x3() @ _V4((0, 1, 0))).normalized()
            hit = bvh_.ray_cast(o, d, 0.9)
            if hit[0] is not None:
                yv = (M_ @ hit[0]).y; best = yv if best is None else min(best, yv)
        return best
    hz4, cx4 = head[2], head[0]
    FX = float(os.environ.get("HAIR_FACE_X", "0.078")); FZE = hz4 - float(os.environ.get("HAIR_FACE_Z", "0.36"))
    FM = float(os.environ.get("HAIR_FACE_M", "0.012")); ZA4 = hz4 + float(os.environ.get("HAIR_FACE_ZA", "0.02"))
    for g in range(len(MEANS)):
        q = MEANS[g]; rx = q[0, 0] - cx4
        if not (q[0, 1] < head[1] - float(os.environ.get("HAIR_FACE_RY", "0.05")) and 0.008 < abs(rx) < float(os.environ.get("HAIR_FACE_RX", "0.06"))): continue
        above = np.nonzero(q[:, 2] > ZA4)[0]
        if not len(above): continue
        ka = int(above.max()); pa = q[ka]; sg = 1.0 if rx >= 0 else -1.0
        path = [q[i] for i in range(ka + 1)]; z = pa[2]; yprev = pa[1]; x0 = pa[0]
        while z > FZE:
            z -= 0.01
            t = min(1.0, (pa[2] - z) / 0.10); e = t * t * (3 - 2 * t)
            x = x0 + (cx4 + sg * FX - x0) * e
            yf = _front_y(x, z); y = min(yprev, (yf - FM) if yf is not None else yprev)
            qq = _out4(np.array([x, y, z]), FM); yprev = qq[1]; path.append(qq)
        path = np.array(path)
        for _ in range(2): path[ka + 1:-1] = 0.25 * path[ka:-2] + 0.5 * path[ka + 1:-1] + 0.25 * path[ka + 2:]
        dp = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
        tt = np.linspace(0, dp[-1], q.shape[0])
        MEANS[g] = np.stack([np.interp(tt, dp, path[:, j]) for j in range(3)], 1)
        FACE.add(g); TRUNC[g] = 1e9; FRONT_IN.pop(g, None)
    # ciocche LATERALI davanti alle spalle (disegni dell'utente su v19): i gruppi che all'altezza dell'orecchio
    # stanno sul lato della testa scendono davanti alla spalla fino al petto, più esterni delle ciocche del viso
    if os.environ.get("HAIR_SIDE_FRONT", "0") == "1":
        SX = float(os.environ.get("HAIR_SIDE_X", "0.12")); ns = 0
        SIDE_FILL = []
        SY0, SY1 = float(os.environ.get("HAIR_SIDE_Y0", "-0.035")), float(os.environ.get("HAIR_SIDE_Y1", "0.015"))
        for g in range(len(MEANS)):
            if g in FACE: continue
            q = MEANS[g]; ze = hz4 + 0.0
            kz = int(np.argmin(np.abs(q[:, 2] - ze)))
            if abs(q[kz, 2] - ze) > 0.02: continue
            if not (SY0 < q[kz, 1] - head[1] < SY1 and abs(q[kz, 0] - cx4) > 0.06): continue
            above = np.nonzero(q[:, 2] > ze)[0]
            if not len(above): continue
            ka = int(above.max()); pa = q[ka]; sg = 1.0 if pa[0] >= cx4 else -1.0
            if os.environ.get("HAIR_SIDE_FILL", "0") == "1" and ns % int(os.environ.get("HAIR_SIDE_FILL_STEP", "2")) == 0:   # copia dietro la spalla (riempie il buco su spalla/collo)
                SIDE_FILL.append((q.copy(), TRUNC.get(g), SIG[g].copy()))
            path = [q[i] for i in range(ka + 1)]; z = pa[2]; yprev = pa[1]; x0 = pa[0]
            xt = cx4 + sg * (SX + float(rng.uniform(-0.015, 0.015)))
            while z > FZE:
                z -= 0.01
                t = min(1.0, (pa[2] - z) / 0.14); e = t * t * (3 - 2 * t)
                x = x0 + (xt - x0) * e
                yf = _front_y(x, z); y = min(yprev, (yf - FM) if yf is not None else yprev)
                qq = _out4(np.array([x, y, z]), FM); yprev = qq[1]; path.append(qq)
            path = np.array(path)
            for _ in range(2): path[ka + 1:-1] = 0.25 * path[ka:-2] + 0.5 * path[ka + 1:-1] + 0.25 * path[ka + 2:]
            dp = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
            tt = np.linspace(0, dp[-1], q.shape[0])
            MEANS[g] = np.stack([np.interp(tt, dp, path[:, j]) for j in range(3)], 1)
            TRUNC[g] = 1e9; FRONT_IN[g] = sg; ns += 1
        print("ciocche laterali davanti alle spalle:", ns)
        if SIDE_FILL:                                   # aggiunte in fondo: i gruppi esistenti non cambiano
            n0 = len(MEANS); FILLS.update(range(n0, n0 + len(SIDE_FILL)))
            MEANS = np.concatenate([MEANS, np.array([f_[0] for f_ in SIDE_FILL])], 0)
            SIG = np.concatenate([SIG, np.array([f_[2] for f_ in SIDE_FILL])], 0)
            for i_, (_, tr_, _s) in enumerate(SIDE_FILL):
                if tr_ is not None: TRUNC[n0 + i_] = tr_
            print("copie dietro la spalla (riempimento):", len(SIDE_FILL))
    # due ciocche compatte (disegno dell'utente su v18): per lato, sotto la guancia, i gruppi si stringono
    # attorno alla loro media → una banda piena; le punte girano un po' verso il centro
    if os.environ.get("HAIR_FACE_BAND", "0") == "1" and FACE:
        BS = float(os.environ.get("HAIR_FACE_BAND_S", "0.35"))
        for sgn_ in (-1.0, 1.0):
            ids = [g for g in FACE if np.sign(MEANS[g, 0, 0] - cx4 + 1e-9) == sgn_]
            if not ids: continue
            M_ = MEANS[ids].mean(0)
            for g in ids:
                wz = np.clip((ZA4 - MEANS[g, :, 2]) / 0.06, 0, 1)[:, None]
                MEANS[g, :, :2] = MEANS[g, :, :2] * (1 - wz * (1 - BS)) + M_[:, :2] * wz * (1 - BS)
                MEANS[g] = np.array([_out4(MEANS[g, k], FM * 0.8) if k > 0 else MEANS[g, k] for k in range(len(MEANS[g]))])
                FRONT_IN[g] = sgn_
    print("ciocche del viso:", len(FACE))
    # ciocca a specchio sulla fronte (richiesta su v26: "un'altra ciocca" dall'altro lato della riga)
    if os.environ.get("HAIR_FACE_MIRROR", "0") == "1" and FACE:
        MR = float(os.environ.get("HAIR_FACE_MIRROR_RX", "0.035"))
        sides = {s_: [g for g in FACE if np.sign(MEANS[g, 0, 0] - cx4 + 1e-9) == s_ and abs(MEANS[g, 0, 0] - cx4) < MR] for s_ in (-1.0, 1.0)}
        print("ciocche del viso vicino alla riga per lato:", {k: len(v_) for k, v_ in sides.items()})
        src = float(os.environ.get("HAIR_FACE_MIRROR_SRC", "0")) or (1.0 if len(sides[1.0]) >= len(sides[-1.0]) else -1.0)
        ids = sides[src]
        if ids:
            mir = MEANS[ids].copy(); mir[:, :, 0] = 2 * cx4 - mir[:, :, 0]
            for m_ in mir:
                for k in range(1, len(m_)): m_[k] = _out4(m_[k], FM * 0.8)
            n0 = len(MEANS); MEANS = np.concatenate([MEANS, mir], 0); SIG = np.concatenate([SIG, SIG[ids]], 0)
            for i_ in range(len(ids)):
                FACE.add(n0 + i_); TRUNC[n0 + i_] = 1e9; FRONT_IN[n0 + i_] = -src
            print("ciocche a specchio aggiunte dal lato", -src, ":", len(ids))
# gruppi "ribelli" (feedback Quest v10: card che escono di lato sopra scapole/braccia):
# sotto le spalle una ciocca deve scendere; se un tratto è quasi orizzontale o va troppo in fuori, il gruppo si toglie
STRAY = os.environ.get("HAIR_STRAY", "1") == "1"
skip = set()
if STRAY:
    zsh = head[2] - float(os.environ.get("HAIR_STRAY_Z", "0.14"))
    XMAX = float(os.environ.get("HAIR_STRAY_X", "0.19")); DOWN = float(os.environ.get("HAIR_STRAY_DOWN", "0.35"))
    for g in range(len(MEANS)):
        q = MEANS[g]; seg = np.diff(q, axis=0); L_ = np.linalg.norm(seg, axis=1) + 1e-9
        down = -seg[:, 2] / L_; zm = 0.5 * (q[1:, 2] + q[:-1, 2]); xm = np.abs(0.5 * (q[1:, 0] + q[:-1, 0]) - head[0])
        bad = (zm < zsh) & (xm > 0.08) & (down < DOWN)
        if bad.any() or (np.abs(q[:, 0] - head[0]).max() > XMAX):
            skip.add(g)
    print("gruppi ribelli tolti:", len(skip), sorted(skip)[:40])
    # ciocche isolate (feedback v11: card sola vicino all'ascella): la metà bassa è lontana da tutti gli altri gruppi
    from mathutils.kdtree import KDTree as _KD
    ISO = float(os.environ.get("HAIR_STRAY_ISO", "0.03"))
    NK = MEANS.shape[1]; allp = MEANS.reshape(-1, 3)
    kd = _KD(len(allp))
    for i, q in enumerate(allp): kd.insert(q, i)
    kd.balance()
    iso = []
    for g in range(len(MEANS)):
        if g in skip: continue
        ds = []
        for k in range(NK // 2, NK):
            near = [d for (_, i, d) in kd.find_n(MEANS[g, k], 24) if i // NK != g and (i // NK) not in skip]
            ds.append(near[0] if near else 1.0)
        if np.median(ds) > ISO: iso.append(g)
    skip.update(iso)
    print("gruppi isolati tolti:", len(iso), iso[:40])
NSHORT = 0; NECKC = set()
for g in range(len(MEANS)):
    if g in skip: continue
    _nv, _nf, _nu = len(verts), len(faces), len(uvs)
    p0 = MEANS[g]; d0 = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p0, axis=0), axis=1))])
    Lg = min(d0[-1], TRUNC.get(g, 1e9))
    p = np.stack([np.interp(v * Lg, d0, p0[:, j]) for j in range(3)], 1)
    WA = float(os.environ.get("HAIR_WAVE2_A", "0"))
    if WA > 0:          # onde morbide come nella foto di riferimento (richiesta su v21): dalle spalle in giù,
                        # ciocche vicine in fase (fase che varia piano sullo scalpo)
        t_w, r_w, sd_w = frame(p)
        arc_w = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        z0w = head[2] - float(os.environ.get("HAIR_WAVE2_FZ" if g in FRONT_IN else "HAIR_WAVE2_Z", os.environ.get("HAIR_WAVE2_Z", "0.12")))
        ww = np.clip((z0w - p[:, 2]) / 0.15, 0, 1); ww = ww * ww * (3 - 2 * ww)
        r0 = MEANS[g, 0]
        PS = float(os.environ.get("HAIR_WAVE2_PS", "0.07"))   # scala della fase sullo scalpo (grande = ciocche in fase)
        phw = 2 * np.pi * ((r0[0] - head[0]) / PS + (r0[1] - head[1]) / (PS * 1.3)) + float(rng.uniform(-1, 1)) * float(os.environ.get("HAIR_WAVE2_J", "0.5"))
        sw = np.sin(2 * np.pi * arc_w / float(os.environ.get("HAIR_WAVE2_L", "0.09")) + phw)
        WAg = WA * (float(os.environ.get("HAIR_WAVE2_FRONT", "1.0")) if g in FRONT_IN else 1.0)   # davanti più morbide
        p = p + (WAg * ww * sw)[:, None] * (sd_w + float(os.environ.get("HAIR_WAVE2_R", "0.35")) * r_w)
    if g in FRONT_IN:   # punte delle ciocche davanti un po' verso il centro
        FI = float(os.environ.get("HAIR_FRONT_IN", "0.02"))
        e_ = np.clip((v - 0.65) / 0.35, 0, 1); e_ = e_ * e_ * (3 - 2 * e_)
        p[:, 0] -= FRONT_IN[g] * FI * e_
    if CURL_A > 0:      # riccio a spirale che cresce verso la punta, fase diversa per ogni gruppo
        t_, r_, sd_ = frame(p)
        arc = v * d0[-1]
        cs = float(os.environ.get("HAIR_CURL_START", "0.65"))
        amp = CURL_A * np.clip((v - cs) / (1 - cs), 0, 1) ** 1.3
        ph = rng.uniform(0, 6.283) + 2 * np.pi * arc / float(os.environ.get("HAIR_CURL_L", "0.07"))
        p = p + amp[:, None] * (np.cos(ph)[:, None] * sd_ + np.sin(ph)[:, None] * r_)
    sg = np.interp(v, np.linspace(0, 1, SIG.shape[1]), SIG[g])
    sg = np.convolve(np.pad(sg, 2, mode="edge"), np.ones(5) / 5, "valid")
    t, r, sd = frame(p)
    w = np.clip(WMUL * sg, 0.010, WMAX)
    if g in FACE: w = np.clip(w * float(os.environ.get("HAIR_FACE_W", "1.0")), 0.010, WMAX * 1.3)
    if g in FRONT_IN and g not in FACE: w = np.clip(w * float(os.environ.get("HAIR_FRONT_W", "1.0")), 0.010, WMAX * 1.3)
    FT = float(os.environ.get("HAIR_FRONT_TIP", "0"))   # punte davanti chiuse (richiesta su v24): card che si stringe in fondo
    if FT > 0 and g in FRONT_IN:
        et = np.clip((v - 0.65) / 0.35, 0, 1); et = et * et * (3 - 2 * et)
        w = w * (1 - FT * et)
    w = w * (0.55 + 0.45 * np.clip(v / 0.10, 0, 1))          # radice più stretta (attaccatura pulita)
    w = w * (1 - 0.35 * np.clip((v - 0.75) / 0.25, 0, 1))    # punta che si stringe (la texture fa il resto)
    top = (p[:, 2] > head[2] + 0.04).astype(float)
    lift = 0.0018 + VOL * np.sin(np.pi * np.clip(v / 0.3, 0, 1)) * top + VOLS * np.clip(v / 0.3, 0, 1) ** 0.7 * np.clip((head[2] + 0.06 - p[:, 2]) / 0.06, 0, 1)   # VOLS (solo sotto la calotta): volume su tutta la chioma
    if os.environ.get("HAIR_NECK_CLEAR", "0") == "1":   # niente fili davanti al collo (filo sullo scollo, v26)
        dxn = np.abs(p[:, 0] - head[0]); zn = p[:, 2]
        bad_n = (dxn < float(os.environ.get("HAIR_NECK_CLEAR_X", "0.06"))) & (zn < head[2] - 0.06) & (zn > head[2] - 0.24) & (p[:, 1] < head[1] - float(os.environ.get("HAIR_NECK_CLEAR_Y", "0.01")))
        if bad_n.any(): NECKC.add(g)
    ve = float(os.environ.get("HAIR_CUT_VEND", str(VEND))) if g in TRUNC else VEND   # ciocche tagliate: punta netta
    if g in FRONT_IN and os.environ.get("HAIR_FRONT_VEND"): ve = float(os.environ["HAIR_FRONT_VEND"])   # davanti: punte sfumate
    colo = int(rng.choice([0, 1, 4])) if g in FACE else rng.integers(NOUT)
    card(p, r, sd, w, lift, colo, ve)
    if INNER and not (g in FILLS and os.environ.get("HAIR_FILL_INNER", "1") == "0"):
        KI = int(os.environ.get("HAIR_INNER_K", "0"))
        idx_i = np.unique(np.round(np.linspace(0, K - 1, KI)).astype(int)) if KI > 1 else None
        card(p, r, sd, w * float(os.environ.get("HAIR_INNER_W", "0.9")), np.full(K, 0.0006), NOUT + rng.integers(NCOL - NOUT), ve, idx_i)
    if Lg < float(os.environ.get("HAIR_MIN_LEN", "0")) or g in NECKC:   # frammento corto (v25) / filo davanti al collo: scartato
        del verts[_nv:]; del faces[_nf:]; del uvs[_nu:]; NSHORT += 1

print("frammenti corti scartati:", NSHORT, "fili davanti al collo:", sorted(NECKC))
V = np.array(verts)
# niente punti dentro corpo o abito (4 mm)
from mathutils.bvhtree import BVHTree
from mathutils import Vector
dg = bpy.context.evaluated_depsgraph_get(); pushed = 0
for oname in ("Genesis 9 Mesh", "Dancing Queen Dress Mesh"):
    ob_ = bpy.data.objects[oname]; bvh = BVHTree.FromObject(ob_.evaluated_get(dg), dg)
    M_ = ob_.matrix_world; Mi_ = M_.inverted(); N_ = M_.to_3x3()
    for i in range(len(V)):
        hit = bvh.find_nearest(Mi_ @ Vector(V[i]), 0.06)
        if hit[0] is None: continue
        hp = np.array(M_ @ hit[0]); n = np.array(N_ @ hit[1]); n /= np.linalg.norm(n) + 1e-9
        dd = float(np.dot(V[i] - hp, n))
        PM = float(os.environ.get("HAIR_PUSH", "0.004"))    # margine dei vertici delle card da pelle/abito
        full = oname != "Genesis 9 Mesh" or V[i][2] < head[2] - 0.02 or             (abs(V[i][0] - head[0]) > 0.055 and V[i][2] < head[2] + 0.09)       # lati della testa: orecchie
        if dd < PM and (full or dd < 0.0005):
            V[i] += n * (PM - dd if full else 0.0005 - dd); pushed += 1
print("vertici spinti fuori", pushed)
rig = bpy.data.objects["Genesis 9"]
Mi = np.linalg.inv(np.array(rig.matrix_world))
VL = V @ Mi[:3, :3].T + Mi[:3, 3]
me = bpy.data.meshes.new("Lyra_Capelli_Cards"); me.from_pydata(VL.tolist(), [], faces); me.update()
uvl = me.uv_layers.new(name="UVMap"); uvl.data.foreach_set("uv", np.array(uvs, np.float32).ravel())
ax = np.stack([np.full(len(V), c[0]), np.full(len(V), c[1]), np.minimum(V[:, 2], c[2])], 1)
nr = V - ax; nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-9
me.normals_split_custom_set_from_vertices([tuple(x) for x in nr])
ob = bpy.data.objects.new("Lyra_Capelli_Cards", me); bpy.context.scene.collection.objects.link(ob)
ob.parent = rig
if os.environ.get("HAIR_SKIN", "blend") == "head":
    vg = ob.vertex_groups.new(name="head"); vg.add(list(range(len(V))), 1.0, "REPLACE")
else:
    # pesi sfumati (feedback v12: con sguardo/testa attivi le lunghezze ruotavano con la testa e
    # attraversavano spalle e schiena): in alto la testa, poi collo, sotto le spalle il torace
    hz = head[2]
    Z0, Z1 = float(os.environ.get("HAIR_SKIN_Z0", "0.04")), float(os.environ.get("HAIR_SKIN_Z1", "0.22"))
    wh = np.clip((V[:, 2] - (hz - Z1)) / (Z1 - Z0), 0, 1)         # 1 da hz-Z0 in su, 0 sotto hz-Z1
    NZ0, NZ1 = float(os.environ.get("HAIR_SKIN_N0", "0.22")), float(os.environ.get("HAIR_SKIN_N1", "0.30"))
    sn = np.clip((V[:, 2] - (hz - NZ1)) / (NZ1 - NZ0), 0, 1)      # quota del collo
    wn = (1 - wh) * sn; ws = 1 - wh - wn
    for bname, w in (("head", wh), ("neck2", wn), ("spine4", ws)):
        assert bname in rig.data.bones, bname
        g_ = ob.vertex_groups.new(name=bname)
        for val in np.unique(np.round(w[w > 1e-3], 3)):
            g_.add([int(i) for i in np.nonzero(np.abs(np.round(w, 3) - val) < 1e-9)[0]], float(val), "REPLACE")
    print("pesi: solo head", int((wh > 0.999).sum()), "misti", int(((wh < 0.999) & (ws < 0.999)).sum()), "solo torace", int((ws > 0.999).sum()))
mod = ob.modifiers.new("Armature", "ARMATURE"); mod.object = rig
img = bpy.data.images.load(ATLAS); img.alpha_mode = "STRAIGHT"
for n in mat.node_tree.nodes:
    if n.bl_idname == "ShaderNodeTexImage": n.image = img
me.materials.append(mat)
print("gruppi", len(MEANS), "vertici", len(V), "triangoli", 2 * len(faces))
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SALVATO", OUT)
