// L7.5 Human Realism — Passo 2: test e mosaici del "Volto Human Natural" (profili emotivi di sopracciglia e guance).
// Caricato solo da console:  await __hf.runFaceTests()   ·   await __hf.faceMosaic({ far: false|true })
import * as THREE from 'three';
import { HUMAN_NATURAL, speechBlinks, createHumanFace, createHumanEmotion, HUMAN_PROFILES, HUMAN_FACE, UPPER_FACE, accentAt } from './human-face.js';
import { LIFE_MODES, createExpressions, writeFace, evalLife } from './speech-life.js';
import { loadClip, evaluateMix } from './lipsync-it.js';

const VIS = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS',
  'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const r2 = (x) => +x.toFixed(2), r3 = (x) => +x.toFixed(3);
const isMouthKey = (k) => /^(mouth|jaw|viseme|tongue|cheekPuff)/.test(k);

/** Ricompone il volto come il fotogramma della pagina (senza ossa): layer 'l75' | 'natural'. */
function composeFace(EXPRESSIONS, { expr, mode, layer, clip, track, t, speaking = true, exprT = 3 }) {
  const E = createExpressions(EXPRESSIONS); E.set(expr); E.snap(); E.speakF = speaking ? 1 : 0;
  const o = evalLife(track, t, LIFE_MODES[mode], mode, {});
  let w;
  if (layer === 'natural') {
    w = writeFace({}, E, { out: { ...o, brow: 0 } });
    const H = createHumanEmotion(EXPRESSIONS);
    H.update(0, { expr, speakF: E.speakF, t: speaking ? t : null, track, mode, still: true, exprT });
    H.write(w);
  } else w = writeFace({}, E, { out: o });
  if (speaking && clip) { const sp = evaluateMix(clip, t); for (const v of VIS) w[v] = sp[v] || 0; }
  return { w, o };
}

