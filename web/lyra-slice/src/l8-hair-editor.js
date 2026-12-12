// L8 Hair Editor — HE-1 + HE-2 (04/12, sperimentale, solo pagina di prova). HE-2: ciocche singole (base, orientamento,
// sollevamento, piega), togliere (triangoli degeneri) e duplicare (geometria estesa; "Originale" rimette la geometria del GLB).
// Editing DIRETTO della geometria delle hair cards in CPU: a ogni modifica si riparte SEMPRE dalle posizioni/normali
// originali (copia fatta una sola volta per geometria) e si riapplica l'intera acconciatura → nessun effetto cumulativo;
// "Originale" ricopia i buffer originali byte per byte. Nessun morph, nessun osso, nessun GLB: durante la recitazione la GPU
// lavora come con la v34 (stessa mesh, stesso skin). UV, skinning e materiali (V5/V5.1) non vengono toccati.
// Spazio di lavoro = "bind space" (q = bindMatrix · p): testa ≈ sfera (centro C, raggio R) stimata dalle radici delle card.
import * as THREE from 'three';

const LS_DRAFT = 'lyra_he_draft', LS_PRESETS = 'lyra_he_presets';
const clone = (o) => JSON.parse(JSON.stringify(o));
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180;
// HE-2: card = { <id isola>: voce } (modifiche della singola ciocca), copie = [{ src, ...voce }] (ciocche duplicate)
export const DEFAULT_STYLE = () => ({ riga: 0, piega: 0, sym: true, ant: { L: { fwd: 0, face: 0, vol: 0 }, R: { fwd: 0, face: 0, vol: 0 } }, gruppi: [], card: {}, copie: [], calva: false, visibili: [], luce: 0 });   // luce: 0–1 "luce uniforme" (normali verso la forma della testa)   // calva: tutte le card tolte tranne 'visibili'
const ENTRY = () => ({ lat: 0, av: 0, rot: 0, lift: 0, fwd: 0, face: 0, hide: false, gem: true });
const zeroEntry = (e) => !e.lat && !e.av && !e.rot && !e.lift && !e.fwd && !e.face && !e.hide;
const isIdentity = (s) => !s.riga && ['L', 'R'].every((k) => !s.ant[k].fwd && !s.ant[k].face && !s.ant[k].vol) && s.gruppi.every((g) => !g.fwd && !g.face && !g.vol)
  && Object.values(s.card || {}).every(zeroEntry) && !(s.copie || []).length && !s.calva && !s.luce;

export const HE = { gemDefault: true, brush: 1, brushGem: true, on: false, style: DEFAULT_STYLE(), showB: false, undo: [], redo: [], active: -1, pick: false, pickMode: 'ciocca', sel: [], showSel: true, presetName: '', status: '', info: '' };
let D = null;            // dati della mesh corrente
const CACHE = new WeakMap();
let H = null, root = null;   // agganci pagina: { model(), view(name), hidePanel() }
export function initHairEditor(hooks) { H = hooks; }

// ---------- analisi della mesh (una volta per geometria) ----------
function analyse(mesh) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, I = g.index.array, n = P.count;
  const origPos = P.array.slice(), origNor = N.array.slice();
  const B = mesh.bindMatrix.clone(), Bi = B.clone().invert(), B3 = new THREE.Matrix3().setFromMatrix4(B), B3T = B3.clone().transpose();
  const NB = new THREE.Matrix3().getNormalMatrix(B);
  // le posizioni sono quantizzate (gltfpack): il bind space non è in metri. S = fattore bind → metri (scala di boneWorld·boneInverse);
  // si lavora in "bind space metrico" (q·S), assi come il mondo (+x sinistra di Lyra, +y su, +z avanti), e si torna indietro dividendo per S.
  const hi = mesh.skeleton.bones.findIndex((b) => b.name === 'head');
  const S = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.bones[hi].matrixWorld, mesh.skeleton.boneInverses[hi]).getMaxScaleOnAxis();
  const q0 = new Float32Array(n * 3), n0 = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(B).multiplyScalar(S); q0[3 * i] = v.x; q0[3 * i + 1] = v.y; q0[3 * i + 2] = v.z;
    v.fromBufferAttribute(N, i).applyMatrix3(NB).normalize(); n0[3 * i] = v.x; n0[3 * i + 1] = v.y; n0[3 * i + 2] = v.z;
  }
  // card = isole connesse
  const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
  const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let i = 0; i < I.length; i += 3) { const a = f(I[i]); par[f(I[i + 1])] = a; par[f(I[i + 2])] = a; }
  const map = new Map(), cardOf = new Int32Array(n); const cards = [];
  for (let i = 0; i < n; i++) { const r = f(i); let c = map.get(r); if (c === undefined) { c = cards.length; map.set(r, c); cards.push({ vs: [] }); } cards[c].vs.push(i); cardOf[i] = c; }
  for (const c of cards) {   // radice = v minimo (UV: v = radice → punta), punta = v massimo
    let vmin = 1e9, vmax = -1e9, su = 0; for (const i of c.vs) { const t = UV.getY(i); su += UV.getX(i); if (t < vmin) { vmin = t; c.r = i; } if (t > vmax) { vmax = t; c.t = i; } }
    c.col = Math.floor((((su / c.vs.length) % 1) + 1) % 1 * 8); c.inner = c.col >= 6;   // colonne 6–7 = strato interno
    c.li = new Map(c.vs.map((v, j) => [v, j]));
    const rows = new Map(); for (const i of c.vs) { const k = Math.round(UV.getY(i) * 1e4); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(i); }
    c.rows = [...rows.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]);   // file di vertici dalla radice alla punta
  }
  const ctris = cards.map(() => []); for (let i = 0; i < I.length; i += 3) ctris[cardOf[I[i]]].push(I[i], I[i + 1], I[i + 2]);
  const Q = (i) => [q0[3 * i], q0[3 * i + 1], q0[3 * i + 2]];
  // sfera della testa: fit ai minimi quadrati sulle radici della parte alta (sopra l'osso head + 6 cm)
  const Hb = new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[hi].clone().invert()).multiplyScalar(S);
  const pts = cards.map((c) => Q(c.r)).filter((p) => p[1] > Hb.y + 0.06);
  const A = Array.from({ length: 4 }, () => new Float64Array(5));
  for (const [x, y, z] of pts) { const r = [2 * x, 2 * y, 2 * z, 1], b = x * x + y * y + z * z; for (let a = 0; a < 4; a++) { for (let k = 0; k < 4; k++) A[a][k] += r[a] * r[k]; A[a][4] += r[a] * b; } }
  for (let a = 0; a < 4; a++) { let p = a; for (let k = a + 1; k < 4; k++) if (Math.abs(A[k][a]) > Math.abs(A[p][a])) p = k; [A[a], A[p]] = [A[p], A[a]];
    for (let k = 0; k < 4; k++) if (k !== a) { const m = A[k][a] / A[a][a]; for (let j = a; j < 5; j++) A[k][j] -= m * A[a][j]; } }
  const C = new THREE.Vector3(A[0][4] / A[0][0], A[1][4] / A[1][1], A[2][4] / A[2][2]), R = Math.sqrt(A[3][4] / A[3][3] + C.lengthSq());
  // riga: x che separa meglio le card della sommità che cadono a sinistra (+x) da quelle che cadono a destra
  const crown = cards.filter((c) => { const r = Q(c.r); return r[1] > C.y + 0.6 * R && r[2] > C.z - 0.03; });
  let best = 1e9, partX = C.x;
  for (let x = C.x - 0.04; x <= C.x + 0.04; x += 0.001) {
    let e = 0; for (const c of crown) { const rx = q0[3 * c.r], dx = q0[3 * c.t] - rx; if ((rx < x && dx > 0.01) || (rx > x && dx < -0.01)) e++; }
    if (e < best - 0.5) { best = e; partX = x; } else if (e === best) partX = (partX + x) / 2;
  }
  // per card: pesi della riga e delle ciocche anteriori (dalle posizioni ORIGINALI)
  for (const c of cards) {
    const r = Q(c.r), t = Q(c.t);
    c.side = t[0] >= C.x ? 'L' : 'R';
    c.wPart = (1 - sst(0.015, 0.09, Math.abs(r[0] - partX))) * sst(C.y - 0.03, C.y + 0.03, r[1]) * sst(C.z - 0.08, C.z - 0.03, r[2]);
    c.wAnt = sst(0.02, 0.06, t[2] - C.z) * sst(-0.02, 0.02, r[2] - C.z) * (t[1] < C.y - 0.06 ? 1 : 0);
    const u = new THREE.Vector3(r[0] - C.x, 0, r[2] - C.z); c.u = u.lengthSq() > 1e-8 ? u.normalize() : new THREE.Vector3(0, 0, 1);
  }
  // celle dello scalpo (copertura): direzioni da C, celle di ~8°, solo vertici vicini allo scalpo sopra l'altezza del centro
  const cellOf = (x, y, z) => { const dx = x - C.x, dy = y - C.y, dz = z - C.z, d = Math.hypot(dx, dy, dz); if (d > R + 0.03 || dy < -0.01) return -1;
    const el = Math.asin(Math.min(1, dy / d)), az = Math.atan2(dx, dz); return Math.floor(el / (8 * D2R)) * 64 + Math.floor((az + Math.PI) / (8 * D2R)); };
  const cov0 = new Set(); for (let i = 0; i < n; i++) { const k = cellOf(q0[3 * i], q0[3 * i + 1], q0[3 * i + 2]); if (k >= 0) cov0.add(k); }
  // gemella interna di una card esterna: la card interna con la radice più vicina (entro 2 cm)
  const inner = cards.map((c, i) => i).filter((i) => cards[i].inner);
  for (const c of cards) {
    if (c.inner) continue; const r = Q(c.r); let bd = 0.02, bi = -1;
    for (const j of inner) { const d = Math.hypot(q0[3 * cards[j].r] - r[0], q0[3 * cards[j].r + 1] - r[1], q0[3 * cards[j].r + 2] - r[2]); if (d < bd) { bd = d; bi = j; } }
    c.twin = bi;
  }
  mesh.userData.heG0 = g;
  return { mesh, S, g, P, N, I, n, ctris, origPos, origNor, B, Bi, B3T, q0, n0, cards, cardOf, C, R, partX, hi, cellOf, cov0,
    nAnt: { L: cards.filter((c) => c.wAnt > 0.5 && c.side === 'L').length, R: cards.filter((c) => c.wAnt > 0.5 && c.side === 'R').length } };
}

