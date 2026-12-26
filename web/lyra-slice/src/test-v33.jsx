// PAGINA DI PROVA L8 M3.0 — confronto GLB v32 / v33 (catena ossa completa). NON è il viewer ufficiale.
// V34 (04/12): selettori Modello v33/v34 e Luce Originale/V4.1 Realism, sul PC e in VR (senza ricaricare): ?glb=v34 · ?light=v41.
// ?glb=v33 (default) | v32 · ?vr=1 abilita "Entra in VR" (per la prova sul Quest).
// Ripete il comportamento del viewer (capelli, sguardo/testa/respiro, espressioni, blink, visemi) e aggiunge
// controlli di prova di braccio, gomito, polso, torsione dell'avambraccio, dita e coscia, con misure da console:
// window.__t33.{pose, reset, measure, twistRing, skirtCheck}
import { StrictMode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';   // 20/12 prova B: texture KTX2 (v37)
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { XR, createXRStore } from '@react-three/xr';
import * as THREE from 'three';
import { createAlive, aliveFlags } from './alive.js';
// L7-A (sperimentale): A = lip-sync acustico attuale, B = timeline temporizzata; stesso WAV e stesso modello
import { playFile, stopLip, updateLip, lipState, startMic } from './lipsync.js';   // startMic: «La mia voce in diretta» (come il viewer v32)
import { MIC, micStart, micStop, micCancel, micActive } from './mic-c1.js';   // L7 C1: microfono (sperimentale)
import { correggiAngoli } from './l8-bocca.js';
import { playSpeech, stopSpeech, speechWeights, speechState, loadClip, clipFile, evaluate, evaluateMix, previewAt, jawFromVowels } from './lipsync-it.js';
// varianti di taratura delle vocali (modalità B): [etichetta, guadagno vocali, mandibola]
const VARIANTS = [['V1 x1,0', 1, 0], ['V2 x1,3', 1.3, 0], ['V3 x1,6', 1.6, 0], ['V4 x1,3+mandibola', 1.3, 0.3]];
const setVariant = ([, g, j]) => { speechState.vowelGain = g; speechState.jaw = j; };
const variantName = () => (VARIANTS.find(([, g, j]) => g === speechState.vowelGain && j === speechState.jaw) || ['?'])[0];
// L7.5 (sperimentale): ricette E0–E7 dall'UNICA fonte (viewer ufficiale App.jsx, solo lettura) + "Vita nel parlato"
import { EXPRESSIONS } from './App.jsx';
import { LIFE_MODES, LIFE_ORDER, createExpressions, writeFace, buildLife, evalLife, createLife, createLifeRig } from './speech-life.js';
import { createP01Face, asymSmile, SMILES } from './l8-p01-face.js';
import { SCENE, FORMATI, camU, setCamU, orbita, initScenePlayer, sceneTick, sceneUndo, openScene, closeScene, seek as sceneSeek, play as scenePlay, pause as scenePause, toggle as sceneToggle, restart as sceneRestart, swapAB as sceneAB, reloadScene as sceneReload } from './l8-scene-player.js';   // L8 SCENA 01
import { SchedaP1 } from './l8-scheda-panel.jsx';
import { CopioneDaAudio } from './l8-copione-audio-panel.jsx';   // L8 20/12: copione da una registrazione (solo PC)   // L8 scheda di produzione P1 (18/12): solo server del PC
import { Transport, MonitorHud, SceneTimeline, VoltoEditor, voltoWrite, VOLTO } from './l8-studio.jsx';   // L8 19/12: «Sala di ripresa» (comandi unici, monitor, timeline)
import { REC, exportVideo, recSpeak, recSilence } from './l8-video-export.js';
import { GLBX, exportGLB } from './l8-glb-export.js';   // L8 20/12: GLB animato e parlato della ripresa (solo PC)   // L8 12/12: esportazione video della scena (solo PC)
import { ED, initExprEditor, setEditorNames, openExprEditor, closeExprEditor, editorStats } from './l8-expr-editor.js';
import { HE, initHairEditor, attachHair, openHairEditor, closeHairEditor, setHairStyle, fetchHairPreset, headCenterWorld, hairIsOriginal } from './l8-hair-editor.js';   // L8 HE-1   // L8 EE-1   // L8 P01-1: volto su comando (sperimentale)
import { BLINK_LAYERS, createHumanFace, FACE_LAYERS, createHumanEmotion, REF_LAYERS, REF_PARAMS, createRefBehaviors, MOUTH_LAYERS, createEmotionalMouth } from './human-face.js';   // L7.5 Human Realism: passo 1 palpebre, passo 2 volto, passo 3a comportamenti
const EXP = createExpressions(EXPRESSIONS);            // transizioni morbide + priorità della bocca durante il parlato
const setBlinkLayer = (l) => { if (BLINK_LAYERS[l]) state.blinkLayer = l; };   // 'l75' (baseline, predefinito) | 'natural'
const setFaceLayer = (l) => { if (FACE_LAYERS[l]) state.faceLayer = l; };     // passo 2: 'l75' (baseline, predefinito) | 'natural'
const HEMO = createHumanEmotion(EXPRESSIONS);           // profili emotivi (solo parte alta del volto)
const NOBROW = { out: {} };                             // vita senza l'alzata generica delle sopracciglia (la sostituisce il profilo)
// VR: un solo pulsante che scorre le 4 combinazioni (nessuna riga in più nel pannello)
const setRefLayer = (l) => { if (REF_LAYERS[l]) state.refLayer = l; };        // passo 3a: 'off' (predefinito) | 'video1' | 'video1d' (Distanza)
const setMouthLayer = (l) => { if (MOUTH_LAYERS[l]) state.mouthLayer = l; };  // passo 3b: 'off' (predefinito) | 'human'
const HUMAN_COMBOS = [['l75', 'l75', 'off', 'off'], ['natural', 'l75', 'off', 'off'], ['natural', 'natural', 'off', 'off'], ['natural', 'natural', 'video1', 'off'],
  ['natural', 'natural', 'video1d', 'off'], ['natural', 'natural', 'video1d', 'human'], ['l75', 'natural', 'off', 'off']];
const cycleHuman = () => {
  const i = HUMAN_COMBOS.findIndex(([b, f, r, m]) => b === state.blinkLayer && f === state.faceLayer && r === state.refLayer && m === state.mouthLayer);
  const [b, f, r, m] = HUMAN_COMBOS[(i + 1) % HUMAN_COMBOS.length]; setBlinkLayer(b); setFaceLayer(f); setRefLayer(r); setMouthLayer(m);
};
// tabellone: H = palpebre Human, V = volto Human, 1 = comportamenti Video 1, D = Video 1 — Distanza, B = bocca emotiva
const humanTag = () => (state.blinkLayer === 'natural' ? 'H' : '') + (state.faceLayer === 'natural' ? 'V' : '') + (state.refLayer === 'video1' ? '1' : state.refLayer === 'video1d' ? 'D' : '') + (state.mouthLayer === 'human' ? 'B' : '');
const LIFE = createLife();                             // modalità predefinita: Spenta (riferimento)
const tracks = new Map();                              // eventi di vita per clip, calcolati una volta
const trackFor = (clip) => { if (!tracks.has(clip.id)) tracks.set(clip.id, buildLife(clip.pkg)); return tracks.get(clip.id); };
const setExpr = (name) => { EXP.set(name); state.expr = name; };
const setLife = (m) => { LIFE.setMode(m); state.life = m; };
const clipId = (id, voice = state.voice) => (voice && voice !== 'elsa' ? `${voice}:${id}` : id);
async function speak(mode, id) { return speakClip(mode, clipId(id)); }
/** Stesso percorso per le frasi preregistrate e per quelle generate dal vivo (C0, id "live:<id>"). */
async function speakClip(mode, id) {
  stopSpeech(); stopLip();
  // la vita nel parlato segue l'orologio della timeline: c'è con bocca Mista o Precisa, non con "Dal suono" (solo volume)
  LIFE.setTrack(mode === 'A' ? null : trackFor(await loadClip(id)));
  if (mode === 'A') await playFile(await clipFile(id)); else await playSpeech(id, { mix: mode === 'M' });
  state.speech = { mode, id };
}
// stessa frase nelle tre modalità, una dopo l'altra (Spenta → Sobria → Espressiva); "Ferma" interrompe
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function compareModes(id) {
  const token = (state.cmpToken = (state.cmpToken || 0) + 1), prev = state.life;
  const mode = state.lipMode === 'A' ? 'M' : state.lipMode;
  for (const m of LIFE_ORDER) {
    if (state.cmpToken !== token) return;
    setLife(m); state.compare = `${LIFE_MODES[m].label} (${LIFE_ORDER.indexOf(m) + 1}/3)`;
    await speak(mode, id); await sleep(200);
    while (speechState.active && state.cmpToken === token) await sleep(100);
    await sleep(1000);
  }
  if (state.cmpToken === token) { state.compare = null; setLife(prev); }
}
// Passo 3a — ciclo di verifica automatico (per la registrazione sul Quest): Vita Sobria, bocca Mista, Frase 1.
//   1) +HVD (Distanza) · E1   2) +HVD · E6   3) +HV1 (Video 1) · E1   4) +HV (senza comportamenti) · E1 — frase, poi 6 s fermi
// Il tabellone mostra la fase ("V3a 1/3 …"). "Ferma" interrompe. Alla fine si ripristinano le impostazioni di prima.
const VERIFY_3A = [['E1 Sorriso', 'video1d', 'off', '1/4 E1 +HVD'], ['E6 Preoccupata', 'video1d', 'off', '2/4 E6 +HVD'], ['E1 Sorriso', 'video1', 'off', '3/4 E1 +HV1'], ['E1 Sorriso', 'off', 'off', '4/4 E1 +HV']];
// Passo 3b — stesso schema: Bocca emotiva Human contro Off, con la variante approvata +HVD, stessa frase e stessi WAV.
const VERIFY_3B = [['E1 Sorriso', 'video1d', 'human', '1/5 E1 +HVDB'], ['E1 Sorriso', 'video1d', 'off', '2/5 E1 +HVD'],
  ['E3 Entusiasta', 'video1d', 'human', '3/5 E3 +HVDB'], ['E3 Entusiasta', 'video1d', 'off', '4/5 E3 +HVD'], ['E6 Preoccupata', 'video1d', 'human', '5/5 E6 +HVDB']];
async function runVerify(list, tag) {
  const token = (state.cmpToken = (state.cmpToken || 0) + 1);
  const prev = { life: state.life, expr: state.expr, b: state.blinkLayer, f: state.faceLayer, r: state.refLayer, m: state.mouthLayer, lip: state.lipMode };
  const alive = () => state.cmpToken === token;
  stopSpeech(); stopLip(); state.speech = null;
  setLife('sobria'); state.lipMode = 'M'; setBlinkLayer('natural'); setFaceLayer('natural');
  for (let s = 3; s > 0; s--) { if (!alive()) return; state.compare = `${tag} via tra ${s} s`; await sleep(1000); }
  for (const [expr, ref, mouth, label] of list) {
    if (!alive()) return;
    setRefLayer(ref); setMouthLayer(mouth); setExpr(expr); state.compare = `${tag} ${label}`;
    await sleep(2000);                                   // espressione stabile prima di parlare
    if (!alive()) return;
    await speak('M', 'it01'); await sleep(200);
    while (speechState.active && alive()) await sleep(100);
    for (let s = 6; s > 0 && alive(); s--) { state.compare = `${tag} ${label.slice(0, 3)} fermi ${s}s`; await sleep(1000); }
  }
  if (!alive()) return;
  state.compare = `${tag} finita`; await sleep(2500);
  if (!alive()) return;
  state.compare = null; setLife(prev.life); setExpr(prev.expr); setBlinkLayer(prev.b); setFaceLayer(prev.f); setRefLayer(prev.r); setMouthLayer(prev.m); state.lipMode = prev.lip;
}
const runVerify3a = () => runVerify(VERIFY_3A, 'V3a');
const runVerify3b = () => runVerify(VERIFY_3B, 'V3b');
// ---- V34 (04/12): VALIDAZIONE DINAMICA — un solo ciclo automatico (~3 min, PC e Quest) che richiama solo funzioni esistenti:
// riposo · E0–E7 · sorrisi D/E (+0,65 con v34) · blink/occhiolino · Sara + lip-sync · Human Realism (preset approvato) ·
// testa e sguardo · pose A1/idle/A2/A3/R22/B3_a · prestazioni v34 contro v33 (stessa scena e stessa luce, cambio modello automatico).
// <PerfMeter/> registra FPS medi/minimi, draw call e triangoli per fase in PERF.log; a fine ciclo: window.__val + console.table.
// "Ferma" interrompe (stesso gettone dei cicli 3a/3b).
const PERF = { fps: 0, calls: 0, tris: 0, phase: null, log: {} };
const VAL = { summary: '', results: null };
async function runValidation() {
  const token = (state.cmpToken = (state.cmpToken || 0) + 1), ok = () => state.cmpToken === token;
  const T = () => window.__t33, F = () => window.__p01f, N = 9; let k = 0;
  const prev = { life: state.life, expr: state.expr, b: state.blinkLayer, f: state.faceLayer, r: state.refLayer, m: state.mouthLayer, lip: state.lipMode };
  const wait = async (sec) => { for (let i = 0; i < sec * 10; i++) { if (!ok()) throw 0; await sleep(100); } };
  const show = (label, tag) => { if (!ok()) throw 0; PERF.phase = `${state.model}:${tag}`; state.compare = `VAL ${k}/${N} ${label}`; };
  const talk = async (id) => { await speak('M', id); await sleep(200); while (speechState.active && ok()) await sleep(100); if (!ok()) throw 0; };
  const base = () => { F()?.reset(); if (T()) { T().idle.on = false; T().setPosture(null); } setExpr(EXP.names[0]); setLife('off');
    setBlinkLayer('l75'); setFaceLayer('l75'); setRefLayer('off'); setMouthLayer('off'); state.lipMode = 'M'; };
  const swap = async (m) => { const s0 = T()?.scene; chooseModel(m, true); while (T()?.scene === s0 && ok()) await sleep(200); await wait(2.5); };
  const model0 = state.model, other = model0 === 'v34' ? 'v33' : 'v34';
  try {
    stopSpeech(); stopLip(); state.speech = null; PERF.log = {}; VAL.summary = ''; base();
    for (let s = 3; s > 0; s--) { if (!ok()) return; state.compare = `VAL via tra ${s} s`; await sleep(1000); }
    k = 1; show('ricetta riposo', 'riposo'); F()?.setSmile('riposo', 0.8); await wait(4);
    k = 2; F()?.setSmile('off', 0.4);
    for (const n of EXP.names) { show(n.slice(0, 20), 'espressioni'); setExpr(n); await wait(2.5); }
    setExpr(EXP.names[0]);
    k = 3; show(`sorriso D${state.model === 'v34' ? ' +0,65' : ''}`, 'sorrisi'); F()?.setSmile('d_denti', 1.2); await wait(4);
    show(`sorriso E${state.model === 'v34' ? ' +0,65' : ''}`, 'sorrisi'); F()?.setSmile('d_denti2', 0.8); await wait(4);
    F()?.setSmile('off', 0.6); await wait(1);
    k = 4; setBlinkLayer('natural'); show('blink naturale', 'blink'); await wait(4);
    show('occhiolino sx', 'blink'); F()?.winkCmd('l'); await wait(1.5); show('occhiolino dx', 'blink'); F()?.winkCmd('r'); await wait(1.5);
    k = 5; setBlinkLayer('l75'); show('Sara · bocca mista', 'parlato'); await talk('it01'); await wait(1);
    k = 6; liveApplyPreset(); setExpr(EXP.names[1]); show('Human +HVDB · Sobria', 'human'); await wait(1.5); await talk('it02'); await wait(3);
    base();
    k = 7; show('testa → sx 5°', 'testa'); F()?.setTilt(5); await wait(2); show('testa → dx 5°', 'testa'); F()?.setTilt(-5); await wait(2);
    F()?.setTilt(0); show('sguardo: muoviti, ti segue', 'testa'); await wait(5);
    k = 8; for (const [p, l, sec] of [['A1', 'A1', 3], ['A1', 'A1 + idle', 5], ['A2', 'A2 naturale', 4], ['A3', 'A3 presentatrice', 4], ['P01_B1_R22', 'R22 mani gonna', 4], ['P01_B3_a', 'B3_a pensosa', 4], [null, 'riposo', 2]]) {
      show(l, 'pose'); T().idle.on = l === 'A1 + idle'; T().setPosture(p); await wait(sec);
    }
    T().idle.on = false;
    k = 9; base(); show(`prestazioni ${state.model}`, 'prestazioni'); await wait(6);
    state.compare = `VAL ${k}/${N} carico ${other}…`; PERF.phase = null; await swap(other); base();
    show(`prestazioni ${other}`, 'prestazioni'); await wait(6);
    PERF.phase = null; state.compare = `VAL ${k}/${N} torno a ${model0}…`; await swap(model0);
    const sum = {};
    for (const [ph, L] of Object.entries(PERF.log)) sum[ph] = { fps: +(L.n / L.t).toFixed(1), fpsMin: Math.round(L.min), drawCall: L.calls, triangoli: L.tris };
    VAL.results = sum; window.__val = sum; console.table(sum);
    const f = (m) => sum[`${m}:prestazioni`]?.fps ?? '–';
    VAL.summary = `v34 ${f('v34')} / v33 ${f('v33')} fps`;
    state.compare = `VAL fine · ${VAL.summary}`; await wait(8);
  } catch (e) { if (e !== 0) { state.compare = `VAL errore: ${String(e?.message || e).slice(0, 18)}`; console.error(e); } }
  finally {
    PERF.phase = null;
    if (ok()) { state.compare = null; setLife(prev.life); setExpr(prev.expr); setBlinkLayer(prev.b); setFaceLayer(prev.f); setRefLayer(prev.r); setMouthLayer(prev.m); state.lipMode = prev.lip; }
  }
}
// ---- L8 diagnosi capelli (05/12): v34 + capelli del GLB · V5.2 senza acconciatura · V5.2 + v1_ok_rifinito (luce V4.1, riposo) ----
// Stesse regole della diagnosi FPS: 5 s di stabilizzazione dopo ogni cambio, misura 8 s. Alla fine si ripristinano capelli,
// acconciatura e luce di partenza. Risultati: tabellone VR, pannello PC, file in reports/lyra2/diag/ (POST /__diag).
async function runHairDiag() {
  const token = (state.cmpToken = (state.cmpToken || 0) + 1), ok = () => state.cmpToken === token;
  const T = () => window.__t33, F = () => window.__p01f;
  const prev = { hair: HAIR.mode, style: JSON.parse(JSON.stringify(HE.style)), name: HE.presetName, life: state.life, expr: state.expr, light: state.light };
  const wait = async (sec) => { for (let i = 0; i < sec * 10; i++) { if (!ok()) throw 0; await sleep(100); } };
  const CONF = [['v34', null, 'v34 GLB'], ['v52', null, 'V5.2'], ['v52', 'v1_ok_rifinito', 'V5.2+rif']];
  try {
    stopSpeech(); stopLip(); state.speech = null; PERF.phase = null; PERF.log = {}; DIAG.lines = null; DIAG.file = '';
    if (state.model !== 'v34') { state.compare = 'DIAG cap carico v34…'; const s0 = T()?.scene; chooseModel('v34', true); while (T()?.scene === s0 && ok()) await sleep(200); }
    const rif = await fetchHairPreset('v1_ok_rifinito'); if (!rif) throw new Error('preset v1_ok_rifinito non trovato');
    F()?.reset(); if (T()) { T().idle.on = false; T().setPosture(null); } setExpr(EXP.names[0]); setLife('off'); chooseLight('v41');
    for (let s = 3; s > 0; s--) { if (!ok()) return; state.compare = `DIAG cap via tra ${s} s`; await sleep(1000); }
    for (const [i, [h, st, lab]] of CONF.entries()) {
      chooseHair(h); setHairStyle(st ? rif.stile || {} : {}, st || '');
      state.compare = `DIAG cap ${i + 1}/3 ${lab} stabilizzo`; await wait(5);
      PERF.phase = `v34|v41|${lab}`; state.compare = `DIAG cap ${i + 1}/3 ${lab} misura 8 s`; await wait(8); PERF.phase = null;
    }
    const res = {};
    for (const [k, L] of Object.entries(PERF.log)) {
      const ft = L.dts.map((d) => d * 1000);
      res[k] = { fps: +(L.n / L.t).toFixed(1), ftMs: +(1000 * L.t / L.n).toFixed(2), ftP95: +pct(ft, 0.95).toFixed(2), ftMax: +Math.max(...ft).toFixed(1),
        cpuMs: +(L.cpu.reduce((a, b) => a + b, 0) / Math.max(1, L.cpu.length)).toFixed(2), frames: L.n, drawCall: L.calls, triangoli: L.tris };
    }
    const sess = window.__glr?.xr?.getSession?.();
    const out = { tipo: 'diagnosi capelli', data: new Date().toISOString(), ua: navigator.userAgent, xr: sess ? (sess.environmentBlendMode === 'opaque' ? 'VR' : 'AR') : 'no',
      frameRate: sess?.frameRate ?? null, note: 'v34, luce V4.1, riposo; 5 s stabilizzazione + 8 s misura per configurazione', risultati: res };
    window.__diag = out; console.table(res);
    DIAG.title = 'capelli fps/ft/p95/cpu';
    DIAG.lines = CONF.map(([, , lab]) => { const r = res[`v34|v41|${lab}`] || {}; return `${lab.padEnd(9)} ${r.fps | 0} fps ft ${r.ftMs ?? '–'} p95 ${r.ftP95 ?? '–'} cpu ${r.cpuMs ?? '–'}`; });
    state.compare = 'DIAG salvo…';
    try { const r = await fetch('/__diag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) }); DIAG.file = (await r.json()).file || 'non salvato'; }
    catch { DIAG.file = 'non salvato'; }
  } catch (e) { if (e !== 0) { state.compare = `DIAG errore: ${String(e?.message || e).slice(0, 18)}`; console.error(e); await sleep(3000); } }
  finally {
    PERF.phase = null;
    if (ok()) { state.compare = null; chooseHair(prev.hair); setHairStyle(prev.style, prev.name); chooseLight(prev.light); setLife(prev.life); setExpr(prev.expr); }
  }
}
// ---- L8 diagnosi FPS (04/12): 4 configurazioni (v33/v34 × luce Originale/V4.1) × riposo, sorriso D, sorriso E ----
// Stesse condizioni (idle, vita, parlato spenti; stessa posa). Escluse dalla misura: caricamento, 5 s di stabilizzazione
// dopo ogni cambio, 1,5 s di transizione di ogni sorriso. Misura 8 s per fase: FPS medi, frame time medio/p95/max,
// CPU JS del fotogramma (da inizio useFrame a fine gl.render). GPU: solo se il browser espone il timer (di solito no in XR).
// Risultati: tabellone VR, pannello PC, window.__diag, localStorage 'lyra_diag_last' e file in reports/lyra2/diag/ (POST /__diag).
const DIAG = { lines: null, file: '', meta: {}, title: 'fps rip/D/E' };
const pct = (a, q) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
async function runDiag() {
  const token = (state.cmpToken = (state.cmpToken || 0) + 1), ok = () => state.cmpToken === token;
  const T = () => window.__t33, F = () => window.__p01f;
  const prev = { life: state.life, expr: state.expr, b: state.blinkLayer, f: state.faceLayer, r: state.refLayer, m: state.mouthLayer, lip: state.lipMode, light: state.light };
  const wait = async (sec) => { for (let i = 0; i < sec * 10; i++) { if (!ok()) throw 0; await sleep(100); } };
  const base = () => { F()?.reset(); if (T()) { T().idle.on = false; T().setPosture(null); } setExpr(EXP.names[0]); setLife('off');
    setBlinkLayer('l75'); setFaceLayer('l75'); setRefLayer('off'); setMouthLayer('off'); state.lipMode = 'M'; };
  const CONF = [['v33', 'orig'], ['v33', 'v41'], ['v34', 'orig'], ['v34', 'v41']];
  const PH = [['riposo', () => F()?.setSmile('riposo', 0.8)], ['D', () => F()?.setSmile('d_denti', 1.2)], ['E', () => F()?.setSmile('d_denti2', 0.8)]];
  try {
    stopSpeech(); stopLip(); state.speech = null; PERF.phase = null; PERF.log = {}; DIAG.lines = null; DIAG.file = ''; DIAG.title = 'fps rip/D/E'; base();
    for (let s = 3; s > 0; s--) { if (!ok()) return; state.compare = `DIAG via tra ${s} s`; await sleep(1000); }
    for (const [i, [m, l]] of CONF.entries()) {
      const tag = `${i + 1}/4 ${m}·${LIGHTS[l].short}`;
      if (state.model !== m) { state.compare = `DIAG ${tag} carico…`; const s0 = T()?.scene; chooseModel(m, true); while (T()?.scene === s0 && ok()) await sleep(200); }
      chooseLight(l); base(); state.compare = `DIAG ${tag} stabilizzo`; await wait(5);
      for (const [p, apply] of PH) {
        apply(); state.compare = `DIAG ${tag} ${p} transizione`; await wait(1.5);
        PERF.phase = `${m}|${l}|${p}`; state.compare = `DIAG ${tag} ${p} misura 8 s`; await wait(8); PERF.phase = null;
      }
      F()?.setSmile('off', 0.4);
    }
    const res = {};
    for (const [k, L] of Object.entries(PERF.log)) {
      const ft = L.dts.map((d) => d * 1000);
      res[k] = { fps: +(L.n / L.t).toFixed(1), ftMs: +(1000 * L.t / L.n).toFixed(2), ftP95: +pct(ft, 0.95).toFixed(2), ftMax: +Math.max(...ft).toFixed(1),
        cpuMs: +(L.cpu.reduce((a, b) => a + b, 0) / Math.max(1, L.cpu.length)).toFixed(2), cpuP95: +pct(L.cpu, 0.95).toFixed(2),
        frames: L.n, drawCall: L.calls, triangoli: L.tris };
    }
    const sess = window.__glr?.xr?.getSession?.();
    const out = { data: new Date().toISOString(), ua: navigator.userAgent, xr: sess ? (sess.environmentBlendMode === 'opaque' ? 'VR' : 'AR') : 'no',
      frameRate: sess?.frameRate ?? null, frameRates: sess?.supportedFrameRates ? [...sess.supportedFrameRates] : null, gpuTimer: DIAG.meta.gpuTimer ?? null,
      note: 'misura 8 s per fase dopo 5 s di stabilizzazione e 1,5 s di transizione; cpuMs = JS del fotogramma fino a fine gl.render', risultati: res };
    window.__diag = out; console.table(res);
    try { localStorage.setItem('lyra_diag_last', JSON.stringify(out)); } catch {}
    const g = (m, l, p) => res[`${m}|${l}|${p}`] || {};
    DIAG.lines = CONF.map(([m, l]) => `${m.slice(1)}·${LIGHTS[l].short.padEnd(4)} ${g(m, l, 'riposo').fps | 0}/${g(m, l, 'D').fps | 0}/${g(m, l, 'E').fps | 0} p95D ${g(m, l, 'D').ftP95 ?? '–'} cpuD ${g(m, l, 'D').cpuMs ?? '–'}`);
    state.compare = 'DIAG salvo…';
    try { const r = await fetch('/__diag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) }); DIAG.file = (await r.json()).file || 'non salvato'; }
    catch { DIAG.file = 'non salvato (solo localStorage)'; }
  } catch (e) { if (e !== 0) { state.compare = `DIAG errore: ${String(e?.message || e).slice(0, 18)}`; console.error(e); await sleep(3000); } }
  finally {
    PERF.phase = null;
    if (ok()) { state.compare = null; F()?.setSmile('off', 0.4); chooseLight(prev.light); setLife(prev.life); setExpr(prev.expr); setBlinkLayer(prev.b); setFaceLayer(prev.f); setRefLayer(prev.r); setMouthLayer(prev.m); state.lipMode = prev.lip; }
  }
}
// ---- 12/12 notte: TEST v36 (Debug VR) — solo il modello, la luce e i capelli caricati, nessun cambio di GLB (~35 s) ----
// Sei fasi, ognuna 1,5 s di transizione + 4 s di misura: riposo · Smile 70% · Smirk · Wink · Presenza R22 · Sara parla.
// Le diagnosi storiche (v33/v34, luci, capelli, validazione v34) restano nell'archivio del PC. Risultati: tabellone VR + reports/lyra2/diag/.
async function runTest36() {
  ripFree();   // prima di prendere il gettone: speakStop() lo incrementa e annullerebbe il test
  const token = (state.cmpToken = (state.cmpToken || 0) + 1), ok = () => state.cmpToken === token;
  const T = () => window.__t33, F = () => window.__p01f;
  const wait = async (sec) => { for (let i = 0; i < sec * 10; i++) { if (!ok()) throw 0; await sleep(100); } };
  const smile70 = await ripPreset('LYRA_Signature_Smile_70'), smirk = await ripPreset('LYRA_Signature_Smirk');
  const PH = [['riposo', () => {}], ['Smile 70', () => F()?.setSmile(smile70, 0.8, 'Signature Smile 70%')], ['Smirk', () => F()?.setSmile(smirk, 0.6, 'Signature Smirk')],
    ['Wink', () => { F()?.reset(); F()?.winkCmd('l'); }], ['R22', () => { F()?.reset(); T()?.setPosture('P01_B1_R22'); }], ['Sara', () => { T()?.setPosture(null); say('it01'); }]];
  try {
    PERF.phase = null; PERF.log = {}; DIAG.lines = null; DIAG.file = '';
    F()?.reset(); if (T()) { T().idle.on = false; T().setPosture(null); } setExpr(EXP.names[0]); RIP.expr = 'neutra'; RIP.pose = null;
    for (let s = 3; s > 0; s--) { if (!ok()) return; state.compare = `DIAG modello ${state.model} via tra ${s} s`; await sleep(1000); }
    for (const [i, [p, apply]] of PH.entries()) {
      apply(); state.compare = `DIAG modello ${state.model} ${i + 1}/6 ${p}`; await wait(p === 'Wink' ? 0.2 : 1.5);
      PERF.phase = `${state.model}|${p}`; await wait(4); PERF.phase = null;
    }
    const res = {};
    for (const [k, L] of Object.entries(PERF.log)) {
      const ft = L.dts.map((d) => d * 1000);
      res[k] = { fps: +(L.n / L.t).toFixed(1), fpsMin: Math.round(L.min), ftP95: +pct(ft, 0.95).toFixed(1), cpuMs: +(L.cpu.reduce((a, b) => a + b, 0) / Math.max(1, L.cpu.length)).toFixed(2),
        frames: L.n, drawCall: L.calls, triangoli: L.tris };
    }
    const sess = window.__glr?.xr?.getSession?.();
    const out = { tipo: 'test v36', data: new Date().toISOString(), ua: navigator.userAgent, xr: sess ? (sess.environmentBlendMode === 'opaque' ? 'VR' : 'AR') : 'no',
      frameRate: sess?.frameRate ?? null, modello: state.model, luce: state.light, capelli: HAIR.mode, acconciatura: HE.presetName || null,
      note: '1,5 s di transizione + 4 s di misura per fase, nessun cambio di modello', risultati: res };
    window.__diag = out; console.table(res);
    DIAG.title = `${state.model} fps/min/p95`;
    DIAG.lines = PH.map(([p]) => { const r = res[`${state.model}|${p}`] || {}; return `${p.padEnd(8)} ${r.fps | 0} min ${r.fpsMin ?? '–'} p95 ${r.ftP95 ?? '–'}`; });
    const r0 = res[`${state.model}|riposo`]; if (r0) DIAG.lines.push(`dc ${r0.drawCall} · tri ${Math.round(r0.triangoli / 1000)}k`);
    state.compare = 'DIAG salvo…';
    try { const r = await fetch('/__diag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) }); DIAG.file = (await r.json()).file || 'non salvato'; }
    catch { DIAG.file = 'non salvato'; }
  } catch (e) { if (e !== 0) { state.compare = `DIAG errore: ${String(e?.message || e).slice(0, 18)}`; console.error(e); await sleep(3000); } }
  finally { PERF.phase = null; if (ok()) { state.compare = null; speakStop(); F()?.reset(); T()?.setPosture(null); } }
}
// ---- 18/12: TEST SCENE (Debug VR) — FPS durante la riproduzione intera delle scene approvate (~60 s) ----
// R2 v6 «Mi presento» (con la voce di Sara) e catalogo regia B con saccadi, uno dopo l'altro, dall'inizio alla fine.
// Misura per tutta la durata di ogni scena (esclusi caricamento e 1 s iniziale). Risultati: tabellone VR + reports/lyra2/diag/.
async function runTestScene() {
  ripFree();   // prima di prendere il gettone (speakStop lo incrementa)
  const token = (state.cmpToken = (state.cmpToken || 0) + 1), ok = () => state.cmpToken === token;
  const wait = async (sec) => { for (let i = 0; i < sec * 10; i++) { if (!ok()) throw 0; await sleep(100); } };
  const SC = [['scena02_r2_sig_presento_v6', 'R2 v6'], ['gesti_v36b_regia_catalogo_saccadi', 'Gesti B'], ['gesti_v36c_catalogo_v2', 'v36c']];   // 20/12: + catalogo v36c (prova Quest); le prime due come il 18/12
  try {
    PERF.phase = null; PERF.log = {}; DIAG.lines = null; DIAG.file = ''; window.__sceneGlb = null;
    for (let s = 3; s > 0; s--) { if (!ok()) return; state.compare = `DIAG scene via tra ${s} s`; await sleep(1000); }
    for (const [i, [name, lab]] of SC.entries()) {
      state.compare = `DIAG scene ${state.model} ${i + 1}/${SC.length} ${lab} carico…`; await openScene(name); sceneRestart();   // sempre da 0 (con la scena già aperta openScene non azzera il tempo)
      await wait(1); PERF.phase = `${state.model}|${lab}`; state.compare = `DIAG scene ${state.model} ${i + 1}/${SC.length} ${lab} misura`;
      while (SCENE.playing && SCENE.name === name) { if (!ok()) throw 0; await sleep(100); }
      PERF.phase = null;
    }
    const res = {};
    for (const [k, L] of Object.entries(PERF.log)) {
      const ft = L.dts.map((d) => d * 1000);
      res[k] = { fps: +(L.n / L.t).toFixed(1), fpsMin: Math.round(L.min), ftP95: +pct(ft, 0.95).toFixed(1), ftP99: +pct(ft, 0.99).toFixed(1), ftMax: +Math.max(...ft).toFixed(1),
        oltre20ms: ft.filter((x) => x > 20).length, cpuMs: +(L.cpu.reduce((a, b) => a + b, 0) / Math.max(1, L.cpu.length)).toFixed(2),
        secondi: +L.t.toFixed(1), frames: L.n, drawCall: L.calls, triangoli: L.tris };
    }
    const sess = window.__glr?.xr?.getSession?.();
    const out = { tipo: 'test scene', data: new Date().toISOString(), ua: navigator.userAgent, xr: sess ? (sess.environmentBlendMode === 'opaque' ? 'VR' : 'AR') : 'no',
      frameRate: sess?.frameRate ?? null, modello: state.model, luce: state.light, capelli: HAIR.mode, acconciatura: HE.presetName || null, interp: SCENE.interpFix ? 'v2' : 'v1',
      note: 'riproduzione intera di ogni scena (esclusi caricamento e 1 s iniziale); oltre20ms = fotogrammi sopra 20 ms', risultati: res,
      // 20/12 prova B: formati compressi che il dispositivo accetta (UASTC → ASTC se astcSupported) e download dei file del modello (Resource Timing)
      ktx2: window.__ktx2?.workerConfig ?? null,
      // 21/12: formato GPU effettivo delle texture dei materiali (37808 = ASTC 4×4, 36492 = BC7, 33776/33779 = S3TC; conteggio per uso nei materiali)
      formatiTexture: (() => { const s = {}; window.__t33?.scene?.traverse((o) => { for (const m of (o.material ? [].concat(o.material) : [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'emissiveMap']) { const t = m[k]; if (!t) continue; const f = t.isCompressedTexture ? String(t.format) : 'non compresse'; s[f] = (s[f] || 0) + 1; } }); return s; })(),
      download: performance.getEntriesByType('resource').filter((e) => /\.glb$|\.ktx2$|capelli_v5\d_\w+\.webp$/.test(e.name)).map((e) => ({ file: e.name.split('/').pop(), ms: Math.round(e.duration), byte: e.transferSize || e.encodedBodySize })) };
    window.__diag = out; console.table(res);
    DIAG.title = `${state.model} scene fps/min/p95`;
    DIAG.lines = SC.map(([, lab]) => { const r = res[`${state.model}|${lab}`] || {}; return `${lab.padEnd(7)} ${r.fps | 0} min ${r.fpsMin ?? '–'} p95 ${r.ftP95 ?? '–'}`; });
    const r0 = res[`${state.model}|R2 v6`]; if (r0) DIAG.lines.push(`dc ${r0.drawCall} · tri ${Math.round(r0.triangoli / 1000)}k`);
    state.compare = 'DIAG salvo…';
    try { const r = await fetch('/__diag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) }); DIAG.file = (await r.json()).file || 'non salvato'; }
    catch { DIAG.file = 'non salvato'; }
  } catch (e) { if (e !== 0) { state.compare = `DIAG errore: ${String(e?.message || e).slice(0, 18)}`; console.error(e); await sleep(3000); } }
  finally { PERF.phase = null; if (ok()) state.compare = null; }
}
// ---- 20/12 PROVA A: TEST FREQUENZA (Debug VR) — 120 contro 72 Hz nella STESSA sessione VR (stessa posizione, stessa inquadratura) ----
// Ordine ABAB (120, 72, 120, 72) per non confondere la frequenza con il riscaldamento del visore. Per ogni giro: R2 v6 «Mi presento»
// (parlata, con Signature Smile 70%) e catalogo gesti v36c, riprodotti per intero. Prima di ogni giro: updateTargetFrameRate(hz) e
// lettura di session.frameRate (frequenza applicata) + intervallo mediano misurato (frequenza osservata). Scatti = fotogrammi oltre
// 1,5 volte l'intervallo della frequenza chiesta. Alla fine la sessione torna alla frequenza più alta (come all'ingresso).
async function runTestHz() {
  ripFree();
  const token = (state.cmpToken = (state.cmpToken || 0) + 1), ok = () => state.cmpToken === token;
  const wait = async (sec) => { for (let i = 0; i < sec * 10; i++) { if (!ok()) throw 0; await sleep(100); } };
  const sess = window.__glr?.xr?.getSession?.();
  const SC = [['scena02_r2_sig_presento_v6', 'R2'], ['gesti_v36c_catalogo_v2', 'Gesti']];
  try {
    if (!sess?.updateTargetFrameRate) { state.compare = 'DIAG Hz: solo dentro la VR'; await wait(3); return; }
    const sup = sess.supportedFrameRates ? [...sess.supportedFrameRates] : [];
    const SEQ = [120, 72, 120, 72].filter((hz) => !sup.length || sup.includes(hz));
    PERF.phase = null; PERF.log = {}; DIAG.lines = null; DIAG.file = ''; window.__sceneGlb = null;
    const giri = [];
    for (let s = 3; s > 0; s--) { if (!ok()) return; state.compare = `DIAG Hz via tra ${s} s: resta fermo`; await sleep(1000); }
    for (const [gi, hz] of SEQ.entries()) {
      let errore = null; try { await sess.updateTargetFrameRate(hz); } catch (e) { errore = String(e?.message || e).slice(0, 60); }
      state.compare = `DIAG Hz giro ${gi + 1}/${SEQ.length}: ${hz} Hz…`; await wait(2);
      giri.push({ giro: gi + 1, chiesti: hz, applicati: sess.frameRate ?? null, errore });
      for (const [name, lab] of SC) {
        state.compare = `DIAG Hz ${gi + 1}/${SEQ.length} ${hz} Hz ${lab} carico…`; await openScene(name); sceneRestart();
        await wait(1); PERF.phase = `${gi + 1}|${hz}|${lab}`; state.compare = `DIAG Hz ${gi + 1}/${SEQ.length} ${hz} Hz ${lab} misura`;
        while (SCENE.playing && SCENE.name === name) { if (!ok()) throw 0; await sleep(100); }
        PERF.phase = null;
      }
    }
    const res = {};
    for (const [k, L] of Object.entries(PERF.log)) {
      const hz = +k.split('|')[1], ft = L.dts.map((d) => d * 1000), med = pct(ft, 0.5);
      res[k] = { fps: +(L.n / L.t).toFixed(1), ftP50: +med.toFixed(2), hzOsservati: med ? Math.round(1000 / med) : null, ftP95: +pct(ft, 0.95).toFixed(1), ftP99: +pct(ft, 0.99).toFixed(1),
        ftMax: +Math.max(...ft).toFixed(1), scatti: ft.filter((x) => x > 1500 / hz).length, cpuMs: +(L.cpu.reduce((a, b) => a + b, 0) / Math.max(1, L.cpu.length)).toFixed(2),
        secondi: +L.t.toFixed(1), frames: L.n, drawCall: L.calls, triangoli: L.tris };
    }
    const out = { tipo: 'test frequenza (prova A)', data: new Date().toISOString(), ua: navigator.userAgent, xr: sess.environmentBlendMode === 'opaque' ? 'VR' : 'AR',
      frameRates: sup, giri, modello: state.model, luce: state.light, capelli: HAIR.mode, acconciatura: HE.presetName || null, vicina: !!VRVIEW.near,
      note: 'stessa sessione VR, ordine ABAB; scatti = fotogrammi > 1,5 × 1000/Hz ms; hzOsservati = 1000 / intervallo mediano', risultati: res };
    window.__diag = out; console.table(res);
    const agg = (hz, lab) => Object.entries(res).filter(([k]) => k.endsWith(`|${hz}|${lab}`)).map(([, r]) => r);
    DIAG.title = `Hz ${giri.map((g) => g.applicati ?? '?').join('/')}`;
    DIAG.lines = [120, 72].flatMap((hz) => SC.map(([, lab]) => { const rs = agg(hz, lab); return `${hz} ${lab.padEnd(5)} ${rs.map((r) => r.fps | 0).join('/')} p95 ${rs.map((r) => r.ftP95).join('/')} sc ${rs.map((r) => r.scatti).join('/')}`; }));
    state.compare = 'DIAG salvo…';
    try { const r = await fetch('/__diag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) }); DIAG.file = (await r.json()).file || 'non salvato'; }
    catch { DIAG.file = 'non salvato'; }
  } catch (e) { if (e !== 0) { state.compare = `DIAG errore: ${String(e?.message || e).slice(0, 18)}`; console.error(e); await sleep(3000); } }
  finally {
    PERF.phase = null; if (ok()) state.compare = null;
    const fr = sess?.supportedFrameRates?.length ? vrHzPick([...sess.supportedFrameRates]) : null;
    if (fr && sess?.updateTargetFrameRate) sess.updateTargetFrameRate(fr).catch(() => {});   // 21/12: torna alla frequenza scelta per la Sala (72 Hz predefinita)
  }
}
// Comandi semplici: frase 1/2 con la voce Sara; bocca 'B' = precisa (tempi dei fonemi), 'A' = dal suono (vecchia)
const PHRASES = [['it01', 'Frase 1', '«Buongiorno, sono Lyra…»'], ['it02', 'Frase 2', '«Mamma mia, vedo…»']];
const say = (id) => speak(state.lipMode, id);
const LIP = { B: 'bocca precisa', A: 'bocca dal suono', M: 'bocca mista' };
const lipLabel = () => LIP[state.lipMode];
// ---- 12/12 sera: comandi delle RIPRESE v36 (pannello VR semplificato e blocco "Riprese" del PC) ----
// Scene: una alla volta, un solo gruppo Play/Pausa · Riparti · Chiudi. Espressioni e pose: prove a scena CHIUSA
// (il lettore di scene comanda volto e braccia finché la scena è aperta), quindi ogni prova chiude prima la scena.
const RIP = { scene: 'scena02_r2_sig', expr: 'neutra', pose: null, gesture: null, gestureLast: '', debug: false, winkMeter: false };
const RIP_SCENES = [['scena02_r2_sig', '★ R2 Signature'], ['gesti_v36b_regia_catalogo_saccadi', '🎬 Gesti · regia B'], ['scena02_r2_sig_presento_v6', '🎬 R2 · Mi presento']];   // 17/12 sera: + catalogo regia B e R2 v4 (approvati 17/12), anche nel pannello VR; 18/12: R2 v5 su Presenza B APPROVATA sul Quest, sostituisce la v4 (v4 con ?scene=scena02_r2_sig_presento_v4); 18/12: saccadi APPROVATE sul Quest: R2 = v6, catalogo B = _saccadi (v5 e catalogo B senza saccadi con ?scene=)   // SCENA 02 · ripresa 2 Signature (v36)
const RIP_EXPR = [['neutra', 'Neutra'], ['smile70', 'Signature Smile 70%'], ['smirk', 'Signature Smirk'], ['wink', 'Signature Wink'],
  // 18/12: + le espressioni della regia B (preset LYRA_v36b_*, approvati con la regia il 17/12)
  ['p:LYRA_v36b_sguardo_caldo', 'Sguardo caldo · regia B'], ['p:LYRA_v36b_accenno_sorriso', 'Accenno di sorriso · regia B'],
  ['p:LYRA_v36b_sopracciglio', 'Sopracciglio · regia B'], ['p:LYRA_v36b_pensa', 'Ci penso · regia B'],
  // 26/12: espressioni del provino «Vieni nel mio palco» (dopo 2, scelto dall'utente). Quest ❓: fuori dal pannello VR
  ['p:LYRA_palco_morbida', 'Voce morbida · palco'], ['p:LYRA_palco_sopracciglio', 'Sopracciglio complice · palco'], ['p:LYRA_palco_mezzo_sorriso', 'Mezzo sorriso complice · palco']];
const RIP_POSES = [['G36b_presenza', 'Presenza B · regia'], ['P01_B1_R22', 'Presenza (R22)'], ['P01_B3_a', 'Pensierosa (B3 a)'], ['A2', 'A2 naturale'], ['A3', 'A3 presentatrice'], [null, 'Riposo']];
// 18/12: GESTI della regia B (approvata 17/12, saccadi 18/12): ogni gesto è il suo tratto frontale del catalogo
// (volto, sguardo e testa coordinati), da 1 s prima dell'entrata a 0,5 s dopo il rientro in Presenza B; poi pausa.
const RIP_CAT = 'gesti_v36b_regia_catalogo_saccadi';
const RIP_GESTI = [['02 Mi presento', 'Mi presento'], ['03 Ti propongo', 'Ti propongo'], ['04 Due possibilità', 'Due possibilità'], ['05 Un dettaglio', 'Un dettaglio'], ['06 Ci penso', 'Ci penso'],
  // 20/12: gesti v36c dalla scheda dell'utente (Custodisci B, Apri B, Tre fasi): terzo elemento = il loro catalogo. Approvati sul PC il 20/12;
  // non sono nel pannello VR (il suo elenco resta quello approvato sul Quest)
  ['07 Custodisci lo spazio', 'Custodisci lo spazio', 'gesti_v36c_catalogo_v2'], ['08 Apri il passaggio', 'Apri il passaggio', 'gesti_v36c_catalogo_v2'], ['09 Tre fasi', 'Tre fasi', 'gesti_v36c_catalogo_v2']];
const ripCat = (key) => RIP_GESTI.find(([k]) => k === key)?.[2] || RIP_CAT;
let ripGestiLib = null;   // libreria dei gesti (public/scene/gesti.json), per le pose G36b_*
const ripPreset = async (n) => { try { return (await (await fetch('/__preset?name=' + encodeURIComponent(n))).json()).pesi || {}; } catch { return {}; } };
const ripFree = () => { speakStop(); if (SCENE.on) closeScene(); };
const ripSelect = (name) => {
  if (VOLTO.dirty && SCENE.on && SCENE.name !== name && !window.confirm('Le chiavi del volto non salvate andranno perse. Cambiare scena?')) return;   // 19/12 sera
  RIP.scene = name; window.__sceneGlb = null; if (SCENE.on && SCENE.name === name) return; ripFree(); openScene(name); };   // aperta in pausa
const ripOwn = () => SCENE.on && SCENE.name !== 'signature_wink_prova';   // il provino del Wink è una prova d'espressione, non la scena delle riprese
const ripPlay = () => { if (ripOwn()) return sceneToggle(); window.__sceneGlb = null; ripFree(); openScene(RIP.scene, { autoplay: true }); };
const ripRestart = () => { if (ripOwn()) return sceneRestart(); ripPlay(); };
const ripExpr = async (k) => {
  if (k.startsWith('p:')) { ripFree(); const F = window.__p01f; F?.reset(); setExpr(EXP.names[0]); RIP.expr = k;
    F?.setSmile(await ripPreset(k.slice(2)), 0.6, RIP_EXPR.find(([x]) => x === k)?.[1]);
    if (k.startsWith('p:LYRA_palco_')) { const j = await fetch('/__preset?name=' + k.slice(2)).then((r) => r.json()).catch(() => null); if (RIP.expr === k && j?.chiave?.testa?.incl) F?.setTilt(j.chiave.testa.incl, 0.9); }   // 26/12: + inclinazione della testa
    return; }
  if (k === 'wink') { RIP.expr = 'wink'; window.__sceneGlb = null; ripFree(); openScene('signature_wink_prova', { autoplay: true }); return; }   // provino F verificato (testa −5°)
  ripFree(); const F = window.__p01f; F?.reset(); setExpr(EXP.names[0]); RIP.expr = k;
  if (k === 'smile70') F?.setSmile(await ripPreset('LYRA_Signature_Smile_70'), 0.8, 'Signature Smile 70%');
  else if (k === 'smirk') F?.setSmile(await ripPreset('LYRA_Signature_Smirk'), 0.6, 'Signature Smirk');
};
const ripPose = async (p) => {
  ripFree(); const T = window.__t33; if (!T) return; T.idle.on = false; RIP.pose = p;
  if (!p?.startsWith('G')) return T.setPosture(p);
  try { ripGestiLib ||= await (await fetch('/scene/gesti.json')).json(); } catch { return; }   // posa della libreria: base FIXED + modifiche
  const def = ripGestiLib.pose?.[p], base = def?.base ? T.FIXED[def.base] : null, cfg = {}; if (!def) return;
  for (const s of ['l', 'r']) cfg[s] = { ...(base?.[s] || {}), ...(def[s] || {}) };
  T.toQuats(T.buildPose(cfg));
};
const ripGesture = async (key) => {
  speakStop(); window.__sceneGlb = null; RIP.gestureLast = key;
  const cat = ripCat(key);
  if (!(SCENE.on && SCENE.name === cat)) { if (SCENE.on) closeScene(); await openScene(cat); }
  const tm = SCENE.data?.tempi?.[key]?.[0]; if (!tm) return;
  RIP.gesture = { key, cat, stop: tm.fine + 0.5 }; sceneSeek(Math.max(0, tm.entrata - 1)); scenePlay();
};
setInterval(() => {   // fine del tratto del gesto: pausa (la scena resta aperta, Play prosegue il catalogo)
  const g = RIP.gesture; if (!g) return;
  if (!SCENE.on || SCENE.name !== g.cat) { RIP.gesture = null; return; }
  if (SCENE.t >= g.stop) { RIP.gesture = null; scenePause(); }
}, 50);
const ripExprOn = (k) => (k === 'wink' ? SCENE.on && SCENE.name === 'signature_wink_prova' : !SCENE.on && RIP.expr === k);
const ripStatus = () => (SCENE.on ? `${SCENE.playing ? '▶' : '⏸'} ${SCENE.t.toFixed(1)} / ${SCENE.dur.toFixed(1)} s · ${RIP.gesture ? 'gesto ' + RIP_GESTI.find(([k]) => k === RIP.gesture.key)?.[1] : SCENE.name}`
  : `pronta · ${RIP_EXPR.find(([k]) => k === RIP.expr)?.[1] || 'Neutra'} · ${RIP_POSES.find(([p]) => p === RIP.pose)?.[1] || 'Riposo'}`);

function speakStop() { stopSpeech(); stopLip(); state.speech = null; state.cmpToken = (state.cmpToken || 0) + 1; state.compare = null; liveCancel(); }

// ---- L7 C0 (SPERIMENTALE, 03/12) — "Sara dal vivo": testo libero → servizio locale (docs/scripts/L7C0_sara_server.py,
// raggiunto attraverso il proxy HTTPS di Vite: /tts e /l7a/live) → stesso player, stessa bocca e stessi livelli Human.
// Il servizio genera WAV + timeline nello schema dei file sara_ts; loadClip('live:<id>') li legge senza modifiche.
const LIVE_SAMPLES = [
  ['breve', 'Ciao, eccomi!'],
  ['media', 'Oggi esploriamo insieme la realtà virtuale, con calma e un passo alla volta.'],
  ['lunga', "Quando indossi il visore, il tuo corpo resta qui, ma la tua attenzione si sposta in un altro spazio: per questo all'inizio conviene muoversi piano, guardarsi intorno e respirare con tranquillità."],
  ['domanda', 'Ti va di provare un piccolo esercizio insieme a me?'],
  ['P/B/M F/V', 'Mamma, papà e Fabio vivono a Viareggio: bevono un buon vino frizzante e mangiano pane fresco.'],
];
const LIVE = { text: LIVE_SAMPLES[1][1], status: 'Pronta', err: '', token: 0, preset: true, sample: -1,
  genMs: null, firstMs: null, info: null, clipMB: 0, clips: 0, lastId: null, max: 300 };
// preset C0 (scelte approvate): bocca Mista (vocali V2 ×1,3), Vita Sobria, palpebre/volto Human, Video 1 — Distanza, Bocca emotiva
function liveApplyPreset() { state.lipMode = 'M'; setLife('sobria'); setBlinkLayer('natural'); setFaceLayer('natural'); setRefLayer('video1d'); setMouthLayer('human'); }
function liveCancel() { if (LIVE.status === 'Generazione') { LIVE.status = 'Pronta'; LIVE.err = 'generazione annullata'; } LIVE.token++; }
const liveStatus = () => (LIVE.status === 'Parlato' && !speechState.active ? 'Pronta' : LIVE.status);
async function speakLive(text = LIVE.text) {
  speakStop();                                           // ferma parlato, cicli di verifica e generazioni precedenti
  const token = ++LIVE.token, t0 = performance.now();
  if (LIVE.preset) liveApplyPreset();
  LIVE.status = 'Generazione'; LIVE.err = ''; LIVE.genMs = LIVE.firstMs = null;
  try {
    let r, j;
    for (let k = 0; ; k++) {                             // una sola sintesi alla volta sul servizio: attende la precedente (max ~10 s)
      r = await fetch('/tts/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      j = await r.json().catch(() => ({}));
      if (r.status !== 409 || k >= 40 || token !== LIVE.token) break;
      await sleep(250);
    }
    if (token !== LIVE.token) return;
    if (!r.ok) throw new Error(r.status === 409 ? 'servizio occupato, riprova' : (j.error || `servizio non raggiungibile (HTTP ${r.status})`));
    LIVE.genMs = Math.round(performance.now() - t0); LIVE.info = j;
    const id = `live:${j.id}`, clip = await loadClip(id);          // pre-caricamento: "Ferma" durante il download non fa partire l'audio
    if (token !== LIVE.token) return;
    LIVE.clips++; LIVE.clipMB += (clip.buffer.length * clip.buffer.numberOfChannels * 4 + clip.wavBytes.byteLength) / 1e6;
    if (LIVE.lastId) tracks.delete(LIVE.lastId);                    // eventi di vita della frase precedente: non più usati
    LIVE.lastId = id;
    await speakClip(state.lipMode, id);
    // primo suono = clic → avvio programmato (+50 ms) + latenza d'uscita dichiarata dal browser
    LIVE.firstMs = Math.round(performance.now() - t0 + 50 + speechState.latency * 1000);
    LIVE.status = 'Parlato';
  } catch (e) {
    if (token !== LIVE.token) return;
    LIVE.status = 'Errore'; LIVE.err = String(e.message || e).slice(0, 160);
  }
}
// L7 C1: tenere premuto = ferma Lyra (la sua voce non deve entrare nel microfono) e apre il microfono; rilascio = trascrizione
const micDown = () => { speakStop(); micStart(); };
const micUp = () => micStop();
const micRepeat = () => { const t = (MIC.text || '').trim(); if (t) { LIVE.text = t.slice(0, LIVE.max); speakLive(); } };
const micLine = () => (MIC.recording ? `Mic: ascolto ${'▮'.repeat(Math.round(MIC.level * 8)).padEnd(8, '▯')}`
  : MIC.status === 'Trascrizione' ? 'Mic: trascrizione…' : MIC.status === 'Errore' ? `Mic errore: ${MIC.err.slice(0, 19)}`
  : MIC.text ? `«${MIC.text.slice(0, 27)}${MIC.text.length > 27 ? '…' : ''}»` : MIC.err ? `Mic: ${MIC.err.slice(0, 25)}` : 'Mic: pronto (tieni premuto)');
const liveNextSample = () => { LIVE.sample = (LIVE.sample + 1) % LIVE_SAMPLES.length; LIVE.text = LIVE_SAMPLES[LIVE.sample][1]; return speakLive(); };
// tabellone VR (≈ 30 caratteri): stato · generazione/primo suono in ms
const liveLine = () => (LIVE.status === 'Errore' ? `C0 Errore: ${LIVE.err.slice(0, 19)}` : `C0 ${liveStatus()}${LIVE.genMs != null ? ` · ${LIVE.genMs}/${LIVE.firstMs ?? '…'} ms` : ''}`);

const FILES = { v32: '/lyra2_quest3_v32_L4_scarpe_asse.glb', v33: '/lyra2_quest3_v33_L8_ossa_complete.glb', v34: '/lyra2_quest3_v34_L8_volto.glb', v35: '/lyra2_quest3_v35_L8_v78.glb', v35b: '/lyra2_quest3_v35b_L8_v78_senza_softheart.glb', v36: '/lyra2_quest3_v36_L8_signature.glb', v37: '/lyra2_quest3_v37_L8_ktx2.glb' };   // v35b (12/12): come v35 ma senza soft heart e sopracciglia -2 mm (volto v78 come in Blender)   // v35 (06/12): volto v78 + pelle V4 + denti V3, labbra di v78
const params = new URLSearchParams(location.search);
// 12/12 sera: AVVIO STANDARD = configurazione delle riprese (v36 · V4.1 · V5.2 · v1_ok_rifinito · VR), se l'URL non sceglie un modello.
// I link con ?glb=… (archivio) si comportano come prima; i GLB storici si scaricano solo quando vengono scelti.
const START = !params.has('glb');
const WHICH = FILES[params.get('glb')] ? params.get('glb') : START ? 'v36' : 'v33';
const GLB = FILES[WHICH];
const VR = params.get('vr') === '1' || START;
// 21/12 (prova A, decisione dell'utente «visione più fluida»): la Sala entra in VR a 72 Hz invece che alla frequenza massima.
// A 120 Hz Lyra rende 65–72 immagini al secondo e l'80–93 % dei fotogrammi arriva fuori tempo; a 72 Hz stessi FPS e solo il 5–8 %.
// Scelta ricordata sul dispositivo (localStorage 'lyra_vr_hz'); pulsante nel pannello VR → 🛠 Debug per tornare a 120.
const VRHZ = { hz: (() => { try { return +localStorage.getItem('lyra_vr_hz') || 72; } catch { return 72; } })() };
const vrHzPick = (sup) => (sup.includes(VRHZ.hz) ? VRHZ.hz : VRHZ.hz >= Math.max(...sup) ? Math.max(...sup) : Math.min(...sup.filter((f) => f >= VRHZ.hz)));
function setVrHz(hz) {
  VRHZ.hz = hz; try { localStorage.setItem('lyra_vr_hz', String(hz)); } catch {}
  store.setFrameRate(vrHzPick);
}
const store = createXRStore({ emulate: false, frameRate: vrHzPick });
const LYRA_POS = [0, 0.08, -1.8];
// 18/12 (sito pubblico): se il pan porta il punto inquadrato sotto i fianchi, alzo insieme punto e camera (stessa vista, solo più in alto)
const CAM_MIN_TGT_Y = LYRA_POS[1] + 0.9;
// e la camera non entra nella gonna: sotto 1,3 m resta ad almeno 0,65 m dall'asse di Lyra (gonna misurata: raggio 0,47, orlo a 0,69 m)
const CAM_SKIRT_TOP = LYRA_POS[1] + 1.3, CAM_SKIRT_R = 0.65;
function camGuard(e) {
  const c = e?.target; if (!c) return; const cam = c.object;
  if (c.target.y < CAM_MIN_TGT_Y) { const d = CAM_MIN_TGT_Y - c.target.y; c.target.y += d; cam.position.y += d; }
  if (cam.position.y >= CAM_SKIRT_TOP) return;
  let dx = cam.position.x - LYRA_POS[0], dz = cam.position.z - LYRA_POS[2], r = Math.hypot(dx, dz);
  if (r >= CAM_SKIRT_R) return;
  if (r < 1e-4) { dx = 0; dz = 1; r = 1; }
  cam.position.x = LYRA_POS[0] + (dx / r) * CAM_SKIRT_R; cam.position.z = LYRA_POS[2] + (dz / r) * CAM_SKIRT_R;
}
// 12/12: in VR Lyra può avvicinarsi (volto a ~0,85 m) per leggere le espressioni; la camera della scena esiste solo sul PC
const VRVIEW = { near: false, zNear: -0.85 };
const VIS =['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS',
  'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const state = { blinkLayer: 'l75', faceLayer: 'l75', refLayer: 'off', mouthLayer: 'off', expr: EXP.current, life: 'off', compare: null, visemes: false, info: '', voice: 'sara_ts', lipMode: 'M' };   // bocca predefinita: mista (prova 27/11; 'A' dal suono preferita prima)   // voce predefinita: Sara (scelta utente 27/11), tempi dal motore + correzioni misurate

state.model = WHICH; state.light = params.get('light') === 'v41' || (START && !params.has('light')) ? 'v41' : 'orig';

// ---- V34 (04/12): selettore del modello senza ricaricare la pagina (funziona anche nella sessione VR) ----
// Un solo avatar alla volta: <Lyra key={modello}> smonta il vecchio, Suspense carica il nuovo; poi geometrie, materiali,
// texture e skeleton del vecchio GLB vengono liberati e il file esce dalla cache di useGLTF.
// 18/12: nella build (sito online e `npm run quest`) ci sono solo i GLB v32, v36 e idle (static-presets.js): l'archivio mostra
// solo ciò che lì si carica. In sviluppo sul PC resta tutto.
const SITE_ONLY = import.meta.env.PROD;
const glbOk = (m) => !SITE_ONLY || m === 'v32' || m === 'v36';
const MODELS = ['v33', 'v34', 'v35', 'v35b', 'v36', 'v37'].filter(glbOk);   // v37 (20/12, prova B): v36 con texture KTX2, sperimentale, solo sul PC   // v36 (12/12): v35 + LYRA_Signature_Smile_Corrective (sperimentale)
const MODEL = { set: null };
function disposeScene(root) {
  const tex = new Set();
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of (Array.isArray(o.material) ? o.material : o.material ? [o.material] : [])) { for (const k in m) if (m[k]?.isTexture) tex.add(m[k]); m.dispose(); }
    o.skeleton?.dispose?.();
  });
  tex.forEach((t) => t.dispose());
}
function chooseModel(m, keepCycle = false) {
  if (!FILES[m] || m === state.model || !MODEL.set) return;
  if (keepCycle) { stopSpeech(); stopLip(); state.speech = null; } else speakStop();   // il ciclo di validazione non si interrompe da solo
  window.__p01f?.reset?.();
  const old = { scene: window.__t33?.scene, url: FILES[state.model] };
  state.model = m; MODEL.set(m);
  setTimeout(() => { if (old.scene) disposeScene(old.scene); useGLTF.clear(old.url); }, 800);
  const u = new URL(location.href); u.searchParams.set('glb', m); history.replaceState(null, '', u);
}
// V34: con la v34 le ricette D/E (d_denti, d_denti2, e_occhi) aggiungono il correttivo LYRA_V3_sorriso_angoli 0,65
const V34_SMILE_FIX = { d_denti: 0.65, d_denti2: 0.65, e_occhi: 0.65 };
// L8 SCENA 01: agganci del lettore di scene (l8-scene-player.js). Camera cinematografica solo sul PC; in VR l'osservatore è libero.
initScenePlayer({
  T: () => window.__t33, F: () => window.__p01f, camera: () => window.__t33?.camera, controls: () => window.__t33?.controls,
  recipe: (n) => ({ ...(SMILES[n] || {}), ...(state.model === 'v34' && V34_SMILE_FIX[n] != null ? { LYRA_V3_sorriso_angoli: V34_SMILE_FIX[n] } : {}) }),
  asym: (side, k) => asymSmile(side, k),
  expr: (n) => { const e = Object.keys(EXPRESSIONS).find((x) => x === n || x.split(' ')[0] === n); return e ? EXPRESSIONS[e] : {}; },   // 12/12: chiave "espressione" nelle scene (E0–E7)
  setup: async (d) => {   // configurazione dichiarata nella scena (modello, capelli, acconciatura, luce)
    // L8 SCENA 02: ?scene_glb=v33 fa recitare la scena a un altro modello (il file della scena resta invariato)
    let mod = window.__sceneGlb || new URLSearchParams(location.search).get('scene_glb') || d.modello;   // pulsanti "Scena 02 · v33/v34" > URL > file
    if (mod === 'v36' && state.model === 'v37') mod = 'v37';   // 21/12 prova B: la v37 è la copia KTX2 della v36 (stessa geometria): le scene della v36 restano sulla v37
    if (mod && state.model !== mod) { const s0 = window.__t33?.scene; chooseModel(mod, true); for (let i = 0; i < 100 && window.__t33?.scene === s0; i++) await sleep(100); }
    if (d.capelli) chooseHair(d.capelli === 'v52' ? HAIR_CUR : d.capelli);   // 21/12: le scene salvate con la V5.2 recitano con il tono attuale (V5.3, scelta dell'utente)
    if (d.luce) chooseLight(d.luce);
    if (d.acconciatura && HE.presetName !== d.acconciatura) { const j = await fetchHairPreset(d.acconciatura); if (j) setHairStyle(j.stile || {}, j.name || d.acconciatura); }
  },
  start: () => { stopSpeech(); stopLip(); state.speech = null; setExpr(EXP.names[0]); setLife('off'); if (ED.on) closeExprEditor(); },
  // L8 SCENA 02: traccia "parlato" = stesso percorso delle frasi preregistrate (speakClip: lip-sync + vita nel parlato)
  preload: (id) => loadClip(id),
  speak: (id, v) => { state.lipMode = v.bocca || 'M'; setLife(v.vita || 'sobria'); recSpeak(loadClip(id)); return speakClip(state.lipMode, id); },
  speechT: (id) => (speechState.active && speechState.id === id && speechState.freezeT == null ? speechState.t : null),
  silence: () => { stopSpeech(); stopLip(); state.speech = null; recSilence(); },
  stop: () => setLife('off'),
  frame: frameCanvas,
});
// L8 Expression Editor (EE-1): sorgenti = COPIE delle ricette esistenti (E0–E7 di App.jsx, sorrisi P01 con il correttivo v34)
initExprEditor({
  model: () => state.model,
  sources: () => {
    const fix = (k) => ({ ...SMILES[k], ...(state.model === 'v34' && V34_SMILE_FIX[k] != null ? { LYRA_V3_sorriso_angoli: V34_SMILE_FIX[k] } : {}) });
    return { ...EXPRESSIONS, 'riposo (P01)': fix('riposo'), 'Sorriso D (d_denti)': fix('d_denti'), 'Sorriso E (d_denti2)': fix('d_denti2'), 'E-occhi (e_occhi)': fix('e_occhi') };
  },
  // volto a 0,55 m, centrato: dal 18/12 l'editor non copre più il canvas (Lyra si restringe accanto all'editor, o sopra sul cellulare)
  faceCam: (on) => window.__t33?.faceCam?.(on),
  // all'apertura: niente parlato, cicli o sorrisi P01 in corso (altrimenti in contesto si sommerebbero due espressioni)
  onOpen: () => { speakStop(); window.__p01f?.reset(); setTimeout(() => ED.on && document.getElementById('ed-face')?.click(), 50); },
  onMode: () => { speakStop(); window.__p01f?.reset(); },
});
// ---- V4.1 Realism (04/12): luce di riferimento v81 riprodotta in Three.js; le luci seguono la radice di Lyra ----
const LIGHTS = { orig: { label: 'Originale', short: 'Orig' }, v41: { label: 'V4.1 Realism', short: 'V4.1' } };
// coordinate locali di Lyra (+Z = verso chi la guarda); key a ~45° sulla sua destra (sinistra dello schermo), elevazione ~30°
// tarati a vista sul PC il 04/12 (guance: key S 0,41 V ~0,62, lato fill V ~0,48; occhi con riflesso dell'ambiente ×4)
const V41 = { exposure: 1.1, key: 2.8, fill: 0.5, rim: 1.1, hemi: 0.06, env: 0.15, eyeEnv: 4.0,
  keyPos: [-0.75, 2.2, 0.75], fillPos: [0.85, 1.75, 0.95], rimPos: [0.7, 2.35, -0.8], target: [0, 1.58, 0] };
const LIGHT = { set: null };
function chooseLight(k) {
  if (!LIGHTS[k] || k === state.light) return;
  state.light = k; LIGHT.set?.(k);
  const u = new URL(location.href); u.searchParams.set('light', k); history.replaceState(null, '', u);
}
// ---- V5 Natural Hair (04/12, V5-2): A/B dei capelli sul materiale caricato, nessun GLB nuovo ----
// 'v34' = materiale del GLB (solo baseColor+alpha v08d, roughness 0,45). 'v5' = mappe V5-1 in public/v5/ sullo STESSO
// layout UV: colore+alpha (un solo atlante RGBA), normal map tangente (Three la usa senza attributo tangente) e ORM 1024
// (R occlusione → aoMap, solo luce ambiente; G roughness). Geometria, UV, normali personalizzate e card non cambiano.
// V5.1 (04/12): variante con fibre più morbide, radici/interno più profondi, punte bionde, roughness più alta, bordi a fibre
// V5.2 (04/12): V5.1 più uniforme (interno quasi come l'esterno, radici più leggere, meno chiazze, riflesso meno a nastro)
// V5.3 (21/12): V5.2 con il tono «D deciso» scelto dall'utente (più arancio, video di riferimento 1): colore × #FFC8A4 in lineare,
// alfa/normali/ORM identici (scripts/crea-capelli-v53.mjs). È il tono attuale di Lyra; la V5.2 resta nell'Archivio.
const HAIR_MODES = { v34: 'v34 (rif.)', v5: 'V5', v51: 'V5.1', v52: 'V5.2', v53: 'V5.3' };
const HAIR_CUR = 'v53';
const HAIR = { mode: HAIR_MODES[params.get('hair')] ? params.get('hair') : START && !params.has('hair') ? HAIR_CUR : 'v34', tex: {}, orig: new WeakMap() };
const HAIR_KTX2 = new Set(['v52']);   // 20/12 prova B: varianti dei capelli con le mappe anche in KTX2 (public/v5/*.ktx2, UASTC), solo per la v37
function hairTex(k) {
  if (state.model === 'v37' && KTX2 && HAIR_KTX2.has(k)) {   // si applicano quando sono pronte tutte e tre
    const key = k + ':ktx2'; if (HAIR.tex[key]) return HAIR.tex[key];
    const T = (HAIR.tex[key] = { d: null, n: null, orm: null });
    for (const [x, srgb] of [['d', true], ['n', false], ['orm', false]]) KTX2.load(`/v5/capelli_${k}_${x}.ktx2`, (t) => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; T[x] = t;
      if (T.d && T.n && T.orm) applyHair(window.__t33?.scene);
    });
    return T;
  }
  if (HAIR.tex[k]) return HAIR.tex[k];
  const L = new THREE.TextureLoader();
  const ld = (f, srgb) => { const t = L.load('/v5/' + f); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };   // come il campionatore del GLB (repeat + mipmap)
  return (HAIR.tex[k] = { d: ld(`capelli_${k}_d.webp`, true), n: ld(`capelli_${k}_n.webp`), orm: ld(`capelli_${k}_orm.webp`) });
}
// L8 Hair Editor (HE-1): geometria dei capelli modificata in CPU (nessun morph/osso/GLB). Viste attorno al centro della testa.
initHairEditor({
  model: () => window.__t33?.which || '?', camera: () => window.__t33?.camera, canvas: () => window.__glr?.domElement || document.querySelector('canvas'),
  view: (v) => {
    const T = window.__t33; if (!T) return;
    if (v === 'full') { T.faceCam(false); return; }
    const c = headCenterWorld() || new THREE.Vector3(0, 1.66, -1.8), cam = T.camera, d = 0.62;
    const dir = { front: [0, 0, 1], back: [0, 0, -1], left: [1, 0, 0], right: [-1, 0, 0], top: [0, 1, 0.25] }[v] || [0, 0, 1];
    cam.position.copy(c).add(new THREE.Vector3(...dir).normalize().multiplyScalar(d)); cam.lookAt(c); cam.updateMatrixWorld();
    const W = innerWidth, h = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), dx = (190 / W) * h * (W / innerHeight);
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(dx), tgt = c.clone().add(right);
    cam.position.add(right); if (T.controls) { T.controls.target.copy(tgt); T.controls.update(); } else cam.lookAt(tgt);
  },
});
function applyHair(scene) {
  window.__hairMode = HAIR.mode;   // 20/12: mappe dei capelli in uso, per l'export GLB
  scene?.traverse((o) => {
    if (!o.isMesh || o.material?.name !== 'Lyra_Capelli_Cards') return;
    const m = o.material;
    if (!HAIR.orig.has(m)) HAIR.orig.set(m, { map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, aoMap: m.aoMap, roughness: m.roughness });
    const T = HAIR.mode !== 'v34' && hairTex(HAIR.mode);
    if (T && !T.d) return;   // 20/12: mappe KTX2 in arrivo (v37): resta com'è finché non sono pronte
    if (T) { Object.assign(m, { map: T.d, normalMap: T.n, roughnessMap: T.orm, aoMap: T.orm, aoMapIntensity: 1, roughness: 1 }); m.normalScale.set(1, -1); }   // convenzione glTF come GLTFLoader (testa: 1,15 / −1,15)
    else Object.assign(m, HAIR.orig.get(m));
    m.needsUpdate = true;
  });
}
function chooseHair(k) {
  if (k === HAIR.mode) return;
  HAIR.mode = k; applyHair(window.__t33?.scene);
  const u = new URL(location.href); u.searchParams.set('hair', k); history.replaceState(null, '', u);
}
const lightTag = () => `${state.model} · capelli ${HAIR_MODES[HAIR.mode].split(' ')[0]} · luce ${LIGHTS[state.light].short}${state.light === 'v41' ? ` (AgX ${V41.exposure.toFixed(2)})` : ' (ACES 1.00)'}`;

const _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const wpos = (o) => o.getWorldPosition(new THREE.Vector3());

// L8 P01-0 (03/12): elenco delle pose statiche di prova per il selettore del pannello (FIXED in makeTest)
const P01_POSES = [['A1', 'A1 (riferimento)'], ['P01_B1_8', 'B1 · 8°'], ['P01_B1_12', 'B1 · 12°'], ['P01_B1_15', 'B1 · 15°'],
  ['P01_B1_R22', 'B1 · R22 mani sulla gonna'], ['P01_B1_R28', 'B1 · R28 braccia distese'], ['P01_B3_a', 'B3 a · nocche sotto il mento'], ['P01_B3_b', 'B3 b · pugno verticale']];

function makeTest(scene, gl) {
  const bone = (n) => scene.getObjectByName(n);
  const rest = new Map();
  scene.traverse((o) => { if (o.isBone || o.type === 'Bone' || o.type === 'Object3D') rest.set(o, o.quaternion.clone()); });
  // ruota l'osso o di un angolo attorno a un asse in spazio MONDO (perno = origine dell'osso)
  function rotWorld(o, axis, deg) {
    if (!o) return false;
    o.updateMatrixWorld(true);
    o.getWorldQuaternion(_q); o.parent.getWorldQuaternion(_qp);
    const d = new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), THREE.MathUtils.degToRad(deg));
    o.quaternion.copy(_qp.invert().multiply(d.multiply(_q)));
    o.updateMatrixWorld(true);
    return true;
  }
  function reset() { for (const [o, q] of rest) o.quaternion.copy(q); scene.updateMatrixWorld(true); }
  const FWD = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0);
  // pose di prova per il lato s ('l' | 'r'); ogni angolo in gradi
  function pose({ side = 'l', swing = 0, inward = 0, elbow = 0, roll = 0, wrist = 0, twist = 0, distribute = false, curl = 0, casc = null, thumb = 0, thumbOp = 0, thigh = 0 } = {}) {
    const s = side, log = [];
    const up = bone(s + '_upperarm'), fo = bone(s + '_forearm'), ha = bone(s + '_hand');
    const sh = bone(s + '_shoulder');
    if (swing) {
      if (!up) log.push('MANCA ' + s + '_upperarm');
      else { const dir = wpos(fo || ha).sub(wpos(up)); rotWorld(up, dir.clone().cross(DOWN), swing); }
    }
    // inward: rotazione del braccio attorno alla verticale che porta il gomito in avanti (mano verso il centro)
    if (inward && up) rotWorld(up, new THREE.Vector3(0, 1, 0), s === 'l' ? -inward : inward);
    if (elbow) {
      if (!fo) log.push('MANCA ' + s + '_forearm');
      else { const dir = wpos(ha).sub(wpos(fo)); rotWorld(fo, dir.clone().cross(FWD), elbow); }
    }
    // roll: rotazione interna del braccio attorno al proprio asse (porta l'avambraccio verso il centro del corpo)
    if (roll && up) rotWorld(up, wpos(fo).sub(wpos(up)), s === 'l' ? roll : -roll);
    if (twist) {
      if (!fo) log.push('MANCA ' + s + '_forearm');
      else {
        const axis = wpos(ha).sub(wpos(fo));
        if (!distribute) rotWorld(fo, axis, twist);              // torsione rigida di tutto l'avambraccio
        else {                                                    // torsione ripartita: polso 100 %, torsioni 2/3 e 1/3
          const t1 = bone(s + '_forearmtwist1'), t2 = bone(s + '_forearmtwist2');
          const d1 = t1 ? wpos(t1).distanceTo(wpos(fo)) : 0, d2 = t2 ? wpos(t2).distanceTo(wpos(fo)) : 0;
          const [near, far] = d1 <= d2 ? [t1, t2] : [t2, t1];
          rotWorld(near, axis, twist / 3); rotWorld(far, axis, twist * 2 / 3); rotWorld(ha, axis, twist);
        }
      }
    }
    // polso: flessione sull'asse Z LOCALE (LIMIT_ROTATION: sx −70…80, dx −80…70); verificato sulle unghie: verso il palmo = sx Z−, dx Z+
    if (wrist) { if (!ha) log.push('MANCA ' + s + '_hand'); else ha.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(s === 'l' ? -wrist : wrist))); }
    // dita: flessione sull'asse X LOCALE (LIMIT_ROTATION del rig: X −50…95, positivo = verso il palmo, uguale nei due lati);
    // (prima l'asse era calcolato in spazio mondo e per alcune rotazioni della mano piegava le dita all'indietro)
    if (curl) {
      const k3 = [1, 0.9, 0.7];                                    // falange prossimale più piegata, distale meno
      for (const f of ['index', 'mid', 'ring', 'pinky']) [1, 2, 3].forEach((k, i) => {
        const o = bone(`${s}_${f}${k}`); if (o) o.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(curl * k3[i] * (casc ? casc[f] : 1))));
      });
    }
    // casc: moltiplicatore per dito (dita “morbide”: indice poco, mignolo di più); thumb: flessione del pollice (thumb2, X locale)
    if (thumb) { const t = bone(s + '_thumb2'); if (t) t.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(thumb))); }
    // thumbOp (14/12, Gesture Library v36): opposizione del pollice (thumb1, X locale; + = verso l'indice). 0 = pose esistenti invariate
    if (thumbOp) { const t = bone(s + '_thumb1'); if (t) t.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(thumbOp))); }
    if (thigh) { const th = bone(s + '_thigh'); if (!th) log.push('MANCA ' + s + '_thigh'); else rotWorld(th, new THREE.Vector3(1, 0, 0), thigh); }
    scene.updateMatrixWorld(true);
    return log.length ? log : 'ok';
  }
  function measure(side = 'l') {
    const r = {};
    for (const n of ['shoulder', 'upperarm', 'forearm', 'hand', 'mid3', 'thigh', 'shin', 'foot']) {
      const o = bone(side + '_' + n); r[n] = o ? wpos(o).toArray().map((x) => +x.toFixed(4)) : null;
    }
    return r;
  }
  // corpo: vertici dell'avambraccio (anello a metà) e raggio medio attorno all'asse gomito→polso (torsione "a caramella")
  // primitive del corpo (la mesh Genesis 9 è divisa per materiale: Arms, Body, Head…)
  const bodyParts = []; scene.traverse((o) => { if (o.isSkinnedMesh && /^Genesis9(_\d+)?$/.test(o.name)) bodyParts.push(o); });
  function skinned(mesh, i, out) { mesh.getVertexPosition(i, out); return out.applyMatrix4(mesh.matrixWorld); }
  let ring = null;
  // ring: vertici a metà avambraccio scelti nella posa corrente (chiamare prima a braccio fermo); misura il raggio medio
  function twistRing(side = 'l', frac = 0.5, reselect = false) {
    const t1 = bone(side + '_forearmtwist1'), ha = bone(side + '_hand');
    const fo = bone(side + '_forearm') || t1;
    const A = wpos(fo), Bp = wpos(ha);
    const axis = Bp.clone().sub(A), L = axis.length(); axis.normalize();
    const c = A.clone().addScaledVector(axis, L * frac), p = new THREE.Vector3();
    if (!ring || reselect) {
      const items = [];
      for (const m of bodyParts) {
        const n = m.geometry.attributes.position.count;
        for (let i = 0; i < n; i++) {
          skinned(m, i, p); const v = p.clone().sub(c), along = v.dot(axis), rad = v.addScaledVector(axis, -along).length();
          if (Math.abs(along) < 0.008 && rad < 0.06) items.push([m, i]);
        }
      }
      ring = { items };
    }
    let sum = 0;
    for (const [m, i] of ring.items) { skinned(m, i, p); const v = p.sub(c); const al = v.dot(axis); sum += v.addScaledVector(axis, -al).length(); }
    return { vertici: ring.items.length, raggioMedio_mm: +(1000 * sum / Math.max(1, ring.items.length)).toFixed(2) };
  }
  // mani/avambracci dentro il volume della gonna: raggio dall'asse verticale del corpo confrontato col raggio della gonna
  function skirtCheck(side = 'l') {
    let dress = null; scene.traverse((o) => { if (o.isSkinnedMesh && /Dress/.test(o.name) && (!dress || o.geometry.attributes.position.count > dress.geometry.attributes.position.count)) dress = o; });
    const hip = wpos(bone('pelvis')); const p = new THREE.Vector3();
    const dpos = dress.geometry.attributes.position, skirt = [];
    for (let i = 0; i < dpos.count; i += 2) { skinned(dress, i, p); skirt.push([p.x - hip.x, p.y, p.z - hip.z]); }
    const hand = wpos(bone(side + '_hand')), fo = wpos(bone(side + '_forearmtwist1'));
    let inside = 0, tot = 0;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const q = fo.clone().lerp(hand, t); const x = q.x - hip.x, z = q.z - hip.z, r = Math.hypot(x, z), ang = Math.atan2(z, x);
      let rs = 0; for (const [sx, sy, sz] of skirt) if (Math.abs(sy - q.y) < 0.015 && Math.abs(Math.atan2(sz, sx) - ang) < 0.15) rs = Math.max(rs, Math.hypot(sx, sz));
      tot++; if (rs > 0 && r < rs) inside++;
    }
    return { puntiAvambraccioMano: tot, dentroLaGonna: inside };
  }
  // ===== POSTURA NATURALE (L8 M3, varianti A1/A2/A3) =====
  const ARM = (s) => [s + '_upperarm', s + '_forearm', s + '_hand', s + '_forearmtwist1', s + '_forearmtwist2',
    ...['thumb', 'index', 'mid', 'ring', 'pinky'].flatMap((f) => [1, 2, 3].map((k) => `${s}_${f}${k}`))].map(bone).filter(Boolean);
  const ARMS = [...ARM('l'), ...ARM('r')];
  function resetArms() { for (const o of ARMS) o.quaternion.copy(rest.get(o)); scene.updateMatrixWorld(true); }
  // nuvole di punti degli ostacoli (posizioni con skinning, calcolate una volta con le braccia a riposo e il respiro fermo)
  let obst = null;
  function obstacles() {
    if (obst) return obst;
    const sh = [wpos(bone('l_upperarm')), wpos(bone('r_upperarm'))], pel = wpos(bone('pelvis')).y, p = new THREE.Vector3();
    const near = (q, d) => sh.some((s) => s.distanceTo(q) < d);
    const pts = { abito: [], busto: [], capelli: [] };
    scene.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const n = o.geometry.attributes.position.count;
      let kind = null, step = 2;
      if (/Dress/.test(o.name)) kind = 'abito';
      else if (/^Genesis9(_\d+)?$/.test(o.name) && /Body|Legs/.test(o.material.name)) kind = 'busto';
      else if (o.name === 'Lyra_Capelli_Cards') { kind = 'capelli'; step = 5; }
      if (!kind) return;
      for (let i = 0; i < n; i += step) {
        skinned(o, i, p);
        if (kind !== 'capelli' && near(p, 0.09)) continue;           // giro manica / ascella: si muove col braccio, escluso
        if (kind === 'busto' && p.y < pel - 0.2) continue;            // solo bacino e busto
        pts[kind].push(p.x, p.y, p.z);
      }
    });
    obst = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, new Float32Array(v)]));
    return obst;
  }
  // capsule del braccio: [osso inizio, osso fine, raggio]; raggi dai profili misurati (T5: avambraccio 32–38 mm, polso 24 mm)
  const CAPS = (s) => [[s + '_upperarm', s + '_forearm', 0.040, 'braccio'], [s + '_forearm', s + '_hand', 0.034, 'avambraccio'], [s + '_hand', s + '_mid3', 0.024, 'mano']];
  function segDist(px, py, pz, a, b) {
    const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L = abx * abx + aby * aby + abz * abz;
    let t = ((px - a.x) * abx + (py - a.y) * aby + (pz - a.z) * abz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = a.x + abx * t - px, dy = a.y + aby * t - py, dz = a.z + abz * t - pz;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  // conta i punti degli ostacoli dentro le capsule (braccio vicino alla spalla escluso per il busto: ascella)
  function collisions(sides = ['l', 'r']) {
    const O = obstacles(), out = {};
    for (const s of sides) for (const [b0, b1, r, part] of CAPS(s)) {
      const a = wpos(bone(b0)), b = wpos(bone(b1));
      for (const kind of ['abito', 'busto', 'capelli']) {
        if (part === 'braccio' && kind === 'busto') continue;
        const P = O[kind]; let c = 0;
        for (let i = 0; i < P.length; i += 3) if (segDist(P[i], P[i + 1], P[i + 2], a, b) < r) c++;
        if (c) out[`${s}.${part}↔${kind}`] = c;
      }
    }
    return out;
  }
  const nColl = (o) => Object.values(o).reduce((x, y) => x + y, 0);
  function palmNormal(s) {
    const across = wpos(bone(s + '_index1')).sub(wpos(bone(s + '_pinky1'))), along = wpos(bone(s + '_mid1')).sub(wpos(bone(s + '_hand')));
    return across.cross(along).normalize().multiplyScalar(s === 'l' ? -1 : 1);
  }
  // limiti del rig (LIMIT_ROTATION di v75): gomito ≤ 135°, torsione avambraccio −90…80°, polso ±28°
  const elbowAngle = (s) => { const u = wpos(bone(s + '_forearm')).sub(wpos(bone(s + '_upperarm'))), f = wpos(bone(s + '_hand')).sub(wpos(bone(s + '_forearm'))); return THREE.MathUtils.radToDeg(u.angleTo(f)); };
  // ricerca degli angoli: minimizza la distanza della mano dal bersaglio con ZERO collisioni ed entro i limiti
  function solveSide(s, target, ranges) {
    let best = null;
    for (const swing of ranges.swing) for (const inward of ranges.inward) for (const elbow of ranges.elbow) for (const roll of ranges.roll) {
      resetArms(); pose({ side: s, swing, inward, elbow, roll });
      if (elbowAngle(s) > 135) continue;
      const c = nColl(collisions([s])); if (c) continue;
      const hc = wpos(bone(s + '_hand')).lerp(wpos(bone(s + '_mid1')), 0.5), d = hc.distanceTo(target);
      if (!best || d < best.d) best = { swing, inward, elbow, roll, d: +d.toFixed(3) };
    }
    return best;
  }
  function bestTwist(s, cfg, desired) {
    let best = null;
    for (let tw = -90; tw <= 80; tw += 10) {
      resetArms(); pose({ side: s, swing: cfg.swing, inward: cfg.inward, elbow: cfg.elbow, roll: cfg.roll }); pose({ side: s, twist: tw, distribute: true });
      const k = palmNormal(s).dot(desired); if (!best || k > best.k) best = { tw, k };
    }
    return best.tw;
  }
  const R = (a, b, st) => { const r = []; for (let x = a; x <= b + 1e-6; x += st) r.push(x); return r; };
  const RANGES = { swing: R(15, 45, 5), inward: R(0, 30, 10), elbow: R(40, 120, 10), roll: R(0, 70, 10) };
  let postures = null;
  function computePostures() {
    T0(); const pel = wpos(bone('pelvis')), O = obstacles();
    // fronte del busto all'altezza della vita: z massimo dei punti del busto in una fascia di 4 cm (Lyra guarda +Z)
    const front = (y) => { let z = -1e9; const P = O.busto; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.02 && Math.abs(P[i]) < 0.12) z = Math.max(z, P[i + 2]); return z; };
    const yW = pel.y + 0.06, zW = front(yW);
    const tgt = (x, dy, dz) => new THREE.Vector3(pel.x + x, yW + dy, zW + dz);
    const V = {
      A1: { l: { t: tgt(0.035, 0, 0.06), palm: new THREE.Vector3(-1, 0, -1).normalize(), curl: 15, wrist: 8 },
            r: { t: tgt(-0.035, 0, 0.06), palm: new THREE.Vector3(1, 0, -1).normalize(), curl: 15, wrist: 8 } },
      A2: { l: { t: tgt(0.12, -0.03, 0.07), palm: new THREE.Vector3(-0.6, 0, -1).normalize(), curl: 18, wrist: 6 },
            r: { t: tgt(-0.12, -0.03, 0.07), palm: new THREE.Vector3(0.6, 0, -1).normalize(), curl: 18, wrist: 6 } },
      A3: { l: { t: tgt(0.04, 0, 0.06), palm: new THREE.Vector3(-1, 0, -1).normalize(), curl: 15, wrist: 8 },
            r: { t: tgt(-0.17, 0.14, 0.17), palm: new THREE.Vector3(0.5, 1, 0).normalize(), curl: 6, wrist: -10 } },
    };
    postures = {};
    for (const [name, sides] of Object.entries(V)) {
      const cfg = {};
      for (const s of ['l', 'r']) {
        const b = solveSide(s, sides[s].t, RANGES);
        if (!b) { cfg[s] = null; continue; }
        b.twist = bestTwist(s, b, sides[s].palm); b.curl = sides[s].curl; b.wrist = sides[s].wrist; cfg[s] = b;
      }
      // pose finale con entrambi i lati: controllo collisioni complessivo e quaternioni bersaglio
      resetArms();
      for (const s of ['l', 'r']) if (cfg[s]) { const c = cfg[s]; pose({ side: s, swing: c.swing, inward: c.inward, elbow: c.elbow, roll: c.roll }); pose({ side: s, twist: c.twist, distribute: true }); pose({ side: s, wrist: c.wrist, curl: c.curl }); }
      const coll = collisions(), handsGap = +wpos(bone('l_mid1')).distanceTo(wpos(bone('r_mid1'))).toFixed(3);
      postures[name] = { cfg, coll, collTot: nColl(coll), handsGap_m: handsGap, elbow: { l: +elbowAngle('l').toFixed(0), r: +elbowAngle('r').toFixed(0) },
        quats: ARMS.map((o) => o.quaternion.clone()) };
    }
    resetArms(); T1();
    return Object.fromEntries(Object.entries(postures).map(([k, v]) => [k, { cfg: v.cfg, collisioni: v.coll, totale: v.collTot, distanzaMani_m: v.handsGap_m, gomito_gradi: v.elbow }]));
  }
  let frozenBefore = false; function T0() { frozenBefore = !!window.__t33?.frozen; if (window.__t33) window.__t33.frozen = true; } function T1() { if (window.__t33) window.__t33.frozen = frozenBefore; }
  // transizione morbida verso una postura (o verso il riposo): slerp dei quaternioni locali ogni fotogramma
  const anim = { to: null, k: 0 };
  // angoli trovati da computePostures() il 2026-11-26 (0 collisioni, entro i limiti del rig): usati senza ricalcolo
  // (la ricerca dura ~8 s: sul Quest bloccherebbe la scena). Per ricalcolarli: window.__t33.computePostures()
  const SOFT = { index: 0.7, mid: 1.1, ring: 1.35, pinky: 1.6 };   // cascata dita V2 (2026-11-27)
  // L8 P01-0: parametri comuni delle pose di prova
  const FIST = { index: 1, mid: 1.05, ring: 1.1, pinky: 1.15 };      // pugno morbido (B3, mano al mento)
  const P01B1 = { swing: 30, inward: 0, elbow: 6, roll: 10, twist: 0, wrist: 4, curl: 18, casc: SOFT, thumb: 10 };
  const P01B3L = { swing: 10, inward: 60, elbow: 90, roll: 60, twist: -60, wrist: 10, curl: 30, casc: SOFT, thumb: 15 };
  const FIXED = {
    // 2026-11-26 (dita e polso con assi locali corretti, ricerca a 0 contatti su vertici reali + capsule)
    // A1 2026-11-26 (v2): mani separate, si sfiorano solo le punte degli indici (1,3 mm), nessuna sovrapposizione di dita; 0 contatti con l’abito
    // A1 2026-11-27 (B3, scelta utente): gomiti vicini al corpo (~10 cm dal busto: più vicino entrano nella gonna), mani sotto la cintura
    // separate ~2 cm, dita morbide a cascata (V2), pollice raccolto; 0 vertici dentro l’abito
    A1: { l: { swing: 25, inward: 15, elbow: 75, roll: 30, twist: 0, curl: 25, casc: SOFT, thumb: 15, wrist: -20 }, r: { swing: 25, inward: 15, elbow: 75, roll: 30, twist: 0, curl: 25, casc: SOFT, thumb: 15, wrist: -20 } },
    A2: { l: { swing: 15, inward: 15, elbow: 80, roll: 30, twist: -20, curl: 30, wrist: -10 }, r: { swing: 20, inward: 15, elbow: 70, roll: 30, twist: 10, curl: 30, wrist: -10 } },
    A3: { l: { swing: 15, inward: 30, elbow: 80, roll: 40, twist: -20, curl: 30, wrist: 5 }, r: { swing: 15, inward: 20, elbow: 90, roll: 10, twist: 80, curl: 20, wrist: -5 } },
    // L8 P01-0 (03/12, SPERIMENTALI, da scegliere visivamente): misure e mosaici in reports/lyra2/L8_P01-0_pose_statiche_2026-12-03.md
    // B1 = braccia lungo i fianchi (angolo dell'omero dalla verticale); 8/12/15 entrano nella gonna (misurato), R22/R28 = alternative pulite
    P01_B1_8: { l: { ...P01B1, swing: 34.5 }, r: { ...P01B1, swing: 34.5 } },
    P01_B1_12: { l: { ...P01B1, swing: 30.5, twist: -5 }, r: { ...P01B1, swing: 30.5, twist: 5 } },
    P01_B1_15: { l: { ...P01B1, swing: 27.5, twist: -5 }, r: { ...P01B1, swing: 27.5, twist: 5 } },
    P01_B1_R22: { l: { ...P01B1, swing: 20.5, inward: 10, elbow: 38, roll: 0, twist: -20 }, r: { ...P01B1, swing: 20.5, inward: 10, elbow: 38, roll: 0, twist: 20 } },
    P01_B1_R28: { l: { ...P01B1, swing: 14.5, twist: -10 }, r: { ...P01B1, swing: 14.5, twist: 10 } },
    // B3 = posa pensosa: mano destra a pugno morbido sotto il mento, avambraccio sinistro davanti alla vita
    P01_B3_a: { l: P01B3L, r: { swing: 0, inward: 70, elbow: 135, roll: 50, twist: 75, wrist: -20, curl: 65, casc: FIST, thumb: 20 } },
    P01_B3_b: { l: P01B3L, r: { swing: 0, inward: 70, elbow: 130, roll: 40, twist: 90, wrist: 0, curl: 65, casc: FIST, thumb: 20 } },
  };
  function buildFixed() {
    postures = {};
    for (const [name, cfg] of Object.entries(FIXED)) {
      resetArms();
      for (const s of ['l', 'r']) { const c = cfg[s]; pose({ side: s, swing: c.swing, inward: c.inward, elbow: c.elbow, roll: c.roll }); pose({ side: s, twist: c.twist, distribute: true }); pose({ side: s, wrist: c.wrist, curl: c.curl, casc: c.casc, thumb: c.thumb, thumbOp: c.thumbOp }); }
      postures[name] = { cfg, quats: ARMS.map((o) => o.quaternion.clone()) };
    }
    resetArms();
  }
  function setPosture(name) {
    if (name && !postures) buildFixed();
    anim.to = name ? postures[name].quats : ARMS.map((o) => rest.get(o)); anim.k = 0; state.posture = name || 'riposo';
  }
  function stepPosture(dt) {
    if (!anim.to) return;
    anim.k = Math.min(1, anim.k + dt / 1.2);                          // ~1,2 s
    const a = 1 - Math.exp(-dt * 5);
    ARMS.forEach((o, i) => o.quaternion.slerp(anim.to[i], anim.k >= 1 ? 1 : a));
    if (anim.k >= 1) anim.to = null;
  }
  // orienta l'osso b (dalla sua testa verso la testa di c) lungo la direzione dir (spazio mondo, assi di Lyra: +X sinistra, +Y su, +Z avanti)
  function aim(b, c, dir) { const o = bone(b), a = wpos(o), d = wpos(bone(c)).sub(a).normalize(); const t = dir.clone().normalize();
    const ax = d.clone().cross(t); const ang = THREE.MathUtils.radToDeg(d.angleTo(t)); if (ax.lengthSq() > 1e-10 && ang > 0.01) rotWorld(o, ax, ang); }
  const clearObstacles = () => { obst = null; };   // ricalcolo degli ostacoli (es. quando la colonna si muove)
  // L8 SCENA 01: il lettore della scena legge le pose come quaternioni locali (stesse pose FIXED) e ferma la transizione automatica
  const postureQuats = (name) => { if (name && !postures) buildFixed(); return name ? postures[name]?.quats : ARMS.map((o) => rest.get(o)); };
  const stopPosture = () => { anim.to = null; };
  // L8 P01-2 Natural Motion: posa da parametri (stessa costruzione di buildFixed) e ritorno morbido a quaternioni salvati
  function buildPose(cfg) {
    const keep = ARMS.map((o) => o.quaternion.clone()); resetArms();
    for (const s of ['l', 'r']) { const c = cfg[s]; if (!c) continue; pose({ side: s, swing: c.swing, inward: c.inward, elbow: c.elbow, roll: c.roll }); pose({ side: s, twist: c.twist, distribute: true }); pose({ side: s, wrist: c.wrist, curl: c.curl, casc: c.casc, thumb: c.thumb, thumbOp: c.thumbOp }); }
    const q = ARMS.map((o) => o.quaternion.clone()); ARMS.forEach((o, i) => o.quaternion.copy(keep[i])); scene.updateMatrixWorld(true);
    return q;
  }
  const toQuats = (q) => { if (q) { anim.to = q; anim.k = 0; } };
  return { pose, reset, measure, twistRing, skirtCheck, bone, gl, collisions, computePostures, setPosture, stepPosture, resetArms, FIXED, clearObstacles, aim, palmNormal, elbowAngle, ARMS, postureQuats, stopPosture, buildPose, toQuats };
}

