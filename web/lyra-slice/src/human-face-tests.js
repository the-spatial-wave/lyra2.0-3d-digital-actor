// L7.5 Human Realism — passo 1: test del blink Human Natural. Caricato solo da console:
//   await __hf.runTests()      · mosaico: await __hf.mosaic()
// Confronto con la baseline L7.5 sugli stessi istanti, stesse frasi, stessi parametri. Nessun audio necessario.
import * as THREE from 'three';
import { HUMAN_NATURAL, humanBlinkCurve, blinkLength, speechBlinks, createHumanFace } from './human-face.js';
import { LIFE_MODES, createExpressions, writeFace, evalLife, blinkShape } from './speech-life.js';
import { loadClip, evaluateMix } from './lipsync-it.js';

const VIS = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS',
  'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const r2 = (x) => +x.toFixed(2), r3 = (x) => +x.toFixed(3);
const BASE_PERIOD = 3.2;      // baseline a riposo: blink ogni 3 s + 0,2 s di durata (test-v33.jsx)

function curveStats(f, total, hz) {
  const dt = 1 / hz; let up = 0, down = 0, tPeak = null, tEnd = null, mono = true, prev = 0, phase = 'up';
  for (let t = 0; t <= total + 0.05; t += dt) {
    const v = f(t), d = v - prev;
    if (phase === 'up') { up = Math.max(up, d); if (v >= 0.999 && tPeak === null) tPeak = t; if (d < -1e-9) { phase = 'down'; } }
    if (phase === 'down') { down = Math.max(down, -d); if (d > 1e-9) mono = false; if (v === 0 && tEnd === null) tEnd = t; }
    prev = v;
  }
  return { hz, passoMaxChiusura: r3(up), passoMaxApertura: r3(down), monotona: mono, raggiungeChiusuraPiena: tPeak !== null };
}

