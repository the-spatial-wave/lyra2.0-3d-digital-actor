// L8 — Scheda di produzione (P1, 18/12): battute + gesto agganciato a una parola → scena a tracce del lettore.
// Modulo PURO (nessun DOM, nessun three): lo usano il pannello (browser), il server di sviluppo (/__scheda) e la riga di
// comando (scripts/compila-scheda.mjs). I secondi NON si scrivono a mano: vengono dalla timeline di Sara (attacco di ogni
// parola in `words`, fine dall'ultimo fonema non muto prima della parola successiva). Istante scena = inizio_parlato +
// istante audio. Regole di aggancio e moduli dei gesti: public/scene/gesti_moduli_v36b.json (calibrati sulla R2 v6).

const r2 = (x) => Math.round(x * 100) / 100;      // ancore al centesimo (come i file di scena scritti a mano)
const r3 = (x) => Math.round(x * 1000) / 1000;
/** Timeline della voce di una scheda: 'scene:<nome>' = voce di Sara (public/l7a/scene), 'importati:<nome>' = registrazione
 *  caricata nel copione (public/l7a/importati, fuori dal repository pubblico). */
export const voceDir = (clip) => (String(clip || '').startsWith('importati:') ? 'importati' : 'scene');
export const voceNome = (clip) => String(clip || '').replace(/^(scene|importati):/, '');
export const voceTimelineUrl = (clip) => `/l7a/${voceDir(clip)}/${voceNome(clip)}.timeline.json`;
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}']/gu, '');

/** Parole della voce con attacco e fine (secondi AUDIO) e battuta di appartenenza (0-based). */
export function paroleDellaVoce(tl) {
  const W = tl?.words || [], P = (tl?.phonemes || []).filter((p) => p.ph), B = tl?.battute?.length ? tl.battute : [{ testo: tl?.text || '', inizio: 0, durata: 1e9 }];
  return W.map((w, i) => {
    const nx = i + 1 < W.length ? W[i + 1].t : 1e9;
    let fine = w.t;
    for (const p of P) if (p.t >= w.t - 1e-4 && p.t < nx) fine = Math.max(fine, p.t + p.d);
    let b = B.findIndex((x) => w.t >= x.inizio - 1e-3 && w.t < x.inizio + x.durata + 1e-3); if (b < 0) b = B.length - 1;
    return { w: w.w, n: norm(w.w), t0: w.t, t1: fine, b };
  });
}

/** Parola della battuta (indice 0-based) per testo e occorrenza (1-based). */
function trova(parole, b, parola, occ = 1) {
  const n = norm(parola), hit = parole.filter((p) => p.b === b && p.n === n);
  return hit[(occ || 1) - 1] || null;
}

