// L7 (anticipo) — lip-sync da audio in tempo reale, solo Web Audio (nessun servizio esterno).
// Analizza volume e spettro della voce e stima i 15 visemi Oculus di Lyra.
// È un'approssimazione "acustica" (vocali e sibilanti): per un lip-sync preciso dall'AI si useranno
// i visemi con i tempi forniti dalla sintesi vocale, con la stessa uscita { viseme_xx: peso }.
export const lipState = { active: false, source: null, level: 0 };

let ctx = null, analyser = null, srcNode = null, audioEl = null, micStream = null;
const freq = new Float32Array(512), time = new Float32Array(1024);
const out = {};           // pesi attuali (morbidi)
let noise = 0.01;         // soglia di rumore adattiva

function ensureCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.5;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function stopLip() {
  if (audioEl) { audioEl.pause(); audioEl = null; }
  if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
  if (srcNode) { try { srcNode.disconnect(); } catch { /* già scollegato */ } srcNode = null; }
  lipState.active = false; lipState.source = null;
}
export async function playFile(file) {
  stopLip(); ensureCtx();
  audioEl = new Audio(URL.createObjectURL(file));
  srcNode = ctx.createMediaElementSource(audioEl);
  srcNode.connect(analyser); analyser.connect(ctx.destination);
  audioEl.onended = () => stopLip();
  await audioEl.play();
  lipState.active = true; lipState.source = 'file';
}
export async function startMic() {
  stopLip(); ensureCtx();
  micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  srcNode = ctx.createMediaStreamSource(micStream);
  srcNode.connect(analyser);               // il microfono NON va alle casse (niente eco)
  try { analyser.disconnect(); } catch { /* ok */ }
  lipState.active = true; lipState.source = 'mic';
}

// energia media (lineare) in una banda di frequenze
function band(f0, f1) {
  const hz = ctx.sampleRate / analyser.fftSize;
  let s = 0, n = 0;
  for (let i = Math.max(1, Math.floor(f0 / hz)); i <= Math.min(freq.length - 1, Math.ceil(f1 / hz)); i++) {
    s += Math.pow(10, freq[i] / 20); n++;
  }
  return n ? s / n : 0;
}

const VIS = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH',
  'viseme_SS', 'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];

export function updateLip(dt) {
  const target = Object.fromEntries(VIS.map((v) => [v, 0]));
  if (lipState.active && analyser) {
    analyser.getFloatTimeDomainData(time);
    analyser.getFloatFrequencyData(freq);
    let rms = 0; for (const x of time) rms += x * x; rms = Math.sqrt(rms / time.length);
    if (rms < noise * 1.5) noise = noise * 0.995 + rms * 0.005;           // segue il rumore di fondo
    const lvl = Math.max(0, Math.min(1, (rms - noise * 1.8) * 9));       // 0..1
    lipState.level = lvl;
    if (lvl > 0.04) {
      const low = band(250, 800), mid = band(800, 1500), hi = band(1500, 3000), sib = band(4000, 8000);
      const tot = low + mid + hi + 1e-6;
      const sibR = sib / (tot / 3 + sib + 1e-6);
      if (sibR > 0.45) {                       // sibilanti: s, z, sh
        target.viseme_SS = 0.7; target.viseme_CH = 0.3 * sibR;
      } else {
        // stima delle formanti: picchi dello spettro (con +6 dB/ottava per compensare la voce)
        const hz = ctx.sampleRate / analyser.fftSize;
        const peak = (f0, f1, tilt) => {
          let best = f0, bv = -1e9;
          for (let i = Math.ceil(f0 / hz); i <= Math.floor(f1 / hz); i++) {
            const v = freq[i] + (tilt ? 20 * Math.log10((i * hz) / 500) : 0);
            if (v > bv) { bv = v; best = i * hz; }
          }
          return best;
        };
        // F1 senza compensazione (è il picco più forte in basso); F2 con +6 dB/ottava
        const F1 = peak(200, 950, false), F2 = peak(Math.max(F1 + 300, 750), 2800, true);
        // classi vocaliche (valori tipici della voce femminile/italiana, con zone di passaggio morbide)
        const sm = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
        const open = sm(F1, 450, 750);            // 0 = chiusa (i/u), 1 = aperta (a)
        const front = sm(F2, 1100, 1900);         // 0 = posteriore (o/u), 1 = anteriore (e/i)
        const w = {
          viseme_aa: open,
          viseme_E: (1 - open) * front * sm(F1, 300, 450),
          viseme_I: (1 - open) * front * (1 - sm(F1, 300, 450)),
          viseme_O: (1 - open) * (1 - front) * sm(F1, 330, 480),
          viseme_U: (1 - open) * (1 - front) * (1 - sm(F1, 330, 480)),
        };
        Object.assign(target, w);
        target.viseme_DD = 0.15;                 // un po' di movimento consonantico sempre presente
        lipState.debug = { F1: Math.round(F1), F2: Math.round(F2) };
      }
      let sum = 0; for (const v of VIS) sum += target[v];
      const k = sum > 0 ? Math.min(1, 0.95 / Math.max(sum, 0.6)) : 0;
      for (const v of VIS) target[v] *= k * (0.35 + 0.65 * lvl);   // ampiezza segue il volume
    }
  } else {
    lipState.level = 0;
  }
  // attacco rapido (~40 ms), rilascio più lento (~110 ms)
  for (const v of VIS) {
    const cur = out[v] || 0, tg = target[v];
    const rate = tg > cur ? 25 : 9;
    out[v] = cur + (tg - cur) * Math.min(1, dt * rate);
  }
  return out;
}
