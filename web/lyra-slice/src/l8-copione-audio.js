// L8 — Copione da una registrazione (20/12): audio caricato → battute divise dalle pause → timeline della voce.
// Modulo PURO (nessun DOM, nessun three, nessun AudioContext): lo usano il riquadro «+ Nuovo copione» (browser), il server
// di sviluppo e scripts/test-copione-audio.mjs.
//
// Da dove viene ogni dato della timeline (stesso contratto delle voci di Sara: battute, words, phonemes):
//   • PAUSE e confini delle battute: misurati sul VOLUME della registrazione (inviluppo RMS a 100 Hz), non sulla trascrizione.
//   • PAROLE: testo e tempi dal servizio di trascrizione locale C1 (faster-whisper, word_timestamps), poi agganciati ai
//     confini misurati (prima parola = inizio della voce, ultima = fine della voce, nessuna parola dentro una pausa).
//   • FONEMI: STIMATI. La trascrizione dà solo le parole: i fonemi si ricavano dal testo con regole di pronuncia italiane
//     (g2pIt) e si distribuiscono dentro l'intervallo di ogni parola (vocali più lunghe delle consonanti). Per questo la
//     voce importata usa la bocca «Mista»: l'apertura viene dal volume vero dell'audio (istante esatto), la forma delle
//     vocali e le chiusure P/B/M, F/V dalla stima.
// L'audio non si modifica mai: correggere il testo cambia solo parole e fonemi della timeline.

export const normW = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}']/gu, '');
const r3 = (x) => Math.round(x * 1000) / 1000;
const r4 = (x) => Math.round(x * 10000) / 10000;

// ---------------------------------------------------------------- pronuncia italiana (testo → fonemi IPA della mappa it-visemi-1)
const VOC = { a: 'a', à: 'a', á: 'a', e: 'e', è: 'ɛ', é: 'e', i: 'i', ì: 'i', í: 'i', î: 'i', o: 'o', ò: 'ɔ', ó: 'o', u: 'u', ù: 'u', ú: 'u', y: 'i' };
const isV = (c) => c != null && c in VOC;
const FRONT = (c) => c != null && 'eèéiìíîy'.includes(c);
const CONS = { b: 'b', d: 'd', f: 'f', l: 'l', m: 'm', n: 'n', p: 'p', r: 'r', t: 't', v: 'v', k: 'k', w: 'w', j: 'j' };

/** Parola italiana → fonemi (simboli della mappa IPA di lipsync-it). Regole: c/g dolci e dure, ch/gh, gn, gli, sc, qu, h muta,
 *  z = ts, x = ks, i/u semivocali davanti a vocale, doppie = un solo fonema lungo ({ph, lungo:true}). Numeri e simboli: []. */
