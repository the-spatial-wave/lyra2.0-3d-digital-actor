// L7.5 Human Realism — Passo 3a: test e confronto visivo dei comportamenti "Video 1". Solo da console:
//   await __hf.runRefTests()   ·   await __hf.refMosaic()
// Confronto: baseline Human Natural (palpebre + volto) contro Human Natural + Video 1, stesse frasi e stessi parametri.
import * as THREE from 'three';
import { HUMAN_NATURAL, createHumanFace, createHumanEmotion, createRefBehaviors, VIDEO1, REF_PARAMS, UPPER_FACE } from './human-face.js';
let CUR_P = VIDEO1;   // variante sotto test (runRefTests la imposta: 'video1' | 'video1d')
import { LIFE_MODES, createExpressions, writeFace, evalLife } from './speech-life.js';
import { loadClip, evaluateMix } from './lipsync-it.js';

const VIS = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS',
  'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const r2 = (x) => +x.toFixed(2), r3 = (x) => +x.toFixed(3);
const isMouth = (k) => /^(mouth|jaw|viseme|tongue|cheekPuff)/.test(k);

/** Simula la pagina fotogramma per fotogramma (stesso ordine di test-v33): espressione → vita → Volto Human →
 *  [Video 1 writeFace] → blink Human → [Video 1 writeEyes] → visemi. talks: [[inizio, fine], …] in secondi di orologio. */
function simulate(EXPRESSIONS, scene, lid, clip, track, { expr, mode, ref, hz = 90, talks = null, tail = 5.5, exprAt = null, P = null }) {
  const dt = 1 / hz, dur = clip.buffer.duration, T = talks || [[0, dur]];
  const E = createExpressions(EXPRESSIONS); E.set(expr); E.snap();
  const H = createHumanEmotion(EXPRESSIONS), S = createHumanFace(scene), R = createRefBehaviors(EXPRESSIONS, lid, P || CUR_P);
  S.clk = 0; S.nextIdle = 99;
  const frames = [], tEnd = T[T.length - 1][1] + tail;
  for (let c = -0.3; c < tEnd; c += dt) {
    if (exprAt && c >= exprAt[0] && E.current !== exprAt[1]) E.set(exprAt[1]);
    const seg = T.find(([a, b]) => c >= a && c < b), speaking = !!seg, t = seg ? c - seg[0] : null;
    E.update(dt, speaking);
    const o = evalLife(track, speaking ? t : -9, LIFE_MODES[mode], mode, {});
    const w = writeFace({}, E, { out: { ...o, brow: 0 } });
    H.update(dt, { expr: E.current, speakF: E.speakF, t, track, mode }); H.write(w);
    if (ref) { R.update(dt, { speaking, t, track, expr: E.current, speakF: E.speakF }); R.writeFace(w); }
    S.update(dt, { speaking, t: t ?? 0, track }); S.write(w);
    if (ref) R.writeEyes(w);
    if (speaking) { const sp = evaluateMix(clip, t); for (const v of VIS) w[v] = sp[v] || 0; }
    frames.push({ c, t, speaking, speakF: E.speakF, expr: E.current, w, o, blink: S.blink, slow: ref ? R.slow : 0, smile: ref ? R.smileEnv : 0, brow: ref ? R.browEnv * R.browScale : 0 });
  }
  return { frames, R, dur };
}