export async function runFaceTests({ trackFor, lifeRig, scene, t33, EXPRESSIONS }) {
  const res = {}, names = Object.keys(EXPRESSIONS), modes = ['off', 'sobria', 'espressiva'];
  const clips = {}; for (const id of ['sara_ts:it01', 'sara_ts:it02']) clips[id] = await loadClip(id);

  // ---- HF1: il livello tocca SOLO la parte alta del volto (brow*, eyeSquint*, cheekSquint*, eyeWide*)
  {
    const bad = new Set(); let n = 0; const clip = clips['sara_ts:it01'], tr = trackFor(clip);
    for (const e of names) for (const sf of [0, 0.5, 1]) for (const m of modes) for (const exprT of [0, 0.8, 3]) {
      const H = createHumanEmotion(EXPRESSIONS);
      for (const t of [0.5, 1.0, 2.0, 3.0, 4.5]) {
        const w = { ...EXPRESSIONS[e], viseme_PP: 0.9, viseme_aa: 0.4, jawOpen: 0.2 };
        H.update(0, { expr: e, speakF: sf, t, track: tr, mode: m, still: true, exprT });
        const o = H.write({ ...w }); n++;
        for (const k of new Set([...Object.keys(w), ...Object.keys(o)])) if ((w[k] || 0) !== (o[k] || 0) && !UPPER_FACE.test(k)) bad.add(k);
      }
    }
    res.HF1_soloParteAlta = { ok: bad.size === 0, casi: n, chiaviFuoriAmbito: [...bad] };
  }

  // ---- HF2: lip-sync Mista invariato (bocca, mascella, visemi identici a L7.5) su P/B/M, F/V e ogni 50 ms della frase
  {
    let diff = 0, n = 0, minPP = Infinity;
    for (const clip of Object.values(clips)) {
      const tr = trackFor(clip), dur = clip.buffer.duration;
      const cores = clip.pkg.visemes.segments.filter((s) => s.v === 'PP' || s.v === 'FF').map((s) => ({ v: s.v, t: (s.start + Math.max(s.end, s.start + 0.05)) / 2 }));
      const ts = [...cores.map((c) => c.t), ...Array.from({ length: Math.floor(dur / 0.05) }, (_, i) => i * 0.05)];
      for (const e of names) for (const m of modes) for (const t of ts) {
        const A = composeFace(EXPRESSIONS, { expr: e, mode: m, layer: 'l75', clip, track: tr, t }).w;
        const B = composeFace(EXPRESSIONS, { expr: e, mode: m, layer: 'natural', clip, track: tr, t }).w;
        n++;
        for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (isMouthKey(k) && (A[k] || 0) !== (B[k] || 0)) { diff++; break; }
      }
      for (const c of cores) if (c.v === 'PP') for (const e of names) minPP = Math.min(minPP, composeFace(EXPRESSIONS, { expr: e, mode: 'espressiva', layer: 'natural', clip, track: tr, t: c.t }).w.viseme_PP);
    }
    res.HF2_lipsyncInvariato = { ok: diff === 0 && minPP >= 0.9, confronti: n, fotogrammiConBoccaDiversa: diff, minPP_Mista: r3(minPP) };
  }

  // ---- HF3: chiusura REALE delle labbra su P/B/M (vertici mediani, come T8): Human vs L7.5, stesse ossa e stessi visemi
  if (scene && lifeRig && t33) {
    const face = scene.getObjectByName('Genesis9_5'), head = scene.getObjectByName('head');
    const U = [395, 396, 405, 2830], Lw = [25, 97, 133, 147];
    const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
    const v = new THREE.Vector3(), inv = new THREE.Matrix4(), sc = new THREE.Vector3();
    const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const k in w) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = w[k]; } } };
    const gap = () => {
      scene.updateMatrixWorld(true); head.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); inv.copy(head.matrixWorld).invert();
      const y = (i) => { face.getVertexPosition(i, v); return v.applyMatrix4(face.matrixWorld).applyMatrix4(inv).y; };
      return (Math.min(...U.map(y)) - Math.max(...Lw.map(y))) * sc.y * 1000;
    };
    const wasFrozen = t33.frozen; t33.frozen = true;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); lifeRig.undo();
    let worst = -Infinity, maxGapH = -Infinity, n = 0; const per = {};
    for (const clip of Object.values(clips)) {
      const tr = trackFor(clip);
      const cores = clip.pkg.visemes.segments.filter((s) => s.v === 'PP').map((s) => (s.start + Math.max(s.end, s.start + 0.05)) / 2);
      for (const m of modes) for (const e of names) for (const t of cores) {
        const A = composeFace(EXPRESSIONS, { expr: e, mode: m, layer: 'l75', clip, track: tr, t });
        const B = composeFace(EXPRESSIONS, { expr: e, mode: m, layer: 'natural', clip, track: tr, t });
        lifeRig.apply(A.o); setW(A.w); const gA = gap(); setW(B.w); const gB = gap(); lifeRig.undo(); n++;
        worst = Math.max(worst, gB - gA); maxGapH = Math.max(maxGapH, gB);
        per[e] = Math.max(per[e] ?? -Infinity, r2(gB));
      }
    }
    t33.frozen = wasFrozen;
    res.HF3_labbraPBM_mm = { ok: worst <= 0.3 && maxGapH < 0, misure: n, peggiorScartoDaL75_mm: r3(worst), aperturaMax_Human_mm: r2(maxGapH), maxPerEspressione_mm: per,
      nota: '< 0 = labbra a contatto; stessi visemi e stesse ossa nei due casi, cambia solo la parte alta del volto' };
  }

  // ---- HF4: stabilità a 90 e 72 Hz: frase intera con cambio di espressione al 40 %, "Ferma" al 60 %, blink Human attivo
  {
    const rows = {}, lid = createHumanFace(scene).lid, lim = 0.06;   // limite come T3 (morph dell'espressione)
    const okRow = (r, hz) => r.passoMax <= lim * 90 / hz + 1e-9 && r.chiusuraBlinkScartoMax_mm <= 0.3 && r.ritornoErrore < 1e-3 && r.oltreTetto === 0;
    for (const [id, clip] of Object.entries(clips)) for (const hz of [90, 72]) for (const m of modes)
      for (const [e1, e2] of [['E1 Sorriso', 'E7 Sorpresa'], ['E4 Attenta', 'E6 Preoccupata'], ['E7 Sorpresa', 'E0 Neutro'], ['E5 Curiosa', 'E3 Entusiasta']]) for (const stop of [null, 0.6]) {
        const tr = trackFor(clip), dt = 1 / hz, dur = clip.buffer.duration, stopAt = stop ? dur * stop : dur;
        const E = createExpressions(EXPRESSIONS); E.set(e1); E.snap();
        const H = createHumanEmotion(EXPRESSIONS), S = createHumanFace(scene); S.clk = 0; S.nextIdle = 99;
        let prev = null, prevB = null, blinkWide = 0, maxStep = 0, stepKey = '', worstLid = 0, endErr = 0, overCap = 0;
        for (let t = -0.3; t < dur + 2.0; t += dt) {
          const speaking = t >= 0 && t < stopAt;
          if (t >= dur * 0.4 && E.current !== e2) E.set(e2);
          E.update(dt, speaking);
          const o = evalLife(tr, speaking ? t : -9, LIFE_MODES[m], m, {});
          const w = writeFace({}, E, { out: { ...o, brow: 0 } });
          H.update(dt, { expr: E.current, speakF: E.speakF, t: speaking ? t : null, track: tr, mode: m });
          H.write(w);
          const wf = { ...w };                     // uscita del livello Volto (prima del blink, che rilascia eyeWide con la palpebra)
          S.update(dt, { speaking, t, track: tr }); S.write(w);
          if (S.blink > 0.999) for (const side of ['Left', 'Right']) worstLid = Math.max(worstLid, Math.abs(lid.gap(side, w) - HUMAN_NATURAL.targetGapMm));
          for (const k of H.keys) if ((wf[k] || 0) > Math.max(EXPRESSIONS[E.current][k] || 0, HUMAN_FACE.cap) + 1e-9) overCap++;
          if (prev) for (const k of H.keys) { const d = Math.abs((wf[k] || 0) - (prev[k] || 0)); if (d > maxStep) { maxStep = d; stepKey = k; } }
          if (prevB) for (const k of ['eyeWideLeft', 'eyeWideRight']) blinkWide = Math.max(blinkWide, Math.abs((w[k] || 0) - (prevB[k] || 0)));
          prev = wf; prevB = w;
          if (t >= dur + 1.9 && !endErr) {         // a fine parlato: ricetta (× attenuazione di E7) senza residui
            const r = EXPRESSIONS[E.current], dd = HUMAN_PROFILES[E.current].decay; let e = 0;
            for (const k of H.keys) { const dec = dd && (!dd.only || dd.only.test(k)) ? H.decay : 1; e = Math.max(e, Math.abs((wf[k] || 0) - (r[k] || 0) * dec)); }
            endErr = e || 1e-12;
          }
        }
        rows[`${id.split(':')[1]} ${hz}Hz ${m} ${e1.split(' ')[0]}→${e2.split(' ')[0]}${stop ? ' Ferma' : ''}`] = { hz, passoMax: r3(maxStep), quale: stepKey, eyeWideConBlink_passo: r3(blinkWide), chiusuraBlinkScartoMax_mm: r3(worstLid), ritornoErrore: +endErr.toExponential(1), oltreTetto: overCap };
      }
    const all = Object.entries(rows);
    res.HF4_stabilita = { ok: all.every(([, r]) => okRow(r, r.hz)), casi: all.length, limitePasso90Hz: lim,
      peggiorPasso90: Math.max(...all.filter(([, r]) => r.hz === 90).map(([, r]) => r.passoMax)), peggiorPasso72: Math.max(...all.filter(([, r]) => r.hz === 72).map(([, r]) => r.passoMax)),
      peggiorChiusuraBlink_mm: Math.max(...all.map(([, r]) => r.chiusuraBlinkScartoMax_mm)),
      eyeWideRilasciatoDalBlink_passoMax: Math.max(...all.map(([, r]) => r.eyeWideConBlink_passo)),   // passo 1 (approvato): eyeWide × (1 − blink), segue la palpebra
 peggiorRitorno: Math.max(...all.map(([, r]) => r.ritornoErrore)),
      falliti: all.filter(([, r]) => !okRow(r, r.hz)).slice(0, 6) };
  }

  // ---- HF5: geometria della parte alta del volto (mm): distanze fra le otto espressioni. Solo misura, nessuna soglia.
  {
    const face = scene.getObjectByName('Genesis9_5'), D = face.morphTargetDictionary, MA = face.geometry.morphAttributes.position, Pp = face.geometry.attributes.position;
    const lid = createHumanFace(scene).lid, lo = lid.sides.Left.lo, y0 = Pp.getY(lo), z0 = Pp.getZ(lo);
    const verts = []; for (let i = 0; i < Pp.count; i++) { const y = Pp.getY(i); if (y > y0 - 0.012 && y < y0 + 0.055 && Math.abs(Pp.getX(i)) < 0.075 && Pp.getZ(i) > z0 - 0.035) verts.push(i); }
    const field = (w) => {
      const f = new Float32Array(verts.length * 3);
      for (const k in w) {
        if (!w[k] || !(UPPER_FACE.test(k) || /^eyeLook/.test(k))) continue;
        const j = D[k]; if (j === undefined) continue; const A = MA[j];
        for (let n = 0; n < verts.length; n++) { const i = verts[n]; f[3 * n] += A.getX(i) * w[k]; f[3 * n + 1] += A.getY(i) * w[k]; f[3 * n + 2] += A.getZ(i) * w[k]; }
      }
      return f;
    };
    const dist = (a, b) => { let mx = 0; for (let n = 0; n < verts.length; n++) mx = Math.max(mx, Math.hypot(a[3 * n] - b[3 * n], a[3 * n + 1] - b[3 * n + 1], a[3 * n + 2] - b[3 * n + 2])); return r2(mx * 1000); };
    const clip = clips['sara_ts:it01'], tr = trackFor(clip);
    const ev = tr.ev.brow.find((e) => e.kind !== 'attacco') || tr.ev.brow[0], tPeak = ev.t + 0.12;
    let tRest = 0.3; for (let t = 0.3; t < tr.speechEnd; t += 0.02) if (accentAt(tr, t) === 0 && evalLife(tr, t, LIFE_MODES.sobria, 'sobria', {}).brow === 0) { tRest = t; break; }
    const out = { verticiParteAlta: verts.length, istanti: { piccoAccento_s: r2(tPeak), parola: ev.word, fraAccenti_s: r2(tRest) },
      nota: 'max spostamento fra due configurazioni sui vertici di sopracciglia, palpebre e zigomi (mm), parlato Sobria; E7 a regime (dopo l\'attenuazione)' };
    for (const [lab, t] of [['piccoAccento', tPeak], ['fraAccenti', tRest]]) {
      const F = {};
      for (const layer of ['l75', 'natural']) F[layer] = names.map((e) => field(composeFace(EXPRESSIONS, { expr: e, mode: 'sobria', layer, clip, track: tr, t }).w));
      const near = (layer, i) => { let b = { d: Infinity, n: '' }; names.forEach((m, j) => { if (j !== i) { const d = dist(F[layer][i], F[layer][j]); if (d < b.d) b = { d, n: m.split(' ')[0] }; } }); return `${b.n} ${b.d}`; };
      const minPair = (layer) => { let m = { d: Infinity }; names.forEach((a, i) => names.forEach((b, j) => { if (j > i) { const d = dist(F[layer][i], F[layer][j]); if (d < m.d) m = { d, a: a.split(' ')[0], b: b.split(' ')[0] }; } })); return `${m.a}–${m.b} ${m.d} mm`; };
      const tab = {};
      names.forEach((e, i) => { tab[e.split(' ')[0]] = { L75_daE0: dist(F.l75[i], F.l75[0]), Human_daE0: dist(F.natural[i], F.natural[0]), L75_piuVicina: near('l75', i), Human_piuVicina: near('natural', i), Human_vs_L75: dist(F.natural[i], F.l75[i]) }; });
      out[lab] = { coppiaPiuVicina_L75: minPair('l75'), coppiaPiuVicina_Human: minPair('natural'), perEspressione_mm: tab };
    }
    res.HF5_geometria = out;
  }

  // ---- HF6: costo per fotogramma (PC)
  {
    const H = createHumanEmotion(EXPRESSIONS), tr = trackFor(clips['sara_ts:it01']), N = 20000, w0 = { ...EXPRESSIONS['E3 Entusiasta'] };
    const t0 = performance.now(); for (let i = 0; i < N; i++) { H.update(1 / 90, { expr: 'E3 Entusiasta', speakF: 1, t: (i % 600) / 100, track: tr, mode: 'espressiva' }); H.write({ ...w0 }); }
    res.HF6_costo_PC = { updateWrite_ms: +((performance.now() - t0) / N).toFixed(4) };
  }
  res.ok = Object.values(res).filter((x) => x && typeof x === 'object' && 'ok' in x).every((x) => x.ok);
  return res;
}