// ---------- deformazione (pura: stile → buffer) ----------
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
function groupWeights(style) {   // per card: lista di operazioni { fwd, face, vol, w }
  const ops = [];
  for (const g of style.gruppi) {
    if (!g.fwd && !g.face && !g.vol) continue;
    const c0 = g.c, rad = g.raggio / 100, inner = rad * (1 - g.morb);
    ops.push({ g, w: (c) => { const i = c.r, d = Math.hypot(D.q0[3 * i] - c0[0], D.q0[3 * i + 1] - c0[1], D.q0[3 * i + 2] - c0[2]); return d >= rad ? 0 : 1 - sst(inner, rad + 1e-6, d); } });
  }
  return ops;
}
function compute(style) {
  const { q0, n0, cards, C, R, partX, n } = D, copie = style.copie || [];
  const copyBase = []; let total = n; for (const cp of copie) { copyBase.push(total); total += cards[cp.src].vs.length; }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), touched = new Uint8Array(total);
  pos.set(q0); nor.set(n0);
  const phi = -(style.riga / 100) / R;   // rotazione attorno all'asse avanti–dietro: la riga si sposta di riga cm su x
  const pivotY = C.y - 0.03 + style.piega / 100, gops = groupWeights(style);
  const ant = style.ant, ID = (i) => i;
  const bend = (c, prm, w, posA, norA, idx = ID) => {   // piega morbida alla quota della piega (radice ferma) + volume
    if (w <= 0) return;
    const aX = -(prm.fwd || 0) * D2R * w, aZ = (c.side === 'L' ? -1 : 1) * (prm.face || 0) * D2R * w, vol = ((prm.vol || 0) / 100) * w;
    const ry = q0[3 * c.r + 1], h = Math.min(pivotY, ry);
    let pv = c.r, best = 1e9; for (const i of c.vs) { const d = Math.abs(q0[3 * i + 1] - h); if (d < best && q0[3 * i + 1] <= ry + 1e-6) { best = d; pv = i; } }
    const P0 = new THREE.Vector3(posA[3 * idx(pv)], posA[3 * idx(pv) + 1], posA[3 * idx(pv) + 2]);
    const r0 = new THREE.Vector3(q0[3 * c.r], q0[3 * c.r + 1], q0[3 * c.r + 2]);
    for (const i of c.vs) {
      const k = idx(i), gg = sst(0, 0.07, h - q0[3 * i + 1]), hv = sst(0.01, 0.06, _w.set(q0[3 * i], q0[3 * i + 1], q0[3 * i + 2]).distanceTo(r0));
      if (gg > 0 && (aX || aZ)) {
        _q.setFromAxisAngle(AX, aX * gg); const qz = new THREE.Quaternion().setFromAxisAngle(AZ, aZ * gg); _q.premultiply(qz);
        _v.set(posA[3 * k], posA[3 * k + 1], posA[3 * k + 2]).sub(P0).applyQuaternion(_q).add(P0); posA[3 * k] = _v.x; posA[3 * k + 1] = _v.y; posA[3 * k + 2] = _v.z;
        _v.set(norA[3 * k], norA[3 * k + 1], norA[3 * k + 2]).applyQuaternion(_q); norA[3 * k] = _v.x; norA[3 * k + 1] = _v.y; norA[3 * k + 2] = _v.z;
      }
      if (vol && hv > 0) { posA[3 * k] += c.u.x * vol * hv; posA[3 * k + 2] += c.u.z * vol * hv; }
      if ((gg > 0 && (aX || aZ)) || (vol && hv > 0)) touched[k] = 1;   // solo i vertici che cambiano davvero vengono riscritti
    }
  };
  // HE-2: ciocca singola dalla base. La radice scivola sulla sfera della testa (laterale/avanti), la ciocca ruota attorno
  // alla propria radice (orientamento), si solleva (mm) e si piega (avanti/viso). Tutto sfuma scendendo, come la riga.
  const qI = new THREE.Quaternion(), qS = new THREE.Quaternion(), qa = new THREE.Quaternion(), qr = new THREE.Quaternion(), u1 = new THREE.Vector3(), r1 = new THREE.Vector3();
  // Catena: la radice si sposta (scivolando sulla sfera) e ogni segmento della ciocca ruota di una quota che va da piena
  // (vicino alla radice) a zero (dopo ~12 cm di ciocca): i segmenti conservano la lunghezza → niente stiramento; più in basso
  // la ciocca trasla rigidamente e resta continua.
  const qT = new THREE.Quaternion(), qk = new THREE.Quaternion(), dv = new THREE.Vector3(), nc = new THREE.Vector3();
  const editCard = (c, e, idx = ID) => {
    const rk = idx(c.r);
    if (e.lat || e.av || e.rot || e.lift) {
      const rows = c.rows, cen = rows.map((row) => { const m = new THREE.Vector3(); for (const i of row) { const k = idx(i); m.x += pos[3 * k]; m.y += pos[3 * k + 1]; m.z += pos[3 * k + 2]; } return m.multiplyScalar(1 / row.length); });
      qS.setFromAxisAngle(AZ, -((e.lat || 0) / 100) / R); qa.setFromAxisAngle(AX, ((e.av || 0) / 100) / R); qS.premultiply(qa);
      const root0 = cen[0].clone(), root1 = root0.clone().sub(C).applyQuaternion(qS).add(C); u1.copy(root1).sub(C).normalize();
      root1.addScaledVector(u1, (e.lift || 0) / 1000);
      qT.setFromAxisAngle(u1, (e.rot || 0) * D2R).multiply(qS);
      let prev = root1.clone(), arc = 0;
      for (let k = 0; k < rows.length; k++) {
        if (k) arc += cen[k].distanceTo(cen[k - 1]);
        const f = 1 - sst(0.03, 0.12, arc); qk.copy(qI).slerp(qT, f);
        if (k) { dv.copy(cen[k]).sub(cen[k - 1]).applyQuaternion(qk); prev.add(dv); }
        nc.copy(prev);
        for (const i of rows[k]) {
          const j = idx(i);
          _v.set(pos[3 * j], pos[3 * j + 1], pos[3 * j + 2]).sub(cen[k]).applyQuaternion(qk).add(nc); pos[3 * j] = _v.x; pos[3 * j + 1] = _v.y; pos[3 * j + 2] = _v.z;
          _v.set(nor[3 * j], nor[3 * j + 1], nor[3 * j + 2]).applyQuaternion(qk); nor[3 * j] = _v.x; nor[3 * j + 1] = _v.y; nor[3 * j + 2] = _v.z; touched[j] = 1;
        }
      }
    }
    if (e.fwd || e.face) bend(c, e, 1, pos, nor, idx);
    if (e.hide) { r1.set(pos[3 * rk], pos[3 * rk + 1], pos[3 * rk + 2]); for (const i of c.vs) { const k = idx(i); pos[3 * k] = r1.x; pos[3 * k + 1] = r1.y; pos[3 * k + 2] = r1.z; touched[k] = 1; } }   // tolta: triangoli degeneri
  };
  // voci per card: le proprie e, se "gemella", la stessa voce sulla card interna gemella (se non ne ha una sua)
  const entries = new Map();
  for (const [id, e] of Object.entries(style.card || {})) if (!zeroEntry(e)) entries.set(+id, e);
  for (const [id, e] of [...entries]) { const t = cards[id]?.twin; if (e.gem && t >= 0 && !entries.has(t)) entries.set(t, { ...e, hide: false }); }   // la gemella segue gli spostamenti, ma "Togli" toglie solo la card scelta (copertura)
  const needSrc = new Set(copie.map((cp) => cp.src)), stash = new Map(), vis = style.calva ? new Set(style.visibili || []) : null;
  let nCards = 0;
  for (let ci = 0; ci < cards.length; ci++) {
    const c = cards[ci]; let any = false;
    if (phi && c.wPart > 0) {   // 1) riga: le card scivolano sulla sfera della testa; sfuma scendendo (le punte lunghe restano)
      any = true;
      for (const i of c.vs) {
        const sv = sst(C.y - 0.16, C.y - 0.03, q0[3 * i + 1]), a = phi * c.wPart * sv; if (!a) continue;
        _q.setFromAxisAngle(AZ, a);
        _v.set(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]).sub(C).applyQuaternion(_q).add(C); pos[3 * i] = _v.x; pos[3 * i + 1] = _v.y; pos[3 * i + 2] = _v.z;
        _v.set(nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]).applyQuaternion(_q); nor[3 * i] = _v.x; nor[3 * i + 1] = _v.y; nor[3 * i + 2] = _v.z;
        touched[i] = 1;
      }
    }
    if (c.wAnt > 0) { const p = ant[c.side]; if (p.fwd || p.face || p.vol) { bend(c, p, c.wAnt, pos, nor); any = true; } }   // 2) ciocche anteriori
    for (const o of gops) { const w = o.w(c); if (w > 0) { bend(c, o.g, w, pos, nor); any = true; } }   // 3) gruppi manuali
    if (needSrc.has(ci)) { const P_ = [], N_ = []; for (const i of c.vs) { P_.push(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); N_.push(nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]); } stash.set(ci, [P_, N_]); }
    const e = entries.get(ci); if (e) { editCard(c, e); any = true; }   // 4) ciocca singola (HE-2)
    if (vis && !vis.has(ci)) { const rk = c.r; const x = pos[3 * rk], y = pos[3 * rk + 1], z = pos[3 * rk + 2]; for (const i of c.vs) { pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z; touched[i] = 1; } }   // 6) partenza calva
    if (any) nCards++;
  }
  copie.forEach((cp, k) => {   // 5) copie: partono dalla sorgente dopo riga/anteriori/gruppi, poi le proprie modifiche
    const c = cards[cp.src], base = copyBase[k], [P_, N_] = stash.get(cp.src);
    pos.set(P_, 3 * base); nor.set(N_, 3 * base); touched.fill(1, base, base + c.vs.length);
    editCard(c, { ...cp, gem: false }, (i) => base + c.li.get(i));
  });
  if (style.luce > 0) {   // 7) luce uniforme (opzione, 04/12): normali verso la forma della testa (sfera sopra il centro, asse verticale sotto);
    // il segno segue la normale originale, così il lato della card che si vede da fuori (fronte o retro) riceve la stessa luce
    const k = Math.min(1, style.luce);
    for (let i = 0; i < total; i++) {
      const x = pos[3 * i] - C.x, z = pos[3 * i + 2] - C.z, y = Math.max(0, pos[3 * i + 1] - C.y), l = Math.hypot(x, y, z) || 1;
      const nx = nor[3 * i], ny = nor[3 * i + 1], nz = nor[3 * i + 2], sg = nx * x + ny * y + nz * z < 0 ? -1 : 1;
      const ax = nx * (1 - k) + sg * k * x / l, ay = ny * (1 - k) + sg * k * y / l, az = nz * (1 - k) + sg * k * z / l, m = Math.hypot(ax, ay, az) || 1;
      nor[3 * i] = ax / m; nor[3 * i + 1] = ay / m; nor[3 * i + 2] = az / m; touched[i] = 1;
    }
  }
  return { pos, nor, touched, nCards, total, copyBase, copySig: copie.map((cp) => cp.src).join(',') };
}
function ensureW(res) {   // geometria estesa con le copie (stessi attributi e stessi tipi; ricostruita solo se cambia l'elenco delle sorgenti)
  if (D.W && D.Wsig === res.copySig) return D.W;
  D.W?.dispose();
  const G0 = D.g, W = new THREE.BufferGeometry(), copie = HE.style.copie;
  for (const [name, a] of Object.entries(G0.attributes)) {   // attributi anche "interleaved" (gltfpack): si copiano i valori grezzi
    const it = a.itemSize, il = a.isInterleavedBufferAttribute, src = il ? a.data.array : a.array, st = il ? a.data.stride : it, of = il ? a.offset : 0;
    const arr = new src.constructor(res.total * it), raw = (i, t) => src[i * st + of + t];
    for (let i = 0; i < D.n; i++) for (let t = 0; t < it; t++) arr[i * it + t] = raw(i, t);
    copie.forEach((cp, k) => D.cards[cp.src].vs.forEach((i, j) => { for (let t = 0; t < it; t++) arr[(res.copyBase[k] + j) * it + t] = raw(i, t); }));
    W.setAttribute(name, new THREE.BufferAttribute(arr, it, a.normalized));
  }
  D.Wpos0 = W.attributes.position.array.slice(); D.Wnor0 = W.attributes.normal.array.slice();
  const idx = [D.I]; let len = D.I.length;
  copie.forEach((cp, k) => { const c = D.cards[cp.src], tr = D.ctris[cp.src].map((i) => res.copyBase[k] + c.li.get(i)); idx.push(tr); len += tr.length; });
  const ia = new Uint32Array(len); let o = 0; for (const x of idx) { ia.set(x, o); o += x.length; }
  W.setIndex(new THREE.BufferAttribute(ia, 1)); W.userData.heCopy = true;
  D.W = W; D.Wsig = res.copySig; return W;
}
function writeBuffers(res) {
  const { g: G0, P, N, origPos, origNor, Bi, B3T, n } = D;
  P.array.set(origPos); N.array.set(origNor);   // si riparte sempre dall'originale
  let Pw = P, Nw = N, total = n;
  if (res && res.total > n) { const W = ensureW(res); Pw = W.attributes.position; Nw = W.attributes.normal; Pw.array.set(D.Wpos0); Nw.array.set(D.Wnor0); total = res.total; D.mesh.geometry = W; }
  else D.mesh.geometry = G0;
  if (res) {
    for (let i = 0; i < total; i++) {
      if (!res.touched[i]) continue;
      _v.set(res.pos[3 * i], res.pos[3 * i + 1], res.pos[3 * i + 2]).multiplyScalar(1 / D.S).applyMatrix4(Bi); Pw.setXYZ(i, _v.x, _v.y, _v.z);
      _v.set(res.nor[3 * i], res.nor[3 * i + 1], res.nor[3 * i + 2]).applyMatrix3(B3T).normalize(); Nw.setXYZ(i, _v.x, _v.y, _v.z);
    }
  }
  P.needsUpdate = true; N.needsUpdate = true; Pw.needsUpdate = true; Nw.needsUpdate = true; D.mesh.boundingSphere = null;
}
function checks(res) {   // copertura dello scalpo e allungamento delle card
  if (!res) return { holes: [], stretch: 0, stretchMax: 0 };
  const cov = new Set(), { pos, touched } = res, q0 = D.q0, I = D.I;
  for (let i = 0; i < res.total; i++) { const k = D.cellOf(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); if (k >= 0) cov.add(k); }
  const holes = [...D.cov0].filter((k) => !cov.has(k));
  // allungamento dei lati dei triangoli modificati (lati > 3 mm, card non tolte): 99° percentile, per non farsi ingannare da lati minuscoli
  const mv = (i) => touched[i] && (pos[3 * i] !== q0[3 * i] || pos[3 * i + 1] !== q0[3 * i + 1] || pos[3 * i + 2] !== q0[3 * i + 2]);   // solo vertici spostati (la luce uniforme tocca solo le normali)
  const L = (A, a, b) => Math.hypot(A[3 * a] - A[3 * b], A[3 * a + 1] - A[3 * b + 1], A[3 * a + 2] - A[3 * b + 2]), st = [];
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3]; if (!mv(a) && !mv(b)) continue; const l0 = L(q0, a, b), l1 = L(pos, a, b); if (l0 > 0.003 && l1 > 1e-6) st.push(Math.abs(l1 / l0 - 1)); }
  st.sort((x, y) => x - y);
  return { holes, stretch: st.length ? st[Math.floor(st.length * 0.99)] : 0, stretchMax: st.at(-1) || 0 };
}
let last = null;
export function applyHairStyle(style = HE.style) {
  if (!D) return;
  const t0 = performance.now(), id = isIdentity(style), res = id ? null : compute(style);
  writeBuffers(HE.showB ? null : res); last = res;
  const ck = checks(res), nc = (style.copie || []).length, nh = Object.values(style.card || {}).filter((e) => e.hide).length;
  HE.info = id ? 'geometria ORIGINALE (nessuna modifica)' : `${style.calva ? `CALVA: ${(style.visibili || []).length}/${D.cards.length} card visibili · ` : ''}${res.nCards} card modificate${nh ? ` · ${nh} tolte` : ''}${nc ? ` · ${nc} copie (+${res.total - D.n} vertici)` : ''} · scalpo: ${ck.holes.length ? '⚠ ' + ck.holes.length + ' celle scoperte' : 'copertura come l\'originale'} · allungamento lati p99 ${(ck.stretch * 100).toFixed(1)} % (max ${(ck.stretchMax * 100).toFixed(0)} %) · ${(performance.now() - t0).toFixed(0)} ms`;
  overlay(res, ck.holes); refreshInfo();
}
/** Verifica (console): geometria originale in uso e buffer uguali byte per byte. */
export function hairIsOriginal() { return !!D && D.mesh.geometry === D.g && D.P.array.every((x, i) => x === D.origPos[i]) && D.N.array.every((x, i) => x === D.origNor[i]); }