export function g2pIt(parola) {
  const s = String(parola || '').toLowerCase().replace(/[’'`]/g, '').replace(/[^a-zàáèéìíîòóùúy]/g, '');
  const out = [];
  const push = (ph, lungo = false) => { const l = out[out.length - 1]; if (l && l.ph === ph && !isV(ph[0])) { l.lungo = true; return; } out.push({ ph, lungo }); };
  for (let i = 0; i < s.length; i++) {
    const c = s[i], n = s[i + 1], n2 = s[i + 2];
    if (isV(c)) {
      // i / u semivocali: prima di un'altra vocale, se non sono l'unica vocale della sillaba (es. "piano", "uomo", "buono")
      if ((c === 'i' || c === 'u') && isV(n) && i + 1 < s.length) { push(c === 'i' ? 'j' : 'w'); continue; }
      push(VOC[c]); continue;
    }
    if (c === 'h') continue;                                                    // h muta (ho, hanno, ahi)
    if (c === 'c') {
      if (n === 'c' && FRONT(n2)) { push('tʃ', true); i++; if (s[i + 1] === 'i' && isV(s[i + 2])) i++; continue; }   // "accento", "faccia"
      if (n === 'h') { push('k'); i++; continue; }                              // ch → k
      if (FRONT(n)) { push('tʃ'); if (n === 'i' && isV(n2)) i++; continue; }    // ce, ci, cia/cio/ciu (i muta)
      push('k'); continue;
    }
    if (c === 'g') {
      if (n === 'g' && FRONT(n2)) { push('dʒ', true); i++; if (s[i + 1] === 'i' && isV(s[i + 2])) i++; continue; }   // "oggi", "maggio"
      if (n === 'h') { push('g'); i++; continue; }                              // gh → g
      if (n === 'n') { push('ɲ'); i++; continue; }                              // gn
      if (n === 'l' && n2 === 'i') { push('ʎ'); i += 1; if (isV(s[i + 2])) i++; continue; }   // gli (+ vocale: i muta)
      if (FRONT(n)) { push('dʒ'); if (n === 'i' && isV(n2)) i++; continue; }    // ge, gi, gia/gio/giu
      push('g'); continue;
    }
    if (c === 's' && n === 'c' && FRONT(n2)) { push('ʃ'); i++; if (n2 === 'i' && isV(s[i + 2])) i++; continue; }   // sce, sci, scia
    if (c === 'q') { push('k'); if (n === 'u') { push('w'); i++; } continue; }  // qu → kw
    if (c === 'z') { push('ts'); continue; }
    if (c === 'x') { push('k'); push('s'); continue; }
    if (c === 's') { push('s'); continue; }
    if (CONS[c]) { push(CONS[c]); continue; }
  }
  return out;
}

// ---------------------------------------------------------------- audio: inviluppo, voce e silenzi
/** RMS a 100 Hz (passo 10 ms, finestra 20 ms) in dB. */
export function inviluppoDb(x, sr) {
  const hop = Math.round(sr / 100), win = hop * 2, n = Math.ceil(x.length / hop), db = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0; const a = Math.max(0, i * hop - hop / 2), b = Math.min(x.length, i * hop + win - hop / 2);
    for (let k = a; k < b; k++) { s += x[k] * x[k]; c++; }
    db[i] = 10 * Math.log10(s / Math.max(1, c) + 1e-12);
  }
  return db;
}

/** Tratti di voce misurati sull'inviluppo: soglia = rumore di fondo + max(8 dB, 22% della dinamica); i buchi più corti di
 *  minPausa restano dentro il tratto (occlusive, doppie, respiri brevi), i tratti più corti di 60 ms si scartano. */
export function trattiDiVoce(db, { minPausa = 0.3 } = {}) {
  const ord = Array.from(db).sort((a, b) => a - b), q = (p) => ord[Math.min(ord.length - 1, Math.floor(ord.length * p))];
  const rumore = q(0.1), picco = q(0.97), soglia = rumore + Math.max(8, 0.22 * (picco - rumore));
  let tr = [], on = -1;
  for (let i = 0; i <= db.length; i++) {
    const v = i < db.length && db[i] > soglia;
    if (v && on < 0) on = i; else if (!v && on >= 0) { tr.push([on / 100, i / 100]); on = -1; }
  }
  const uniti = [];
  for (const t of tr) { const l = uniti[uniti.length - 1]; if (l && t[0] - l[1] < minPausa) l[1] = t[1]; else uniti.push([...t]); }
  tr = uniti.filter((t) => t[1] - t[0] >= 0.06);
  return { tratti: tr.map(([a, b]) => [r3(a), r3(b)]), rumoreDb: Math.round(rumore), sogliaDb: Math.round(soglia), piccoDb: Math.round(picco) };
}

// ---------------------------------------------------------------- trascrizione a pezzi (registrazioni lunghe)
// 28 s = una finestra del modello: con pezzi più lunghi (prova del 20/12, 87 s) la trascrizione saltava tratti di parlato.
/** Pezzi [inizio, fine] da mandare uno alla volta al servizio di ascolto (che accetta fino a 120 s): ogni taglio cade al
 *  centro di una pausa misurata, il più tardi possibile entro `max` secondi dall'inizio del pezzo (e non prima di `min`).
 *  Senza pause utili il taglio è a `max` secondi (una parola può restare spezzata: si segnala). */
export function pezziPerTrascrizione(tratti, durata, { max = 28, min = 8 } = {}) {
  const pause = [];
  for (let i = 1; i < tratti.length; i++) pause.push((tratti[i - 1][1] + tratti[i][0]) / 2);
  const out = []; let a = 0;
  while (durata - a > max) {
    const ok = pause.filter((p) => p > a + min && p <= a + max);
    const z = ok.length ? ok[ok.length - 1] : a + max;
    out.push({ inizio: r3(a), fine: r3(z), forzato: !ok.length }); a = z;
  }
  out.push({ inizio: r3(a), fine: r3(durata), forzato: false });
  return out;
}

// ---------------------------------------------------------------- frasi inventate dalla trascrizione
// Whisper in italiano, sul finire di un pezzo, a volte aggiunge didascalie dei sottotitoli che nella registrazione non ci sono.
const INVENTATE = [/^sottotitoli\b.*\b(a cura di \S+|creati da \S+|qtss[.!]?)$/i, /^a cura di qtss[.!]?$/i, /^grazie (a tutti )?per (la visione|l'?attenzione)[.!]?$/i, /^\S*amara\.org\S*$/i];
/** Toglie dalle parole C1 quelle cadute nel silenzio (centro a più di 0,35 s da ogni tratto di voce) e le didascalie note.
 *  Restituisce { parole, scartate: [testo…] }. */
export function pulisciParole(parole, tratti) {
  const fuori = (p) => { const m = (p.t0 + p.t1) / 2; return !tratti.some(([a, b]) => m >= a - 0.35 && m <= b + 0.35); };
  const scartate = [], keep = parole.map(() => true);
  // didascalie: si cerca la frase sulle parole consecutive (fino a 12) che iniziano in quel punto
  for (let i = 0; i < parole.length; i++) for (let n = Math.min(12, parole.length - i); n >= 1; n--) {   // la frase più lunga che inizia qui
    const frase = parole.slice(i, i + n).map((p) => p.w).join(' ');
    if (INVENTATE.some((re) => re.test(frase))) { for (let k = i; k < i + n; k++) keep[k] = false; break; }
  }
  parole.forEach((p, i) => { if (keep[i] && fuori(p)) keep[i] = false; if (!keep[i]) scartate.push(p.w); });
  return { parole: parole.filter((_, i) => keep[i]), scartate };
}

// ---------------------------------------------------------------- battute dalle pause
/** parole C1 [{w, t0, t1}] + tratti di voce → battute [{inizio, fine, parole:[{w, t0, t1}]}], pause misurate tra una e l'altra.
 *  Ogni parola va al tratto che contiene il suo centro (o al più vicino); i tratti senza parole (rumori, respiri) non
 *  diventano battute. Le parole vengono agganciate ai confini misurati. */
export function battuteDallePause(parole, tratti) {
  const W = parole.map((p) => ({ w: String(p.w).trim(), t0: +p.t0, t1: +p.t1 })).filter((p) => p.w && normW(p.w));
  const gruppi = tratti.map(([a, b]) => ({ inizio: a, fine: b, parole: [] }));
  for (const p of W) {
    const m = (p.t0 + p.t1) / 2;
    let best = null, bd = 1e9;
    for (const g of gruppi) { const d = m < g.inizio ? g.inizio - m : m > g.fine ? m - g.fine : 0; if (d < bd) { bd = d; best = g; } }
    if (best) best.parole.push(p);
  }
  const B = gruppi.filter((g) => g.parole.length);
  B.senzaParole = gruppi.filter((g) => !g.parole.length && g.fine - g.inizio >= 0.25).map((g) => [g.inizio, g.fine]);   // voce che la trascrizione ha saltato
  for (const b of B) {
    const P = b.parole.sort((x, y) => x.t0 - y.t0);
    P.forEach((p, i) => { p.t0 = Math.min(Math.max(p.t0, b.inizio), b.fine - 0.04); p.t1 = Math.min(Math.max(p.t1, p.t0 + 0.04), b.fine); if (i) P[i - 1].t1 = Math.min(P[i - 1].t1, p.t0); });
    P[0].t0 = b.inizio; P[P.length - 1].t1 = b.fine;                      // la voce misurata vince sui tempi della trascrizione
    for (let i = 1; i < P.length; i++) if (P[i].t0 < P[i - 1].t0 + 0.04) P[i].t0 = r3(P[i - 1].t0 + 0.04);
    for (const p of P) { p.t0 = r3(p.t0); p.t1 = r3(Math.max(p.t1, p.t0 + 0.03)); }
    b.testo = P.map((p) => p.w).join(' ');
  }
  B.forEach((b, i) => { b.pausa_dopo = i + 1 < B.length ? r3(B[i + 1].inizio - b.fine) : 0; });
  return B;
}

// ---------------------------------------------------------------- correzione del testo di una battuta
/** Nuovo testo per una battuta già allineata. Stesso numero di parole → si rinominano sul posto (tempi invariati).
 *  Numero diverso → le parole uguali (confronto normalizzato, sottosequenza comune più lunga) tengono i loro tempi, quelle
 *  nuove si distribuiscono nel tratto libero in proporzione alle lettere: { parole, riallineare: true, stimate:[indici] }. */
export function correggiBattuta(b, testo) {
  const tok = String(testo || '').split(/\s+/).filter((w) => normW(w));
  const old = b.parole;
  if (!tok.length) return { parole: old, riallineare: false, stimate: [], vuota: true };
  if (tok.length === old.length) return { parole: old.map((p, i) => ({ ...p, w: tok[i] })), riallineare: false, stimate: [] };
  const A = old.map((p) => normW(p.w)), Bn = tok.map(normW), n = A.length, m = Bn.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === Bn[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ancora = new Array(m).fill(-1);
  for (let i = 0, j = 0; i < n && j < m;) { if (A[i] === Bn[j]) { ancora[j] = i; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const P = tok.map((w, j) => (ancora[j] >= 0 ? { w, t0: old[ancora[j]].t0, t1: old[ancora[j]].t1 } : { w, t0: null, t1: null }));
  const stimate = [];
  for (let j = 0; j < m;) {
    if (P[j].t0 != null) { j++; continue; }
    let k = j; while (k < m && P[k].t0 == null) k++;
    const a = j ? P[j - 1].t1 : b.inizio, z = k < m ? P[k].t0 : b.fine;
    // il tratto libero va dalla fine della parola ancorata prima all'inizio di quella dopo; se è troppo stretto si prende
    // metà delle parole vicine (la correzione ha cambiato più di quanto i tempi possano dire: va riallineata)
    let s = a, e = z;
    if (e - s < 0.06 * (k - j)) { s = j ? (P[j - 1].t0 + P[j - 1].t1) / 2 : b.inizio; e = k < m ? (P[k].t0 + P[k].t1) / 2 : b.fine; if (j) P[j - 1].t1 = s; if (k < m) P[k].t0 = e; }
    const pesi = P.slice(j, k).map((p) => Math.max(1, normW(p.w).length)), tot = pesi.reduce((x, y) => x + y, 0);
    let t = s;
    for (let q = j; q < k; q++) { const d = (e - s) * pesi[q - j] / tot; P[q].t0 = r3(t); P[q].t1 = r3(t + d); t += d; stimate.push(q); }
    j = k;
  }
  return { parole: P, riallineare: true, stimate };
}

// ---------------------------------------------------------------- timeline della voce (contratto delle voci di Sara)
const PESO = (ph) => ('aeɛiouɔ'.includes(ph) ? 1.5 : ph === 'j' || ph === 'w' ? 0.6 : 1);

/** Fonemi stimati: per ogni parola i fonemi di g2pIt, distribuiti nel suo intervallo (vocali ×1,5, doppie ×1,6); un
 *  evento muto '' nei buchi tra le parole, così la bocca si chiude nelle pause (come nelle timeline di Sara). */
export function fonemiStimati(parole, fine) {
  const ev = [];
  parole.forEach((p, i) => {
    let F = g2pIt(p.w); if (!F.length) F = [{ ph: 'e', lungo: false }];   // numeri, sigle: bocca socchiusa (l'apertura vera è dal volume)
    const pesi = F.map((f) => PESO(f.ph) * (f.lungo ? 1.6 : 1)), tot = pesi.reduce((a, b) => a + b, 0), dur = p.t1 - p.t0;
    let t = p.t0;
    F.forEach((f, k) => { const d = dur * pesi[k] / tot; ev.push({ t: r4(t), d: r4(d), ph: f.ph }); t += d; });
    const nx = i + 1 < parole.length ? parole[i + 1].t0 : fine;
    if (nx - p.t1 > 0.01) ev.push({ t: r4(p.t1), d: r4(nx - p.t1), ph: '' });
  });
  return ev;
}

/** Timeline completa da battute allineate ({testo, inizio, fine, pausa_dopo, parole}). */
export function timelineImportata({ id, battute, durata, sampleRate, file, misure }) {
  const parole = battute.flatMap((b) => b.parole.map((p) => ({ ...p, w: p.w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '') }))).filter((p) => p.w);
  const testo = battute.map((b) => b.testo.trim()).join(' ');
  return {
    id, scheda: id, sorgente: 'importata', text: testo, copione: testo,
    voice: `registrazione caricata${file ? ` («${file}»)` : ''}`, sampleRate,
    timing_source: 'pause e confini delle battute misurati sul volume della registrazione; parole e tempi dalla trascrizione locale C1 '
      + '(faster-whisper small, word_timestamps) agganciati ai confini misurati; fonemi STIMATI dal testo (regole di pronuncia italiane) '
      + 'e distribuiti dentro ogni parola. Bocca consigliata: Mista (apertura dal volume vero).',
    battute: battute.map((b) => ({ testo: b.testo.trim(), inizio: r3(b.inizio), durata: r3(b.fine - b.inizio), pausa_dopo: r3(b.pausa_dopo || 0) })),
    words: parole.map((p) => ({ t: r4(p.t0), w: p.w })),
    phonemes: fonemiStimati(parole, durata),
    misure: { durata: r3(durata), ...(misure || {}) },
  };
}

/** Scheda di produzione per la voce importata: battute senza gesti (si agganciano in Produzione), ripresa come la Sala. */
export function schedaImportata({ id, tl, file }) {
  return {
    id, nome: `Da registrazione · ${file || id}`, sorgente: 'importata',
    nota: `Copione da una registrazione caricata (${file || 'audio'}): l'audio è il riferimento della timeline e del labiale, le pause sono quelle registrate. Gesti da agganciare alle parole in Produzione.`,
    voce: { clip: `importati:${id}`, bocca: 'M', vita: 'sobria' },
    inizio_parlato: 1.4, posa: 'G36b_presenza',
    ripresa: { modello: 'v36', capelli: 'v53', acconciatura: 'v1_ok_rifinito', luce: 'v41', formato: '9:16' },
    camera: [{ t: 0, dur: 0, az: 0, dist: 1.25, h: 1.66, look: 1.45, fov: 40, nota: 'mezzo busto, camera ferma all\'altezza degli occhi (come R2)' }],
    battute: tl.battute.map((b) => ({ testo: b.testo, pausa_dopo: b.pausa_dopo })),
    finale: 'LYRA_Signature_Smile_70',
  };
}

/** Nome del file: lettere, cifre e _ (massimo 40). */
export const slugNome = (s) => (String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'registrazione');

// ---------------------------------------------------------------- WAV PCM 16 bit
export function wavPcm16(x, sr) {
  const n = x.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  return buf;
}
