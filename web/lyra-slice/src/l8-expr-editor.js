// L8 Expression Editor — EE-1 (04/12, sperimentale, solo pagina di prova).
// Produce SOLO un insieme di pesi morph (ED.cur). La pagina lo innesta nel ciclo del volto:
//  - modalità 'iso'  (isolata): w = pesi dell'editor e basta; niente vita, sguardo, idle, blink, visemi, Human, P01.
//  - modalità 'ctx'  (in contesto): i pesi dell'editor prendono il posto dell'espressione corrente (EXP) nello stesso
//    writeFace di speech-life.js (la bocca cede ai visemi come per E0–E7); gli strati Human ricevono E0 come espressione,
//    così non aggiungono una seconda emozione. I sorrisi P01 vengono azzerati all'apertura.
// Le ricette originali (EXPRESSIONS, SMILES) sono solo COPIATE. Valori manuali = verità; i controlli artistici di EE-2
// saranno offset separati (ED.art), mai scritti dentro ED.cur.
import { createExpressions } from './speech-life.js';

const LS_DRAFT = 'lyra_ed_draft', LS_PRESETS = 'lyra_ed_presets';
const clone = (o) => JSON.parse(JSON.stringify(o || {}));
const nz = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => Math.abs(v) > 1e-4).map(([k, v]) => [k, +(+v).toFixed(4)]));
export const GROUPS = [['Occhi', /^eye/], ['Sopracciglia', /^brow/], ['Guance e naso', /^(cheek|nose)/], ['Bocca', /^mouth/], ['Mandibola', /^jaw/],
  ['Lingua', /^tongue/], ['Correttivi Lyra', /^LYRA_/], ['Visemi', /^viseme_/], ['Altro', /./]];

export const ED = {
  on: false, mode: 'iso', sym: true, onlyActive: false, showB: false,   // showB = mostra l'originale (confronto A/B)
  names: [], src: { name: 'E0 Neutro', w: {} }, cur: {}, art: {}, undo: [], redo: [],
  stats: '', E: null, presetName: '', status: '',
};

/** Pesi da scrivere in questo fotogramma (originale durante il confronto). */
ED.out = () => {
  const b = ED.showB ? ED.src.w : ED.cur, w = {};
  for (const n of ED.names) { const v = (b[n] || 0) + (ED.art[n] || 0); if (v) w[n] = v; }
  return w;
};
/** Modalità in contesto: E-like di speech-life (transizione + attenuazione della bocca nel parlato). */
ED.syncE = () => { if (!ED.E) return; const r = ED.E.recipes.ed; for (const k of ED.E.keys) r[k] = 0; Object.assign(r, ED.out()); };

let H = null;   // agganci della pagina: { sources(), model(), onOpen(), onClose(), stats() }
let root = null;

export function initExprEditor(hooks) { H = hooks; }
/** Nomi dei morph del modello caricato (unione dei dizionari). Chiamata dalla pagina al cambio di modello. */
export function setEditorNames(targets) {
  const s = new Set(); for (const m of targets) for (const n of Object.keys(m.morphTargetDictionary)) s.add(n);
  ED.names = [...s].sort();
  ED.E = createExpressions({ ed: Object.fromEntries(ED.names.map((n) => [n, 0])) }); ED.E.set('ed'); ED.syncE();
  if (ED.on) render();
}

// ---------- stato, undo/redo, bozza ----------
const snap = () => JSON.stringify({ cur: ED.cur, src: ED.src });
function pushUndo() { ED.undo.push(snap()); if (ED.undo.length > 200) ED.undo.shift(); ED.redo.length = 0; }
function restore(s) { const o = JSON.parse(s); ED.cur = o.cur; ED.src = o.src; changed(true); }
function changed(full) {
  ED.syncE();
  try { localStorage.setItem(LS_DRAFT, JSON.stringify({ src: ED.src, cur: nz(ED.cur), presetName: ED.presetName, t: Date.now() })); } catch {}
  if (full) render(); else refreshHeader();
}
function setVal(n, v) { ED.cur[n] = Math.max(-1, Math.min(1.5, +v || 0)); if (!ED.cur[n]) delete ED.cur[n]; }
function load(name, w, isPreset) {
  pushUndo(); ED.src = { name, w: clone(w) }; ED.cur = clone(w); ED.presetName = isPreset ? name : ''; ED.showB = false; changed(true);
}

