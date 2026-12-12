// L7.5 Human Realism — Passo 1 (SPERIMENTALE): blink "Human Natural". Solo pagina di prova (test-v33).
// Non tocca App.jsx, alive.js, speech-life.js, lipsync*.js né i GLB. Interviene SOLO sulle palpebre:
//   - curva del blink (chiusura morbida, breve tenuta, apertura più lenta);
//   - coordinazione blink / eyeSquint / eyeWide (chiusura esatta, senza compenetrazione né fessura);
//   - frequenza (pause e confini di frase nel parlato, intervalli fissi irregolari a riposo; nessun Math.random);
//   - lid-follow: eyeLookUp/Down (che nel GLB muovono solo palpebre e pelle) seguono l'inclinazione reale degli occhi.
// Non cambia ricette E0–E7, bocca, sopracciglia, sguardo, testa. La baseline L7.5 resta com'è (selettore "Palpebre").
import * as THREE from 'three';
import { MOUTH_KEEP, MOUTH_OPENERS } from './speech-life.js';   // solo lettura: stesse costanti con cui writeFace attenua la bocca

export const HUMAN_NATURAL = {
  close: 0.09, hold: 0.04, open: 0.18,       // s: chiusura (smoothstep), tenuta, apertura (smoothstep) → 0,31 s
  targetGapMm: -0.1,                         // apertura a blink pieno (mm, < 0 = lieve contatto, come E0 baseline −0,12)
  wideRelease: 1,                            // eyeWide × (1 − blink): occhio sbarrato e chiuso insieme non esiste
  lidFollow: 0.7, lidFullDeg: 25,            // eyeLookUp/Down = 0,7 × (inclinazione − zona morta) / 25°
  lidDeadDeg: 2,                             // zona morta ±2°: micro-saccadi e piccoli scarti non muovono le palpebre (niente aria assonnata)
  lidRate: 25,                               // inseguimento palpebra (1/s): veloce ma senza tremolio
  idle: [3.6, 2.4, 4.3, 3.1, 5.0, 2.8, 3.9, 4.6],   // s tra blink a riposo (media 3,7 s ≈ 16/min), sequenza fissa
  speech: { minPause: 0.2, refractory: 2.0, filler: 5.5, fillerAt: 3.5, endDelay: 0.05 },   // filler: mai più di 5,5 s senza blink
  maxBlinkWeight: 1.2,       // il blink può superare 1 (morph relativo, lineare) solo per compensare sopracciglia/eyeWide che alzano la palpebra
};
export const BLINK_LAYERS = { l75: 'L7.5 (attuale)', natural: 'Human Natural' };

const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Curva del blink Human Natural (0…1), dt = tempo dall'inizio del blink. */
export function humanBlinkCurve(dt, P = HUMAN_NATURAL) {
  if (dt <= 0) return 0;
  if (dt < P.close) return sm(dt / P.close);
  if (dt < P.close + P.hold) return 1;
  const x = (dt - P.close - P.hold) / P.open;
  return x >= 1 ? 0 : 1 - sm(x);
}
export const blinkLength = (P = HUMAN_NATURAL) => P.close + P.hold + P.open;

/** Istanti dei blink durante il parlato, dalla traccia di speech-life (pause, confini di frase, parole). Puro, deterministico. */
export function speechBlinks(track, P = HUMAN_NATURAL) {
  if (!track) return [];
  const S = P.speech;
  const cands = [
    ...track.pauses.filter((p) => !p.final && p.dur >= S.minPause).map((p) => p.start + 0.03),
    ...track.bounds.filter((b) => /[.:!?;…]/.test(b.punct) && b.dur >= 0.05).map((b) => b.start + 0.02),
    track.speechEnd + S.endDelay,                                    // fine dell'enunciato: blink naturale di chiusura
  ].sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1] > 0.1);
  const out = []; let last = track.speechStart - 1.0;               // si assume un blink ~1 s prima di parlare
  for (const c of cands) {
    while (c - last > S.filler) {                                    // riempitivo su un confine di parola
      const target = last + S.fillerAt, lo = last + S.refractory, hi = c - S.refractory;   // solo parole nella finestra ammessa
      const wb = track.words.filter((w) => w.start > lo && w.start < hi)
        .reduce((best, w) => (Math.abs(w.start - target) < Math.abs(best - target) ? w.start : best), Infinity);
      if (!Number.isFinite(wb)) break;
      out.push(wb - 0.02); last = wb - 0.02;
    }
    if (c - last >= S.refractory) { out.push(c); last = c; }
  }
  return out;
}

/** Modello lineare dell'apertura delle palpebre (mm) dai morph relativi del volto: apertura = A0 + Σ c_k·w_k.
 *  Bordo superiore = vertice che eyeBlink abbassa di più; bordo inferiore = vertice fermo più vicino al bordo chiuso. */
