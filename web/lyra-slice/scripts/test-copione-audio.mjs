// Test del copione da registrazione (20/12): node scripts/test-copione-audio.mjs [prova.wav verita.json timeline.json]
// Senza argomenti: regole di pronuncia, battute dalle pause su un segnale sintetico, correzioni del testo, timeline.
// Con i tre file: confronta la timeline importata con la verità della registrazione di prova (fonemi di Sara) e stampa
// la precisione di attacco delle parole, delle pause e delle chiusure labiali (P/B/M).
import fs from 'node:fs';
import { pulisciParole, pezziPerTrascrizione, g2pIt, inviluppoDb, trattiDiVoce, battuteDallePause, correggiBattuta, timelineImportata, schedaImportata, wavPcm16 } from '../src/l8-copione-audio.js';
import { paroleDellaVoce, compila } from '../src/l8-scheda.js';

let ok = 0, ko = 0;
const t = (nome, cond, info = '') => { if (cond) ok++; else { ko++; console.log('❌', nome, info); } };
const ph = (w) => g2pIt(w).map((f) => f.ph + (f.lungo ? 'ː' : '')).join(' ');

// pronuncia
const casi = { oggi: 'ɔ dʒː i', ciao: 'tʃ a o', chiesa: 'k j e s a', gnomo: 'ɲ o m o', figlio: 'f i ʎ o', gli: 'ʎ i', scena: 'ʃ e n a',
  sciarpa: 'ʃ a r p a', quando: 'k w a n d o', zaino: 'ts a i n o', "c'è": 'tʃ ɛ', ghiaccio: 'g j a tʃː o', hanno: 'a nː o',
  mamma: 'm a mː a', propongo: 'p r o p o n g o', giallo: 'dʒ a lː o', perché: 'p e r k e', '2026': '' };
for (const [w, exp] of Object.entries(casi)) { const got = ph(w).replace('ɔ', 'o'); t(`g2p ${w}`, got === exp.replace('ɔ', 'o'), `→ ${ph(w)} (atteso ${exp})`); }

// segnale sintetico: 3 tratti di "voce" (rumore forte) separati da pause di 0,62 e 1,18 s su un fondo debole
const sr = 16000, seg = [[0.4, 2.8], [3.42, 5.6], [6.78, 9.1]], dur = 9.6, x = new Float32Array(Math.round(dur * sr));
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
for (let i = 0; i < x.length; i++) { const s = i / sr; const on = seg.some(([a, b]) => s >= a && s < b); x[i] = rnd() * (on ? 0.5 : 0.004); }
// un buco di 0,15 s dentro il primo tratto (doppia, occlusiva): NON deve diventare una pausa
for (let i = Math.round(1.5 * sr); i < Math.round(1.65 * sr); i++) x[i] = rnd() * 0.004;
const db = inviluppoDb(x, sr), mis = trattiDiVoce(db, { minPausa: 0.3 });
t('tre tratti di voce', mis.tratti.length === 3, JSON.stringify(mis.tratti));
mis.tratti.forEach(([a, b], i) => t(`confini tratto ${i + 1} entro 30 ms`, Math.abs(a - seg[i][0]) <= 0.03 && Math.abs(b - seg[i][1]) <= 0.03, `${a}–${b} vs ${seg[i]}`));
const parole = [['Benvenuti', 0.3, 1.0], ['nel', 1.0, 1.2], ['mio', 1.2, 1.5], ['studio.', 1.5, 2.9], ['Qui', 3.3, 3.8], ['preparo', 3.8, 4.6], ['ogni', 4.6, 5.0],
  ['scena.', 5.0, 5.7], ['Proviamo', 6.9, 7.6], ['insieme?', 7.6, 9.3]].map(([w, t0, t1]) => ({ w, t0, t1 }));
const B = battuteDallePause(parole, mis.tratti);
t('tre battute', B.length === 3, B.map((b) => b.testo).join(' | '));
t('pausa 1 ≈ 0,62 s', Math.abs(B[0].pausa_dopo - 0.62) <= 0.04, B[0].pausa_dopo);
t('pausa 2 ≈ 1,18 s', Math.abs(B[1].pausa_dopo - 1.18) <= 0.04, B[1].pausa_dopo);
t('prima parola agganciata all\'inizio della voce', B[0].parole[0].t0 === B[0].inizio);
t('voce senza parole segnalata', battuteDallePause(parole, [...mis.tratti, [9.2, 9.5]]).senzaParole.length === 1);
t('nessuna parola nella pausa', B.every((b) => b.parole.every((p) => p.t0 >= b.inizio && p.t1 <= b.fine)));