// ===== Livello IDLE Mixamo (sperimentale): variazioni della clip rispetto al suo 1° fotogramma, sommate alla posa corrente =====
const ANIM = '/lyra2_anim_idle_mixamo_v01.glb';
// peso per osso: colonna piena, spalle 0,8, braccia e mani 0,5; testa/collo esclusi (li guida alive.js), gambe/piedi/anche esclusi
// colonna 0,6 (2026-11-26): a 1,0 l'oscillazione portava il davanti dell'abito contro le mani unite di A1
const IDLE_MASK = { spine1: 0.4, spine2: 0.4, spine3: 0.4, l_shoulder: 0, r_shoulder: 0, l_upperarm: 0.5, r_upperarm: 0.5,
  l_forearm: 0.5, r_forearm: 0.5, l_hand: 0.5, r_hand: 0.5 };
function makeIdle(scene, clip) {
  const items = [], missing = [];
  for (const tr of clip.tracks) {
    const [name, prop] = tr.name.split('.');
    if (prop !== 'quaternion' || !(name in IDLE_MASK)) continue;
    const bone = scene.getObjectByName(name);
    if (!bone) { missing.push(name); continue; }
    // riferimento = rotazione MEDIA della clip (non il 1° fotogramma): così Lyra oscilla attorno al centro
    const q0 = new THREE.Quaternion(), qa = new THREE.Quaternion(), f = new THREE.Quaternion().fromArray(tr.values, 0); let sx = 0, sy = 0, sz = 0, sw = 0;
    for (let k = 0; k < tr.values.length; k += 4) { qa.fromArray(tr.values, k); const sg = qa.dot(f) < 0 ? -1 : 1; sx += sg * qa.x; sy += sg * qa.y; sz += sg * qa.z; sw += sg * qa.w; }
    q0.set(sx, sy, sz, sw).normalize();
    items.push({ bone, name, arm: /(upperarm|forearm|hand)$/.test(name), interp: tr.createInterpolant(), q0inv: q0.invert(), base: new THREE.Quaternion() });
  }
  const I = new THREE.Quaternion(), d = new THREE.Quaternion();
  const idle = {
    on: false, t: 0, duration: clip.duration, bound: items.map((x) => x.bone.name), missing, applied: false, mask: { ...IDLE_MASK }, armScale: 0,   // 2026-11-26: solo tronco 0,4; spalle e braccia ferme così le punte delle dita restano a contatto (1,3 mm costante) e 0 contatti con l’abito
    undo() { if (this.applied) { for (const x of items) x.bone.quaternion.copy(x.base); this.applied = false; } },
    apply(t) {
      for (const x of items) {
        x.base.copy(x.bone.quaternion);
        d.fromArray(x.interp.evaluate(t % clip.duration)); d.premultiply(x.q0inv);       // d = q0⁻¹ · q(t)
        x.bone.quaternion.multiply(I.identity().slerp(d, this.mask[x.name] * (x.arm ? this.armScale : 1)));
      }
      this.applied = true;
    },
  };
  return idle;
}

