// L8 Performance 01 — P01-0 (SPERIMENTALE, 03/12): pose statiche B1 (braccia lungo i fianchi) e B3 (mano al mento).
// Solo misure e ricerca su pose(): nessuna animazione. Caricato a richiesta dalla console: const P = await import('/src/l8-p01-poses.js')
// Usa gli strumenti di makeTest (window.__t33): pose, collisions (capsule vs abito/busto/capelli), resetArms, palmNormal, elbowAngle.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const wp = (o) => o.getWorldPosition(V());

/** Raccolta una tantum dei vertici con skinning (posa corrente) per gruppo. */
function verts(T, pred, step = 1) {
  const out = [], p = V();
  T.scene.traverse((o) => {
    if (!o.isSkinnedMesh || !pred(o)) return;
    const n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i += step) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); out.push(p.x, p.y, p.z); }
  });
  return new Float32Array(out);
}

/** Profilo radiale della gonna: raggio massimo per fascia di altezza (5 mm) e settore angolare (96), attorno all'asse del bacino. */
let SK = null;
function skirtProfile(T) {
  if (SK) return SK;
  const pel = wp(T.bone('pelvis')), P = verts(T, (o) => /^Dress/.test(o.name)), NA = 96, DY = 0.005, map = new Map();
  let yMin = 1e9, yMax = -1e9;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] - pel.x, z = P[i + 2] - pel.z, y = P[i + 1], r = Math.hypot(x, z);
    const a = Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * NA) % NA, k = Math.round(y / DY) * NA + a;
    if (r > (map.get(k) || 0)) map.set(k, r); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
  }
  SK = { pel, map, NA, DY, yMin, yMax, P };
  return SK;
}
function skirtR(S, y, a) {   // raggio della gonna vicino a (y, settore a): massimo su ±1 fascia e ±1 settore
  let r = 0; const k0 = Math.round(y / S.DY);
  for (let dy = -1; dy <= 1; dy++) for (let da = -1; da <= 1; da++) r = Math.max(r, S.map.get((k0 + dy) * S.NA + ((a + da + S.NA) % S.NA)) || 0);
  return r;
}

/** Vertici reali del braccio (Arms + unghie) dentro la gonna e distanza minima dalla sua superficie. */
export function armVsSkirt(T, side) {
  const S = skirtProfile(T), sh = wp(T.bone(side + '_upperarm')), sgn = side === 'l' ? 1 : -1;
  const A = verts(T, (o) => /^Genesis9(_\d+)?$/.test(o.name) && /Arms|Fingernails/.test(o.material.name));
  let inside = 0, minGap = 1e9, n = 0;
  for (let i = 0; i < A.length; i += 3) {
    const x = A[i], y = A[i + 1], z = A[i + 2];
    if ((x - S.pel.x) * sgn < 0.02 || y > S.yMax || y < S.yMin) continue;      // solo il lato richiesto, all'altezza della gonna
    const dx = x - S.pel.x, dz = z - S.pel.z, r = Math.hypot(dx, dz), a = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * S.NA) % S.NA;
    const rs = skirtR(S, y, a); if (!rs) continue;
    n++; const gap = r - rs; if (gap < -0.001) inside++; if (gap < minGap) minGap = gap;
  }
  return { vertici: n, dentroGonna: inside, distanzaMin_mm: n ? +(minGap * 1000).toFixed(1) : null };
}

