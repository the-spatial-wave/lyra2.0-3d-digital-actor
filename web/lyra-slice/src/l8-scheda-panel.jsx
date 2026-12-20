// L8 Scheda di produzione — riquadro nel pannello del PC (solo server di sviluppo, non nel sito).
// P1 (18/12): sceglie una scheda, aggancia il gesto a una parola (parole lette dalla timeline di Sara), compila sul server
// (/__scheda, scheda-save.js) e apre la scena. «Salva ripresa» scrive <id>_scheda_v<N>.json (mai sovrascritto);
// «Riprese salvate» la riapre con la sua scheda, anche dopo il riavvio dei server.
// P2a (19/12): 🎬 Produzione = tabella di tutte le battute: gesto, parola d'aggancio cliccabile, espressione (solo con un
// gesto: i tempi del volto vengono dal gesto), ±0,1 s sulla mano (gesto_dt) e sul rilascio (rilascio_dt); ogni modifica
// ricompila e riapre subito la prova (_scheda_prova). La voce non cambia: testo e pause restano quelli della scheda.
// Il sorgente public/scene/schede/<id>.scheda.json non viene mai scritto dal pannello.
import { useEffect, useRef, useState } from 'react';
import { paroleDellaVoce, norm, voceTimelineUrl, voceDir } from './l8-scheda.js';
import { SCENE, seek as sceneSeek } from './l8-scene-player.js';
import { VOLTO } from './l8-studio.jsx';
// 20/12 (scelta 2): «💡 Proponi gesti» riempie le battute SENZA gesto con le proposte del lessico (l8-proponi-gesti.js,
// regole in public/scene/proponi_gesti_regole.json), come modifiche non salvate: si cambiano o tolgono, poi 💾.
import { proponiGesti, applicaProposte } from './l8-proponi-gesti.js';
// 19/12 sera: le chiavi del volto viaggiano con la scheda. Si mandano quelle della scena aperta (anche non salvate) se è della
// stessa scheda, altrimenti quelle della scheda caricata: ricompilando per un ±0,1 il sopracciglio diretto resta dov'è.
const leggiScena = async (n) => {   // un file appena salvato in public/ per un attimo arriva come pagina HTML: si riprova
  for (let i = 0; i < 40; i++) { const r = await fetch(`/scene/${n}.json?t=${Date.now()}`); if ((r.headers.get('content-type') || '').includes('json')) return r.json(); await new Promise((x) => setTimeout(x, 150)); }
  throw new Error('ripresa non leggibile: ' + n);
};
const aperta = (scheda) => SCENE.on && SCENE.data?.scheda?.id === scheda.id;
const chiaviAperte = (scheda) => (aperta(scheda) ? SCENE.data.tracce?.volto_chiavi || [] : scheda.volto?.chiavi || []);
// impronta della voce su cui le chiavi sono state posate: se la scheda ora ha un'altra voce (testo nuovo) arriva l'avviso
const firmaAperta = (scheda) => { const s = aperta(scheda) ? SCENE.data.scheda : scheda; return s?.volto?.firma || (s ? { clip: s.voce?.clip, inizio_parlato: s.inizio_parlato ?? 1.4 } : undefined); };

const S = {
  sel: { background: '#111822', color: '#dde', border: '1px solid #345', borderRadius: 4, padding: '2px 4px', maxWidth: '100%' },
  row: { whiteSpace: 'normal', fontSize: 12, margin: '4px 0', padding: '4px 5px', border: '1px solid #233', borderRadius: 5, background: '#0c1219' },
  chip: (on) => ({ fontSize: 11, padding: '1px 5px', margin: '2px 2px 0 0', borderRadius: 10, cursor: 'pointer',
    border: `1px solid ${on ? '#5ee' : '#345'}`, background: on ? '#174850' : '#111822', color: on ? '#eff' : '#9ab' }),
  pm: { fontSize: 11, padding: '0 6px', minWidth: 0 },
};
// espressioni per battuta (P2a): «del gesto» = volto del modulo (con il suo sostituto nel parlato), poi i preset della regia B
const ESPR = [['gesto', 'del gesto'], ['neutra', 'neutra (nessuna)'], ['LYRA_v36b_sguardo_caldo', 'Sguardo caldo'],
  ['LYRA_v36b_accenno_sorriso', 'Accenno di sorriso ⚠ bocca'], ['LYRA_v36b_sopracciglio', 'Sopracciglio'], ['LYRA_v36b_pensa', 'Ci penso'],
  ['LYRA_Signature_Smile_70', 'Signature Smile 70% ⚠ bocca']];
