// L8 SCENA 01 (05/12, SPERIMENTALE): lettore di scene a tracce temporali indipendenti, solo pagina di prova.
// Una scena è un file JSON (public/scene/<nome>.json) con 5 tracce: camera (solo PC), corpo, espressioni, testa, occhi.
// Ogni azione: t (inizio, s), dur (transizione, s), ease, parametri. Il valore di una traccia all'istante t si CALCOLA
// (dal bersaglio dell'azione precedente a quello dell'azione corrente), quindi pausa, ripartenza e posizionamento sono esatti.
// Riusa senza duplicare: pose FIXED (setPosture/buildFixed), volto su comando P01-1 (sorriso, occhiolino, inclinazione),
// preset dell'Expression Editor (/__preset), acconciature dell'Hair Editor. In VR la camera non si tocca: l'osservatore è libero.
import * as THREE from 'three';

const EASE = {
  lineare: (x) => x,
  morbida: (x) => x * x * (3 - 2 * x),
  entrata: (x) => x * x,
  uscita: (x) => 1 - (1 - x) * (1 - x),
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const k01 = (a, t) => (EASE[a.ease] || EASE.morbida)(a.dur > 0 ? clamp01((t - a.t) / a.dur) : 1);

export const SCENE = { name: '', data: null, t: 0, playing: false, on: false, dur: 10, frame916: true, status: '', presets: {}, err: '' };
let H = null;      // agganci della pagina: T(), F(), camera(), controls(), recipe(nome), asym(lato), setup(dati), start(), stop(), frame(on)
let bar = null, saved = null;
export function initScenePlayer(hooks) { H = hooks; }

// ---------- caricamento ----------
export async function loadScene(name = 'scena01') {
  SCENE.err = '';
  const r = await fetch(`/scene/${name}.json?t=${Date.now()}`);
  if (!r.ok) { SCENE.err = 'scena non trovata: ' + name; renderBar(); return null; }
  const d = await r.json(); SCENE.name = name; SCENE.data = d; SCENE.dur = d.durata || 10;
  for (const tr of Object.values(d.tracce || {})) tr.sort((a, b) => a.t - b.t);
  const names = new Set((d.tracce?.espressioni || []).map((a) => a.preset).filter(Boolean));   // preset dell'Expression Editor
  for (const n of names) if (!SCENE.presets[n]) {
    try { const p = await (await fetch('/__preset?name=' + encodeURIComponent(n))).json(); SCENE.presets[n] = p.pesi || {}; } catch { SCENE.err = 'preset mancante: ' + n; }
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
  if (a.preset) return sc(SCENE.presets[a.preset] || {});
  if (a.asimmetrico) return H.asym(a.asimmetrico === 'dx' ? 'r' : 'l', k);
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
  const [p, a] = span(SCENE.data.tracce.testa, t); if (!a) return { incl: 0, ferma: false };
  return { incl: lerp(p?.incl ?? a.incl ?? 0, a.incl ?? 0, p ? k01(a, t) : 1), ferma: !!a.ferma };
}
function eyesAt(t) {
  const tr = SCENE.data.tracce.occhi || []; let wink = null, gaze = true;
  for (const a of tr) {
    if (a.t > t + 1e-6) break;
    if (a.tipo === 'sguardo') gaze = a.camera !== false;
    if (a.tipo === 'occhiolino') {
      const close = a.chiusura ?? 0.08, hold = a.tenuta ?? 0.38, open = a.apertura ?? 0.12, lt = t - a.t;
      if (lt < close + hold + open) wink = { side: a.lato === 'dx' ? 'r' : 'l', t: lt, close, hold, open };
    }
  }
  return { wink, gaze };
}
const _qa = new THREE.Quaternion();
function bodyAt(t) {   // slerp fra le pose (quaternioni locali da FIXED); step 3 aggiungerà sfasamento e pose di passaggio
  const T = H.T(), [p, a] = span(SCENE.data.tracce.corpo, t); if (!a || !T?.postureQuats) return;
  const B = T.postureQuats(a.posa || null), A = p ? T.postureQuats(p.posa || null) : B, k = p ? k01(a, t) : 1;
  if (!A || !B) return;
  T.ARMS.forEach((o, i) => o.quaternion.copy(_qa.copy(A[i]).slerp(B[i], k)));
}

// ---------- applicazione (chiamata in useFrame prima di pf.update) ----------
const _p = new THREE.Vector3(), _tg = new THREE.Vector3();
export function sceneTick(dt, xr) {
  if (!SCENE.on || !SCENE.data) return;
  if (SCENE.playing) { SCENE.t = Math.min(SCENE.dur, SCENE.t + Math.min(dt, 0.1)); if (SCENE.t >= SCENE.dur) SCENE.playing = false; }
  const t = SCENE.t, T = H.T(), F = H.F();
  bodyAt(t);
  if (F) {
    const w = exprAt(t); F.smile = { from: {}, to: {}, t: 1, dur: 1, cur: w, name: 'scena' };
    const h = headAt(t); F.tilt.from = F.tilt.to = F.tilt.cur = h.incl; F.tilt.t = 1;
    const e = eyesAt(t); F.wink = e.wink ? { ...e.wink, t: Math.max(0, e.wink.t - Math.min(dt, 0.1)) } : null;   // pf.update aggiunge dt
    if (T?.aliveFlags) { T.aliveFlags.head = !h.ferma; T.aliveFlags.gaze = e.gaze; }
  }
  if (!xr) {   // camera cinematografica: SOLO sul PC
    const c = camAt(t), cam = H.camera(), ctl = H.controls(), root = T?.scene;
    if (c && cam && root) {
      root.getWorldPosition(_p); const az = THREE.MathUtils.degToRad(c.az);
      _tg.set(_p.x + c.x, _p.y + c.look, _p.z);
      cam.position.set(_p.x + c.x + Math.sin(az) * c.dist, _p.y + c.h, _p.z + Math.cos(az) * c.dist);
      if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
      if (ctl) { ctl.enabled = false; ctl.target.copy(_tg); }
      cam.lookAt(_tg);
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
    await H.setup?.(SCENE.data); H.start?.(); T?.stopPosture?.(); if (T?.idle) T.idle.on = false;
    SCENE.on = true; SCENE.t = 0; H.frame?.(SCENE.frame916);
  }
  renderBar(); if (autoplay) play();
}
export function play() { if (!SCENE.on) return openScene(SCENE.name || 'scena01', { autoplay: true }); if (SCENE.t >= SCENE.dur) SCENE.t = 0; SCENE.playing = true; syncBar(); }
export function pause() { SCENE.playing = false; syncBar(); }
export function toggle() { return SCENE.on && SCENE.playing ? pause() : play(); }
export function restart() { SCENE.t = 0; if (SCENE.on) SCENE.playing = true; else play(); syncBar(); }
export function seek(t) { SCENE.t = Math.min(SCENE.dur, Math.max(0, t)); syncBar(); }
export function closeScene() {
  if (!SCENE.on) return;
  SCENE.on = false; SCENE.playing = false;
  const T = H.T(), F = H.F(), cam = H.camera(), ctl = H.controls();
  F?.reset(); if (T?.aliveFlags && saved?.flags) Object.assign(T.aliveFlags, saved.flags);
  T?.setPosture?.(null); if (T?.idle && saved) T.idle.on = !!saved.idle;
  H.frame?.(false);
  if (cam && saved?.cam) { cam.position.copy(saved.cam); cam.fov = saved.fov; cam.updateProjectionMatrix(); }
  if (ctl) { ctl.enabled = true; if (saved?.tgt) ctl.target.copy(saved.tgt); ctl.update(); }
  H.stop?.(); bar?.remove(); bar = null;
}
export async function reloadScene() { const t = SCENE.t, pl = SCENE.playing; await loadScene(SCENE.name || 'scena01'); SCENE.t = Math.min(t, SCENE.dur); SCENE.playing = pl; renderBar(); }

// ---------- barra di controllo (PC) ----------
const fmt = (x) => x.toFixed(2).padStart(5, ' ');
function renderBar() {
  if (!SCENE.on && !SCENE.err) return;
  if (!bar) { bar = document.createElement('div'); bar.id = 'scene-bar'; document.body.appendChild(bar); }
  Object.assign(bar.style, { position: 'fixed', right: '10px', bottom: '10px', zIndex: 45, background: 'rgba(10,14,20,.88)',
    color: '#dde', font: '12px system-ui', padding: '6px 10px', borderRadius: '6px', display: 'flex', gap: '6px', alignItems: 'center' });
  bar.innerHTML = `<b>🎬 ${SCENE.data?.nome || SCENE.name}</b>
    <button id="sc-rs" title="ricomincia">⏮</button><button id="sc-pp" style="min-width:34px"></button>
    <input id="sc-sl" type="range" min="0" max="${SCENE.dur}" step="0.01" style="width:260px"><span id="sc-t" style="font-family:monospace"></span>
    <label title="inquadratura verticale come il video di riferimento (solo PC)"><input id="sc-916" type="checkbox" ${SCENE.frame916 ? 'checked' : ''}> 9:16</label>
    <button id="sc-rl" title="rilegge il file della scena (tempi e azioni modificati)">↻ file</button><button id="sc-x" title="esce: camera libera, pose e volto come prima">✕</button>
    <span style="color:#f88">${SCENE.err}</span>`;
  const $ = (id) => bar.querySelector(id);
  $('#sc-rs').onclick = restart; $('#sc-pp').onclick = toggle; $('#sc-x').onclick = closeScene; $('#sc-rl').onclick = reloadScene;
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
if (typeof window !== 'undefined') window.__scene = { SCENE, openScene, closeScene, play, pause, toggle, restart, seek, reloadScene };   // console e test
