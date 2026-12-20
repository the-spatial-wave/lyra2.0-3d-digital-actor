// L8 SCENA 01 (05/12, SPERIMENTALE): lettore di scene a tracce temporali indipendenti, solo pagina di prova.
// Una scena è un file JSON (public/scene/<nome>.json) con 5 tracce: camera (solo PC), corpo, espressioni, testa, occhi.
// Ogni azione: t (inizio, s), dur (transizione, s), ease, parametri. Il valore di una traccia all'istante t si CALCOLA
// (dal bersaglio dell'azione precedente a quello dell'azione corrente), quindi pausa, ripartenza e posizionamento sono esatti.
// Riusa senza duplicare: pose FIXED (setPosture/buildFixed), volto su comando P01-1 (sorriso, occhiolino, inclinazione),
// preset dell'Expression Editor (/__preset), acconciature dell'Hair Editor. In VR la camera non si tocca: l'osservatore è libero.
// L8 SCENA 02 (05/12): traccia facoltativa "parlato" (clip WAV + timeline della pipeline L7, bocca e vita nel parlato della
// pagina, file protetti invariati): parte quando la riproduzione passa il suo istante; mentre suona, l'orologio della scena
// segue quello dell'audio. Testa: oltre a incl anche annuisce/gira; occhi: sguardo con scarto oriz/vert dalla camera.
// Scene senza queste chiavi (Scena 01) si comportano come prima.
import * as THREE from 'three';

const EASE = {
  lineare: (x) => x,
  morbida: (x) => x * x * (3 - 2 * x),
  entrata: (x) => x * x,
  uscita: (x) => 1 - (1 - x) * (1 - x),
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const k01 = (a, t) => (EASE[a.ease] || EASE.morbida)(a.dur > 0 ? clamp01((t - a.t) / a.dur) : 1);

export const SCENE = { name: '', data: null, t: 0, playing: false, on: false, dur: 10, frame916: true, formato: '9:16', status: '', presets: {}, err: '' };
// 19/12 sera: formati di ripresa (solo PC). [larghezza, altezza] delle proporzioni + risoluzione dell'export. Il monitor
// mostra la scena con le stesse proporzioni dell'MP4; la camera della scena non cambia (stesso campo verticale: nei formati
// più larghi si vede più spazio ai lati, senza deformare Lyra). Predefinito 9:16.
// Camera dell'operatore per formato (19/12 notte, v2): ogni formato parte dalla camera fissa della scena, poi si regola
// sotto il monitor o direttamente sul monitor (rotellina = zoom, trascinamento = orbita). Lo zoom è una carrellata (la camera
// si avvicina o si allontana davvero, stessa ottica): parte anche molto più larga e si ferma prima di entrare in vestito,
// pelle o capelli. L'orbita gira attorno a Lyra (360° in orizzontale, −30°…+70° in altezza). Si ricorda per ripresa e
// formato (localStorage del PC) e vale anche per l'export.
const ZK = 'lyra_camu_v2';
let CAMU = (() => { try { return JSON.parse(localStorage.getItem(ZK)) || {}; } catch { return {}; } })();
export const ZOOM_MIN = 0.2, ZOOM_MAX = 4, EL_MIN = -30, EL_MAX = 70;
const U0 = { z: 1, az: 0, el: 0 };
export function camU(fmt = SCENE.formato, nome = SCENE.name) { return { ...U0, ...(CAMU[nome]?.[fmt] || {}) }; }
export const camUBase = (u = camU()) => u.z === 1 && u.az === 0 && u.el === 0;
export function setCamU(patch, fmt = SCENE.formato) {
  if (!SCENE.name) return;
  const u = { ...camU(fmt), ...patch };
  u.z = Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +u.z || 1)) * 100) / 100;
  u.az = Math.round((((+u.az || 0) % 360) + 540) % 360 - 180);   // −180…180
  u.el = Math.round(Math.min(EL_MAX, Math.max(EL_MIN, +u.el || 0)));
  const r = (CAMU[SCENE.name] ||= {}); if (camUBase(u)) delete r[fmt]; else r[fmt] = u;
  try { localStorage.setItem(ZK, JSON.stringify(CAMU)); } catch { /* senza localStorage vale fino al ricaricamento */ }
}
export const zoomDi = (fmt) => camU(fmt).z;
export const setZoom = (z) => setCamU({ z });
export const orbita = (daz, del) => { const u = camU(); setCamU({ az: u.az + daz, el: u.el + del }); };
export const resetCamU = () => setCamU({ ...U0 });
// limite di avvicinamento: punti campione di pelle, vestito e capelli (con la posa del momento); la camera resta ad
// almeno LIM m da tutti (piano vicino della camera 0,1 m + margine per lo spazio fra i campioni)
const LIM = 0.22,   // misurato: con 600 campioni per mesh la distanza vera da tutti i vertici resta ≥ 0,225 m
  _v = new THREE.Vector3();
