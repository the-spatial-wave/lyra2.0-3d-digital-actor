// L7-A (SPERIMENTALE) — lip-sync italiano da timeline temporizzata. NON usato dal viewer ufficiale.
// Catena indipendente dal fornitore TTS:
//   adattatore del fornitore (qui: SAPI "Microsoft Elsa", fonemi IPA con tempi del motore)
//   → pacchetto `lyra.speech` v1 (docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md §3)
//   → valutatore deterministico `lyra-coart-1` (§7), funzione pura di t
//   → { viseme_xx: peso } come lipsync.js.
// Lo stesso mapping IPA vale per Piper e Kokoro (fonemi eSpeak/IPA): cambierà solo l'adattatore.

// ---- Regole `it-visemi-1`: fonema IPA → visema Oculus (contratto §4) ----
import { BOCCA } from './l8-bocca.js';
const IPA = {
  p: 'PP', b: 'PP', m: 'PP',
  f: 'FF', v: 'FF', 'ɱ': 'FF',
  t: 'DD', d: 'DD', l: 'DD',
  n: 'nn', 'ŋ': 'nn',
  k: 'kk', g: 'kk', 'ɡ': 'kk',
  'tʃ': 'CH', 'dʒ': 'CH', 'ʃ': 'CH', 'ʒ': 'CH', 'ɲ': 'CH', 'ʎ': 'CH',
  s: 'SS', z: 'SS', ts: 'SS', dz: 'SS',
  r: 'RR', 'ɾ': 'RR',
  a: 'aa', e: 'E', 'ɛ': 'E', 'ə': 'E', i: 'I', j: 'I', o: 'O', 'ɔ': 'O', u: 'U', w: 'U', 'ʊ': 'U',
  ...(BOCCA.v === 'A' ? {} : { 'ɪ': 'I' }),   // 26/12 bocca C: la «i» che il motore di Sara scrive ɪ (prima restava senza visema)
};
// peso di picco per visema (bozza da tarare in L7.4)
const W = { PP: 1.0, FF: 0.9, aa: 0.85, E: 0.75, I: 0.7, O: 0.8, U: 0.75, DD: 0.55, nn: 0.5, kk: 0.5, CH: 0.7, SS: 0.6, RR: 0.5 };
const GLIDE = new Set(['j', 'w']);

const isSil = (p) => p.trim() === '' || p === '\u0004' || p === '_';

/** Adattatore SAPI (output di docs/scripts/L7A_sapi_timeline.ps1) → pacchetto lyra.speech v1. */
export function sapiToSpeech(sapi, durationSec, audioUrl) {
  const ev = sapi.phonemes;
  // raggruppa gli eventi con lo stesso t (SAPI spezza "d͡ʒ" in d, ͡, ʒ con tempo uguale)
  const clusters = [];
  for (const e of ev) {
    const last = clusters[clusters.length - 1];
    if (last && Math.abs(last.t - e.t) < 1e-4) last.ph.push(e.ph); else clusters.push({ t: e.t, d: e.d, ph: [e.ph] });
  }
  const phonemes = [], segments = [];
  clusters.forEach((c, i) => {
    const start = c.t, end = Math.min(i + 1 < clusters.length ? clusters[i + 1].t : c.t + c.d, durationSec + 0.05);
    if (end <= start) return;
    // simboli: ͡ unisce precedente e successivo, ː allunga il precedente (doppie)
    const items = [];
    for (let k = 0; k < c.ph.length; k++) {
      const p = c.ph[k];
      if (isSil(p) || p === 'ː') continue;
      if (p === '͡') { if (items.length && k + 1 < c.ph.length) { items[items.length - 1] += c.ph[++k]; } continue; }
      items.push(p);
    }
    if (!items.length) return;                                   // pausa → nessun segmento (sil implicito)
    // un'affricata nota resta un unico suono; altrimenti (es. dittongo a͡i) si divide l'intervallo
    const parts = items.flatMap((it) => (IPA[it] || it.length === 1 ? [it] : [...it]));
    const step = (end - start) / parts.length;
    parts.forEach((p, j) => {
      const s0 = start + j * step, s1 = s0 + step;
      phonemes.push({ p, start: +s0.toFixed(4), end: +s1.toFixed(4) });
      const v = IPA[p];
      if (v) segments.push({ v, start: +s0.toFixed(4), end: +s1.toFixed(4), w: GLIDE.has(p) ? 0.45 : W[v] });
    });
  });
  const words = sapi.words.map((w, i) => ({ text: w.w, start: w.t, end: i + 1 < sapi.words.length ? sapi.words[i + 1].t : durationSec }));
  return {
    format: 'lyra.speech', version: '1.0', id: sapi.id, lang: 'it-IT', text: sapi.text,
    audio: { url: audioUrl, durationSec },
    words, phonemes,
    visemes: { set: 'oculus15', segments, curve: { model: 'lyra-coart-1', attackSec: 0.04, releaseSec: 0.08, minClosureSec: 0.06, gain: 1.0, closureDominance: 0.85, vowelGain: 1.3 } },
    provenance: { tts: { voiceId: sapi.voice }, alignment: { source: sapi.timing_source || 'engine:SAPI', estimated: String(sapi.timing_source || '').startsWith('estimated') }, generator: 'lipsync-it@L7-A', rules: 'it-visemi-1' },
  };
}

