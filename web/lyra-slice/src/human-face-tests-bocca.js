// L7.5 Human Realism — Passo 3b: test e confronto visivo della "Bocca emotiva". Solo da console:
//   await __hf.runMouthTests()   ·   await __hf.mouthMosaic()
// Stessi WAV Sara, stessi visemi Misti (V2 ×1,3), stessi istanti: Bocca emotiva Off contro Human.
import * as THREE from 'three';
import { createHumanFace, createHumanEmotion, createRefBehaviors, REF_PARAMS, createEmotionalMouth, EMO_MOUTH } from './human-face.js';
import { LIFE_MODES, createExpressions, writeFace, evalLife } from './speech-life.js';
import { loadClip, evaluateMix } from './lipsync-it.js';

const VIS = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS',
  'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const r2 = (x) => +x.toFixed(2), r3 = (x) => +x.toFixed(3);
const isMouth = (k) => /^(mouth|jaw|tongue|cheekPuff)/.test(k);

/** Fotogramma per fotogramma come test-v33: espressione → vita → Volto → [Video 1 D] → blink → visemi → [Bocca emotiva]. */
function simulate(EXPRESSIONS, scene, lid, clip, track, { expr, mode = 'sobria', emo, ref = 'video1d', hz = 90, talks = null, tail = 5.5 }) {
  const dt = 1 / hz, dur = clip.buffer.duration, T = talks || [[0, dur]];
  const E = createExpressions(EXPRESSIONS); E.set(expr); E.snap();
  const H = createHumanEmotion(EXPRESSIONS), S = createHumanFace(scene), R = ref ? createRefBehaviors(EXPRESSIONS, lid, REF_PARAMS[ref]) : null;
  const M = createEmotionalMouth(EXPRESSIONS);
  S.clk = 0; S.nextIdle = 99;
  const frames = [], tEnd = T[T.length - 1][1] + tail;
  for (let c = -0.3; c < tEnd; c += dt) {
    const seg = T.find(([a, b]) => c >= a && c < b), speaking = !!seg, t = seg ? c - seg[0] : null;
    E.update(dt, speaking);
    const o = evalLife(track, speaking ? t : -9, LIFE_MODES[mode], mode, {});
    const w = writeFace({}, E, { out: { ...o, brow: 0 } });
    H.update(dt, { expr: E.current, speakF: E.speakF, t, track, mode }); H.write(w);
    if (R) { R.update(dt, { speaking, t, track, expr: E.current, speakF: E.speakF }); R.writeFace(w); }
    S.update(dt, { speaking, t: t ?? 0, track }); S.write(w);
    if (R) R.writeEyes(w);
    let sp = null;
    if (speaking) { sp = evaluateMix(clip, t); for (const v of VIS) w[v] = sp[v] || 0; }
    if (emo) M.write(w, { sp, speakF: E.speakF, expr: E.current, dt, still: false, jawOwned: false });
    frames.push({ c, t, speaking, speakF: E.speakF, w, o, sp });
  }
  return frames;
}