let CAMP = null;
function campioni(T) {
  if (CAMP?.root === T.scene) return CAMP.m;
  const m = []; T.scene.traverse((o) => { if (o.isMesh && /^(Dress_18979|Genesis9(_\d)?|Lyra_Capelli_Cards|Lyra_Decollete)$/.test(o.name)) {
    const n = o.geometry.attributes.position.count, step = Math.max(1, Math.ceil(n / 600)); m.push({ o, step, n }); } });
  CAMP = { root: T.scene, m }; return m;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _l = new THREE.Line3();
function libera(T, pos) {   // distanza minima fra la camera e i campioni
  const hip = T.bone?.('hip'), head = T.bone?.('head');   // lontana dall'asse del corpo (bacino–testa) più di 1 m: libera, senza contare
  if (hip && head) { _l.set(hip.getWorldPosition(_a), head.getWorldPosition(_b)); _l.closestPointToPoint(pos, true, _v); if (_v.distanceTo(pos) > 1) return 9; }
  let d2 = Infinity;
  for (const { o, step, n } of campioni(T)) for (let i = 0; i < n; i += step) {
    o.getVertexPosition(i, _v); _v.applyMatrix4(o.matrixWorld); const q = _v.distanceToSquared(pos); if (q < d2) d2 = q;
  }
  return Math.sqrt(d2);
}
export const FORMATI = { '16:9': { r: [16, 9], w: 1280, h: 720, tag: '16x9' }, '1:1': { r: [1, 1], w: 960, h: 960, tag: '1x1' }, '9:16': { r: [9, 16], w: 720, h: 1280, tag: '9x16' } };
// 17/12 sera: interpolazione testa/occhi corretta, APPROVATA dall'utente dopo la prova sul Quest (= base). v2 = una chiave
// assente nell'azione precedente vale 0 ("chiave assente = 0") e la transizione rispetta dur. v1 = com'era prima: la nuova
// azione partiva già dal proprio valore (scatto in un fotogramma); solo per confronto con ?interp=1 (o SCENE.interpFix = false).
SCENE.interpFix = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('interp') === '1');
const fromKey = (p, a, n) => (SCENE.interpFix ? p?.[n] ?? 0 : p?.[n] ?? a[n] ?? 0);
let H = null;      // agganci della pagina: T(), F(), camera(), controls(), recipe(nome), asym(lato), setup(dati), start(), stop(), frame(on)
let bar = null, saved = null;
export function initScenePlayer(hooks) { H = hooks; }

// ---------- caricamento ----------
export async function loadScene(name = 'scena01') {
  SCENE.err = '';
  // 19/12 sera: una ripresa appena salvata in public/ per un attimo arriva come pagina HTML (server di sviluppo): si riprova
  // fino a ~6 s finché non arriva il JSON. Era la causa di «Unexpected token '<'» dopo i salvataggi.
  let r, d = null;
  for (let i = 0; i < 40 && !d; i++) {
    r = await fetch(`/scene/${name}.json?t=${Date.now()}`);
    if (!r.ok) break;
    if ((r.headers.get('content-type') || '').includes('json')) d = await r.json(); else await new Promise((x) => setTimeout(x, 150));
  }
  if (!d) { SCENE.err = 'scena non trovata: ' + name; renderBar(); return null; } SCENE.name = name; SCENE.data = d; SCENE.dur = d.durata || 10;
  for (const tr of Object.values(d.tracce || {})) tr.sort((a, b) => a.t - b.t);
  const names = new Set((d.tracce?.espressioni || []).map((a) => a.preset).filter(Boolean));   // preset dell'Expression Editor
  for (const n of names) if (!SCENE.presets[n]) {
    try { const p = await (await fetch('/__preset?name=' + encodeURIComponent(n))).json(); SCENE.presets[n] = p.pesi || {}; } catch { SCENE.err = 'preset mancante: ' + n; }
  }
  if ((d.tracce?.corpo || []).some((a) => a.gesto)) {   // P01-2: libreria dei gesti (public/scene/gesti.json), riletta con la scena
    try { GESTI = await (await fetch(`/scene/gesti.json?t=${Date.now()}`)).json(); } catch { SCENE.err = 'gesti.json mancante'; GESTI = null; }
  }
  GQ = {}; GC = new WeakMap(); SCENE.fired = new Set();
  for (const a of d.tracce?.parlato || []) {   // SCENA 02: clip pre-caricate (la partenza non aspetta il download)
    try { const c = await H.preload?.(a.clip); a.durClip = c?.buffer?.duration || 0; } catch { SCENE.err = 'audio mancante: ' + a.clip; }
  }
  return d;
}