export function buildLidModel(face) {
  const D = face.morphTargetDictionary, MA = face.geometry.morphAttributes.position, P = face.geometry.attributes.position;
  if (!D || !MA || !face.geometry.morphTargetsRelative) return null;
  const sides = {};
  for (const S of ['Left', 'Right']) {
    const bi = D['eyeBlink' + S]; if (bi === undefined) return null;
    const B = MA[bi]; let up = -1, best = 0;
    for (let i = 0; i < P.count; i++) { const d = -B.getY(i); if (d > best) { best = d; up = i; } }
    const cx = P.getX(up) + B.getX(up), cy = P.getY(up) + B.getY(up), cz = P.getZ(up) + B.getZ(up);
    let lo = -1, bd = Infinity;
    for (let i = 0; i < P.count; i++) {
      if (Math.abs(B.getY(i)) > 0.3 * best) continue;
      const d = Math.hypot(P.getX(i) - cx, P.getY(i) - cy, P.getZ(i) - cz); if (d < bd) { bd = d; lo = i; }
    }
    const coef = {};
    for (const [name, k] of Object.entries(D)) {
      const c = (MA[k].getY(up) - MA[k].getY(lo)) * 1000;
      if (Math.abs(c) > 0.01) coef[name] = c;
    }
    sides[S] = { up, lo, A0: (P.getY(up) - P.getY(lo)) * 1000, coef, blink: coef['eyeBlink' + S] };
  }
  const gap = (S, w) => { const s = sides[S]; let a = s.A0; for (const k in s.coef) if (w[k]) a += s.coef[k] * w[k]; return a; };
  return { sides, gap };
}

const REST_REF = new WeakMap();   // scena → riferimenti a riposo di occhi e testa
/** Strato palpebre Human Natural. update() ogni fotogramma (dopo alive.js e lifeRig.apply, prima di scrivere i morph),
 *  write(w) modifica SOLO eyeBlink*, eyeWide*, eyeLookUp/Down* nel dizionario dei pesi. */
export function createHumanFace(scene, P = HUMAN_NATURAL) {
  const face = scene.getObjectByName('Genesis9_5');
  const lid = face ? buildLidModel(face) : null;
  const head = scene.getObjectByName('head'), eyes = { Left: scene.getObjectByName('l_eye'), Right: scene.getObjectByName('r_eye') };
  // riferimenti a riposo (al caricamento le ossa sono in posa di riposo): avanti dell'occhio nel suo spazio, su/avanti della testa
  // calcolati alla PRIMA creazione per questa scena (pagina, al caricamento) e riusati dalle istanze di prova
  const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  let ref = REST_REF.get(scene);
  if (!ref && head && eyes.Left && eyes.Right) {
    const R = scene.getWorldQuaternion(new THREE.Quaternion());
    const Z = new THREE.Vector3(0, 0, 1).applyQuaternion(R), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(R);
    ref = { headUp: Y.clone().applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()).invert()), eyeFwd: {} };
    for (const S in eyes) ref.eyeFwd[S] = Z.clone().applyQuaternion(eyes[S].getWorldQuaternion(new THREE.Quaternion()).invert());
    REST_REF.set(scene, ref);
  }
  const headUp = ref?.headUp, eyeFwd = ref?.eyeFwd || {};
  const H = {
    ok: !!(lid && head && eyes.Left && eyes.Right), lid, P,
    clk: 0, lastBlinkClk: -10, idleIdx: 0, idleStart: null, nextIdle: 2.0,
    speechT: null, sinceStop: 0, schedule: [], track: null,
    blink: 0, pitch: { Left: 0, Right: 0 }, look: { Left: 0, Right: 0 }, ms: 0, msAvg: 0, log: null,
  };
  const eyePitch = (S) => {                    // inclinazione verticale dell'occhio rispetto alla testa (gradi, + = in su)
    const e = eyes[S]; e.getWorldQuaternion(_q); _v.copy(eyeFwd[S]).applyQuaternion(_q);
    head.getWorldQuaternion(_q); _v.applyQuaternion(_q.invert());
    return THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(_v.dot(headUp), -1, 1)));
  };
  H.setTrack = (track) => { if (track !== H.track) { H.track = track; H.schedule = speechBlinks(track, P); } };
  /** speaking = parlato con orologio della timeline (Mista/Precisa); t = tempo della timeline; still = fermo immagine */
  H.update = (dt, { speaking, t, still = false, track }) => {
    const t0 = performance.now();
    if (track !== undefined) H.setTrack(track);
    if (!still) H.clk += dt;
    // orologio del parlato: dopo la fine prosegue 0,6 s, così il blink di fine frase si completa
    if (speaking && H.track) { H.speechT = t; H.sinceStop = 0; }
    else if (H.speechT != null) { if (!still) { H.sinceStop += dt; H.speechT += dt; } if (H.sinceStop > 0.6) H.speechT = null; }
    const L = blinkLength(P);
    let b = 0;
    if (H.speechT != null) for (const tb of H.schedule) { const v = humanBlinkCurve(H.speechT - tb, P); if (v > b) b = v; }
    // a riposo: intervalli fissi irregolari; nessun nuovo blink a riposo mentre parla con la timeline
    if (H.idleStart != null) { const v = humanBlinkCurve(H.clk - H.idleStart, P); if (v > b) b = v; if (H.clk - H.idleStart > L) H.idleStart = null; }
    else if (H.speechT == null && H.clk >= H.nextIdle && H.clk - H.lastBlinkClk >= 1.5) { H.idleStart = H.clk; }
    if (b > 0 && H.blink === 0) {                // inizio di un blink (qualsiasi fonte): riprogramma il prossimo a riposo
      H.lastBlinkClk = H.clk; H.nextIdle = H.clk + P.idle[H.idleIdx++ % P.idle.length];
    }
    H.blink = b;
    // lid-follow: palpebre che seguono l'inclinazione reale degli occhi (dopo alive.js e lifeRig)
    if (H.ok) for (const S of ['Left', 'Right']) {
      const p = eyePitch(S); H.pitch[S] = p;
      const pe = Math.sign(p) * Math.max(0, Math.abs(p) - P.lidDeadDeg);
      const target = THREE.MathUtils.clamp(pe / P.lidFullDeg, -1, 1) * P.lidFollow;
      H.look[S] = still ? target : H.look[S] + (target - H.look[S]) * Math.min(1, dt * P.lidRate);
    }
    H.ms = performance.now() - t0; H.msAvg += (H.ms - H.msAvg) * 0.05;
  };
  /** Scrive in w solo le chiavi delle palpebre. Il blink è "a misura": a blink pieno l'apertura è targetGapMm per ogni espressione. */
  H.write = (w) => {
    const b = H.blink;
    for (const S of ['Left', 'Right']) {
      if (b > 0 && w['eyeWide' + S]) w['eyeWide' + S] *= 1 - b * P.wideRelease;
      const lk = H.look[S];
      if (lk > 0) w['eyeLookUp' + S] = Math.min(1, (w['eyeLookUp' + S] || 0) + lk);
      else if (lk < 0) w['eyeLookDown' + S] = Math.min(1, (w['eyeLookDown' + S] || 0) - lk);
      delete w['eyeBlink' + S];
      if (b > 0 && lid) {
        const gOpen = lid.gap(S, w), cb = lid.sides[S].blink;            // apertura senza blink, mm per unità di blink (< 0)
        w['eyeBlink' + S] = b * THREE.MathUtils.clamp((P.targetGapMm - gOpen) / cb, 0, P.maxBlinkWeight);
      } else if (b > 0) w['eyeBlink' + S] = b;
    }
    if (H.log && H.log.length < 6000) H.log.push({ c: H.clk, t: H.speechT, b, L: w.eyeBlinkLeft || 0, pL: H.pitch.Left, lk: H.look.Left });
    return w;
  };
  return H;
}

