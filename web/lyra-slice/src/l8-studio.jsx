// L8 «Sala di ripresa» (19/12): comandi di riproduzione unici, indicatori sul monitor e timeline della scena aperta.
// Tutto legge lo Scene Player esistente (SCENE.t / SCENE.dur, play/pause/seek): nessuna logica di riproduzione nuova.
// La timeline è in sola lettura: voce (parole della timeline di Sara), corpo (gesti: entrata → fine del rilascio) e
// volto (preset della traccia espressioni, fino all'azione successiva); clic = vai a quel punto.
import { useEffect, useState } from 'react';
import { SCENE, pause as scenePause, seek as sceneSeek } from './l8-scene-player.js';

const tick = (ms) => { const [, f] = useState(0); useEffect(() => { const id = setInterval(() => f((x) => x + 1), ms); return () => clearInterval(id); }, []); };   // eslint-disable-line
const num = (x, d = 1) => x.toFixed(d).replace('.', ',');
const tc = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(1).padStart(4, '0')}`;
export const GESTI_NOMI = { presento: 'Mi presento', propongo: 'Ti propongo', due: 'Due possibilità', dettaglio: 'Un dettaglio', pensa: 'Ci penso' };
const nomeGesto = (g) => GESTI_NOMI[g.replace(/^v36b?_/, '')] || g.replace(/^v36b?_/, '').replace(/_/g, ' ');
const nomePreset = (p) => p.replace(/^LYRA_(v36b_)?/, '').replace(/^Signature_/, '').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Un solo gruppo di comandi: Riproduci/Pausa, ricomincia, cursore sul tempo effettivo della scena, chiudi. */
export function Transport({ onPlay, onRestart, onClose }) {
  tick(100);
  const on = SCENE.on, dur = on ? SCENE.dur : 0;
  return <><div className="st-transport">
    <button className="st-play" onClick={onPlay}>{on && SCENE.playing ? '⏸ Pausa' : '▶ Riproduci'}</button>
    <button className="st-ico" onClick={onRestart} title="ricomincia dall’inizio">↺</button>
    <input className="st-seek" type="range" min="0" max={dur || 1} step="0.01" value={on ? SCENE.t : 0} disabled={!on}
      onChange={(e) => { scenePause(); sceneSeek(+e.target.value); }} aria-label="posizione nella scena" />
    <span className="st-tc">{num(on ? SCENE.t : 0)} / {on ? num(dur) : '—'} s</span>
    <button className="st-ico" onClick={onClose} disabled={!on} title="chiude la scena: camera libera">✕</button>
  </div>{SCENE.err && <div className="st-err">⚠ {SCENE.err}</div>}</>;
}

/** Scritte sul monitor (non intercettano il mouse: la camera si ruota come prima). */
export function MonitorHud({ info }) {
  tick(250);
  const [titolo, sotto, modello = 'v36'] = info?.() || [];
  return <div className="st-hud" aria-hidden="true">
    <span className="st-hud-tl"><i />MONITOR</span>
    <span className="st-hud-tr">{SCENE.on && SCENE.frame916 ? '9:16 · ' : ''}LYRA {modello.toUpperCase()}</span>
    {titolo && <div className="st-hud-title"><small>{sotto}</small><b>{titolo}</b></div>}
    <span className="st-hud-bl">{tc(SCENE.on ? SCENE.t : 0)}</span>
  </div>;
}

/** Timeline della scena aperta (sola lettura, clic = vai a quel punto). */
export function SceneTimeline({ pronta }) {
  tick(100);
  const d = SCENE.on ? SCENE.data : null, clip = d?.tracce?.parlato?.find((p) => String(p.clip || '').startsWith('scene:'))?.clip;
  const [voce, setVoce] = useState({ clip: null, parole: [], fine: 0 });
  useEffect(() => {
    if (!clip || voce.clip === clip) return;
    fetch(`/l7a/scene/${clip.slice(6)}.timeline.json`).then((r) => r.json()).then((tl) => {
      const ph = (tl.phonemes || []).filter((p) => p.ph), fine = ph.length ? Math.max(...ph.map((p) => p.t + p.d)) : (tl.words?.at(-1)?.t || 0) + 0.4;
      setVoce({ clip, parole: (tl.words || []).map((w) => w.t), fine });
    }).catch(() => setVoce({ clip, parole: [], fine: 0 }));
  }, [clip]);   // eslint-disable-line
  if (!d) return <section className="card st-tl"><div className="st-tl-head"><h2>Timeline della scena</h2></div>
    <div className="st-empty">{pronta?.() ? <>▶ Riproduci avvia «{pronta()}» (l’ultima scena scelta). </> : null}Scegli una scena dal repertorio: qui compaiono voce, corpo e volto, con il punto in cui sei.</div></section>;

  const D = SCENE.dur || 1, X = (t) => `${Math.min(100, Math.max(0, (t / D) * 100))}%`, W = (a, b) => `${Math.max(0.4, ((b - a) / D) * 100)}%`;
  const tr = d.tracce || {};
  const voci = (tr.parlato || []).map((p) => ({ t: p.t, fine: p.t + (voce.clip === p.clip ? voce.fine : 0), parole: voce.clip === p.clip ? voce.parole.map((w) => p.t + w) : [] }));
  const corpo = [], cp = tr.corpo || [];
  cp.forEach((a, i) => {
    if (!a.gesto || a.gesto.endsWith('_rilascio') || !a.dur) return;
    const r = cp.slice(i + 1).find((b) => b.gesto === a.gesto + '_rilascio');
    corpo.push({ t: a.t, fine: r ? r.t + (r.dur || 0) : a.t + a.dur, nome: nomeGesto(a.gesto) });
  });
  const es = tr.espressioni || [], volto = [];
  es.forEach((a, i) => { if (!a.preset) return; const nx = es.slice(i + 1).find((b) => b.t > a.t); volto.push({ t: a.t, fine: nx ? nx.t + (nx.preset ? 0 : nx.dur || 0) : D, nome: nomePreset(a.preset) }); });   // fino al cambio successivo (se torna a riposo, fino alla fine del ritorno)
  const passo = D > 30 ? 5 : 2, segni = Array.from({ length: Math.floor(D / passo) + 1 }, (_, i) => i * passo);
  const vai = (e) => { const r = e.currentTarget.getBoundingClientRect(); scenePause(); sceneSeek(((e.clientX - r.left) / r.width) * D); };
  const riga = (nome, cls, blocchi) => <div className="st-tl-row"><span className={'st-tl-name ' + cls}><i />{nome}</span>
    <div className="st-tl-track" onClick={vai}>{blocchi}<span className="st-tl-head-line" style={{ left: X(SCENE.t) }} /></div></div>;

  return <section className="card st-tl">
    <div className="st-tl-head"><h2>Timeline della scena <small className="st-scn" title="file della scena aperta">{SCENE.name}</small></h2><span>{num(D)} s · {[voci.length && 'voce', corpo.length && 'corpo', volto.length && 'volto'].filter(Boolean).join(', ') || 'senza voce né gesti'}</span></div>
    <div className="st-tl-row st-tl-ruler"><span className="st-tl-name" /><div className="st-tl-track">{segni.map((s) => <span key={s} style={{ left: X(s) }}>{tc(s).slice(0, 5)}</span>)}</div></div>
    {voci.length > 0 && riga('Voce Sara', 'v', voci.map((v, i) => <span key={i} className="st-blk v" style={{ left: X(v.t), width: v.fine > v.t ? W(v.t, v.fine) : '0.6%' }}>
      {v.parole.map((w, j) => <i key={j} style={{ left: `${((w - v.t) / Math.max(0.01, v.fine - v.t)) * 100}%` }} />)}</span>))}
    {riga('Corpo', 'c', corpo.map((b, i) => <span key={i} className="st-blk c" style={{ left: X(b.t), width: W(b.t, b.fine) }} title={`${b.nome} · ${num(b.t, 2)}–${num(b.fine, 2)} s`}>{b.nome}</span>))}
    {riga('Volto', 'f', volto.map((b, i) => <span key={i} className="st-blk f" style={{ left: X(b.t), width: W(b.t, b.fine) }} title={`${b.nome} · da ${num(b.t, 2)} s`}>{b.nome}</span>))}
  </section>;
}
