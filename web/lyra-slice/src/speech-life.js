// L7.5 (SPERIMENTALE) — Espressioni E0–E7 durante il parlato + "Vita nel parlato". Solo pagina di prova (test-v33).
// Non tocca App.jsx, alive.js, lipsync.js: le ricette E0–E7 arrivano da App.jsx (unica fonte), alive.js resta il
// livello base di sguardo/testa/respiro e qui si aggiungono solo piccoli delta ADDITIVI, annullati a ogni fotogramma.
//
// Principi:
// - eventi ricavati UNA volta dalla timeline del parlato (parole, fonemi, pause, punteggiatura del testo), mai dal volume;
// - tutto è funzione pura di t (stesso orologio audio della bocca), nessun Math.random: stesse frasi → stessi movimenti;
// - Sobria ed Espressiva hanno gli STESSI eventi, cambiano solo le ampiezze; Spenta = nessun effetto (riferimento);
// - la bocca del lip-sync ha la priorità: le forme della bocca dell'espressione si attenuano mentre Lyra parla.
import * as THREE from 'three';

// ---------------------------------------------------------------- modalità (ampiezze: sopracciglia in peso morph, angoli in gradi)
export const LIFE_MODES = {
  off:        { label: 'Spenta',     brow: 0,    onsetBrow: 0,    nod: 0,   roll: 0,   gaze: 0,   blinkMinPause: Infinity },
  sobria:     { label: 'Sobria',     brow: 0.14, onsetBrow: 0,    nod: 1.6, roll: 0,   gaze: 2.5, blinkMinPause: 0.25 },
  espressiva: { label: 'Espressiva', brow: 0.26, onsetBrow: 0.10, nod: 2.8, roll: 1.2, gaze: 4.0, blinkMinPause: 0.15 },
};
export const LIFE_ORDER = ['off', 'sobria', 'espressiva'];

// ---------------------------------------------------------------- espressioni: priorità della bocca
// forme che aprono/spostano labbra o mandibola: escluse mentre parla (sfumate, non a scatto)
export const MOUTH_OPENERS = new Set(['jawOpen', 'jawForward', 'jawLeft', 'jawRight', 'mouthClose', 'mouthFunnel', 'mouthPucker',
  'mouthShrugUpper', 'mouthShrugLower', 'mouthUpperUpLeft', 'mouthUpperUpRight', 'mouthLowerDownLeft', 'mouthLowerDownRight',
  'mouthRollLower', 'mouthRollUpper', 'mouthLeft', 'mouthRight', 'cheekPuff', 'tongueOut']);
const isMouth = (k) => k.startsWith('mouth') || k.startsWith('jaw') || k === 'cheekPuff' || k === 'tongueOut';
// altre forme della bocca (sorriso, broncio, pressione, fossette): restano, ridotte, mentre parla
export const MOUTH_KEEP = 0.7;
export const EXPR_RATE = 6;           // come App.jsx: ~0,3 s di transizione tra un preset e l'altro
export const SPEAK_RATE = 9;          // ingresso/uscita del parlato per le forme della bocca dell'espressione (~0,2 s)

/** Gestore delle espressioni: transizione morbida (esponenziale, come il viewer ufficiale) verso la ricetta scelta. */
export function createExpressions(recipes) {
  const keys = [...new Set(Object.values(recipes).flatMap((r) => Object.keys(r)))];
  const names = Object.keys(recipes);
  const E = { recipes, names, keys, current: names[0], now: Object.fromEntries(keys.map((k) => [k, 0])), speakF: 0 };
  E.set = (name) => { if (recipes[name]) E.current = name; };
  E.snap = () => { for (const k of keys) E.now[k] = recipes[E.current][k] ?? 0; };   // solo per i test a fermo immagine
  E.update = (dt, speaking) => {
    const s = Math.min(1, dt * EXPR_RATE), r = recipes[E.current];
    for (const k of keys) E.now[k] += ((r[k] ?? 0) - E.now[k]) * s;
    E.speakF += ((speaking ? 1 : 0) - E.speakF) * Math.min(1, dt * SPEAK_RATE);
    if (!speaking && E.speakF < 1e-4) E.speakF = 0;
  };
  return E;
}