// ---- Valutatore lyra-coart-1 (contratto §7): funzione pura di t, senza stato ----
const VIS = ['sil', 'PP', 'FF', 'TH', 'DD', 'kk', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'I', 'O', 'U'];
const ss = (t, a, b) => { if (b <= a) return t >= b ? 1 : 0; const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const VOWELS = ['aa', 'E', 'I', 'O', 'U'];
/** vowelGain (SPERIMENTALE, taratura L7-A): scala solo le vocali DOPO la normalizzazione, limitate a 1.
 *  Le chiusure PP/FF non cambiano (nel loro nucleo le vocali sono già attenuate dalla dominanza). */
export function evaluate(pkg, t, vowelGain = pkg.visemes.curve.vowelGain ?? 1) {
  const c = pkg.visemes.curve, peak = {};
  let core = 0;                                         // quanto siamo "dentro" una chiusura PP/FF (attacco + tenuta)
  for (const s of pkg.visemes.segments) {
    const closure = s.v === 'PP' || s.v === 'FF';
    const end = closure ? Math.max(s.end, s.start + c.minClosureSec) : s.end;
    if (t < s.start - c.attackSec || t > end + c.releaseSec) continue;
    const up = ss(t, s.start - c.attackSec, s.start);
    const a = s.w * up * (1 - ss(t, end, end + c.releaseSec));
    if (a > (peak[s.v] || 0)) peak[s.v] = a;
    if (closure) core = Math.max(core, up * (1 - ss(t, end, end + 0.03)));
  }
  // ESTENSIONE SPERIMENTALE (non nel contratto v1): durante il NUCLEO di una chiusura PP/FF gli altri visemi si
  // attenuano, altrimenti la vocale vicina tiene la bocca aperta e la normalizzazione riduce PP. Nel rilascio
  // (dopo end + 30 ms) la dominanza è nulla, così le vocali brevi ("Mamma") non vengono schiacciate.
  const dom = c.closureDominance || 0;
  if (dom > 0 && core > 0) for (const v in peak) if (v !== 'PP' && v !== 'FF') peak[v] *= 1 - dom * core;
  let sum = 0; for (const v in peak) sum += peak[v];
  const k = (sum > 0.95 ? 0.95 / sum : 1) * c.gain;
  const out = {};
  for (const v of VIS) out['viseme_' + v] = (peak[v] || 0) * k;
  if (vowelGain !== 1) for (const v of VOWELS) out['viseme_' + v] = Math.min(1, out['viseme_' + v] * vowelGain);
  out.viseme_sil = Math.max(0, 1 - Math.min(1, sum));
  return out;
}

// ---- Player Web Audio: orologio dell'AudioContext, nessun timer ----
let ctx = null, src = null, cur = null, t0 = 0;
export const speechState = { active: false, id: null, t: 0, latency: 0, vowelGain: 1.3, jaw: 0 };   // variante V1–V4 · predefinita V2 (scelta utente 27/11)
/** SPERIMENTALE (V4): apertura della mandibola ARKit `jawOpen` ricavata dalle vocali (a > o > e > u/i). 0 = spento. */
export function jawFromVowels(w, k = speechState.jaw) {
  return k > 0 ? Math.min(1, k * ((w.viseme_aa || 0) + 0.6 * (w.viseme_O || 0) + 0.45 * (w.viseme_E || 0) + 0.25 * ((w.viseme_U || 0) + (w.viseme_I || 0)))) : 0;
}
const clips = new Map();
function ensureCtx() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; }
// Voci di prova L7-A: id "it01" = Elsa (SAPI, file originali); "paola:it01" / "sara:it01" = cartelle dedicate.
// I JSON hanno tutti lo schema SAPI: stesso adattatore, stesso mapping, stessa sincronia.
export const VOICES = { elsa: 'Elsa (Windows)', paola: 'Paola (Piper)', sara: 'Sara (stimati)', sara_ts: 'Sara (motore)' };
export async function loadClip(id, base = '/l7a/') {
  if (clips.has(id)) return clips.get(id);
  ensureCtx();
  const [voice, name] = id.includes(':') ? id.split(':') : ['elsa', id];
  const dir = voice === 'elsa' ? base : `${base}${voice}/`, json = voice === 'elsa' ? `${name}.sapi.json` : `${name}.timeline.json`;
  const [ab, sapi] = await Promise.all([fetch(`${dir}${name}.wav`).then((r) => r.arrayBuffer()), fetch(`${dir}${json}`).then((r) => r.json())]);
  const buffer = await ctx.decodeAudioData(ab.slice(0));
  const clip = { id, voice, wavBytes: ab, buffer, pkg: sapiToSpeech(sapi, buffer.duration, `${dir}${name}.wav`), env: envelope(buffer) };
  clips.set(id, clip); return clip;
}