/** Aggancio alla scena (anche dopo il cambio v33/v34): ritrova la mesh dei capelli e riapplica l'acconciatura corrente. */
export function attachHair(scene) {
  let m = null; scene?.traverse((o) => { if (o.isSkinnedMesh && o.material?.name === 'Lyra_Capelli_Cards') m = o; });
  if (!m) { D = null; return; }
  const key = m.userData.heG0 || m.geometry;
  let d = CACHE.get(key); if (!d) { d = analyse(m); CACHE.set(key, d); }
  d.mesh = m; D = d; HE.dbg = D;
  if (!isIdentity(HE.style) || m.geometry !== d.g) applyHairStyle();
}

// ---------- sovrapposizione: card selezionate (punti) e celle scoperte (rosso) — figli dell'osso head ----------
let ov = null, ovR = null;   // ovR: radici disponibili nella partenza calva
function overlay(res, holes) {
  if (!D) return;
  const bone = D.mesh.skeleton.bones[D.hi], BI = D.mesh.skeleton.boneInverses[D.hi];
  if (!ov || ov.parent !== bone) { ov?.removeFromParent(); ov = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, depthTest: false, transparent: true })); ov.renderOrder = 999; ov.frustumCulled = false; bone.add(ov); }
  ov.visible = HE.on && HE.showSel;
  if (!ov.visible) { if (ovR) ovR.visible = false; return; }
  const P = [], Cl = [], src = res ? res.pos : D.q0, v = new THREE.Vector3(), g = HE.style.gruppi[HE.active];
  const gw = g ? groupWeights({ gruppi: [{ ...g, fwd: 1 }] })[0] : null;
  for (const c of D.cards) {
    const w = gw ? gw.w(c) : 0; if (w <= 0) continue;
    for (let k = 0; k < c.vs.length; k += 2) { const i = c.vs[k]; v.set(src[3 * i], src[3 * i + 1], src[3 * i + 2]).multiplyScalar(1 / D.S).applyMatrix4(BI); P.push(v.x, v.y, v.z); Cl.push(1, 0.85 * (1 - w) + 0.15, 0.2); }
  }
  if (!ovR || ovR.parent !== bone) { ovR?.removeFromParent(); ovR = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, color: 0x8890a0 })); ovR.frustumCulled = false; bone.add(ovR); }
  ovR.visible = !!HE.style.calva;
  if (ovR.visible) { const vs = new Set(HE.style.visibili), RP = []; D.cards.forEach((c, ci) => { if (vs.has(ci)) return; const i = c.r; v.set(D.q0[3 * i], D.q0[3 * i + 1], D.q0[3 * i + 2]).multiplyScalar(1 / D.S).applyMatrix4(BI); RP.push(v.x, v.y, v.z); }); ovR.geometry.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); }
  for (const [c, idx, twin] of selCards(res)) {   // HE-2: ciocche selezionate (ciano; gemella interna azzurra)
    for (const i of c.vs) { const k = idx(i); v.set(src[3 * k], src[3 * k + 1], src[3 * k + 2]).multiplyScalar(1 / D.S).applyMatrix4(BI); P.push(v.x, v.y, v.z); twin ? Cl.push(0.3, 0.5, 1) : Cl.push(0.2, 1, 1); }
  }
  for (const k of holes) {   // centro della cella sulla sfera
    const el = (Math.floor(k / 64) + 0.5) * 8 * D2R, az = (k % 64 + 0.5) * 8 * D2R - Math.PI;
    v.set(D.C.x + D.R * Math.cos(el) * Math.sin(az), D.C.y + D.R * Math.sin(el), D.C.z + D.R * Math.cos(el) * Math.cos(az)).multiplyScalar(1 / D.S).applyMatrix4(BI); P.push(v.x, v.y, v.z); Cl.push(1, 0, 0);
  }
  ov.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ov.geometry.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
}
// HE-2: id di selezione = numero dell'isola (card originale) oppure 'c<k>' (copia k)
const isCopy = (id) => typeof id === 'string' && id[0] === 'c';
function selCards(res) {
  const out = [];
  for (const id of HE.sel) {
    if (isCopy(id)) { const k = +id.slice(1), cp = HE.style.copie[k]; if (!cp || !res || res.copyBase[k] == null) continue; const c = D.cards[cp.src], b = res.copyBase[k]; out.push([c, (i) => b + c.li.get(i), false]); continue; }
    const c = D.cards[id]; if (!c) continue; out.push([c, (i) => i, false]);
    const e = HE.style.card[id]; if ((e ? e.gem : HE.gemDefault) && c.twin >= 0) out.push([D.cards[c.twin], (i) => i, true]);
  }
  return out;
}
const selEntry = (id) => (isCopy(id) ? HE.style.copie[+id.slice(1)] : HE.style.card[id]) || ENTRY();
function selSet(key, v) {   // scrive su tutte le ciocche selezionate (crea la voce se manca, con la radice come riferimento)
  for (const id of HE.sel) {
    if (isCopy(id)) { const cp = HE.style.copie[+id.slice(1)]; if (cp) cp[key] = v; continue; }
    let e = HE.style.card[id]; if (!e) { const r = D.cards[id].r; e = HE.style.card[id] = { ...ENTRY(), gem: HE.gemDefault, radice: [D.q0[3 * r], D.q0[3 * r + 1], D.q0[3 * r + 2]].map((x) => +x.toFixed(4)) }; }
    e[key] = v; if (zeroEntry(e) && e.gem === HE.gemDefault) delete HE.style.card[id];
  }
}
/** Centro della testa nel mondo (per le viste). */
export function headCenterWorld() {
  if (!D) return null; const bone = D.mesh.skeleton.bones[D.hi];
  return D.C.clone().multiplyScalar(1 / D.S).applyMatrix4(D.mesh.skeleton.boneInverses[D.hi]).applyMatrix4(bone.matrixWorld);
}

