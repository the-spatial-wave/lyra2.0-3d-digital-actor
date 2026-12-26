// L8 «Sala di ripresa» (19/12): comandi di riproduzione unici, indicatori sul monitor e timeline della scena aperta.
// Tutto legge lo Scene Player esistente (SCENE.t / SCENE.dur, play/pause/seek): nessuna logica di riproduzione nuova.
// La timeline è in sola lettura: voce (parole della timeline di Sara), corpo (gesti: entrata → fine del rilascio) e
// volto (preset della traccia espressioni, fino all'azione successiva); clic = vai a quel punto.
// 19/12 (sera): traccia Volto modificabile (solo PC, server di sviluppo): chiavi di microespressione sopra la recitazione di base
// (src/l8-volto-chiavi.js), cursori di sopracciglia, palpebre e sorriso con reazione immediata a scena ferma, salvataggio come
// nuova ripresa numerata (/__ripresa, ripresa-save.js). Parole della voce cliccabili sotto la timeline.
import { useEffect, useRef, useState } from 'react';
import { SCENE, FORMATI, camU, camUBase, setCamU, resetCamU, ZOOM_MIN, ZOOM_MAX, EL_MIN, EL_MAX, pause as scenePause, seek as sceneSeek, reloadScene as sceneReload } from './l8-scene-player.js';
import { REC } from './l8-video-export.js';
import { voceTimelineUrl } from './l8-scheda.js';
import { ED, GROUPS } from './l8-expr-editor.js';
import { CONTROLLI, DEF, applica, descrivi, fine as fineChiave, intervalliVoce, pesiDaControlli, scartiAt } from './l8-volto-chiavi.js';