// =====================================================================================================================
// L7.5 Human Realism — Passo 2 (SPERIMENTALE): profili emotivi di sopracciglia e guance durante il parlato ("Volto").
// Solo parte alta del volto: brow*, eyeSquint*, cheekSquint*, eyeWide*. Mai bocca, mascella, visemi (lip-sync intatto).
// Le ricette ufficiali E0–E7 (App.jsx) NON cambiano: qui si aggiunge un livello sopra, solo nella pagina di prova.
//   - accento: sugli stessi eventi "sopracciglia" della timeline di speech-life (nucleo/attacco), ma con un profilo
//     diverso per espressione al posto dell'alzata generica; ampiezza: Spenta 0 · Sobria 1 · Espressiva 1,5;
//   - tono: mentre parla la parte alta della ricetta è rinforzata (gain) per compensare la bocca che cede ai visemi;
//   - E7: sorpresa che si attenua a ~65 % dopo 0,6–1,6 s (anche senza parlato);
//   - anti-caricatura: nessun morph della parte alta oltre max(ricetta, 0,6).
export const UPPER_FACE = /^(brow|eyeSquint|cheekSquint|eyeWide)/;
const LR = (k, v) => ({ [k + 'Left']: v, [k + 'Right']: v });
export const FACE_LAYERS = { l75: 'L7.5 (attuale)', natural: 'Human Natural' };
export const HUMAN_PROFILES = {
  'E0 Neutro':      { note: 'neutra e discreta', gain: 1.0, tonic: {},
    accent: { browInnerUp: 0.10, ...LR('browOuterUp', 0.08) } },
  'E1 Sorriso':     { note: 'sorriso anche da guance e occhi', gain: 1.4, tonic: LR('cheekSquint', 0.08),
    accent: { ...LR('cheekSquint', 0.16), ...LR('eyeSquint', 0.08), ...LR('browOuterUp', 0.04) } },
  'E2 Sicura':      { note: 'sicurezza: sguardo calmo e un po\' socchiuso, sopracciglio esterno sinistro che si alza appena (asimmetria del sorriso)', gain: 1.4, tonic: LR('browDown', -0.04),   // il gain non deve rendere più severo il browDown della ricetta
    accent: { browOuterUpLeft: 0.08, eyeSquintLeft: 0.10, eyeSquintRight: 0.06, cheekSquintLeft: 0.08 } },   // niente browDown: calma, non severa
  'E3 Entusiasta':  { note: 'entusiasmo: guance che sorridono, sopracciglia come la ricetta (più basse della sorpresa), occhi meno sbarrati', gain: 1.0,
    tonic: { ...LR('cheekSquint', 0.14), ...LR('eyeWide', -0.08) },
    accent: { browInnerUp: 0.06, ...LR('browOuterUp', 0.06), ...LR('cheekSquint', 0.16) } },
  'E4 Attenta':     { note: 'concentrazione: occhi socchiusi, browDown ridotto e parte interna alzata (non arrabbiata)', gain: 1.0,
    tonic: { ...LR('browDown', -0.05), browInnerUp: 0.10 },
    accent: { ...LR('eyeSquint', 0.12), browInnerUp: 0.08, ...LR('browDown', 0.04) } },
  'E5 Curiosa':     { note: 'curiosità: sopracciglio destro che si alza (il sinistro è già basso nella ricetta)', gain: 1.3,
    tonic: { browOuterUpRight: 0.06 },
    accent: { browOuterUpRight: 0.20, browInnerUp: 0.05, eyeWideRight: 0.04 } },
  'E6 Preoccupata': { note: 'preoccupazione: solo la parte interna delle sopracciglia', gain: 1.3, tonic: {},
    accent: { browInnerUp: 0.16 } },
  'E7 Sorpresa':    { note: 'sorpresa all\'inizio, poi le sopracciglia scendono a ~75 % (gli occhi restano aperti)', gain: 1.0, tonic: {},
    accent: { browInnerUp: 0.06, ...LR('browOuterUp', 0.06) }, decay: { from: 0.6, dur: 1.0, to: 0.75, only: /^brow/ } },
};
export const HUMAN_FACE = { modeGain: { off: 0, sobria: 1, espressiva: 1.5 }, cap: 0.6, rate: 12, attackW: 0.6 };