// ---------- selezione col mouse (raycast sulla mesh dei capelli) ----------
const ray = new THREE.Raycaster();
const ALPHA = new WeakMap();   // texture → pixel (letti una volta, solo per la selezione col mouse)
function alphaAt(tex, uv) {
  const img = tex?.image; if (!img || !img.width) return 1;
  let A = ALPHA.get(tex);
  if (!A) { const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); A = { w: cv.width, h: cv.height, d: g.getImageData(0, 0, cv.width, cv.height).data }; ALPHA.set(tex, A); }
  const u = ((uv.x % 1) + 1) % 1, v = ((uv.y % 1) + 1) % 1, x = Math.min(A.w - 1, Math.floor(u * A.w)), y = Math.min(A.h - 1, Math.floor((tex.flipY ? 1 - v : v) * A.h));
  return A.d[(y * A.w + x) * 4 + 3] / 255;
}
let downXY = null;
function onDown(e) { downXY = [e.clientX, e.clientY, performance.now()]; }
function onUp(e) {
  if (!HE.on || !HE.pick || !downXY || !D || e.button !== 0) return;
  if (Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 5 || performance.now() - downXY[2] > 400) return;
  const cv = e.target, r = cv.getBoundingClientRect(), cam = H.camera();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
  if (HE.pickMode === 'aggiungi') return brushAdd(e.shiftKey);
  // prima ciocca VISIBILE lungo il raggio: si scartano i punti trasparenti della texture (alpha < alphaTest, come nel rendering)
  const hits = ray.intersectObject(D.mesh, false), at = D.mesh.material.alphaTest || 0.1;
  const hit = hits.find((h) => !h.uv || alphaAt(D.mesh.material.map, h.uv) >= at);
  if (!hit) { setStatus('nessuna ciocca sotto il mouse'); return; }
  const a = hit.face.a;
  if (HE.pickMode === 'ciocca') {   // HE-2: seleziona la singola ciocca (Maiusc = aggiungi/togli dalla selezione)
    let id = a < D.n ? D.cardOf[a] : null;
    if (id === null && last) { const k = last.copyBase.findIndex((b, j) => a >= b && a < b + D.cards[HE.style.copie[j].src].vs.length); if (k >= 0) id = 'c' + k; }
    if (id === null) return;
    if (e.shiftKey) HE.sel = HE.sel.includes(id) ? HE.sel.filter((x) => x !== id) : [...HE.sel, id]; else HE.sel = [id];
    applyHairStyle(); render(); setStatus('selezionata ' + descr(id)); return;
  }
  const c = D.cards[D.cardOf[a < D.n ? a : D.cards[0].r]], i = c.r, p = [D.q0[3 * i], D.q0[3 * i + 1], D.q0[3 * i + 2]].map((x) => +x.toFixed(4));
  pushUndo();
  if (HE.active < 0 || e.shiftKey) { HE.style.gruppi.push({ nome: 'gruppo ' + (HE.style.gruppi.length + 1), c: p, raggio: 3, morb: 0.6, fwd: 0, face: 0, vol: 0 }); HE.active = HE.style.gruppi.length - 1; }
  else HE.style.gruppi[HE.active].c = p;
  changed(true); setStatus(`centro del ${HE.style.gruppi[HE.active].nome}: card ${D.cardOf[hit.face.a]} (lato ${c.side === 'L' ? 'sinistro' : 'destro'} di Lyra)`);
}

