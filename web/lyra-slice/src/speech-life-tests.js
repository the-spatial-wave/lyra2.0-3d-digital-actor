// L7.5 (SPERIMENTALE) — test di "Vita nel parlato" ed espressioni E0–E7. Caricato solo da console:
//   await window.__l75.runTests()
// Misure deterministiche (orologio simulato a 90 Hz, come il Quest), nessun audio necessario.
import * as THREE from 'three';
import { LIFE_MODES, LIFE_ORDER, createExpressions, writeFace, createLife, evalLife } from './speech-life.js';
import { loadClip, evaluateMix, evaluate, speechState } from './lipsync-it.js';

const VIS = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS',
  'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const VOWK = ['viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const r3 = (x) => +x.toFixed(3);

/** Simula un discorso completo a dt fisso: espressione + vita + bocca (come il fotogramma della pagina, senza ossa). */
function simulate(EXPRESSIONS, clip, track, { expr, mode, mix = true, stopAt = null, dt = 1 / 90, tail = 1.2 }) {
  const E = createExpressions(EXPRESSIONS); E.set(expr); E.snap();
  const L = createLife(); L.setMode(mode); L.setTrack(track);
  const dur = clip.buffer.duration, frames = [];
  for (let t = -0.3; t < dur + tail; t += dt) {
    const speaking = t >= 0 && t < (stopAt ?? dur);
    E.update(dt, speaking); L.update(dt, speaking, t);
    const w = writeFace({}, E, L);
    if (speaking) { const sp = mix ? evaluateMix(clip, t) : evaluate(clip.pkg, t, speechState.vowelGain); for (const v of VIS) w[v] = sp[v] || 0; }
    if (L.out.blink > 0) w.eyeBlinkLeft = w.eyeBlinkRight = L.out.blink;
    frames.push({ t, w, o: { ...L.out }, gate: L.gate, speakF: E.speakF });
  }
  return { frames, E, L };
}

/** Mosaico sincrono (non dipende da requestAnimationFrame): ogni cella = pesi + ossa calcolati qui, render, ritaglio.
 *  rows/cols: [[etichetta, (stato) => void]] che riempiono stato = { expr, mode, clip, t, speaking }.
 *  Il livello base (alive.js) resta fermo nella posa del momento: le differenze tra celle sono solo espressione/vita/bocca. */
export async function mosaic({ EXPRESSIONS, trackFor, lifeRig, scene, t33 }, rows, cols, { cell = 230, crop = 430, dy = 0.03, title = '' } = {}) {
  const gl = t33.gl, camera = t33.camera; let root = scene; while (root.parent) root = root.parent;
  const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
  const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const n in w) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = w[n]; } } };
  const W = 1200, H = 900, old = gl.getSize(new THREE.Vector2()), oldPR = gl.getPixelRatio(), oldAsp = camera.aspect;
  const out = document.createElement('canvas'); out.width = 200 + cols.length * cell; out.height = 92 + rows.length * cell;
  const g = out.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#ddd'; g.font = '15px sans-serif'; g.fillText(title, 10, 20);
  g.font = '14px sans-serif'; g.fillStyle = '#7ff'; cols.forEach(([l], j) => String(l).split('\n').forEach((ln, k) => g.fillText(ln, 200 + j * cell + 6, 38 + k * 17)));
  const wasFrozen = t33.frozen; t33.frozen = true; t33.faceCam(true);
  gl.setPixelRatio(1); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  const head = scene.getObjectByName('head');
  for (let i = 0; i < rows.length; i++) {
    g.fillStyle = '#eee'; g.font = '15px sans-serif';
    String(rows[i][0]).split('\n').forEach((ln, k) => g.fillText(ln, 8, 92 + i * cell + cell / 2 - 8 + k * 18));
    for (let j = 0; j < cols.length; j++) {
      const st = { expr: Object.keys(EXPRESSIONS)[0], mode: 'off', clip: null, t: 0, speaking: false };
      rows[i][1](st); cols[j][1](st);
      const E = createExpressions(EXPRESSIONS); E.set(st.expr); E.snap(); E.speakF = st.speaking ? 1 : 0;
      const o = st.clip ? evalLife(trackFor(st.clip), st.t, LIFE_MODES[st.mode], st.mode, {}) : { brow: 0, nod: 0, roll: 0, yaw: 0, pitch: 0, blink: 0 };
      const w = writeFace({}, E, { out: o });
      if (st.speaking && st.clip) { const sp = evaluateMix(st.clip, st.t); for (const k of VIS) w[k] = sp[k] || 0; }
      if (o.blink > 0) w.eyeBlinkLeft = w.eyeBlinkRight = o.blink;
      setW(w); lifeRig.apply(o); root.updateMatrixWorld(true);
      gl.render(root, camera);
      const m = head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0.09)).project(camera);
      const cx = (m.x + 1) / 2 * W, cy = (1 - m.y) / 2 * H;
      g.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 200 + j * cell, 92 + i * cell, cell - 3, cell - 3);
      lifeRig.undo();
    }
  }
  gl.setPixelRatio(oldPR); gl.setSize(old.x, old.y, false); camera.aspect = oldAsp; camera.updateProjectionMatrix();
  t33.frozen = wasFrozen;
  return out.toDataURL('image/jpeg', 0.88);
}