export async function runRefTests({ trackFor, lifeRig, scene, t33, EXPRESSIONS, variant = 'video1' }) {
  CUR_P = REF_PARAMS[variant] || VIDEO1;
  const res = { variante: variant }, names = Object.keys(EXPRESSIONS), modes = ['sobria', 'espressiva'];
  const clips = {}; for (const id of ['sara_ts:it01', 'sara_ts:it02']) clips[id] = await loadClip(id);
  const lid = createHumanFace(scene).lid;
  const sims = {};
  for (const [id, clip] of Object.entries(clips)) for (const m of modes) for (const e of names) for (const ref of [false, true])
    sims[`${id}|${m}|${e}|${ref}`] = simulate(EXPRESSIONS, scene, lid, clip, trackFor(clip), { expr: e, mode: m, ref });

  // ---- RT2: lip-sync invariato — bocca, mascella e visemi IDENTICI alla baseline in ogni fotogramma di parlato
  {
    let n = 0, diff = 0, diffOnset = 0;
    for (const key of Object.keys(sims).filter((k) => k.endsWith('|false'))) {
      const A = sims[key].frames, B = sims[key.replace('|false', '|true')].frames;
      A.forEach((fa, i) => {
        if (!fa.speaking) return; n++;
        const fb = B[i]; const keys = new Set([...Object.keys(fa.w), ...Object.keys(fb.w)].filter(isMouth));
        if ([...keys].some((k) => (fa.w[k] || 0) !== (fb.w[k] || 0))) { if (fa.speakF >= 0.95) diff++; else diffOnset++; }
      });
    }
    res.RT2_lipsyncInvariato = { ok: diff === 0 && diffOnset === 0, fotogrammiDiParlato: n, conBoccaDiversa: diff + diffOnset };
  }

  // ---- RT3: P/B/M — chiusura reale delle labbra (vertici mediani) nei nuclei PP, baseline vs Video 1
  if (scene && lifeRig && t33) {
    const face = scene.getObjectByName('Genesis9_5'), head = scene.getObjectByName('head');
    const U = [395, 396, 405, 2830], Lw = [25, 97, 133, 147];
    const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
    const v = new THREE.Vector3(), inv = new THREE.Matrix4(), sc = new THREE.Vector3();
    const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const k in w) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = w[k]; } } };
    const gap = () => { scene.updateMatrixWorld(true); head.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); inv.copy(head.matrixWorld).invert();
      const y = (i) => { face.getVertexPosition(i, v); return v.applyMatrix4(face.matrixWorld).applyMatrix4(inv).y; };
      return (Math.min(...U.map(y)) - Math.max(...Lw.map(y))) * sc.y * 1000; };
    const wasFrozen = t33.frozen; t33.frozen = true;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); lifeRig.undo();
    let worst = -Infinity, maxGap = -Infinity, where = '', n = 0; const openBase = [];
    for (const [id, clip] of Object.entries(clips)) {
      const cores = clip.pkg.visemes.segments.filter((s) => s.v === 'PP').map((s) => (s.start + Math.max(s.end, s.start + 0.05)) / 2);
      for (const m of modes) for (const e of names) {
        const A = sims[`${id}|${m}|${e}|false`].frames, B = sims[`${id}|${m}|${e}|true`].frames;
        for (const tc of cores) {
          const i = A.findIndex((f) => f.speaking && f.t >= tc); if (i < 0) continue;
          lifeRig.apply(A[i].o); setW(A[i].w); const gA = gap(); setW(B[i].w); const gB = gap(); lifeRig.undo(); n++;
          worst = Math.max(worst, gB - gA);
          if (gB > maxGap) { maxGap = gB; where = `${id.split(':')[1]} ${m} ${e} P a t=${tc.toFixed(2)} s`; }
          if (gA > 0) openBase.push(`${id.split(':')[1]} ${m} ${e.split(' ')[0]} t=${tc.toFixed(2)} ${gA.toFixed(2)} mm`);
        }
      }
    }
    // caso "riprende a parlare durante il sorriso": prima P della seconda frase (il sorriso sta sfumando in 0,3 s)
    const clip1 = clips['sara_ts:it01'], tr1 = trackFor(clip1), d1 = clip1.buffer.duration, restart = {};
    const firstP = clip1.pkg.visemes.segments.find((s) => s.v === 'PP'), tP = (firstP.start + Math.max(firstP.end, firstP.start + 0.05)) / 2;
    for (const e of ['E0 Neutro', 'E1 Sorriso', 'E3 Entusiasta']) {
      const opt = { expr: e, mode: 'sobria', talks: [[0, d1], [d1 + 1.0, 2 * d1 + 1.0]] };
      const A = simulate(EXPRESSIONS, scene, lid, clip1, tr1, { ...opt, ref: false }).frames, B = simulate(EXPRESSIONS, scene, lid, clip1, tr1, { ...opt, ref: true }).frames;
      const i = A.findIndex((f) => f.c >= d1 + 1.0 + tP);
      lifeRig.apply(A[i].o); setW(A[i].w); const gA = gap(); setW(B[i].w); const gB = gap(); lifeRig.undo(); n++;
      worst = Math.max(worst, gB - gA);
      restart[e.split(' ')[0]] = { baseline_mm: r2(gA), video1_mm: r2(gB), sorrisoResiduo: r3(B[i].w.mouthSmileLeft - (A[i].w.mouthSmileLeft || 0)) };
    }
    res.RT3_ripresaPrimaP = restart;
    t33.frozen = wasFrozen;
    // criterio: Video 1 non deve aprire le labbra più della baseline (≤ 0,3 mm). Le aperture già presenti nella baseline sono riportate a parte.
    res.RT3_labbraPBM_mm = { ok: worst <= 0.3, misure: n, peggiorScartoDallaBaseline_mm: r3(worst), aperturaMax_mm: r2(maxGap), dove: where,
      giaApertaNellaBaseline: [...new Set(openBase)].slice(0, 8) };
  }

  // ---- RT4: nessun movimento brusco (90 e 72 Hz) + RT5 blink: chiusura esatta, blink Human invariato
  {
    const rows = {}; let worstStep = 0, worstKey = '', worstBlinkClose = 0, worstBlinkOpen = 0, worstLid = 0, blinkDiff = 0;
    const one = (id, m, e, hz, opt = {}) => {
      const clip = clips[id], tr = trackFor(clip);
      const A = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: e, mode: m, ref: false, hz, ...opt }).frames;
      const B = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: e, mode: m, ref: true, hz, ...opt }).frames;
      // passo per fotogramma del SOLO contributo di Video 1: (B − baseline) al fotogramma i meno lo stesso al fotogramma i−1
      let st = 0, sk = '';
      for (let i = 1; i < B.length; i++) {
        for (const k of new Set([...Object.keys(B[i].w), ...Object.keys(B[i - 1].w), ...Object.keys(A[i].w)])) {
          if (k.startsWith('viseme') || k.startsWith('eyeBlink')) continue;
          const d0 = (B[i - 1].w[k] || 0) - (A[i - 1].w[k] || 0), d1 = (B[i].w[k] || 0) - (A[i].w[k] || 0);
          const d = Math.abs(d1 - d0) * hz / 90; if (d > st) { st = d; sk = `${k} t=${B[i].c.toFixed(2)}`; }
        }
        if (B[i].slow > 0 || B[i - 1].slow > 0) for (const S of ['Left', 'Right']) {
          const d = ((B[i].w['eyeBlink' + S] || 0) - (B[i - 1].w['eyeBlink' + S] || 0)) * hz / 90;
          if (d > 0) worstBlinkClose = Math.max(worstBlinkClose, d); else worstBlinkOpen = Math.max(worstBlinkOpen, -d);
        }
        if (B[i].slow > 0.999 || B[i].blink > 0.999) for (const S of ['Left', 'Right']) worstLid = Math.max(worstLid, Math.abs(lid.gap(S, B[i].w) - HUMAN_NATURAL.targetGapMm));
        if (A[i].blink !== B[i].blink) blinkDiff++;      // il blink Human (frequenza, curva) non cambia
      }
      if (st > worstStep) { worstStep = st; worstKey = `${sk} (${id.split(':')[1]} ${m} ${e} ${hz}Hz${opt.label ? ' ' + opt.label : ''})`; }
      rows[`${id.split(':')[1]} ${m} ${e.split(' ')[0]} ${hz}Hz${opt.label ? ' ' + opt.label : ''}`] = r3(st);
    };
    for (const id of Object.keys(clips)) for (const m of modes) for (const e of names) for (const hz of [90, 72]) one(id, m, e, hz);
    const dur1 = clips['sara_ts:it01'].buffer.duration;
    for (const m of modes) {
      one('sara_ts:it01', m, 'E1 Sorriso', 90, { exprAt: [dur1 + 1.2, 'E6 Preoccupata'], label: 'E1→E6 durante il sorriso' });
      for (const e of ['E0 Neutro', 'E1 Sorriso', 'E3 Entusiasta']) for (const hz of [90, 72])
        one('sara_ts:it01', m, e, hz, { talks: [[0, dur1], [dur1 + 1.0, 2 * dur1 + 1.0]], label: 'riprende a parlare durante il sorriso' });
      one('sara_ts:it01', m, 'E2 Sicura', 90, { exprAt: [dur1 + 1.6, 'E0 Neutro'], label: 'E2→E0 durante la chiusura lenta' });
    }
    res.RT4_scatti = { ok: worstStep <= 0.06 + 1e-9, limite90Hz: 0.06, peggiore: r3(worstStep), dove: worstKey, casi: Object.keys(rows).length,
      nota: 'passo per fotogramma del solo contributo di Video 1 (differenza dalla baseline), a 90 Hz; 72 Hz riportato a 90' };
    res.RT5_blink = { ok: worstLid <= 0.3 && blinkDiff === 0 && worstBlinkClose <= 0.2 && worstBlinkOpen <= 0.15,
      chiusuraEsatta_scartoMax_mm: r3(worstLid), blinkHumanDiverso_fotogrammi: blinkDiff,
      chiusuraLenta_passoMax: { chiusura: r3(worstBlinkClose), apertura: r3(worstBlinkOpen) } };
  }

  // ---- RT6: nessun sorriso con E4/E6/E7 (bocca e guance mai sopra la baseline) · RT7 ritorno identico alla baseline
  {
    let over = 0, ret = 0, n = 0;
    for (const key of Object.keys(sims).filter((k) => k.endsWith('|false'))) {
      const A = sims[key].frames, B = sims[key.replace('|false', '|true')].frames, e = key.split('|')[2];
      if (/E4|E6|E7/.test(e)) A.forEach((fa, i) => { for (const k of ['mouthSmileLeft', 'mouthSmileRight', 'cheekSquintLeft', 'cheekSquintRight']) if ((B[i].w[k] || 0) > (fa.w[k] || 0) + 1e-9) over++; });
      // fine (≥ 5 s dopo il parlato): uguale alla baseline, salvo la microasimmetria C (moltiplicatore voluto sui valori presenti)
      const la = A[A.length - 1].w, lb = B[B.length - 1].w, r = EXPRESSIONS[e]; n++;
      const exp = (k) => { const v = la[k] || 0, f = k.startsWith('mouth') ? null : CUR_P.asym[k]; return v && f ? Math.min(Math.max(r[k] || 0, CUR_P.cap), v * f) : v; };
      for (const k of new Set([...Object.keys(la), ...Object.keys(lb)])) if (Math.abs(exp(k) - (lb[k] || 0)) > 1e-6) { ret++; break; }
    }
    res.RT6_nienteSorrisoE4E6E7 = { ok: over === 0, valoriSopraBaseline: over };
    res.RT7_ritorno = { ok: ret === 0, casi: n, diversiDallaBaselineDopo5s: ret };
  }

  // ---- RT8: regole di attivazione (quando sì, quando no)
  {
    const out = {}; let ok = true;
    const clip = clips['sara_ts:it01'], tr = trackFor(clip), dur = clip.buffer.duration;
    for (const e of names) {
      const { R, frames } = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: e, mode: 'sobria', ref: true });
      const nA = R.events.filter((x) => x.type === 'A').length, nD = R.events.filter((x) => x.type === 'D').length;
      let nB = 0, on = false; for (const f of frames) { const b = f.brow > 0.25; if (b && !on) nB++; on = b; }
      const expA = CUR_P.smile[e] ? 1 : 0, expB = (CUR_P.browScale[e] || 0) >= 0.5 ? 1 : 0, expD = CUR_P.slow.exprs.includes(e) ? 1 : 0;
      out[e.split(' ')[0]] = { sorrisoDopo: nA, enfasi: nB, chiusuraLenta: nD };
      ok = ok && nA === expA && nB === expB && nD === expD;
    }
    // "Ferma" a metà: nessun sorriso · due frasi entro 20 s: una sola chiusura lenta
    const stop = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: 'E1 Sorriso', mode: 'sobria', ref: true, talks: [[0, dur * 0.5]] }).R;
    const two = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: 'E1 Sorriso', mode: 'sobria', ref: true, talks: [[0, dur], [dur + 6, 2 * dur + 6]] }).R;
    out.fermaAMeta_sorrisi = stop.events.filter((x) => x.type === 'A').length;
    out.dueFrasiIn20s = { sorrisi: two.events.filter((x) => x.type === 'A').length, chiusureLente: two.events.filter((x) => x.type === 'D').length };
    ok = ok && out.fermaAMeta_sorrisi === 0 && out.dueFrasiIn20s.sorrisi === 2 && out.dueFrasiIn20s.chiusureLente === 1;
    const be = createRefBehaviors(EXPRESSIONS, lid, CUR_P).browEventFor(tr);
    out.enfasiSu = { parola: be?.word, t_s: r2(be?.t ?? -1), punteggiatura: be?.punct };
    res.RT8_attivazione = { ok, ...out };
  }

  // ---- RT9: costo
  {
    const R = createRefBehaviors(EXPRESSIONS, lid, CUR_P), tr = trackFor(clips['sara_ts:it01']), N = 20000, w0 = { ...EXPRESSIONS['E1 Sorriso'] };
    const t0 = performance.now();
    for (let i = 0; i < N; i++) { const sp = i % 900 < 600; R.update(1 / 90, { speaking: sp, t: sp ? (i % 900) / 90 : null, track: tr, expr: 'E1 Sorriso', speakF: sp ? 1 : 0 }); const w = { ...w0 }; R.writeFace(w); R.writeEyes(w); }
    res.RT9_costo_PC = { update_write_ms: +((performance.now() - t0) / N).toFixed(4) };
  }
  // ---- RT10: azzeramento quando il livello si (ri)attiva: nessun gesto residuo, nessun evento ripetuto
  {
    const clip = clips['sara_ts:it01'], tr = trackFor(clip), dur = clip.buffer.duration, R = createRefBehaviors(EXPRESSIONS, lid, CUR_P), dt = 1 / 90;
    const run = (c0, c1, speakTo) => { for (let c = c0; c < c1; c += dt) { const sp = c < speakTo; R.update(dt, { speaking: sp, t: sp ? c : null, track: tr, expr: 'E1 Sorriso', speakF: sp ? 1 : 0 }); } };
    run(0, dur + 1.0, dur);                          // frase completa, sorriso in corso
    const before = { smile: r3(R.smileEnv), eventi: R.events.length };
    R.reset();                                        // livello spento e riacceso a metà sorriso
    run(0, 1.0, -1);                                  // 1 s dopo la riaccensione, senza parlare
    const after = { smile: r3(R.smileEnv), slow: r3(R.slow), enfasi: r3(R.browEnv) };
    run(0, dur + 3.0, dur);                           // nuova frase completa dopo la riaccensione
    const nA = R.events.filter((x) => x.type === 'A').length;
    res.RT10_azzeramento = { ok: before.smile > 0.5 && after.smile === 0 && after.slow === 0 && after.enfasi === 0 && nA === 2,
      primaDellAzzeramento: before, unSecondoDopo: after, sorrisiTotali: nA };
  }

  // ---- RT11: leggibilità — spostamento massimo dei vertici del volto (mm) e pixel stimati a 1,8–2 m
  {
    const face = scene.getObjectByName('Genesis9_5'), D = face.morphTargetDictionary, MA = face.geometry.morphAttributes.position, Pp = face.geometry.attributes.position;
    const lo = lid.sides.Left.lo, y0 = Pp.getY(lo), z0 = Pp.getZ(lo);
    const V = []; for (let i = 0; i < Pp.count; i++) { const y = Pp.getY(i); if (y > y0 - 0.07 && y < y0 + 0.06 && Math.abs(Pp.getX(i)) < 0.08 && Pp.getZ(i) > z0 - 0.04) V.push(i); }
    const disp = (w) => { let mx = 0; for (const i of V) { let x = 0, y = 0, z = 0; for (const k in w) { const j = D[k]; if (j === undefined || !w[k]) continue; x += MA[j].getX(i) * w[k]; y += MA[j].getY(i) * w[k]; z += MA[j].getZ(i) * w[k]; } mx = Math.max(mx, Math.hypot(x, y, z)); } return mx * 1000; };
    // Quest 3 ≈ 25 px/grado: 1 mm vale ~0,80 px a 1,8 m e ~0,72 px a 2 m (stima)
    const px = (mm) => `${(mm * 0.72).toFixed(1)}–${(mm * 0.80).toFixed(1)} px`;
    const tab = {};
    for (const [vk, P] of Object.entries(REF_PARAMS)) for (const e of ['E0 Neutro', 'E1 Sorriso', 'E2 Sicura', 'E3 Entusiasta']) {
      const r = EXPRESSIONS[e], a = {};
      if (P.smile[e]) for (const k in P.smile[e]) { const base = r[k] || 0; let v = Math.max(base, P.smile[e][k]); if (P.asym[k]) v *= P.asym[k]; a[k] = v - base; }
      const b = {}; const sc = P.browScale[e] || 0; for (const k in P.brow) b[k] = P.brow[k] * sc;
      const mA = disp(a), mB = disp(b);
      tab[`${vk} ${e.split(' ')[0]}`] = { sorrisoDopo_mm: r2(mA), sorrisoDopo_px: px(mA), enfasi_mm: r2(mB), enfasi_px: px(mB) };
    }
    res.RT11_leggibilita = { tabella: tab, nota: 'pixel nel visore a 1,8–2 m (stima 25 px/grado); nella registrazione del Quest il volto misurava ~90–110 px' };
  }

  // ---- RT12: tetti anti-caricatura — parte alta del volto ≤ max(ricetta, 0,6), sorriso ≤ 1, in ogni fotogramma simulato
  {
    let over = 0, n = 0, maxUpper = 0, maxSmile = 0;
    for (const key of Object.keys(sims).filter((k) => k.endsWith('|true'))) {
      const e = key.split('|')[2], r = EXPRESSIONS[e];
      for (const f of sims[key].frames) {
        n++;
        for (const k in f.w) {
          const v = f.w[k] || 0;
          if (UPPER_FACE.test(k)) { maxUpper = Math.max(maxUpper, v); if (v > Math.max(r[k] || 0, CUR_P.cap) + 1e-9) over++; }
          if (k.startsWith('mouthSmile')) { maxSmile = Math.max(maxSmile, v); if (v > 1 + 1e-9) over++; }
        }
      }
    }
    res.RT12_tetti = { ok: over === 0, fotogrammi: n, oltreTetto: over, massimoParteAlta: r3(maxUpper), massimoSorriso: r3(maxSmile) };
  }
  res.ok = Object.values(res).filter((x) => x && typeof x === 'object' && 'ok' in x).every((x) => x.ok);
  return res;
}