/** Misure geometriche sui vertici (spazio della testa, mm): labbra, angoli della bocca, bordo degli incisivi superiori. */
function makeGeo(scene, lifeRig) {
  const face = scene.getObjectByName('Genesis9_5'), mouth = scene.getObjectByName('Genesis9Mouth'), head = scene.getObjectByName('head');
  const U = [395, 396, 405, 2830], Lw = [25, 97, 133, 147];
  const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
  const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const k in w) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = w[k]; } } };
  const v = new THREE.Vector3(), inv = new THREE.Matrix4(), sc = new THREE.Vector3();
  const D = face.morphTargetDictionary, MA = face.geometry.morphAttributes.position;
  const corner = (key) => { const A = MA[D[key]]; let best = 0, idx = -1; for (let i = 0; i < A.count; i++) { const d = Math.hypot(A.getX(i), A.getY(i), A.getZ(i)); if (d > best) { best = d; idx = i; } } return idx; };
  const cL = corner('mouthSmileLeft'), cR = corner('mouthSmileRight');
  const prep = () => { scene.updateMatrixWorld(true); head.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); inv.copy(head.matrixWorld).invert(); };
  const P = (mesh, i) => { mesh.getVertexPosition(i, v); return v.applyMatrix4(mesh.matrixWorld).applyMatrix4(inv).clone(); };
  // bordo degli incisivi superiori (a riposo): vertici frontali e centrali della mesh della bocca legati all'osso "upperteeth", y minima
  setW({}); prep();
  const mp = mouth.geometry.attributes.position, si = mouth.geometry.attributes.skinIndex, sw = mouth.geometry.attributes.skinWeight, bones = mouth.skeleton.bones;
  const dom = (i) => { let b = -1, ww = 0; for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > ww) { ww = x; b = si.getComponent(i, k); } } return bones[b]?.name; };
  const pts = [];
  for (let i = 0; i < mp.count; i++) pts.push([i, P(mouth, i)]);
  const zMax = Math.max(...pts.map(([, p]) => p.z));
  const front = pts.filter(([i, p]) => p.z > zMax - 0.006 && Math.abs(p.x) < 0.006 && dom(i) === 'upperteeth');
  const incisor = front.reduce((b, x) => (x[1].y < b[1].y ? x : b), front[0])?.[0] ?? -1;
  const measure = (w, o) => {
    if (o) lifeRig.apply(o); setW(w); prep();
    const k = sc.y * 1000, y = (i) => P(face, i).y;
    const gap = (Math.min(...U.map(y)) - Math.max(...Lw.map(y))) * k;          // < 0 = labbra a contatto
    const pl = P(face, cL), pr = P(face, cR);
    const out = { gap, width: pl.distanceTo(pr) * k, cornerL: pl, cornerR: pr, lowerLip: Math.max(...Lw.map(y)) * k, incisorY: incisor >= 0 ? P(mouth, incisor).y * k : NaN };
    if (o) lifeRig.undo();
    return out;
  };
  return { measure, cL, cR, incisor, frontVerts: front.length };
}