/** Mano destra ↔ testa: distanza minima tra vertici della mano e del viso, vertici "dentro" (oltre la superficie verso il centro della testa). */
export function handVsChin(T, side = 'r') {
  // Pelle della testa = Genesis9_5 (materiale "Mouth Cavity" dell'atlante: 1973 vertici entro 9 cm dal mento, verificato 03/12).
  // Esclusi Genesis9_3 (cavità orale interna), denti/lingua (Genesis9Mouth*), occhi, ciglia, capelli.
  const ha = wp(T.bone(side + '_hand')), chin = wp(T.bone('chin'));
  const H = verts(T, (o) => /^Genesis9(_\d+)?$/.test(o.name) && /Arms|Fingernails/.test(o.material.name));
  const face = [], nrm = [], p = V(), n = V(), nm = new THREE.Matrix3();
  T.scene.traverse((o) => {
    if (!o.isSkinnedMesh || o.name !== 'Genesis9_5') return;
    nm.getNormalMatrix(o.matrixWorld); const N = o.geometry.attributes.normal, cnt = o.geometry.attributes.position.count;
    for (let i = 0; i < cnt; i++) {
      o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); if (p.distanceTo(chin) > 0.09) continue;
      n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); face.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z);   // normale a riposo (testa non piegata dal braccio)
    }
  });
  const hand = [];
  for (let i = 0; i < H.length; i += 3) if (Math.hypot(H[i] - ha.x, H[i + 1] - ha.y, H[i + 2] - ha.z) < 0.13 && Math.hypot(H[i] - chin.x, H[i + 1] - chin.y, H[i + 2] - chin.z) < 0.16) hand.push(H[i], H[i + 1], H[i + 2]);
  let best = 1e9, inside = 0, deepest = 0;
  for (let i = 0; i < hand.length; i += 3) {
    let m = 1e9, j0 = -1;
    for (let j = 0; j < face.length; j += 3) { const d = (hand[i] - face[j]) ** 2 + (hand[i + 1] - face[j + 1]) ** 2 + (hand[i + 2] - face[j + 2]) ** 2; if (d < m) { m = d; j0 = j; } }
    m = Math.sqrt(m);
    if (j0 >= 0 && m < 0.03) {   // dentro se dietro la superficie rispetto alla normale del vertice del viso più vicino
      const s = (hand[i] - face[j0]) * nrm[j0] + (hand[i + 1] - face[j0 + 1]) * nrm[j0 + 1] + (hand[i + 2] - face[j0 + 2]) * nrm[j0 + 2];
      if (s < -0.001) { inside++; deepest = Math.max(deepest, -s); continue; }
    }
    if (m < best) best = m;
  }
  return { verticiMano: hand.length / 3, verticiViso: face.length / 3, distanzaMin_mm: inside ? 0 : +(best * 1000).toFixed(1), dentroViso: inside, profondita_mm: +(deepest * 1000).toFixed(1) };
}

/** Distanza minima tra le capsule di due segmenti di braccia diverse (avambraccio sinistro ↔ braccio/gomito destro). */
function segSeg(a0, a1, b0, b1) {
  let best = 1e9;
  for (let i = 0; i <= 20; i++) { const p = a0.clone().lerp(a1, i / 20); for (let j = 0; j <= 20; j++) best = Math.min(best, p.distanceTo(b0.clone().lerp(b1, j / 20))); }
  return best;
}
export function armsGap(T) {
  const b = (n) => wp(T.bone(n));
  const lf = [b('l_forearm'), b('l_hand')], ru = [b('r_upperarm'), b('r_forearm')], rf = [b('r_forearm'), b('r_hand')];
  return { avambraccioSx_bracccioDx_mm: +(1000 * segSeg(...lf, ...ru) - 74).toFixed(0), avambraccioSx_avambraccioDx_mm: +(1000 * segSeg(...lf, ...rf) - 68).toFixed(0) };
}

/** Angolo del braccio dalla verticale (gradi) e dati utili. */
export function armInfo(T, s) {
  const u = wp(T.bone(s + '_upperarm')), f = wp(T.bone(s + '_forearm')), d = f.clone().sub(u).normalize();
  return { dallaVerticale: +THREE.MathUtils.radToDeg(Math.acos(-d.y)).toFixed(1), gomito: +T.elbowAngle(s).toFixed(1) };
}

/** Applica una configurazione per lato come buildFixed() (stesso ordine delle chiamate di pose()). */
export function applyCfg(T, cfg) {
  T.resetArms();
  for (const s of ['l', 'r']) {
    const c = cfg[s]; if (!c) continue;
    T.pose({ side: s, swing: c.swing, inward: c.inward, elbow: c.elbow, roll: c.roll });
    T.pose({ side: s, twist: c.twist, distribute: true });
    T.pose({ side: s, wrist: c.wrist, curl: c.curl, casc: c.casc, thumb: c.thumb, thumbOp: c.thumbOp });
  }
}

