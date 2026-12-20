// L8 (20/12): GLB ANIMATO E PARLATO in una scena WebXR SEPARATA dalla Sala — prova sul Quest.
// three.js puro, come in docs/L8_GLB_ANIMATO_uso.md: nessun codice della Sala, nessun lettore di scene, nessun lip-sync dal vivo.
// I file arrivano da exports/glb/anim/ attraverso il server di sviluppo del PC (GET /__glb/file?nome=…): non si copiano in public/.
// Un solo orologio: il tempo dell'animazione = il tempo dell'audio (AudioContext), quindi labiale e voce non possono separarsi.
// Misura FPS durante la riproduzione (dal secondo 1 alla fine) e salva il risultato con POST /__diag (reports/lyra2/diag/).
// Luce semplice (non V4.1): qui si giudica se il GLB funziona fuori dalla Sala, non l'aspetto.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const params = new URLSearchParams(location.search);
const NOME = params.get('nome') || 'lyra2_v36_visita_studio_scheda_v4_anim_v02.glb';
const url = (f) => `/__glb/file?nome=${encodeURIComponent(f)}`;
const $ = (id) => document.getElementById(id);
const log = (m) => { $('stato').textContent = m; ST.msg = m; };
const ST = { msg: '', playing: false, t0: 0, dur: 0, fps: '–', res: null, file: '' };

// ---- scena ----
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.1;
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1022);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
const key = new THREE.DirectionalLight(0xfff1e0, 2.4); key.position.set(1.2, 2.6, 0.6); scene.add(key);
const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6); fill.position.set(-1.5, 1.6, 1.0); scene.add(fill);
scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 0.25));
const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshStandardMaterial({ color: 0x1a2440, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -1.8); scene.add(floor);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 50);
camera.position.set(0, 1.5, 0.4); camera.lookAt(0, 1.3, -1.8);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---- tabellone in VR (testo su una texture) ----
const cv = document.createElement('canvas'); cv.width = 768; cv.height = 300;
const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
const board = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.25), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
board.position.set(0.75, 1.35, -1.3); board.rotation.y = -0.5; scene.add(board);
function drawBoard() {
  const g = cv.getContext('2d'); g.fillStyle = '#0c1428'; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = '#22d3ee'; g.lineWidth = 4; g.strokeRect(2, 2, cv.width - 4, cv.height - 4);
  g.fillStyle = '#e8eefc'; g.font = 'bold 30px system-ui'; g.fillText('GLB animato · scena XR separata', 20, 46);
  g.font = '26px system-ui'; g.fillStyle = '#8b98b8';
  const s = renderer.xr.getSession();
  const righe = [ST.playing ? `▶ ${(clock()).toFixed(1)} / ${ST.dur.toFixed(1)} s` : 'Grilletto: ▶ riproduci dall\'inizio',
    `FPS ${ST.fps}${s ? ` · sessione ${s.frameRate ?? '?'} Hz` : ''} · audio ${ac ? ac.state : '–'}`, ST.res ? `media ${ST.res.fps} · min ${ST.res.fpsMin} · p95 ${ST.res.ftP95} ms` : '', ST.file ? `salvato: ${ST.file}` : ST.msg];
  righe.forEach((r, i) => g.fillText(r.slice(0, 52), 20, 96 + i * 48)); tex.needsUpdate = true;
}

// ---- audio: AudioContext creato e sbloccato al primo clic (gesto dell'utente) ----
let ac = null, buf = null, src = null;
const audioCtx = () => { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); return ac; };
const clock = () => (ST.playing ? Math.max(0, ac.currentTime - ST.t0) : 0);

// ---- GLB + WAV ----
let mixer = null, action = null, clip = null, voce = null;
async function carica() {
  log(`carico ${NOME}…`);
  const man = await fetch(url(NOME.replace(/\.glb$/, '.json'))).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  voce = man.voce || null;
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url(NOME));
  const lyra = gltf.scene; lyra.position.set(0, 0, -1.8);
  lyra.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  scene.add(lyra);
  clip = gltf.animations[0]; ST.dur = clip.duration;
  mixer = new THREE.AnimationMixer(lyra); action = mixer.clipAction(clip); action.play(); action.time = 0; mixer.update(0);
  if (voce) { const ab = await fetch(url(voce)).then((r) => r.arrayBuffer()); buf = await audioCtx().decodeAudioData(ab); }
  log(`pronto · ${clip.duration.toFixed(1)} s · ${voce ? 'con voce' : 'senza voce'}`);
  $('info').textContent = `${NOME} · ${clip.duration.toFixed(1)} s · ${clip.tracks.length} tracce · ${voce ? 'voce ' + voce : 'nessuna voce'}`;
}

