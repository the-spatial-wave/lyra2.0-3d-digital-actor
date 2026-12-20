// L8 — Proposta automatica dei gesti dal copione (scelta 2, 20/12). Funzione pura: nessun file, nessuna rete.
// Per ogni battuta SENZA gesto cerca nel lessico (public/scene/proponi_gesti_regole.json) la parola più forte, calcola
// con le stesse formule di compila() (l8-scheda.js) quando la mano entra e quando torna in Presenza B, e tiene la
// proposta solo se resta almeno `respiro_s` di quiete fra un gesto e l'altro (gesti già messi compresi). A parità di
// spazio vincono i pesi più alti, poi le battute più vicine all'inizio. Le battute con un gesto non si toccano mai;
// nessun accento. Il pannello applica le proposte come modifiche non salvate.
import { norm } from './l8-scheda.js';

const r2 = (x) => Math.round(x * 100) / 100;
const combacia = (n, voce) => (voce.endsWith('*') ? n.startsWith(voce.slice(0, -1)) : n === voce);

/** Intervallo del gesto [entrata, fine] in secondi di scena, come in compila() (senza le regolazioni ±0,1). */
export function intervalloGesto(G, R, T0, p, pr = p) {
  const at = r2(T0 + p.t0), A = r2(at + R.arrivo_dopo_attacco - G.entrata.dur), arrivo = r2(A + G.entrata.dur);
  let Rr = r2(T0 + pr.t1 - R.rilascio_prima_fine_parola);
  if (Rr < arrivo + R.tenuta_minima) Rr = r2(arrivo + R.tenuta_minima);
  return { entrata: A, arrivo, rilascio: Rr, fine: r2(Rr + G.rilascio.dur) };
}

/**
 * @param scheda   come in public/scene/schede/*.scheda.json (battute[], inizio_parlato)
 * @param parole   paroleDellaVoce(timeline): [{ w, n, t0, t1, b }]
 * @param moduli   gesti_moduli_v36b.json ({ regole, gesti })
 * @param regole   proponi_gesti_regole.json
 * @returns { proposte: [{ battuta (1-based), gesto, parola, occorrenza, rilascio_parola?, rilascio_occorrenza?, peso, entrata, fine, motivo }], scartate: [{ battuta, gesto, parola, motivo }] }
 */
export function proponiGesti(scheda, parole, moduli, regole) {
  const R = moduli.regole, T0 = scheda.inizio_parlato ?? 1.4;
  const L = (regole.lessico || []).map((v) => ({ ...v, parole: v.parole.map((x) => norm(x) + (x.endsWith('*') ? '*' : '')) }));
  const minP = regole.min_parole ?? 3, respiro = regole.respiro_s ?? 1, ripeti = regole.ripeti_dopo_s ?? 8, tmax = regole.tenuta_max_s ?? 2;
  const occDi = (pw, p) => pw.filter((q) => q.n === p.n).indexOf(p) + 1;
  const occupati = [], scartate = [];
  // gesti già nella scheda: restano come sono e occupano il loro tempo
  scheda.battute.forEach((b, i) => {
    if (!b.gesto) return;
    const G = moduli.gesti[b.gesto], pw = parole.filter((p) => p.b === i);
    const p = pw.filter((q) => q.n === norm(b.parola))[(b.occorrenza || 1) - 1];
    const pr = b.rilascio_parola ? pw.filter((q) => q.n === norm(b.rilascio_parola))[(b.rilascio_occorrenza || 1) - 1] : null;
    if (G && p) occupati.push({ battuta: i + 1, gesto: b.gesto, ...intervalloGesto(G, R, T0, p, pr || p), esistente: true });
  });
  // candidati: per ogni battuta libera la parola più forte (a parità, la prima)
  const cand = [];
  scheda.battute.forEach((b, i) => {
    if (b.gesto) return;
    const pw = parole.filter((p) => p.b === i);
    let best = null;
    for (const p of pw) for (const v of L) {
      if (!moduli.gesti[v.gesto] || !v.parole.some((x) => combacia(p.n, x))) continue;
      if (!best || v.peso > best.v.peso) best = { p, v };
      break;
    }
    if (!best) return;
    const { p, v } = best, G = moduli.gesti[v.gesto];
    if (pw.length < minP && v.peso < 3) { scartate.push({ battuta: i + 1, gesto: v.gesto, parola: p.w, motivo: `battuta corta (${pw.length} parole) e indizio debole` }); return; }
    // «tenuta: frase» (contare): la mano resta fino all'ultima parola della battuta che finisce entro tenuta_max_s dall'attacco
    let pr = p;
    if (v.tenuta === 'frase') for (const q of pw) if (q.t0 > p.t0 && q.t1 - p.t0 <= tmax) pr = q;
    const iv = intervalloGesto(G, R, T0, p, pr);
    const prop = { battuta: i + 1, gesto: v.gesto, parola: p.w, occorrenza: occDi(pw, p), peso: v.peso, ...iv,
      motivo: `«${p.w}» → ${G.etichetta} (peso ${v.peso})` };
    if (pr !== p) Object.assign(prop, { rilascio_parola: pr.w, rilascio_occorrenza: occDi(pw, pr) });
    cand.push(prop);
  });
  cand.sort((a, b) => b.peso - a.peso || a.entrata - b.entrata);
  const proposte = [];
  for (const c of cand) {
    if (c.entrata < 0.2) { scartate.push({ ...pick(c), motivo: 'partirebbe prima dell’inizio della scena' }); continue; }
    const urta = occupati.find((o) => c.entrata < o.fine + respiro && o.entrata < c.fine + respiro);
    if (urta) { scartate.push({ ...pick(c), motivo: `troppo vicino ${urta.esistente ? 'al gesto già messo' : 'alla proposta'} della battuta ${urta.battuta}` }); continue; }
    const uguale = occupati.find((o) => o.gesto === c.gesto && Math.abs(o.entrata - c.entrata) < ripeti);
    if (uguale) { scartate.push({ ...pick(c), motivo: `stesso gesto della battuta ${uguale.battuta}, a meno di ${ripeti} s` }); continue; }
    occupati.push(c); proposte.push(c);
  }
  proposte.sort((a, b) => a.battuta - b.battuta); scartate.sort((a, b) => a.battuta - b.battuta);
  return { proposte, scartate };
}
const pick = (c) => ({ battuta: c.battuta, gesto: c.gesto, parola: c.parola });

/** Applica le proposte a una copia della scheda (solo battute senza gesto; espressione «del gesto»). */
export function applicaProposte(scheda, proposte) {
  const s = structuredClone(scheda);
  for (const p of proposte) {
    const b = s.battute[p.battuta - 1]; if (!b || b.gesto) continue;
    Object.assign(b, { gesto: p.gesto, parola: p.parola, occorrenza: p.occorrenza, espressione: 'gesto' });
    if (p.rilascio_parola) Object.assign(b, { rilascio_parola: p.rilascio_parola, rilascio_occorrenza: p.rilascio_occorrenza });
  }
  return s;
}