// ---------- valutazione delle tracce all'istante t ----------
function span(track, t) {   // [azione precedente, azione corrente] all'istante t
  if (!track?.length) return [null, null];
  let i = -1; for (let j = 0; j < track.length; j++) if (track[j].t <= t + 1e-6) i = j;
  if (i < 0) return [null, track[0]];   // prima della prima azione: vale il suo bersaglio (stato iniziale)
  return [track[i - 1] || null, track[i]];
}
const lerp = (a, b, k) => a + (b - a) * k;
const _cf = new THREE.Vector3(), _up = new THREE.Vector3(), _off = new THREE.Vector3(), _hp = new THREE.Vector3(), _sph = new THREE.Spherical();
const CAM0 = { az: 0, dist: 2.6, h: 0.95, look: 0.9, fov: 40, x: 0 };
function camAt(t) {   // ogni azione cambia solo i parametri che scrive; gli altri restano quelli dell'azione precedente
  const tr = SCENE.data.tracce.camera; if (!tr?.length) return null;
  let prev = { ...CAM0 }, cur = { ...CAM0 }, a = null;
  for (const x of tr) {
    if (x.t > t + 1e-6 && a) break;
    prev = cur; cur = { ...cur }; for (const n of Object.keys(CAM0)) if (x[n] != null) cur[n] = x[n]; a = x;
  }
  if (a === tr[0]) return cur;
  const k = k01(a, t), out = {}; for (const n of Object.keys(CAM0)) out[n] = lerp(prev[n], cur[n], k);
  return out;
}
function faceW(a) {
  if (!a) return {};
  const k = a.k ?? 1, sc = (w) => Object.fromEntries(Object.entries(w).map(([n, v]) => [n, v * k]));
  if (a.preset) { const ex = new Set(a.escludi || []);   // 12/12 Signature Wink: escludi = morph del preset lasciati ad altre tracce (es. eyeBlinkLeft alla traccia occhi)
    return sc(Object.fromEntries(Object.entries(SCENE.presets[a.preset] || {}).filter(([n]) => !ex.has(n)))); }
  if (a.asimmetrico) return H.asym(a.asimmetrico === 'dx' ? 'r' : 'l', k);
  if (a.espressione) return sc(H.expr ? H.expr(a.espressione) : {});   // 12/12: E0–E7 di App.jsx ("E1 Sorriso" o "E1"), tabella di regia v36
  if (a.ricetta && a.ricetta !== 'off') return sc(H.recipe(a.ricetta));
  return {};
}
function exprAt(t) {
  const [p, a] = span(SCENE.data.tracce.espressioni, t); if (!a) return {};
  const A = faceW(p), B = faceW(a), k = p ? k01(a, t) : 1, out = {};
  for (const n of new Set([...Object.keys(A), ...Object.keys(B)])) { const v = lerp(A[n] || 0, B[n] || 0, k); if (v > 1e-4) out[n] = v; }
  return out;
}
function headAt(t) {
  const [p, a] = span(SCENE.data.tracce.testa, t); if (!a) return { incl: 0, annuisce: 0, gira: 0, ferma: false };
  const k = p ? k01(a, t) : 1, v = (n) => lerp(fromKey(p, a, n), a[n] ?? 0, k);   // chiave assente = 0
  return { incl: v('incl'), annuisce: v('annuisce'), gira: v('gira'), ferma: !!a.ferma };
}
function eyesAt(t) {
  const tr = SCENE.data.tracce.occhi || []; let wink = null, gaze = true, noBlink = false;
  for (const a of tr) {
    if (a.tipo === 'occhiolino' && a.t > t && a.t - t < 0.8) noBlink = true;
    if (a.t > t + 1e-6) break;
    if (a.tipo === 'sguardo') gaze = a.camera !== false;
    if (a.tipo === 'occhiolino') {
      const close = a.chiusura ?? 0.08, hold = a.tenuta ?? 0.38, open = a.apertura ?? 0.12, lt = t - a.t;
      if (lt < close + hold + open) wink = { side: a.lato === 'dx' ? 'r' : 'l', t: lt, close, hold, open, amp: a.ampiezza ?? 1, extra: a.extra !== false };   // 12/12: ampiezza = chiusura massima, extra false = solo palpebra
      if (lt > -0.8 && lt < close + hold + open + 0.6) noBlink = true;   // finestra senza blink automatico attorno all'occhiolino
    }
  }
  const sg = tr.filter((a) => a.tipo === 'sguardo'), [p, a] = span(sg, t);   // SCENA 02: scarto dalla camera (gradi)
  const k = a && p ? k01(a, t) : 1, v = (n) => (a ? lerp(fromKey(p, a, n), a[n] ?? 0, k) : 0);
  return { wink, gaze, noBlink, oriz: v('oriz'), vert: v('vert') };
}
// ---------- corpo: pose e gesti (P01-2 Natural Motion) ----------
// Azione "posa": slerp di tutte le ossa del braccio (come la Scena 01 originale; invariata).
// Azione "gesto": percorso a più chiavi (curva di Bézier sui quaternioni: partenza → controlli → arrivo), un solo parametro
// di avanzamento a scatto minimo (minimum jerk) per tutto il gesto, sfasato per gruppo di articolazioni (spalla → gomito →
// polso+torsioni → dita) e per lato. Il valore è funzione pura del tempo: pausa e posizionamento restano esatti.
let GESTI = null, GQ = {}, GC = new WeakMap();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
const minJerk = (x) => x * x * x * (10 + x * (-15 + 6 * x));
const ANDAMENTO = { minjerk: minJerk, morbida: EASE.morbida, lineare: EASE.lineare };
function groupOf(o) {   // gruppo di articolazioni dal nome dell'osso
  const n = o.name.slice(2);
  if (n === 'upperarm') return 'spalla'; if (n === 'forearm') return 'gomito';
  if (n === 'hand' || n.startsWith('forearmtwist')) return 'polso'; return 'dita';
}
function poseQuats(name) {   // posa della libreria dei gesti (base FIXED + modifiche) oppure posa FIXED / riposo
  const T = H.T(); if (!T) return null;
  const def = GESTI?.pose?.[name];
  if (!def) return T.postureQuats(name || null);
  if (GQ[name]) return GQ[name];
  const base = def.base ? T.FIXED[def.base] : null, cfg = {};
  for (const s of ['l', 'r']) cfg[s] = { ...(base?.[s] || {}), ...(def[s] || {}) };
  return (GQ[name] = T.buildPose(cfg));
}
const targetOf = (a) => (!a ? SCENE.pre : poseQuats(a.gesto ? GESTI?.gesti?.[a.gesto]?.arrivo : a.posa || null));
function gestureKeys(a, A, B, g) {   // chiavi per osso: [partenza, controlli..., arrivo]; un controllo con "spinta" s si allontana dalla
  let K = GC.get(a); if (K) return K;   // media partenza–arrivo verso la posa di controllo (s > 1 = la curva le passa più vicino)
  const C = (g.chiavi || []).map((c) => ({ Q: poseQuats(c.posa), s: c.spinta ?? 1 }));
  K = A.map((qa, i) => [qa, ...C.map(({ Q, s }) => _qc.copy(qa).slerp(B[i], 0.5).slerp(Q[i], s).clone()), B[i]]);
  GC.set(a, K); return K;
}
function bezier(keys, u, out) {   // de Casteljau con slerp
  const P = keys.map((q) => q.clone());
  for (let n = P.length - 1; n > 0; n--) for (let i = 0; i < n; i++) P[i].slerp(P[i + 1], u);
  return out.copy(P[0]);
}
function bodyAt(t) {
  const T = H.T(), [p, a] = span(SCENE.data.tracce.corpo, t); if (!a || !T?.postureQuats) return 0;
  const B = targetOf(a), A = p ? targetOf(p) : a.dur > 0 ? SCENE.pre : B;   // prima azione con dur > 0 = entrata morbida dallo stato precedente
  if (!A || !B) return 0;
  const g = a.gesto ? GESTI?.gesti?.[a.gesto] : null;
  if (!g) { const k = p || a.dur > 0 ? k01(a, t) : 1; T.ARMS.forEach((o, i) => o.quaternion.copy(_qa.copy(A[i]).slerp(B[i], k))); return 0; }
  const D = a.dur ?? g.durata ?? 1, lt = t - a.t, sf = g.sfasamento || {}, lati = g.lati || {}, ease = ANDAMENTO[g.andamento] || minJerk;
  const dl = (o) => ((sf[o.name[0]] || sf)[groupOf(o)] || 0) + (lati[o.name[0]] || 0);   // sfasamento comune o per lato ({ l: {...}, r: {...} })
  const dMax = Math.max(0, ...T.ARMS.map(dl)), span_ = Math.max(0.05, D - dMax), K = gestureKeys(a, A, B, g);
  T.ARMS.forEach((o, i) => { const u = ease(clamp01((lt - dl(o)) / span_)); bezier(K[i], u, _qb); o.quaternion.copy(_qb); });
  return g.busto && lt < D ? Math.sin(Math.PI * clamp01(lt / D)) : 0;   // accompagnamento del busto: campana, 0 a inizio e fine gesto
}
const _bq = new THREE.Quaternion(), _bp = new THREE.Quaternion(), _bd = new THREE.Quaternion(), _ax = new THREE.Vector3();
function torsoAt(t, k) {   // spine2 (alive.js non lo tocca; idle spento durante la scena): avanti / gira in gradi, picco k = 1
  const sp = SCENE.spine; if (!sp) return;
  const [, a] = span(SCENE.data.tracce.corpo, t), b = (a?.gesto && GESTI?.gesti?.[a.gesto]?.busto) || {};
  sp.b.quaternion.copy(sp.rest); if (!k) return;
  H.T().scene.getWorldQuaternion(_bq); sp.b.parent.getWorldQuaternion(_bp);
  _bd.setFromAxisAngle(_ax.set(1, 0, 0).applyQuaternion(_bq), THREE.MathUtils.degToRad((b.avanti || 0) * k));
  _bd.multiply(_qa.setFromAxisAngle(_ax.set(0, 1, 0).applyQuaternion(_bq), -THREE.MathUtils.degToRad((b.gira || 0) * k)));   // gira + = verso la destra di Lyra
  sp.b.quaternion.copy(_bp.clone().invert().multiply(_bd).multiply(_bp).multiply(sp.rest));
}