/** Scrive in w i pesi dell'espressione (bocca attenuata in base a speakF) e gli effetti di "vita" sulle sopracciglia. */
export function writeFace(w, E, life) {
  const f = E.speakF;
  for (const k of E.keys) {
    let v = E.now[k];
    if (v === 0) continue;
    if (f > 0 && isMouth(k)) v *= 1 - f * (MOUTH_OPENERS.has(k) ? 1 : 1 - MOUTH_KEEP);
    w[k] = v;
  }
  const b = life ? life.out.brow : 0;
  if (b > 0) {
    w.browInnerUp = Math.min(1, (w.browInnerUp || 0) + b);
    w.browOuterUpLeft = Math.min(1, (w.browOuterUpLeft || 0) + 0.8 * b);
    w.browOuterUpRight = Math.min(1, (w.browOuterUpRight || 0) + 0.8 * b);
  }
  return w;
}

// ---------------------------------------------------------------- eventi dalla timeline
const VOW = new Set(['a', 'e', 'i', 'o', 'u', 'ɛ', 'ɔ', 'ə', 'ɪ', 'ʊ']);
const STOP = new Set(('il lo la i gli le un uno una di a da in con su per tra fra e ed o ma che non mi ti si ci vi ne ' +
  'del della dei degli delle al alla ai agli alle dal dalla nel nella sul sulla col è sono sei siamo siete ho hai ha ' +
  'come se più anche già io tu lui lei noi voi loro questo questa quello quella mio mia tuo tua suo sua').split(' '));
const PAUSE = 0.12;                    // silenzio minimo che separa due frasi (s)
const BROW_P = { '!': 1.3, '?': 1.3, ':': 1.0, ',': 0.85, ';': 0.85, '.': 0.75, '…': 0.75, '': 0.85 };
const NOD_P = { '.': 1.0, '…': 1.0, '!': 1.0, ':': 0.9, ';': 0.8, ',': 0.6, '': 0.6, '?': 0 };
const GAZE_DIR = [[-1, 0.3], [0.9, -0.25], [-0.7, -0.45], [0.8, 0.35]];   // direzioni alternate (yaw, pitch), deterministiche

/** Costruisce le "tracce di vita" di una frase dal pacchetto lyra.speech (una volta per clip).
 *  Se il pacchetto porta già eventi espliciti (pkg.events: [{type:'accent'|'pause'|..., t,...}]) si usano quelli.
 *  Accento tonico: regola della parola piana (penultima vocale; ultima se la parola finisce con vocale accentata) →
 *  è una STIMA dal testo, dichiarata in `source`. */