// Partenza calva: il clic sulla testa (sfera dello scalpo) rimette le card con la radice entro il pennello; Maiusc+clic le ritoglie
function brushAdd(remove) {
  if (!HE.style.calva) { setStatus('prima premi "Parti da calva"'); return; }
  const bone = D.mesh.skeleton.bones[D.hi], toQ = new THREE.Matrix4().copy(D.mesh.skeleton.boneInverses[D.hi]).invert().premultiply(new THREE.Matrix4().makeScale(D.S, D.S, D.S)).multiply(bone.matrixWorld.clone().invert());
  const o = ray.ray.origin.clone().applyMatrix4(toQ), d = ray.ray.origin.clone().add(ray.ray.direction).applyMatrix4(toQ).sub(o).normalize();
  const oc = o.clone().sub(D.C), b = oc.dot(d), c2 = oc.lengthSq() - D.R * D.R, disc = b * b - c2;
  if (disc < 0) { setStatus('clic fuori dalla testa'); return; }
  const p = o.addScaledVector(d, -b - Math.sqrt(disc)), rad = HE.brush / 100, vis = new Set(HE.style.visibili);
  let ids = D.cards.map((c, ci) => ci).filter((ci) => { const i = D.cards[ci].r; return Math.hypot(D.q0[3 * i] - p.x, D.q0[3 * i + 1] - p.y, D.q0[3 * i + 2] - p.z) <= rad && vis.has(ci) === remove; });
  if (!ids.length) {   // nessuna radice nel pennello: la più vicina
    let bd = 1e9, bi = -1; D.cards.forEach((c, ci) => { if (vis.has(ci) !== remove) return; const i = c.r, dd = Math.hypot(D.q0[3 * i] - p.x, D.q0[3 * i + 1] - p.y, D.q0[3 * i + 2] - p.z); if (dd < bd) { bd = dd; bi = ci; } });
    if (bi < 0 || bd > 0.04) { setStatus('nessuna ciocca vicina'); return; } ids = [bi];
  }
  if (!remove && HE.brushGem) for (const ci of [...ids]) { const t = D.cards[ci].twin; if (t >= 0 && !vis.has(t)) ids.push(t); }
  ids = [...new Set(ids)];
  pushUndo();
  if (remove) HE.style.visibili = HE.style.visibili.filter((x) => !ids.includes(x)); else HE.style.visibili = [...new Set([...HE.style.visibili, ...ids])];
  changed(true); setStatus(`${remove ? 'ritolte' : 'aggiunte'} ${ids.length} card · visibili ${HE.style.visibili.length}`);
}
function descr(id) {
  if (isCopy(id)) { const cp = HE.style.copie[+id.slice(1)]; return `copia ${id.slice(1)} (da card ${cp?.src})`; }
  const c = D.cards[id]; return `card ${id} (${c.inner ? 'interna' : 'esterna'}, lato ${c.side === 'L' ? 'S' : 'D'}${c.twin >= 0 ? ', gemella ' + c.twin : ''})`;
}
// ---------- stato, undo/redo, bozza, preset ----------
const snap = () => JSON.stringify({ s: HE.style, a: HE.active, sel: HE.sel });
function pushUndo() { HE.undo.push(snap()); if (HE.undo.length > 200) HE.undo.shift(); HE.redo.length = 0; }
function restoreSnap(s) { const o = JSON.parse(s); HE.style = o.s; HE.active = o.a; HE.sel = o.sel || []; changed(true); }
let raf = 0;
function changed(full) {
  try { localStorage.setItem(LS_DRAFT, JSON.stringify({ style: HE.style, presetName: HE.presetName, t: Date.now() })); } catch {}
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; applyHairStyle(); });
  if (full) render();
}
const localPresets = () => { try { return JSON.parse(localStorage.getItem(LS_PRESETS) || '{}'); } catch { return {}; } };
async function listServer() { try { const r = await fetch('/__hairpreset'); return r.ok ? (await r.json()).names || [] : []; } catch { return []; } }
const presetJSON = (name) => ({ name, tipo: 'acconciatura', versione: 1, modello: H.model(), salvato: new Date().toISOString(),
  nota: 'riga/piega/vol/lat/av in cm, fwd/face/rot in gradi, lift in mm; card = id isola del GLB (radice in bind space m per controllo); copie = duplicati di card', versione_he: 2, stile: clone(HE.style) });