/** Impulso di accento (come speech-life: salita −0,12→+0,04 s, tenuta fino a +0,2, discesa fino a +0,6). */
export function accentAt(track, t) {
  if (!track || t == null) return 0;
  let a = 0;
  for (const e of track.ev.brow) {
    const x = t - e.t; if (x <= -0.12 || x >= 0.6) continue;
    const v = x < 0.04 ? sm((x + 0.12) / 0.16) : x <= 0.2 ? 1 : 1 - sm((x - 0.2) / 0.4);
    const w = (e.kind === 'attacco' ? HUMAN_FACE.attackW : 1) * Math.min(1.3, e.a || 1);
    if (v * w > a) a = v * w;
  }
  return a;
}

/** Livello "Volto Human Natural". update(): calcola il bersaglio e lo insegue (≈ 80 ms, niente scatti ai cambi di
 *  espressione); write(w): somma alla parte alta del volto con i tetti anti-caricatura. */
export function createHumanEmotion(recipes, profiles = HUMAN_PROFILES, P = HUMAN_FACE) {
  const keys = [...new Set(Object.values(profiles).flatMap((p) => [...Object.keys(p.accent), ...Object.keys(p.tonic)])
    .concat(Object.values(recipes).flatMap((r) => Object.keys(r))).filter((k) => UPPER_FACE.test(k)))];
  const H = { keys, ov: Object.fromEntries(keys.map((k) => [k, 0])), target: Object.fromEntries(keys.map((k) => [k, 0])),
    expr: null, exprT: 0, accent: 0, decay: 1, ms: 0, msAvg: 0 };
  /** o: { expr, speakF (0..1), t (timeline), track, mode, still } · exprT opzionale (test/mosaico) */
  H.target_ = (o) => {
    const r = recipes[o.expr] || {}, p = profiles[o.expr] || { gain: 1, tonic: {}, accent: {} }, T = H.target;
    for (const k of keys) T[k] = 0;
    const sf = o.speakF || 0;
    if (p.gain !== 1) for (const k in r) if (UPPER_FACE.test(k)) T[k] += r[k] * (p.gain - 1) * sf;
    for (const k in p.tonic) T[k] += p.tonic[k] * sf;
    H.decay = 1;
    if (p.decay) { const d = p.decay; H.decay = 1 - (1 - d.to) * sm((H.exprT - d.from) / d.dur); for (const k in r) if (UPPER_FACE.test(k) && (!d.only || d.only.test(k))) T[k] += r[k] * (H.decay - 1); }
    H.accent = accentAt(o.track, o.t) * (P.modeGain[o.mode] ?? 0) * sf;
    for (const k in p.accent) T[k] += p.accent[k] * H.accent;
    return T;
  };
  H.update = (dt, o) => {
    const t0 = performance.now();
    if (o.expr !== H.expr) { H.expr = o.expr; H.exprT = 0; } else if (!o.still) H.exprT += dt;
    if (o.exprT != null) H.exprT = o.exprT;
    const T = H.target_(o), s = o.still ? 1 : Math.min(1, dt * P.rate);
    for (const k of keys) H.ov[k] += (T[k] - H.ov[k]) * s;
    H.ms = performance.now() - t0; H.msAvg += (H.ms - H.msAvg) * 0.05;
  };
  H.write = (w) => {
    const r = recipes[H.expr] || {};
    for (const k of keys) {
      const d = H.ov[k]; if (Math.abs(d) < 1e-6) continue;
      const cap = Math.max(r[k] || 0, P.cap);
      w[k] = Math.min(cap, Math.max(0, (w[k] || 0) + d));
    }
    return w;
  };
  return H;
}