// pezzi per registrazioni lunghe: tagli al centro delle pause, ogni pezzo ≤ 90 s
const lunghi = []; for (let s = 0.5; s < 300; s += 7) lunghi.push([s, s + 5.6]);   // battute di 5,6 s con pause di 1,4 s per 300 s
const pz = pezziPerTrascrizione(lunghi, 302, { max: 90, min: 20 });
t('pezzi ≤ 90 s', pz.every((p) => p.fine - p.inizio <= 90.001), JSON.stringify(pz));
t('pezzi predefiniti ≤ 28 s', pezziPerTrascrizione(lunghi, 302).every((p) => p.fine - p.inizio <= 28.001));
t('pezzi contigui fino alla fine', pz[0].inizio === 0 && pz.every((p, i) => !i || p.inizio === pz[i - 1].fine) && pz[pz.length - 1].fine === 302);
t('tagli dentro le pause', pz.slice(0, -1).every((p) => !lunghi.some(([a, b]) => p.fine > a && p.fine < b)) && pz.every((p) => !p.forzato));
t('registrazione corta: un pezzo solo', pezziPerTrascrizione(lunghi.slice(0, 3), 25).length === 1);
const fz = pezziPerTrascrizione([[0, 200]], 200, { max: 90 });
t('nessuna pausa: taglio forzato segnalato', fz[0].forzato && fz[0].fine === 90);

// frasi inventate e parole nel silenzio
const inv = [...parole.slice(0, 4), ...'Sottotitoli e revisione a cura di QTSS.'.split(' ').map((w, k) => ({ w, t0: 2.0 + k * 0.1, t1: 2.1 + k * 0.1 })), { w: 'ciao', t0: 6.1, t1: 6.3 }];
const pul = pulisciParole(inv, mis.tratti);
t('didascalia inventata tolta', pul.parole.length === 4 && pul.scartate.includes('QTSS.'), JSON.stringify(pul));
t('parola nel silenzio tolta', pul.scartate.includes('ciao'));
t('parole vere intatte', pulisciParole(parole, mis.tratti).parole.length === parole.length);

// correzioni
const c1 = correggiBattuta(B[0], 'Benvenuti nel mio studio!');
t('stesso numero di parole: tempi invariati', !c1.riallineare && c1.parole.every((p, i) => p.t0 === B[0].parole[i].t0 && p.t1 === B[0].parole[i].t1) && c1.parole[3].w === 'studio!');
const c2 = correggiBattuta(B[1], 'Qui io preparo ogni scena.');
t('parola in più: va riallineata', c2.riallineare && c2.stimate.join() === '1' && c2.parole.length === 5, JSON.stringify(c2));
t('parole invariate: stessi tempi (tranne il bordo ceduto alla parola nuova)', c2.parole[2].t1 === B[1].parole[1].t1 && c2.parole[3].t0 === B[1].parole[2].t0 && c2.parole[4].t1 === B[1].parole[3].t1);
t('parola stimata dentro la battuta', c2.parole[1].t0 >= B[1].inizio && c2.parole[1].t1 <= B[1].fine && c2.parole[1].t0 < c2.parole[1].t1, JSON.stringify(c2.parole));
const c3 = correggiBattuta(B[2], 'Proviamo');
t('parola in meno: va riallineata', c3.riallineare && c3.parole.length === 1);