export function buildLife(pkg) {
  const ph = pkg.phonemes || [], words = pkg.words || [];
  const speechStart = ph.length ? ph[0].start : 0, speechEnd = ph.length ? ph[ph.length - 1].end : (pkg.audio?.durationSec || 0);
  const pauses = [];
  for (let i = 0; i < ph.length - 1; i++) { const g = ph[i + 1].start - ph[i].end; if (g >= PAUSE) pauses.push({ start: ph[i].end, end: ph[i + 1].start, dur: g }); }
  pauses.push({ start: speechEnd, end: Infinity, dur: Infinity, final: true });
  // punteggiatura dal testo, allineata alle parole della timeline (stesso tokenizzatore degli script L7A)
  const toks = (pkg.text || '').match(/[A-Za-zÀ-ÿ0-9_']+|[.,:;!?…]/g) || [];
  const punct = new Array(words.length).fill(''); let wi = -1, ok = true;
  for (const tk of toks) {
    if (/^[.,:;!?…]$/.test(tk)) { if (wi >= 0 && wi < words.length && !punct[wi]) punct[wi] = tk; }
    else { wi++; if (wi >= words.length || words[wi].text.toLowerCase() !== tk.toLowerCase()) ok = false; }
  }
  if (!ok || wi + 1 !== words.length) punct.fill('');
  // allineamento parole ↔ fonemi: nei file di Sara la correzione −60 ms è stata applicata ai fonemi ma non alle parole.
  // Se TUTTE le parole risultano spostate dello stesso scarto rispetto a un inizio di fonema, si toglie lo scarto (qui, non nel JSON).
  let wordOffset = 0;
  if (words.length && ph.length) {
    const cand = words[0].start - ph[0].start;
    if (Math.abs(cand) > 0.005 && words.every((w) => ph.some((p) => Math.abs(p.start - (w.start - cand)) < 0.006))) wordOffset = cand;
  }
  const wStart = (i) => words[i].start - wordOffset;
  const W = words.map((w, i) => {
    const next = i + 1 < words.length ? wStart(i + 1) : Infinity;
    const own = ph.filter((p) => p.start >= wStart(i) - 0.005 && p.start < next - 0.005);
    const vow = own.filter((p) => VOW.has(p.p)), txt = w.text.toLowerCase();
    const sv = vow.length ? (/[àèéìòù]$/.test(txt) || vow.length === 1 ? vow[vow.length - 1] : vow[vow.length - 2]) : null;
    return { text: w.text, start: own.length ? own[0].start : wStart(i), end: own.length ? own[own.length - 1].end : wStart(i),
      content: txt.length >= 3 && !STOP.has(txt), stress: sv ? sv.start : wStart(i), punct: punct[i], nPh: own.length };
  });
  // frasi: si chiudono su punteggiatura o su una pausa ≥ PAUSE
  const phrases = []; let cur = null;
  W.forEach((w, i) => {
    if (!cur) cur = { w0: i, start: w.start };
    const nx = W[i + 1], gap = nx ? nx.start - w.end : Infinity;
    if (!nx || w.punct || gap >= PAUSE) { Object.assign(cur, { w1: i, end: w.end, punct: w.punct || (nx ? '' : '.'), gap }); phrases.push(cur); cur = null; }
  });
  const ev = { brow: [], nod: [], roll: [], gaze: [], accents: [] };
  if (Array.isArray(pkg.events) && pkg.events.length) {
    // eventi espliciti della timeline (fornitore o autore): hanno la precedenza sulle stime
    for (const e of pkg.events) {
      if (e.type === 'accent') { ev.accents.push({ t: e.t, s: e.strength ?? 1, kind: 'esplicito', word: e.word || '' }); ev.brow.push({ t: e.t, a: e.brow ?? e.strength ?? 1 }); ev.nod.push({ t: e.t, a: e.nod ?? e.strength ?? 1 }); }
    }
  } else {
    phrases.forEach((P, k) => {
      const cw = []; for (let i = P.w0; i <= P.w1; i++) if (W[i].content) cw.push(i);
      if (!cw.length) return;
      const nuc = W[cw[cw.length - 1]];
      ev.accents.push({ t: nuc.stress, s: 1, kind: 'nucleo', word: nuc.text, punct: P.punct, phrase: k });
      // sopracciglia: nucleo delle frasi pari e di quelle che chiudono con : ! ? (non su ogni accento: sarebbe un tic)
      const nucBrow = k % 2 === 0 || /[:!?]/.test(P.punct);
      if (nucBrow) ev.brow.push({ t: nuc.stress, a: BROW_P[P.punct] ?? 0.85, kind: 'nucleo', word: nuc.text });
      if ((NOD_P[P.punct] ?? 0.6) > 0) ev.nod.push({ t: nuc.stress, a: NOD_P[P.punct] ?? 0.6, word: nuc.text });
      if (cw.length >= 2 && P.w1 - P.w0 >= 2) {
        const on = W[cw[0]];
        ev.accents.push({ t: on.stress, s: 0.55, kind: 'attacco', word: on.text, phrase: k });
        if (!nucBrow) ev.brow.push({ t: on.stress, a: 1, kind: 'attacco', word: on.text });   // solo Espressiva (onsetBrow), alternato al nucleo
      }
    });
  }
  // inclinazione laterale per frase (solo Espressiva), alternata
  phrases.forEach((P, k) => ev.roll.push({ start: P.start, end: P.end, sign: k % 2 ? -1 : 1 }));
  // confini tra frasi: pausa reale (gap) + punteggiatura. Con Sara le virgole durano ~70 ms, i punti 0,1–0,4 s.
  const bounds = phrases.slice(0, -1).map((P, k) => ({ start: P.end, end: phrases[k + 1].start, dur: phrases[k + 1].start - P.end, punct: P.punct }));
  // sguardo: breve distoglimento ai confini di periodo (. : ! ? o pausa ≥ 0,2 s), mai a inizio né a fine discorso
  let g = 0;
  for (const b of bounds) if (/[.:!?…;]/.test(b.punct) || b.dur >= 0.2) { const [yx, py] = GAZE_DIR[g++ % GAZE_DIR.length]; ev.gaze.push({ start: b.start, end: b.end, yaw: yx, pitch: py }); }
  // battiti di ciglia sulle pause, per modalità (refrattario 1,2 s; se manca una pausa per > 4 s, uno al confine di parola)
  // Sobria: pause ≥ 0,25 s e fine; Espressiva: pause ≥ 0,15 s e anche i confini con punteggiatura (virgole comprese)
  const blinks = {};
  for (const [m, P] of Object.entries(LIFE_MODES)) {
    const out = []; let last = speechStart - 1;          // si assume un blink ~1 s prima di iniziare
    if (P.blinkMinPause === Infinity) { blinks[m] = out; continue; }
    const cands = [...pauses.filter((p) => p.dur >= P.blinkMinPause).map((p) => p.start + 0.03),
      ...(m === 'espressiva' ? bounds.filter((b) => b.punct && b.dur >= 0.05).map((b) => b.start + 0.02) : [])]
      .sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1] > 0.1);
    for (const c of cands) {
      while (c - last > 4) {                             // riempitivo: confine di parola più vicino a last + 3 s
        const target = last + 3, wb = W.reduce((best, w) => (Math.abs(w.start - target) < Math.abs(best - target) ? w.start : best), Infinity);
        if (!(wb > last + 1.2 && wb < c - 1.2)) break;
        out.push(wb - 0.02); last = wb - 0.02;
      }
      if (c - last >= 1.2) { out.push(c); last = c; }
    }
    blinks[m] = out;
  }
  return { id: pkg.id, speechStart, speechEnd, wordOffset, pauses, bounds, phrases, words: W, ev, blinks,
    source: Array.isArray(pkg.events) && pkg.events.length ? 'timeline-events' : 'timeline (pause, punteggiatura, parole) + accento tonico stimato (regola della parola piana)' };
}