// 20/12 prova B: un solo KTX2Loader (transcoder Basis in public/basis/, copiato da three), formati scelti in base alla GPU.
let KTX2 = null;
function ktx2For(gl) {
  if (!KTX2) {
    KTX2 = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl); window.__ktx2 = KTX2;
    // 21/12 prova B: il browser del Quest si presenta come «Linux, non Android» ed espone ASTC+ETC2+BC7+S3TC; three.js lo scambia per un
    // driver Mesa che emula i formati mobili e spegne ASTC/ETC (UASTC → BC7). Sul Quest ASTC è nativo: lo si riattiva solo lì,
    // e solo se l'estensione c'è davvero (il worker legge questa configurazione al primo caricamento). PC e sito: invariati.
    const c = KTX2.workerConfig;
    if (c && /OculusBrowser|Quest/.test(navigator.userAgent)) {
      c.astcSupported = !!gl.extensions.has('WEBGL_compressed_texture_astc');
      c.etc2Supported = !!gl.extensions.has('WEBGL_compressed_texture_etc');
      c.lyraQuestAstc = c.astcSupported;   // annotato nel file della prova
    }
  }
  return KTX2;
}
function Lyra({ which }) {
  const posRef = useRef(null);   // 12/12: VR vicina/lontana
  useFrame(() => { const g = posRef.current; if (g) g.position.z = VRVIEW.near ? VRVIEW.zNear : LYRA_POS[2]; });
  const url = FILES[which];
  const gl3 = useThree((s) => s.gl);
  const gltfL = useGLTF(url, true, true, (ld) => ld.setKTX2Loader(ktx2For(gl3))), { scene } = gltfL;   // 20/12: + KTX2 (v37); i GLB in WebP non cambiano   // 20/12: gltf intero (associazioni nodo ↔ oggetto) per l'esportazione GLB animata
  const animG = useGLTF(ANIM);
  const idle = useMemo(() => makeIdle(scene, animG.animations[0]), [scene, animG]);
  const { gl, camera, controls, scene: rootScene } = useThree();
  const targets = useMemo(() => {
    const list = [];
    scene.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        if (o.material && o.material.name === 'Lyra_Capelli_Cards') {
          o.material.transparent = false; o.material.alphaTest = 0.1; o.material.alphaToCoverage = true;
          o.material.depthWrite = true; o.material.side = THREE.DoubleSide; o.material.needsUpdate = true;
        }
        if (o.morphTargetDictionary) list.push(o);
      }
    });
    return list;
  }, [scene]);
  const alive = useMemo(() => createAlive(scene), [scene]);
  useEffect(() => {
    let bones = 0, nodes = 0; scene.traverse((o) => { nodes++; if (o.isBone) bones++; });
    window.__t33 = { which, scene, THREE, camera, ...makeTest(scene, gl), counts: { bones, nodes }, aliveFlags, state, idle, gltf: gltfL, gltfUrl: url };
    window.__l7a = { MIC, micStart, micStop, micCancel, micActive, micDown, micUp, speak, speakStop, speakLive, LIVE, LIVE_SAMPLES, liveApplyPreset, loadClip, evaluate, evaluateMix, previewAt, speechState, lipState, rec: [] };
  }, [scene, gl]);
  useEffect(() => {   // L7-A: inquadratura del volto (solo camera, nessuna posa)
    const head = scene.getObjectByName('head');
    window.__t33.controls = controls;   // HE-1: viste della testa
    window.__t33.faceCam = (on, dx = 0) => {   // 18/12: volto al centro (con un editor aperto Lyra ha già il suo spazio, accanto o sopra; prima dx −0,09)   // dx: spostamento laterale del punto inquadrato (EE-1: volto nella zona libera a sinistra dell'editor)
      const p = head ? wpos(head) : new THREE.Vector3(0, 1.62, -1.8);
      const tgt = on ? p.clone().add(new THREE.Vector3(dx, 0.02, 0)) : new THREE.Vector3(0, 1.0, -1.8);
      camera.position.copy(on ? tgt.clone().add(new THREE.Vector3(0, 0, 0.55)) : new THREE.Vector3(0, 1.15, 1.0));
      if (controls) { controls.target.copy(tgt); controls.update(); } else camera.lookAt(tgt);
    };
    // L7-A: mosaico varianti vocali (fermo immagine, render fuori schermo 1200x900, ritaglio della bocca)
    window.__t33.mosaic = async (variants = VARIANTS, cell = { w: 320, h: 200 }) => {
      const moments = [['it02', 0.705, 'a · "mia"'], ['it02', 1.19, 'e · "vedo"'], ['it02', 2.57, 'a · "mare"'], ['it01', 4.30, 'o · "possiamo"'], ['it02', 0.15, 'm · "Mamma"']];
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const W = 1200, H = 900, old = gl.getSize(new THREE.Vector2()), oldPR = gl.getPixelRatio(), oldAsp = camera.aspect, v0 = [0, speechState.vowelGain, speechState.jaw];
      const out = document.createElement('canvas'); out.width = 150 + variants.length * cell.w; out.height = 40 + moments.length * cell.h;
      const g = out.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, out.width, out.height); g.fillStyle = '#7ff'; g.font = '20px sans-serif';
      variants.forEach((v, j) => g.fillText(v[0], 150 + j * cell.w + 12, 28));
      window.__t33.faceCam(true); window.__t33.frozen = true;
      for (let i = 0; i < moments.length; i++) {
        const [id, tt, label] = moments[i]; g.fillStyle = '#eee'; g.fillText(label, 8, 40 + i * cell.h + cell.h / 2);
        for (let j = 0; j < variants.length; j++) {
          setVariant(variants[j]); await previewAt(id, tt); await frame();
          gl.setPixelRatio(1); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
          gl.render(rootScene, camera);
          const head = scene.getObjectByName('head'); const m = wpos(head).add(new THREE.Vector3(0, window.__t33.mouthDy ?? -0.035, 0.09)).project(camera);
          const cx = (m.x + 1) / 2 * W, cy = (1 - m.y) / 2 * H, sw = 400, sh = 250;
          g.drawImage(gl.domElement, cx - sw / 2, cy - sh / 2, sw, sh, 150 + j * cell.w, 40 + i * cell.h, cell.w - 4, cell.h - 4);
        }
      }
      gl.setPixelRatio(oldPR); gl.setSize(old.x, old.y, false); camera.aspect = oldAsp; camera.updateProjectionMatrix();
      setVariant(v0); stopSpeech(); window.__t33.frozen = false;
      let ov = document.getElementById('l7a-mosaic');
      if (!ov) { ov = document.createElement('img'); ov.id = 'l7a-mosaic'; ov.title = 'clic per chiudere'; Object.assign(ov.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', objectFit: 'contain', background: '#000', zIndex: 50, cursor: 'pointer' }); ov.onclick = () => ov.remove(); }
      ov.src = out.toDataURL('image/png'); document.body.appendChild(ov); return out.width + 'x' + out.height;
    };
  }, [scene, camera, controls, gl, rootScene]);
  const t = useMemo(() => ({ blink: 2, bt: -1, ci: 0, ct: 0 }), []);
  const lifeRig = useMemo(() => createLifeRig(scene), [scene]);
  const hf = useMemo(() => createHumanFace(scene), [scene]);   // creato con le ossa a riposo (riferimento del lid-follow)
  // passo 3a: un'istanza per variante (Video 1, Video 1 — Distanza); si azzera quando il livello si (ri)attiva
  const rbs = useMemo(() => ({ video1: createRefBehaviors(EXPRESSIONS, hf.lid, REF_PARAMS.video1), video1d: createRefBehaviors(EXPRESSIONS, hf.lid, REF_PARAMS.video1d) }), [hf]);
  const rb = rbs.video1;
  const refPrev = useMemo(() => ({ l: 'off' }), []);
  const emo = useMemo(() => createEmotionalMouth(EXPRESSIONS), []);   // passo 3b: bocca emotiva
  const pf = useMemo(() => {
    const f = createP01Face(scene);
    if (which === 'v34') {   // V34: correttivo degli angoli nei sorrisi D/E (morph presente solo nella v34)
      const base = f.setSmile;
      f.setSmile = (t, dur, name) => (typeof t === 'string' && V34_SMILE_FIX[t] != null
        ? base({ ...SMILES[t], LYRA_V3_sorriso_angoli: V34_SMILE_FIX[t] }, dur, name || t) : base(t, dur, name));
    }
    return f;
  }, [scene, which]);            // L8 P01-1: volto su comando (strato finale)
  useEffect(() => { window.__p01f = pf; }, [pf]);
  useEffect(() => { applyHair(scene); }, [scene]);   // V5: capelli scelti anche dopo il cambio di modello
  useEffect(() => {   // L8 HE-1: aggancio della geometria dei capelli; acconciatura da URL (?hair_style=nome) o editor (?hair_ed=1)
    attachHair(scene); window.__he = { HE, setHairStyle, hairIsOriginal, openHairEditor };
    const n = params.get('hair_style') || (START && !params.has('hair_style') ? 'v1_ok_rifinito' : null); if (n && !HE.presetName) fetchHairPreset(n).then((j) => j && setHairStyle(j.stile || {}, j.name || n));
    if (params.get('scene') && !SCENE.on) setTimeout(() => openScene(params.get('scene')), 800);   // L8 SCENA 01: ?scene=scena01
    if (params.get('hair_ed') === '1' && !HE.on) setTimeout(openHairEditor, 300);
  }, [scene]);
  useEffect(() => { setEditorNames(targets); if (params.get('editor') === '1' && !ED.on) openExprEditor(); }, [targets]);   // L8 EE-1
  useEffect(() => {
    window.__hf = { hf, setBlinkLayer, BLINK_LAYERS, HEMO, setFaceLayer, FACE_LAYERS, rb, rbs, setRefLayer, REF_LAYERS, emo, setMouthLayer, MOUTH_LAYERS,
      runMouthTests: async () => (await import('./human-face-tests-bocca.js')).runMouthTests({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS }),
      mouthMosaic: async (opt) => (await import('./human-face-tests-bocca.js')).mouthMosaic({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS }, opt),
      runRefTests: async (variant = 'video1') => (await import('./human-face-tests-video1.js')).runRefTests({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS, variant }),
      refMosaic: async (opt) => (await import('./human-face-tests-video1.js')).refMosaic({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS }, opt),
      runFaceTests: async () => (await import('./human-face-tests-volto.js')).runFaceTests({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS }),
      faceMosaic: async (opt) => (await import('./human-face-tests-volto.js')).faceMosaic({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS }, opt),
      runTests: async () => (await import('./human-face-tests.js')).runBlinkTests({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS }),
      mosaic: async (opt) => (await import('./human-face-tests.js')).blinkMosaic({ hf, trackFor, lifeRig, scene, t33: window.__t33, EXPRESSIONS }, opt) };
  }, [hf, lifeRig, scene]);
  useEffect(() => {
    window.__l75 = { EXP, LIFE, lifeRig, tracks, trackFor, buildLife, evalLife, LIFE_MODES, setExpr, setLife, compareModes, EXPRESSIONS,
      // test automatici (caricati solo su richiesta): await __l75.runTests()
      runTests: async () => (await import('./speech-life-tests.js')).runTests({ EXPRESSIONS, trackFor, lifeRig, scene, t33: window.__t33 }),
      // mosaico sincrono di confronto: await __l75.mosaic(rows, cols, opzioni) → dataURL JPEG
      mosaic: async (rows, cols, opt) => (await import('./speech-life-tests.js')).mosaic({ EXPRESSIONS, trackFor, lifeRig, scene, t33: window.__t33 }, rows, cols, opt) };
  }, [lifeRig, scene]);
  useFrame((s, dt) => {
    const iso = ED.on && ED.mode === 'iso', ctx = ED.on && ED.mode === 'ctx';   // L8 EE-1: editor isolato / in contesto
    pf.undo();                                          // L8 P01-1: toglie l'inclinazione della testa del fotogramma precedente (ultimo strato applicato)
    sceneUndo();                                        // L8 SCENA 02: toglie i delta di testa/occhi della scena (applicati prima di pf)
    lifeRig.undo();                                     // L7.5: toglie il delta di vita del fotogramma precedente
    idle.undo();                                        // toglie la variazione del fotogramma precedente
    window.__t33?.stepPosture?.(dt);
    if (!window.__t33?.frozen && !iso) alive(Math.min(dt, 0.1), window.__glbCam || (s.gl.xr.isPresenting ? s.gl.xr.getCamera() : s.camera));   // 20/12: durante l'export GLB lo sguardo segue uno spettatore fermo
    if (idle.on && !iso) { idle.t += dt; idle.apply(idle.t); }
    // L7-A: parlato (A acustico | B timeline | M mista). Ha la precedenza sul ciclo visemi.
    const sp = speechState.active ? speechWeights() : (lipState.active ? updateLip(Math.min(dt, 0.1)) : null);
    if (state.speech && !speechState.active && !lipState.active) state.speech = null;
    // L7.5: espressione con transizione morbida; mentre parla la bocca dell'espressione cede al lip-sync
    EXP.update(Math.min(dt, 0.1), speechState.active || lipState.active);
    // L7.5: vita nel parlato sull'orologio della timeline (fermo immagine compreso), poi delta additivi sopra alive.js
    LIFE.update(Math.min(dt, 0.1), speechState.active, speechState.t, speechState.freezeT != null);
    if (!iso) lifeRig.apply(LIFE.out);
    if (!iso) sceneTick(dt, s.gl.xr.isPresenting);                // L8 SCENA 01: tracce della scena (corpo, volto, testa, occhi; camera solo PC)
    if (!iso) pf.update(Math.min(dt, 0.1));                       // L8 P01-1: rampe, occhiolino e inclinazione (sopra alive/idle/vita)
    let w;
    // EE-1 in contesto: i pesi dell'editor PRENDONO IL POSTO di EXP (stesso writeFace, bocca che cede ai visemi);
    // gli strati Human ricevono E0 come espressione, così non aggiungono una seconda emozione.
    if (ctx) ED.E.update(Math.min(dt, 0.1), speechState.active || lipState.active);
    const EX = ctx ? ED.E : EXP, exN = ctx ? EXP.names[0] : EXP.current;
    if (iso) w = ED.out();   // EE-1 isolata: solo i pesi dell'editor, nessuno strato automatico
    else {
    if (state.faceLayer === 'natural') {
      // passo 2: profilo emotivo al posto dell'alzata generica delle sopracciglia; bocca e visemi invariati
      Object.assign(NOBROW.out, LIFE.out); NOBROW.out.brow = 0;
      w = writeFace({}, EX, NOBROW);
      HEMO.update(Math.min(dt, 0.1), { expr: exN, speakF: EX.speakF, t: speechState.active ? speechState.t : null,
        track: LIFE.track, mode: state.life, still: speechState.freezeT != null });
      HEMO.write(w);
    } else w = writeFace({}, EX, LIFE);
    const rbA = rbs[state.refLayer] || null;
    if (state.refLayer !== refPrev.l) { if (rbA) rbA.reset(); refPrev.l = state.refLayer; }   // niente gesti residui dopo off/on
    if (rbA) {
      // passo 3a: sorriso dopo il parlato, enfasi lunga, microasimmetria (prima del blink); chiusura lenta degli occhi dopo
      rbA.update(Math.min(dt, 0.1), { speaking: speechState.active && !!LIFE.track, t: speechState.active ? speechState.t : null,
        track: LIFE.track, expr: exN, speakF: EX.speakF, still: speechState.freezeT != null });
      rbA.writeFace(w);
    }
    const now = performance.now() / 1000;
    if (state.blinkLayer === 'natural' && hf.ok) {
      // Human Natural: blink, palpebre e lid-follow dal modulo human-face.js (la baseline qui sotto resta intatta)
      hf.update(Math.min(dt, 0.1), { speaking: speechState.active && !!LIFE.track, t: speechState.t, still: speechState.freezeT != null, track: LIFE.track });
      hf.write(w);
    } else {
    if (LIFE.owned) { if (t.bt < 0) t.blink = Math.max(t.blink, now + 1.5); }
    if (window.__scene?.SCENE?.on && window.__scene.SCENE.blinkHold && t.bt < 0) t.blink = Math.max(t.blink, now + 0.5);   // 12/12: niente blink automatico attorno all'occhiolino della scena   // durante il parlato i blink li decide la timeline
    if (t.bt < 0 && now > t.blink) t.bt = 0;
    if (t.bt >= 0) { t.bt += dt; const v = t.bt < 0.08 ? t.bt / 0.08 : Math.max(0, 1 - (t.bt - 0.08) / 0.12); w.eyeBlinkLeft = w.eyeBlinkRight = v; if (t.bt > 0.2) { t.bt = -1; t.blink = now + 3; } }
    if (LIFE.out.blink > 0) w.eyeBlinkLeft = w.eyeBlinkRight = Math.max(w.eyeBlinkLeft || 0, LIFE.out.blink);
    }
    if (rbA) rbA.writeEyes(w);   // chiusura lenta: massimo con il blink già scritto (non lo sostituisce)
    if (state.visemes) { t.ct += dt; if (t.ct > 0.12) { t.ct = 0; t.ci = (t.ci + 1) % VIS.length; } w[VIS[t.ci]] = 0.9; }
    if (sp) {
      for (const v of VIS) w[v] = sp[v] || 0;
      if (speechState.active && speechState.jaw > 0) w.jawOpen = jawFromVowels(sp);
      const r = window.__l7a?.rec; if (r && r.length < 4000) r.push({ mode: state.speech?.mode, t: speechState.active ? speechState.t : performance.now() / 1000, PP: w.viseme_PP, FF: w.viseme_FF, aa: w.viseme_aa, O: w.viseme_O, E: w.viseme_E });
    }
    // passo 3b: il sorriso dell'espressione segue il visema (solo con "Bocca emotiva: Human"; visemi e jawOpen V4 invariati).
    // Chiamato anche a fine frase (sp nullo) finché speakF sfuma, così l'uscita resta continua.
    if (state.mouthLayer === 'human') emo.write(w, { sp, speakF: EX.speakF, expr: exN, dt: Math.min(dt, 0.1), still: speechState.freezeT != null, jawOwned: speechState.active && speechState.jaw > 0 });
    pf.write(w);                                        // L8 P01-1: sorrisi e occhiolino su comando, sopra tutti gli strati
    voltoWrite(w);                                      // L8 19/12: chiavi di microespressione della scena (scarti sopra tutto; scene senza chiavi: invariato)
    if (sp) correggiAngoli(w);                          // L8 26/12 bocca C: gli angoli non cadono mentre parla (?bocca=A = labiale di prima)
    }
    for (const m of targets) { m.morphTargetInfluences.fill(0); for (const n in w) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = w[n]; } }
    if (RIP.winkMeter) { const P = window.__palp || (window.__palp = { on: false, l: 0, r: 0, n: 0 });   // misura wink# (Debug): palpebre reali della mesh durante l'occhiolino
      if (pf.wink) { if (!P.on) { P.on = true; P.l = P.r = 0; P.n++; } const m0 = targets.find((m) => m.name === 'Genesis9') || targets[0], d = m0?.morphTargetDictionary; if (d) { P.l = Math.max(P.l, m0.morphTargetInfluences[d.eyeBlinkLeft] || 0); P.r = Math.max(P.r, m0.morphTargetInfluences[d.eyeBlinkRight] || 0); } } else P.on = false; }
    if (ED.on && (t.es = (t.es || 0) + dt) > 0.5) {   // EE-1: morph effettivamente attivi (peso ≠ 0) per gruppo di mesh, letti dalle mesh
      t.es = 0; const G = { corpo: new Set(), sopracciglia: new Set(), ciglia: new Set(), bocca: new Set(), altro: new Set() }, all = new Set();
      for (const m of targets) {
        const g = /Mouth/.test(m.name) ? 'bocca' : /Eyebrow/.test(m.name) ? 'sopracciglia' : /Eyelash/.test(m.name) ? 'ciglia' : /^Genesis9(_\d+)?$/.test(m.name) ? 'corpo' : 'altro';
        for (const [n, i] of Object.entries(m.morphTargetDictionary)) if (Math.abs(m.morphTargetInfluences[i]) > 1e-4) { G[g].add(n); all.add(n); }
      }
      editorStats(`${ED.mode === 'iso' ? 'ISOLATA' : 'IN CONTESTO'}${ED.showB ? ' · ORIGINALE' : ''} · FPS ${PERF.fps}
morph attivi: corpo ${G.corpo.size} · sopracciglia ${G.sopracciglia.size} · ciglia ${G.ciglia.size} · bocca ${G.bocca.size}${G.altro.size ? ' · altro ' + G.altro.size : ''} · nomi unici ${all.size}`);
    }
    const info = s.gl.info.render;
    state.info = `${lightTag()} · postura ${state.posture || "riposo"}  ${url.split("/").pop()}\nFPS ${PERF.fps}  draw call ${info.calls}  triangoli ${info.triangles}\nossa ${window.__t33?.counts?.bones ?? '?'}  nodi ${window.__t33?.counts?.nodes ?? '?'}\nvita ${humanTag().length > 3 && state.life === 'espressiva' ? 'Espr.' : LIFE_MODES[state.life].label}${humanTag() ? '+' + humanTag() : ''} · ${state.expr.split(' ')[0]} · ${(LIFE.msAvg + (state.blinkLayer === 'natural' ? hf.msAvg : 0) + (state.faceLayer === 'natural' ? HEMO.msAvg : 0) + (rbs[state.refLayer] ? rbs[state.refLayer].msAvg : 0) + (state.mouthLayer === 'human' ? emo.msAvg : 0)).toFixed(2)} ms`;
  });
  return <group ref={posRef} position={LYRA_POS}><primitive object={scene} /></group>;
}