// ---------- preset: localStorage + file (POST/GET /__preset → reports/lyra2/expr_presets/) ----------
const localPresets = () => { try { return JSON.parse(localStorage.getItem(LS_PRESETS) || '{}'); } catch { return {}; } };
async function listServer() { try { const r = await fetch('/__preset'); return r.ok ? (await r.json()).names || [] : []; } catch { return []; } }
function presetJSON(name) {
  return { name, versione: 1, modello: H.model(), sorgente: ED.src.name, salvato: new Date().toISOString(), pesi: nz(ED.cur) };
}
async function savePreset() {
  const name = (root.querySelector('#ed-name').value || '').trim().replace(/[^\w\-àèéìòù ]/g, '').replace(/\s+/g, '_');
  if (!name) { setStatus('scrivi un nome'); return; }
  const j = presetJSON(name), all = localPresets(); all[name] = j;
  try { localStorage.setItem(LS_PRESETS, JSON.stringify(all)); } catch {}
  let where = 'browser';
  try { const r = await fetch('/__preset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(j) }); if (r.ok) where = 'browser + file ' + (await r.json()).file; } catch {}
  ED.presetName = name; ED.src = { name, w: clone(j.pesi) }; changed(true); setStatus('salvato: ' + where);
}
async function loadPreset(name) {
  let j = null;
  try { const r = await fetch('/__preset?name=' + encodeURIComponent(name)); if (r.ok) j = await r.json(); } catch {}
  if (!j) j = localPresets()[name];
  if (!j) { setStatus('preset non trovato'); return; }
  load(j.name || name, j.pesi || {}, true); setStatus(`caricato ${name} (sorgente ${j.sorgente || '?'}, ${j.modello || '?'})`);
}
function exportFile() {
  const j = presetJSON(ED.presetName || ED.src.name), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' })); a.download = (j.name || 'lyra_expr') + '.json'; a.click();
}
function importFile(f) {
  const rd = new FileReader();
  rd.onload = () => { try { const j = JSON.parse(rd.result); load(j.name || f.name, j.pesi || j.weights || {}, true); setStatus('importato ' + f.name); } catch { setStatus('JSON non valido'); } };
  rd.readAsText(f);
}

// ---------- interfaccia (DOM semplice, pannello fisso a destra) ----------
const css = `#ed{position:fixed;top:0;right:0;width:380px;height:100vh;overflow:auto;background:rgba(10,14,20,.94);color:#dde;font:12px system-ui;z-index:40;padding:8px;box-sizing:border-box}
#ed button{font:12px system-ui;margin:1px;padding:2px 6px} #ed .on{outline:2px solid #7ff} #ed .g{margin-top:6px;color:#7ff;font-weight:bold;cursor:pointer}
#ed .r{display:grid;grid-template-columns:128px 1fr 58px 22px;gap:4px;align-items:center;margin:1px 0} #ed .r.mod label{color:#fc6} #ed .r label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ed input[type=number]{width:54px;background:#111;color:#fff;border:1px solid #445} #ed input[type=range]{width:100%} #ed .hint{color:#889;font-size:11px}
#ed select,#ed #ed-name{background:#111;color:#fff;border:1px solid #445;max-width:170px} #ed .st{color:#7ff;margin:4px 0;white-space:pre-wrap}`;
const closed = new Set(['Visemi', 'Lingua', 'Altro']);
function rowsFor(names) {
  const rows = [], used = new Set();
  for (const n of names) {
    if (used.has(n)) continue;
    const m = ED.sym && n.match(/^(.*)(Left|Right)$/), mate = m && (m[1] + (m[2] === 'Left' ? 'Right' : 'Left'));
    if (m && ED.names.includes(mate)) { used.add(n); used.add(mate); rows.push({ label: m[1] + ' L+R', keys: [m[1] + 'Left', m[1] + 'Right'] }); }
    else { used.add(n); rows.push({ label: n, keys: [n] }); }
  }
  return rows;
}
const act = (k) => Math.abs(ED.cur[k] || 0) > 1e-3 || Math.abs(ED.src.w[k] || 0) > 1e-3;
function render() {
  if (!root) return;
  const srcOpts = Object.keys(H.sources()).map((n) => `<option>${n}</option>`).join('');
  root.innerHTML = `<b>Expression Editor · EE-1</b> <button id="ed-x" title="chiudi l'editor (i valori restano in bozza)">✕</button>
  <div>Modello <b>${H.model()}</b> · ricetta di partenza: <b>${ED.src.name}</b>${ED.presetName ? ' (preset)' : ''}</div>
  <div>Carica ricetta <select id="ed-src">${srcOpts}</select> <button id="ed-load">Carica</button></div>
  <div><button id="ed-iso" class="${ED.mode === 'iso' ? 'on' : ''}" title="solo i pesi dell'editor: niente vita, sguardo, idle, blink, Human">Isolata</button><button id="ed-ctx" class="${ED.mode === 'ctx' ? 'on' : ''}" title="al posto dell'espressione corrente, con blink/Human/parlato attivi">In contesto</button>
   · <button id="ed-sym" class="${ED.sym ? 'on' : ''}">Simmetrica</button><button id="ed-lr" class="${!ED.sym ? 'on' : ''}">L / R</button>
   · <button id="ed-act" class="${ED.onlyActive ? 'on' : ''}">Solo attivi</button></div>
  <div><button id="ed-ab" class="${ED.showB ? 'on' : ''}" title="tasto B: mostra l'originale finché è attivo">${ED.showB ? '◀ ORIGINALE (B)' : 'Modificato · confronta (B)'}</button>
   <button id="ed-undo" ${ED.undo.length ? '' : 'disabled'} title="Ctrl+Z">↶ Annulla</button><button id="ed-redo" ${ED.redo.length ? '' : 'disabled'} title="Ctrl+Y">↷ Ripeti</button>
   <button id="ed-reset" title="tutti i morph ai valori della ricetta di partenza">↺ Ripristina ricetta</button><button id="ed-zero">Azzera tutto</button></div>
  <div>Vista <button id="ed-face">Volto</button><button id="ed-full">Figura</button> <button id="ed-hide" class="${document.getElementById('panel')?.style.display === 'none' ? 'on' : ''}" title="nasconde/mostra il pannello della pagina a sinistra (più spazio per il volto)">Nascondi pannello pagina</button></div>
  <div style="margin-top:4px">Preset <input id="ed-name" placeholder="nome" value="${ED.presetName}"> <button id="ed-save">Salva</button><br>
   <select id="ed-list"><option value="">— preset salvati —</option></select> <button id="ed-pload">Carica</button> <button id="ed-exp">Esporta file</button> <label><button id="ed-impb">Importa file</button><input id="ed-imp" type="file" accept=".json" style="display:none"></label></div>
  <div class="st" id="ed-st"></div><div class="st" id="ed-stats"></div>
  <div class="hint">Arancione = diverso dalla ricetta di partenza · ↺ = ripristina il singolo morph · numeri modificabili (−1…1,5)</div>
  <div id="ed-rows"></div>`;
  const rowsEl = root.querySelector('#ed-rows'); let html = '';
  for (const [g, re] of GROUPS) {
    const names = ED.names.filter((n) => re.test(n) && !GROUPS.slice(0, GROUPS.findIndex((x) => x[0] === g)).some(([, r2]) => r2.test(n)));
    let rows = rowsFor(names); if (ED.onlyActive) rows = rows.filter((r) => r.keys.some(act));
    if (!rows.length) continue;
    const isClosed = closed.has(g) && !ED.onlyActive;
    html += `<div class="g" data-g="${g}">${isClosed ? '▸' : '▾'} ${g} (${rows.length})</div>`;
    if (isClosed) continue;
    for (const r of rows) {
      const v = ED.cur[r.keys[0]] || 0, v2 = r.keys[1] ? (ED.cur[r.keys[1]] || 0) : v, mod = r.keys.some((k) => Math.abs((ED.cur[k] || 0) - (ED.src.w[k] || 0)) > 1e-4);
      const diff = r.keys[1] && Math.abs(v - v2) > 1e-4 ? ` title="L ${v.toFixed(2)} · R ${v2.toFixed(2)}"` : ` title="${r.keys.join(', ')}"`;
      html += `<div class="r${mod ? ' mod' : ''}" data-k="${r.keys.join(',')}"><label${diff}>${r.label}${r.keys[1] && Math.abs(v - v2) > 1e-4 ? ' ≠' : ''}</label>
        <input type="range" min="0" max="1" step="0.01" value="${v}"><input type="number" step="0.01" min="-1" max="1.5" value="${+v.toFixed(3)}"><button title="ripristina">↺</button></div>`;
    }
  }
  rowsEl.innerHTML = html || '<div class="hint">nessun morph attivo</div>';
  wire(); refreshHeader(); setStatus(ED.status); fillList();
}
async function fillList() {
  const sel = root?.querySelector('#ed-list'); if (!sel) return;
  const names = [...new Set([...(await listServer()), ...Object.keys(localPresets())])].sort();
  sel.innerHTML = '<option value="">— preset salvati —</option>' + names.map((n) => `<option>${n}</option>`).join('');
}
function setStatus(s) { ED.status = s; const e = root?.querySelector('#ed-st'); if (e) e.textContent = s; }
function refreshHeader() { const e = root?.querySelector('#ed-stats'); if (e) e.textContent = ED.stats; }
function wire() {
  const q = (s) => root.querySelector(s), on = (s, f) => q(s)?.addEventListener('click', f);
  on('#ed-x', () => closeExprEditor());
  on('#ed-load', () => { const n = q('#ed-src').value; load(n, H.sources()[n] || {}, false); setStatus('caricata la ricetta ' + n); });
  on('#ed-iso', () => { ED.mode = 'iso'; H.onMode?.(); render(); }); on('#ed-ctx', () => { ED.mode = 'ctx'; H.onMode?.(); render(); });
  on('#ed-sym', () => { ED.sym = true; render(); }); on('#ed-lr', () => { ED.sym = false; render(); });
  on('#ed-act', () => { ED.onlyActive = !ED.onlyActive; render(); });
  on('#ed-ab', () => { ED.showB = !ED.showB; changed(true); });
  on('#ed-undo', () => { if (!ED.undo.length) return; ED.redo.push(snap()); restore(ED.undo.pop()); });
  on('#ed-redo', () => { if (!ED.redo.length) return; ED.undo.push(snap()); restore(ED.redo.pop()); });
  on('#ed-reset', () => { pushUndo(); ED.cur = clone(ED.src.w); changed(true); });
  on('#ed-zero', () => { pushUndo(); ED.cur = {}; changed(true); });
  on('#ed-hide', () => { const p = document.getElementById('panel'); if (p) p.style.display = p.style.display === 'none' ? '' : 'none'; render(); });
  on('#ed-face', () => H.faceCam(true)); on('#ed-full', () => H.faceCam(false));
  on('#ed-save', savePreset); on('#ed-pload', () => { const n = q('#ed-list').value; if (n) loadPreset(n); });
  on('#ed-exp', exportFile); on('#ed-impb', () => q('#ed-imp').click());
  q('#ed-imp').addEventListener('change', (e) => { if (e.target.files[0]) importFile(e.target.files[0]); });
  root.querySelectorAll('.g').forEach((el) => el.addEventListener('click', () => { const g = el.dataset.g; closed.has(g) ? closed.delete(g) : closed.add(g); render(); }));
  root.querySelectorAll('.r').forEach((el) => {
    const keys = el.dataset.k.split(','), [rg, nb, bt] = [el.querySelector('[type=range]'), el.querySelector('[type=number]'), el.querySelector('button')];
    let drag = false;
    const apply = (v) => { if (ED.showB) { ED.showB = false; } for (const k of keys) setVal(k, v); };
    rg.addEventListener('input', () => { if (!drag) { pushUndo(); drag = true; } apply(rg.value); nb.value = (+rg.value).toFixed(2); el.classList.add('mod'); changed(false); });
    rg.addEventListener('change', () => { drag = false; changed(true); });
    nb.addEventListener('change', () => { pushUndo(); apply(nb.value); changed(true); });
    bt.addEventListener('click', () => { pushUndo(); for (const k of keys) { if (ED.src.w[k]) ED.cur[k] = ED.src.w[k]; else delete ED.cur[k]; } changed(true); });
  });
}
function onKey(e) {
  if (!ED.on || /input|select|textarea/i.test(e.target.tagName) && e.target.type !== 'range') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); root.querySelector('#ed-undo')?.click(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); root.querySelector('#ed-redo')?.click(); }
  else if (e.key.toLowerCase() === 'b' && !e.ctrlKey) { root.querySelector('#ed-ab')?.click(); }
}

