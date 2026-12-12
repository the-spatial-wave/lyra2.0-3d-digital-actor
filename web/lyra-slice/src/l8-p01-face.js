// L8 Performance 01 — P01-1 (SPERIMENTALE, 03/12): volto su comando per la pagina di prova v33.
// Comandi singoli, nessuna timeline: occhiolino (B6), sorriso asimmetrico (B7), inclinazione della testa (B8),
// rampe di sorriso: progressivo con denti (B2), pensierosa (B4), sorriso aperto finale (B9).
// Si scrive DOPO tutti gli altri strati del volto (espressione, Human, blink): i valori sono "massimi" sopra a ciò che c'è già,
// tranne l'occhiolino che tiene aperto l'altro occhio. L'inclinazione è un delta sulle ossa neck2/head, tolto a inizio fotogramma.
import * as THREE from 'three';

const ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };   // smoothstep
const SIDE = { l: 'Left', r: 'Right' };
const sym = (o, extra = {}) => { const r = { ...extra }; for (const [k, v] of Object.entries(o)) { r[k + 'Left'] = v; r[k + 'Right'] = v; } return r; };

// Ricette dei sorrisi (pesi ARKit del GLB). Calibrate sui fotogrammi del video 5 (2,0–3,5 s e 8,9–10 s).
export const SMILES = {
  off: {},
  // B2: sorriso con denti (variante V2 della calibrazione del 03/12; con 0,62 di mouthSmile il sorriso su questo GLB quasi non si vede)
  denti: sym({ mouthSmile: 0.85, cheekSquint: 0.45, eyeSquint: 0.3, mouthUpperUp: 0.35, mouthLowerDown: 0.35, mouthDimple: 0.25, mouthStretch: 0.15 }, { jawOpen: 0.08 }),
  // B9: sorriso aperto finale, più largo e con gli occhi più socchiusi (variante V3)
  aperto: sym({ mouthSmile: 1.0, cheekSquint: 0.55, eyeSquint: 0.35, mouthUpperUp: 0.5, mouthLowerDown: 0.5, mouthDimple: 0.3, mouthStretch: 0.25 }, { jawOpen: 0.12 }),
  // --- Raffinamento del 03/12 (SPERIMENTALI, non collegati ai pulsanti B2/B9; nessuna sostituzione automatica)
  // Misure per unità sul GLB: mouthStretch abbassa gli angoli di 5,4 mm e mouthLowerDown abbassa il labbro inferiore di 5,4 mm (scoprono
  // i denti inferiori). Sono antagonisti del sorriso: tolti. mouthUpperUp alza il centro del labbro superiore di 6,9 mm: tenuto basso.
  // C: sorriso "pulito" (senza antagonisti), mandibola rilassata
  c_pulito: sym({ mouthSmile: 1.0, cheekSquint: 0.45, eyeSquint: 0.3, mouthUpperUp: 0.25, mouthDimple: 0.2 }, { jawOpen: 0.03 }),
  // D: C + occhi e guance (palpebra superiore che scende con eyeBlink parziale, guance alte, piccolo noseSneer per il volume della guancia)
  d_occhi: sym({ mouthSmile: 1.0, cheekSquint: 0.8, eyeSquint: 0.5, eyeBlink: 0.2, noseSneer: 0.15, mouthUpperUp: 0.25, mouthDimple: 0.2 }, { jawOpen: 0.03 }),
  // E: D + labbro inferiore appena rialzato (mouthPress) se i denti inferiori si vedono ancora
  e_labbro: sym({ mouthSmile: 1.0, cheekSquint: 0.8, eyeSquint: 0.5, eyeBlink: 0.2, noseSneer: 0.15, mouthUpperUp: 0.25, mouthDimple: 0.2, mouthPress: 0.15 }, { jawOpen: 0.03 }),
  // D-denti: occhi e guance di D + denti superiori (labbro superiore più alto, mandibola appena aperta, labbro inferiore sopra i denti inferiori)
  d_denti: sym({ mouthSmile: 1.0, cheekSquint: 0.75, eyeSquint: 0.5, eyeBlink: 0.15, noseSneer: 0.15, mouthUpperUp: 0.5, mouthDimple: 0.2 }, { jawOpen: 0.05 }),
  // D-denti2: più denti superiori (sorriso aperto finale), mouthPress tiene il labbro inferiore sui denti inferiori
  d_denti2: sym({ mouthSmile: 1.0, cheekSquint: 0.75, eyeSquint: 0.5, eyeBlink: 0.15, noseSneer: 0.15, mouthUpperUp: 0.65, mouthDimple: 0.2, mouthPress: 0.1 }, { jawOpen: 0.08 }),
  // E-occhi (03/12, richiesta utente): come E ma occhi un po' più aperti (meno eyeBlink/eyeSquint), guance invariate
  e_occhi: sym({ mouthSmile: 1.0, cheekSquint: 0.75, eyeSquint: 0.3, eyeBlink: 0.06, noseSneer: 0.15, mouthUpperUp: 0.65, mouthDimple: 0.2, mouthPress: 0.1 }, { jawOpen: 0.08 }),
  // Volto "a riposo" (proposta per il neutro: palpebre un po' rilassate e accenno di sorriso a bocca chiusa, come nel video a 0,5 s)
  riposo: sym({ eyeBlink: 0.12, mouthSmile: 0.15, cheekSquint: 0.1 }),
  // B4: pensierosa (sorriso spento, labbra chiuse appena premute, sopracciglia un filo abbassate)
  pensierosa: { browDownLeft: 0.12, browDownRight: 0.12, mouthPressLeft: 0.12, mouthPressRight: 0.12, eyeSquintLeft: 0.1, eyeSquintRight: 0.1 },
};
// B7: sorriso a bocca chiusa più alto dal lato indicato (lato = occhiolino)
export function asymSmile(side, k = 1) {
  const a = SIDE[side], b = SIDE[side === 'l' ? 'r' : 'l'];
  return { ['mouthSmile' + a]: 0.75 * k, ['mouthSmile' + b]: 0.25 * k, ['cheekSquint' + a]: 0.4 * k, ['cheekSquint' + b]: 0.12 * k, ['mouthDimple' + a]: 0.25 * k };
}