export const SOFT = { index: 0.7, mid: 1.1, ring: 1.35, pinky: 1.6 };

/** B1: per l'angolo dalla verticale richiesto cerca swing/inward/gomito/roll/torsione con palmo verso la coscia e 0 contatti. */
export function searchB1(T, target) {
  const res = [];
  for (const s of ['l', 'r']) {
    const desired = new THREE.Vector3(s === 'l' ? -1 : 1, 0, -0.15).normalize();   // palmo verso la coscia (appena indietro)
    let best = null;
    for (let swing = 20; swing <= 44; swing += 1) for (const inward of [0, 5, 10]) for (const elbow of [6, 10, 14, 18]) for (const roll of [0, 10, 20]) {
      T.resetArms(); T.pose({ side: s, swing, inward, elbow, roll });
      const ai = armInfo(T, s); if (Math.abs(ai.dallaVerticale - target) > 0.8) continue;
      const coll = Object.values(T.collisions([s])).reduce((x, y) => x + y, 0);
      // preferenza: 0 contatti capsule, braccio poco in avanti (inward basso), gomito morbido ~10–14°
      const score = coll * 100 + inward * 0.2 + Math.abs(elbow - 12) * 0.3 + roll * 0.05;
      if (!best || score < best.score) best = { swing, inward, elbow, roll, score, coll };
    }
    if (!best) { res.push({ s, cfg: null }); continue; }
    let bt = null;
    for (let tw = -90; tw <= 80; tw += 5) {
      T.resetArms(); T.pose({ side: s, swing: best.swing, inward: best.inward, elbow: best.elbow, roll: best.roll }); T.pose({ side: s, twist: tw, distribute: true });
      const k = T.palmNormal(s).dot(desired); if (!bt || k > bt.k) bt = { tw, k };
    }
    res.push({ s, cfg: { swing: best.swing, inward: best.inward, elbow: best.elbow, roll: best.roll, twist: bt.tw, wrist: 4, curl: 18, casc: SOFT, thumb: 10 }, palmo: +bt.k.toFixed(2) });
  }
  return { l: res.find((x) => x.s === 'l').cfg, r: res.find((x) => x.s === 'r').cfg, palmo: res.map((x) => x.palmo) };
}

/** B1 simmetrica: stessi parametri sui due lati (inward 0 di base), swing trovato sul lato sinistro per l'angolo richiesto;
 *  torsione cercata per lato (palmo verso la coscia). Nessun criterio di contatto: le misure si fanno dopo, sulla posa completa. */
export function b1Sym(T, target, { elbow = 6, inward = 0, roll = 10, wrist = 4, curl = 18, thumb = 10 } = {}) {
  let sw = null;
  for (let swing = 0; swing <= 45; swing += 0.5) {
    T.resetArms(); T.pose({ side: 'l', swing, inward, elbow, roll });
    const d = Math.abs(armInfo(T, 'l').dallaVerticale - target); if (!sw || d < sw.d) sw = { swing, d };
  }
  const cfg = {}, palmo = [];
  for (const s of ['l', 'r']) {
    const desired = new THREE.Vector3(s === 'l' ? -1 : 1, 0, -0.15).normalize(); let bt = null;
    for (let tw = -90; tw <= 80; tw += 5) {
      T.resetArms(); T.pose({ side: s, swing: sw.swing, inward, elbow, roll }); T.pose({ side: s, twist: tw, distribute: true });
      const k = T.palmNormal(s).dot(desired); if (!bt || k > bt.k) bt = { tw, k };
    }
    cfg[s] = { swing: sw.swing, inward, elbow, roll, twist: bt.tw, wrist, curl, casc: SOFT, thumb }; palmo.push(+bt.k.toFixed(2));
  }
  T.resetArms();
  return { ...cfg, palmo };
}