export async function runTests({ EXPRESSIONS, trackFor, lifeRig, scene, t33 }) {
  const res = {}, names = Object.keys(EXPRESSIONS);
  const clips = {}; for (const id of ['sara_ts:it01', 'sara_ts:it02']) clips[id] = await loadClip(id);

  // ---- T1: E0–E7 senza parlato = ricetta esatta (regressione), transizione morbida (nessun salto)
  {
    const rows = {};
    for (const n of names) {
      const E = createExpressions(EXPRESSIONS); E.set(names[0]); E.snap(); E.set(n);
      let maxStep = 0, prev = writeFace({}, E, null);
      for (let i = 0; i < 180; i++) {   // 2 s a 90 Hz
        E.update(1 / 90, false); const w = writeFace({}, E, null);
        for (const k of E.keys) maxStep = Math.max(maxStep, Math.abs((w[k] || 0) - (prev[k] || 0))); prev = w;
      }
      let err = 0; for (const k of E.keys) err = Math.max(err, Math.abs((prev[k] || 0) - (EXPRESSIONS[n][k] ?? 0)));
      rows[n] = { erroreRicetta: +err.toExponential(1), passoMaxPerFotogramma: r3(maxStep) };
    }
    res.T1_espressioni = { ok: Object.values(rows).every((r) => r.erroreRicetta < 1e-3 && r.passoMaxPerFotogramma < 0.1), rows };
  }

  // ---- T2: chiusure P/B/M e F/V con ogni espressione e ogni modalità (bocca Mista e Precisa)
  {
    const out = { minMista: Infinity, minPrecisa: Infinity, vocaliMax: 0, apriboccaMax: 0, n: 0, peggiori: [] };
    const openers = ['jawOpen', 'mouthClose', 'mouthFunnel', 'mouthPucker', 'mouthShrugUpper', 'mouthShrugLower'];
    let mouthDiffModes = 0;
    for (const [id, clip] of Object.entries(clips)) {
      const track = trackFor(clip);
      const cores = clip.pkg.visemes.segments.filter((s) => s.v === 'PP' || s.v === 'FF').map((s) => ({ v: s.v, t: (s.start + Math.max(s.end, s.start + 0.05)) / 2 }));
      for (const mix of [true, false]) for (const n of names) {
        const E = createExpressions(EXPRESSIONS); E.set(n); E.snap(); E.speakF = 1;
        for (const c of cores) {
          const sp = mix ? evaluateMix(clip, c.t) : evaluate(clip.pkg, c.t, speechState.vowelGain);
          let ref = null;
          for (const m of LIFE_ORDER) {
            const o = evalLife(track, c.t, LIFE_MODES[m], m, {});
            const w = writeFace({}, E, { out: o }); for (const v of VIS) w[v] = sp[v] || 0;
            const cl = w['viseme_' + c.v], vow = VOWK.reduce((a, k) => a + (w[k] || 0), 0), op = openers.reduce((a, k) => a + (w[k] || 0), 0);
            out.n++; out.vocaliMax = Math.max(out.vocaliMax, vow); out.apriboccaMax = Math.max(out.apriboccaMax, op);
            if (mix) out.minMista = Math.min(out.minMista, cl); else out.minPrecisa = Math.min(out.minPrecisa, cl);
            if (mix && cl < 0.9) out.peggiori.push(`${id} ${mix ? 'Mista' : 'Precisa'} ${n} ${m} ${c.v}@${c.t.toFixed(2)}=${cl.toFixed(2)}`);
            const mouth = Object.keys(w).filter((k) => k.startsWith('mouth') || k.startsWith('jaw') || k.startsWith('viseme')).map((k) => w[k]).join();
            if (ref === null) ref = mouth; else if (ref !== mouth) mouthDiffModes++;
          }
        }
      }
    }
    out.minMista = r3(out.minMista); out.minPrecisa = r3(out.minPrecisa); out.vocaliMax = r3(out.vocaliMax); out.apriboccaMax = r3(out.apriboccaMax); out.peggiori = out.peggiori.slice(0, 8);
    out.boccaDiversaTraModalita = mouthDiffModes;   // la vita non tocca la bocca: deve essere 0
    // Mista (approvata): ≥ 0,9. Precisa: invariata da L7-A (la vita non tocca la bocca), riportata per confronto
    res.T2_chiusure = { ok: out.minMista >= 0.9 && out.apriboccaMax === 0 && mouthDiffModes === 0, ...out };
  }

  // ---- T3/T4: scatti (passo massimo per fotogramma a 90 Hz) e ritorno pulito, frase intera e "Ferma" a metà
  {
    const rows = {};
    for (const [id, clip] of Object.entries(clips)) for (const m of LIFE_ORDER) for (const stop of [null, 'meta', 'blink']) for (const n of ['E0 Neutro', 'E1 Sorriso', 'E3 Entusiasta', 'E7 Sorpresa']) {
      const track = trackFor(clip), lastBlink = (track.blinks[m] || []).slice(-1)[0];
      // 'blink': il parlato si ferma a metà dell'ultimo blink (caso reale: fine frase con latenza d'uscita)
      const stopAt = stop === 'meta' ? clip.buffer.duration * 0.43 : stop === 'blink' ? (lastBlink ?? track.speechEnd) + 0.06 : null;
      const { frames, E, L } = simulate(EXPRESSIONS, clip, track, { expr: n, mode: m, stopAt });
      const ch = ['brow', 'nod', 'roll', 'yaw', 'pitch'], step = Object.fromEntries(ch.map((k) => [k, 0]));
      let morphStep = 0, morphKey = '', blinkStep = 0;
      for (let i = 1; i < frames.length; i++) {
        for (const k of ch) step[k] = Math.max(step[k], Math.abs(frames[i].o[k] - frames[i - 1].o[k]));
        const a = frames[i].w, b = frames[i - 1].w;
        blinkStep = Math.max(blinkStep, Math.abs((a.eyeBlinkLeft || 0) - (b.eyeBlinkLeft || 0)));
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
          if (k.startsWith('viseme') || k.startsWith('eyeBlink')) continue;   // bocca = lip-sync (già approvato); blink = impulso voluto
          const d = Math.abs((a[k] || 0) - (b[k] || 0)); if (d > morphStep) { morphStep = d; morphKey = k; }
        }
      }
      const last = frames[frames.length - 1];
      let endErr = 0; for (const k of E.keys) endErr = Math.max(endErr, Math.abs((last.w[k] || 0) - (EXPRESSIONS[n][k] ?? 0)));
      const clean = ch.every((k) => last.o[k] === 0) && last.o.blink === 0 && L.gate === 0 && !L.owned && E.speakF === 0 && endErr < 1e-3;
      const peak = Object.fromEntries(ch.map((k) => [k, r3(Math.max(...frames.map((f) => Math.abs(f.o[k]))))]));
      const nBlink = frames.reduce((a, f, i) => a + (i && f.o.blink > 0.5 && frames[i - 1].o.blink <= 0.5 ? 1 : 0), 0);
      rows[`${id.split(':')[1]} ${m} ${stop === 'meta' ? 'Ferma a metà' : stop === 'blink' ? 'fine durante blink' : 'intera'} ${n}`] = {
        picchi: peak, blink: nBlink,
        passoMax: { sopracciglia: r3(step.brow), cenno_gradi: r3(step.nod), inclinazione_gradi: r3(step.roll), sguardo_gradi: r3(Math.max(step.yaw, step.pitch)), morphEspressione: r3(morphStep), blink: r3(blinkStep), quale: morphKey },
        ritornoPulito: clean,
      };
    }
    const all = Object.values(rows);
    // limiti di "scatto" = velocità oltre le quali il movimento non è più fluido a 90 Hz:
    // sopracciglia 2,7/s, testa 40°/s (cenno) e 18°/s (inclinazione), occhi 63°/s (saccade breve), morph espressione 5,4/s,
    // blink 13,5/s (la chiusura del blink attuale è 12,5/s: un salto oltre questo = riapertura di scatto)
    const lim = { sopracciglia: 0.03, cenno_gradi: 0.45, inclinazione_gradi: 0.2, sguardo_gradi: 0.7, morphEspressione: 0.06, blink: 0.15 };
    const viol = Object.entries(rows).filter(([, r]) => Object.entries(lim).some(([k, v]) => r.passoMax[k] > v)).map(([k, r]) => `${k}: ${JSON.stringify(r.passoMax)}`);
    res.T3_scatti = { ok: viol.length === 0, limitiPerFotogramma90Hz: lim, violazioni: viol.slice(0, 6),
      peggiore: Object.fromEntries(Object.keys(lim).map((k) => [k, Math.max(...all.map((r) => r.passoMax[k]))])) };
    res.T4_ritornoPulito = { ok: all.every((r) => r.ritornoPulito), casi: all.length, falliti: Object.entries(rows).filter(([, r]) => !r.ritornoPulito).map(([k]) => k) };
    // ordine delle ampiezze: Spenta = 0 < Sobria < Espressiva (stesse frasi)
    const pk = (m, k) => Math.max(...Object.entries(rows).filter(([key]) => key.includes(` ${m} intera E0`)).map(([, r]) => r.picchi[k]));
    const ord = Object.fromEntries(['brow', 'nod', 'yaw'].map((k) => [k, LIFE_ORDER.map((m) => pk(m, k))]));
    const bl = Object.fromEntries(LIFE_ORDER.map((m) => [m, Object.entries(rows).filter(([key]) => key.includes(` ${m} intera E0`)).map(([, r]) => r.blink)]));
    res.T7_ampiezze = { ok: Object.values(ord).every(([a, b, c]) => a === 0 && b > 0 && c > b), picchi_off_sobria_espressiva: ord, blinkPerFrase: bl };
  }

  // ---- T9: allineamento parole ↔ fonemi e accenti (ogni fonema in una sola parola; vocale tonica attesa)
  {
    const exp = { 'sara_ts:it01': { Buongiorno: 0.3305, Lyra: null, bordo: null }, 'sara_ts:it02': { Mamma: 0.0568 } };
    const out = {}; let ok = true;
    for (const [id, clip] of Object.entries(clips)) {
      const tr = trackFor(clip), nPh = clip.pkg.phonemes.length, owned = tr.words.reduce((a, w) => a + w.nPh, 0);
      const stress = Object.fromEntries(tr.words.filter((w) => w.content).map((w) => [w.text, r3(w.stress)]));
      const chk = Object.entries(exp[id]).filter(([, v]) => v != null).map(([w, v]) => [w, stress[w], Math.abs(stress[w] - v) < 0.002]);
      const gazeInPause = tr.ev.gaze.map((g) => ({ da: r3(g.start), a: r3(g.end), dentroPausa: g.end > g.start }));
      ok = ok && owned === nPh && chk.every((c) => c[2]) && gazeInPause.every((g) => g.dentroPausa);
      out[id] = { scartoParole_s: r3(tr.wordOffset), fonemiAssegnati: `${owned}/${nPh}`, controlli: chk, accenti: stress, sguardo: gazeInPause, blink: tr.blinks };
    }
    res.T9_allineamento = { ok, ...out };
  }

  // ---- T5: ossa — cenno additivo, occhi che compensano (niente doppia animazione), undo esatto, nessuna deriva
  if (lifeRig && scene) {
    const head = scene.getObjectByName('head'), eye = scene.getObjectByName('l_eye'), neck = scene.getObjectByName('neck2');
    const wasFrozen = t33.frozen, prevMode = window.__l75.LIFE.mode; t33.frozen = true;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());
    const ang = (a, b) => THREE.MathUtils.radToDeg(a.angleTo(b));
    const snap = () => [neck, head, eye].map((o) => o.quaternion.clone());
    // il fotogramma della pagina fa undo/apply: per misurare a mano si lavora tra due fotogrammi con vita spenta
    window.__l75.LIFE.setMode('off'); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    lifeRig.undo();
    const q0 = snap(), h0 = wq(head), e0 = wq(eye);
    lifeRig.apply({ nod: 2.8, roll: 0, yaw: 0, pitch: 0 });
    const nodHead = ang(h0, wq(head)), nodEye = ang(e0, wq(eye)); lifeRig.undo();
    lifeRig.apply({ nod: 0, roll: 0, yaw: 4, pitch: 0 });
    const gzHead = ang(h0, wq(head)), gzEye = ang(e0, wq(eye)); lifeRig.undo();
    lifeRig.apply({ nod: 2.8, roll: 1.2, yaw: 4, pitch: 1 });
    const bothEye = ang(e0, wq(eye)); lifeRig.undo();
    // differenza per componente (l'angolo non va bene: il quaternione dell'occhio nel GLB ha norma 1 − 4e-11)
    const cdiff = (A, B) => Math.max(...A.map((q, i) => Math.max(Math.abs(q.x - B[i].x), Math.abs(q.y - B[i].y), Math.abs(q.z - B[i].z), Math.abs(q.w - B[i].w))));
    const undoErr = cdiff(snap(), q0);
    for (let i = 0; i < 300; i++) { lifeRig.undo(); lifeRig.apply({ nod: 2.8 * Math.sin(i), roll: 1, yaw: 3, pitch: -1 }); }
    lifeRig.undo();
    const drift = cdiff(snap(), q0);
    t33.frozen = wasFrozen; window.__l75.LIFE.setMode(prevMode);
    res.T5_ossa = {
      ok: Math.abs(nodHead - 2.8) < 0.05 && nodEye < 0.05 && gzHead < 1e-3 && Math.abs(gzEye - 4) < 0.05 && undoErr < 1e-4 && drift < 1e-4,
      cenno_testa_gradi: r3(nodHead), cenno_occhio_gradi: r3(nodEye), sguardo_testa_gradi: r3(gzHead), sguardo_occhio_gradi: r3(gzEye),
      tutto_insieme_occhio_gradi: r3(bothEye), erroreUndo_componenti: undoErr, deriva300cicli_componenti: drift,
    };
  }

  // ---- T6: costo per fotogramma (PC). Sul Quest: leggere "vita … ms" sul pannello VR
  {
    const track = trackFor(clips['sara_ts:it01']), o = {}, A = LIFE_MODES.espressiva, N = 20000;
    const t0 = performance.now(); for (let i = 0; i < N; i++) evalLife(track, (i % 650) / 100, A, 'espressiva', o);
    const per = (performance.now() - t0) / N;
    let rig = null;
    if (lifeRig) { const M = 2000, t1 = performance.now(); for (let i = 0; i < M; i++) { lifeRig.apply({ nod: 1, roll: 0.5, yaw: 2, pitch: 1 }); lifeRig.undo(); } rig = (performance.now() - t1) / M; }
    res.T6_prestazioni_PC = { evalLife_ms: +per.toFixed(4), ossaApplyUndo_ms: rig && +rig.toFixed(4), updateLive_msMedio: +window.__l75.LIFE.msAvg.toFixed(4) };
  }
  // ---- T8: chiusura REALE delle labbra (vertici della linea mediana, spazio della testa) nel nucleo di ogni P/B/M,
  // bocca Mista, E0–E7 × Spenta/Sobria/Espressiva, con cenni/sguardo applicati alle ossa. Sincrono (niente rAF).
  if (scene && lifeRig) {
    const face = scene.getObjectByName('Genesis9_5'), head = scene.getObjectByName('head');
    const U = [395, 396, 405, 2830], Lw = [25, 97, 133, 147];          // bordo labbro superiore / inferiore (mediana)
    const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
    const v = new THREE.Vector3(), inv = new THREE.Matrix4(), sc = new THREE.Vector3();
    const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const n in w) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = w[n]; } } };
    const gap = () => {
      scene.updateMatrixWorld(true); head.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); inv.copy(head.matrixWorld).invert();
      const y = (i) => { face.getVertexPosition(i, v); return v.applyMatrix4(face.matrixWorld).applyMatrix4(inv).y; };
      return (Math.min(...U.map(y)) - Math.max(...Lw.map(y))) * sc.y * 1000;   // mm, > 0 = labbra separate
    };
    const wasFrozen = t33.frozen; t33.frozen = true;
    setW({}); const gRest = gap(); setW({ viseme_PP: 1 }); const gPP = gap();
    const rows = [];
    for (const [id, clip] of Object.entries(clips)) {
      const track = trackFor(clip);
      const cores = clip.pkg.visemes.segments.filter((s) => s.v === 'PP').map((s) => (s.start + Math.max(s.end, s.start + 0.05)) / 2);
      for (const m of LIFE_ORDER) for (const n of names) {
        const E = createExpressions(EXPRESSIONS); E.set(n); E.snap(); E.speakF = 1;
        for (const t of cores) {
          const o = evalLife(track, t, LIFE_MODES[m], m, {});
          const w = writeFace({}, E, { out: o }), sp = evaluateMix(clip, t); for (const k of VIS) w[k] = sp[k] || 0;
          setW(w); lifeRig.apply(o); rows.push({ id: id.split(':')[1], m, n, t: r3(t), gap: +gap().toFixed(2) }); lifeRig.undo();
        }
      }
    }
    t33.frozen = wasFrozen;
    const agg = (key) => Object.fromEntries([...new Set(rows.map((r) => r[key]))].map((k) => { const g = rows.filter((r) => r[key] === k).map((r) => r.gap).sort((a, b) => a - b); return [k, { max: g[g.length - 1], mediana: g[g.length >> 1] }]; }));
    const e0off = rows.filter((r) => r.n === names[0] && r.m === 'off');
    const worstDelta = Math.max(...rows.map((r) => r.gap - e0off.find((b) => b.id === r.id && b.t === r.t).gap));
    res.T8_labbra_mm = {
      ok: worstDelta <= 0.3,   // nessuna combinazione apre le labbra più di 0,3 mm rispetto a E0 Spenta (= L7-A approvato)
      riposo_mm: +gRest.toFixed(2), soloPP1_mm: +gPP.toFixed(2), misure: rows.length,
      E0spenta_max_mm: Math.max(...e0off.map((r) => r.gap)), peggiorScartoDaE0spenta_mm: +worstDelta.toFixed(2),
      perEspressione: agg('n'), perModalita: agg('m'), peggiori: rows.slice().sort((a, b) => b.gap - a.gap).slice(0, 5),
    };
  }
  res.ok = Object.values(res).filter((v) => v && typeof v === 'object' && 'ok' in v).every((v) => v.ok);
  return res;
}