// =====================================================================================================================
// L7.5 Human Realism — Passo 3a (SPERIMENTALE): comportamenti dal video di riferimento 1 ("Comportamenti: Video 1").
// Ricostruzione ARTISTICA dei tempi osservati nel video (nessun motion capture). Quattro comportamenti:
//   A sorriso dopo il parlato · B enfasi lunga delle sopracciglia · C microasimmetria · D chiusura lenta degli occhi.
// Regole: la bocca NON cambia mentre Lyra parla (A e la parte bocca di C valgono solo a parlato finito); niente visemi;
// nessun Math.random; nessuna somma doppia: A e B usano il MASSIMO con quanto già scritto (ricetta + Volto), C è un
// moltiplicatore solo su valori già presenti (a volto neutro non fa nulla), D usa il massimo con il blink.
export const REF_LAYERS = { off: 'Off', video1: 'Video 1', video1d: 'Video 1 — Distanza' };
export const VIDEO1 = {
  // A — sorriso dopo il parlato: livelli MINIMI per espressione (0 = mai). Lato sinistro un po' più su (come E2).
  smile: {
    'E0 Neutro':     { mouthSmileLeft: 0.24, mouthSmileRight: 0.18, cheekSquintLeft: 0.12, cheekSquintRight: 0.09, eyeSquintLeft: 0.06, eyeSquintRight: 0.05 },
    'E1 Sorriso':    { mouthSmileLeft: 0.60, mouthSmileRight: 0.52, cheekSquintLeft: 0.38, cheekSquintRight: 0.32, eyeSquintLeft: 0.20, eyeSquintRight: 0.17 },
    'E2 Sicura':     { cheekSquintLeft: 0.24, cheekSquintRight: 0.16, eyeSquintLeft: 0.32, eyeSquintRight: 0.30 },   // la bocca è già asimmetrica nella ricetta
    'E3 Entusiasta': { mouthSmileLeft: 0.46, mouthSmileRight: 0.38, cheekSquintLeft: 0.26, cheekSquintRight: 0.21, eyeSquintLeft: 0.08, eyeSquintRight: 0.06 },
  },
  smileEnv: { delay: 0.15, rise: 0.6, hold: 2.5, release: 1.0 },   // s (video: 9,3→10 s sale, poi resta)
  smileEndPunct: /[.!…]$/,                                            // non dopo una domanda
  // B — enfasi lunga delle sopracciglia: una sola per frase, sul primo nucleo con ':' o '!' (altrimenti il primo nucleo)
  brow: { browInnerUp: 0.28, browOuterUpLeft: 0.22, browOuterUpRight: 0.24, eyeWideLeft: 0.05, eyeWideRight: 0.05 },
  browScale: { 'E0 Neutro': 0.6, 'E1 Sorriso': 1, 'E3 Entusiasta': 1, 'E5 Curiosa': 0.5 },   // E2, E4, E6, E7: mai
  browEnv: { lead: 0.15, rise: 0.3, hold: 1.1, release: 0.6 },     // s (video: 6,0→7,3 s tenuta, poi scende)
  // C — microasimmetria: moltiplicatori sui valori già presenti (sopracciglia sempre; sorriso solo dentro il sorriso A)
  asym: { mouthSmileLeft: 1.08, mouthSmileRight: 0.94, browOuterUpLeft: 0.95, browOuterUpRight: 1.10 },
  // D — chiusura lenta degli occhi con sorriso: solo durante A, solo E1/E2, al massimo una ogni 20 s
  slow: { exprs: ['E1 Sorriso', 'E2 Sicura'], after: 1.25, close: 0.14, hold: 0.30, open: 0.28, every: 20 },
  cap: 0.6, rate: 6,
};

/** Variante "Video 1 — Distanza" (30/11): stessa logica e stessi tempi di VIDEO1; più ampi SOLO il sorriso dopo il parlato
 *  (A) e l'enfasi delle sopracciglia (B), tarati per essere leggibili a ~1,8–2 m (Quest: volto ~90–110 px nella registrazione).
 *  Invariati: microasimmetria (C), chiusura lenta (D), espressioni ammesse (A solo E0–E3; B mai con E2/E4/E6/E7), tetti. */