export async function runMouthTests({ trackFor, lifeRig, scene, t33, EXPRESSIONS }) {
  const res = {}, names = Object.keys(EXPRESSIONS), modes = ['sobria', 'espressiva'];
  const clips = {}; for (const id of ['sara_ts:it01', 'sara_ts:it02']) clips[id] = await loadClip(id);
  const lid = createHumanFace(scene).lid;
  const sims = {};
  for (const [id, clip] of Object.entries(clips)) for (const m of modes) for (const e of names) for (const emo of [false, true])
    sims[`${id}|${m}|${e}|${emo}`] = simulate(EXPRESSIONS, scene, lid, clip, trackFor(clip), { expr: e, mode: m, emo });
  const pair = (id, m, e) => [sims[`${id}|${m}|${e}|false`], sims[`${id}|${m}|${e}|true`]];
  const cores = (clip, vs) => clip.pkg.visemes.segments.filter((s) => vs.includes(s.v)).map((s) => ({ v: s.v, t: (s.start + Math.max(s.end, s.start + 0.05)) / 2 }));
  const at = (fr, t) => fr.findIndex((f) => f.speaking && f.t >= t);

  const wasFrozen = t33.frozen; t33.frozen = true;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); lifeRig.undo();
  const G = makeGeo(scene, lifeRig);
  res.geometria = { angoloSx: G.cL, angoloDx: G.cR, bordoIncisivo: G.incisor, verticiFrontaliBocca: G.frontVerts };

  // ---- MT1: P/B/M — labbra a contatto (vertici), tutte le P/B/M × E0–E7 × Sobria/Espressiva, inclusa la prima P di «Buongiorno»
  {
    let n = 0, worst = -Infinity, openH = [], openB = [];
    for (const [id, clip] of Object.entries(clips)) for (const m of modes) for (const e of names) {
      const [A, B] = pair(id, m, e);
      for (const c of cores(clip, ['PP'])) {
        const i = at(A, c.t); if (i < 0) continue;
        const gA = G.measure(A[i].w, A[i].o).gap, gB = G.measure(B[i].w, B[i].o).gap; n++;
        worst = Math.max(worst, gB);
        if (gB >= 0) openH.push(`${id.split(':')[1]} ${m} ${e.split(' ')[0]} t=${c.t.toFixed(2)} ${gB.toFixed(2)} mm`);
        if (gA >= 0) openB.push(`${id.split(':')[1]} ${m} ${e.split(' ')[0]} t=${c.t.toFixed(2)} ${gA.toFixed(2)} mm`);
      }
    }
    res.MT1_PBM_labbra = { ok: worst < 0, misure: n, aperturaMax_Human_mm: r2(worst), aperteConHuman: openH.slice(0, 8), aperteNellaBaseline_Off: [...new Set(openB)].slice(0, 8) };
    // dettaglio richiesto: prima P di «Buongiorno» con E3 ed E7
    const clip = clips['sara_ts:it01'], c0 = cores(clip, ['PP'])[0], det = {};
    for (const e of ['E3 Entusiasta', 'E7 Sorpresa']) for (const m of modes) {
      const [A, B] = pair('sara_ts:it01', m, e), i = at(A, c0.t);
      det[`${e.split(' ')[0]} ${m}`] = { off_mm: r2(G.measure(A[i].w, A[i].o).gap), human_mm: r2(G.measure(B[i].w, B[i].o).gap), speakF: r3(A[i].speakF) };
    }
    res.MT1_primaP_Buongiorno = { t_s: r2(c0.t), ...det };
  }

  // ---- MT2: F/V — labbro inferiore e bordo degli incisivi superiori (mm): il contatto non deve peggiorare (≤ 0,3 mm)
  {
    let n = 0, worst = 0, where = ''; const ex = {};
    for (const [id, clip] of Object.entries(clips)) for (const m of modes) for (const e of names) {
      const [A, B] = pair(id, m, e);
      for (const c of cores(clip, ['FF'])) {
        const i = at(A, c.t); if (i < 0) continue;
        const a = G.measure(A[i].w, A[i].o), b = G.measure(B[i].w, B[i].o); n++;
        const dA = a.lowerLip - a.incisorY, dB = b.lowerLip - b.incisorY;     // > 0 = labbro inferiore sopra il bordo dei denti
        const worse = dA - dB; if (worse > worst) { worst = worse; where = `${id.split(':')[1]} ${m} ${e} t=${c.t.toFixed(2)}`; }
        if (m === 'sobria' && /E1|E3/.test(e)) ex[`${id.split(':')[1]} ${e.split(' ')[0]} t=${c.t.toFixed(2)}`] = { off_mm: r2(dA), human_mm: r2(dB) };
      }
    }
    res.MT2_FV_labbroDenti = { ok: worst <= 0.3, misure: n, peggioramentoMax_mm: r2(worst), dove: where, esempiE1E3: ex,
      nota: 'distanza verticale fra labbro inferiore (vertici mediani) e bordo degli incisivi superiori, spazio della testa' };
  }

  // ---- MT3: vocali A/E/I — sorriso leggibile (angoli della bocca) senza distorcere l'apertura verticale
  // ---- MT4: vocali O/U — arrotondamento preservato (larghezza della bocca non aumentata)
  {
    const vow = {}, rnd = {}; let worstOpen = 0, onsetOpen = 0, worstWide = 0, gainSum = 0, gainN = 0;
    for (const [id, clip] of Object.entries(clips)) for (const m of modes) for (const e of ['E1 Sorriso', 'E3 Entusiasta']) {
      const [A, B] = pair(id, m, e);
      for (const c of cores(clip, ['aa', 'E', 'I'])) {
        const i = at(A, c.t); if (i < 0) continue;
        const a = G.measure(A[i].w, A[i].o), b = G.measure(B[i].w, B[i].o);
        const corner = (b.cornerL.distanceTo(a.cornerL) + b.cornerR.distanceTo(a.cornerR)) / 2 * 1000 * 1;   // mm (spazio testa, scala ~1)
        const dOpen = Math.abs(b.gap - a.gap); gainSum += corner; gainN++;
        if (A[i].speakF < 0.95) { onsetOpen = Math.max(onsetOpen, dOpen); continue; }   // primi ~0,3 s: residuo di apertura dell'espressione (vedi MT1)
        worstOpen = Math.max(worstOpen, dOpen);
        const key = `${e.split(' ')[0]} ${m}`; vow[key] = vow[key] || { n: 0, angoli_mm: 0, aperturaDiff_maxmm: 0 };
        vow[key].n++; vow[key].angoli_mm += corner; vow[key].aperturaDiff_maxmm = Math.max(vow[key].aperturaDiff_maxmm, dOpen);
      }
      for (const c of cores(clip, ['O', 'U'])) {
        const i = at(A, c.t); if (i < 0) continue;
        const a = G.measure(A[i].w, A[i].o), b = G.measure(B[i].w, B[i].o), dw = b.width - a.width;
        worstWide = Math.max(worstWide, dw);
        const key = `${e.split(' ')[0]} ${m}`; rnd[key] = Math.max(rnd[key] ?? -Infinity, r2(dw));
      }
    }
    for (const k in vow) { vow[k].angoli_mm = r2(vow[k].angoli_mm / vow[k].n); vow[k].aperturaDiff_maxmm = r2(vow[k].aperturaDiff_maxmm); }
    res.MT3_vocaliAEI = { ok: gainSum / gainN >= 0.3 && worstOpen <= 0.5, spostamentoAngoliMedio_mm: r2(gainSum / gainN), aperturaDiffMax_mm: r2(worstOpen), aperturaDiffNeiPrimi300ms_mm: r2(onsetOpen), perEspressione: vow,
      nota: 'angoli = quanto si spostano gli angoli della bocca rispetto a Off (leggibilità del sorriso); apertura verticale invariata entro 0,5 mm' };
    res.MT4_vocaliOU = { ok: worstWide <= 0.3, allargamentoMax_mm: r2(worstWide), perEspressione_mm: rnd, nota: 'larghezza fra gli angoli della bocca Human − Off (≤ 0,3 mm: arrotondamento preservato)' };
  }
  t33.frozen = wasFrozen;

  // ---- MT5: nessuno scatto (90 e 72 Hz) — passo per fotogramma del sorriso e del solo contributo della Bocca emotiva
  {
    let worstSmile = 0, worstDelta = 0, where = '';
    for (const [id, clip] of Object.entries(clips)) for (const e of ['E1 Sorriso', 'E3 Entusiasta', 'E7 Sorpresa']) for (const hz of [90, 72]) {
      const tr = trackFor(clip);
      const A = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: e, emo: false, hz }), B = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: e, emo: true, hz });
      for (let i = 1; i < B.length; i++) for (const k of ['mouthSmileLeft', 'mouthSmileRight', 'jawOpen']) {
        const s = Math.abs((B[i].w[k] || 0) - (B[i - 1].w[k] || 0)) * hz / 90;
        const d = Math.abs(((B[i].w[k] || 0) - (A[i].w[k] || 0)) - ((B[i - 1].w[k] || 0) - (A[i - 1].w[k] || 0))) * hz / 90;
        if (k !== 'jawOpen') worstSmile = Math.max(worstSmile, s);
        if (d > worstDelta) { worstDelta = d; where = `${k} ${id.split(':')[1]} ${e.split(' ')[0]} ${hz}Hz t=${B[i].c.toFixed(2)}`; }
      }
    }
    // limite: 0,08 per fotogramma a 90 Hz (i visemi stessi cambiano fino a ~0,2 per fotogramma sulle chiusure)
    res.MT5_scatti = { ok: worstSmile <= 0.08 && worstDelta <= 0.08, passoMaxSorriso: r3(worstSmile), passoMaxContributo: r3(worstDelta), dove: where, limite90Hz: 0.08 };
  }

  // ---- MT6: E4/E6/E7 nessun sorriso; solo il residuo di apertura può diminuire, sulle chiusure
  // ---- MT7: ritorno — dopo la frase identico a Off (stessa espressione, stesso Video 1 D)
  {
    let smileDiff = 0, other = 0, openerUp = 0, ret = 0, n = 0;
    for (const key of Object.keys(sims).filter((k) => k.endsWith('|false'))) {
      const A = sims[key], B = sims[key.replace('|false', '|true')], e = key.split('|')[2];
      A.forEach((fa, i) => {
        const fb = B[i];
        for (const k of new Set([...Object.keys(fa.w), ...Object.keys(fb.w)])) {
          const d = (fb.w[k] || 0) - (fa.w[k] || 0); if (Math.abs(d) < 1e-12) continue;
          if (/E4|E6|E7/.test(e) && k.startsWith('mouthSmile')) smileDiff++;
          else if (!isMouth(k)) other++;
          else if (!k.startsWith('mouthSmile') && d > 0) openerUp++;
        }
      });
      const la = A[A.length - 1].w, lb = B[B.length - 1].w; n++;
      for (const k of new Set([...Object.keys(la), ...Object.keys(lb)])) if (Math.abs((la[k] || 0) - (lb[k] || 0)) > 1e-9) { ret++; break; }
    }
    res.MT6_nienteSorrisoE4E6E7 = { ok: smileDiff === 0 && other === 0 && openerUp === 0, sorrisoDiverso: smileDiff, chiaviFuoriBocca: other, aperturaAumentata: openerUp };
    res.MT7_ritorno = { ok: ret === 0, casi: n, diversiDopoLaFrase: ret };
  }

  // ---- MT8: Video 1 — Distanza intatto — a parlato finito (sorriso dopo il parlato, chiusura lenta) identico con o senza Bocca emotiva
  {
    let diff = 0, n = 0;
    for (const key of Object.keys(sims).filter((k) => k.endsWith('|false'))) {
      const A = sims[key], B = sims[key.replace('|false', '|true')];
      A.forEach((fa, i) => { if (fa.speaking || fa.speakF > 0) return; n++; for (const k of new Set([...Object.keys(fa.w), ...Object.keys(B[i].w)])) if ((fa.w[k] || 0) !== (B[i].w[k] || 0)) { diff++; break; } });
    }
    res.MT8_video1Distanza = { ok: diff === 0, fotogrammiDopoLaFrase: n, diversi: diff };
  }

  // ---- MT9: costo
  {
    const M = createEmotionalMouth(EXPRESSIONS), clip = clips['sara_ts:it01'], N = 20000, w0 = { ...EXPRESSIONS['E3 Entusiasta'] };
    const sps = Array.from({ length: 60 }, (_, i) => evaluateMix(clip, i * 0.1));
    const t0 = performance.now();
    for (let i = 0; i < N; i++) M.write({ ...w0, ...sps[i % 60] }, { sp: sps[i % 60], speakF: 1, expr: 'E3 Entusiasta', dt: 1 / 90 });
    res.MT9_costo_PC = { write_ms: +((performance.now() - t0) / N).toFixed(4) };
  }
  res.ok = Object.values(res).filter((x) => x && typeof x === 'object' && 'ok' in x).every((x) => x.ok);
  return res;
}

