// L8 Scheda di produzione (P1, 18/12) — riquadro minimo nel pannello del PC (solo server di sviluppo, non nel sito).
// Sceglie una scheda, mostra le battute con gesto e parola d'aggancio (parole lette dalla timeline di Sara), compila
// sul server (/__scheda, scheda-save.js) e apre la scena nel lettore. «Salva ripresa» scrive <id>_scheda_v<N>.json
// (mai sovrascritto); «Riprese salvate» la riapre con la sua scheda, anche dopo il riavvio dei server.
import { useEffect, useState } from 'react';
import { paroleDellaVoce } from './l8-scheda.js';

const S = { sel: { background: '#111822', color: '#dde', border: '1px solid #345', borderRadius: 4, padding: '2px 4px', maxWidth: '100%' } };

export function SchedaP1({ onOpen }) {
  const [el, setEl] = useState({ schede: [], riprese: [] });
  const [mod, setMod] = useState(null);
  const [sch, setSch] = useState(null);
  const [parole, setParole] = useState([]);
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');
  const elenco = () => fetch('/__scheda').then((r) => r.json()).then(setEl).catch(() => setMsg('server del PC non raggiungibile'));
  useEffect(() => { elenco(); fetch('/scene/gesti_moduli_v36b.json').then((r) => r.json()).then(setMod).catch(() => {}); }, []);

  const carica = async (s) => {
    setSch(s); setRes(null); setMsg('');
    try { const tl = await (await fetch(`/l7a/scene/${s.voce.clip.slice(6)}.timeline.json?t=${Date.now()}`)).json(); setParole(paroleDellaVoce(tl)); }
    catch { setParole([]); setMsg(`voce non ancora generata → tools/venv_tts/Scripts/python.exe -I docs/scripts/L8_SP_sara_scheda.py web/lyra-slice/public/scene/schede/${s.id}.scheda.json`); }
  };
  const apriScheda = async (id) => { if (id) carica(await (await fetch('/__scheda?id=' + encodeURIComponent(id))).json()); };
  const apriRipresa = async (n) => {
    if (!n) return;
    const d = await (await fetch(`/scene/${n}.json?t=${Date.now()}`)).json();
    if (d.scheda) await carica(d.scheda);
    setRes({ nome: n, agganci: d.compilazione?.agganci || [], avvisi: d.compilazione?.avvisi || [] }); onOpen(n);
  };
  const imposta = (i, patch) => { const s = structuredClone(sch); Object.assign(s.battute[i], patch); setSch(s); };
  const invia = async (salva) => {
    setMsg(salva ? 'salvo…' : 'compilo…');
    const r = await (await fetch('/__scheda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scheda: sch, salva }) })).json();
    if (r.errore) { setMsg('❌ ' + r.errore); return; }
    setRes(r); setMsg(salva ? `💾 salvata: ${r.nome} · si riapre con ?scene=${r.nome}` : `compilata: ${r.nome}`);
    if (salva) elenco(); onOpen(r.nome);
  };

  return <div style={{ margin: '6px 0', padding: 6, border: '1px solid #2a3a4a', borderRadius: 6 }}>
    <b>📝 Scheda (prova P1)</b>
    <div className="btns">
      <select style={S.sel} value={sch?.id || ''} onChange={(e) => apriScheda(e.target.value)}>
        <option value="">— scheda —</option>{el.schede.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select style={S.sel} value={res?.nome?.includes('_scheda_v') ? res.nome : ''} onChange={(e) => apriRipresa(e.target.value)}>
        <option value="">— riprese salvate —</option>{el.riprese.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    </div>
    {sch && <>
      {sch.battute.map((b, i) => {
        const pw = parole.filter((p) => p.b === i), occ = (p) => pw.filter((q) => q.n === p.n).indexOf(p) + 1;
        return <div key={i} style={{ fontSize: 12, margin: '3px 0' }}>
          <span style={{ color: '#9ab' }}>{i + 1}.</span> «{b.testo}»<br />
          <select style={S.sel} value={b.gesto || ''} onChange={(e) => imposta(i, { gesto: e.target.value || undefined, parola: b.parola || pw[0]?.w, occorrenza: b.occorrenza || 1 })}>
            <option value="">— nessun gesto —</option>{Object.entries(mod?.gesti || {}).map(([k, g]) => <option key={k} value={k}>{g.etichetta}</option>)}
          </select>
          {b.gesto && <> su <select style={S.sel} value={`${b.parola}#${b.occorrenza || 1}`} onChange={(e) => { const [w, o] = e.target.value.split('#'); imposta(i, { parola: w, occorrenza: +o }); }}>
            {pw.map((p) => <option key={p.t0} value={`${p.w}#${occ(p)}`}>{p.w}{occ(p) > 1 ? ` (${occ(p)}ª)` : ''} · {(sch.inizio_parlato + p.t0).toFixed(2)} s</option>)}
          </select></>}
        </div>;
      })}
      <div className="btns">
        <button onClick={() => invia(false)} disabled={!parole.length} title="compila la scheda con la voce già generata e apre la scena (file _prova, riscritto ogni volta)">▶ Compila e apri</button>
        <button onClick={() => invia(true)} disabled={!parole.length} title="salva la ripresa come nuova versione numerata (mai sovrascritta) e la apre">💾 Salva ripresa</button>
      </div>
    </>}
    {res?.agganci?.map((a) => <div key={a.battuta} className="hint">battuta {a.battuta} · {mod?.gesti?.[a.gesto]?.etichetta || a.gesto} → «{a.parola}»: entrata {a.entrata.toFixed(2)} · mano in posa {a.arrivo.toFixed(2)} · rilascio {a.rilascio.toFixed(2)} s</div>)}
    {res?.avvisi?.map((a, i) => <div key={i} className="hint">{a}</div>)}
    {msg && <div className="hint" style={{ color: msg.startsWith('❌') ? '#f88' : '#7ff', wordBreak: 'break-word' }}>{msg}</div>}
  </div>;
}