// ---------------------------------------------------------------- valutazione (funzione pura di t)
const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** salita a→p, tenuta p→h, discesa h→r (smoothstep) */
const pulse = (t, a, p, h, r) => (t <= a || t >= r ? 0 : t < p ? sm((t - a) / (p - a)) : t <= h ? 1 : 1 - sm((t - h) / (r - h)));
export function blinkShape(dt) { return dt < 0 || dt > 0.2 ? 0 : dt < 0.08 ? dt / 0.08 : Math.max(0, 1 - (dt - 0.08) / 0.12); }   // come il blink attuale

/** Valori di vita al tempo t con ampiezze A (oggetto con brow/onsetBrow/nod/roll/gaze). Scrive in out, nessuna allocazione. */
export function evalLife(track, t, A, mode, out) {
  let brow = 0, nod = 0, roll = 0, yaw = 0, pitch = 0, gz = 0, blink = 0;
  if (track) {
    for (const e of track.ev.brow) {
      const amp = (e.kind === 'attacco' ? A.onsetBrow : A.brow) * e.a;
      if (amp > 0) brow = Math.max(brow, amp * pulse(t, e.t - 0.12, e.t + 0.04, e.t + 0.2, e.t + 0.6));
    }
    if (A.nod) for (const e of track.ev.nod) nod = Math.max(nod, A.nod * e.a * pulse(t, e.t - 0.1, e.t + 0.1, e.t + 0.16, e.t + 0.62));
    // somma (non sovrascrittura): tra due frasi il lato cambia passando dolcemente per lo zero
    if (A.roll) for (const e of track.ev.roll) roll += e.sign * A.roll * pulse(t, e.start - 0.2, e.start + 0.25, e.end, e.end + 0.45);
    if (A.gaze) for (const e of track.ev.gaze) { const v = pulse(t, e.start - 0.02, e.start + 0.09, e.end + 0.12, e.end + 0.24); if (v > gz) { gz = v; yaw = e.yaw * A.gaze * v; pitch = e.pitch * A.gaze * v; } }
    const bl = track.blinks[mode] || [];
    for (const tb of bl) { const v = blinkShape(t - tb); if (v > blink) blink = v; }
  }
  out.brow = brow; out.nod = nod; out.roll = roll; out.yaw = yaw; out.pitch = pitch; out.blink = blink;
  return out;
}

