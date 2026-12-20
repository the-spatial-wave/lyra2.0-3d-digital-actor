// L8 — «+ Nuovo copione» › Da una registrazione (20/12). Carica audio → «Trascrivi e rileva pause» (servizio di ascolto C1,
// 5181, con i tempi delle parole) → battute modificabili divise dalle pause registrate, «Pausa 0,72 s» tra una e l'altra,
// ogni parola con il suo istante → «Apri in Produzione»: la registrazione diventa la voce della scheda (public/l7a/importati,
// fuori da Git), la scheda si apre nella tabella di Produzione dove i gesti si agganciano alle parole.
// L'audio non si tocca: si decodifica una volta nel browser (stessi campioni per trascrizione, pause, labiale e riproduzione).
// Logica pura e test: src/l8-copione-audio.js, scripts/test-copione-audio.mjs.
import { useEffect, useState } from 'react';
import { pulisciParole, pezziPerTrascrizione, inviluppoDb, trattiDiVoce, battuteDallePause, correggiBattuta, timelineImportata, schedaImportata, slugNome, wavPcm16 } from './l8-copione-audio.js';

const SR = 24000, MAX_SEC = 600;   // 10 minuti: la trascrizione va a pezzi di ≤ 28 s tagliati nelle pause
export const CA = { file: '', tipo: '', dur: 0, pcm: null, pcm16: null, stato: '', err: '', parole: null, mis: null, minPausa: 0.3, battute: null, flag: [], nome: '', aperta: '', busy: false };
const SPENTO = 'servizio di ascolto spento sul PC (porta 5181): avvialo con docs\\scripts\\L8_avvia_servizi_voce.ps1, poi premi di nuovo «Trascrivi»';
const sec = (x) => x.toFixed(2).replace('.', ',');
const ESTENSIONI = '.wav,.mp3,.m4a,.aac,.flac,.ogg,.oga,.opus,.webm,audio/*';

async function decodifica(ab, sr) {
  const ctx = new OfflineAudioContext(1, 1, sr);
  const b = await ctx.decodeAudioData(ab);
  const x = new Float32Array(b.length);
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / b.numberOfChannels; }
  return x;
}
let playCtx = null, playSrc = null;
function suona(t0, t1) {
  ferma(); if (!CA.pcm) return;
  playCtx ||= new AudioContext();
  const b = playCtx.createBuffer(1, CA.pcm.length, SR); b.copyToChannel(CA.pcm, 0);
  playSrc = playCtx.createBufferSource(); playSrc.buffer = b; playSrc.connect(playCtx.destination);
  playSrc.start(0, t0, t1 != null ? t1 - t0 : undefined);
}
function ferma() { try { playSrc?.stop(); } catch { /* già fermo */ } playSrc = null; }

function dividi() {
  CA.battute = battuteDallePause(CA.parole, trattiDiVoce(CA.mis.db, { minPausa: CA.minPausa }).tratti);
  for (const b of CA.battute) b.orig = b.parole.map((p) => ({ ...p }));   // le correzioni partono sempre da qui
  CA.flag = CA.battute.map(() => null);
}