// SCENA 02: delta di testa (annuisce + = mento giù, gira + = verso la destra di Lyra; collo2 40 %, testa 60 %) e di occhi
// (oriz + = verso la destra di Lyra, vert + = su), applicati sopra alive/vita e tolti a inizio del fotogramma successivo
// (sceneUndo, come l'inclinazione P01-1). Assi = assi di Lyra (quaternione del modello).
const APPLIED = [], _wq = new THREE.Quaternion(), _pw = new THREE.Quaternion(), _dl = new THREE.Quaternion(), _ux = new THREE.Vector3(), _uy = new THREE.Vector3();
export function sceneUndo() { for (let i = APPLIED.length - 1; i >= 0; i--) APPLIED[i][0].quaternion.copy(APPLIED[i][1]); APPLIED.length = 0; }
function rotWorld(b, pitchDeg, yawDeg) {   // delta nel mondo attorno al perno dell'osso: yaw su Y di Lyra, poi pitch su X di Lyra
  if (!b || (!pitchDeg && !yawDeg)) return;
  APPLIED.push([b, b.quaternion.clone()]);
  _dl.setFromAxisAngle(_uy, -THREE.MathUtils.degToRad(yawDeg)).multiply(_qa.setFromAxisAngle(_ux, THREE.MathUtils.degToRad(pitchDeg)));
  b.parent.getWorldQuaternion(_pw);
  b.quaternion.copy(_pw.clone().invert().multiply(_dl).multiply(_pw).multiply(APPLIED[APPLIED.length - 1][1]));
  b.updateMatrixWorld(true);
}
function headEyesAt(T, h, e) {
  if (!T?.bone || (!h.annuisce && !h.gira && !e.oriz && !e.vert)) return;
  T.scene.getWorldQuaternion(_wq); _ux.set(1, 0, 0).applyQuaternion(_wq); _uy.set(0, 1, 0).applyQuaternion(_wq);
  for (const [n, s] of [['neck2', 0.4], ['head', 0.6]]) rotWorld(T.bone(n), h.annuisce * s, h.gira * s);
  for (const n of ['l_eye', 'r_eye']) rotWorld(T.bone(n), -e.vert, e.oriz);
}
// SCENA 02: parlato. Parte solo se la riproduzione passa il suo istante (non a metà frase dopo un salto); mentre suona,
// l'orologio della scena = istante dell'azione + tempo dell'audio udito (speechState.t, latenza compensata).
function speechTick() {
  const tr = SCENE.data.tracce.parlato; if (!tr?.length || !H.speak) return;
  for (const a of tr) {
    const st = H.speechT?.(a.clip);
    if (st != null && st >= 0 && st < (a.durClip || 1e9)) { SCENE.t = Math.min(SCENE.dur, a.t + st); return; }
    if (!SCENE.fired.has(a) && SCENE.t >= a.t && SCENE.t < a.t + 0.3) { SCENE.fired.add(a); H.speak(a.clip, SCENE.data.voce || {}); }
  }
}
function rearm() { H.silence?.(); for (const a of SCENE.data?.tracce?.parlato || []) if (a.t >= SCENE.t - 1e-3) SCENE.fired?.delete(a); }