// ---------------------------------------------------------------- controllore (gate morbido + cambio modalità morbido)
/** Vita nel parlato. update() ogni fotogramma con: dt, parlato attivo?, t della timeline, fermo immagine?
 *  - gate: 0→1 in ~0,15 s quando parla, 1→0 in 0,25 s quando smette (anche "Ferma" a metà cenno: niente scatti);
 *  - ampiezze: passaggio morbido (~0,3 s) se si cambia modalità mentre parla. */
export function createLife() {
  const L = {
    mode: 'off', track: null, gate: 0, lastT: 0, owned: false,
    amp: { brow: 0, onsetBrow: 0, nod: 0, roll: 0, gaze: 0 },
    out: { brow: 0, nod: 0, roll: 0, yaw: 0, pitch: 0, blink: 0 },
    ms: 0, msAvg: 0,
  };
  L.setMode = (m) => { if (LIFE_MODES[m]) L.mode = m; };
  L.setTrack = (track) => { L.track = track; };
  L.update = (dt, speaking, t, still = false) => {
    const t0 = performance.now(), P = LIFE_MODES[L.mode];
    const on = speaking && L.track && L.mode !== 'off';
    // finito il parlato l'orologio della vita continua durante la dissolvenza: blink e cenni in corso si concludono
    // (prima il blink restava congelato a metà e si riapriva di scatto)
    if (speaking) L.lastT = t; else if (L.gate > 0 && !still) L.lastT += dt;
    if (still) { L.gate = on ? 1 : 0; for (const k in L.amp) L.amp[k] = P[k]; }
    else {
      L.gate = on ? Math.min(1, L.gate + dt / 0.15) : Math.max(0, L.gate - dt / 0.25);
      const s = Math.min(1, dt * 4);
      for (const k in L.amp) { L.amp[k] += (P[k] - L.amp[k]) * s; if (Math.abs(P[k] - L.amp[k]) < 1e-4) L.amp[k] = P[k]; }
    }
    if (L.gate <= 0) { const o = L.out; o.brow = o.nod = o.roll = o.yaw = o.pitch = o.blink = 0; L.owned = false; }
    else {
      evalLife(L.track, L.lastT, L.amp, L.mode, L.out);
      const g = sm(L.gate), o = L.out;
      o.brow *= g; o.nod *= g; o.roll *= g; o.yaw *= g; o.pitch *= g;   // il blink resta intero (è già un impulso breve)
      L.owned = on;                                                   // durante il parlato i blink li decide la timeline
    }
    L.ms = performance.now() - t0; L.msAvg += (L.ms - L.msAvg) * 0.05;
  };
  return L;
}