export function createP01Face(scene) {
  const bone = (n) => scene.getObjectByName(n);
  const neck2 = bone('neck2'), head = bone('head');
  const P = {
    // rampa del sorriso: da (snapshot) a (target) in dur secondi
    smile: { from: {}, to: {}, t: 1, dur: 1, cur: {} , name: 'off' },
    wink: null,                    // { side, t, close, hold, open }
    tilt: { from: 0, to: 0, t: 1, dur: 1, cur: 0, applied: [] },   // gradi: + = testa verso la spalla sinistra di Lyra
    msAvg: 0,
  };
  /** Rampa verso una ricetta del sorriso (nome di SMILES o oggetto pesi). */
  P.setSmile = (target, dur = 1.2, name) => {
    P.smile.from = { ...P.smile.cur }; P.smile.to = typeof target === 'string' ? SMILES[target] : target;
    P.smile.t = 0; P.smile.dur = Math.max(0.05, dur); P.smile.name = name || (typeof target === 'string' ? target : 'personalizzato');
  };
  /** Occhiolino: chiusura 80 ms, tenuta, riapertura 120 ms (video 5: 7,42–8,04 s → tenuta ~0,38 s). */
  P.winkCmd = (side = 'l', hold = 0.38) => { P.wink = { side, t: 0, close: 0.08, hold, open: 0.12 }; };
  /** Inclinazione laterale della testa (gradi, + = verso la spalla sinistra di Lyra), con rampa lenta. */
  P.setTilt = (deg, dur = 0.8) => { P.tilt.from = P.tilt.cur; P.tilt.to = deg; P.tilt.t = 0; P.tilt.dur = Math.max(0.05, dur); };
  P.reset = () => { P.smile = { from: {}, to: {}, t: 1, dur: 1, cur: {}, name: 'off' }; P.wink = null; P.tilt.from = P.tilt.to = P.tilt.cur = 0; P.tilt.t = 1; };
  P.active = () => P.wink || Object.keys(P.smile.cur).length || Math.abs(P.tilt.cur) > 0.01;

  // --- ossa: delta locale moltiplicato a destra, tolto a inizio del fotogramma successivo
  const _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, 1);
  P.undo = () => { for (const [b, q] of P.tilt.applied) b.quaternion.multiply(_qi.copy(q).invert()); P.tilt.applied.length = 0; };
  function applyTilt(deg) {
    if (!deg || !head) return;
    for (const [b, share] of [[neck2, 0.4], [head, 0.6]]) {
      if (!b) continue;
      // asse in avanti del mondo convertito nello spazio locale dell'osso; angolo negativo = cima della testa verso +X (sinistra di Lyra)
      b.parent.updateWorldMatrix(true, false); b.getWorldQuaternion(_wq);
      const axis = FWD.clone().applyQuaternion(_wq.clone().invert());
      const d = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(-deg * share));
      b.quaternion.multiply(d); P.tilt.applied.push([b, d]); b.updateMatrixWorld(true);
    }
  }

  /** Aggiorna i tempi e applica l'inclinazione (chiamare dopo alive/idle/vita, prima della scrittura dei morph). */
  P.update = (dt) => {
    const sm = P.smile; if (sm.t < 1) {
      sm.t = Math.min(1, sm.t + dt / sm.dur); const k = ss(sm.t), keys = new Set([...Object.keys(sm.from), ...Object.keys(sm.to)]), cur = {};
      for (const n of keys) { const v = (sm.from[n] || 0) + ((sm.to[n] || 0) - (sm.from[n] || 0)) * k; if (v > 1e-4) cur[n] = v; }
      sm.cur = cur;
    }
    const tl = P.tilt; if (tl.t < 1) { tl.t = Math.min(1, tl.t + dt / tl.dur); tl.cur = tl.from + (tl.to - tl.from) * ss(tl.t); }
    applyTilt(tl.cur);
    if (P.wink) { P.wink.t += dt; const w = P.wink; if (w.t > w.close + w.hold + w.open) P.wink = null; }
  };
  /** Scrive sopra i pesi già calcolati w (massimo), poi l'occhiolino. */
  P.write = (w) => {
    const t0 = performance.now();
    for (const [n, v] of Object.entries(P.smile.cur)) w[n] = Math.max(w[n] || 0, v);
    if (P.wink) {
      const { side, t, close, hold, open } = P.wink, v = t < close ? ss(t / close) : t < close + hold ? 1 : 1 - ss((t - close - hold) / open);
      const a = SIDE[side], b = SIDE[side === 'l' ? 'r' : 'l'];
      w['eyeBlink' + a] = Math.max(w['eyeBlink' + a] || 0, v * (P.wink.amp ?? 1));   // 12/12: ampiezza dalla scena (Signature Wink 0,94)
      // l'altro occhio resta aperto anche se parte un blink, ma conserva la palpebra rilassata del sorriso in corso (se c'è)
      w['eyeBlink' + b] = Math.min(w['eyeBlink' + b] || 0, Math.max(0.12, P.smile.cur['eyeBlink' + b] || 0));
      if (P.wink.extra !== false) {   // 12/12: extra false = solo palpebra (guancia, sorriso e sopracciglio li dà il preset della scena)
      w['browDown' + a] = Math.max(w['browDown' + a] || 0, 0.15 * v);       // parametri dell'occhiolino del video 1
      w['cheekSquint' + a] = Math.max(w['cheekSquint' + a] || 0, 0.25 * v);
      w['mouthSmile' + a] = Math.max(w['mouthSmile' + a] || 0, 0.25 * v);
      }
    }
    P.msAvg = P.msAvg * 0.95 + (performance.now() - t0) * 0.05;
    return w;
  };
  /** Stato leggibile (pannello e test). */
  P.status = () => `sorriso ${P.smile.name}${P.smile.t < 1 ? ' →' : ''} · testa ${P.tilt.cur.toFixed(1)}°${P.wink ? ' · occhiolino ' + (P.wink.side === 'l' ? 'sx' : 'dx') : ''}`;
  return P;
}