function LivePanel({ btn }) {
  const ref = useRef(null);
  const fill = (t) => { LIVE.text = t; if (ref.current) ref.current.value = t; };
  const st = liveStatus(), col = { Pronta: '#8f8', Generazione: '#ff8', Parlato: '#7ff', Errore: '#f88' }[st];
  const j = LIVE.info, m = j?.timing?.measured;
  return <div style={{ marginTop: 6, padding: 6, border: '1px solid #456', borderRadius: 6 }}>
    <b>Testo libero · Sara dal vivo (C0)</b>
    <textarea ref={ref} defaultValue={LIVE.text} maxLength={LIVE.max} rows={3} style={{ width: '100%', boxSizing: 'border-box', marginTop: 3 }}
      onInput={(e) => { LIVE.text = e.target.value; }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) speakLive(); }} />
    {btn('▶ Fai parlare Lyra', () => speakLive(), false, 'Ctrl+Invio')}{btn('■ Ferma', speakStop)}
    <div style={{ fontSize: 11 }}>Prove: {LIVE_SAMPLES.map(([l, t], i) => <span key={l}>{btn(l, () => { LIVE.sample = i; fill(t); }, LIVE.text === t)}</span>)}</div>
    <label style={{ fontSize: 11 }}><input type="checkbox" defaultChecked={LIVE.preset} onChange={(e) => { LIVE.preset = e.target.checked; }} />
      {' '}preset approvato: Mista · Sobria · +HVDB (Human palpebre e volto, Distanza, bocca emotiva)</label>
    <div>Stato: <b style={{ color: col }}>{st}</b> · espressione {state.expr.split(' ')[0]} (sezione 2){LIVE.err ? <span style={{ color: '#f88' }}> · {LIVE.err}</span> : null}</div>
    {j && <div style={{ fontSize: 11, color: '#ccc' }}>
      generazione {LIVE.genMs ?? '…'} ms (sintesi {j.synthMs} ms) · primo suono {LIVE.firstMs ?? '…'} ms · audio {j.durationSec} s<br />
      tempi: motore + correzioni misurate su questo audio (spostamento {m?.shiftMs} ms{m?.underdetermined ? `, poco determinato ${m.shiftRangeMs.join('…')}` : ''}, troncamenti {m?.truncatedBeforePause}){j.timing?.unmappedPhonemes?.length ? ` · fonemi non mappati: ${j.timing.unmappedPhonemes.join(' ')}` : ''}<br />
      frasi dal vivo in memoria del browser: {LIVE.clips} (~{LIVE.clipMB.toFixed(1)} MB; si liberano ricaricando la pagina)
    </div>}
  </div>;
}