async function savePreset() {
  const name = (root.querySelector('#he-name').value || '').trim().replace(/[^\w\-àèéìòù ]/g, '').replace(/\s+/g, '_');
  if (!name) { setStatus('scrivi un nome'); return; }
  const j = presetJSON(name), all = localPresets(); all[name] = j; try { localStorage.setItem(LS_PRESETS, JSON.stringify(all)); } catch {}
  let where = 'browser';
  try { const r = await fetch('/__hairpreset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(j) }); if (r.ok) where = 'browser + file ' + (await r.json()).file; } catch {}
  HE.presetName = name; changed(true); setStatus('salvato: ' + where);
}
export async function fetchHairPreset(name) {
  try { const r = await fetch('/__hairpreset?name=' + encodeURIComponent(name)); if (r.ok) return await r.json(); } catch {}
  return localPresets()[name] || null;
}
const fixStyle = (s) => { const d = DEFAULT_STYLE(); return { ...d, ...s, ant: { L: { ...d.ant.L, ...s?.ant?.L }, R: { ...d.ant.R, ...s?.ant?.R } }, gruppi: (s?.gruppi || []).map((g) => ({ raggio: 3, morb: 0.6, fwd: 0, face: 0, vol: 0, ...g })),
  calva: !!s?.calva, visibili: [...(s?.visibili || [])],
  card: Object.fromEntries(Object.entries(s?.card || {}).map(([k, e]) => [k, { ...ENTRY(), ...e }])), copie: (s?.copie || []).map((e) => ({ ...ENTRY(), gem: false, ...e })) }; };
/** Applica un'acconciatura salvata (anche senza editor aperto, es. ?hair_style=nome sul Quest). */
export function setHairStyle(style, name = '') { HE.style = fixStyle(style); HE.sel = []; HE.presetName = name; HE.active = HE.style.gruppi.length - 1; applyHairStyle(); if (HE.on) render(); }
async function loadPreset(name) {
  const j = await fetchHairPreset(name); if (!j) { setStatus('preset non trovato'); return; }
  pushUndo(); setHairStyle(j.stile || {}, j.name || name); changed(true); setStatus(`caricato ${name} (${j.modello || '?'})`);
}
function exportFile() { const j = presetJSON(HE.presetName || 'acconciatura'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' })); a.download = j.name + '.json'; a.click(); }
function importFile(f) { const rd = new FileReader(); rd.onload = () => { try { const j = JSON.parse(rd.result); pushUndo(); setHairStyle(j.stile || j, j.name || f.name); changed(true); setStatus('importato ' + f.name); } catch { setStatus('JSON non valido'); } }; rd.readAsText(f); }

// ---------- interfaccia (pannello fisso a destra, come l'Expression Editor) ----------
const css = `#he{position:fixed;top:0;right:0;width:380px;height:100vh;overflow:auto;background:rgba(10,14,20,.94);color:#dde;font:12px system-ui;z-index:41;padding:8px;box-sizing:border-box}
#he button{font:12px system-ui;margin:1px;padding:2px 6px} #he .on{outline:2px solid #7ff} #he .g{margin-top:8px;color:#7ff;font-weight:bold}
#he .r{display:grid;grid-template-columns:120px 1fr 54px 22px;gap:4px;align-items:center;margin:1px 0} #he .r.mod label{color:#fc6}
#he input[type=number]{width:50px;background:#111;color:#fff;border:1px solid #445} #he input[type=range]{width:100%} #he .hint{color:#889;font-size:11px}
#he select,#he #he-name{background:#111;color:#fff;border:1px solid #445;max-width:170px} #he .st{color:#7ff;margin:4px 0;white-space:pre-wrap}`;
// [chiave nel percorso dello stile, etichetta, min, max, passo, unità]
const ROW = (path, label, min, max, step, unit) => ({ path, label, min, max, step, unit });
const get = (path) => (path[0] === 'sel' ? (HE.sel.length ? selEntry(HE.sel[0])[path[1]] : 0) : path.reduce((o, k) => o?.[k], HE.style));
const set = (path, v) => { if (path[0] === 'sel') return selSet(path[1], v); let o = HE.style; for (const k of path.slice(0, -1)) o = o[k]; o[path.at(-1)] = v; };
function rowHTML(r, dflt = 0) {
  const v = get(r.path) ?? 0;
  return `<div class="r${Math.abs(v - dflt) > 1e-6 ? ' mod' : ''}" data-p="${r.path.join('.')}" data-d="${dflt}"><label title="${r.path.join('.')}">${r.label} <span class="hint">${r.unit}</span></label>
    <input type="range" min="${r.min}" max="${r.max}" step="${r.step}" value="${v}"><input type="number" min="${r.min}" max="${r.max}" step="${r.step}" value="${+(+v).toFixed(2)}"><button title="ripristina">↺</button></div>`;
}
function render() {
  if (!root) return;
  const s = HE.style, g = s.gruppi[HE.active], antRows = (k) => [ROW(['ant', k, 'fwd'], 'avanti (+) / indietro', -30, 30, 0.5, '°'), ROW(['ant', k, 'face'], 'verso il viso (+) / fuori', -30, 30, 0.5, '°'), ROW(['ant', k, 'vol'], 'volume', -1, 2, 0.05, 'cm')];
  root.innerHTML = `<b>💇 Hair Editor · HE-2</b> <button id="he-x" title="chiude il pannello; l'acconciatura resta applicata">✕</button>
  <div>Modello <b>${H.model()}</b>${HE.presetName ? ' · preset <b>' + HE.presetName + '</b>' : ''}</div>
  <div>Vista <button data-v="front">Fronte</button><button data-v="left">Lato S</button><button data-v="right">Lato D</button><button data-v="top">Sopra</button><button data-v="back">Retro</button><button data-v="full">Figura</button>
   <button id="he-hide" class="${document.getElementById('panel')?.style.display === 'none' ? 'on' : ''}">Nascondi pannello pagina</button></div>
  <div><button id="he-ab" class="${HE.showB ? 'on' : ''}" title="tasto B">${HE.showB ? '◀ ORIGINALE (B)' : 'Modificato · confronta (B)'}</button>
   <button id="he-undo" ${HE.undo.length ? '' : 'disabled'} title="Ctrl+Z">↶ Annulla</button><button id="he-redo" ${HE.redo.length ? '' : 'disabled'} title="Ctrl+Y">↷ Ripeti</button>
   <button id="he-reset" title="geometria originale esatta (byte per byte)">↺ Originale</button></div>
  <div><label><input type="checkbox" id="he-sel" ${HE.showSel ? 'checked' : ''}> mostra selezione (ciano), gruppo attivo (giallo→arancio), scalpo scoperto (rosso)</label></div>
  <div class="st" id="he-info"></div><div class="st" id="he-st"></div>
  <div class="g">Luce uniforme</div>${rowHTML(ROW(['luce'], 'luce uniforme', 0, 1, 0.05, '0 = spenta (normali originali)'))}
  <div class="hint">avvicina le normali delle card alla forma della testa: meno chiazze chiaro/scuro fra card vicine e fra fronte e retro; nessun costo durante la recitazione</div>
  <div class="g">Riga</div>${rowHTML(ROW(['riga'], 'spostamento', -2.5, 2.5, 0.05, 'cm, + = verso la sinistra di Lyra'))}
  <div class="hint">riga rilevata a x = ${D ? ((D.partX - D.C.x) * 100).toFixed(1) : '?'} cm dal centro della testa · le radici scivolano sullo scalpo, le punte lunghe restano</div>
  <div class="g">Ciocche anteriori <button id="he-sym" class="${s.sym ? 'on' : ''}">Simmetriche</button><button id="he-lr" class="${!s.sym ? 'on' : ''}">S / D indipendenti</button></div>
  <div class="hint">selezione automatica: ${D ? D.nAnt.L + ' card a sinistra, ' + D.nAnt.R + ' a destra' : '?'} · l'attaccatura resta ferma, la ciocca si piega sotto la quota "piega"</div>
  ${s.sym ? antRows('L').map((r) => rowHTML(r)).join('') : '<div class="hint">Sinistra di Lyra</div>' + antRows('L').map((r) => rowHTML(r)).join('') + '<div class="hint">Destra di Lyra</div>' + antRows('R').map((r) => rowHTML(r)).join('')}
  ${rowHTML(ROW(['piega'], 'quota della piega', -8, 4, 0.1, 'cm (0 = 3 cm sotto il centro testa)'))}
  <div class="g">🖱 Clic sui capelli <button id="he-pick" class="${HE.pick ? 'on' : ''}">${HE.pick ? 'attivo' : 'spento'}</button>
   <button id="he-pm-c" class="${HE.pickMode === 'ciocca' ? 'on' : ''}" title="clic = seleziona la ciocca; Maiusc+clic = aggiungi">ciocca singola</button><button id="he-pm-g" class="${HE.pickMode === 'gruppo' ? 'on' : ''}" title="clic = centro del gruppo attivo; Maiusc+clic = nuovo gruppo">centro gruppo</button><button id="he-pm-a" class="${HE.pickMode === 'aggiungi' ? 'on' : ''}" title="partenza calva: clic sulla testa = aggiungi ciocche; Maiusc+clic = ritogli">aggiungi (calva)</button></div>
  <div class="g">Partenza calva <button id="he-bald" class="${s.calva ? 'on' : ''}">Parti da calva</button><button id="he-full" title="torna ai capelli completi (le ciocche aggiunte restano nell'elenco)">Capelli completi</button></div>
  ${s.calva ? `<div class="hint">${s.visibili.length}/${D ? D.cards.length : '?'} card visibili · punti grigi = radici disponibili · clic sulla testa in modalità "aggiungi (calva)" · Maiusc+clic = ritogli</div>
  <div style="display:grid;grid-template-columns:120px 1fr 54px 22px;gap:4px;align-items:center"><label>pennello <span class="hint">cm</span></label><input id="he-br" type="range" min="0.2" max="4" step="0.1" value="${HE.brush}"><input id="he-brn" type="number" min="0.2" max="4" step="0.1" value="${HE.brush}"><span></span></div>
  <div><label><input type="checkbox" id="he-bgem" ${HE.brushGem ? 'checked' : ''}> aggiungi anche la card interna gemella</label> <button id="he-vclear">Svuota</button></div>` : ''}
  <div class="g">Ciocche singole</div>
  <div class="hint">${HE.sel.length ? 'Selezione: ' + HE.sel.map(descr).join(' · ') : 'nessuna ciocca selezionata: attiva il clic in modalità "ciocca singola" e clicca i capelli (Maiusc+clic per aggiungere)'}</div>
  ${HE.sel.length ? `<div><label><input type="checkbox" id="he-gem" ${(HE.sel.some((id) => !isCopy(id)) ? selEntry(HE.sel.find((id) => !isCopy(id))).gem ?? HE.gemDefault : HE.gemDefault) ? 'checked' : ''}> sposta anche la card interna gemella (copertura dello scalpo)</label></div>
  ${[ROW(['sel', 'lat'], 'base: laterale', -5, 5, 0.05, 'cm, + = sinistra di Lyra'), ROW(['sel', 'av'], 'base: avanti (+) / indietro', -5, 5, 0.05, 'cm'), ROW(['sel', 'rot'], 'orientamento', -90, 90, 0.5, '° attorno alla radice'),
    ROW(['sel', 'lift'], 'sollevamento', -3, 10, 0.1, 'mm'), ROW(['sel', 'fwd'], 'piega avanti (+) / indietro', -40, 40, 0.5, '°'), ROW(['sel', 'face'], 'piega verso il viso (+) / fuori', -40, 40, 0.5, '°')].map((r) => rowHTML(r)).join('')}
  <div><button id="he-hidec" title="tasto Canc">🚫 Togli</button><button id="he-dup" title="duplica la ciocca (stessa texture e skin), spostata di 0,8 cm">＋ Duplica</button><button id="he-rc">↺ Ripristina ciocca</button><button id="he-desel">Deseleziona</button></div>` : ''}
  <div>${(() => { const hid = Object.entries(s.card).filter(([, e]) => e.hide).map(([k]) => k); return hid.length ? 'Tolte: ' + hid.map((k) => `<button data-unhide="${k}" title="rimetti">↩ ${k}</button>`).join('') : ''; })()}</div>
  <div>${s.copie.length ? 'Copie: ' + s.copie.map((cp, k) => `<button data-copy="${k}" class="${HE.sel.includes('c' + k) ? 'on' : ''}">copia ${k} (da ${cp.src})</button><button data-delcopy="${k}" title="elimina la copia">✕</button>`).join('') : ''}</div>
  <div class="g">Gruppi manuali <button id="he-new">+ Nuovo</button></div>
  <div>${s.gruppi.map((x, i) => `<button data-g="${i}" class="${i === HE.active ? 'on' : ''}">${x.nome}</button>`).join('') || '<span class="hint">nessun gruppo: attiva 🖱 e clicca una ciocca</span>'}
   ${g ? '<button id="he-del">🗑 elimina</button>' : ''}</div>
  ${g ? [ROW(['gruppi', HE.active, 'raggio'], 'raggio', 0.5, 12, 0.1, 'cm'), ROW(['gruppi', HE.active, 'morb'], 'morbidezza', 0, 1, 0.01, '0 = netto'),
    ROW(['gruppi', HE.active, 'fwd'], 'avanti (+) / indietro', -40, 40, 0.5, '°'), ROW(['gruppi', HE.active, 'face'], 'verso il viso (+) / fuori', -40, 40, 0.5, '°'),
    ROW(['gruppi', HE.active, 'vol'], 'volume', -1, 2, 0.05, 'cm')].map((r) => rowHTML(r, r.path[2] === 'raggio' ? 3 : r.path[2] === 'morb' ? 0.6 : 0)).join('') : ''}
  <div class="g">Acconciature</div>
  <div><input id="he-name" placeholder="nome" value="${HE.presetName}"> <button id="he-save">Salva</button><br>
   <select id="he-list"><option value="">— salvate —</option></select> <button id="he-load">Carica</button> <button id="he-exp">Esporta file</button><button id="he-impb">Importa file</button><input id="he-imp" type="file" accept=".json" style="display:none"></div>
  <div class="hint">Ogni modifica riparte dalla geometria originale (nessun accumulo). Sul Quest: ?hair_style=nome</div>`;
  wire(); refreshInfo(); setStatus(HE.status); fillList();
}
async function fillList() { const sel = root?.querySelector('#he-list'); if (!sel) return; const names = [...new Set([...(await listServer()), ...Object.keys(localPresets())])].sort(); sel.innerHTML = '<option value="">— salvate —</option>' + names.map((n) => `<option>${n}</option>`).join(''); }
function setStatus(s) { HE.status = s; const e = root?.querySelector('#he-st'); if (e) e.textContent = s; }
function refreshInfo() { const e = root?.querySelector('#he-info'); if (e) e.textContent = HE.info; }
function wire() {
  const q = (s) => root.querySelector(s), on = (s, f) => q(s)?.addEventListener('click', f);
  on('#he-x', () => closeHairEditor());
  root.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => H.view(b.dataset.v)));
  on('#he-hide', () => { const p = document.getElementById('panel'); if (p) p.style.display = p.style.display === 'none' ? '' : 'none'; render(); });
  on('#he-ab', () => { HE.showB = !HE.showB; applyHairStyle(); render(); });
  on('#he-undo', () => { if (!HE.undo.length) return; HE.redo.push(snap()); restoreSnap(HE.undo.pop()); });
  on('#he-redo', () => { if (!HE.redo.length) return; HE.undo.push(snap()); restoreSnap(HE.redo.pop()); });
  on('#he-reset', () => { pushUndo(); HE.style = DEFAULT_STYLE(); HE.active = -1; HE.sel = []; HE.presetName = ''; HE.showB = false; changed(true); setStatus('geometria originale ripristinata'); });
  q('#he-sel').addEventListener('change', (e) => { HE.showSel = e.target.checked; applyHairStyle(); });
  on('#he-sym', () => { pushUndo(); HE.style.sym = true; HE.style.ant.R = { ...HE.style.ant.L }; changed(true); });
  on('#he-lr', () => { pushUndo(); HE.style.sym = false; changed(true); });
  on('#he-pick', () => { HE.pick = !HE.pick; render(); });
  on('#he-pm-c', () => { HE.pickMode = 'ciocca'; HE.pick = true; render(); setStatus('clic = seleziona la ciocca · Maiusc+clic = aggiungi alla selezione'); });
  on('#he-pm-g', () => { HE.pickMode = 'gruppo'; HE.pick = true; render(); setStatus('clic = centro del gruppo attivo · Maiusc+clic = nuovo gruppo'); });
  on('#he-pm-a', () => { HE.pickMode = 'aggiungi'; HE.pick = true; render(); setStatus(HE.style.calva ? 'clic sulla testa = aggiungi ciocche · Maiusc+clic = ritogli' : 'premi "Parti da calva"'); });
  on('#he-bald', () => { pushUndo(); HE.style.calva = true; HE.pickMode = 'aggiungi'; HE.pick = true; HE.sel = []; changed(true); setStatus('Lyra calva: clicca sulla testa per aggiungere ciocche'); });
  on('#he-full', () => { if (!HE.style.calva) return; pushUndo(); HE.style.calva = false; changed(true); });
  on('#he-vclear', () => { pushUndo(); HE.style.visibili = []; changed(true); });
  q('#he-bgem')?.addEventListener('change', (e) => { HE.brushGem = e.target.checked; });
  const br = q('#he-br'), brn = q('#he-brn'); br?.addEventListener('input', () => { HE.brush = +br.value; brn.value = br.value; }); brn?.addEventListener('change', () => { HE.brush = Math.min(4, Math.max(0.2, +brn.value || 1)); br.value = HE.brush; });
  on('#he-new', () => { HE.active = -1; HE.pick = true; HE.pickMode = 'gruppo'; render(); setStatus('clicca una ciocca per il nuovo gruppo'); });
  q('#he-gem')?.addEventListener('change', (e) => { pushUndo(); HE.gemDefault = e.target.checked; for (const id of HE.sel) if (!isCopy(id)) { const en = HE.style.card[id]; if (en) en.gem = e.target.checked; } changed(true); });
  on('#he-hidec', hideSel); on('#he-dup', dupSel); on('#he-desel', () => { HE.sel = []; applyHairStyle(); render(); });
  on('#he-rc', () => { pushUndo(); for (const id of HE.sel) { if (isCopy(id)) { const cp = HE.style.copie[+id.slice(1)]; if (cp) Object.assign(cp, { ...ENTRY(), gem: false, lat: 0.8, src: cp.src }); } else delete HE.style.card[id]; } changed(true); });
  root.querySelectorAll('[data-unhide]').forEach((b) => b.addEventListener('click', () => { pushUndo(); const k = b.dataset.unhide, en = HE.style.card[k]; en.hide = false; if (zeroEntry(en)) delete HE.style.card[k]; changed(true); }));
  root.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => { HE.sel = ['c' + b.dataset.copy]; applyHairStyle(); render(); }));
  root.querySelectorAll('[data-delcopy]').forEach((b) => b.addEventListener('click', () => { pushUndo(); HE.style.copie.splice(+b.dataset.delcopy, 1); HE.sel = []; changed(true); }));
  root.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => { HE.active = +b.dataset.g; applyHairStyle(); render(); }));
  on('#he-del', () => { pushUndo(); HE.style.gruppi.splice(HE.active, 1); HE.active = HE.style.gruppi.length - 1; changed(true); });
  on('#he-save', savePreset); on('#he-load', () => { const n = q('#he-list').value; if (n) loadPreset(n); });
  on('#he-exp', exportFile); on('#he-impb', () => q('#he-imp').click());
  q('#he-imp').addEventListener('change', (e) => { if (e.target.files[0]) importFile(e.target.files[0]); });
  root.querySelectorAll('.r').forEach((el) => {
    const path = el.dataset.p.split('.').map((k) => (/^\d+$/.test(k) ? +k : k)), [rg, nb, bt] = [el.querySelector('[type=range]'), el.querySelector('[type=number]'), el.querySelector('button')];
    let drag = false;
    const apply = (v) => { HE.showB = false; v = Math.min(+rg.max, Math.max(+rg.min, +v || 0)); set(path, v); if (HE.style.sym && path[0] === 'ant') set(['ant', path[1] === 'L' ? 'R' : 'L', path[2]], v); };
    rg.addEventListener('input', () => { if (!drag) { pushUndo(); drag = true; } apply(rg.value); nb.value = (+rg.value).toFixed(2); el.classList.add('mod'); changed(false); });
    rg.addEventListener('change', () => { drag = false; changed(true); });
    nb.addEventListener('change', () => { pushUndo(); apply(nb.value); changed(true); });
    bt.addEventListener('click', () => { pushUndo(); apply(+el.dataset.d); changed(true); });
  });
}
function hideSel() {   // copie: si eliminano; card originali: "tolte" (reversibile)
  if (!HE.sel.length) return; pushUndo();
  const del = HE.sel.filter(isCopy).map((id) => +id.slice(1)).sort((a, b) => b - a); for (const k of del) HE.style.copie.splice(k, 1);
  const ids = HE.sel.filter((id) => !isCopy(id)); HE.sel = ids; selSet('hide', true); HE.sel = []; changed(true); setStatus(`tolte ${ids.length} card${del.length ? ', eliminate ' + del.length + ' copie' : ''}`);
}
function dupSel() {
  if (!HE.sel.length) return; pushUndo(); const add = [];
  for (const id of HE.sel) { const src = isCopy(id) ? HE.style.copie[+id.slice(1)]?.src : id; if (src == null) continue; const base = isCopy(id) ? { ...HE.style.copie[+id.slice(1)] } : { ...selEntry(id), hide: false };
    HE.style.copie.push({ ...ENTRY(), ...base, gem: false, src: +src, lat: (base.lat || 0) + 0.8 }); add.push('c' + (HE.style.copie.length - 1)); }
  HE.sel = add; changed(true); setStatus(`duplicate ${add.length} ciocche (spostate di 0,8 cm: regolale con i cursori)`);
}
function onKey(e) {
  if (!HE.on || (/input|select|textarea/i.test(e.target.tagName) && e.target.type !== 'range')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); root.querySelector('#he-undo')?.click(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); root.querySelector('#he-redo')?.click(); }
  else if (e.key.toLowerCase() === 'b' && !e.ctrlKey) root.querySelector('#he-ab')?.click();
  else if (e.key === 'Delete') hideSel();
}
export function openHairEditor() {
  if (HE.on) return; HE.on = true;
  if (!document.getElementById('he-css')) { const st = document.createElement('style'); st.id = 'he-css'; st.textContent = css; document.head.appendChild(st); }
  root = document.createElement('div'); root.id = 'he'; document.body.appendChild(root);
  window.addEventListener('keydown', onKey);
  const cv = H.canvas(); cv?.addEventListener('pointerdown', onDown); cv?.addEventListener('pointerup', onUp);
  if (isIdentity(HE.style)) try { const d = JSON.parse(localStorage.getItem(LS_DRAFT) || 'null'); if (d?.style && !isIdentity(fixStyle(d.style))) { HE.style = fixStyle(d.style); HE.presetName = d.presetName || ''; HE.active = HE.style.gruppi.length - 1; HE.status = 'ripresa la bozza del ' + new Date(d.t).toLocaleString(); } } catch {}
  render(); applyHairStyle(); H.view('front');
}
export function closeHairEditor() {
  if (!HE.on) return; HE.on = false; HE.pick = false; HE.showB = false;
  const pn = document.getElementById('panel'); if (pn) pn.style.display = '';
  window.removeEventListener('keydown', onKey); const cv = H.canvas(); cv?.removeEventListener('pointerdown', onDown); cv?.removeEventListener('pointerup', onUp);
  root?.remove(); root = null; applyHairStyle();   // l'acconciatura resta applicata; si nasconde solo la sovrapposizione
}