/** Mosaico E0–E7 prima/dopo fuori dai blink: L7.5 / Human al picco di un accento e fra due accenti (parlato).
 *  far: true → ogni cella ridotta alla dimensione apparente del volto a ~1,8 m sul Quest 3 (~110 px) e poi ingrandita. */
export async function faceMosaic({ trackFor, lifeRig, scene, t33, EXPRESSIONS }, { far = false, cell = 230, crop = 430, dy = 0.03, mode = 'sobria' } = {}) {
  const gl = t33.gl, camera = t33.camera; let root = scene; while (root.parent) root = root.parent;
  const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
  const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const k in w) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = w[k]; } } };
  const clip = await loadClip('sara_ts:it01'), tr = trackFor(clip), names = Object.keys(EXPRESSIONS);
  const blinks = [...tr.blinks.sobria, ...tr.blinks.espressiva, ...speechBlinks(tr)];
  const free = (t) => blinks.every((b) => t < b - 0.35 || t > b + 0.4);
  const ev = tr.ev.brow.filter((e) => e.kind !== 'attacco').find((e) => free(e.t + 0.12)) || tr.ev.brow[0], tPeak = ev.t + 0.12;
  let tRest = 0.3; for (let t = 0.3; t < tr.speechEnd; t += 0.02) if (free(t) && accentAt(tr, t) === 0 && evalLife(tr, t, LIFE_MODES[mode], mode, {}).brow === 0 && Math.abs(t - tPeak) > 0.8) { tRest = t; break; }
  const cols = [...names.map((n) => [n, { expr: n, exprT: 3 }]), ['E7 Sorpresa\ninizio (0,3 s)', { expr: 'E7 Sorpresa', exprT: 0.3 }]];
  const rows = [[`L7.5\npicco accento\n«${ev.word}» t=${tPeak.toFixed(2)} s`, { layer: 'l75', t: tPeak }], ['Human Natural\npicco accento', { layer: 'natural', t: tPeak }],
    [`L7.5\nfra accenti\nt=${tRest.toFixed(2)} s`, { layer: 'l75', t: tRest }], ['Human Natural\nfra accenti', { layer: 'natural', t: tRest }]];
  const W = 1200, Hh = 900, old = gl.getSize(new THREE.Vector2()), oldPR = gl.getPixelRatio(), oldAsp = camera.aspect;
  const out = document.createElement('canvas'); out.width = 200 + cols.length * cell; out.height = 92 + rows.length * cell;
  const g = out.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#ddd'; g.font = '15px sans-serif';
  g.fillText(`Passo 2 — E0–E7 durante il parlato (Frase 1, bocca Mista, vita ${LIFE_MODES[mode].label}), fuori dai blink: L7.5 vs Human Natural${far ? ' · distanza apparente ~1,8 m (volto ~110 px, poi ingrandito)' : ''}`, 10, 20);
  g.font = '14px sans-serif'; g.fillStyle = '#7ff'; cols.forEach(([l], j) => String(l).split('\n').forEach((ln, k) => g.fillText(ln, 200 + j * cell + 6, 44 + k * 17)));
  const small = document.createElement('canvas'), sg = small.getContext('2d');
  const wasFrozen = t33.frozen; t33.frozen = true; t33.faceCam(true);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); lifeRig.undo();
  gl.setPixelRatio(1); gl.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix();
  const head = scene.getObjectByName('head');
  for (let i = 0; i < rows.length; i++) {
    g.fillStyle = '#eee'; g.font = '14px sans-serif';
    String(rows[i][0]).split('\n').forEach((ln, k) => g.fillText(ln, 8, 92 + i * cell + cell / 2 - 16 + k * 17));
    for (let j = 0; j < cols.length; j++) {
      const st = { ...rows[i][1], ...cols[j][1] };
      const { w, o } = composeFace(EXPRESSIONS, { expr: st.expr, mode, layer: st.layer, clip, track: tr, t: st.t, exprT: st.exprT });
      lifeRig.apply(o); setW(w); root.updateMatrixWorld(true);
      gl.render(root, camera);
      const m = head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0.09)).project(camera);
      const cx = (m.x + 1) / 2 * W, cy = (1 - m.y) / 2 * Hh;
      if (far) {   // nel ritaglio di 430 px il volto è ~320 px → ridotto a ~110 px, poi ingrandito nella cella
        const s = Math.round(crop * 110 / 320); small.width = s; small.height = s;
        sg.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 0, 0, s, s);
        g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, s, s, 200 + j * cell, 92 + i * cell, cell - 3, cell - 3);
      } else g.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 200 + j * cell, 92 + i * cell, cell - 3, cell - 3);
      lifeRig.undo();
    }
  }
  gl.setPixelRatio(oldPR); gl.setSize(old.x, old.y, false); camera.aspect = oldAsp; camera.updateProjectionMatrix();
  t33.frozen = wasFrozen;
  return out.toDataURL('image/jpeg', 0.88);
}