/** Compila: { scena, avvisi[], agganci[] }. `scheda` e `moduli` come in public/scene/schede/*.scheda.json e gesti_moduli_v36b.json. */
export function compila(scheda, tl, moduli) {
  const avvisi = [], agganci = [], R = moduli.regole, T0 = scheda.inizio_parlato ?? 1.4;
  const parole = paroleDellaVoce(tl);
  if (!parole.length) throw new Error('timeline della voce senza parole');
  const S = (x) => T0 + x;   // audio → scena
  // la voce corrisponde alla scheda? (stesse battute, stesso testo: altrimenti va rigenerata)
  const tb = tl.battute || [];
  const imp = tl.sorgente === 'importata', rig = imp ? 'ricarica la registrazione da «+ Nuovo copione»' : 'rigenera la voce di Sara';
  if (tb.length !== scheda.battute.length) avvisi.push(`⚠ la voce ha ${tb.length} battute, la scheda ${scheda.battute.length}: ${rig}`);
  else scheda.battute.forEach((b, i) => { if (norm(b.testo.replace(/\s+/g, '')) !== norm(tb[i].testo.replace(/\s+/g, ''))) avvisi.push(`⚠ battuta ${i + 1}: il testo della scheda è diverso da quello della voce («${tb[i].testo}»): ${rig}`); });

  const tracce = { parlato: [], camera: [], corpo: [], espressioni: [], testa: [], occhi: [] };
  const voceFine = S(parole[parole.length - 1].t1), primaParola = r2(S(parole[0].t0));
  const ancora = (a) => {   // {battuta (1-based), parola, occorrenza, dt} → istante scena; senza parola: t assoluto
    if (!a.parola) return a.t ?? 0;
    const p = trova(parole, (a.battuta || 1) - 1, a.parola, a.occorrenza);
    if (!p) { avvisi.push(`⚠ parola «${a.parola}» non trovata nella battuta ${a.battuta || 1}`); return null; }
    return r3(r2(S(p.t0)) + (a.dt || 0));
  };
  const strip = (o) => { const { rif, dt, battuta, parola, occorrenza, ...rest } = o; return rest; };

  // parlato
  tracce.parlato.push({ t: T0, clip: scheda.voce.clip, nota: imp ? `registrazione caricata della scheda «${scheda.id}» (pause registrate, parole dalla trascrizione C1, fonemi stimati)` : `voce di Sara della scheda «${scheda.id}» (Kokoro if_sara, tempi del motore + correzioni misurate)` });

  // apertura (sguardo in camera con saccade, testa che segue) e posa di partenza
  const apr = moduli.apertura, rifA = { inizio: 0, prima_parola: primaParola };
  for (const k of ['occhi', 'testa']) for (const a of apr[k]) tracce[k].push({ t: r3(rifA[a.rif] + a.dt), ...strip(a) });
  tracce.corpo.push({ t: 0, dur: 0, posa: scheda.posa || R.posa_base, nota: 'posa di partenza (scheda)' });
  tracce.espressioni.push({ t: 0, dur: 0, ricetta: 'riposo', nota: 'volto a riposo; la bocca durante le battute è del lip-sync' });

  // camera: azioni della scheda, con ancora a una parola se indicata
  for (const c of scheda.camera || [{ t: 0, dur: 0, az: 0, dist: 1.25, h: 1.66, look: 1.45, fov: 40 }]) {
    const t = ancora(c); if (t != null) tracce.camera.push({ t, ...strip(c) });
  }

  // finale (sorriso a voce finita)
  let fin = null;
  if (scheda.finale !== null) {
    const F = moduli.finale, preset = scheda.finale || F.preset;
    fin = { t: r2(voceFine + F.dt), dur: F.dur, ease: F.ease, preset, k: F.k, nota: 'finale a voce finita (fine dell’ultima parola)' };
  }

  // gesti agganciati alle parole + accenti
  scheda.battute.forEach((b, i) => {
    for (const ac of b.accenti || []) {
      const m = moduli.accenti[ac.tipo]; if (!m) { avvisi.push(`⚠ accento sconosciuto: ${ac.tipo}`); continue; }
      const p = trova(parole, i, ac.parola, ac.occorrenza); if (!p) { avvisi.push(`⚠ battuta ${i + 1}: parola «${ac.parola}» non trovata (accento ${ac.tipo})`); continue; }
      const { traccia, etichetta, dt, ...az } = m;
      tracce[traccia].push({ t: r3(r2(S(p.t0)) + dt), ...az, nota: `${etichetta} su «${p.w}» (battuta ${i + 1})` });
    }
    if (!b.gesto) return;
    const G = moduli.gesti[b.gesto]; if (!G) { avvisi.push(`⚠ battuta ${i + 1}: gesto sconosciuto «${b.gesto}»`); return; }
    const p = trova(parole, i, b.parola, b.occorrenza);
    if (!p) { avvisi.push(`⚠ battuta ${i + 1}: parola d'aggancio «${b.parola}» non trovata`); return; }
    const pr = b.rilascio_parola ? trova(parole, i, b.rilascio_parola, b.rilascio_occorrenza) : p;
    if (b.rilascio_parola && !pr) avvisi.push(`⚠ battuta ${i + 1}: parola di rilascio «${b.rilascio_parola}» non trovata: rilascio sulla parola d'aggancio`);
    // P2 (19/12): regolazioni fini della scheda, ±0,1 s dal pannello. gesto_dt sposta tutta l'entrata (mano in posa),
    // rilascio_dt il rilascio; volto, testa e occhi seguono tramite le ancore A/arrivo/R/fine. L'attacco della parola
    // (ancora «parola») non si sposta. Assenti = 0 → stessa scena di prima (R2 v6 e v2 approvata invariate).
    const gd = +(b.gesto_dt || 0), rd = +(b.rilascio_dt || 0);
    const at = r2(S(p.t0)), A = r2(at + R.arrivo_dopo_attacco - G.entrata.dur + gd), arrivo = r2(A + G.entrata.dur);
    let Rr = r2(S((pr || p).t1) - R.rilascio_prima_fine_parola + rd);
    if (Rr < arrivo + R.tenuta_minima) { Rr = r2(arrivo + R.tenuta_minima); avvisi.push(`💡 battuta ${i + 1}: parola breve, tenuta allungata al minimo (${R.tenuta_minima} s): rilascio a ${Rr.toFixed(2)} s`); }
    const fine = r2(Rr + G.rilascio.dur), rif = { A, arrivo, R: Rr, fine, parola: at };
    const fmt = (x) => (x > 0 ? '+' : '') + x.toFixed(2).replace('.', ',') + ' s';
    const tag = `${G.etichetta} → «${p.w}» (battuta ${i + 1})${gd ? ` · mano ${fmt(gd)}` : ''}${rd ? ` · rilascio ${fmt(rd)}` : ''}`;
    const prev = tracce.corpo.filter((x) => x.gesto).at(-1);
    if (prev && A < prev.t + (prev.dur || 0) - 1e-3) avvisi.push(`⚠ battuta ${i + 1}: ${G.etichetta} parte a ${A.toFixed(2)} s, prima che finisca il gesto precedente (${(prev.t + prev.dur).toFixed(2)} s)`);
    if (A < 0.2) avvisi.push(`⚠ battuta ${i + 1}: ${G.etichetta} dovrebbe partire a ${A.toFixed(2)} s: aumenta inizio_parlato`);
    tracce.corpo.push({ t: A, dur: G.entrata.dur, gesto: G.entrata.gesto, nota: `${tag}: la mano arriva a ${arrivo.toFixed(2)} s (attacco della parola ${at.toFixed(2)} + ${R.arrivo_dopo_attacco})` });
    tracce.corpo.push({ t: Rr, dur: G.rilascio.dur, gesto: G.rilascio.gesto, nota: `${tag}: rilascio a fine «${(pr || p).w}» (${r2(S((pr || p).t1)).toFixed(2)} − ${R.rilascio_prima_fine_parola}), rientro in posa` });
    // volto: dal modulo, oppure scelto nella scheda; nel parlato niente preset con morph della bocca
    const esp = b.espressione || 'gesto';
    if (esp !== 'neutra') {
      let preset = esp === 'gesto' ? G.volto.preset : esp, k = b.espressione_k ?? (esp === 'gesto' ? G.volto.k : 1);
      const tv = r3(rif[G.volto.rif] + G.volto.dt);
      const parla = tv < voceFine && tv + G.volto.dur > S(parole[0].t0);
      if (parla && R.preset_con_bocca.includes(preset)) {
        if (esp === 'gesto' && G.volto_parlato) { avvisi.push(`💡 battuta ${i + 1}: ${preset.replace('LYRA_', '')} muove la bocca: nel parlato uso ${G.volto_parlato.preset.replace('LYRA_', '')} ${G.volto_parlato.k}`); ({ preset, k } = G.volto_parlato); }
        else avvisi.push(`⚠ battuta ${i + 1}: ${preset} ha morph della bocca e cade durante la voce (la bocca resta al lip-sync)`);
      }
      tracce.espressioni.push({ t: tv, dur: G.volto.dur, ease: G.volto.ease, preset, k, nota: `volto di ${tag}` });
      const vf = G.volto_fine, tf = r3(rif[vf.rif] + vf.dt);
      if (fin && fin.t < tf + vf.dur) avvisi.push(`💡 battuta ${i + 1}: il volto non torna a riposo, il sorriso finale (${fin.t.toFixed(2)} s) lo sostituisce`);
      else tracce.espressioni.push({ t: tf, dur: vf.dur, ease: vf.ease, ricetta: 'riposo', nota: `volto a riposo dopo ${tag}` });
    }
    for (const k of ['testa', 'occhi']) for (const a of G[k]) tracce[k].push({ t: r3(rif[a.rif] + a.dt), ...strip(a), nota: `${tag}${a.nota ? ': ' + a.nota : ''}` });
    agganci.push({ battuta: i + 1, gesto: b.gesto, parola: p.w, attacco: at, entrata: A, arrivo, rilascio: Rr, fine, ...(gd ? { gesto_dt: gd } : {}), ...(rd ? { rilascio_dt: rd } : {}) });
  });
  if (fin) tracce.espressioni.push(fin);

  for (const tr of Object.values(tracce)) tr.sort((a, b) => a.t - b.t);
  const last = Math.max(voceFine, ...tracce.corpo.map((a) => a.t + (a.dur || 0)), fin ? fin.t + fin.dur : 0);
  const durata = r2(last + (fin ? moduli.finale.coda : 1.0));
  const rip = scheda.ripresa || {};
  const scena = {
    nome: scheda.nome || `Scheda ${scheda.id}`,
    versione: 1,
    riferimento: `compilata dalla scheda «${scheda.id}» con ${moduli.nome} (v${moduli.versione}); voce ${scheda.voce.clip}`,
    durata, formato: rip.formato || '9:16', modello: rip.modello || 'v36', capelli: rip.capelli || 'v52',
    acconciatura: rip.acconciatura || 'v1_ok_rifinito', luce: rip.luce || 'v41',
    voce: { bocca: scheda.voce.bocca || 'M', vita: scheda.voce.vita || 'sobria' },
    confronto: null, uscita: 'ultima',
    nota: `Tempi dalla timeline di Sara con il parlato che parte a ${T0} s (istante scena = ${T0} + istante audio). Regole: mano in posa ${R.arrivo_dopo_attacco} s dopo l'attacco della parola, rilascio ${R.rilascio_prima_fine_parola} s prima della fine della parola, tenuta minima ${R.tenuta_minima} s. Testa: annuisce + = mento giù, gira + = verso la destra di Lyra, incl + = verso la spalla sinistra. Occhi: oriz + = verso la destra di Lyra, vert + = su.`,
    scheda,
    compilazione: { agganci, avvisi, regole: R },
    tracce,
  };
  return { scena, avvisi, agganci };
}

