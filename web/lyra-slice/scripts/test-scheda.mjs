// L8 Scheda di produzione (P1) — controlli automatici del compilatore, senza browser e senza voce nuova.
//   node scripts/test-scheda.mjs
// 1) la scheda r2_presento con la voce scena02 ricostruisce la R2 v6 approvata (tutte le tracce, tempi entro 0,005 s);
// 2) spostare l'aggancio («propongo» → «prova») cambia SOLO corpo/volto/testa, non la voce; con una timeline
//    SINTETICA (tempi plausibili, non di Sara: la voce vera si genera sul PC).
import fs from 'node:fs';
import { compila } from '../src/l8-scheda.js';

const J = (f) => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'));
const moduli = J('scene/gesti_moduli_v36b.json');
let ko = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) ko++; };
const Z = ['oriz', 'vert', 'incl', 'annuisce', 'gira'];
const uguali = (A, B) => Object.keys(A).every((k) => A[k].length === B[k]?.length && A[k].every((x, i) => {
  const y = B[k][i]; return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((q) => q !== 'nota').every((q) => {
    const vx = x[q] ?? (Z.includes(q) ? 0 : undefined), vy = y[q] ?? (Z.includes(q) ? 0 : undefined);
    return typeof vx === 'number' ? Math.abs(vx - vy) <= 0.0051 : JSON.stringify(vx) === JSON.stringify(vy);
  });
}));

// 1) R2 v6
const r2 = compila(J('scene/schede/r2_presento.scheda.json'), J('l7a/scene/scena02.timeline.json'), moduli);
ok(uguali(J('scene/scena02_r2_sig_presento_v6.json').tracce, r2.scena.tracce), 'scheda r2_presento = R2 v6 su tutte le tracce');
ok(r2.scena.durata === 14.3 && r2.avvisi.length === 0, `durata ${r2.scena.durata} s, avvisi ${r2.avvisi.length}`);

// 2) battuta nuova con timeline sintetica: Oggi ti propongo una prova.
const W = [['Oggi', 0.05, 0.38], ['ti', 0.40, 0.52], ['propongo', 0.55, 1.12], ['una', 1.16, 1.33], ['prova', 1.37, 1.86]];
const tl = { battute: [{ testo: 'Oggi ti propongo una prova.', inizio: 0, durata: 2.15, pausa_dopo: 0 }],
  words: W.map(([w, t]) => ({ t, w })), phonemes: W.map(([, t0, t1]) => ({ t: t0, d: t1 - t0, ph: 'a' })) };
const scheda = J('scene/schede/prova_propongo.scheda.json');
const a = compila(scheda, tl, moduli);
const s2 = structuredClone(scheda); s2.battute[0].parola = 'prova';
const b = compila(s2, tl, moduli);
const g = (r) => r.agganci[0];
console.log('   «propongo»:', g(a), '\n   «prova»:   ', g(b));
ok(g(a).arrivo === +(1.4 + 0.55 + 0.08).toFixed(2), `mano in posa 0,08 s dopo «propongo» (${g(a).arrivo})`);
ok(g(b).arrivo === +(1.4 + 1.37 + 0.08).toFixed(2) && g(b).entrata > g(a).entrata, `spostata su «prova»: mano in posa a ${g(b).arrivo}`);
ok(JSON.stringify(a.scena.tracce.parlato) === JSON.stringify(b.scena.tracce.parlato), 'stessa voce (traccia parlato identica)');
ok(a.scena.tracce.espressioni.every((x) => x.preset !== 'LYRA_v36b_accenno_sorriso'), 'nel parlato niente accenno di sorriso (bocca al lip-sync): sguardo caldo 0,7');
ok(b.avvisi.some((x) => x.includes('sorriso finale')), 'su «prova» il rilascio cade a fine voce: il sorriso finale sostituisce il ritorno a riposo');
const bad = compila({ ...scheda, battute: [{ ...scheda.battute[0], testo: 'Oggi ti propongo un viaggio.' }] }, tl, moduli);
ok(bad.avvisi.some((x) => x.includes('rigenera la voce')), 'testo cambiato → avviso «rigenera la voce»');
const miss = compila({ ...scheda, battute: [{ ...scheda.battute[0], parola: 'viaggio' }] }, tl, moduli);
ok(miss.avvisi.some((x) => x.includes('non trovata')) && miss.agganci.length === 0, 'parola assente → avviso, nessun gesto');
process.exit(ko ? 1 : 0);