function MicLevel() {
  const ref = useRef(null);
  useEffect(() => { let id; const f = () => { if (ref.current) { ref.current.style.width = `${Math.round(MIC.level * 100)}%`; ref.current.style.background = MIC.recording ? '#f55' : '#555'; } id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, []);
  return <div style={{ height: 8, background: '#222', borderRadius: 4, overflow: 'hidden', margin: '3px 0' }}><div ref={ref} style={{ height: '100%', width: 0 }} /></div>;
}
function MicPanel({ btn }) {
  const ref = useRef(null);
  useEffect(() => { MIC.onText = (t) => { if (ref.current) ref.current.value = t; }; return () => { MIC.onText = null; }; }, []);
  const st = MIC.recording ? 'Ascolto' : MIC.status, col = { Pronta: '#8f8', Ascolto: '#f77', Trascrizione: '#ff8', Errore: '#f88' }[st];
  const j = MIC.info;
  return <div style={{ marginTop: 6, padding: 6, border: '1px solid #456', borderRadius: 6 }}>
    <b>Ascolto · microfono (C1)</b>
    <button style={{ display: 'block', width: '100%', marginTop: 4, padding: '9px 6px', background: MIC.recording ? '#a22' : undefined, touchAction: 'none', userSelect: 'none' }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); micDown(); }} onPointerUp={micUp} onPointerCancel={micUp}
      onContextMenu={(e) => e.preventDefault()}>{MIC.recording ? '● Sto ascoltando… rilascia per finire' : '🎤 Tieni premuto per parlare'}</button>
    <MicLevel />
    <div>Stato: <b style={{ color: col }}>{st}</b>{MIC.err ? <span style={{ color: MIC.status === 'Errore' ? '#f88' : '#fc8' }}> · {MIC.err}</span> : null}
      {micActive() ? <span style={{ color: '#f77' }}> · microfono aperto</span> : <span style={{ color: '#888' }}> · microfono chiuso</span>}</div>
    <textarea ref={ref} defaultValue={MIC.text} rows={2} placeholder="testo riconosciuto (modificabile)" style={{ width: '100%', boxSizing: 'border-box' }}
      onInput={(e) => { MIC.text = e.target.value; }} onKeyDown={(e) => e.stopPropagation()} />
    {btn('✕ Annulla', micCancel, false, 'chiude il microfono e scarta l\'audio o la trascrizione in corso')}{btn('▶ Ripeti con Sara', micRepeat, false, 'prova: Lyra pronuncia il testo riconosciuto (nessuna AI)')}
    {j && j.sec != null && <div style={{ fontSize: 11, color: '#ccc' }}>trascrizione {MIC.clientMs} ms (servizio {Math.round(j.sec * 1000)} ms, modello {j.model}) · audio {j.audioSec} s</div>}
    <div style={{ fontSize: 11, color: '#999' }}>Il microfono si apre solo mentre tieni premuto (max {MIC.maxSec} s); l'audio non viene salvato.</div>
  </div>;
}