// ---------------------------------------------------------------- ossa: delta additivi sopra alive.js
const D2R = Math.PI / 180;
const _R = new THREE.Quaternion(), _Ri = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion(),
  _d = new THREE.Quaternion(), _e = new THREE.Euler(), _hb = new THREE.Quaternion(), _ha = new THREE.Quaternion(),
  _D = new THREE.Quaternion(), _G = new THREE.Quaternion(), _q = new THREE.Quaternion();

/** Applica cenni/inclinazioni a neck2+head e lo spostamento dello sguardo agli occhi, come delta sopra la rotazione corrente
 *  (quella appena scritta da alive.js). Gli occhi compensano il cenno (riflesso vestibolo-oculare): restano sull'utente,
 *  quindi nessuna doppia animazione testa+occhi; lo sguardo si sposta solo quando lo decide la timeline.
 *  undo() a inizio fotogramma riporta le ossa com'erano: nessun accumulo anche quando alive è fermo ("Sguardo on/off"). */
export function createLifeRig(scene) {
  const get = (n) => scene.getObjectByName(n);
  const neck = get('neck2'), head = get('head'), eyes = [get('l_eye'), get('r_eye')].filter(Boolean);
  if (!head) return { undo() {}, apply() {}, ok: false };
  const touched = [neck, head, ...eyes].filter(Boolean);
  const saved = touched.map(() => new THREE.Quaternion());
  let applied = false;
  function addWorld(b, qLyra) {       // b.world = (R·q·R⁻¹) · b.world
    b.getWorldQuaternion(_qw); b.parent.getWorldQuaternion(_qp);
    _q.copy(_R).multiply(qLyra).multiply(_Ri).multiply(_qw);
    b.quaternion.copy(_qp.invert().multiply(_q));
    b.updateMatrixWorld(true);
  }
  return {
    ok: true,
    undo() { if (!applied) return; for (let i = touched.length - 1; i >= 0; i--) touched[i].quaternion.copy(saved[i]); touched[0].updateMatrixWorld(true); applied = false; },
    apply(o) {
      if (!o.nod && !o.roll && !o.yaw && !o.pitch) return;
      touched.forEach((b, i) => saved[i].copy(b.quaternion)); applied = true;
      scene.getWorldQuaternion(_R); _Ri.copy(_R).invert();
      head.getWorldQuaternion(_hb);
      // cenno: +X = testa in giù (Lyra guarda +Z); inclinazione laterale su Z. Collo 35 %, testa 65 %
      if (neck) { _d.setFromEuler(_e.set(o.nod * 0.35 * D2R, 0, o.roll * 0.35 * D2R)); addWorld(neck, _d); }
      _d.setFromEuler(_e.set(o.nod * (neck ? 0.65 : 1) * D2R, 0, o.roll * (neck ? 0.65 : 1) * D2R)); addWorld(head, _d);
      head.getWorldQuaternion(_ha);
      _D.copy(_ha).multiply(_hb.invert());                         // delta mondo realmente subito dalla testa
      _G.setFromEuler(_e.set(-o.pitch * D2R, o.yaw * D2R, 0, 'YXZ'));
      _G.premultiply(_R).multiply(_Ri);                           // sguardo nello spazio di Lyra → mondo
      _G.multiply(_D.invert());                                   // G · D⁻¹: annulla il cenno, aggiunge lo sguardo
      for (const e of eyes) {
        e.getWorldQuaternion(_qw); e.parent.getWorldQuaternion(_qp);
        _q.copy(_G).multiply(_qw); e.quaternion.copy(_qp.invert().multiply(_q)); e.updateMatrixWorld(true);
      }
    },
  };
}
