// L7 C1 (SPERIMENTALE, 03/12) — "Tieni premuto per parlare": microfono → WAV 16 kHz → servizio locale /stt/transcribe.
// Privacy: il microfono si apre SOLO alla pressione e si chiude (tracce fermate, AudioContext chiuso) al rilascio,
// all'annullamento o dopo MAX_SEC. L'audio resta in memoria solo fino all'invio e non viene salvato da nessuna parte.
// NON usato dal viewer ufficiale.

export const MIC = { status: 'Pronta', level: 0, err: '', text: '', clientMs: null, info: null, token: 0, recording: false,
  maxSec: 30, startedAt: 0, heldSec: 0, uses: 0, onText: null };
const SILENCE_PEAK = 0.015;          // sotto questo picco la registrazione è considerata silenzio e non viene inviata
const WORKLET = `class LyraRec extends AudioWorkletProcessor {
  process(inputs) { const c = inputs[0] && inputs[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; }
}
registerProcessor('lyra-rec', LyraRec);`;
let stream = null, ctx = null, node = null, src = null, sink = null, chunks = [], rate = 48000, timer = null, workletUrl = null;

function release() {
  clearTimeout(timer); timer = null;
  try { src?.disconnect(); node?.disconnect(); sink?.disconnect(); } catch { /* già scollegati */ }
  if (node) node.port.onmessage = null;
  stream?.getTracks().forEach((t) => t.stop());   // spia del microfono spenta
  if (ctx && ctx.state !== 'closed') ctx.close();
  stream = ctx = node = src = sink = null; MIC.level = 0;
}
export const micActive = () => !!stream;          // per i test: true solo mentre il microfono è aperto

export async function micStart() {
  if (MIC.recording) return;
  const token = ++MIC.token;
  MIC.err = ''; MIC.status = 'Ascolto'; MIC.recording = true; MIC.startedAt = performance.now(); chunks = [];
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('microfono non disponibile in questo browser (serve HTTPS)');
    const s = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (token !== MIC.token || !MIC.recording) { s.getTracks().forEach((t) => t.stop()); return; }   // rilasciato prima del permesso
    stream = s; ctx = new AudioContext(); rate = ctx.sampleRate;
    workletUrl ??= URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(workletUrl);
    if (token !== MIC.token || !MIC.recording) { release(); return; }
    src = ctx.createMediaStreamSource(stream); node = new AudioWorkletNode(ctx, 'lyra-rec');
    sink = ctx.createGain(); sink.gain.value = 0;   // il nodo deve essere nel grafo per funzionare; volume 0: nessun ritorno in cuffia
    node.port.onmessage = (e) => {
      const c = e.data; chunks.push(c);
      let q = 0; for (let i = 0; i < c.length; i++) q += c[i] * c[i];
      MIC.level = Math.max(Math.min(1, Math.sqrt(q / c.length) * 8), MIC.level * 0.85);
    };
    src.connect(node); node.connect(sink); sink.connect(ctx.destination);
    MIC.uses++;
    timer = setTimeout(() => micStop(), MIC.maxSec * 1000);   // limite di sicurezza: nessun ascolto lungo o dimenticato
  } catch (e) {
    if (token !== MIC.token) return;
    release(); MIC.recording = false; MIC.status = 'Errore';
    MIC.err = e?.name === 'NotAllowedError' ? 'permesso del microfono negato' : e?.name === 'NotFoundError' ? 'nessun microfono trovato' : String(e?.message || e).slice(0, 120);
  }
}

/** Annulla: chiude il microfono, scarta l'audio e ignora una trascrizione in corso. */
export function micCancel() {
  MIC.token++; const was = MIC.recording || MIC.status === 'Trascrizione';
  MIC.recording = false; release(); chunks = [];
  if (was) { MIC.status = 'Pronta'; MIC.err = 'annullato'; }
}

async function toWav16k(parts, sr) {
  const n = parts.reduce((a, c) => a + c.length, 0), buf = new Float32Array(n);
  let o = 0; for (const c of parts) { buf.set(c, o); o += c.length; }
  let y = buf;
  if (sr !== 16000) {                                  // ricampionamento del browser (filtro corretto) a 16 kHz
    const oc = new OfflineAudioContext(1, Math.max(1, Math.ceil(n * 16000 / sr)), 16000);
    const b = oc.createBuffer(1, n, sr); b.copyToChannel(buf, 0);
    const s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start();
    y = (await oc.startRendering()).getChannelData(0);
  }
  const out = new DataView(new ArrayBuffer(44 + y.length * 2)), str = (p, t) => [...t].forEach((ch, i) => out.setUint8(p + i, ch.charCodeAt(0)));
  str(0, 'RIFF'); out.setUint32(4, 36 + y.length * 2, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true);
  out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, 16000, true); out.setUint32(28, 32000, true);
  out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, y.length * 2, true);
  for (let i = 0; i < y.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, y[i])) * 32767, true);
  return out.buffer;
}

/** Rilascio del pulsante: chiude il microfono, controlla il silenzio, invia e mostra il testo. */
export async function micStop() {
  if (!MIC.recording) return;
  const token = MIC.token, parts = chunks, sr = rate;
  MIC.recording = false; MIC.heldSec = (performance.now() - MIC.startedAt) / 1000; chunks = [];
  release();
  const n = parts.reduce((a, c) => a + c.length, 0), dur = n / sr;
  let peak = 0; for (const c of parts) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]));
  if (dur < 0.3) { MIC.status = 'Pronta'; MIC.err = MIC.heldSec < 0.3 ? 'tieni premuto mentre parli' : 'registrazione troppo breve'; return; }
  if (peak < SILENCE_PEAK) { MIC.status = 'Pronta'; MIC.err = 'nessuna voce rilevata (silenzio)'; MIC.info = { audioSec: +dur.toFixed(2), peak: +peak.toFixed(4) }; return; }
  MIC.status = 'Trascrizione'; const t0 = performance.now();
  try {
    const wav = await toWav16k(parts, sr);
    let r, j;
    for (let k = 0; ; k++) {
      r = await fetch('/stt/transcribe?prompt=1', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav });
      j = await r.json().catch(() => ({}));
      if (r.status !== 409 || k >= 40 || token !== MIC.token) break;
      await new Promise((res) => setTimeout(res, 250));
    }
    if (token !== MIC.token) return;                   // annullato nel frattempo
    if (!r.ok) throw new Error(r.status === 409 ? 'servizio occupato, riprova' : (j.error || `servizio di ascolto non raggiungibile (HTTP ${r.status})`));
    MIC.clientMs = Math.round(performance.now() - t0); MIC.info = j;
    if (!j.speech) { MIC.status = 'Pronta'; MIC.err = 'nessuna parola riconosciuta'; return; }
    MIC.text = j.text; MIC.status = 'Pronta';
    MIC.onText?.(j.text);
  } catch (e) {
    if (token !== MIC.token) return;
    MIC.status = 'Errore'; MIC.err = String(e?.message || e).slice(0, 140);
  }
}