/** Confronto visivo Off / Human per E1, E3, E6 negli stessi istanti della Frase 1. far: distanza apparente ~1,8 m. */
export async function mouthMosaic({ trackFor, lifeRig, scene, t33, EXPRESSIONS }, { far = false, cell = 220, crop = 300, dy = -0.01 } = {}) {
  const gl = t33.gl, camera = t33.camera; let root = scene; while (root.parent) root = root.parent;
  const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
  const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const k in w) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = w[k]; } } };
  const clip = await loadClip('sara_ts:it01'), tr = trackFor(clip), dur = clip.buffer.duration, lid = createHumanFace(scene).lid;
  const seg = clip.pkg.visemes.segments, mid = (s) => (s.start + Math.max(s.end, s.start + 0.05)) / 2;
  const sp = (t) => evaluateMix(clip, t);
  const pick = (vs, after = 0.5, minW = 0.5) => { for (const s of seg.filter((x) => vs.includes(x.v) && x.start > after)) { const t = mid(s), w = sp(t); if (vs.some((v) => (w['viseme_' + v] || 0) >= minW)) return t; } return mid(seg.find((x) => vs.includes(x.v))); };
  const firstP = mid(seg.find((s) => s.v === 'PP'));
  const cols = [
    ['prima P «Buongiorno»', firstP], ['P/B/M', pick(['PP'], 1.0)], ['F/V', pick(['FF'], 0.5, 0.4)], ['vocale aperta', pick(['aa'], 1.0, 0.7)],
    ['vocale O/U', pick(['O', 'U'], 0.5, 0.5)], ['sorriso nel parlato\n(E/I)', pick(['E', 'I'], 1.0, 0.5)], ['fine frase + 0,15 s', dur + 0.15], ['fine frase + 0,6 s', dur + 0.6],
  ].map(([l, t]) => [`${l}\nt=${t.toFixed(2)} s`, t]);
  const rows = [['E1 Sorriso', false], ['E1 Sorriso', true], ['E3 Entusiasta', false], ['E3 Entusiasta', true], ['E6 Preoccupata', false], ['E6 Preoccupata', true]];
  const W = 1200, Hh = 900, old = gl.getSize(new THREE.Vector2()), oldPR = gl.getPixelRatio(), oldAsp = camera.aspect;
  const out = document.createElement('canvas'); out.width = 200 + cols.length * cell; out.height = 100 + rows.length * cell;
  const g = out.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#ddd'; g.font = '15px sans-serif';
  g.fillText(`Passo 3b — Bocca emotiva Off vs Human · Frase 1 (WAV Sara), bocca Mista V2 ×1,3, vita Sobria, +HVD${far ? ' · distanza ~1,8 m' : ''}`, 10, 20);
  g.font = '13px sans-serif'; g.fillStyle = '#7ff'; cols.forEach(([l], j) => String(l).split('\n').forEach((ln, k) => g.fillText(ln, 200 + j * cell + 6, 42 + k * 16)));
  const small = document.createElement('canvas'), sg = small.getContext('2d');
  const wasFrozen = t33.frozen; t33.frozen = true; t33.faceCam(true);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); lifeRig.undo();
  gl.setPixelRatio(1); gl.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix();
  const head = scene.getObjectByName('head');
  for (let i = 0; i < rows.length; i++) {
    const [e, emo] = rows[i];
    g.fillStyle = emo ? '#f9a' : '#eee'; g.font = '14px sans-serif';
    [e, emo ? 'Bocca emotiva Human' : 'Bocca emotiva Off'].forEach((ln, k) => g.fillText(ln, 8, 100 + i * cell + cell / 2 - 10 + k * 18));
    const sim = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: e, emo, tail: 1.0 });
    for (let j = 0; j < cols.length; j++) {
      const tc = cols[j][1], f = tc > dur ? sim.reduce((b, x) => (Math.abs(x.c - tc) < Math.abs(b.c - tc) ? x : b), sim[0]) : sim[sim.findIndex((x) => x.speaking && x.t >= tc)];
      lifeRig.apply(f.speaking ? f.o : { nod: 0, roll: 0, yaw: 0, pitch: 0 }); setW(f.w); root.updateMatrixWorld(true);
      gl.render(root, camera);
      const m = head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0.09)).project(camera);
      const cx = (m.x + 1) / 2 * W, cy = (1 - m.y) / 2 * Hh;
      if (far) { const s = Math.round(crop * 110 / 230); small.width = s; small.height = s; sg.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 0, 0, s, s); g.drawImage(small, 0, 0, s, s, 200 + j * cell, 100 + i * cell, cell - 3, cell - 3); }
      else g.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 200 + j * cell, 100 + i * cell, cell - 3, cell - 3);
      lifeRig.undo();
    }
  }
  gl.setPixelRatio(oldPR); gl.setSize(old.x, old.y, false); camera.aspect = oldAsp; camera.updateProjectionMatrix();
  t33.frozen = wasFrozen;
  return out.toDataURL('image/jpeg', 0.9);
}