/** Segmento più "affondato" nella gonna: profondità massima per mano / avambraccio (vertici reali, sinistra o destra). */
export function skirtDepth(T, side) {
  const S = skirtProfile(T), sgn = side === 'l' ? 1 : -1, fa = wp(T.bone(side + '_forearm')), ha = wp(T.bone(side + '_hand'));
  const A = verts(T, (o) => /^Genesis9(_\d+)?$/.test(o.name) && /Arms|Fingernails/.test(o.material.name));
  const out = { mano_mm: 0, avambraccio_mm: 0, braccio_mm: 0 };
  for (let i = 0; i < A.length; i += 3) {
    const x = A[i], y = A[i + 1], z = A[i + 2];
    if ((x - S.pel.x) * sgn < 0.02 || y > S.yMax || y < S.yMin) continue;
    const dx = x - S.pel.x, dz = z - S.pel.z, a = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * S.NA) % S.NA;
    const rs = skirtR(S, y, a); if (!rs) continue; const gap = (Math.hypot(dx, dz) - rs) * 1000; if (gap >= -1) continue;
    const seg = y < ha.y + 0.02 ? 'mano_mm' : y < fa.y ? 'avambraccio_mm' : 'braccio_mm';
    out[seg] = Math.max(out[seg], +(-gap).toFixed(0));
  }
  return out;
}

/** Compenetrazione reale braccio ↔ superfici (abito, busto, gambe, testa): vertici del braccio dietro la superficie
 *  rispetto alla normale del vertice più vicino (entro 3 cm). Distingue l'appoggio (≤ 2 mm) dalla compenetrazione visibile.
 *  I vertici del braccio sono assegnati al lato la cui catena di ossa è più vicina (vale anche a braccia incrociate). */
function distSeg(px, py, pz, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, t = Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby + (pz - a.z) * abz) / (abx * abx + aby * aby + abz * abz)));
  return Math.hypot(px - a.x - abx * t, py - a.y - aby * t, pz - a.z - abz * t);
}
const TARGETS = [['abito', (o) => /^Dress/.test(o.name)], ['busto', (o) => o.name === 'Genesis9_6'], ['gambe', (o) => o.name === 'Genesis9_2'], ['testa', (o) => o.name === 'Genesis9_5']];
let TG = null;   // superfici a riposo (non si muovono con le braccia): griglia 2 cm
function targetGrid(T) {
  if (TG) return TG;
  const cell = 0.02, grid = new Map(), p = V(), n = V(), nm = new THREE.Matrix3(), pts = [];
  T.scene.traverse((o) => {
    if (!o.isSkinnedMesh) return; const t = TARGETS.find(([, f]) => f(o)); if (!t) return;
    nm.getNormalMatrix(o.matrixWorld); const N = o.geometry.attributes.normal, cnt = o.geometry.attributes.position.count;
    for (let i = 0; i < cnt; i++) {
      o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      const k = `${Math.floor(p.x / cell)},${Math.floor(p.y / cell)},${Math.floor(p.z / cell)}`, e = [p.x, p.y, p.z, n.x, n.y, n.z, t[0]];
      (grid.get(k) || grid.set(k, []).get(k)).push(e); pts.push(e);
    }
  });
  TG = { cell, grid };
  return TG;
}
export function penetration(T, sides = ['l', 'r']) {
  const G = targetGrid(T), chain = {};
  for (const s of ['l', 'r']) chain[s] = [wp(T.bone(s + '_upperarm')), wp(T.bone(s + '_forearm')), wp(T.bone(s + '_hand')), wp(T.bone(s + '_mid3'))];
  const A = verts(T, (o) => /^Genesis9(_\d+)?$/.test(o.name) && /Arms|Fingernails/.test(o.material.name));
  const out = {};
  for (let i = 0; i < A.length; i += 3) {
    const x = A[i], y = A[i + 1], z = A[i + 2];
    let side = null, seg = -1, best = 1e9;
    for (const s of ['l', 'r']) for (let k = 0; k < 3; k++) { const d = distSeg(x, y, z, chain[s][k], chain[s][k + 1]); if (d < best) { best = d; side = s; seg = k; } }
    if (!sides.includes(side) || best > 0.09) continue;
    // ascella esclusa (entro 10 cm dalla spalla): sovrapposizione già presente a riposo e in A1 (stessa regola di collisions())
    if (Math.hypot(x - chain[side][0].x, y - chain[side][0].y, z - chain[side][0].z) < 0.10) continue;
    const cx = Math.floor(x / G.cell), cy = Math.floor(y / G.cell), cz = Math.floor(z / G.cell);
    let m = 1e9, e0 = null;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const L = G.grid.get(`${cx + a},${cy + b},${cz + c}`); if (!L) continue;
      for (const e of L) { const d = (x - e[0]) ** 2 + (y - e[1]) ** 2 + (z - e[2]) ** 2; if (d < m) { m = d; e0 = e; } }
    }
    if (!e0) continue;
    const sd = (x - e0[0]) * e0[3] + (y - e0[1]) * e0[4] + (z - e0[2]) * e0[5];
    const key = `${side}.${['braccio', 'avambraccio', 'mano'][seg]}↔${e0[6]}`;
    const r = out[key] || (out[key] = { vertici: 0, max_mm: 0 });
    if (sd < -0.002) { r.vertici++; r.max_mm = Math.max(r.max_mm, +(-sd * 1000).toFixed(1)); }
    else if (Math.sqrt(m) < 0.006) r.appoggio = (r.appoggio || 0) + 1;
  }
  for (const k of Object.keys(out)) if (!out[k].vertici && !out[k].appoggio) delete out[k];
  return out;
}

