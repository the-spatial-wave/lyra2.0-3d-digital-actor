// L8 (12/12): esportazione video della scena aperta (SOLO PC, pagina di prova).
// Video: canvas.captureStream del renderer, buffer portato a ~1080 px di larghezza durante la registrazione (9:16 → 1080×1920).
// Audio: COPIA delle battute della scena (stessi buffer di loadClip) in un AudioContext proprio, collegato solo al registratore:
// i file del lip-sync (lipsync*.js) non si toccano e l'audio in cassa resta quello di sempre.
// Uscita: download del browser (MP4 se il browser lo registra, altrimenti WebM).
import { SCENE, FORMATI, camU, camUBase, restart } from './l8-scene-player.js';

export const REC = { on: false, status: '', ac: null, dest: null, sources: [] };

/** Chiamata dall'aggancio speak della pagina: durante la registrazione la battuta entra anche nel file. */
export function recSpeak(clipPromise) {
  if (!REC.on || !REC.ac) return;
  clipPromise.then((c) => {
    if (!REC.on || !c?.buffer) return;
    const s = REC.ac.createBufferSource(); s.buffer = c.buffer; s.connect(REC.dest); s.start(); REC.sources.push(s);
  }).catch(() => {});
}
/** Ferma le copie audio (pausa, salto, fine). */
export function recSilence() { for (const s of REC.sources) { try { s.stop(); } catch { /* già ferma */ } } REC.sources = []; }

const pickMime = () => ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
  .find((m) => window.MediaRecorder?.isTypeSupported?.(m)) || '';

// 19/12 sera: risoluzione dal formato scelto sotto il monitor (SCENE.formato): 16:9 → 1280×720, 1:1 → 960×960, 9:16 → 720×1280.
// Misurato su questo PC (GTX 1650 Max-Q): a 1080×1920 il viewer disegna ~20 fps e il file usciva a 14 fps con 35 buchi;
// a 720×1280 ~41 fps. width si può ancora forzare (macchina più potente).
export async function exportVideo({ gl, onStatus = () => {}, width, fps = 30 }) {
  const F = FORMATI[SCENE.formato] || FORMATI['9:16']; width = width || F.w;
  if (REC.on) return;
  if (!SCENE.on || !SCENE.data) { onStatus('Apri prima una scena'); return; }
  if (gl.xr?.isPresenting) { onStatus('Esportazione solo sul PC'); return; }
  const mime = pickMime(); if (!window.MediaRecorder) { onStatus('MediaRecorder non disponibile'); return; }
  const canvas = gl.domElement, pr0 = gl.getPixelRatio();
  // finestra stretta (< 760 px): il monitor resta a tutta larghezza e non ha le proporzioni del formato → niente MP4 deformato o di altra misura
  if (Math.abs(canvas.clientWidth / canvas.clientHeight - F.w / F.h) > 0.02) { onStatus(`Il monitor non è in ${SCENE.formato}: allarga la finestra (almeno 760 px) e riprova`); return; }
  gl.setPixelRatio(width / canvas.clientWidth);   // buffer di `width` px di larghezza; la dimensione a schermo non cambia
  REC.ac = new AudioContext(); REC.dest = REC.ac.createMediaStreamDestination(); REC.sources = [];
  // 14/12: traccia audio continua dall'inizio. Senza un segnale il file MP4 faceva partire l'audio alla prima battuta (tfdt 0):
  // la voce risultava ~1,3 s in anticipo sull'immagine. Fondo costante inaudibile (1e-5), separato dalle battute.
  await REC.ac.resume?.(); REC.bed = REC.ac.createConstantSource(); REC.bed.offset.value = 1e-5; REC.bed.connect(REC.dest); REC.bed.start();
  const stream = new MediaStream([...canvas.captureStream(fps).getVideoTracks(), ...REC.dest.stream.getAudioTracks()]);
  const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 12e6, audioBitsPerSecond: 160e3 });
  const chunks = []; rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise((r) => { rec.onstop = r; });
  // fotogrammi regolari prima di partire (il cambio di risoluzione può fermare il disegno per un attimo)
  for (let ok = 0, tw = performance.now(), last = tw; ok < 10 && performance.now() - tw < 10000;) {
    await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); ok = n - last < 100 ? ok + 1 : 0; last = n;
  }
  REC.on = true; SCENE.tempoReale = true; rec.start(250);
  const t0 = performance.now(); restart();   // dall'inizio, con la voce
  // se il browser smette di disegnare (finestra coperta, pannello nascosto) la registrazione si mette in pausa: niente fermi immagine
  let lastF = performance.now(), stalls = 0;
  const wd = setInterval(() => { if (rec.state === 'recording' && performance.now() - lastF > 150) { rec.pause(); stalls++; } }, 50);
  onStatus(`● REC ${SCENE.name} (${canvas.width}×${canvas.height})`);
  await new Promise((res) => {
    const tick = () => {
      lastF = performance.now(); if (rec.state === 'paused') rec.resume();
      if (!SCENE.on || (!SCENE.playing && SCENE.t >= SCENE.dur - 1e-3) || performance.now() - t0 > (SCENE.dur + 20) * 1000) return setTimeout(res, 400);   // coda di 0,4 s
      if (!SCENE.playing && performance.now() - t0 > 1500) return res();   // fermata a mano
      onStatus(`● REC ${SCENE.t.toFixed(1)} / ${SCENE.dur.toFixed(1)} s`); requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  clearInterval(wd); if (rec.state === 'paused') rec.resume(); rec.stop(); await done;
  REC.on = false; SCENE.tempoReale = false; recSilence(); try { REC.bed?.stop(); } catch { /* già fermo */ } REC.bed = null; REC.ac.close(); REC.ac = null; REC.dest = null;
  gl.setPixelRatio(pr0);
  const type = (mime || 'video/webm').split(';')[0], ext = type === 'video/mp4' ? 'mp4' : 'webm';
  const blob = new Blob(chunks, { type }), stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const u = camU(), cu = camUBase(u) ? '' : `${u.z !== 1 ? '_zoom' + Math.round(u.z * 100) : ''}${u.az ? '_orbita' + u.az : ''}${u.el ? '_altezza' + u.el : ''}`;
  const name = `lyra2_${SCENE.name}_${F.tag}${cu}_${stamp}`;   // formato e camera dell'operatore nel nome   // il formato nel nome: i tre MP4 si riconoscono
  // 1) copia nel workspace (reports/lyra2/video/) tramite il server di sviluppo: funziona anche nel browser integrato,
  //    dove i download non arrivano nella cartella Download; 2) download del browser, come prima
  let saved = '';
  try { const r = await fetch(`/__video?name=${encodeURIComponent(name)}&ext=${ext}`, { method: 'POST', body: blob }); if (r.ok) saved = (await r.json()).file || ''; } catch { /* server senza /__video */ }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${name}.${ext}`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  onStatus(`Video esportato (${(blob.size / 1e6).toFixed(1)} MB${stalls ? `, ${stalls} pause del disegno saltate` : ''}): ${saved ? 'salvato in ' + saved + ' e scaricato' : 'scaricato come ' + a.download}`);
  return { name: a.download, saved, size: blob.size, type, width: canvas.width, height: canvas.height };
}