const tick = (ms) => { const [, f] = useState(0); useEffect(() => { const id = setInterval(() => f((x) => x + 1), ms); return () => clearInterval(id); }, []); };   // eslint-disable-line
const num = (x, d = 1) => x.toFixed(d).replace('.', ',');
const tc = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(1).padStart(4, '0')}`;
export const GESTI_NOMI = { presento: 'Mi presento', propongo: 'Ti propongo', due: 'Due possibilità', dettaglio: 'Un dettaglio', pensa: 'Ci penso' };
const nomeGesto = (g) => GESTI_NOMI[g.replace(/^v36b?_/, '')] || g.replace(/^v36b?_/, '').replace(/_/g, ' ');
const nomePreset = (p) => p.replace(/^LYRA_(v36b_|palco_)?/, '').replace(/^Signature_/, '').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Un solo gruppo di comandi: Riproduci/Pausa, ricomincia, cursore sul tempo effettivo della scena, chiudi. */
export function Transport({ onPlay, onRestart, onClose, onFormato }) {
  tick(100);
  const on = SCENE.on, dur = on ? SCENE.dur : 0;
  return <><div className="st-transport">
    <button className="st-play" onClick={onPlay} disabled={REC.on}>{on && SCENE.playing ? '⏸ Pausa' : '▶ Riproduci'}</button>
    <button className="st-ico" onClick={onRestart} disabled={REC.on} title="ricomincia dall’inizio">↺</button>
    <input className="st-seek" type="range" min="0" max={dur || 1} step="0.01" value={on ? SCENE.t : 0} disabled={!on || REC.on}
      onChange={(e) => { scenePause(); sceneSeek(+e.target.value); }} aria-label="posizione nella scena" />
    <span className="st-tc">{num(on ? SCENE.t : 0)} / {on ? num(dur) : '—'} s</span>
    <button className="st-ico" onClick={onClose} disabled={!on || REC.on} title="chiude la scena: camera libera">✕</button>
    {onFormato && <label className="st-fmt" title="proporzioni del monitor e dell’export (la scena e la posizione restano)">Formato{' '}
      <select value={SCENE.formato} disabled={REC.on} onChange={(e) => onFormato(e.target.value)}>
        {Object.entries(FORMATI).map(([k, f]) => <option key={k} value={k}>{k} · {f.w}×{f.h}</option>)}
      </select></label>}
    {onFormato && (() => { const u = on ? camU() : { z: 1, az: 0, el: 0 }, off = !on || REC.on; return <>
      <label className="st-zoom" title="carrellata: parte dalla camera della scena (1×), si allontana fino a 0,2× (Lyra intera con aria attorno, in ogni formato) e si avvicina fino a 4×, ma si ferma prima di entrare in vestito, pelle o capelli. Anche con la rotellina sul monitor. Vale per l’export">Zoom{' '}
        <input type="range" min={ZOOM_MIN} max={ZOOM_MAX} step="0.05" value={u.z} disabled={off} onChange={(e) => setCamU({ z: +e.target.value })} aria-label="zoom del formato" />
        <b>{num(u.z, 2)}×</b>{on && SCENE.limite && <i title="la camera si è fermata per non entrare in Lyra"> limite</i>}</label>
      <label className="st-zoom" title="giro attorno a Lyra (anche trascinando sul monitor in orizzontale)">Orbita{' '}
        <input type="range" min="-180" max="180" step="1" value={u.az} disabled={off} onChange={(e) => setCamU({ az: +e.target.value })} aria-label="orbita orizzontale" />
        <b>{u.az}°</b></label>
      <label className="st-zoom" title="altezza della camera (anche trascinando sul monitor in verticale)">Altezza{' '}
        <input type="range" min={EL_MIN} max={EL_MAX} step="1" value={u.el} disabled={off} onChange={(e) => setCamU({ el: +e.target.value })} aria-label="altezza della camera" />
        <b>{u.el}°</b></label>
      <button className="st-ico" onClick={resetCamU} disabled={off || camUBase(u)} title="torna alla camera della scena">⟲</button></>; })()}
  </div>{SCENE.err && <div className="st-err">⚠ {SCENE.err}</div>}</>;
}

/** Scritte sul monitor (non intercettano il mouse: la camera si ruota come prima). */
export function MonitorHud({ info }) {
  tick(250);
  const [titolo, sotto, modello = 'v36'] = info?.() || [];
  return <div className="st-hud" aria-hidden="true">
    <span className="st-hud-tl"><i />MONITOR{titolo && <em title={sotto ? `${titolo} · ${sotto}` : titolo}> · {titolo}{sotto && <small> · {sotto.toLowerCase()}</small>}</em>}</span>
    <span className="st-hud-tr">{SCENE.on && SCENE.frame916 ? SCENE.formato + (camUBase() ? '' : ` · camera ${num(camU().z, 2)}× ${camU().az}° ${camU().el}°`) + ' · ' : ''}LYRA {modello.toUpperCase()}</span>
    {/* 20/12: il titolo della ripresa non sta più in grande dentro il monitor, ma su una riga accanto a MONITOR */}
    <span className="st-hud-bl">{tc(SCENE.on ? SCENE.t : 0)}</span>
  </div>;
}

// 19/12 notte: la timeline apre la scheda giusta a destra (evento 'lyra-sala', ascoltato dal pannello) e porta in vista
// i comandi (scorre solo il contenuto della colonna, non la pagina)
export function sala(scheda, sel) {
  window.dispatchEvent(new CustomEvent('lyra-sala', { detail: scheda }));
  if (sel) setTimeout(() => { const el = document.querySelector(sel), box = el?.closest('.st-side-body'); if (!el || !box) return;
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - 12; }, 260);
}

/** Timeline della scena aperta (sola lettura, clic = vai a quel punto). */
export function SceneTimeline({ pronta, modifica = false }) {
  tick(100);
  const d = SCENE.on ? SCENE.data : null, clip = d?.tracce?.parlato?.find((p) => /^(scene|importati):/.test(String(p.clip || '')))?.clip;
  const [voce, setVoce] = useState({ clip: null, parole: [], testi: [], fine: 0 });
  useEffect(() => {
    if (!clip || voce.clip === clip) return;
    fetch(voceTimelineUrl(clip)).then((r) => r.json()).then((tl) => {
      const ph = (tl.phonemes || []).filter((p) => p.ph), fine = ph.length ? Math.max(...ph.map((p) => p.t + p.d)) : (tl.words?.at(-1)?.t || 0) + 0.4;
      setVoce({ clip, parole: (tl.words || []).map((w) => w.t), testi: (tl.words || []).map((w) => w.w), fine });
    }).catch(() => setVoce({ clip, parole: [], testi: [], fine: 0 }));
  }, [clip]);   // eslint-disable-line
  if (!d) return <section className="card st-tl"><div className="st-tl-head"><h2>Timeline della scena</h2></div>
    <div className="st-empty">{pronta?.() ? <>▶ Riproduci avvia «{pronta()}» (l’ultima scena scelta). </> : null}Scegli una scena dal repertorio: qui compaiono voce, corpo e volto, con il punto in cui sei.</div></section>;

  const D = SCENE.dur || 1, X = (t) => `${Math.min(100, Math.max(0, (t / D) * 100))}%`, W = (a, b) => `${Math.max(0.4, ((b - a) / D) * 100)}%`;
  const tr = d.tracce || {};
  const voci = (tr.parlato || []).map((p) => ({ t: p.t, clip: p.clip, fine: p.t + (voce.clip === p.clip ? voce.fine : 0), parole: voce.clip === p.clip ? voce.parole.map((w) => p.t + w) : [],
    testi: voce.clip === p.clip ? voce.testi : [] }));
  const corpo = [], cp = tr.corpo || [];
  cp.forEach((a, i) => {
    if (!a.gesto || a.gesto.endsWith('_rilascio') || !a.dur) return;
    const r = cp.slice(i + 1).find((b) => b.gesto === a.gesto + '_rilascio');
    corpo.push({ t: a.t, fine: r ? r.t + (r.dur || 0) : a.t + a.dur, arrivo: a.t + a.dur, nome: nomeGesto(a.gesto), gesto: a.gesto });
  });
  const es = tr.espressioni || [], volto = [];
  es.forEach((a, i) => { if (!a.preset) return; const nx = es.slice(i + 1).find((b) => b.t > a.t); volto.push({ t: a.t, fine: nx ? nx.t + (nx.preset ? 0 : nx.dur || 0) : D, nome: nomePreset(a.preset) }); });   // fino al cambio successivo (se torna a riposo, fino alla fine del ritorno)
  const passo = D > 30 ? 5 : 2, segni = Array.from({ length: Math.floor(D / passo) + 1 }, (_, i) => i * passo);
  const vai = (e) => { if (performance.now() - (VOLTO.fineTrascina || 0) < 300) return;   // rilascio di un rombo trascinato: non è un clic sulla traccia
    const r = e.currentTarget.getBoundingClientRect(); scenePause(); sceneSeek(((e.clientX - r.left) / r.width) * D); };
  const riga = (nome, cls, blocchi) => <div className="st-tl-row"><span className={'st-tl-name ' + cls}><i />{nome}</span>
    <div className="st-tl-track" onClick={vai}>{blocchi}<span className="st-tl-head-line" style={{ left: X(SCENE.t) }} /></div></div>;

  const chiavi = tr.volto_chiavi || [];
  const trascina = (c) => (e) => {   // chiave del volto: clic = seleziona, trascina = cambia il tempo
    e.stopPropagation(); if (!modifica) return;
    const track = e.currentTarget.parentElement, r = track.getBoundingClientRect(); scenePause(); VOLTO.sel = c; VOLTO.ctl = null;
    let mosso = false;
    const mv = (ev) => { const t = Math.round(Math.min(D - 0.05, Math.max(0, ((ev.clientX - r.left) / r.width) * D)) * 100) / 100; if (Math.abs(t - c.t) >= 0.01) { c.t = t; mosso = true; VOLTO.dirty = true; sceneSeek(t + (c.entrata ?? DEF.entrata)); } };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (!mosso) sceneSeek(c.t + (c.entrata ?? DEF.entrata)); VOLTO.fineTrascina = performance.now(); VOLTO.v++;
      sala('volto', '.st-vk-sel'); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const parole = voci.flatMap((v) => v.parole.map((t, j) => ({ t, w: v.testi[j] })));
  const ora = parole.filter((p) => p.t <= SCENE.t + 1e-3).at(-1);

  return <section className="card st-tl">
    <div className="st-tl-head"><h2>Timeline della scena <small className="st-scn" title="file della scena aperta">{SCENE.name}</small></h2><span>{num(D)} s · {[voci.length && 'voce', corpo.length && 'corpo', volto.length && 'volto'].filter(Boolean).join(', ') || 'senza voce né gesti'}</span></div>
    <div className="st-tl-row st-tl-ruler"><span className="st-tl-name" /><div className="st-tl-track">{segni.map((s) => <span key={s} style={{ left: X(s) }}>{tc(s).slice(0, 5)}</span>)}</div></div>
    {voci.length > 0 && riga(voci.some((v) => String(v.clip || '').startsWith('importati:')) ? 'Registrazione' : 'Voce Sara', 'v', voci.map((v, i) => <span key={i} className="st-blk v" style={{ left: X(v.t), width: v.fine > v.t ? W(v.t, v.fine) : '0.6%' }}>
      {v.parole.map((w, j) => <i key={j} style={{ left: `${((w - v.t) / Math.max(0.01, v.fine - v.t)) * 100}%` }} />)}</span>))}
    {riga('Corpo', 'c', corpo.map((b, i) => <span key={i} className={'st-blk c' + (VOLTO.gesto === b.t ? ' on' : '')} style={{ left: X(b.t), width: W(b.t, b.fine) }} title={`${b.nome} · ${num(b.t, 2)}–${num(b.fine, 2)} s · clic = Lyra con la mano in posa e i comandi del gesto in Produzione`}
      onClick={(e) => { e.stopPropagation(); scenePause(); sceneSeek(b.arrivo); VOLTO.gesto = b.t; window.dispatchEvent(new CustomEvent('lyra-gesto', { detail: { t: b.t, gesto: b.gesto } })); sala('prod', '.st-batt.on'); }}>{b.nome}</span>))}
    {riga('Volto', 'f', <>{volto.map((b, i) => <span key={i} className="st-blk f" style={{ left: X(b.t), width: W(b.t, b.fine) }} title={`${b.nome} · da ${num(b.t, 2)} s`}>{b.nome}</span>)}
      {chiavi.map((c, i) => <span key={'k' + i} className={'st-key-env' + (VOLTO.sel === c ? ' on' : '')} style={{ left: X(c.t), width: W(c.t, fineChiave(c)) }} />)}
      {chiavi.map((c, i) => <b key={'d' + i} className={'st-key' + (VOLTO.sel === c ? ' on' : '')} style={{ left: X(c.t) }} onPointerDown={trascina(c)} onClick={(e) => e.stopPropagation()}
        title={`chiave del volto · ${num(c.t, 2)} s · ${descrivi(c)}${modifica ? ' (clic = seleziona, trascina = sposta)' : ''}`} />)}</>)}
    {parole.length > 0 && <div className="st-words" aria-label="parole della voce">{parole.map((p, i) => <button key={i} className={ora === p ? 'on' : ''} title={`${num(p.t, 2)} s`}
      onClick={() => { scenePause(); sceneSeek(p.t); window.dispatchEvent(new CustomEvent('lyra-parola', { detail: { t: p.t } })); }}>{p.w}</button>)}</div>}
  </section>;
}

// ---------------------------------------------------------------- volto modificabile (19/12 sera)
// VOLTO.bozza = pesi dei cursori non ancora fissati (si vedono SOLO a scena ferma e mai nell'export); VOLTO.sel = chiave selezionata
// (i cursori modificano direttamente lei). Le chiavi vivono in SCENE.data.tracce.volto_chiavi: la riproduzione le usa subito,
// il file su disco non cambia finché non si salva una nuova ripresa.
export const VOLTO = { bozza: null, ctl: null, sel: null, iv: [], ivDi: null, dirty: false, base: false, v: 0, sorriso: null, gesto: null };   // gesto = inizio del blocco Corpo cliccato
function ivSync() {
  const d = SCENE.data; if (!d || VOLTO.ivDi === d) return;
  VOLTO.ivDi = d; VOLTO.iv = [];
  for (const a of d.tracce?.parlato || []) {
    const c = String(a.clip || ''); if (!/^(scene|importati):/.test(c)) continue;
    fetch(voceTimelineUrl(c)).then((r) => r.json()).then((tl) => { if (VOLTO.ivDi === d) VOLTO.iv = [...VOLTO.iv, ...intervalliVoce(tl, a.t)].sort((x, y) => x[0] - y[0]); }).catch(() => {});
  }
}
/** Chiamata dalla pagina a ogni fotogramma, dopo tutti gli strati del volto (pf.write): aggiunge gli scarti delle chiavi. */
export function voltoWrite(w) {
  if (!SCENE.on || !SCENE.data) return w;
  ivSync();
  const ch = SCENE.data.tracce?.volto_chiavi, bz = !SCENE.playing && !REC.on ? VOLTO.bozza : null;
  if ((VOLTO.base && !REC.on) || (!ch?.length && !bz)) return w;   // «solo base» non vale mai nell'export
  return applica(w, scartiAt(ch, SCENE.t, VOLTO.iv, bz));
}
async function ricettaSorriso() {
  if (VOLTO.sorriso) return VOLTO.sorriso;
  try { VOLTO.sorriso = SCENE.presets?.LYRA_Signature_Smile_70 || (await (await fetch('/__preset?name=LYRA_Signature_Smile_70')).json()).pesi || {}; } catch { VOLTO.sorriso = {}; }
  return VOLTO.sorriso;
}
const EXTRA_GR = ['Sopracciglia', 'Occhi', 'Guance e naso'];
const pesiDi = (ctl) => { const p = pesiDaControlli(ctl, VOLTO.sorriso || {}); for (const [n, v] of Object.entries(ctl?.extra || {})) if (v) p[n] = +((p[n] || 0) + v).toFixed(4); return p; };

/** Pannello sotto la timeline: cursori, chiavi, salvataggio. onOpen(nome) apre la ripresa salvata. */
export function VoltoEditor({ onOpen }) {
  tick(150);
  const [sym, setSym] = useState(true), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [, f] = useState(0);
  const nomeRef = useRef(SCENE.data);   // 19/12 sera: anche la stessa scena ricaricata (prova ricompilata dalla Produzione) riparte pulita
  useEffect(() => { ricettaSorriso(); }, []);
  if (nomeRef.current !== SCENE.data) { const stessa = nomeRef.current && SCENE.data && nomeRef.current.scheda && SCENE.data.scheda?.id === nomeRef.current.scheda?.id; nomeRef.current = SCENE.data; if (!stessa) VOLTO.base = false; VOLTO.sel = null; VOLTO.bozza = null; VOLTO.ctl = null; VOLTO.dirty = false; }
  if (!SCENE.on || !SCENE.data) return null;
  const voceCambiata = SCENE.data.compilazione?.avvisi?.find((a) => a.includes('voce è cambiata'));
  const tr = SCENE.data.tracce || (SCENE.data.tracce = {}), chiavi = tr.volto_chiavi || [];
  const sel = chiavi.includes(VOLTO.sel) ? VOLTO.sel : null;
  const ctl = sel ? (sel.controlli || (sel.controlli = {})) : (VOLTO.ctl || (VOLTO.ctl = {}));
  const asim = Object.values(ctl).some((x) => x && typeof x === 'object' && 'l' in x && x.l !== x.r);
  if (asim && sym) setTimeout(() => setSym(false), 0);   // una chiave con un lato solo si mostra con i cursori sx/dx separati
  const aggiorna = () => {
    const p = pesiDi(ctl);
    if (sel) { sel.pesi = p; VOLTO.dirty = true; } else VOLTO.bozza = Object.keys(p).length ? p : null;
    f((x) => x + 1);
  };
  const setC = (id, lato, v) => {
    scenePause();
    const x = ctl[id], cur = typeof x === 'object' && x ? { ...x } : { l: +x || 0, r: +x || 0 };
    if (lato) { cur[lato] = v; ctl[id] = cur; } else ctl[id] = v;
    if (typeof ctl[id] === 'object' && ctl[id].l === ctl[id].r && sym) ctl[id] = ctl[id].l;
    if (!ctl[id] || (typeof ctl[id] === 'object' && !ctl[id].l && !ctl[id].r)) delete ctl[id];
    aggiorna();
  };
  const setX = (n, v) => { scenePause(); ctl.extra = { ...(ctl.extra || {}), [n]: v }; if (!v) delete ctl.extra[n]; aggiorna(); };
  const val = (id, lato) => { const x = ctl[id]; return x == null ? 0 : typeof x === 'object' ? +x[lato || 'l'] || 0 : +x; };
  const slider = (key, et, v, on, min, max) => <label key={key} className="st-vk-row"><span>{et}</span>
    <input type="range" min={min} max={max} step="0.01" value={v} onChange={(e) => on(+e.target.value)} />
    <input type="number" min={min} max={max} step="0.05" value={+v.toFixed(2)} onChange={(e) => on(+e.target.value || 0)} /></label>;
  const aggiungi = () => {
    const p = pesiDi(ctl); if (!Object.keys(p).length) { setMsg('Muovi prima un cursore: la chiave fissa quello che vedi.'); return; }
    const c = { t: Math.round(SCENE.t * 100) / 100, entrata: DEF.entrata, tenuta: DEF.tenuta, uscita: DEF.uscita, k: 1, pesi: p, controlli: JSON.parse(JSON.stringify(ctl)) };
    tr.volto_chiavi = [...chiavi, c].sort((a, b) => a.t - b.t); VOLTO.sel = c; VOLTO.bozza = null; VOLTO.ctl = null; VOLTO.dirty = true;
    scenePause(); sceneSeek(c.t + c.entrata); setMsg(`Chiave aggiunta a ${num(c.t, 2)} s: sale in ${num(c.entrata, 2)} s, resta ${num(c.tenuta, 2)} s, rientra in ${num(c.uscita, 2)} s.`);
  };
  const base = () => { VOLTO.sel = null; VOLTO.bozza = null; VOLTO.ctl = null; setMsg('Volto riportato alla recitazione di base (le chiavi fissate restano).'); f((x) => x + 1); };
  const scegli = (c) => { VOLTO.sel = c; VOLTO.bozza = null; VOLTO.ctl = null; scenePause(); sceneSeek(c.t + (c.entrata ?? DEF.entrata)); f((x) => x + 1); };
  const setK = (campo, v) => { if (!sel) return; sel[campo] = Math.max(0, Math.round(v * 100) / 100); if (campo === 't') { sel.t = Math.min(SCENE.dur - 0.05, sel.t); scenePause(); sceneSeek(sel.t + (sel.entrata ?? DEF.entrata)); } VOLTO.dirty = true; f((x) => x + 1); };
  const cancella = () => { tr.volto_chiavi = chiavi.filter((c) => c !== sel); if (!tr.volto_chiavi.length) delete tr.volto_chiavi; VOLTO.sel = null; VOLTO.dirty = true; setMsg('Chiave cancellata.'); };
  const annulla = async () => { VOLTO.sel = null; VOLTO.bozza = null; VOLTO.ctl = null; VOLTO.dirty = false; await sceneReload(); setMsg('Modifiche annullate: chiavi come nel file della scena.'); };
  const salva = async () => {
    if (busy) return; setBusy(true); setMsg('Salvataggio…');
    try {
      const r = await fetch('/__ripresa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ base: SCENE.name, chiavi: tr.volto_chiavi || [] }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.errore || r.status);
      VOLTO.dirty = false; VOLTO.sel = null; VOLTO.bozza = null; VOLTO.ctl = null;
      await sceneReload();   // la scena di partenza torna com'è su disco (le chiavi ora stanno solo nella nuova ripresa)
      // Vite serve un file appena creato in public/ solo dopo averlo visto: prima risponde con la pagina HTML. Si aspetta il JSON.
      for (let i = 0; i < 40; i++) { try { const r2 = await fetch(`/scene/${j.nome}.json?t=${Date.now()}`); if ((r2.headers.get('content-type') || '').includes('json')) break; } catch { /* riprova */ } await new Promise((r3) => setTimeout(r3, 150)); }
      await onOpen?.(j.nome);
      window.dispatchEvent(new CustomEvent('lyra-ripresa-salvata', { detail: { nome: j.nome } }));   // la Produzione la prende come origine
      setMsg(`Salvata come ${j.nome} (${j.chiavi} ${j.chiavi === 1 ? 'chiave' : 'chiavi'}) e riaperta: premi ↺ sotto il monitor per rivederla dall’inizio.`);
    } catch (e) { setMsg('Non salvata: ' + (e.message || e)); }
    setBusy(false);
  };
  const lati = (L, R) => !sym && R;
  const extraNomi = EXTRA_GR.map((g) => [g, ED.names.filter((n) => GROUPS.find(([x]) => x === g)[1].test(n) && !GROUPS.slice(0, GROUPS.findIndex(([x]) => x === g)).some(([, re]) => re.test(n)))]);

  return <section className="card st-vk">
    <div className="st-tl-head"><h2>Volto · microespressioni</h2><span>{chiavi.length} {chiavi.length === 1 ? 'chiave' : 'chiavi'}{VOLTO.dirty ? ' · modifiche non salvate' : ''}{SCENE.playing ? ' · in riproduzione' : ''}</span></div>
    <p className="st-vk-hint">Metti in pausa, clicca una parola o sposta il cursore, poi regola: Lyra reagisce subito. <b>＋ Aggiungi chiave</b> fissa il volto in quel punto, con salita e rientro morbidi. Durante le parole la bocca resta al lip-sync di Sara; nelle pause il sorriso è tuo.</p>
    <div className="st-vk-bar">
      <span className={'st-vk-mode' + (sel ? ' sel' : '')}>{sel ? `Modifichi la chiave delle ${num(sel.t, 2)} s` : VOLTO.bozza ? 'Bozza (visibile a scena ferma)' : 'Recitazione di base'}</span>
      <label><input type="checkbox" checked={sym} onChange={(e) => setSym(e.target.checked)} /> simmetrico</label>
      <label title="spegne tutte le chiavi: per confrontare con la recitazione di base"><input type="checkbox" checked={VOLTO.base} onChange={(e) => { VOLTO.base = e.target.checked; f((x) => x + 1); }} /> solo base</label>
    </div>
    {voceCambiata && <p className="st-vk-msg" style={{ color: '#ffd27a' }}>{voceCambiata}</p>}
    <div className="st-vk-grid">{CONTROLLI.map(([g, righe]) => <div key={g} className="st-vk-grp"><h3>{g}</h3>
      {righe.flatMap(([id, et, L, R, min, max]) => (lati(L, R)
        ? [slider(id + 'l', et + ' · sx', val(id, 'l'), (v) => setC(id, 'l', v), min, max), slider(id + 'r', et + ' · dx', val(id, 'r'), (v) => setC(id, 'r', v), min, max)]
        : [slider(id, et, typeof ctl[id] === 'object' && ctl[id] ? Math.max(ctl[id].l, ctl[id].r) : val(id), (v) => setC(id, null, v), min, max)]))}</div>)}</div>
    <details className="st-vk-more"><summary>Altri morph (gli stessi dell’Expression Editor)</summary>
      {extraNomi.map(([g, ns]) => ns.length > 0 && <div key={g} className="st-vk-grp"><h3>{g}</h3>{ns.map((n) => slider('x' + n, n, ctl.extra?.[n] || 0, (v) => setX(n, v), -1, 1))}</div>)}</details>
    <div className="st-vk-act">
      <button className="st-play" onClick={aggiungi} disabled={!!sel} title={sel ? 'deseleziona la chiave (↩ Volto di base) per crearne un’altra' : 'fissa i cursori come chiave al tempo del cursore'}>＋ Aggiungi chiave a {num(SCENE.t, 2)} s</button>
      <button className="st-ghost" onClick={base}>↩ Volto di base</button>
      <button className="st-ghost" onClick={salva} disabled={busy || (!VOLTO.dirty && !voceCambiata)} title={voceCambiata && !VOLTO.dirty ? 'conferma le chiavi sulla voce attuale (dopo averle riviste)' : undefined}>💾 Salva come nuova ripresa</button>
      <button className="st-ghost" onClick={annulla} disabled={!VOLTO.dirty}>↺ Annulla modifiche</button>
    </div>
    {sel && <div className="st-vk-sel">
      <div><span>Tempo</span><button onClick={() => setK('t', sel.t - 0.05)}>−0,05</button><input type="number" step="0.01" value={sel.t} onChange={(e) => setK('t', +e.target.value)} /><button onClick={() => setK('t', sel.t + 0.05)}>+0,05</button><button onClick={() => setK('t', SCENE.t)} title="porta la chiave al tempo del cursore">⇤ al cursore</button></div>
      <div><span>Salita</span><input type="number" step="0.05" min="0" value={sel.entrata ?? DEF.entrata} onChange={(e) => setK('entrata', +e.target.value)} />
        <span>Tenuta</span><input type="number" step="0.05" min="0" value={sel.tenuta ?? DEF.tenuta} onChange={(e) => setK('tenuta', +e.target.value)} />
        <span>Rientro</span><input type="number" step="0.05" min="0" value={sel.uscita ?? DEF.uscita} onChange={(e) => setK('uscita', +e.target.value)} /><small>fine a {num(fineChiave(sel), 2)} s</small></div>
      <div><span>Intensità</span><input type="range" min="0" max="1.5" step="0.01" value={sel.k ?? 1} onChange={(e) => setK('k', +e.target.value)} /><b>{Math.round(100 * (sel.k ?? 1))}%</b>
        <button className="st-ghost" onClick={cancella}>🗑 Cancella chiave</button></div>
    </div>}
    {chiavi.length > 0 && <div className="st-vk-list">{chiavi.map((c, i) => <button key={i} className={sel === c ? 'on' : ''} onClick={() => scegli(c)}>◆ {num(c.t, 2)} s · {descrivi(c)}{(c.k ?? 1) !== 1 ? ` · ${Math.round(100 * c.k)}%` : ''}</button>)}</div>}
    {msg && <div className="st-vk-msg">{msg}</div>}
  </section>;
}