// 20/12 (3): «+ Nuovo copione» in cima a Produzione. Riusa SOLO funzioni esistenti: la dettatura (C1: micDown/micUp, servizio 5181)
// aggiunge la frase riconosciuta come nuova riga; «Ascolta con Sara» (C0: speakLive, servizio 5180) fa dire la riga del cursore.
// Il testo resta nel browser del PC (localStorage). Voce e scheda da qui: prossima fase (oggi scheda a mano + L8_SP_sara_scheda.py).
// 20/12: sotto, «Da una registrazione» (l8-copione-audio-panel.jsx): audio caricato → battute dalle pause → scheda in Produzione.
const COPIONE = { open: false, testo: (() => { try { return localStorage.getItem('lyra_copione') || ''; } catch { return ''; } })(), msg: '' };
const salvaCopione = () => { try { localStorage.setItem('lyra_copione', COPIONE.testo); } catch { /* browser senza memoria */ } };
function NuovoCopione() {
  const [, force] = useState(0), ref = useRef(null), up = () => force((x) => x + 1);
  useEffect(() => { const id = setInterval(up, 400); return () => clearInterval(id); }, []);
  const righe = COPIONE.testo.split('\n').map((x) => x.trim()).filter(Boolean);
  const metti = (t) => { COPIONE.testo = t; if (ref.current) ref.current.value = t; salvaCopione(); };
  const fineDettatura = async () => {
    const tk = MIC.token; await micUp();
    if (MIC.token === tk && MIC.status === 'Pronta' && !MIC.err && MIC.text) { metti((COPIONE.testo.trimEnd() ? COPIONE.testo.trimEnd() + '\n' : '') + MIC.text.trim()); COPIONE.msg = 'riga aggiunta: correggila se serve'; }
    up();
  };
  const ascolta = () => {
    const ta = ref.current, pos = ta ? ta.selectionStart : 0, prima = COPIONE.testo.slice(0, pos).split('\n').length - 1;
    const riga = (COPIONE.testo.split('\n')[prima] || '').trim() || righe[0];
    if (!riga) { COPIONE.msg = 'scrivi o detta prima una battuta'; return up(); }
    if (riga.length > LIVE.max) { COPIONE.msg = `battuta troppo lunga (${riga.length} caratteri, massimo ${LIVE.max}): dividila in due righe`; return up(); }
    COPIONE.msg = `▶ «${riga.length > 40 ? riga.slice(0, 40) + '…' : riga}»`; const pr = LIVE.preset; LIVE.preset = false; speakLive(riga); LIVE.preset = pr; up();   // nessun preset: gli strati delle riprese restano come sono
  };
  const mic = MIC.recording ? 'Ascolto' : MIC.status, lv = liveStatus();
  return <div className="st-copione">
    <button className={'st-new' + (COPIONE.open ? ' on' : '')} onClick={() => { COPIONE.open = !COPIONE.open; up(); }} aria-expanded={COPIONE.open}>
      + Nuovo copione{righe.length ? ` · ${righe.length} ${righe.length === 1 ? 'battuta' : 'battute'}` : ''}</button>
    {COPIONE.open && <div className="st-copione-in">
      <textarea ref={ref} defaultValue={COPIONE.testo} rows={4} placeholder="Una battuta per riga (massimo 300 caratteri ciascuna). Scrivi o detta." style={{ width: '100%', boxSizing: 'border-box' }}
        onInput={(e) => { COPIONE.testo = e.target.value; salvaCopione(); }} onKeyDown={(e) => e.stopPropagation()} />
      <div className="btns">
        <button style={{ background: MIC.recording ? '#a22' : undefined, touchAction: 'none', userSelect: 'none' }} title="tieni premuto e parla: la frase riconosciuta diventa una nuova riga (servizio di ascolto del PC)"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); micDown(); up(); }} onPointerUp={fineDettatura} onPointerCancel={fineDettatura}
          onContextMenu={(e) => e.preventDefault()}>{MIC.recording ? '● Sto ascoltando… rilascia' : '🎤 Detta (tieni premuto)'}</button>
        <button onClick={ascolta} title="Sara dice la riga dove sta il cursore (solo ascolto: niente su disco)">▶ Ascolta con Sara</button>
        <button onClick={speakStop}>■ Ferma</button>
      </div>
      <div className="hint">Dettatura: <b>{mic}</b>{MIC.err ? ` · ${MIC.err}` : ''} · Sara: <b>{lv}</b>{LIVE.err ? ` · ${LIVE.err}` : ''}{COPIONE.msg ? ` · ${COPIONE.msg}` : ''}</div>
      <div className="hint">Serve il servizio di Sara (5180) e quello di ascolto (5181) accesi sul PC (si avviano con docs\scripts\L8_avvia_servizi_voce.ps1). Il copione resta in questo browser. Voce di Sara e scheda dal copione: prossima fase (oggi: scheda in public/scene/schede/ e docs/scripts/L8_SP_sara_scheda.py).</div>
      <CopioneDaAudio />
    </div>}
  </div>;
}

// 18/12: pannello aperto/chiuso (ricordato nel browser; predefinito aperto)
const panelOpen = () => { try { return localStorage.getItem('lyra_panel') !== '0'; } catch { return true; } };
// inquadratura verticale 9:16 (solo PC): si restringe il contenitore del canvas, R3F aggiorna dimensioni e aspetto.
// 18/12: centrata nello spazio libero accanto al pannello (barra laterale su desktop, pannello sotto sul cellulare)
// 19/12 «Sala di ripresa»: il canvas sta nel monitor (.st-stage). Con una scena aperta e 9:16 attivo il canvas diventa una
// colonna verticale centrata nel monitor (le camere delle scene sono pensate per il 9:16); sul telefono resta a tutta larghezza.
function frameCanvas(on) {
  const wrap = window.__glr?.domElement?.parentElement?.parentElement; if (!wrap) return;
  const stage = wrap.parentElement, narrow = window.matchMedia('(max-width: 760px)').matches;
  if (on && !narrow && !window.__glr.xr.isPresenting && stage) {
    // 19/12: larghezza multipla di a e altezza = larghezza × b/a (intera): l'export esce con la risoluzione esatta del formato
    // (sera: formato scelto sotto il monitor, 16:9 / 1:1 / 9:16)
    const [a, b] = (FORMATI[SCENE.formato] || FORMATI['9:16']).r;
    const w = Math.floor(Math.min(stage.clientWidth, (stage.clientHeight * a) / b) / a) * a;
    Object.assign(wrap.style, { width: w + 'px', height: (w * b) / a + 'px', margin: 'auto' });
  } else Object.assign(wrap.style, { width: '100%', height: '100%', margin: '' });
}
const reframe = () => frameCanvas(SCENE.on && SCENE.frame916);
// 19/12 notte: con una scena aperta, sul monitor la rotellina avvicina/allontana la camera e il trascinamento la fa girare
// attorno a Lyra (la camera della scena è il punto di partenza; i comandi sono sotto il monitor). Bloccati durante l'export.
if (typeof window !== 'undefined') {
  const sulMonitor = (e) => { const c = window.__glr?.domElement; return SCENE.on && !REC.on && c && c.contains(e.target); };
  window.addEventListener('wheel', (e) => { if (!sulMonitor(e)) return; e.preventDefault(); e.stopPropagation(); setCamU({ z: camU().z * (e.deltaY < 0 ? 1.06 : 1 / 1.06) }); }, { passive: false, capture: true });
  let drag = null;
  window.addEventListener('pointerdown', (e) => { if (!sulMonitor(e) || e.button !== 0) return; drag = { x: e.clientX, y: e.clientY }; e.preventDefault(); e.stopPropagation(); }, { capture: true });
  window.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; orbita(-dx * 0.5, dy * 0.3); }, { capture: true });
  window.addEventListener('pointerup', () => { drag = null; }, { capture: true });
}
if (typeof window !== 'undefined') window.addEventListener('resize', () => setTimeout(reframe, 50));

// Repertorio (19/12): le stesse funzioni di prima (ripSelect, ripExpr, ripPose, ripGesture), presentate a schede.
const SC_INFO = { vieni_palco_v1: ['Vieni nel mio palco', 'Bocca C · voce di Sara'], scena02_r2_sig_presento_v6: ['Mi presento', 'Ripresa 6 · voce di Sara'], gesti_v36b_regia_catalogo_saccadi: ['Catalogo regia B', 'Cinque gesti · senza voce'],
  scena02_r2_sig: ['R2 Signature', 'Scena 02 · ripresa 2 · voce di Sara'], regia_catalogo_v36: ['Catalogo regia', '12 espressioni v36 · senza voce'] };
const SC_ORDER = [...['scena02_r2_sig_presento_v6', 'gesti_v36b_regia_catalogo_saccadi', 'scena02_r2_sig'].filter((n) => RIP_SCENES.some(([k]) => k === n)), 'regia_catalogo_v36', 'vieni_palco_v1'];   // 20/12 (3): + Catalogo regia (prima in Produzione e Archivio)
const SC_DUR = {};
if (typeof window !== 'undefined') for (const n of SC_ORDER) fetch(`/scene/${n}.json`).then((r) => r.json()).then((d) => { SC_DUR[n] = d.durata; }).catch(() => {});
const TABS = [['scene', 'Scene'], ['espr', 'Espressioni'], ['pose', 'Pose'], ['gesti', 'Gesti']];
const ARCH = { open: false, sec: {} };   // sec = sezioni dell'Archivio aperte
// 19/12 sera: riprese salvate dalla traccia Volto (/__ripresa, solo server di sviluppo): compaiono nella scheda Scene
const RIPRESE = { list: [], carica: async () => { if (SITE_ONLY) return; try { RIPRESE.list = (await (await fetch('/__ripresa')).json()).riprese || []; } catch { /* server senza /__ripresa */ } } };
if (typeof window !== 'undefined') RIPRESE.carica();
const vN = (n) => n?.match(/_v(\d+)$/)?.[1];
const infoRipresa = (nome, base, titolo) => { if (titolo) return [`${titolo} · ripresa ${vN(nome) || ''}`.trim(), 'volto ritoccato · scheda']; const b = SC_INFO[base]; return [`${b ? b[0] : base} · ripresa ${vN(nome) || ''}`.trim(), `volto ritoccato · da ${vN(base) ? 'v' + vN(base) : base}`]; };
const hudTitle = () => {
  if (SCENE.on && SCENE.data?.ripresa_volto) { const [a, b] = infoRipresa(SCENE.name, SCENE.data.ripresa_volto.base, SCENE.data.scheda ? String(SCENE.data.nome || '').split(' · ')[0] : null); return [a, b.toUpperCase(), state.model]; }
  if (RIP.gesture) return [RIP_GESTI.find(([k]) => k === RIP.gesture.key)?.[1], RIP.gesture.cat === RIP_CAT ? 'GESTO · REGIA B' : 'GESTO · V36C', state.model];
  if (SCENE.on) { const i = SC_INFO[SCENE.name]; return i ? [i[0], i[1].toUpperCase(), state.model] : [(SCENE.data?.nome || SCENE.name).split(' · ')[0], 'SCENA APERTA', state.model]; }
  return [null, null, state.model];
};
const fmtDur = (s) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '');

