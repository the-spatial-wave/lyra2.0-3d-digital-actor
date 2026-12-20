// L8 — Proposta automatica dei gesti (scelta 2, 20/12): controlli senza browser.
//   node scripts/test-proponi-gesti.mjs
// Copioni SINTETICI scritti qui (tempi plausibili, nessuna registrazione dell'utente). Più un controllo sulla scheda
// pubblica visita_studio: i tempi calcolati dal proponitore coincidono con quelli di compila().
import fs from 'node:fs';
import { compila, paroleDellaVoce } from '../src/l8-scheda.js';
import { proponiGesti, applicaProposte, intervalloGesto } from '../src/l8-proponi-gesti.js';

const J = (f) => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'));
const moduli = J('scene/gesti_moduli_v36b.json'), regole = J('scene/proponi_gesti_regole.json');
let ko = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '✅ ' : '❌ ') + m); if (!c) ko++; };

/** Timeline sintetica: battute di testo, 0,32 s a parola (0,28 s di suono), pausa fra le battute. */
function sintetica(battute, { pausa = 1.0, parola = 0.32 } = {}) {
  const words = [], phonemes = [], tb = []; let t = 0;
  for (const testo of battute) {
    const ws = testo.split(/\s+/).filter(Boolean), inizio = t;
    for (const w of ws) { words.push({ w, t: +t.toFixed(3) }); phonemes.push({ ph: 'a', t: +t.toFixed(3), d: parola - 0.04 }); t += parola; }
    tb.push({ testo, inizio: +inizio.toFixed(3), durata: +(t - inizio).toFixed(3) }); t += pausa;
  }
  const tl = { words, phonemes, battute: tb, text: battute.join(' ') };
  const scheda = { id: 'prova_sintetica', inizio_parlato: 1.4, voce: { clip: 'scene:sintetica' }, battute: battute.map((testo) => ({ testo })) };
  return { tl, scheda, parole: paroleDellaVoce(tl) };
}
const proponi = (x) => proponiGesti(x.scheda, x.parole, moduli, regole);
const conAvvisi = (x, sch) => compila(sch, x.tl, moduli).avvisi.filter((a) => a.startsWith('⚠'));