export function openExprEditor() {
  if (ED.on) return;
  ED.on = true;
  if (!document.getElementById('ed-css')) { const st = document.createElement('style'); st.id = 'ed-css'; st.textContent = css; document.head.appendChild(st); }
  root = document.createElement('div'); root.id = 'ed'; document.body.appendChild(root);
  window.addEventListener('keydown', onKey);
  // bozza della sessione precedente: si riprende da sola (nessuna espressione persa)
  try { const d = JSON.parse(localStorage.getItem(LS_DRAFT) || 'null'); if (d && d.cur) { ED.src = d.src || ED.src; ED.cur = d.cur; ED.presetName = d.presetName || ''; ED.status = 'ripresa la bozza del ' + new Date(d.t).toLocaleString(); } } catch {}
  H.onOpen?.(); ED.syncE(); render(); setStatus(ED.status || 'pronto');
}
export function closeExprEditor() {
  if (!ED.on) return;
  ED.on = false; ED.showB = false; const pn = document.getElementById('panel'); if (pn) pn.style.display = ''; window.removeEventListener('keydown', onKey); root?.remove(); root = null; H.onClose?.();
}
/** Aggiornamento leggero dalla pagina (ogni ~0,5 s): FPS e morph attivi. */
export function editorStats(s) { ED.stats = s; refreshHeader(); }