export async function runBlinkTests({ hf, trackFor, lifeRig, scene, t33, EXPRESSIONS }) {
  const res = {}, P = HUMAN_NATURAL, names = Object.keys(EXPRESSIONS);
  const clips = {}; for (const id of ['sara_ts:it01', 'sara_ts:it02']) clips[id] = await loadClip(id);

  // ---- HB1: curva (durate e passo per fotogramma a 90 e 72 Hz)
  res.HB1_curva = {
    prima_L75: { chiusura_s: 0.08, tenuta_s: 0, apertura_s: 0.12, totale_s: 0.2, forma: 'lineare', ...Object.fromEntries([90, 72].map((h) => ['a' + h + 'Hz', curveStats(blinkShape, 0.2, h)])) },
    dopo_Human: { chiusura_s: P.close, tenuta_s: P.hold, apertura_s: P.open, totale_s: r2(blinkLength(P)), forma: 'smoothstep / tenuta / smoothstep',
      ...Object.fromEntries([90, 72].map((h) => ['a' + h + 'Hz', curveStats((t) => humanBlinkCurve(t, P), blinkLength(P), h)])) },
  };
  const c90 = res.HB1_curva.dopo_Human.a90Hz, c72 = res.HB1_curva.dopo_Human.a72Hz;
  // limiti: durata 0,25–0,40 s; apertura più lenta della chiusura; nessuna riapertura a scatto (≤ 0,15/fotogramma a 90 Hz come T3)
  res.HB1_curva.ok = blinkLength(P) >= 0.25 && blinkLength(P) <= 0.4 && c90.monotona && c72.monotona && c90.passoMaxApertura <= 0.15
    && c90.passoMaxApertura < c90.passoMaxChiusura && c90.raggiungeChiusuraPiena && c72.raggiungeChiusuraPiena;

  // ---- HB2: frequenza per frase e modalità (stesse frasi, stessa traccia)
  {
    const rows = {};
    for (const [id, clip] of Object.entries(clips)) {
      const tr = trackFor(clip), dur = tr.speechEnd - tr.speechStart;
      const f = (b) => ({ n: b.length, istanti_s: b.map(r2), intervalli_s: b.slice(1).map((x, i) => r2(x - b[i])), perMinuto: r2(b.length / dur * 60) });
      // Spenta: nessun blink dalla timeline, resta il blink periodico (ogni 3,2 s): stima = durata / 3,2
      rows[id.split(':')[1]] = { durataParlato_s: r2(dur), L75_spenta_periodico_stima: { n: Math.round(dur / BASE_PERIOD), perMinuto: r2(60 / BASE_PERIOD) },
        L75_sobria: f(tr.blinks.sobria), L75_espressiva: f(tr.blinks.espressiva), Human_Natural: f(speechBlinks(tr, P)) };
    }
    const idleMean = P.idle.reduce((a, b) => a + b, 0) / P.idle.length;
    const rates = Object.values(rows).map((r) => r.Human_Natural.perMinuto);
    const minIv = Math.min(...Object.values(rows).flatMap((r) => r.Human_Natural.intervalli_s));
    res.HB2_frequenza = { ok: rates.every((x) => x >= 12 && x <= 30) && minIv >= P.speech.refractory - 1e-6, rows,
      riposo: { L75: { intervallo_s: BASE_PERIOD, perMinuto: r2(60 / BASE_PERIOD), regolare: true },
        Human_Natural: { intervalli_s: P.idle, media_s: r2(idleMean), perMinuto: r2(60 / idleMean), regolare: false } } };
  }

  // ---- HB3: combinazione eyeBlink / eyeSquint / eyeWide / cheekSquint / lid-follow (apertura palpebre, mm, modello lineare dei morph)
  const H = createHumanFace(scene);           // istanza di prova (non tocca quella della pagina)
  const lid = H.lid;
  {
    const rows = {}; let worstH = 0, worstB = { v: 0 }, restDiff = 0;
    for (const n of names) {
      const r = EXPRESSIONS[n], row = {};
      for (const lk of [-0.4, 0, 0.4]) for (const S of ['Left', 'Right']) {
        const base = { ...r };                                         // baseline: eyeBlink = 1 sopra la ricetta
        const gB = lid.gap(S, { ...base, ['eyeBlink' + S]: 1 });
        H.look.Left = H.look.Right = lk; H.blink = 1;
        const wH = H.write({ ...r }); const gH = lid.gap(S, wH);
        H.blink = 0; const w0 = H.write({ ...r }); const gOpenH = lid.gap(S, w0), gOpenB = lid.gap(S, r);
        if (lk === 0) restDiff = Math.max(restDiff, Math.abs(gOpenH - gOpenB));
        worstH = Math.max(worstH, Math.abs(gH - P.targetGapMm));
        if (lk === 0 && Math.abs(gB) > Math.abs(worstB.v)) worstB = { v: gB, n, S };
        if (S === 'Left') row[`look ${lk}`] = { L75_blinkPieno_mm: r2(gB), Human_blinkPieno_mm: r2(gH), Human_pesoBlink: r3(wH.eyeBlinkLeft), aperto_mm: r2(gOpenH) };
      }
      rows[n] = row;
    }
    res.HB3_combinazioni = {
      ok: worstH <= 0.3 && restDiff < 1e-9,
      nota: 'apertura tra bordo palpebra superiore e inferiore (vertici del volto), < 0 = compenetrazione, > 0 = fessura visibile',
      L75_peggiore_mm: { valore: r2(worstB.v), espressione: worstB.n, lato: worstB.S },
      Human_scartoMaxDalBersaglio_mm: r3(worstH), bersaglio_mm: P.targetGapMm,
      apertoSenzaBlink_differenzaDaL75_mm: restDiff, rows,
    };
  }

  // ---- HB4: chiavi toccate (solo palpebre: bocca, visemi, sopracciglia, guance invariati)
  {
    const allowed = /^eye(Blink|Wide|LookUp|LookDown)(Left|Right)$/;
    let bad = new Set();
    for (const n of names) for (const b of [0, 0.5, 1]) for (const lk of [-0.3, 0, 0.3]) {
      const w = { ...EXPRESSIONS[n], viseme_PP: 0.9, viseme_aa: 0.4, jawOpen: 0.2, browInnerUp: 0.1 };
      H.blink = b; H.look.Left = H.look.Right = lk;
      const o = H.write({ ...w });
      for (const k of new Set([...Object.keys(w), ...Object.keys(o)])) if ((w[k] || 0) !== (o[k] || 0) && !allowed.test(k)) bad.add(k);
    }
    res.HB4_soloPalpebre = { ok: bad.size === 0, chiaviFuoriAmbito: [...bad] };
  }

  // ---- HB5: lid-follow sulle ossa reali (stessa catena di alive.js + lifeRig): inclinazione dell'occhio → eyeLookUp/Down
  if (lifeRig && t33) {
    const wasFrozen = t33.frozen; t33.frozen = true;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    lifeRig.undo();
    const meas = (o) => { if (o) lifeRig.apply(o); H.update(0, { speaking: false, t: 0, still: true }); const p = { ...H.pitch }, lk = { ...H.look }; if (o) lifeRig.undo(); return { p, lk }; };
    const m0 = meas(null), mUp = meas({ nod: 0, roll: 0, yaw: 0, pitch: 4 }), mDn = meas({ nod: 0, roll: 0, yaw: 0, pitch: -4 }), mNod = meas({ nod: 2.8, roll: 0, yaw: 0, pitch: 0 });
    t33.frozen = wasFrozen;
    const d = (m) => r2(m.p.Left - m0.p.Left);
    res.HB5_lidFollow = {
      ok: Math.abs(d(mUp) - 4) < 0.15 && Math.abs(d(mDn) + 4) < 0.15 && Math.abs(d(mNod) - 2.8) < 0.15 && mUp.lk.Left > m0.lk.Left && mDn.lk.Left < m0.lk.Left,
      inclinazioneAttuale_gradi: r2(m0.p.Left), lookAttuale: r3(m0.lk.Left),
      sguardoSu4: { inclinazione: d(mUp), look: r3(mUp.lk.Left) }, sguardoGiu4: { inclinazione: d(mDn), look: r3(mDn.lk.Left) },
      cenno2_8_occhiCompensano: { inclinazioneRispettoTesta: d(mNod), look: r3(mNod.lk.Left) },
      nota: 'look > 0 → eyeLookUp, < 0 → eyeLookDown; 0,7 × (inclinazione − 2° di zona morta) / 25°',
    };
  }

  // ---- HB6: simulazione del parlato a 90 e 72 Hz (stesso orologio della timeline): blink completi, fine pulita, passo per fotogramma
  {
    const rows = {};
    for (const [id, clip] of Object.entries(clips)) for (const hz of [90, 72]) {
      const tr = trackFor(clip), S = createHumanFace(scene), dt = 1 / hz, dur = clip.buffer.duration;
      S.clk = 0; S.nextIdle = 99; let prev = 0, maxUp = 0, maxDown = 0, n = 0, endVal = null, inBlink = false, reopenJump = 0;
      for (let t = -0.5; t < dur + 1.2; t += dt) {
        const speaking = t >= 0 && t < dur;
        S.update(dt, { speaking, t, still: false, track: tr });
        const w = S.write({}); const v = w.eyeBlinkLeft || 0, dv = v - prev;
        maxUp = Math.max(maxUp, dv); maxDown = Math.max(maxDown, -dv);
        if (v > 0.5 && prev <= 0.5) n++;
        prev = v;
        if (t >= dur + 1.0 && endVal === null) endVal = v;
      }
      rows[`${id.split(':')[1]} ${hz}Hz`] = { blink: n, attesi: speechBlinks(tr, P).length, passoMaxChiusura: r3(maxUp), passoMaxApertura: r3(maxDown), valoreDopoFine: endVal };
    }
    res.HB6_parlato = { ok: Object.values(rows).every((r) => r.blink === r.attesi && r.valoreDopoFine === 0 && r.passoMaxApertura <= 0.15 * 90 / 72 + 1e-6), rows };
  }

  // ---- HB7: costo (PC). Sul Quest: "vita … ms" sul tabellone include anche questo strato quando è attivo
  {
    const S = createHumanFace(scene), N = 3000, w0 = { ...EXPRESSIONS['E2 Sicura'] };
    const t0 = performance.now(); for (let i = 0; i < N; i++) { S.update(1 / 90, { speaking: false, t: 0 }); S.blink = (i % 30) / 30; S.write({ ...w0 }); }
    res.HB7_costo_PC = { updateWrite_ms: +((performance.now() - t0) / N).toFixed(4) };
  }
  res.ok = Object.values(res).filter((v) => v && typeof v === 'object' && 'ok' in v).every((v) => v.ok);
  return res;
}

