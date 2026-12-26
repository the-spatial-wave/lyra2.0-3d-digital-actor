// L8 (26/12/2026) — BOCCA C, scelta dell'utente sul provino «Vieni. Entra nel mio palco»: mentre Lyra parla gli angoli della bocca non cadono più.
//   1) il fonema «ɪ» (così il motore di Sara scrive molte «i») muove la bocca come una «i» (lipsync-it.js);
//   2) la discesa degli angoli che nasce dai visemi è attenuata con un morph che alza SOLO gli angoli.
// Chiusure P/B/M, contatto F/V, apertura e volto a riposo: invariati. Per rivedere il labiale di prima: ?bocca=A nell'indirizzo.
const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('bocca');
export const BOCCA = { v: q === 'A' ? 'A' : 'C' };
// mm per unità di peso, misurati sul v36 (media dei due angoli; + = in su)
const ANG = { PP: 0.61, FF: -0.61, TH: -1.10, DD: -0.85, kk: -0.24, CH: 0.12, SS: -0.73, nn: -2.93, RR: -0.98, aa: -4.64, E: -2.81, I: 1.46, O: -5.98, U: -1.22 };
const CORR = 'LYRA_Signature_Smile_Corrective', CORR_MM = 4.76;   // alza solo gli angoli: labbra al centro ferme (−0,06 mm)
const ANGOLI = { soglia: 0.4, k: 0.55, max: 0.6 };
/** Attenua la discesa degli angoli dovuta ai visemi; nullo nelle chiusure P/B/M e F/V. Da chiamare solo mentre parla, dopo tutti gli strati. */
export function correggiAngoli(w) {
  if (BOCCA.v !== 'C') return 0;
  let giu = 0; for (const k in ANG) giu -= (w['viseme_' + k] || 0) * ANG[k];
  if (giu <= 0) return 0;
  const ecc = giu * giu / (giu + ANGOLI.soglia);            // ginocchio morbido: quasi nulla sulle discese piccole
  const libera = 1 - Math.min(1, 1.15 * Math.max(w.viseme_PP || 0, w.viseme_FF || 0));
  const c = Math.min(ANGOLI.max, ANGOLI.k * ecc * libera / CORR_MM);
  if (c > 1e-4) w[CORR] = Math.min(1, (w[CORR] || 0) + c);
  return c;
}