export const VIDEO1_DIST = {
  ...VIDEO1,
  smile: {
    'E0 Neutro':     { mouthSmileLeft: 0.40, mouthSmileRight: 0.32, cheekSquintLeft: 0.24, cheekSquintRight: 0.19, eyeSquintLeft: 0.10, eyeSquintRight: 0.08 },
    'E1 Sorriso':    { mouthSmileLeft: 0.78, mouthSmileRight: 0.70, cheekSquintLeft: 0.55, cheekSquintRight: 0.48, eyeSquintLeft: 0.28, eyeSquintRight: 0.24 },
    'E2 Sicura':     { mouthSmileLeft: 0.70, mouthSmileRight: 0.42, cheekSquintLeft: 0.40, cheekSquintRight: 0.28, eyeSquintLeft: 0.40, eyeSquintRight: 0.36 },
    'E3 Entusiasta': { mouthSmileLeft: 0.62, mouthSmileRight: 0.54, cheekSquintLeft: 0.40, cheekSquintRight: 0.34, eyeSquintLeft: 0.12, eyeSquintRight: 0.10 },
  },
  brow: { browInnerUp: 0.42, browOuterUpLeft: 0.34, browOuterUpRight: 0.37, eyeWideLeft: 0.07, eyeWideRight: 0.07 },
  browScale: { 'E0 Neutro': 0.8, 'E1 Sorriso': 1, 'E3 Entusiasta': 1, 'E5 Curiosa': 0.5 },
};
export const REF_PARAMS = { video1: VIDEO1, video1d: VIDEO1_DIST };