const sec = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toFixed(1).replace('.', ',');
const r1 = (x) => Math.round(x * 10) / 10;

export function SchedaP1({ onOpen }) {
  const [el, setEl] = useState({ schede: [], riprese: [] });
  const [mod, setMod] = useState(null);
  const [sch, setSch] = useState(null);
  const [parole, setParole] = useState([]);
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');
  const [mod_, setMod_] = useState(0);   // contatore delle modifiche: ognuna ricompila (con un breve ritardo)
  const [batt, setBatt] = useState(-1);   // 19/12 notte: battuta del gesto cliccato nella timeline (evidenziata)
  const [vai, setVai] = useState(0);   // 20/12: ogni clic su una parola della timeline porta la sua battuta in vista
  const [prop, setProp] = useState({});   // battuta (0-based) → proposta automatica ancora com'era (segno 💡)
  const [regole, setRegole] = useState(null);
  const [propMsg, setPropMsg] = useState('');   // riepilogo dell'ultima proposta (resta sotto il pulsante)
  const paroleRef = useRef([]);
  const busy = useRef(false), again = useRef(false), origine = useRef(null);   // origine = scheda o ripresa da cui si parte (↺)
  const elenco = () => fetch('/__scheda').then((r) => r.json()).then(setEl).catch(() => setMsg('server del PC non raggiungibile'));
  useEffect(() => { elenco(); fetch('/scene/gesti_moduli_v36b.json').then((r) => r.json()).then(setMod).catch(() => {});
    fetch('/scene/proponi_gesti_regole.json').then((r) => r.json()).then(setRegole).catch(() => {}); }, []);
  useEffect(() => {   // 19/12 sera: salvataggio dal Volto di una scena di scheda → la nuova ripresa diventa l'origine del pannello
    const h = async (e) => { const n = e.detail?.nome; elenco(); if (!n || !/_scheda_v\d+$/.test(n)) return;
      const d = await leggiScena(n); origine.current = { ripresa: n };
      if (d.scheda) await carica(d.scheda); setRes({ nome: n, agganci: d.compilazione?.agganci || [], avvisi: d.compilazione?.avvisi || [] }); };
    window.addEventListener('lyra-ripresa-salvata', h); return () => window.removeEventListener('lyra-ripresa-salvata', h);
  }, []);

  useEffect(() => {   // 19/12 notte: clic su un gesto nella timeline → la scheda della scena aperta (se non è già qui) e la sua battuta
    const h = async (e) => {
      const d = SCENE.data, ag = d?.compilazione?.agganci || [];
      if (!d?.scheda) { setBatt(-1); setMsg('questa scena non viene da una scheda: i gesti si regolano solo nelle scene di produzione (es. «Visita allo studio»)'); return; }
      const a = ag.reduce((m, x) => (Math.abs(x.entrata - e.detail.t) < Math.abs((m?.entrata ?? 1e9) - e.detail.t) ? x : m), null);
      if (sch?.id !== d.scheda.id || res?.nome !== SCENE.name) {
        if (/_scheda_v\d+$/.test(SCENE.name)) origine.current = { ripresa: SCENE.name }; else if (!origine.current) origine.current = { id: d.scheda.id };
        await carica(d.scheda); setRes({ nome: SCENE.name, agganci: ag, avvisi: d.compilazione?.avvisi || [] });
      }
      setBatt(a && Math.abs(a.entrata - e.detail.t) < 0.05 ? a.battuta - 1 : -1);
    };
    window.addEventListener('lyra-gesto', h); return () => window.removeEventListener('lyra-gesto', h);
  });
  useEffect(() => {   // 20/12: clic su una parola sotto la timeline → la sua battuta evidenziata e in vista in Produzione
    const h = async (e) => {
      const d = SCENE.data; if (!d?.scheda) return;   // scena che non viene da una scheda: la parola sposta solo il cursore
      if (sch?.id !== d.scheda.id || res?.nome !== SCENE.name) {
        if (/_scheda_v\d+$/.test(SCENE.name)) origine.current = { ripresa: SCENE.name }; else if (!origine.current) origine.current = { id: d.scheda.id };
        await carica(d.scheda); setRes({ nome: SCENE.name, agganci: d.compilazione?.agganci || [], avvisi: d.compilazione?.avvisi || [] });
      }
      const ta = e.detail.t - (d.scheda.inizio_parlato || 0);   // tempo nella voce
      const p = paroleRef.current.reduce((m, x) => (Math.abs(x.t0 - ta) < Math.abs((m?.t0 ?? 1e9) - ta) ? x : m), null);
      if (!p) return;
      setBatt(p.b);
      if (document.querySelector('.st-vk')?.offsetParent) return;   // nel Volto la parola serve a mettere una chiave: si resta lì (la battuta resta segnata)
      setVai((x) => x + 1); window.dispatchEvent(new CustomEvent('lyra-sala', { detail: 'prod' }));
    };
    window.addEventListener('lyra-parola', h); return () => window.removeEventListener('lyra-parola', h);
  });
  useEffect(() => {   // porta la battuta evidenziata in vista (dentro il riquadro che scorre)
    if (!vai) return;
    const t = setTimeout(() => { const el = document.querySelector('.st-batt.on'), box = el?.closest('.st-side-body'); if (!el || !box) return;
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollTop += r.top - b.top - 12;
      // telefono: la pagina si porta con le schede in alto, così la battuta e le parole della timeline (subito sotto) si vedono insieme
      const pan = document.getElementById('panel');
      if (pan && matchMedia('(max-width: 760px)').matches) { const t = pan.getBoundingClientRect().top; if (Math.abs(t) > 4) window.scrollBy({ top: t - 6, behavior: 'auto' }); } }, 120);
    return () => clearTimeout(t);
  }, [vai]);
  useEffect(() => {   // 20/12: «Apri in Produzione» del copione da registrazione → scheda nuova nell'elenco, caricata e compilata in prova
    const h = async (e) => { const id = e.detail?.id; if (!id) return; await elenco(); origine.current = { id };
      const s = await (await fetch('/__scheda?id=' + encodeURIComponent(id))).json(); await carica(s); await invia(false, s, []);
      setMsg((m) => `${m} · registrazione «${id}»: aggancia i gesti alle parole qui sotto, poi 💾`); };
    window.addEventListener('lyra-apri-scheda', h); return () => window.removeEventListener('lyra-apri-scheda', h);
  });
  const carica = async (s) => {
    setSch(s); setRes(null); setMsg(''); setMod_(0); setProp({}); setPropMsg('');
    try { const tl = await (await fetch(`${voceTimelineUrl(s.voce.clip)}?t=${Date.now()}`)).json(); paroleRef.current = paroleDellaVoce(tl); setParole(paroleRef.current); }
    catch { paroleRef.current = []; setParole([]); if (voceDir(s.voce.clip) === 'importati') setMsg('registrazione non trovata: ricaricala da «+ Nuovo copione»'); else setMsg(`voce non ancora generata → tools/venv_tts/Scripts/python.exe -I docs/scripts/L8_SP_sara_scheda.py web/lyra-slice/public/scene/schede/${s.id}.scheda.json`); }
  };
  const apriScheda = async (id) => { if (id) { origine.current = { id }; carica(await (await fetch('/__scheda?id=' + encodeURIComponent(id))).json()); } };
  const apriRipresa = async (n) => {
    if (!n) return;
    if (VOLTO.dirty && !window.confirm('Le chiavi del volto non salvate andranno perse. Aprire la ripresa?')) return;
    origine.current = { ripresa: n };
    const d = await leggiScena(n);
    if (d.scheda) await carica(d.scheda);
    setRes({ nome: n, agganci: d.compilazione?.agganci || [], avvisi: d.compilazione?.avvisi || [] }); onOpen(n);
  };
  const imposta = (i, patch) => {
    const s = structuredClone(sch), b = s.battute[i];
    for (const [k, v] of Object.entries(patch)) if (v === undefined || v === 0 && /_dt$/.test(k)) delete b[k]; else b[k] = v;
    if (!b.gesto) for (const k of ['parola', 'occorrenza', 'espressione', 'espressione_k', 'gesto_dt', 'rilascio_dt', 'rilascio_parola', 'rilascio_occorrenza']) delete b[k];
    else if ('parola' in patch) { delete b.rilascio_parola; delete b.rilascio_occorrenza; }   // nuova parola d'aggancio: il rilascio torna sulla parola stessa
    setSch(s); setMod_((x) => x + 1);
    setProp((m) => { if (!(i in m)) return m; const n = { ...m }; delete n[i]; return n; });   // ritoccata a mano: non è più «proposta»
  };
  const proponi = () => {
    if (!sch || !mod || !regole || !parole.length) return;
    const { proposte, scartate } = proponiGesti(sch, parole, mod, regole);
    if (!proposte.length) { setPropMsg(`💡 nessun gesto da proporre${scartate.length ? ` (${scartate.length} scartati: ${scartate.map((x) => `${x.battuta}. «${x.parola}» ${x.motivo}`).join(' · ')})` : ': nessuna parola del lessico nelle battute senza gesto'}`); return; }
    setSch(applicaProposte(sch, proposte)); setMod_((x) => x + 1);
    setProp((m) => ({ ...m, ...Object.fromEntries(proposte.map((p) => [p.battuta - 1, p])) }));
    setPropMsg(`💡 ${proposte.length} gesti proposti (battute ${proposte.map((p) => p.battuta).join(', ')}): controlla, cambia o togli, poi 💾 Salva ripresa`
      + (scartate.length ? ` · scartati: ${scartate.map((x) => `${x.battuta}. «${x.parola}» ${x.motivo}`).join(' · ')}` : ''));
  };
  const invia = async (salva, scheda = sch, chiavi = chiaviAperte(scheda)) => {
    if (busy.current) { if (!salva) again.current = true; else setMsg('compilazione in corso: riprova 💾 tra un attimo'); return false; }
    busy.current = true;
    setMsg(salva ? 'salvo…' : 'compilo…');
    const t0 = SCENE.on && SCENE.data?.scheda?.id === scheda.id ? SCENE.t : 0;   // 19/12 notte: la prova riaperta torna a questo punto
    try {
      const r = await (await fetch('/__scheda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scheda, salva, chiavi, firma: firmaAperta(scheda), base: origine.current?.ripresa || scheda.id }) })).json();
      if (r.avvisi?.some((a) => a.includes('voce è cambiata'))) window.dispatchEvent(new CustomEvent('lyra-volto-avviso'));
      if (r.errore) { setMsg('❌ ' + r.errore); return false; }
      setRes(r); setSch((x) => (x && chiavi.length ? { ...x, volto: { ...x.volto, chiavi } } : x));
      const vc = r.avvisi?.some((a) => a.includes('voce è cambiata'));
      const vk = !r.chiavi ? '' : vc ? ` · ⚠ ${r.chiavi === 1 ? 'la chiave del volto è rimasta allo stesso istante' : `le ${r.chiavi} chiavi del volto sono rimaste agli stessi istanti`}, ma la voce è cambiata: rivedile`
        : r.chiavi === 1 ? ' · la chiave del volto resta al suo posto' : ` · le ${r.chiavi} chiavi del volto restano al loro posto`;
      setMsg(salva ? `💾 salvata: ${r.nome}${vk} · si riapre con ?scene=${r.nome}` : `prova ricompilata (${r.durata} s)${vk}: ▶ Play per vederla`);
      const d0 = SCENE.data;   // la prova ha lo stesso nome a ogni ricompilazione: si aspetta il file nuovo, non il nome
      if (salva) { elenco(); origine.current = { ripresa: r.nome }; } onOpen(r.nome);
      if (t0 > 0) (async () => { for (let i = 0; i < 60 && !(SCENE.on && SCENE.name === r.nome && SCENE.data && SCENE.data !== d0 && SCENE.dur); i++) await new Promise((x) => setTimeout(x, 100)); if (SCENE.name === r.nome) sceneSeek(Math.min(t0, SCENE.dur - 0.05)); })();
      return true;
    } catch { setMsg('❌ server del PC non raggiungibile'); return false; }
    finally { busy.current = false; if (again.current) { again.current = false; setMod_((x) => x + 1); } }
  };
  // ogni modifica della tabella → ricompila e riapre la prova (non si salva nulla finché non premi 💾)
  useEffect(() => { if (!mod_ || !parole.length) return; const t = setTimeout(() => invia(false), 250); return () => clearTimeout(t); }, [mod_]);   // eslint-disable-line

  const aggancio = (n) => res?.agganci?.find((a) => a.battuta === n);
  const regola = (i, k, v, d) => <span style={{ whiteSpace: 'nowrap' }}>{k} <button style={S.pm} onClick={() => imposta(i, { [d]: r1((v || 0) - 0.1) })} title={`${k}: 0,1 s prima`}>−</button>
    <b style={{ display: 'inline-block', minWidth: 30, textAlign: 'center', color: v ? '#ffd27a' : '#9ab' }}>{sec(v || 0)}</b>
    <button style={S.pm} onClick={() => imposta(i, { [d]: r1((v || 0) + 0.1) })} title={`${k}: 0,1 s dopo`}>+</button>
    {v ? <button style={S.pm} onClick={() => imposta(i, { [d]: 0 })} title="torna al tempo della regola">0</button> : null}</span>;

  return <div style={{ margin: '6px 0', padding: 6, border: '1px solid #2a3a4a', borderRadius: 6 }}>
    <b>🎬 Produzione · scheda</b>{mod_ > 0 && <span className="hint" style={{ color: '#ffd27a' }}> · modifiche non salvate</span>}
    <div className="btns">
      <select style={S.sel} value={sch?.id || ''} onChange={(e) => apriScheda(e.target.value)}>
        <option value="">— scheda —</option>{el.schede.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select style={S.sel} value={res?.nome?.includes('_scheda_v') ? res.nome : ''} onChange={(e) => apriRipresa(e.target.value)}>
        <option value="">— riprese salvate —</option>{el.riprese.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    </div>
    {sch && <>
      <div className="btns">
        <button onClick={proponi} disabled={!parole.length || !regole || !mod} title="propone un gesto per le battute che non ne hanno, dalle parole del copione (lessico in public/scene/proponi_gesti_regole.json); i gesti già messi non cambiano; nulla si salva finché non premi 💾">💡 Proponi gesti</button>
      </div>
      {propMsg && <div className="hint" style={{ color: '#ffd27a', wordBreak: 'break-word' }}>{propMsg}</div>}
      {sch.battute.map((b, i) => {
        const pw = parole.filter((p) => p.b === i), occ = (p) => pw.filter((q) => q.n === p.n).indexOf(p) + 1;
        const ag = aggancio(i + 1), su = (p) => b.gesto && p.n === norm(b.parola) && occ(p) === (b.occorrenza || 1);
        return <div key={i} className={'st-batt' + (batt === i ? ' on' : '')} style={{ ...S.row, borderColor: batt === i ? '#d946ef' : '#233', boxShadow: batt === i ? '0 0 0 1px rgba(217,70,239,.45)' : 'none' }}>
          <span style={{ color: '#9ab' }}>{i + 1}.</span> «{b.testo}»{b.pausa_dopo ? <span className="hint"> · pausa {String(b.pausa_dopo).replace('.', ',')} s</span> : null}
          {prop[i] && b.gesto === prop[i].gesto && <span className="hint" style={{ color: '#ffd27a' }} title={'proposta automatica: ' + prop[i].motivo}> · 💡 proposto</span>}
          <div style={{ marginTop: 3 }}>
            <select style={S.sel} value={b.gesto || ''} title="gesto della battuta" onChange={(e) => imposta(i, e.target.value
              ? { gesto: e.target.value, parola: b.parola || pw[0]?.w, occorrenza: b.occorrenza || 1, espressione: b.espressione || 'gesto' }
              : { gesto: undefined })}>
              <option value="">— nessun gesto —</option>{Object.entries(mod?.gesti || {}).map(([k, g]) => <option key={k} value={k}>{g.etichetta}</option>)}
            </select>{' '}
            <select style={S.sel} value={b.gesto ? b.espressione || 'gesto' : ''} disabled={!b.gesto} title={b.gesto ? 'espressione insieme al gesto' : 'l’espressione si sceglie con un gesto (prende i suoi tempi)'}
              onChange={(e) => imposta(i, { espressione: e.target.value, espressione_k: undefined })}>
              {!b.gesto && <option value="">— espressione: serve un gesto —</option>}
              {ESPR.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          </div>
          {pw.length > 0 && <div style={{ marginTop: 2, display: 'flex', flexWrap: 'wrap', whiteSpace: 'normal' }}>
            {pw.map((p) => <span key={p.t0} style={S.chip(su(p))} title={b.gesto ? `aggancia il gesto a «${p.w}» (${(sch.inizio_parlato + p.t0).toFixed(2)} s)` : 'scegli prima un gesto'}
              onClick={() => b.gesto && imposta(i, { parola: p.w, occorrenza: occ(p) })}>{p.w}</span>)}
          </div>}
          {b.gesto && <div style={{ marginTop: 3 }}>{regola(i, 'mano', b.gesto_dt, 'gesto_dt')}{'  '}{regola(i, 'rilascio', b.rilascio_dt, 'rilascio_dt')}</div>}
          {ag && <div className="hint">entrata {ag.entrata.toFixed(2)} · mano in posa {ag.arrivo.toFixed(2)} · rilascio {ag.rilascio.toFixed(2)} · fine {ag.fine.toFixed(2)} s</div>}
          {b.accenti?.length ? <div className="hint">accenti: {b.accenti.map((a) => `${mod?.accenti?.[a.tipo]?.etichetta || a.tipo} su «${a.parola}»`).join(' · ')}</div> : null}
        </div>;
      })}
      <div className="btns">
        <button onClick={() => invia(false)} disabled={!parole.length} title="ricompila la scheda con la voce già generata e apre la prova (file _prova, riscritto ogni volta)">▶ Compila e apri</button>
        <button onClick={async () => { if (await invia(true)) setMod_(0); }} disabled={!parole.length} title="salva la ripresa come nuova versione numerata (mai sovrascritta) e la apre">💾 Salva ripresa</button>
        <button onClick={async () => { if (origine.current?.ripresa) return apriRipresa(origine.current.ripresa);
          const s = await (await fetch('/__scheda?id=' + encodeURIComponent(origine.current?.id || sch.id))).json(); await carica(s); invia(false, s, s.volto?.chiavi || []); }} title="annulla le modifiche e riapre la scheda o la ripresa di partenza">↺ Annulla modifiche</button>
      </div>
    </>}
    {res?.avvisi?.map((a, i) => <div key={i} className="hint">{a}</div>)}
    {msg && <div className="hint" style={{ color: msg.startsWith('❌') ? '#f88' : '#7ff', wordBreak: 'break-word' }}>{msg}</div>}
  </div>;
}
