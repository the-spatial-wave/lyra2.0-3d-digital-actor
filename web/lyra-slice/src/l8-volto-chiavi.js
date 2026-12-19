// L8 (19/12, SPERIMENTALE): chiavi di microespressione sopra la recitazione di base di una scena. Modulo puro (niente THREE, niente DOM):
// lo usano il lettore nella pagina e i test (scripts/test-volto.mjs).
//
// Traccia facoltativa della scena: tracce.volto_chiavi = [{ t, entrata, tenuta, uscita, k, pesi: { morph: delta }, controlli, nota }]
//   t        = inizio del movimento (s, tempo della scena)
//   entrata  = salita morbida fino al massimo (s), tenuta = massimo (s), uscita = rientro morbido alla recitazione di base (s)
//   k        = intensità (moltiplica tutti i pesi), pesi = scarti AGGIUNTI ai pesi finali del volto (anche negativi)
//   controlli = valori dei cursori della Sala di ripresa (solo per rimetterli in pagina; la verità sono i pesi)
// Ogni chiave torna da sola alla recitazione di base: fuori dal suo inviluppo non cambia nulla. Chiavi sovrapposte si sommano.
// Bocca: durante la voce (fonemi della timeline di Sara, in tempo della scena) gli scarti della bocca si azzerano: comanda il
// lip-sync; nelle pause tornano interi. Il calcolo dipende solo dal tempo della scena: anteprima ferma, riproduzione ed export
// danno lo stesso volto. Una scena senza la traccia dà esattamente i pesi di prima.

const ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const isMouth = (k) => k.startsWith('mouth') || k.startsWith('jaw') || k === 'cheekPuff' || k === 'tongueOut' || k === 'LYRA_Signature_Smile_Corrective';
export const DEF = { entrata: 0.2, tenuta: 0.4, uscita: 0.5, k: 1 };

/** Inviluppo 0–1 di una chiave all'istante x. */
export function inviluppo(c, x) {
  const a = c.entrata ?? DEF.entrata, h = c.tenuta ?? DEF.tenuta, u = c.uscita ?? DEF.uscita, d = x - c.t;
  if (d < 0 || d > a + h + u) return 0;
  if (d < a) return a > 0 ? ss(d / a) : 1;
  if (d <= a + h) return 1;
  return u > 0 ? 1 - ss((d - a - h) / u) : 0;
}
/** Fine dell'effetto di una chiave (s). */
export const fine = (c) => c.t + (c.entrata ?? DEF.entrata) + (c.tenuta ?? DEF.tenuta) + (c.uscita ?? DEF.uscita);

/** Intervalli di voce in tempo della scena (i fonemi vuoti sono le pause di regia inserite nel WAV): fonemi uniti se il silenzio fra due fonemi è più corto di "unisci" (s). */
export function intervalliVoce(timeline, tParlato = 0, unisci = 0.15) {
  const ph = (timeline?.phonemes || []).filter((p) => p.ph).map((p) => [tParlato + p.t, tParlato + p.t + (p.d || 0)]).sort((a, b) => a[0] - b[0]), out = [];
  for (const [a, b] of ph) { const l = out[out.length - 1]; if (l && a - l[1] < unisci) l[1] = Math.max(l[1], b); else out.push([a, b]); }
  return out;
}
/** Quanto la voce comanda la bocca all'istante x (0 = pausa, 1 = parola), con rampe di "rampa" secondi ai bordi. */
export function voce(iv, x, rampa = 0.1) {
  let v = 0;
  for (const [a, b] of iv || []) {
    if (x < a - rampa || x > b + rampa) continue;
    v = Math.max(v, x < a ? 1 - (a - x) / rampa : x > b ? 1 - (x - b) / rampa : 1);
  }
  return Math.min(1, Math.max(0, v));
}

/** Scarti all'istante x (somma delle chiavi attive; bocca ridotta durante la voce). */
export function scartiAt(chiavi, x, iv, bozza) {
  const out = {}, vb = voce(iv, x);
  const add = (pesi, f) => { for (const [n, d] of Object.entries(pesi || {})) { const v = d * f * (isMouth(n) ? 1 - vb : 1); if (v) out[n] = (out[n] || 0) + v; } };
  for (const c of chiavi || []) { const e = inviluppo(c, x); if (e > 0) add(c.pesi, e * (c.k ?? 1)); }
  if (bozza) add(bozza, 1);
  return out;
}
/** Applica gli scarti ai pesi finali del volto (in place), limitati a 0–1. Senza scarti non tocca nulla. */
export function applica(w, scarti) {
  for (const [n, d] of Object.entries(scarti)) w[n] = Math.min(1, Math.max(0, (w[n] || 0) + d));
  return w;
}

// ---------- controlli della Sala di ripresa (cursori → pesi) ----------
// Ogni controllo: [id, etichetta, morph sinistro (lato di Lyra), morph destro | null, minimo, massimo]
export const CONTROLLI = [
  ['Sopracciglia', [['browInnerUp', 'Alza al centro', 'browInnerUp', null, 0, 1], ['browOuterUp', 'Alza la coda', 'browOuterUpLeft', 'browOuterUpRight', 0, 1],
    ['browDown', 'Aggrotta', 'browDownLeft', 'browDownRight', 0, 1]]],
  ['Palpebre', [['eyeBlink', 'Chiudi', 'eyeBlinkLeft', 'eyeBlinkRight', -0.3, 1], ['eyeWide', 'Spalanca', 'eyeWideLeft', 'eyeWideRight', 0, 1],
    ['eyeSquint', 'Socchiudi', 'eyeSquintLeft', 'eyeSquintRight', 0, 1]]],
  ['Sorriso', [['sorriso', 'Intensità (ricetta Signature)', null, null, -1, 1]]],
];
/** Pesi da valori dei cursori. v[id] = numero (simmetrico) o { l, r }. sorriso = frazione della ricetta passata (Signature Smile 70). */
export function pesiDaControlli(v, ricettaSorriso = {}) {
  const p = {};
  for (const [, righe] of CONTROLLI) for (const [id, , L, R] of righe) {
    const x = v?.[id]; if (x == null) continue;
    const l = typeof x === 'object' ? +x.l || 0 : +x || 0, r = typeof x === 'object' ? +x.r || 0 : +x || 0;
    if (id === 'sorriso') { if (l) for (const [n, w] of Object.entries(ricettaSorriso)) p[n] = (p[n] || 0) + w * l; continue; }
    if (!R) { if (l) p[L] = l; continue; }
    if (l) p[L] = l; if (r) p[R] = r;
  }
  return Object.fromEntries(Object.entries(p).filter(([, x]) => Math.abs(x) > 1e-4).map(([n, x]) => [n, +x.toFixed(4)]));
}
/** Descrizione breve di una chiave (etichetta nella timeline e nell'elenco). */
export function descrivi(c) {
  const v = c.controlli || {}, parti = [];
  for (const [, righe] of CONTROLLI) for (const [id, et, , R] of righe) {
    const x = v[id]; if (x == null) continue;
    const l = typeof x === 'object' ? +x.l || 0 : +x, r = typeof x === 'object' ? +x.r || 0 : +x;
    if (!l && !r) continue;
    const lato = R && typeof x === 'object' && (!l || !r) ? (l ? ' sx' : ' dx') : '';
    parti.push(`${et.toLowerCase()}${lato} ${Math.round(100 * Math.max(Math.abs(l), Math.abs(r)) * Math.sign(l || r))}%`);
  }
  return parti.join(' · ') || Object.keys(c.pesi || {}).join(', ') || 'vuota';
}