// ---------- applicazione (chiamata in useFrame prima di pf.update) ----------
const _p = new THREE.Vector3(), _tg = new THREE.Vector3();
export function sceneTick(dt, xr) {
  if (!SCENE.on || !SCENE.data) return;
  // 19/12 sera: durante l'export (SCENE.tempoReale) l'orologio segue il tempo reale anche se un fotogramma è lento: con il tetto
  // di 0,1 s la parte prima della voce andava al rallentatore e nel video la voce partiva ~0,45 s dopo i tempi della scena.
  if (SCENE.playing) { SCENE.t = Math.min(SCENE.dur, SCENE.t + Math.min(dt, SCENE.tempoReale ? 1 : 0.1)); speechTick(); if (SCENE.t >= SCENE.dur) SCENE.playing = false; }
  const t = SCENE.t, T = H.T(), F = H.F();
  torsoAt(t, bodyAt(t));
  if (F) {
    const w = exprAt(t); F.smile = { from: {}, to: {}, t: 1, dur: 1, cur: w, name: 'scena' };
    const h = headAt(t); F.tilt.from = F.tilt.to = F.tilt.cur = h.incl; F.tilt.t = 1;
    const e = eyesAt(t); SCENE.blinkHold = e.noBlink; F.wink = e.wink ? { ...e.wink, t: Math.max(0, e.wink.t - Math.min(dt, 0.1)) } : null;   // pf.update aggiunge dt
    if (T?.aliveFlags) { T.aliveFlags.head = !h.ferma; T.aliveFlags.gaze = e.gaze; }
  }
  headEyesAt(T, headAt(t), eyesAt(t));
  if (!xr) {   // camera cinematografica: SOLO sul PC
    const c = camAt(t), cam = H.camera(), ctl = H.controls(), root = T?.scene;
    if (c && cam && root) {
      root.getWorldPosition(_p); const az = THREE.MathUtils.degToRad(c.az);
      _tg.set(_p.x + c.x, _p.y + c.look, _p.z);
      if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
      _off.set(Math.sin(az) * c.dist, c.h - c.look, Math.cos(az) * c.dist);
      const u = camU();
      if (camUBase(u)) { SCENE.limite = false; cam.position.copy(_tg).add(_off); cam.lookAt(_tg); }
      else {   // camera dell'operatore: orbita attorno al punto guardato, carrellata (avvicinandosi il centro del quadro scivola verso il viso: a 1× il punto della scena, a 4× quasi gli occhi; allontanandosi resta il punto della scena)
        const D0 = _off.length(), tg0 = _tg.clone();
        _sph.setFromVector3(_off); _sph.theta += THREE.MathUtils.degToRad(u.az);
        _sph.phi = THREE.MathUtils.clamp(_sph.phi - THREE.MathUtils.degToRad(u.el), 0.35, 2.1);
        const hb = T.bone?.('head'); if (hb) hb.getWorldPosition(_hp).add(_up.set(0, 0.06, 0)); else _hp.copy(tg0);   // all'altezza degli occhi
        // 20/12: allontanandosi il centro del quadro scende verso il centro della figura (tra testa e piedi) e allo zoom minimo
        // Lyra entra sempre intera, in ogni formato e in ogni momento (anche nel primo piano finale, dove 0,3× tagliava le gambe)
        const top = _hp.y + 0.14, piedi = _p.y, Hf = Math.max(1, top - piedi), tf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
        _cf.set(_hp.x, (top + piedi) / 2, _hp.z);
        const Dfull = Math.max((Hf / 2) * 1.12 / tf, 0.6 / (tf * Math.min(1, cam.aspect || 1)));   // figura alta Hf e larga ~1,2 m (braccia) con margine
        const metti = (D) => { _sph.radius = D;
          if (D <= D0) _tg.lerpVectors(tg0, _hp, THREE.MathUtils.clamp(1 - D / D0, 0, 1));   // avvicinandosi punta al viso
          else _tg.lerpVectors(tg0, _cf, THREE.MathUtils.clamp((D - D0) / Math.max(0.3, Dfull - D0), 0, 1));   // allontanandosi, al centro della figura
          cam.position.setFromSpherical(_sph).add(_tg); cam.lookAt(_tg); };
        let D = D0 / u.z;
        if (u.z < 1) D = D0 + ((1 - u.z) / (1 - ZOOM_MIN)) * (Math.max(Dfull * 1.6, D0 * 1.5) - D0);   // sotto 1×: dal quadro della scena a Lyra intera con aria attorno (figura ~60% dell'altezza), uguale in campo largo e primo piano
        const now = performance.now(), key = `${u.z}|${u.az}|${u.el}|${SCENE.formato}`;
        if (now - (SCENE._limT || 0) > 100 || SCENE._limK !== key) {   // controllo del limite 10 volte al secondo (e a ogni ritocco)
          SCENE._limT = now; SCENE._limK = key; let Dl = D, k = 0;
          for (metti(Dl); k < 30 && libera(T, cam.position) < LIM; k++) metti((Dl *= 1.06));
          SCENE._limD = Dl / D0; SCENE.limite = k > 0;
        }
        D = Math.max(D, (SCENE._limD || 0) * D0); metti(D);
      }      if (ctl) { ctl.enabled = false; ctl.target.copy(_tg); }
    }
  }
  if (bar && (SCENE._ui = (SCENE._ui || 0) + dt) > 0.1) { SCENE._ui = 0; syncBar(); }
}