/** Mosaici prima/dopo. A) stessi istanti FUORI dai blink (L7.5 vs Human Natural); B) blink pieno per E0–E7. */
export async function blinkMosaic({ hf, trackFor, lifeRig, scene, t33, EXPRESSIONS }, { part = 'A', cell = 230, crop = 430, dy = 0.03, mode = 'sobria', expr = 'E0 Neutro' } = {}) {
  const gl = t33.gl, camera = t33.camera; let root = scene; while (root.parent) root = root.parent;
  const targets = []; scene.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) targets.push(o); });
  const setW = (w) => { for (const m of targets) { m.morphTargetInfluences.fill(0); for (const n in w) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = w[n]; } } };
  const clip = await loadClip('sara_ts:it01'), tr = trackFor(clip), hb = speechBlinks(tr);
  const H = createHumanFace(scene), names = Object.keys(EXPRESSIONS);
  let rows, cols, title;
  if (part === 'A') {
    // istanti lontani da OGNI blink (baseline Sobria/Espressiva e Human) di almeno 0,35 s
    const all = [...tr.blinks.sobria, ...tr.blinks.espressiva, ...hb];
    const ts = []; for (let t = 0.3; t < tr.speechEnd && ts.length < 8; t += 0.05) if (all.every((b) => t < b - 0.35 || t > b + 0.35) && (!ts.length || t - ts[ts.length - 1] > 0.6)) ts.push(+t.toFixed(2));
    cols = ts.map((t) => [`t=${t.toFixed(2)} s`, (s) => { s.t = t; }]);
    rows = [[`L7.5\n${LIFE_MODES[mode].label}`, (s) => { s.layer = 'l75'; }], [`Human Natural\n${LIFE_MODES[mode].label}`, (s) => { s.layer = 'natural'; }]];
    title = `Passo 1 — Frase 1, ${expr}, bocca Mista, vita ${LIFE_MODES[mode].label}: stessi istanti, tutti fuori dai blink (differenza attesa: solo lid-follow)`;
  } else {
    // istante di una vocale aperta, senza blink dalla timeline: il blink pieno è imposto (b = 1) per confrontare la chiusura
    const tv = 0.9;
    cols = names.map((n) => [n, (s) => { s.expr = n; }]);
    rows = [['aperto\n(nessun blink)', (s) => { s.layer = 'l75'; s.b = 0; }], ['L7.5\nblink pieno', (s) => { s.layer = 'l75'; s.b = 1; }],
      ['Human Natural\nblink pieno', (s) => { s.layer = 'natural'; s.b = 1; }], ['Human Natural\nmetà (0,5)', (s) => { s.layer = 'natural'; s.b = 0.5; }]];
    title = `Passo 1 — blink pieno con ogni espressione (Frase 1 t=${tv} s, bocca Mista, vita Spenta): L7.5 vs Human Natural`;
    mode = 'off'; for (const c of cols) { const f = c[1]; c[1] = (s) => { f(s); s.t = tv; }; }
  }
  const W = 1200, Hh = 900, old = gl.getSize(new THREE.Vector2()), oldPR = gl.getPixelRatio(), oldAsp = camera.aspect;
  const out = document.createElement('canvas'); out.width = 200 + cols.length * cell; out.height = 92 + rows.length * cell;
  const g = out.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#ddd'; g.font = '15px sans-serif'; g.fillText(title, 10, 20);
  g.font = '14px sans-serif'; g.fillStyle = '#7ff'; cols.forEach(([l], j) => String(l).split('\n').forEach((ln, k) => g.fillText(ln, 200 + j * cell + 6, 44 + k * 17)));
  const wasFrozen = t33.frozen; t33.frozen = true; t33.faceCam(true);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  lifeRig.undo();
  gl.setPixelRatio(1); gl.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix();
  const head = scene.getObjectByName('head'), note = [];
  for (let i = 0; i < rows.length; i++) {
    g.fillStyle = '#eee'; g.font = '15px sans-serif';
    String(rows[i][0]).split('\n').forEach((ln, k) => g.fillText(ln, 8, 92 + i * cell + cell / 2 - 8 + k * 18));
    for (let j = 0; j < cols.length; j++) {
      const st = { expr, layer: 'l75', t: 0, b: null };
      rows[i][1](st); cols[j][1](st);
      const E = createExpressions(EXPRESSIONS); E.set(st.expr); E.snap(); E.speakF = 1;
      const o = evalLife(tr, st.t, LIFE_MODES[mode], mode, {});
      const w = writeFace({}, E, { out: o }); const sp = evaluateMix(clip, st.t); for (const k of VIS) w[k] = sp[k] || 0;
      lifeRig.apply(o); root.updateMatrixWorld(true);
      const bv = st.b ?? o.blink;
      if (st.layer === 'natural') {
        H.update(0, { speaking: false, t: 0, still: true }); H.blink = bv;
        const w0 = { ...w }; H.write(w);
        if (!bv) note.push(`${H.pitch.Left.toFixed(1)}° → ${(H.lid.gap('Left', w) - H.lid.gap('Left', w0)).toFixed(2)} mm`);
      }
      else if (bv > 0) w.eyeBlinkLeft = w.eyeBlinkRight = bv;
      setW(w); root.updateMatrixWorld(true);
      gl.render(root, camera);
      const m = head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0.09)).project(camera);
      const cx = (m.x + 1) / 2 * W, cy = (1 - m.y) / 2 * Hh;
      g.drawImage(gl.domElement, cx - crop / 2, cy - crop / 2, crop, crop, 200 + j * cell, 92 + i * cell, cell - 3, cell - 3);
      lifeRig.undo();
    }
  }
  gl.setPixelRatio(oldPR); gl.setSize(old.x, old.y, false); camera.aspect = oldAsp; camera.updateProjectionMatrix();
  t33.frozen = wasFrozen;
  if (note.length) { g.fillStyle = '#fc8'; g.font = '13px sans-serif'; g.fillText(`lid-follow (inclinazione dell'occhio rispetto alla testa → variazione dell'apertura delle palpebre): ${[...new Set(note)].join(' · ')}`, 10, 80); }
  return out.toDataURL('image/jpeg', 0.88);
}
