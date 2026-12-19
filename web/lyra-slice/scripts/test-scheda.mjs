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

// 3) P2 (19/12): la ripresa v2 APPROVATA (gesto su «prova», voce vera di Sara) si ricompila identica
const tlv = J('l7a/scene/prova_propongo.timeline.json'), v2 = J('scene/prova_propongo_scheda_v2.json');
const rv2 = compila(v2.scheda, tlv, moduli);
ok(uguali(v2.tracce, rv2.scena.tracce) && uguali(rv2.scena.tracce, v2.tracce), 'ripresa prova_propongo_scheda_v2 (approvata) ricompilata identica');
const z = structuredClone(v2.scheda); Object.assign(z.battute[0], { gesto_dt: 0, rilascio_dt: 0 });
ok(JSON.stringify(compila(z, tlv, moduli).scena.tracce) === JSON.stringify(rv2.scena.tracce), 'gesto_dt = rilascio_dt = 0 → scena identica');

// 4) P2: ±0,1 s sposta solo il gesto (corpo + volto/testa/occhi agganciati), non la voce né la camera
const sposta = (patch) => { const s = structuredClone(v2.scheda); Object.assign(s.battute[0], patch); return compila(s, tlv, moduli); };
const base = rv2.agganci[0], pg = sposta({ gesto_dt: -0.1 }), pr = sposta({ rilascio_dt: 0.1 });
const d = (x, y) => Math.round((x - y) * 100) / 100;
ok(d(pg.agganci[0].entrata, base.entrata) === -0.1 && d(pg.agganci[0].arrivo, base.arrivo) === -0.1 && pg.agganci[0].rilascio === base.rilascio,
  `mano −0,1 s: entrata ${base.entrata} → ${pg.agganci[0].entrata}, arrivo ${base.arrivo} → ${pg.agganci[0].arrivo}, rilascio invariato`);
ok(d(pr.agganci[0].rilascio, base.rilascio) === 0.1 && pr.agganci[0].arrivo === base.arrivo,
  `rilascio +0,1 s: ${base.rilascio} → ${pr.agganci[0].rilascio}, arrivo invariato`);
for (const [nome, r] of [['mano −0,1', pg], ['rilascio +0,1', pr]])
  ok(['parlato', 'camera'].every((k) => JSON.stringify(r.scena.tracce[k]) === JSON.stringify(rv2.scena.tracce[k])), `${nome}: voce e camera identiche`);
const occhiG = (r) => r.scena.tracce.testa.filter((x) => x.nota?.includes('Ti propongo')).map((x) => x.t);
ok(occhiG(pg).length > 0 && occhiG(pg).some((t, i) => d(t, occhiG(rv2)[i]) === -0.1) && occhiG(pg).every((t, i) => d(t, occhiG(rv2)[i]) === -0.1 || d(t, occhiG(rv2)[i]) === 0), 'la testa del gesto segue la mano (ancora A) e resta sul rilascio (ancora R)');
const corta = sposta({ rilascio_dt: -1 });
ok(corta.avvisi.some((x) => x.includes('tenuta')) && d(corta.agganci[0].rilascio, corta.agganci[0].arrivo) === 0.3, 'rilascio troppo anticipato → tenuta minima 0,30 s con avviso');
// 5) P2: espressione per battuta (solo con un gesto) e salvataggio con le regolazioni
const espr = (e) => sposta({ espressione: e }).scena.tracce.espressioni.filter((x) => x.nota?.startsWith('volto di'));
const sc = espr('LYRA_v36b_sopracciglio'), vg = rv2.scena.tracce.espressioni.filter((x) => x.nota?.startsWith('volto di'));
ok(sc.length === 1 && sc[0].preset === 'LYRA_v36b_sopracciglio' && sc[0].t === vg[0].t && sc[0].dur === vg[0].dur, `espressione scelta (Sopracciglio) con i tempi del gesto: ${sc[0]?.t} s`);
ok(espr('neutra').length === 0, 'espressione «neutra» → nessun volto per il gesto');
ok(sposta({ espressione: 'LYRA_Signature_Smile_70' }).avvisi.some((x) => x.startsWith('⚠') && x.includes('bocca')), 'preset con bocca durante la voce → avviso ⚠');
const salvata = sposta({ gesto_dt: 0.1, rilascio_dt: -0.1 }).scena, riap = compila(salvata.scheda, tlv, moduli).scena;
ok(salvata.scheda.battute[0].gesto_dt === 0.1 && JSON.stringify(riap.tracce) === JSON.stringify(salvata.tracce), 'la ripresa salvata conserva le regolazioni e si ricompila identica');
process.exit(ko ? 1 : 0);