// ---------- comandi ----------
export async function openScene(name = 'scena01', { autoplay = false } = {}) {
  if (!SCENE.data || SCENE.name !== name) await loadScene(name);
  if (!SCENE.data) return;
  if (!SCENE.on) {
    const T = H.T(), cam = H.camera(), ctl = H.controls();
    saved = { cam: cam?.position.clone(), fov: cam?.fov, tgt: ctl?.target.clone(), flags: T?.aliveFlags ? { ...T.aliveFlags } : null, idle: T?.idle?.on };
    await H.setup?.(SCENE.data); H.start?.(); if (T?.idle) T.idle.on = false;
    const T2 = H.T(); T2?.stopPosture?.();
    SCENE.pre = T2?.ARMS?.map((o) => o.quaternion.clone()) || null;   // P01-2: stato delle braccia prima della scena (entrata e uscita)
    const sb = T2?.bone?.('spine2'); SCENE.spine = sb ? { b: sb, rest: sb.quaternion.clone() } : null;
    SCENE.on = true; SCENE.t = 0; H.frame?.(SCENE.frame916);
  }
  renderBar(); if (autoplay) play();
}
export function play() { if (!SCENE.on) return openScene(SCENE.name || 'scena01', { autoplay: true }); if (SCENE.t >= SCENE.dur) SCENE.t = 0; rearm(); SCENE.playing = true; syncBar(); }
export function pause() { if (SCENE.tempoReale) return;   // durante l'export nessun comando ferma la ripresa
  SCENE.playing = false; H.silence?.(); syncBar(); }