// ---- Bocca MISTA (SPERIMENTALE, 27/11): apertura dal volume reale + chiusure precise P/B/M, F/V dalla timeline ----
/** Inviluppo del volume a 100 Hz (0..1), calcolato una volta dall'audio: RMS 20 ms, rumore di fondo e 95° percentile
 *  come estremi, curva radice, poi attacco ~40 ms / rilascio ~110 ms come lipsync.js (ma senza stato a runtime). */
function envelope(buffer) {
  const x = buffer.getChannelData(0), sr = buffer.sampleRate, hop = Math.round(sr / 100), win = hop * 2;
  const n = Math.ceil(x.length / hop), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = i * hop - hop / 2; k < i * hop + win - hop / 2; k++) if (k >= 0 && k < x.length) { s += x[k] * x[k]; c++; } r[i] = Math.sqrt(s / Math.max(1, c)); }
  const sorted = Array.from(r).sort((a, b) => a - b), floor = sorted[Math.floor(n * 0.1)], top = sorted[Math.floor(n * 0.95)] || 1e-6;
  const out = new Float32Array(n); let cur = 0;
  for (let i = 0; i < n; i++) {
    const v = Math.sqrt(Math.min(1, Math.max(0, (r[i] - floor * 1.5) / (top - floor * 1.5))));
    cur += (v - cur) * (v > cur ? 0.25 : 0.09);        // 10 ms per passo: attacco ~40 ms, rilascio ~110 ms
    out[i] = cur;
  }
  return out;
}
const VOWK = ['viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];
const CONSK = ['viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS', 'viseme_nn', 'viseme_RR', 'viseme_TH'];
const SMOOTH = [-0.06, -0.03, 0, 0.03, 0.06];
export const MIX = { open: 0.6, cons: 0.35 };   // taratura: apertura massima dal volume, peso delle consonanti non labiali
/** Pesi della bocca mista al tempo t (funzione pura di clip e t). Misure 27/11: "dal suono" piace perché è FLUIDA
 *  (bocca aperta in modo continuo, ~3,6 variazioni/s) più che ampia; la precisa "saltella" (~6,9/s).
 *  - apertura continua = volume reale (inviluppo) × MIX.open
 *  - forma della vocale = vocali della timeline sfumate su ±60 ms (a/e/i/o/u si fondono, niente scatti)
 *  - consonanti di lingua/denti appena accennate (× MIX.cons); P/B/M e F/V nette dalla timeline e chiudono la bocca */
export function evaluateMix(clip, t, vowelGain = speechState.vowelGain) {
  const w = evaluate(clip.pkg, t, vowelGain);
  const e = clip.env, f = t * 100, i = Math.floor(f), lvl = i < 0 || i >= e.length - 1 ? 0 : e[i] + (e[i + 1] - e[i]) * (f - i);
  const shape = Object.fromEntries(VOWK.map((k) => [k, 0]));
  for (const dt of SMOOTH) { const s = evaluate(clip.pkg, t + dt, vowelGain); for (const k of VOWK) shape[k] += s[k]; }
  let tot = 0; for (const k of VOWK) tot += shape[k];
  // chiusure P/B/M e F/V "strette" (attacco 20 ms, tenuta min 50 ms, rilascio 30 ms): nelle sillabe rapide
  // ("Mamma mia") la bocca riesce ad aprirsi tra due consonanti, cosa che con le curve standard non succede
  let pp = 0, ff = 0;
  for (const s of clip.pkg.visemes.segments) {
    if (s.v !== 'PP' && s.v !== 'FF') continue;
    const end = Math.max(s.end, s.start + 0.05);
    if (t < s.start - 0.02 || t > end + 0.03) continue;
    const a = s.w * ss(t, s.start - 0.02, s.start) * (1 - ss(t, end, end + 0.03));
    if (s.v === 'PP') pp = Math.max(pp, a); else ff = Math.max(ff, a);
  }
  w.viseme_PP = pp; w.viseme_FF = ff;
  const closure = Math.max(pp, ff), open = Math.min(1, lvl * MIX.open) * (1 - Math.min(1, closure * 1.15));
  for (const k of VOWK) w[k] = tot > 1e-3 ? open * shape[k] / tot : 0;
  if (tot <= 1e-3 && open > 0) w.viseme_E = open * 0.6;          // voce senza vocale vicina: bocca socchiusa neutra
  for (const k of CONSK) w[k] *= MIX.cons;
  let sum = 0; for (const k in w) if (k !== 'viseme_sil') sum += w[k];
  if (sum > 1) { const s = Math.max(0, 1 - closure) / Math.max(1e-6, sum - closure); for (const k in w) if (k !== 'viseme_sil' && k !== 'viseme_PP' && k !== 'viseme_FF') w[k] *= s; }
  return w;
}
export function stopSpeech() { if (src) { try { src.stop(); } catch { /* già fermo */ } src = null; } speechState.active = false; speechState.freezeT = null; cur = null; }
/** Fermo immagine (senza audio) all'istante t del clip: per controllare a vista chiusure e vocali. */
export async function previewAt(id, t) { stopSpeech(); cur = await loadClip(id); speechState.active = true; speechState.id = id; speechState.freezeT = t; }
export async function playSpeech(id, { mix = false } = {}) {
  stopSpeech(); const clip = await loadClip(id); ensureCtx(); speechState.mix = mix;
  src = ctx.createBufferSource(); src.buffer = clip.buffer; src.connect(ctx.destination);
  t0 = ctx.currentTime + 0.05; src.start(t0); cur = clip;
  src.onended = () => { if (cur === clip) stopSpeech(); };
  speechState.active = true; speechState.id = id;
  speechState.latency = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
}
/** Pesi del fotogramma: t = momento in cui il campione arriva all'orecchio (compensa la latenza d'uscita). */
export function speechWeights() {
  if (!speechState.active || !cur) return null;
  const t = speechState.freezeT != null ? speechState.freezeT : ctx.currentTime - t0 - speechState.latency;
  speechState.t = t;
  return t < -0.1 ? null : speechState.mix ? evaluateMix(cur, t) : evaluate(cur.pkg, t, speechState.vowelGain);
}
/** Per la modalità A: lo stesso WAV come File, da passare a lipsync.js playFile(). */
export async function clipFile(id) { const c = await loadClip(id); return new File([c.wavBytes], `${id}.wav`, { type: 'audio/wav' }); }