/** Confronto visivo: righe baseline Human Natural / + Video 1 per E1, E0, E6; colonne = momenti analoghi al riferimento.
 *  I tempi sono una RICOSTRUZIONE ARTISTICA del video (nessun motion capture). far: dimensione apparente ~1,8 m. */
export async function refMosaic({ trackFor, lifeRig, scene, t33, EXPRESSIONS }, { far = false, cell = 220, crop = 430, dy = 0.03, mode = 'sobria' } = {}) {
  const gl = t33.gl, camera = t33.camera; let root = scene; while (root.parent) root = root.parent;
  const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
  const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const k in w) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = w[k]; } } };
  const clip = await loadClip('sara_ts:it01'), tr = trackFor(clip), dur = clip.buffer.duration, lid = createHumanFace(scene).lid;
  const be = createRefBehaviors(EXPRESSIONS, lid).browEventFor(tr), B = VIDEO1.browEnv, S = VIDEO1.slow;
  const tBrow = be.t - B.lead + B.rise + 0.5;
  const cols = [
    [`enfasi «${be.word}»\nparlato t=${tBrow.toFixed(2)} s\n(rif. video 6,3–7,0 s)`, tBrow],
    ['fra due accenti\nparlato t=4,20 s\n(controllo)', 4.2],
    ['dopo il parlato\nfine + 0,9 s\n(rif. 9,7 s)', dur + 0.9],
    ['dopo il parlato\nfine + 2,0 s\n(rif. 11 s)', dur + 2.0],
    ['chiusura lenta\n(solo E1/E2)\n(rif. 20,9–21,1 s)', dur + S.after + S.close + S.hold / 2],
    ['ritorno\nfine + 5,0 s', dur + 5.0],
  ];
  const rows = [['E1 Sorriso', null], ['E1 Sorriso', 'video1'], ['E1 Sorriso', 'video1d'], ['E0 Neutro', null], ['E0 Neutro', 'video1'], ['E0 Neutro', 'video1d'], ['E6 Preoccupata', null], ['E6 Preoccupata', 'video1d']];
  const RL = { video1: '+ Video 1', video1d: '+ Video 1 Distanza' };
  const W = 1200, Hh = 900, old = gl.getSize(new THREE.Vector2()), oldPR = gl.getPixelRatio(), oldAsp = camera.aspect;
  const out = document.createElement('canvas'); out.width = 210 + cols.length * cell; out.height = 100 + rows.length * cell;
  const g = out.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#ddd'; g.font = '15px sans-serif';
  g.fillText(`Passo 3a — Human Natural vs + Video 1 vs + Video 1 Distanza · Frase 1, bocca Mista, vita ${LIFE_MODES[mode].label} · tempi = ricostruzione artistica del video, non motion capture${far ? ' · distanza ~1,8 m' : ''}`, 10, 20);
  g.font = '13px sans-serif'; g.fillStyle = '#7ff'; cols.forEach(([l], j) => String(l).split('\n').forEach((ln, k) => g.fillText(ln, 210 + j * cell + 6, 42 + k * 16)));
  const small = document.createElement('canvas'), sg = small.getContext('2d');
  const wasFrozen = t33.frozen; t33.frozen = true; t33.faceCam(true);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); lifeRig.undo();
  gl.setPixelRatio(1); gl.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix();
  const head = scene.getObjectByName('head');
  for (let i = 0; i < rows.length; i++) {
    const [e, ref] = rows[i];
    g.fillStyle = ref === 'video1d' ? '#f9a' : ref ? '#fc8' : '#eee'; g.font = '14px sans-serif';
    [e, ref ? RL[ref] : 'Human Natural'].forEach((ln, k) => g.fillText(ln, 8, 100 + i * cell + cell / 2 - 10 + k * 18));
    const sim = simulate(EXPRESSIONS, scene, lid, clip, tr, { expr: e, mode, ref: !!ref, P: ref ? REF_PARAMS[ref] : null, tail: 5.6 }).frames;
    for (let j = 0; j < cols.length; j++) {
      const f = sim.reduce((b, x) => (Math.abs(x.c - cols[j][1]) < Math.abs(b.c - cols[j][1]) ? x : b), sim[0]);
      lifeRig.apply(f.speaking ? f.o : { nod: 0, roll: 0, yaw: 0, pitch: 0 }); setW(f.w); root.updateMatrixWorld(true);
      gl.render(root, camera);
      const m = head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0.09)).project(camera);
      const cx = (m.x + 1) / 2 * W, cy = (1 - m.y) / 2 * Hh;
      if (far) { const s = Math.round(crop * 110 / 320); small.width = s; small.height = s; sg.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 0, 0, s, s); g.drawImage(small, 0, 0, s, s, 210 + j * cell, 100 + i * cell, cell - 3, cell - 3); }
      else g.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 210 + j * cell, 100 + i * cell, cell - 3, cell - 3);
      lifeRig.undo();
    }
  }
  gl.setPixelRatio(oldPR); gl.setSize(old.x, old.y, false); camera.aspect = oldAsp; camera.updateProjectionMatrix();
  t33.frozen = wasFrozen;
  return out.toDataURL('image/jpeg', 0.88);
}