/** Livello "Comportamenti Video 1". update() una volta per fotogramma; writeFace(w) prima del blink, writeEyes(w) dopo. */
export function createRefBehaviors(recipes, lid, P = VIDEO1) {
  const smileKeys = [...new Set(Object.values(P.smile).flatMap(Object.keys))];
  const R = {
    clk: 0, wasSpeaking: false, lastT: null, track: null, expr: null,
    smileStart: null, smileLvl: Object.fromEntries(smileKeys.map((k) => [k, 0])), smileEnv: 0,
    browEvt: null, browEnv: 0, browScale: 0,
    slowAt: null, slowLast: -1e9, slow: 0, mouthGate: 1, ms: 0, msAvg: 0, events: [],
  };
  /** stato a zero: da chiamare quando il livello si (ri)attiva, così nessun gesto lasciato a metà riappare più tardi */
  R.reset = () => {
    Object.assign(R, { clk: 0, wasSpeaking: false, lastT: null, expr: null, smileStart: null, smileEnv: 0, cutAt: null, cutFrom: 0,
      browEnv: 0, browScale: 0, slowAt: null, slowLast: -1e9, slow: 0, mouthGate: 1 });
    for (const k of smileKeys) R.smileLvl[k] = 0;
  };
  const env4 = (x, E) => (x <= 0 ? 0 : x < E.rise ? sm(x / E.rise) : x < E.rise + E.hold ? 1 : x < E.rise + E.hold + E.release ? 1 - sm((x - E.rise - E.hold) / E.release) : 0);
  const slowCurve = (x) => { const S = P.slow; return x <= 0 ? 0 : x < S.close ? sm(x / S.close) : x < S.close + S.hold ? 1 : x < S.close + S.hold + S.open ? 1 - sm((x - S.close - S.hold) / S.open) : 0; };
  /** evento d'enfasi della frase (puro, dalla traccia di speech-life) */
  R.browEventFor = (track) => {
    if (!track) return null;
    const nuc = track.ev.accents.filter((a) => a.kind === 'nucleo');
    return nuc.find((a) => /[:!]/.test(a.punct || '')) || nuc[0] || null;
  };
  /** o: { speaking (timeline), t, track, expr, speakF, still } */
  R.update = (dt, o) => {
    const t0 = performance.now();
    if (!o.still) R.clk += dt;
    if (o.track !== R.track) { R.track = o.track; R.browEvt = R.browEventFor(o.track); }
    // fine dell'enunciato: completo (non "Ferma" a metà) e non una domanda → sorriso, se l'espressione lo consente
    if (R.wasSpeaking && !o.speaking && R.track) {
      const last = R.track.phrases[R.track.phrases.length - 1];
      const complete = R.lastT != null && R.lastT >= R.track.speechEnd - 0.1;
      if (complete && P.smileEndPunct.test(last?.punct || '.') && P.smile[o.expr]) {
        R.smileStart = R.clk; R.events.push({ type: 'A', clk: R.clk, expr: o.expr });
        if (P.slow.exprs.includes(o.expr) && R.clk - R.slowLast >= P.slow.every) R.slowAt = R.clk + P.slow.after;
      }
    }
    // se riprende a parlare durante il sorriso: uscita rapida (0,3 s) invece di un taglio netto
    if (o.speaking && !R.wasSpeaking && R.smileStart != null) { R.cutAt = R.clk; R.cutFrom = R.smileEnv; R.smileStart = null; R.slowAt = null; }
    if (o.speaking) R.lastT = o.t;
    R.wasSpeaking = !!o.speaking;
    // A: inviluppo
    const E = P.smileEnv;
    if (R.smileStart != null) {
      R.smileEnv = env4(R.clk - R.smileStart - E.delay, E);
      if (R.clk - R.smileStart > E.delay + E.rise + E.hold + E.release) R.smileStart = null;
    } else if (R.cutAt != null) {
      const x = (R.clk - R.cutAt) / 0.3; R.smileEnv = x >= 1 ? 0 : R.cutFrom * (1 - sm(x)); if (x >= 1) R.cutAt = null;
    } else R.smileEnv = 0;
    // livelli per espressione inseguiti (~0,3 s): cambio di espressione durante il sorriso senza scatti (E6 → 0)
    const target = P.smile[o.expr] || {}, s = o.still ? 1 : Math.min(1, dt * P.rate);
    for (const k of smileKeys) R.smileLvl[k] += ((target[k] || 0) - R.smileLvl[k]) * s;
    // bocca: SOLO a parlato finito (0 esatto durante il parlato). Unica eccezione: se Lyra riparla mentre sorride, il sorriso
    // sfuma nei primi 0,3 s invece di sparire in un fotogramma (stessa transizione con cui L7.5 fa cedere la bocca dell'espressione)
    R.mouthGate = o.speaking ? (R.cutAt != null ? 1 : 0) : Math.max(0, 1 - (o.speakF || 0) / 0.95);
    // B: enfasi sull'orologio della timeline (anche nel fermo immagine)
    const sc = P.browScale[o.expr] || 0;
    R.browScale += (sc - R.browScale) * s;
    // durante il parlato: inviluppo sull'orologio della timeline; a parlato interrotto: discesa lineare a 0 esatto in 0,6 s
    R.browEnv = o.speaking ? (R.browEvt && o.t != null ? env4(o.t - (R.browEvt.t - P.browEnv.lead), P.browEnv) : 0)
      : Math.max(0, R.browEnv - (o.still ? 0 : dt / P.browEnv.release));
    // D: chiusura lenta programmata durante il sorriso
    R.slow = 0;
    if (R.slowAt != null) {
      const x = R.clk - R.slowAt, total = P.slow.close + P.slow.hold + P.slow.open;
      if (x < 0 && !P.slow.exprs.includes(o.expr)) R.slowAt = null;            // espressione cambiata prima: annullata
      else if (x > total) R.slowAt = null;                                       // conclusa
      else if (x >= 0) {                                                          // in corso: si conclude comunque (niente occhi fermi a metà)
        if (R.slowLast < R.slowAt) { R.slowLast = R.slowAt; R.events.push({ type: 'D', clk: R.clk, expr: o.expr }); }
        R.slow = slowCurve(x);
      }
    }
    R.expr = o.expr;
    R.ms = performance.now() - t0; R.msAvg += (R.ms - R.msAvg) * 0.05;
  };
  /** prima del blink: A (massimo), B (massimo), C (moltiplicatori). Mai chiavi della bocca mentre parla. */
  R.writeFace = (w) => {
    const r = recipes[R.expr] || {};
    if (R.smileEnv > 0) for (const k of smileKeys) {
      let v = R.smileLvl[k] * R.smileEnv; if (v <= 0) continue;
      if (k.startsWith('mouth')) v *= R.mouthGate;
      if (v > (w[k] || 0)) w[k] = Math.min(Math.max(r[k] || 0, k.startsWith('mouth') ? 1 : P.cap), v);
    }
    const b = R.browEnv * R.browScale;
    // B parte dal livello di base effettivo = min(ricetta, valore attuale): continuo per b → 0 anche quando il Volto ha abbassato
    // la ricetta (es. eyeWide di E3), e mai sommato all'accento del Volto (si prende il massimo)
    if (b > 0) for (const k in P.brow) { const base = Math.min(r[k] || 0, w[k] || 0), v = Math.min(Math.max(r[k] || 0, P.cap), base + P.brow[k] * b); if (v > (w[k] || 0)) w[k] = v; }
    for (const k in P.asym) {
      if (!w[k]) continue;
      // sorriso asimmetrico solo DENTRO il sorriso dopo il parlato (A): a riposo e nel parlato la bocca resta quella della ricetta
      const g = k.startsWith('mouth') ? R.mouthGate * R.smileEnv : 1; if (g <= 0) continue;
      w[k] = Math.min(Math.max(r[k] || 0, k.startsWith('mouth') ? 1 : P.cap), w[k] * (1 + (P.asym[k] - 1) * g));
    }
    return w;
  };
  /** dopo il blink: D come massimo con il blink già scritto, con la chiusura esatta del passo 1 (modello delle palpebre) */
  R.writeEyes = (w) => {
    if (R.slow <= 0) return w;
    for (const S of ['Left', 'Right']) {
      let wd = R.slow;
      if (lid) { const wo = { ...w }; delete wo['eyeBlink' + S]; wd = R.slow * THREE.MathUtils.clamp((HUMAN_NATURAL.targetGapMm - lid.gap(S, wo)) / lid.sides[S].blink, 0, HUMAN_NATURAL.maxBlinkWeight); }
      if (wd > (w['eyeBlink' + S] || 0)) w['eyeBlink' + S] = wd;
    }
    return w;
  };
  return R;
}