// 19/12 notte: colonna destra della Sala a tre schede (Produzione, Volto, Repertorio), linguette fisse e contenuto che scorre.
// Le tre schede restano montate (quella chiusa è solo nascosta): scena aperta, punto della timeline e modifiche non si perdono.
// La timeline chiede di aprire una scheda con l'evento 'lyra-sala' (clic su una chiave → Volto, su un gesto → Produzione).
const SALA_TABS = [['prod', '🎬 Produzione'], ['volto', '🙂 Volto'], ['rep', '📚 Repertorio']];
const SALA = { tab: 'rep', scroll: {} };   // scroll = posizione del contenuto di ogni scheda (si ritrova tornandoci)
function Panel({ part = 'side', voltoOpen }) {
  const [, force] = useState(0);
  const [tab, setTab] = useState('scene');
  const [sala, setSala] = useState(SALA.tab);
  const vaiA = (k) => { const b = document.querySelector('.st-side-body'); if (b) SALA.scroll[SALA.tab] = b.scrollTop;
    SALA.tab = k; setSala(k); requestAnimationFrame(() => { if (b) b.scrollTop = SALA.scroll[k] || 0; }); };
  useEffect(() => { const h = (e) => vaiA(e.detail); window.addEventListener('lyra-sala', h); return () => window.removeEventListener('lyra-sala', h); }, []);
  useEffect(() => { const id = setInterval(() => force((x) => x + 1), 500); return () => clearInterval(id); }, []);
  const T = () => window.__t33;
  const btn = (label, fn, on = false, title) => <button title={title} style={on ? { outline: '2px solid #7ff' } : undefined} onClick={() => { fn(); force((x) => x + 1); }}>{label}</button>;
  const H = ({ children }) => <div style={{ margin: '10px 0 3px', color: '#7ff', fontWeight: 'bold' }}>{children}</div>;
  // 20/12 (3): Archivio in tre sezioni richiudibili (stato ricordato finché la pagina resta aperta). Doppioni tolti: Catalogo regia,
  // Esporta video e test → Produzione/Repertorio; R2 Signature e Prova Wink → Repertorio (stessa scena, stesso modello); VR → barra in alto;
  // A2, A3, riposo → Repertorio › Pose; Expression/Hair Editor → Produzione › Strumenti. Restano qui i provini diversi e gli strumenti storici.
  const sez = (k, titolo, sotto, corpo) => <details className="st-arch-sec" open={!!ARCH.sec[k]} onToggle={(e) => { ARCH.sec[k] = e.currentTarget.open; }}>
    <summary>{titolo} <span className="hint">{sotto}</span></summary><div className="st-arch-in">{corpo}</div></details>;
  if (part === 'archivio') return <div className="st-arch-body">
    {sez('ver', '📼 Versioni e provini', 'modelli, luci, capelli e scene precedenti (i GLB storici si caricano solo quando li scegli)', <>
      <div style={{ fontSize: 12, margin: '4px 0' }}>Link diretti: {[['v32', '?glb=v32'], ['v33', '?glb=v33'], ['v34', '?glb=v34' + '&light=v41&hair=v52&hair_style=v1_ok_rifinito'], ['v35', '?glb=v35' + '&light=v41&hair=v52&hair_style=v1_ok_rifinito'], ['v35b', '?glb=v35b' + '&light=v41&hair=v52&hair_style=v1_ok_rifinito'],
        ['SCENA 01', '?glb=v34&light=v41&scene=scena01'], ['SCENA 02 provino 1', '?glb=v35' + '&light=v41&hair=v52&hair_style=v1_ok_rifinito' + '&scene=scena02'], ['SCENA 02 R2', '?glb=v35' + '&light=v41&hair=v52&hair_style=v1_ok_rifinito' + '&scene=scena02_r2'],
        ['Prova Smirk', '?glb=v36' + '&light=v41&hair=v52&hair_style=v1_ok_rifinito' + '&scene=scena02_smirk_prova'], ['Prova Wink', '?glb=v36' + '&light=v41&hair=v52&hair_style=v1_ok_rifinito' + '&scene=signature_wink_prova']].filter(([, u]) => glbOk(u.match(/glb=(v\w+)/)?.[1])).map(([l, u]) => <a key={l} href={u + '&vr=1'} style={{ marginRight: 8 }}>{l}</a>)}</div>
      <a href={`?glb=v32${VR ? '&vr=1' : ''}`}>apri v32</a>
      <br />Modello: {MODELS.map((m) => <span key={m}>{btn(m, () => chooseModel(m), state.model === m)}</span>)}
      {' '}· Luce: {Object.keys(LIGHTS).map((k) => <span key={k}>{btn(LIGHTS[k].label, () => chooseLight(k), state.light === k)}</span>)}
      {' '}· Capelli: {Object.keys(HAIR_MODES).map((k) => <span key={k}>{btn(HAIR_MODES[k], () => chooseHair(k), HAIR.mode === k)}</span>)}
      <H>Provini</H>
      {glbOk('v35') && <>{' '}{btn('🎬 Scena 02', () => (SCENE.on ? closeScene() : openScene('scena02')), SCENE.on && SCENE.name === 'scena02', 'L8 SCENA 02: «Lyra si presenta», primo provino parlato (voce Sara, bocca Mista, vita Sobria)')}</>}
      {glbOk('v35') && <>{' '}{btn('🎬 Scena 02 · ripresa 2', () => { window.__sceneGlb = null; if (SCENE.on) closeScene(); if (SCENE.name !== 'scena02_r2' || !SCENE.on) openScene('scena02_r2'); }, SCENE.on && SCENE.name === 'scena02_r2', 'L8 SCENA 02 ripresa 2 (12/12): come il provino 1, sorriso finale con denti (preset sorriso__denti_), v35')}</>}
      {' '}{btn('🎬 Prova Smirk', () => { window.__sceneGlb = null; if (SCENE.on) closeScene(); openScene('scena02_smirk_prova'); }, SCENE.on && SCENE.name === 'scena02_smirk_prova', 'PROVA 12/12: provino 1 della SCENA 02 sulla v36 con il preset LYRA_Signature_Smirk (poi ▶ sulla barra)')}
      {glbOk('v33') && <>{' '}{btn('🎬 Scena 02 · v33', () => { window.__sceneGlb = 'v33'; if (SCENE.on) closeScene(); openScene('scena02'); }, false, 'SCENA 02 recitata dalla v33 (poi ▶ sulla barra)')}{btn('· v34', () => { window.__sceneGlb = 'v34'; if (SCENE.on) closeScene(); openScene('scena02'); }, false, 'SCENA 02 recitata dalla v34')}{btn('· v35', () => { window.__sceneGlb = 'v35'; if (SCENE.on) closeScene(); openScene('scena02'); }, false, 'SCENA 02 recitata dalla v35 (volto v78, labbra originali)')}{btn('· v35b', () => { window.__sceneGlb = 'v35b'; if (SCENE.on) closeScene(); openScene('scena02'); }, false, 'SCENA 02 recitata dalla v35b (senza soft heart)')}</>}
      {glbOk('v34') && <>{' '}{btn('🎬 Scena 01', () => (SCENE.on ? closeScene() : openScene('scena01')), SCENE.on, 'L8 SCENA 01: riproduzione del video 5 (barra in basso: ⏮ ▶/⏸, posizione, 9:16, rilettura del file)')}</>}
      <details style={{ marginTop: 6 }}><summary>L8 P01-0 · pose statiche (prova)</summary>
        <select defaultValue="" onChange={(e) => { const v = e.target.value; T().idle.on = false; T().setPosture(v || null); }} style={{ fontSize: 12 }}>
          <option value="">— riposo —</option>
          {P01_POSES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
        <div style={{ fontSize: 11, color: '#aaa' }}>B1_8/12/15: mani dentro la gonna (misurato) · B3_c = B3_a con testa inclinata, solo nel mosaico</div>
      </details>
      <details style={{ marginTop: 6 }}><summary>L8 P01-1 · volto su comando (prova)</summary>
        {btn('Sorriso con denti (B2 · D)', () => window.__p01f?.setSmile('d_denti', 1.2))}{btn('Pensierosa (B4)', () => window.__p01f?.setSmile('pensierosa', 0.8))}
        {btn('Sorriso aperto finale (B9 · E)', () => window.__p01f?.setSmile('d_denti2', 0.6))}{btn('B9 · E occhi più aperti', () => window.__p01f?.setSmile('e_occhi', 0.6))}<br />
        {btn('Riposo (prova)', () => window.__p01f?.setSmile('riposo', 1.0))}{btn('Sorriso spento', () => window.__p01f?.setSmile('off', 0.8))}<br />
        <span style={{ opacity: 0.7 }}>precedenti: </span>{btn('B2 vecchio', () => window.__p01f?.setSmile('denti', 1.2))}{btn('B9 vecchio', () => window.__p01f?.setSmile('aperto', 0.6))}{btn('C bocca chiusa', () => window.__p01f?.setSmile('d_occhi', 1.0))}<br />
        {btn('Occhiolino sx', () => window.__p01f?.winkCmd('l'))}{btn('Occhiolino dx', () => window.__p01f?.winkCmd('r'))}
        {btn('Sorriso asimm. sx (B7)', () => window.__p01f?.setSmile(asymSmile('l'), 0.4, 'asimmetrico sx'))}<br />
        {btn('Testa verso sx', () => window.__p01f?.setTilt(5, 0.8))}{btn('Testa verso dx (video, occhiolino sx)', () => window.__p01f?.setTilt(-5, 0.8))}{btn('Testa dritta', () => window.__p01f?.setTilt(0, 0.8))}
        {btn('Azzera P01-1', () => window.__p01f?.reset())}
        <div style={{ fontSize: 11, color: '#aaa' }}>Comandi singoli, nessuna timeline. Si sommano all'espressione scelta (meglio con E0 Neutro).</div>
      </details>
    </>)}
    {sez('live', '🎙 Laboratorio Live', 'voce di Sara, dettatura e labiale dal microfono · servizi locali del PC', <>
      <H>Prova con Sara · testo → voce e labiale</H>
      <div className="hint">Ascolto immediato: WAV e tempi delle parole restano in memoria (servizio di Sara 5180), nulla su disco.</div>
      {PHRASES.map(([id, l, txt]) => <span key={id}>{btn('▶ ' + l, () => say(id), state.speech?.id?.endsWith(id), txt)}</span>)}
      {btn('■ Ferma', speakStop)}
      <div style={{ fontSize: 11, color: '#aaa' }}>{PHRASES.map(([, l, txt]) => `${l}: ${txt}`).join('  ')}</div>
      <LivePanel btn={btn} />
      Bocca: {btn('Precisa', () => { state.lipMode = 'B'; }, state.lipMode === 'B', 'segue i fonemi (P/B/M chiuse, F/V)')}{btn('Dal suono', () => { state.lipMode = 'A'; }, state.lipMode === 'A', 'vecchio metodo: segue solo il volume')}{btn('Mista', () => { state.lipMode = 'M'; }, state.lipMode === 'M', 'apertura dal volume + labbra chiuse su P/B/M e F/V')}<br />
      Vista: {btn('Volto', () => T().faceCam(true))}{btn('Figura intera', () => T().faceCam(false))}
      {state.speech && <div>▶ sta parlando · {LIP[state.speech.mode]}</div>}
      <div style={{ marginTop: 4 }}>Vita nel parlato: {LIFE_ORDER.map((m) => <span key={m}>{btn(LIFE_MODES[m].label, () => setLife(m), state.life === m,
        m === 'off' ? 'riferimento: nessun effetto' : m === 'sobria' ? 'sopracciglia, cenni, sguardo e blink discreti' : 'un po\' più evidenti, mai teatrali')}</span>)}</div>
      <div>Palpebre: {Object.entries(BLINK_LAYERS).map(([k, l]) => <span key={k}>{btn(l, () => setBlinkLayer(k), state.blinkLayer === k,
        k === 'l75' ? 'riferimento: blink attuale di L7.5' : 'sperimentale: curva più umana, chiusura esatta con ogni espressione, palpebre che seguono lo sguardo')}</span>)}</div>
      <div>Volto: {Object.entries(FACE_LAYERS).map(([k, l]) => <span key={k}>{btn(l, () => setFaceLayer(k), state.faceLayer === k,
        k === 'l75' ? 'riferimento: alzata di sopracciglia uguale per tutte le espressioni' : 'sperimentale: sopracciglia e guance con un profilo per ogni espressione durante il parlato (bocca invariata)')}</span>)}</div>
      <div>Comportamenti: {Object.entries(REF_LAYERS).map(([k, l]) => <span key={k}>{btn(l, () => setRefLayer(k), state.refLayer === k,
        k === 'off' ? 'nessun comportamento aggiuntivo' : k === 'video1' ? 'dal video 1 (ricostruzione artistica): sorriso dopo il parlato, enfasi lunga delle sopracciglia, microasimmetria, chiusura lenta degli occhi'
          : 'come Video 1, con sorriso dopo il parlato ed enfasi delle sopracciglia più ampi per la distanza di ~2 m (asimmetria e chiusura lenta invariate)')}</span>)}</div>
      <div>Bocca emotiva: {Object.entries(MOUTH_LAYERS).map(([k, l]) => <span key={k}>{btn(l, () => setMouthLayer(k), state.mouthLayer === k,
        k === 'off' ? 'sorriso ×0,7 fisso durante il parlato (L7.5)' : 'sperimentale: con E1/E3 il sorriso segue il visema (pieno su A/E/I, ridotto su P/B/M, F/V, O/U); su P/B/M e F/V nessun residuo di apertura')}</span>)}</div>
      {state.lipMode === 'A' && state.life !== 'off' && <div style={{ fontSize: 11, color: '#fa8' }}>con "Dal suono" la vita è spenta (serve l'orologio della timeline: Mista o Precisa)</div>}
      <div>Espressione: {EXP.names.map((n) => <span key={n}>{btn(n, () => setExpr(n), state.expr === n)}</span>)}</div>
      {btn(state.visemes ? 'Ciclo visemi: ON' : 'Ciclo visemi: OFF', () => { state.visemes = !state.visemes; }, state.visemes)}
      <div>Postura: {btn('A1', () => { T().idle.on = false; T().setPosture('A1'); })}{btn('A1 + idle', () => { T().setPosture('A1'); T().idle.on = true; })}{btn('Torna a riposo', () => T().setPosture(null), false, 'riposo senza fermare la voce (Repertorio › Pose ferma prima voce e scena)')}</div>
      <H>Dettatura · voce → testo</H>
      <div className="hint">Tieni premuto e parla: il testo riconosciuto è modificabile e «Ripeti con Sara» lo fa pronunciare. Per scrivere un copione: Produzione → + Nuovo copione.</div>
      <MicPanel btn={btn} />
      <H>La mia voce in diretta · labiale sul microfono</H>
      <div className="hint">Lyra muove le labbra sulla tua voce mentre parli (stima acustica da volume e spettro, la stessa del viewer v32). Nessun servizio, niente registrato.</div>
      {btn(lipState.source === 'mic' ? '● In diretta: ferma' : '🎙 Avvia la voce in diretta', () => { ARCH.micErr = ''; if (lipState.source === 'mic') stopLip(); else startMic().catch((e) => { ARCH.micErr = 'microfono non disponibile: ' + (e.message || e.name); }); }, lipState.source === 'mic')}
      <span className="hint">{lipState.source === 'mic' ? ` livello ${'▮'.repeat(Math.round(lipState.level * 8)).padEnd(8, '▯')}` : ARCH.micErr ? ` ⚠ ${ARCH.micErr}` : ' microfono chiuso'}</span>
    </>)}
    {sez('diag', '🧪 Diagnostica', 'validazioni, misure FPS e cicli di confronto (i risultati vanno in reports/lyra2/diag/)', <>
      <div className="btns">
      {glbOk('v34') && btn('▶ Validazione v34 (~3 min)', runValidation, false, 'riposo · E0–E7 · sorrisi D/E · blink/occhiolino · Sara · Human · testa/sguardo · pose · prestazioni v34/v33')}{btn('■ Ferma', speakStop)}
      {glbOk('v34') && <>{' '}{btn('▶ Diagnosi capelli (3 config, ~45 s)', runHairDiag, false, 'v34 · luce V4.1 · riposo: capelli del GLB, V5.2, V5.2 + v1_ok_rifinito; risultati in reports/lyra2/diag/')}</>}
      {glbOk('v33') && <>{' '}{btn('▶ Diagnosi FPS (4 config, ~2,5 min)', runDiag, false, 'v33/v34 × luce Originale/V4.1 × riposo, sorriso D, sorriso E; risultati salvati in reports/lyra2/diag/')}</>}
        {btn('▶ Test scene (~100 s)', runTestScene, false, 'FPS durante R2 v6 (con Sara), catalogo regia B con saccadi e catalogo gesti v36c, riprodotti per intero; risultati in reports/lyra2/diag/')}{btn('▶ Test v36 (~35 s)', runTest36, false, 'solo il modello caricato: riposo, Smile 70%, Smirk, Wink, R22, Sara; FPS e frame time in reports/lyra2/diag/')}
      </div>
      {' '}<span style={{ color: '#7ff' }}>{/^(VAL|DIAG)/.test(state.compare || '') ? state.compare : DIAG.lines ? `DIAG ${DIAG.title}: ${DIAG.lines.join(' | ')} → ${DIAG.file}` : VAL.summary ? 'ultima validazione: ' + VAL.summary : ''}</span>
      <div>Confronta 3 modalità di bocca: {PHRASES.map(([id, l]) => <span key={id}>{btn(l, () => compareModes(id))}</span>)}</div>
      <div>{btn('▶ Verifica 3a', runVerify3a, false, 'ciclo automatico (~65 s): Sobria · +HVD E1 → +HVD E6 → +HV1 E1 → +HV E1, Frase 1, 6 s fermi dopo ogni frase')}{btn('▶ Verifica 3b', runVerify3b, false, 'ciclo automatico (~80 s): Sobria · +HVDB E1 → +HVD E1 → +HVDB E3 → +HVD E3 → +HVDB E6, Frase 1, 6 s fermi dopo ogni frase')}</div>
      {state.compare && <div>⇄ confronto: {state.compare}</div>}
      <details style={{ marginTop: 10 }}><summary>Diagnostica (braccio sinistro, prove L8)</summary>
        {btn('A1 elegante (= A1)', () => T().setPosture('A1'))}{btn('Riposo ossa', () => T().reset())}
        {btn('Braccia giù', () => { T().reset(); T().pose({ side: 'l', swing: 45 }); T().pose({ side: 'r', swing: 45 }); })}
        {btn('Gomito 90°', () => { T().reset(); T().pose({ side: 'l', swing: 45, elbow: 90 }); })}
        {btn('Polso + dita', () => { T().reset(); T().pose({ side: 'l', swing: 45, elbow: 60, wrist: 25, curl: 25 }); })}
        {btn('Torsione 60° rigida', () => { T().reset(); T().pose({ side: 'l', swing: 45, elbow: 60 }); T().pose({ side: 'l', twist: 60 }); })}
        {btn('Torsione 60° ripartita', () => { T().reset(); T().pose({ side: 'l', swing: 45, elbow: 60 }); T().pose({ side: 'l', twist: 60, distribute: true }); })}
        {btn('Coscia 10°', () => { T().reset(); T().pose({ side: 'l', thigh: 10 }); })}
      </details>
    </>)}
    <div id="info">{state.info}</div>
  </div>;

  if (typeof document !== 'undefined') document.body.classList.toggle('ed-open', !!(ED.on || HE.on));   // editor aperto: il repertorio si nasconde, Lyra resta visibile
  const item = (key, on, titolo, sotto, extra, onClick) => <button key={key} className={'st-item' + (on ? ' on' : '')} onClick={() => { onClick(); setTimeout(() => force((x) => x + 1), 120); }}>
    <span className="st-thumb">{titolo.slice(0, 1)}</span><span className="st-item-txt"><b>{titolo}</b>{sotto && <small>{sotto}</small>}</span>{extra && <span className="st-item-x">{extra}</span>}</button>;
  const produzione = <>
      {!SITE_ONLY && <NuovoCopione />}
      {!SITE_ONLY && <SchedaP1 onOpen={(n) => { window.__sceneGlb = null; ripFree(); SCENE.data = null; openScene(n); force((x) => x + 1); }} />}
      <h3 className="st-h3">Riprese ed export</h3>
      <div className="btns">
        {btn('⏺ Esporta video', () => (VOLTO.dirty ? (document.getElementById('vid-st').textContent = 'Chiavi del volto non salvate: salva prima la nuova ripresa (il video prenderebbe il nome della scena di partenza).')
          : (lipState.source === 'mic' && stopLip(), exportVideo({ gl: window.__glr, onStatus: (m) => { const e = document.getElementById('vid-st'); if (e) e.textContent = m; } }))), REC.on, 'registra la scena aperta dall’inizio alla fine nel formato scelto sotto il monitor, voce Sara')}
        {!SITE_ONLY && btn('📦 Esporta GLB', () => (VOLTO.dirty ? (document.getElementById('vid-st').textContent = 'Chiavi del volto non salvate: salva prima la nuova ripresa (il GLB prenderebbe il nome della scena di partenza).')
          : REC.on ? null : (lipState.source === 'mic' && stopLip(), exportGLB({ gl: window.__glr, onStatus: (m) => { const e = document.getElementById('vid-st'); if (e) e.textContent = m; } }))), GLBX.on, 'GLB animato e parlato della ripresa aperta, per altre scene XR: Lyra (capelli come nella Sala) con corpo, volto, sguardo e labiale cotti in un\'animazione a 30 fps, voce in un WAV accanto. Si registra in tempo reale dall\'inizio alla fine. File in exports/glb/anim/')}
        <span id="vid-st" style={{ marginLeft: 6, color: '#7ff' }} />
      </div>
      <div className="hint">Salvataggi ed export funzionano solo con il server del PC. Scene, espressioni, pose e gesti: 📚 Repertorio · test e diagnosi: 🗄 Archivio.</div>
      <h3 className="st-h3">Strumenti di produzione</h3>
      <div className="btns">
        {btn('🎛 Expression Editor', () => (ED.on ? closeExprEditor() : openExprEditor()), ED.on, 'EE-1: editor manuale dei morph del volto (pannello a destra)')}
        {btn('💇 Hair Editor', () => { if (HE.on) closeHairEditor(); else { if (ED.on) closeExprEditor(); openHairEditor(); } }, HE.on, 'HE-1: riga, ciocche anteriori, gruppi manuali (pannello a destra)')}
      </div>
      <details className="sec"><summary>Configurazione di ripresa</summary>
        <div className="hint" style={{ marginTop: 2 }}>{lightTag()}</div>
        <div className="btns">
          {btn('↻ Rileggi il file', () => SCENE.on && sceneReload(), false, 'rilegge il file della scena aperta (tempi e azioni modificati)')}
          {SCENE.on && SCENE.data?.confronto !== null && btn('A/B', sceneAB, false, 'confronto A/B: scena originale ↔ alternativa, stessa posizione')}
        </div>
      </details>
    </>;
  const repertorio = <>
      <div className="st-tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'scene' && <div className="st-list">{SC_ORDER.map((n) => item(n, SCENE.on && SCENE.name === n, SC_INFO[n][0], SC_INFO[n][1], fmtDur(SC_DUR[n]), () => ripSelect(n)))}
        {RIPRESE.list.length > 0 && <div className="st-sub">Riprese con il volto ritoccato</div>}
        {RIPRESE.list.map((r) => { const [a, b] = infoRipresa(r.nome, r.base, r.titolo); return item(r.nome, SCENE.on && SCENE.name === r.nome, a, `${b} · ${r.chiavi} ${r.chiavi === 1 ? 'chiave' : 'chiavi'}`, fmtDur(r.durata), () => ripSelect(r.nome)); })}
        <div className="hint">Scegli una scena e premi ▶ Riproduci sotto il monitor.</div></div>}
      {tab === 'espr' && <div className="st-grid2">{RIP_EXPR.map(([k, l]) => item(k, ripExprOn(k), l.replace(/ · (regia B|palco)/, '').replace('Signature ', ''), l.includes('regia B') ? 'regia B' : l.includes('· palco') ? 'nuova · bocca C' : l.includes('Signature') ? 'Signature' : '', null, () => ripExpr(k)))}
        <div className="hint">Le espressioni si provano a scena chiusa.</div></div>}
      {tab === 'pose' && <div className="st-list">{RIP_POSES.map(([p, l]) => item(String(p), !SCENE.on && RIP.pose === p, l, '', null, () => ripPose(p)))}
        <div className="hint">Le pose si provano a scena chiusa.</div></div>}
      {tab === 'gesti' && <div className="st-list">{RIP_GESTI.map(([k, l, c]) => item(k, SCENE.on && SCENE.name === ripCat(k) && RIP.gestureLast === k, l, c ? 'v36c · approvato su PC e Quest · volto, sguardo e testa' : 'regia B · volto, sguardo e testa', null, () => ripGesture(k)))}
        {btn('↻ Rifai l’ultimo gesto', () => RIP.gestureLast && ripGesture(RIP.gestureLast))}</div>}
      <div className="hint">A scena chiusa: trascina su Lyra per ruotare, rotellina o due dita per lo zoom. Con una scena aperta la camera si regola sotto il monitor.</div>

    </>;
  return <aside id="panel" className="card st-side">
    <div className="st-side-tabs" role="tablist">{SALA_TABS.filter(([k]) => k !== 'volto' || !SITE_ONLY).map(([k, l]) => <button key={k} role="tab" aria-selected={sala === k} className={sala === k ? 'on' : ''} onClick={() => vaiA(k)}>{l}</button>)}</div>
    <div className="st-side-body">
      <div hidden={sala !== 'prod'} className="st-pane">{produzione}</div>
      {!SITE_ONLY && <div hidden={sala !== 'volto'} className="st-pane">
        <VoltoEditor onOpen={voltoOpen} />{!(SCENE.on && SCENE.data) && <div className="hint">Apri una scena (Repertorio o Produzione): qui compaiono i cursori delle microespressioni e i comandi della chiave selezionata. Clic su un rombo della traccia Volto per sceglierla.</div>}
      </div>}
      <div hidden={sala !== 'rep'} className="st-pane">{repertorio}</div>
    </div>
  </aside>;
}

// 20/12 (3): «La mia voce in diretta» aperta → segnale nella barra in alto (clic = chiude il microfono)
function MicDiretta() {
  const [, force] = useState(0);
  useEffect(() => { const id = setInterval(() => force((x) => x + 1), 400); return () => clearInterval(id); }, []);
  if (lipState.source !== 'mic') return null;
  return <button className="st-ghost" style={{ color: '#f77', borderColor: '#a33' }} onClick={() => { stopLip(); force((x) => x + 1); }} title="Lyra segue la tua voce dal microfono: clic per chiudere">● microfono aperto</button>;
}

function Studio() {
  const [, force] = useState(0);
  useEffect(() => {   // 19/12 notte: il monitor cambia misura con la griglia (timeline, finestra): si reinquadra il formato
    const st = document.querySelector('.st-stage'); if (!st || !window.ResizeObserver) return;
    const ro = new ResizeObserver(() => reframe()); ro.observe(st); return () => ro.disconnect();
  }, []);
  const arch = () => { if (ARCH.open && lipState.source === 'mic') stopLip(); ARCH.open = !ARCH.open; force((x) => x + 1); if (ARCH.open) setTimeout(() => document.getElementById('archivio')?.scrollIntoView({ behavior: 'smooth' }), 60); };
  return <div className="studio">
    <header className="st-top">
      <span className="st-logo"><span className="st-mark">L</span><b>Lyra</b><span>Digital Actor</span></span>
      <span className="st-hdr-title">Sala di ripresa</span>
      <span className="sp" />
      <button className="st-ghost" onClick={arch} aria-expanded={ARCH.open} title="modelli, scene, provini e strumenti precedenti">🗄 Archivio</button>
      <MicDiretta />
      {VR && <button className="st-vr" onClick={() => store.enterVR()} title="entra nella scena con il visore (Quest)">🥽 VR</button>}
    </header>
    <div className="st-cols">
        <section className="card st-monitor">
          <div className="st-stage">
            <Canvas camera={{ position: [0, 1.15, 1.0], fov: 40 }} gl={{ antialias: true }}>
              {VR ? <XR store={store}><Scene /></XR> : <Scene />}
            </Canvas>
            <MonitorHud info={hudTitle} />
          </div>
          <Transport onFormato={(f) => { SCENE.formato = f; reframe(); force((x) => x + 1); }} onPlay={() => { ripPlay(); force((x) => x + 1); }} onRestart={() => { ripRestart(); force((x) => x + 1); }} onClose={() => { closeScene(); force((x) => x + 1); }} />
        </section>
      <Panel voltoOpen={async (n) => { await RIPRESE.carica(); ripSelect(n); for (let i = 0; i < 50 && !(SCENE.on && SCENE.name === n); i++) await sleep(100); force((x) => x + 1); }} />
      <SceneTimeline pronta={() => !SCENE.on && SC_INFO[RIP.scene]?.[0]} modifica={!SITE_ONLY} />
    </div>
    {ARCH.open && <section id="archivio" className="card st-archive">
      <div className="st-arch-head"><h2>🗄 Archivio</h2><span className="hint">modelli, scene, provini e strumenti precedenti (i GLB storici si caricano solo quando li scegli)</span><span className="sp" /><button className="st-ghost" onClick={arch}>✕ Chiudi archivio</button></div>
      <Panel part="archivio" />
    </section>}
  </div>;
}

// ---- Pannello 3D per la VR (il pannello HTML in VR non si vede) ----
function canvasTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// L7 C1: pulsante VR da TENERE PREMUTO (grilletto giù = microfono aperto, su o raggio fuori dal pulsante = fine)
function VRHoldBtn({ position, label, onDown, onUp }) {
  const tex = useMemo(() => canvasTex(256, 96), []);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const g = tex.image.getContext('2d');
    g.fillStyle = held ? '#a22' : '#222'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#f77'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 92);
    g.fillStyle = '#fff'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(held ? '● ascolto…' : label, 128, 48);
    tex.needsUpdate = true;
  }, [held, label, tex]);
  const up = () => { if (held) { setHeld(false); onUp(); } };
  return <mesh position={position} onPointerDown={(e) => { e.stopPropagation(); setHeld(true); onDown(); }} onPointerUp={(e) => { e.stopPropagation(); up(); }}
    onPointerLeave={up} onPointerCancel={up}>
    <planeGeometry args={[0.2, 0.075]} /><meshBasicMaterial map={tex} toneMapped={false} />
  </mesh>;
}
function VRBtn({ position, label, onPress, active = false, tabStyle = false }) {   // 12/12: schede (tabStyle/active) + testo ridotto se non entra
  const tex = useMemo(() => {
    const t = canvasTex(256, 96), g = t.image.getContext('2d');
    g.fillStyle = active ? '#0b6b75' : tabStyle ? '#2a2440' : '#222'; g.fillRect(0, 0, 256, 96);
    g.strokeStyle = active ? '#ff6' : tabStyle ? '#c9f' : '#7ff'; g.lineWidth = active ? 8 : 4; g.strokeRect(3, 3, 250, 90);
    let fs = 26; g.font = `bold ${fs}px sans-serif`; while (fs > 16 && g.measureText(label).width > 236) { fs -= 1; g.font = `bold ${fs}px sans-serif`; }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 48);
    t.needsUpdate = true; return t;
  }, [label, active, tabStyle]);
  const [hover, setHover] = useState(false);
  return <mesh position={position} scale={hover ? 1.08 : 1} onClick={(e) => { e.stopPropagation(); onPress(); }}
    onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
    <planeGeometry args={[0.2, 0.075]} /><meshBasicMaterial map={tex} toneMapped={false} />
  </mesh>;
}
// tipo di sessione XR: 'VR' = immersive-vr opaca · 'AR' = immersive-ar (passthrough). Solo diagnostica FPS.
const sessionKind = (gl) => { const m = gl?.xr?.getSession?.()?.environmentBlendMode; return m ? (m === 'opaque' ? ' · VR' : ' · AR') : ''; };
// 12/12: sul tabellone VR la scena in corso e, nel catalogo di regia, la riga della tabella
const sceneLine = () => { const sg = (SCENE.data?.segni || []).filter((x) => x.t <= SCENE.t + 1e-3).pop(); return `${SCENE.playing ? '▶' : '⏸'} ${SCENE.t.toFixed(1)} s${sg ? ' · ' + sg.riga : ' · ' + SCENE.name}`; };
function VRBoard() {
  const tex = useMemo(() => canvasTex(512, 240), []);
  const gl = useThree((s) => s.gl);
  const acc = useMemo(() => ({ t: 0, n: 0, fps: 0 }), []);
  useFrame((_, dt) => {
    acc.t += dt; acc.n++; if (acc.t < 0.5) return;
    acc.fps = Math.round(acc.n / acc.t); acc.t = 0; acc.n = 0;
    const g = tex.image.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.8)'; g.fillRect(0, 0, 512, 240);
    g.fillStyle = '#7ff'; g.font = '26px monospace';
    if (!RIP.debug) {   // 12/12 sera: a debug chiuso solo lo stato delle riprese
      g.font = 'bold 28px sans-serif'; g.fillText(`Lyra ${state.model} · riprese`, 14, 44); g.font = '24px monospace';
      g.fillText(ripStatus(), 14, 100); g.fillStyle = '#9ab'; g.fillText('Espressioni e pose: a scena chiusa', 14, 160);
      tex.needsUpdate = true; return;
    }
    const L = state.info.split('\n');
    if (DIAG.lines && !state.compare) {   // risultati della diagnosi: fps riposo/D/E · frame time p95 e CPU (ms) del sorriso D
      g.fillText(`FPS ${acc.fps} · DIAG ${DIAG.title}${sessionKind(gl)}`, 14, 36); g.font = '22px monospace';
      const sp = Math.min(40, 168 / DIAG.lines.length); if (sp < 40) g.font = '20px monospace'; DIAG.lines.forEach((l, i) => g.fillText(l, 14, 72 + i * sp)); tex.needsUpdate = true; return;
    }
    [`FPS ${acc.fps} · ${state.model} · cap ${HAIR_MODES[HAIR.mode].split(' ')[0]} · ${LIGHTS[state.light].short}${sessionKind(gl)}`, `dc ${PERF.calls} · tri ${Math.round(PERF.tris / 1000)}k · ${lipLabel()}`, SCENE.on ? sceneLine() : (L[3] || ''),
      state.compare ? (/^(VAL|DIAG)/.test(state.compare) ? state.compare : `confronto: ${state.compare}`) : (LIVE.genMs != null || LIVE.status !== 'Pronta' ? liveLine() : (VAL.summary ? 'VAL ' + VAL.summary : '')), RIP.winkMeter && window.__palp?.n ? `wink#${window.__palp.n} sx ${window.__palp.l.toFixed(2)} dx ${window.__palp.r.toFixed(2)}` : `audio: ${speechState.active ? 'Sara parla' : 'silenzio'}`].forEach((l, i) => g.fillText(l, 14, 36 + i * 44));
    tex.needsUpdate = true;
  });
  return <mesh position={[0, 0.69, 0]}><planeGeometry args={[0.44, 0.206]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}