// 1) parole che chiamano un gesto da sole, con punteggiatura e maiuscole
{
  const x = sintetica(['Il progetto resta sotto il tuo controllo.', 'Poi lo portiamo dal locale al Pubblico.', 'Il lavoro si divide in tre fasi semplici.']);
  const { proposte } = proponi(x);
  ok(proposte.map((p) => `${p.battuta}:${p.gesto}:${p.parola}`).join(' ') === '1:custodisci:controllo. 2:apri:Pubblico. 3:tre:tre',
    'controllo → Custodisci, pubblico → Apri, tre → Tre fasi (anche con maiuscola e punto): ' + proposte.map((p) => `${p.battuta}:${p.gesto}`).join(' '));
  const tre = proposte.find((p) => p.gesto === 'tre');
  ok(tre?.rilascio_parola === 'semplici.', `Tre fasi resta alzata fino a «semplici» (tenuta «frase»): ${tre?.rilascio_parola}`);
  const s = applicaProposte(x.scheda, proposte);
  ok(conAvvisi(x, s).length === 0, 'la scheda con le proposte si compila senza ⚠ (nessuna sovrapposizione)');
  const ag = compila(s, x.tl, moduli).agganci;
  ok(proposte.every((p) => { const a = ag.find((q) => q.battuta === p.battuta); return a && Math.abs(a.entrata - p.entrata) < 0.006 && Math.abs(a.fine - p.fine) < 0.006; }),
    'entrata e fine previste dal proponitore = quelle di compila()');
}
// 2) nessuna parola del lessico → nessuna proposta; la scheda non viene modificata
{
  const x = sintetica(['Oggi il cielo è sereno e caldo.', 'Il treno arriva alle nove.']);
  const prima = JSON.stringify(x.scheda), { proposte } = proponi(x);
  ok(proposte.length === 0, 'nessuna parola del lessico → nessuna proposta («treno» non è «tre»)');
  ok(JSON.stringify(x.scheda) === prima, 'proponiGesti non modifica la scheda');
}
// 3) i gesti già messi non si toccano e tengono il loro spazio
{
  const x = sintetica(['Ti propongo una prova.', 'Il codice resta privato e sicuro.', 'Ecco un dettaglio importante da vedere.'], { pausa: 0.2 });
  x.scheda.battute[0] = { ...x.scheda.battute[0], gesto: 'propongo', parola: 'propongo', occorrenza: 1, espressione: 'gesto' };
  const { proposte, scartate } = proponi(x);
  ok(!proposte.some((p) => p.battuta === 1), 'la battuta con un gesto già messo non riceve proposte');
  ok(!proposte.some((p) => p.battuta === 2) && scartate.some((s) => s.battuta === 2 && s.motivo.includes('già messo')),
    'una proposta troppo vicina al gesto già messo viene scartata con il motivo: ' + (scartate.find((s) => s.battuta === 2)?.motivo || '—'));
  const s = applicaProposte(x.scheda, proposte);
  ok(s.battute[0].parola === 'propongo' && conAvvisi(x, s).length === 0, 'gesto esistente intatto, compilazione senza ⚠');
}
// 4) due candidati vicini: vince il peso più alto anche se viene dopo
{
  const x = sintetica(['Forse ci serve una pausa lunga qui.', 'Ci sono due strade possibili.'], { pausa: 0.1 });
  const { proposte } = proponi(x);
  ok(proposte.length === 1 && proposte[0].gesto === 'due', 'Ci penso (peso 1) cede a Due possibilità (peso 3) quando non c’è spazio per entrambi');
}
// 5) battuta corta: indizio debole scartato, parola forte tenuta
{
  const x = sintetica(['Sicuro.', 'Lontano da qui e da tutto il resto oggi.', 'Pubblico.', 'Lontano da qui e da tutto il resto oggi.']);
  const { proposte, scartate } = proponi(x);
  ok(!proposte.some((p) => p.battuta === 1) && scartate.some((s) => s.battuta === 1 && s.motivo.includes('corta')), 'battuta di una parola con indizio debole (peso 2) → scartata');
  ok(proposte.some((p) => p.battuta === 3 && p.gesto === 'apri'), 'battuta di una parola con parola forte (peso 3) → proposta');
}
// 6) stesso gesto ripetuto a breve distanza: il secondo si scarta
{
  const x = sintetica(['Il primo punto è il controllo.', 'Poi viene di nuovo il controllo.']);
  const { proposte, scartate } = proponi(x);
  ok(proposte.length === 1 && scartate.some((s) => s.motivo.includes('stesso gesto')), 'Custodisci due volte in pochi secondi → solo la prima');
}
// 7) tempi del proponitore = tempi di compila() su una scheda pubblica con i gesti messi a mano
{
  const sch = J('scene/schede/visita_studio.scheda.json'), tl = J('l7a/scene/visita_studio.timeline.json'), P = paroleDellaVoce(tl);
  const ag = compila(sch, tl, moduli).agganci;
  const tutti = sch.battute.map((b, i) => [b, i]).filter(([b]) => b.gesto).every(([b, i]) => {
    const pw = P.filter((p) => p.b === i), p = pw.filter((q) => q.n === b.parola.toLowerCase())[(b.occorrenza || 1) - 1];
    const iv = intervalloGesto(moduli.gesti[b.gesto], moduli.regole, sch.inizio_parlato ?? 1.4, p), a = ag.find((q) => q.battuta === i + 1);
    return Math.abs(iv.entrata - a.entrata) < 0.006 && Math.abs(iv.fine - a.fine) < 0.006 || (b.gesto_dt || b.rilascio_dt);
  });
  ok(tutti, 'visita_studio: entrata e fine calcolate dal proponitore = compila() per i gesti messi a mano');
}
// 8) il lessico usa solo gesti che esistono nei moduli
ok(regole.lessico.every((v) => moduli.gesti[v.gesto]), 'ogni voce del lessico punta a un gesto dei moduli');

console.log(ko ? `❌ ${ko} di ${n} controlli falliti` : `${n}/${n} test proposta gesti superati`);
process.exit(ko ? 1 : 0);