// timeline + scheda + compilazione (stesso contratto delle voci di Sara)
B[1].parole = c2.parole; B[1].testo = 'Qui io preparo ogni scena.';
const tl = timelineImportata({ id: 'audio_test_v1', battute: B, durata: dur, sampleRate: sr, file: 'test.wav' });
const pv = paroleDellaVoce(tl);
t('parole della voce = parole corrette', pv.length === 11 && pv[5].w === 'io', pv.map((p) => p.w).join(' '));
t('fine parola dai fonemi', pv.every((p) => p.t1 > p.t0));
t('battuta di ogni parola', pv.filter((p) => p.b === 1).length === 5);
t('pausa muta tra le battute', tl.phonemes.some((e) => e.ph === '' && Math.abs(e.t - B[0].fine) < 0.002 && Math.abs(e.d - B[0].pausa_dopo) < 0.002));
const sch = schedaImportata({ id: 'audio_test_v1', tl, file: 'test.wav' });
sch.battute[1].gesto = 'propongo'; sch.battute[1].parola = 'preparo'; sch.battute[1].espressione = 'gesto';
const moduli = JSON.parse(fs.readFileSync(new URL('../public/scene/gesti_moduli_v36b.json', import.meta.url)));
const { scena, avvisi, agganci } = compila(sch, tl, moduli);
t('compila senza avvisi ⚠', !avvisi.some((a) => a.includes('⚠')), avvisi.join(' | '));
t('gesto agganciato a «preparo»', agganci.length === 1 && Math.abs(agganci[0].attacco - (1.4 + pv[6].t0)) < 0.011, JSON.stringify(agganci));
t('parlato = clip importata', scena.tracce.parlato[0].clip === 'importati:audio_test_v1');
const w = new DataView(wavPcm16(new Float32Array([0, 0.5, -1]), 24000));
t('WAV PCM16', w.getUint32(24, true) === 24000 && w.getInt16(46, true) === 16383 && w.getInt16(48, true) === -32767);

console.log(`${ok}/${ok + ko} test copione da registrazione superati`);

// ---------------------------------------------------------------- precisione contro la verità (registrazione di prova)
if (process.argv[4]) {
  const ver = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), imp = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  const st = (a) => { const s = a.map(Math.abs).sort((x, y) => x - y); return `mediana ${Math.round(s[Math.floor(s.length / 2)] * 1000)} ms · massimo ${Math.round(s[s.length - 1] * 1000)} ms (${s.length})`; };
  // parole: attacco
  const vw = ver.words, iw = imp.words, dw = [];
  if (vw.length === iw.length) vw.forEach((v, i) => dw.push(iw[i].t - v.t)); else console.log(`parole: verità ${vw.length}, importate ${iw.length} (confronto per posizione non possibile)`);
  if (dw.length) console.log('attacco delle parole:', st(dw));
  // pause: fine voce di una battuta → inizio della successiva (verità = ultimo e primo fonema non muto)
  const vp = ver.phonemes.filter((p) => p.ph && p.ph.trim()), vb = ver.battute.map((b) => { const P = vp.filter((p) => p.t >= b.inizio - 1e-3 && p.t < b.inizio + b.durata + 1e-3); return [P[0].t, P[P.length - 1].t + P[P.length - 1].d]; });
  const pv2 = vb.slice(1).map((b, i) => b[0] - vb[i][1]), pi = imp.battute.slice(0, -1).map((b) => b.pausa_dopo);
  console.log('pause (verità dai fonemi di Sara):', pv2.map((x) => x.toFixed(3)).join(' · '), '| misurate:', pi.join(' · '), '| differenza:', pv2.map((x, i) => Math.round((pi[i] - x) * 1000) + ' ms').join(' · '));
  // chiusure labiali: centro di ogni p/b/m vero → la stima più vicina
  const lab = (a) => a.filter((p) => /^[pbm]/.test(p.ph)).map((p) => p.t + p.d / 2);
  const lv = lab(ver.phonemes), li = lab(imp.phonemes);
  console.log('chiusure P/B/M (centro, verità → stima più vicina):', st(lv.map((c) => li.reduce((m, x) => (Math.abs(x - c) < Math.abs(m) ? x - c : m), 9))), `· verità ${lv.length}, stimate ${li.length}`);
  // vocali: frazione del tempo in cui la stima indica una vocale mentre la verità indica la stessa classe di visema
  const VIS = { a: 'aa', e: 'E', 'ɛ': 'E', i: 'I', j: 'I', o: 'O', 'ɔ': 'O', u: 'U', w: 'U' };
  const cls = (a, t) => { const p = a.find((e) => t >= e.t && t < e.t + e.d); return p ? VIS[p.ph[0]] || (p.ph ? 'C' : '-') : '-'; };
  let tot = 0, ugu = 0; for (let s = 0; s < imp.misure.durata; s += 0.01) { const v = cls(ver.phonemes, s); if (!VIS[{ aa: 'a', E: 'e', I: 'i', O: 'o', U: 'u' }[v]] && !['aa', 'E', 'I', 'O', 'U'].includes(v)) continue; tot++; if (cls(imp.phonemes, s) === v) ugu++; }
  console.log(`vocali: stessa classe di visema nel ${Math.round(100 * ugu / tot)}% del tempo vocalico della verità`);
}
process.exit(ko ? 1 : 0);