export function toggle() { return SCENE.on && SCENE.playing ? pause() : play(); }
export function restart() { SCENE.t = 0; if (SCENE.on) { rearm(); SCENE.playing = true; } else play(); syncBar(); }
export function seek(t) { if (SCENE.tempoReale) return;   // idem: un clic sulla timeline spostava la ripresa (voce −0,56 s)
  SCENE.t = Math.min(SCENE.dur, Math.max(0, t)); rearm(); syncBar(); }
export function closeScene() {
  if (!SCENE.on) return;
  SCENE.on = false; SCENE.playing = false; H.silence?.(); sceneUndo();
  const T = H.T(), F = H.F(), cam = H.camera(), ctl = H.controls();
  F?.reset(); if (T?.aliveFlags && saved?.flags) Object.assign(T.aliveFlags, saved.flags);
  if (SCENE.spine) SCENE.spine.b.quaternion.copy(SCENE.spine.rest);
  const ex = SCENE.data?.uscita;   // P01-2: "precedente" = braccia come prima della scena (morbido); "ultima" = restano; nome = posa
  if (ex === 'ultima') { /* nessun cambio */ } else if (ex && ex !== 'precedente') { const q = poseQuats(ex); if (q) T?.toQuats?.(q); }
  else if (ex === 'precedente' && SCENE.pre) T?.toQuats?.(SCENE.pre);
  else T?.setPosture?.(null);   // scene senza "uscita" (Scena 01 originale): comportamento di prima
  if (T?.idle && saved) T.idle.on = !!saved.idle;
  H.frame?.(false);
  if (cam && saved?.cam) { cam.position.copy(saved.cam); cam.fov = saved.fov; cam.updateProjectionMatrix(); }
  if (ctl) { ctl.enabled = true; if (saved?.tgt) ctl.target.copy(saved.tgt); ctl.update(); }
  H.stop?.(); bar?.remove(); bar = null;
}
export async function swapAB() {   // confronto A/B: stessa posizione temporale, scena alternativa ("confronto" nel file, altrimenti <nome>_natural)
  const t = SCENE.t, pl = SCENE.playing, other = SCENE.data?.confronto || (SCENE.name.endsWith('_natural') ? SCENE.name.replace(/_natural$/, '') : SCENE.name + '_natural');
  const was = SCENE.on; if (was) closeScene(); await openScene(other); SCENE.t = Math.min(t, SCENE.dur); if (pl) play(); syncBar();
}
export async function reloadScene() { const t = SCENE.t, pl = SCENE.playing; await loadScene(SCENE.name || 'scena01'); SCENE.t = Math.min(t, SCENE.dur); SCENE.playing = pl; renderBar(); }