export function CopioneDaAudio() {
  const [, force] = useState(0), up = () => force((x) => x + 1);
  const [ver, setVer] = useState(0);   // versione delle battute: rimonta le caselle quando cambia la divisione
  useEffect(() => () => ferma(), []);

  const carica = async (f) => {
    if (!f) return;
    Object.assign(CA, { file: f.name, tipo: f.type || f.name.split('.').pop(), dur: 0, pcm: null, pcm16: null, parole: null, battute: null, mis: null, err: '', aperta: '', nome: slugNome(f.name), stato: 'decodifico…' }); up();
    try {
      const ab = await f.arrayBuffer();
      const [x, x16] = await Promise.all([decodifica(ab.slice(0), SR), decodifica(ab.slice(0), 16000)]);
      CA.dur = x.length / SR;
      if (CA.dur > MAX_SEC + 0.5) throw new Error(`registrazione di ${sec(CA.dur)} s: il massimo è ${MAX_SEC / 60} minuti`);
      if (CA.dur < 0.5) throw new Error('registrazione troppo breve');
      Object.assign(CA, { pcm: x, pcm16: x16, stato: 'pronta: premi «Trascrivi e rileva pause»' });
    } catch (e) { CA.err = e.name === 'EncodingError' ? `formato non leggibile da questo browser (${CA.tipo})` : String(e.message || e); CA.stato = ''; }
    up();
  };

  const trascrivi = async () => {
    if (!CA.pcm16 || CA.busy) return;
    CA.busy = true; CA.err = ''; CA.stato = 'trascrivo (servizio di ascolto del PC)…'; up();
    const t0 = performance.now();
    try {
      const db = inviluppoDb(CA.pcm, SR);
      CA.mis = { db, ...trattiDiVoce(db, { minPausa: CA.minPausa }) };
      const pezzi = pezziPerTrascrizione(trattiDiVoce(db, { minPausa: 0.3 }).tratti, CA.dur), parole = [];
      for (const [k, pz] of pezzi.entries()) {
        if (pezzi.length > 1) { const el = (performance.now() - t0) / 1000, resto = k ? el / pz.inizio * (CA.dur - pz.inizio) : CA.dur * 1.2;
          CA.stato = `trascrivo la parte ${k + 1} di ${pezzi.length} · mancano circa ${Math.max(1, Math.round(resto / 60))} min`; up(); }
        const body = wavPcm16(CA.pcm16.subarray(Math.floor(pz.inizio * 16000), Math.ceil(pz.fine * 16000)), 16000);
        const r = await fetch('/stt/transcribe?prompt=1&words=1', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body });
        const j = await r.json().catch(() => ({}));
        if (r.status === 502 || r.status === 504) throw new Error(SPENTO);
        if (!r.ok) throw new Error(j.error || j.message || `servizio di ascolto: errore HTTP ${r.status}`);
        for (const w of j.words || []) parole.push({ w: w.w, t0: +(w.t0 + pz.inizio).toFixed(3), t1: +(w.t1 + pz.inizio).toFixed(3) });
      }
      const pul = pulisciParole(parole, trattiDiVoce(db, { minPausa: 0.3 }).tratti);
      if (!pul.parole.length) throw new Error('nessuna parola riconosciuta');
      CA.parole = pul.parole; CA.pezzi = pezzi; CA.scartate = pul.scartate;
      dividi(); setVer((v) => v + 1);
      CA.stato = `trascritta in ${((performance.now() - t0) / 1000).toFixed(1).replace('.', ',')} s${CA.pezzi.length > 1 ? ` (${CA.pezzi.length} parti tagliate nelle pause)` : ''} · ${CA.parole.length} parole · ${CA.battute.length} battute`
        + (CA.pezzi.some((p) => p.forzato) ? ' · ⚠ un taglio è caduto senza pausa: controlla le parole vicine' : '')
        + (CA.scartate?.length ? ` · tolte ${CA.scartate.length} parole che la trascrizione aveva inventato nel silenzio («${CA.scartate.slice(0, 8).join(' ')}${CA.scartate.length > 8 ? '…' : ''}»)` : '')
        + (CA.battute.senzaParole.length ? ` · ⚠ ${CA.battute.senzaParole.length} ${CA.battute.senzaParole.length === 1 ? 'tratto di voce senza parole riconosciute' : 'tratti di voce senza parole riconosciute'} (segnati in giallo nell'elenco)` : '');
    } catch (e) { CA.err = e instanceof TypeError ? SPENTO : String(e.message || e); CA.stato = ''; }
    CA.busy = false; up();
  };

  // ritrascrive solo un tratto di voce rimasto senza parole (con 0,2 s di margine) e lo rimette nell'elenco
  const tratto = async (a, z) => {
    if (CA.busy) return; CA.busy = true; CA.err = ''; CA.stato = `trascrivo il tratto ${sec(a)}–${sec(z)} s…`; up();
    try {
      const s = Math.max(0, a - 0.2), e = Math.min(CA.dur, z + 0.2);
      const r = await fetch('/stt/transcribe?prompt=0&words=1', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wavPcm16(CA.pcm16.subarray(Math.floor(s * 16000), Math.ceil(e * 16000)), 16000) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 502 || r.status === 504) throw new Error(SPENTO);
      if (!r.ok) throw new Error(j.error || `servizio di ascolto: errore HTTP ${r.status}`);
      const nuove = pulisciParole((j.words || []).map((w) => ({ w: w.w, t0: +(w.t0 + s).toFixed(3), t1: +(w.t1 + s).toFixed(3) })), [[a, z]]).parole;
      if (!nuove.length) { CA.stato = `nel tratto ${sec(a)}–${sec(z)} s ancora nessuna parola: correggi a mano dopo l'apertura, oppure è un rumore`; }
      else { const prima = CA.battute.map((b) => ({ inizio: b.inizio, testo: b.testo, parole: b.parole })); CA.parole = [...CA.parole, ...nuove].sort((x, y) => x.t0 - y.t0); dividi();
        for (const b of CA.battute) { const p = prima.find((x) => Math.abs(x.inizio - b.inizio) < 1e-3); if (p && p.testo !== b.testo) { b.testo = p.testo; b.parole = p.parole; } }   // le correzioni già fatte restano
        setVer((v) => v + 1); CA.stato = `tratto ${sec(a)}–${sec(z)} s: «${nuove.map((w) => w.w).join(' ')}»`; }
    } catch (e) { CA.err = e instanceof TypeError ? SPENTO : String(e.message || e); }
    CA.busy = false; up();
  };

  const correggi = (i, testo) => {
    const b = CA.battute[i], r = correggiBattuta({ ...b, parole: b.orig }, testo);
    if (r.vuota) { CA.flag[i] = { t: '⚠ battuta vuota: resta il testo di prima', w: true }; return up(); }
    b.parole = r.parole; b.testo = testo.trim();
    CA.flag[i] = r.riallineare ? { t: `⚠ ${r.stimate.length === 1 ? 'una parola ha' : `${r.stimate.length} parole hanno`} tempi stimati: il numero di parole è cambiato, serve un nuovo allineamento (ritrascrivi, oppure correggi senza aggiungere o togliere parole)`, w: true }
      : { t: '✓ corretta: stessi tempi delle parole, audio invariato' };
    up();
  };

  const apri = async () => {
    if (!CA.battute?.length || CA.busy) return;
    CA.busy = true; CA.err = ''; CA.stato = 'scrivo la registrazione sul PC…'; up();
    try {
      const r1 = await (await fetch('/__copione-audio?base=' + encodeURIComponent(CA.nome || 'registrazione'), { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wavPcm16(CA.pcm, SR) })).json();
      if (r1.errore) throw new Error(r1.errore);
      const nome = r1.nome, { db, ...misure } = CA.mis;
      const tl = timelineImportata({ id: nome, battute: CA.battute, durata: CA.dur, sampleRate: SR, file: CA.file,
        misure: { ...misure, pausa_minima: CA.minPausa, stimate: CA.flag.filter((f) => f?.w).length, formato: CA.tipo } });
      const r2 = await (await fetch('/__copione-audio/scheda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome, timeline: tl, scheda: schedaImportata({ id: nome, tl, file: CA.file }) }) })).json();
      if (r2.errore) throw new Error(r2.errore);
      for (let i = 0; i < 40; i++) { const r = await fetch(`/l7a/importati/${nome}.timeline.json?t=${Date.now()}`); if ((r.headers.get('content-type') || '').includes('json')) break; await new Promise((x) => setTimeout(x, 150)); }
      CA.aperta = nome; CA.stato = `aperta in Produzione: ${nome} (scheda qui sotto)`;
      window.dispatchEvent(new CustomEvent('lyra-apri-scheda', { detail: { id: nome } }));
    } catch (e) { CA.err = String(e.message || e); CA.stato = ''; }
    CA.busy = false; up();
  };

  const B = CA.battute;
  return <div className="st-copione-audio">
    <b>🎙 Da una registrazione</b>
    <div className="btns">
      <label className="st-file" title={`WAV, MP3, M4A, FLAC, Opus, WebM… (quello che questo browser sa leggere) · massimo ${MAX_SEC / 60} minuti`}>
        📂 Carica audio<input type="file" accept={ESTENSIONI} style={{ display: 'none' }} onChange={(e) => { carica(e.target.files?.[0]); e.target.value = ''; }} /></label>
      <button onClick={trascrivi} disabled={!CA.pcm16 || CA.busy} title="trascrizione locale (servizio di ascolto 5181) con i tempi delle parole; le pause si misurano sul volume della registrazione">Trascrivi e rileva pause</button>
      <label className="hint" title="silenzio minimo che separa due battute">pausa minima <select value={CA.minPausa} onChange={(e) => { CA.minPausa = +e.target.value; if (CA.parole) { CA.mis = { ...CA.mis, ...trattiDiVoce(CA.mis.db, { minPausa: CA.minPausa }) }; dividi(); setVer((v) => v + 1); } up(); }}>
        {[0.2, 0.3, 0.45, 0.6, 0.8].map((v) => <option key={v} value={v}>{sec(v)} s</option>)}</select></label>
    </div>
    <div className="hint">{CA.file ? <>«{CA.file}»{CA.dur ? ` · ${sec(CA.dur)} s` : ''}</> : 'nessun audio caricato'}{CA.stato ? ` · ${CA.stato}` : ''}{CA.err ? <span style={{ color: '#f88' }}> · ❌ {CA.err}</span> : null}</div>
    {B && <div className="st-ca-battute" key={ver}>
      {B[0].inizio > 0.05 && <div className="st-ca-pausa">inizio · silenzio {sec(B[0].inizio)} s</div>}
      {B.map((b, i) => <div key={i}>
        {(B.senzaParole || []).filter(([a]) => a < b.inizio && (i === 0 || a > B[i - 1].fine)).map(([a, z]) => <div key={a} className="st-ca-pausa" style={{ color: '#f96' }}>⚠ voce senza parole {sec(a)}–{sec(z)} s <button className="st-ghost" onClick={() => suona(a, z)} title="ascolta il tratto">▶</button> <button className="st-ghost" onClick={() => tratto(a, z)} disabled={CA.busy}>Trascrivi questo tratto</button></div>)}
        <div className="st-ca-batt">
          <div className="st-ca-head">Battuta {i + 1} · {sec(b.inizio)}–{sec(b.fine)} s <button className="st-ghost" onClick={() => suona(b.inizio, b.fine + 0.05)} title="ascolta questa battuta dalla registrazione">▶</button></div>
          <input defaultValue={b.testo} onChange={(e) => correggi(i, e.target.value)} onKeyDown={(e) => e.stopPropagation()} style={{ width: '100%', boxSizing: 'border-box' }} />
          <div className="st-ca-parole">{b.parole.map((p, k) => <span key={k} className="st-ca-w" title={`«${p.w}» ${sec(p.t0)}–${sec(p.t1)} s nella registrazione: clic per ascoltarla`} onClick={() => suona(p.t0, p.t1)}>{p.w} <i>{sec(p.t0)}</i></span>)}</div>
          {CA.flag[i] && <div className="hint" style={{ color: CA.flag[i].w ? '#ffd27a' : '#8d8' }}>{CA.flag[i].t}</div>}
        </div>
        {i + 1 < B.length && <div className="st-ca-pausa">Pausa {sec(b.pausa_dopo)} s</div>}
      </div>)}
      {(B.senzaParole || []).filter(([a]) => a > B[B.length - 1].fine).map(([a, z]) => <div key={a} className="st-ca-pausa" style={{ color: '#f96' }}>⚠ voce senza parole {sec(a)}–{sec(z)} s <button className="st-ghost" onClick={() => suona(a, z)} title="ascolta il tratto">▶</button> <button className="st-ghost" onClick={() => tratto(a, z)} disabled={CA.busy}>Trascrivi questo tratto</button></div>)}
      <div className="btns" style={{ marginTop: 6 }}>
        <button onClick={() => suona(0)} title="ascolta tutta la registrazione">▶ Tutta</button><button onClick={ferma}>■</button>
        <input value={CA.nome} onChange={(e) => { CA.nome = slugNome(e.target.value) ; up(); }} onKeyDown={(e) => e.stopPropagation()} title="nome della scheda: audio_<nome>_v<N> (mai sovrascritto)" style={{ width: 130 }} />
        <button className="on" onClick={apri} disabled={CA.busy} title="la registrazione diventa la voce di una scheda nuova (timeline e labiale), aperta nella tabella di Produzione">Apri in Produzione</button>
      </div>
      <div className="hint">Labiale: la bocca si apre col volume vero della registrazione; la forma delle vocali e le chiusure P/B/M, F/V sono stimate dentro ogni parola (la trascrizione dà solo le parole). La registrazione e il testo restano sul PC (fuori dal repository).</div>
    </div>}
  </div>;
}