// =====================================================================================================================
// L7.5 Human Realism — Passo 3b (SPERIMENTALE): "Bocca emotiva" — il sorriso dell'espressione segue il visema.
// Oggi (speech-life.writeFace, non modificato) mentre parla il sorriso della ricetta è ×0,7 FISSO. Qui, solo nella pagina
// di prova e DOPO i visemi Misti (che non cambiano), il sorriso diventa ricetta × fattore che dipende dal visema:
//   vocali A/E/I → quasi intero · P/B/M → attenuato · F/V → circa come L7.5 (su questo modello il sorriso aiuta il labbro inferiore
//   a salire verso i denti: ridurlo allontana il contatto, misurato) · O/U → ridotto (arrotondamento) · altre consonanti → lieve.
// Solo E1 Sorriso ed E3 Entusiasta (nessun sorriso aggiunto altrove: E4/E6/E7 non hanno sorriso nella ricetta).
// Inoltre, su P/B/M e F/V, il RESIDUO di apertura della bocca dell'espressione (jawOpen ecc. × (1 − speakF) nei primi
// ~0,2 s) viene tolto: è la causa della prima P aperta di «Buongiorno» con E3/E7. Nessuna chiave fuori dalla bocca.
export const MOUTH_LAYERS = { off: 'Off', human: 'Human' };
const NO_VISEMES = {};
export const EMO_MOUTH = {
  exprGain: { 'E1 Sorriso': 0.95, 'E3 Entusiasta': 0.9 },          // sorriso sulle vocali aperte = ricetta × questo
  visemeK: { PP: 0.3, FF: 0.75, O: 0.15, U: 0.1, aa: 1, E: 1, I: 1, sil: 1, DD: 0.85, kk: 0.85, nn: 0.85, SS: 0.85, CH: 0.85, RR: 0.85, TH: 0.85 },
  weightBoost: 1.6,                                                 // con la V2 O/U/PP arrivano spesso a 0,3–0,6: contano di più
  rateDown: 18, rateUp: 9,                                          // 1/s: scende in fretta (chiusure), risale con calma
  rateClose: 30,                                                    // 1/s: rimozione graduale del residuo di apertura (niente scatti)
  closeFromPP: 1, closeFromFF: 0.6,                                 // quanto P/B/M e F/V tolgono il residuo di apertura
  smileKeys: ['mouthSmileLeft', 'mouthSmileRight'],
};

/** Livello "Bocca emotiva". write(w, o) dopo i visemi: o = { sp (pesi dei visemi o null), speakF, expr, dt, still, jawOwned } */
export function createEmotionalMouth(recipes, P = EMO_MOUTH) {
  const M = { ks: null, expr: null, K: 1, c: 0, ms: 0, msAvg: 0 };
  M.reset = () => { M.ks = null; M.expr = null; M.K = 1; M.c = 0; };
  /** fattore del visema: prodotto delle attenuazioni dei visemi attivi (P/B/M domina anche se mescolata a una vocale) */
  M.visemeFactor = (sp) => {
    if (!sp) return 1;
    let k = 1;
    for (const v in P.visemeK) { const wv = sp['viseme_' + v] || 0; if (wv > 0) k *= 1 - Math.min(1, wv * P.weightBoost) * (1 - P.visemeK[v]); }
    return k;
  };
  M.write = (w, o) => {
    const t0 = performance.now(), f = o.speakF || 0, r = recipes[o.expr] || {};
    if (o.expr !== M.expr) { M.expr = o.expr; M.ks = null; }
    if (f <= 0) { M.ks = null; M.c = 0; M.ms = performance.now() - t0; return w; }   // fuori dal parlato: nessun effetto
    const sp = o.sp || NO_VISEMES;                                    // a fine frase i visemi spariscono ma speakF sfuma: si accompagna la dissolvenza
    const g = P.exprGain[o.expr];
    // 1) sorriso che segue il visema (solo E1/E3, solo dove la ricetta ha un sorriso)
    if (g) {
      M.K = g * M.visemeFactor(sp);
      if (M.ks == null) M.ks = M.K;
      else if (!o.still) M.ks += (M.K - M.ks) * Math.min(1, o.dt * (M.K < M.ks ? P.rateDown : P.rateUp));
      for (const k of P.smileKeys) {
        const rk = r[k] || 0; if (!rk) continue;
        const base = rk * (1 - f * (1 - MOUTH_KEEP));                 // quanto ha scritto writeFace
        const delta = Math.max(0, (w[k] || 0) - base);                // eventuale contributo di Video 1 (sfumatura alla ripresa)
        w[k] = Math.min(1, Math.max(0, rk * ((1 - f) + f * M.ks) + delta));
      }
    }
    // 2) chiusure: il residuo di apertura dell'espressione non deve tenere aperte P/B/M e F/V
    const cT = Math.min(1, (sp.viseme_PP || 0) * P.closeFromPP + (sp.viseme_FF || 0) * P.closeFromFF);
    M.c = o.still ? cT : M.c + (cT - M.c) * Math.min(1, o.dt * P.rateClose);
    const c = M.c;
    if (c > 0) for (const k in r) {
      if (!MOUTH_OPENERS.has(k) || !w[k]) continue;
      if (k === 'jawOpen' && o.jawOwned) continue;                    // con la variante V4 la mandibola la decidono le vocali
      w[k] *= 1 - c;
    }
    M.ms = performance.now() - t0; M.msAvg += (M.ms - M.msAvg) * 0.05;
    return w;
  };
  return M;
}