// ---------- Volto (19/12 sera): chiavi di microespressione dentro la scheda ----------
// Le chiavi della traccia Volto (Sala di ripresa) stanno in scheda.volto = { chiavi, firma }. compila() non le tocca: le
// riaggancia conVolto() dopo, IDENTICHE (stessi istanti di scena, intensità, pesi, durate), così spostare un gesto non
// sposta il sopracciglio. La firma è l'impronta della voce su cui le chiavi sono state posate (clip, inizio del parlato,
// ogni parola con il suo istante): se cambia, le chiavi restano ma arriva l'avviso di rivederne la posizione.
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
export function firmaVoce(scheda, tl) {
  const W = (tl?.words || []).map((w) => `${norm(w.w)}@${(+w.t).toFixed(3)}`).join(' ');
  return { clip: scheda?.voce?.clip || '', inizio_parlato: scheda?.inizio_parlato ?? 1.4, parole: tl?.words?.length || 0, impronta: hash(W) };
}
export const stessaFirma = (a, b) => !!a && !!b && a.clip === b.clip && a.inizio_parlato === b.inizio_parlato && a.parole === b.parole && a.impronta === b.impronta;

/** Aggiunge alla scena compilata le chiavi del volto della sua scheda (copia esatta). Restituisce gli avvisi. */
export function conVolto(scena, tl) {
  const v = scena.scheda?.volto, ch = v?.chiavi || [], avvisi = [];
  if (!ch.length) { delete scena.tracce.volto_chiavi; return avvisi; }
  scena.tracce.volto_chiavi = JSON.parse(JSON.stringify(ch)).sort((a, b) => a.t - b.t);
  const ora = firmaVoce(scena.scheda, tl);
  if (!stessaFirma(v.firma, ora)) avvisi.push(`⚠ la voce è cambiata (testo, tempi delle parole o inizio del parlato) da quando hai posato ${ch.length === 1 ? 'la chiave' : `le ${ch.length} chiavi`} del volto: rivedi la posizione sulla timeline e salva di nuovo dal Volto`);
  const fuori = ch.filter((c) => c.t >= scena.durata);
  if (fuori.length) avvisi.push(`⚠ ${fuori.length} chiave/i del volto oltre la fine della scena (${scena.durata} s)`);
  return avvisi;
}