// ---------- barra di controllo (PC) ----------
const fmt = (x) => x.toFixed(2).padStart(5, ' ');
function renderBar() {
  if (!SCENE.on && !SCENE.err) return;
  if (!bar) { bar = document.createElement('div'); bar.id = 'scene-bar'; document.body.appendChild(bar); }
  Object.assign(bar.style, { position: 'fixed', right: '10px', bottom: '10px', zIndex: 45, background: 'rgba(10,14,20,.88)',
    color: '#dde', font: '12px system-ui', padding: '6px 10px', borderRadius: '6px', display: 'flex', gap: '6px', alignItems: 'center' });
  bar.innerHTML = `<b>🎬 ${SCENE.data?.nome || SCENE.name}</b>${SCENE.interpFix ? '' : ' <span title="interpolazione testa/occhi di prima del 17/12 (solo confronto)" style="color:#fa7">interp v1</span>'}
    <button id="sc-rs" title="ricomincia">⏮</button><button id="sc-pp" style="min-width:34px"></button>
    <input id="sc-sl" type="range" min="0" max="${SCENE.dur}" step="0.01" style="width:260px"><span id="sc-t" style="font-family:monospace"></span>
    <label title="inquadratura verticale come il video di riferimento (solo PC)"><input id="sc-916" type="checkbox" ${SCENE.frame916 ? 'checked' : ''}> 9:16</label>
    ${SCENE.data?.confronto === null ? '' : '<button id="sc-ab" title="confronto A/B: scena originale ↔ Natural Motion, stessa posizione">A/B</button>'}<button id="sc-rl" title="rilegge il file della scena (tempi e azioni modificati)">↻ file</button><button id="sc-x" title="esce: camera libera, pose e volto come prima">✕</button>
    <span style="color:#f88">${SCENE.err}</span>`;
  const $ = (id) => bar.querySelector(id);
  $('#sc-rs').onclick = restart; $('#sc-pp').onclick = toggle; $('#sc-x').onclick = closeScene; $('#sc-rl').onclick = reloadScene; if ($('#sc-ab')) $('#sc-ab').onclick = swapAB;
  $('#sc-sl').oninput = (e) => { pause(); seek(+e.target.value); };
  $('#sc-916').onchange = (e) => { SCENE.frame916 = e.target.checked; H.frame?.(SCENE.on && SCENE.frame916); };
  syncBar();
}
function syncBar() {
  if (!bar) return; const sl = bar.querySelector('#sc-sl'), pp = bar.querySelector('#sc-pp'), tt = bar.querySelector('#sc-t');
  if (sl && document.activeElement !== sl) sl.value = SCENE.t; if (pp) pp.textContent = SCENE.playing ? '⏸' : '▶';
  if (tt) tt.textContent = `${fmt(SCENE.t)} / ${SCENE.dur.toFixed(1)} s`;
}
/** Stato leggibile (tabellone VR, test). */
export const sceneStatus = () => (SCENE.on ? `scena ${SCENE.name} ${SCENE.t.toFixed(1)}/${SCENE.dur}s ${SCENE.playing ? '▶' : '⏸'}` : '');
if (typeof window !== 'undefined') window.__scene = { SCENE, sceneUndo, openScene, closeScene, play, pause, toggle, restart, seek, reloadScene, swapAB, sceneTick, camU, setCamU, resetCamU };   // console e test