/** Render fuori schermo (fermo immagine) con camera fissa: front / right (lato destro di Lyra) / left / q34. Ripristina camera e canvas. */
export function shot(T, view = 'front', W = 540, H = 960, opt = {}) {
  let root = T.scene; while (root.parent) root = root.parent;
  const gl = T.gl, cam = T.camera, old = gl.getSize(new THREE.Vector2()), pr = gl.getPixelRatio(), asp = cam.aspect, p0 = cam.position.clone(), q0 = cam.quaternion.clone(), fov0 = cam.fov;
  if (opt.fov) cam.fov = opt.fov;   // teleobiettivo per i primi piani (niente distorsione da vicino)
  const c = opt.center ? new THREE.Vector3(...opt.center) : new THREE.Vector3(0, opt.cy ?? 0.92, -1.8), d = opt.dist ?? 2.9;
  const dir = { front: [0, 0, 1], right: [-1, 0, 0], left: [1, 0, 0], q34: [-0.64, 0, 0.77] }[view];
  cam.position.copy(c).add(new THREE.Vector3(dir[0] * d, opt.up ?? 0.05, dir[2] * d)); cam.lookAt(c);
  gl.setPixelRatio(1); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); T.scene.updateMatrixWorld(true);
  gl.render(root, cam);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(gl.domElement, 0, 0, W, H, 0, 0, W, H);
  gl.setPixelRatio(pr); gl.setSize(old.x, old.y, false); cam.aspect = asp; cam.fov = fov0; cam.position.copy(p0); cam.quaternion.copy(q0); cam.updateProjectionMatrix();
  return cv;
}
/** Salvataggio tramite il ricevitore temporaneo locale (solo 127.0.0.1:5199, nomi L8_P01_*.png). */
export async function save(name, canvas) {
  const b = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  return (await fetch('http://127.0.0.1:5199/save/' + name, { method: 'POST', body: b })).status;
}
export function row(cvs) {
  const W = cvs.reduce((s, c) => s + c.width, 0), H = Math.max(...cvs.map((c) => c.height)), o = document.createElement('canvas'); o.width = W; o.height = H;
  const g = o.getContext('2d'); let x = 0; for (const c of cvs) { g.drawImage(c, x, 0); x += c.width; } return o;
}

/** Misure complete della posa corrente. */
export function measureAll(T, { chin = false } = {}) {
  const coll = T.collisions(), tot = Object.values(coll).reduce((x, y) => x + y, 0);
  const r = { capsule: coll, capsuleTot: tot, gonnaSx: armVsSkirt(T, 'l'), gonnaDx: armVsSkirt(T, 'r'), sx: armInfo(T, 'l'), dx: armInfo(T, 'r') };
  if (chin) { r.manoMento = handVsChin(T, 'r'); r.braccia = armsGap(T); }
  return r;
}