// ---- riproduzione e misura ----
const M = { on: false, dts: [], cpu: [], last: 0, calls: 0, tris: 0 };
function avvia() {
  if (!clip) return; const c = audioCtx();
  if (src) { try { src.stop(); } catch {} src = null; }
  if (ST.playing) { ST.playing = false; M.on = false; log('fermato'); return; }   // secondo clic durante la riproduzione = stop
  ST.t0 = c.currentTime + 0.1; ST.playing = true; ST.res = null; ST.file = '';
  if (buf) { src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination); src.start(ST.t0); }
  M.on = false; M.dts = []; M.cpu = []; M.last = 0; log('riproduzione');
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
async function chiudiMisura() {
  ST.playing = false; M.on = false;
  if (M.dts.length < 30) { log('misura troppo corta'); return; }
  const ft = M.dts, tot = ft.reduce((a, b) => a + b, 0) / 1000;
  let fpsMin = Infinity; for (let i = 0, a = 0, n = 0; i < ft.length; i++) { a += ft[i]; n++; if (a >= 1000) { fpsMin = Math.min(fpsMin, Math.round((n * 1000) / a)); a = 0; n = 0; } }   // secondo per secondo
  ST.res = { fps: +(ft.length / tot).toFixed(1), fpsMin: fpsMin === Infinity ? null : fpsMin, ftP95: +pct(ft, 0.95).toFixed(1), ftP99: +pct(ft, 0.99).toFixed(1), ftMax: +Math.max(...ft).toFixed(1),
    oltre20ms: ft.filter((x) => x > 20).length, cpuMs: +(M.cpu.reduce((a, b) => a + b, 0) / M.cpu.length).toFixed(2), secondi: +tot.toFixed(1), frames: ft.length, drawCall: M.calls, triangoli: M.tris };
  const s = renderer.xr.getSession();
  const out = { tipo: 'GLB animato in scena XR separata', data: new Date().toISOString(), ua: navigator.userAgent, glb: NOME, voce,
    xr: s ? (s.environmentBlendMode === 'opaque' ? 'VR' : 'AR') : 'no', frameRate: s?.frameRate ?? null, frameRates: s?.supportedFrameRates ? [...s.supportedFrameRates] : null,
    luce: 'semplice (non V4.1)', note: 'three.js puro come docs/L8_GLB_ANIMATO_uso.md; misura dal secondo 1 alla fine della clip', risultati: ST.res };
  console.table(ST.res); window.__glbxr = out; log(`fine · FPS ${ST.res.fps}`);
  try { const r = await fetch('/__diag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) }); ST.file = (await r.json()).file || 'non salvato'; }
  catch { ST.file = 'non salvato'; }
  $('esito').textContent = `FPS ${ST.res.fps} · min ${ST.res.fpsMin} · p95 ${ST.res.ftP95} ms · ${ST.file}`;
}

let acc = { n: 0, t: 0 }, prev = 0;
renderer.setAnimationLoop((time) => {
  const c0 = performance.now();
  if (action) {
    const t = clock();
    action.time = Math.min(t, clip.duration - 0.001); mixer.update(0);
    if (ST.playing && t >= 1 && !M.on) { M.on = true; M.last = time; }
    else if (M.on) { M.dts.push(time - M.last); M.last = time; }
    if (ST.playing && t >= clip.duration) chiudiMisura();
  }
  renderer.render(scene, camera);
  if (M.on) { M.cpu.push(performance.now() - c0); M.calls = renderer.info.render.calls; M.tris = renderer.info.render.triangles; }
  if (prev) { acc.n++; acc.t += time - prev; if (acc.t > 500) { ST.fps = Math.round((acc.n * 1000) / acc.t); acc = { n: 0, t: 0 }; drawBoard(); } } prev = time;
});

// ---- VR: sessione come nella Sala (frequenza più alta disponibile) ----
// 20/12 (dopo la prova sul Quest): uscita dalla VR. Pulsante «✕ Esci dalla VR» sotto il tabellone, da puntare con il raggio
// del controller + grilletto; il grilletto altrove = ▶/■ come prima. Tasto laterale (grip) = uscita rapida.
const cvx = document.createElement('canvas'); cvx.width = 384; cvx.height = 96;
{ const g = cvx.getContext('2d'); g.fillStyle = '#7a1030'; g.fillRect(0, 0, 384, 96); g.strokeStyle = '#d946ef'; g.lineWidth = 6; g.strokeRect(3, 3, 378, 90);
  g.fillStyle = '#fff'; g.font = 'bold 40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✕ Esci dalla VR', 192, 50); }
const txx = new THREE.CanvasTexture(cvx); txx.colorSpace = THREE.SRGBColorSpace;
const esci = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.08), new THREE.MeshBasicMaterial({ map: txx, toneMapped: false }));
esci.position.set(0.75, 1.15, -1.3); esci.rotation.y = -0.5; scene.add(esci);
const ray = new THREE.Raycaster(), mRot = new THREE.Matrix4();
const esciVR = () => renderer.xr.getSession()?.end();
for (const i of [0, 1]) {
  const c = renderer.xr.getController(i);
  c.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -3)]), new THREE.LineBasicMaterial({ color: 0x22d3ee })));
  c.addEventListener('select', () => {
    mRot.identity().extractRotation(c.matrixWorld);
    ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(mRot);
    if (ray.intersectObject(esci).length) esciVR(); else avvia();
  });
  c.addEventListener('squeeze', esciVR);
  scene.add(c);
}
$('vr').onclick = async () => {
  audioCtx();   // gesto dell'utente: sblocca l'audio prima di entrare
  if (!navigator.xr || !(await navigator.xr.isSessionSupported('immersive-vr'))) { log('WebXR VR non disponibile su questo browser'); return; }
  const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
  renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(s);
  const fr = s.supportedFrameRates ? Math.max(...s.supportedFrameRates) : null;
  if (fr && s.updateTargetFrameRate) await s.updateTargetFrameRate(fr).catch(() => {});
  s.addEventListener('end', () => { if (ST.playing) avvia(); });
};
$('play').onclick = avvia;
carica().catch((e) => { log('errore: ' + (e?.message || e)); console.error(e); });