function VRPanel() {
  const T = () => window.__t33;
  const cycle = (list, cur, k) => list[(list.indexOf(cur) + k + list.length) % list.length];
  // 12/12: pannello a SCHEDE (prima ~70 pulsanti in un'unica griglia). Riga fissa: schede + Ferma + Esci; sotto solo la scheda scelta.
  const [tab, setTab] = useState(() => sessionStorage.getItem('vrTab') || 'scene');
  const [, setNearTick] = useState(0);   // ridisegna l'etichetta del pulsante vicina/lontana
  const pick = (k) => { sessionStorage.setItem('vrTab', k); setTab(k); };
  const scn = (name, glb = null) => () => { window.__sceneGlb = glb; return SCENE.on && SCENE.name === name ? sceneToggle() : (SCENE.on && closeScene(), openScene(name, { autoplay: true })); };
  const rst = (name) => () => { window.__sceneGlb = null; return SCENE.on && SCENE.name === name ? sceneRestart() : (SCENE.on && closeScene(), openScene(name, { autoplay: true })); };
  const s02 = (glb) => () => { window.__sceneGlb = glb; if (SCENE.on) closeScene(); openScene('scena02', { autoplay: true }); };
  const glx = useThree((s) => s.gl);
  const [inXR, setInXR] = useState(false);   // 12/12 notte: pannello 3D solo in VR/AR (window.__vrPanelPC = true per vederlo sul PC)
  useEffect(() => { const on = () => setInXR(true), off = () => setInXR(false); glx.xr.addEventListener('sessionstart', on); glx.xr.addEventListener('sessionend', off);
    return () => { glx.xr.removeEventListener('sessionstart', on); glx.xr.removeEventListener('sessionend', off); }; }, [glx]);
  const [, setTick] = useState(0);   // 12/12 sera: etichette vive (Play/Pausa, voce attiva)
  useEffect(() => { const id = setInterval(() => setTick((x) => x + 1), 300); return () => clearInterval(id); }, []);
  // 12/12 sera: pannello delle RIPRESE (v36). Le schede storiche (Voce, Volto, Corpo, Modello, Test) sono nell'archivio del PC;
  // i test che servono ancora sono dentro "Debug", chiuso all'avvio.
  const TABS = [['scene', '🎬 Scene'], ['espr', '🙂 Espressioni'], ['pose', '🧍 Pose']];
  const cur = TABS.some(([k]) => k === tab) ? tab : 'scene';
  const pad = (a) => [...a, ...Array((3 - (a.length % 3)) % 3).fill(['', null])];
  const SECTIONS = {
    scene: [...pad(RIP_SCENES.map(([n, l]) => [l, () => ripSelect(n), SCENE.on && SCENE.name === n])),
      [ripOwn() && SCENE.playing ? '⏸ Pausa' : '▶ Play', ripPlay, ripOwn() && SCENE.playing], ['⏮ Riparti', ripRestart], ['✕ Chiudi scena', closeScene]],
    espr: RIP_EXPR.filter(([k]) => !k.startsWith('p:LYRA_palco_')).map(([k, l]) => [l, () => ripExpr(k), ripExprOn(k)]),
    pose: [...pad(RIP_POSES.map(([p, l]) => [l, () => ripPose(p), !SCENE.on && RIP.pose === p])), ...RIP_GESTI.filter((g) => !g[2]).map(([k, l]) => ['👋 ' + l, () => ripGesture(k), !!RIP.gesture && RIP.gesture.key === k])],
    debug: [[RIP.winkMeter ? 'Misura wink#: ON' : 'Misura wink#', () => { RIP.winkMeter = !RIP.winkMeter; if (window.__palp) window.__palp.n = 0; }, RIP.winkMeter],
      ['Frase di prova (Sara)', () => { ripFree(); say('it01'); }], ['■ Ferma audio', () => { DIAG.lines = null; speakStop(); }],
      [`▶ Test ${state.model} (~35 s)`, runTest36, !!state.compare && state.compare.startsWith('DIAG modello')], ['▶ Test scene (~100 s)', runTestScene, !!state.compare && state.compare.startsWith('DIAG scene')], ['✕ Chiudi risultati', () => { DIAG.lines = null; }],
      ['▶ Test Hz (~4 min)', runTestHz, !!state.compare && state.compare.startsWith('DIAG Hz')],
      [`Frequenza: ${VRHZ.hz} Hz`, () => setVrHz(VRHZ.hz === 72 ? 120 : 72), VRHZ.hz !== 72]],   // 21/12: 72 Hz predefinita, un tocco per 120 e ritorno   // 20/12 prova A: 120 contro 72 Hz   // diagnosi storiche: archivio del PC
  };
  const sec = RIP.debug ? 'debug' : cur;
  if (!inXR && !window.__vrPanelPC) return null;
  const col = (i) => (i % 3 - 1) * 0.215;
  return <group position={[0.6, 1.15, -0.9]} rotation={[-0.35, -0.45, 0]}>
    <VRBoard />
    {TABS.map(([k, l], i) => <VRBtn key={'t' + k} label={l} active={!RIP.debug && cur === k} tabStyle onPress={() => { RIP.debug = false; pick(k); }} position={[col(i), 0.5, 0]} />)}
    <VRBtn label={VRVIEW.near ? '↔ Lyra lontana' : '↔ Lyra vicina'} onPress={() => { VRVIEW.near = !VRVIEW.near; setNearTick((x) => x + 1); }} position={[col(0), 0.415, 0]} />
    <VRBtn label="🛠 Debug" active={RIP.debug} tabStyle onPress={() => { RIP.debug = !RIP.debug; setNearTick((x) => x + 1); }} position={[col(1), 0.415, 0]} />
    <VRBtn label="Esci dalla VR" onPress={() => { store.getState().session?.end(); }} position={[col(2), 0.415, 0]} />
    {SECTIONS[sec].map(([l, f, on], i) => (f ? <VRBtn key={sec + l} label={l} active={!!on} onPress={f} position={[col(i), 0.3 - Math.floor(i / 3) * 0.09, 0]} /> : null))}
  </group>;
}

// V4.1 Realism: key calda laterale, fill debole, rim delicata, emisfero moderato, environment map leggera (RoomEnvironment
// generata in locale, nessun file), AgX; nessuna ombra. Il gruppo copia posizione e orientamento della radice di Lyra
// a ogni fotogramma: in VR la luce resta legata a Lyra, non alla testa di chi guarda. "Originale" = luci di prima (ACES).
function LightRig() {
  const [preset, setPreset] = useState(state.light);
  useEffect(() => { LIGHT.set = setPreset; return () => { LIGHT.set = null; }; }, []);
  const { gl, scene } = useThree();
  const grp = useRef(), key = useRef(), fill = useRef(), rim = useRef();
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const envTex = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, [gl]);
  const applied = useMemo(() => ({ scene: null, preset: null }), []);
  useEffect(() => { window.__v41 = V41; }, []);   // taratura da console: __v41.key = 3, __v41.exposure = 1.1
  const v = preset === 'v41';
  useEffect(() => {
    gl.toneMapping = v ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping; gl.toneMappingExposure = v ? V41.exposure : 1;
    scene.environment = v ? envTex : null; scene.environmentIntensity = V41.env;
    return () => { scene.environment = null; };
  }, [v, gl, scene, envTex]);
  useEffect(() => () => envTex.dispose(), [envTex]);
  useFrame(() => {
    const L = window.__t33?.scene;
    if (L && (applied.scene !== L || applied.preset !== preset)) {   // occhi più leggibili: riflesso dell'ambiente rinforzato solo sull'iride
      L.traverse((o) => { if (o.isMesh && o.material?.name === 'Eye Left') o.material.envMapIntensity = v ? V41.eyeEnv : 1; });
      applied.scene = L; applied.preset = preset;
    }
    if (!v || !grp.current) return;
    tgt.position.set(...V41.target); if (tgt.parent !== grp.current) grp.current.add(tgt);
    for (const l of [key, fill, rim]) if (l.current && l.current.target !== tgt) l.current.target = tgt;
    if (L) { L.getWorldPosition(grp.current.position); L.getWorldQuaternion(grp.current.quaternion); }
    key.current.intensity = V41.key; fill.current.intensity = V41.fill; rim.current.intensity = V41.rim;   // modificabili da console per la taratura
  });
  if (!v) return <>
    <ambientLight intensity={0.5} />
    <directionalLight position={[1, 2.5, 1.5]} intensity={2.2} />
    <directionalLight position={[-1.5, 1.8, 0.5]} intensity={0.8} color="#cfe8ff" />
  </>;
  return <group ref={grp}>
    <hemisphereLight args={['#fff4ea', '#3b3430', V41.hemi]} />
    <directionalLight ref={key} position={V41.keyPos} intensity={V41.key} color="#ffe6cf" />
    <directionalLight ref={fill} position={V41.fillPos} intensity={V41.fill} color="#f3f5ff" />
    <directionalLight ref={rim} position={V41.rimPos} intensity={V41.rim} color="#fff0e6" />
  </group>;
}

// V34: misura continua (anche in VR, dove dt è quello della sessione XR) di FPS, draw call e triangoli; per fase durante la validazione.
// I valori di gl.info sono quelli del fotogramma precedente (useFrame gira prima del render); in VR contano entrambi gli occhi.
function PerfMeter() {
  const gl = useThree((s) => s.gl);
  const acc = useMemo(() => ({ t: 0, n: 0, t0: 0, cpu: 0 }), []);
  // diagnosi: CPU JS del fotogramma = da questo useFrame (priorità -1000, il primo) alla fine di gl.render (avvolto una volta)
  useEffect(() => {
    window.__glr = gl;
    try { DIAG.meta.gpuTimer = !!gl.getContext().getExtension('EXT_disjoint_timer_query_webgl2'); } catch { DIAG.meta.gpuTimer = false; }
    const r0 = gl.render; gl.render = function (...a) { r0.apply(this, a); if (acc.t0) { acc.cpu = performance.now() - acc.t0; acc.t0 = 0; } };
    return () => { gl.render = r0; };
  }, [gl]);
  useFrame((_, dt) => {
    const cpuPrev = acc.cpu; acc.t0 = performance.now();
    const r = gl.info.render; PERF.calls = r.calls; PERF.tris = r.triangles;
    acc.t += dt; acc.n++; if (acc.t >= 0.5) { PERF.fps = Math.round(acc.n / acc.t); acc.t = 0; acc.n = 0; }
    if (PERF.phase && dt > 0) {
      const L = PERF.log[PERF.phase] || (PERF.log[PERF.phase] = { n: 0, t: 0, calls: 0, tris: 0, min: 999, dts: [], cpu: [] });
      L.n++; L.t += dt; L.dts.push(dt); if (cpuPrev > 0) L.cpu.push(cpuPrev); L.calls = Math.max(L.calls, r.calls); L.tris = Math.max(L.tris, r.triangles); L.min = Math.min(L.min, 1 / dt);
    }
  }, -1000);
  return null;
}

// 20/12: lo sfondo blu del monitor era solo CSS dietro un canvas trasparente; nell'MP4 l'alfa si perde (sfondo nero, e il
// pavimento sfumato tornava grigio pieno con il bordo). Ora lo stesso gradiente è lo sfondo della scena: monitor = MP4.
// In VR niente sfondo (si vede l'ambiente del visore come prima).
let _sfondo = null;
function sfondoTex() {
  if (_sfondo) return _sfondo;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  g.translate(0.6 * 1024, 0.45 * 1024); g.scale(0.7, 0.9);   // come il CSS: radial-gradient(70% 90% at 60% 45%, …)
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1024);
  r.addColorStop(0, '#1b2a6b'); r.addColorStop(0.55, '#0b1233'); r.addColorStop(1, '#070b1c');
  g.fillStyle = r; g.fillRect(-2048, -2048, 4096, 4096);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_sfondo = t);
}
function SfondoMonitor() {
  const { scene, gl } = useThree();
  useFrame(() => { const b = gl.xr.isPresenting ? null : sfondoTex(); if (scene.background !== b) scene.background = b; });
  useEffect(() => () => { scene.background = null; }, [scene]);
  return null;
}
let _pavAlfa = null;
function pavimentoAlfa() {   // alfa radiale: pieno fino a ~45% del raggio (0,7 m: sotto i piedi e la gonna), poi sfuma a zero sul bordo
  if (_pavAlfa) return _pavAlfa;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, '#fff'); r.addColorStop(0.45, '#fff'); r.addColorStop(0.75, '#555'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return (_pavAlfa = new THREE.CanvasTexture(c));
}
function Scene() {
  const [model, setModel] = useState(state.model);
  useEffect(() => { MODEL.set = setModel; return () => { MODEL.set = null; }; }, []);
  return <>
    {VR && <VRPanel />}
    <LightRig />
    <SfondoMonitor />
    <PerfMeter />
    {/* 20/12: pavimento sfumato al posto della pedana a bordo netto (in 9:16 e da lontano il bordo tagliava il quadro):
        stesso colore sotto Lyra, che si dissolve verso il fondo senza un contorno in nessun formato (lo sfondo è dentro la scena: SfondoMonitor) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LYRA_POS[1] - 0.001, LYRA_POS[2]]} renderOrder={-1}><circleGeometry args={[1.5, 64]} />
      <meshStandardMaterial color="#333a44" alphaMap={pavimentoAlfa()} transparent depthWrite={false} /></mesh>
    <Suspense fallback={null}><Lyra key={model} which={model} /></Suspense>
    {/* 18/12: camera mai sotto l'altezza del punto inquadrato (niente inquadrature dal basso sotto la gonna), punto inquadrato mai sotto i fianchi */}
    <OrbitControls makeDefault target={[0, 1.0, -1.8]} maxPolarAngle={Math.PI / 2} minDistance={0.3} onChange={camGuard} />
  </>;
}

createRoot(document.getElementById('root')).render(<StrictMode>
  <Studio />
</StrictMode>);
