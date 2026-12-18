// Lyra 2.0 — viewer di test (vertical slice). Solo uso locale.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { XR, createXRStore, useXR } from '@react-three/xr';
import * as THREE from 'three';
import { createAlive, aliveFlags } from './alive.js';
import { lipState, playFile, startMic, stopLip, updateLip } from './lipsync.js';

const GLB = '/lyra2_quest3_v32_L4_scarpe_asse.glb';
const T0 = performance.now();
// posizione di Lyra nella scena (VR: davanti all'utente). Feedback Quest 2026-11-24: era troppo vicina e un po' bassa.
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
// rotazione di Lyra (pulsanti "Ruota"): angolo obiettivo, raggiunto con una rotazione morbida
export const lyraRot = { target: 0, now: 0 };
export const rotateLyra = (deg) => { lyraRot.target += THREE.MathUtils.degToRad(deg); };

// Interfaccia stabile verso l'app/AI (CLAUDE.md §5C, docs/L3_mappa_arkit_visemi.json): ARKit-52 + 15 visemi Oculus
export const SHAPES = ['browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'cheekPuff',
  'cheekSquintLeft', 'cheekSquintRight', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight',
  'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight',
  'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight', 'jawForward', 'jawLeft', 'jawOpen', 'jawRight',
  'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel', 'mouthLeft',
  'mouthLowerDownLeft', 'mouthLowerDownRight', 'mouthPressLeft', 'mouthPressRight', 'mouthPucker', 'mouthRight',
  'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'mouthSmileLeft', 'mouthSmileRight',
  'mouthStretchLeft', 'mouthStretchRight', 'mouthUpperUpLeft', 'mouthUpperUpRight', 'noseSneerLeft', 'noseSneerRight', 'tongueOut'];
export const VISEMES = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH',
  'viseme_SS', 'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];

// Preset delle espressioni dei video (reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md), da tarare con l'utente
const sym = (name, v) => ({ [name + 'Left']: v, [name + 'Right']: v });
export const EXPRESSIONS = {
  'E0 Neutro': {},
  'E1 Sorriso': { ...sym('mouthSmile', 0.55), ...sym('cheekSquint', 0.3), ...sym('eyeSquint', 0.15) },
  'E2 Sicura': { mouthSmileLeft: 0.6, mouthSmileRight: 0.35, ...sym('eyeSquint', 0.3), ...sym('browDown', 0.1) },
  'E3 Entusiasta': { ...sym('mouthSmile', 0.4), browInnerUp: 0.35, ...sym('browOuterUp', 0.4), ...sym('eyeWide', 0.2), jawOpen: 0.25 },
  'E4 Attenta': { ...sym('browDown', 0.25), ...sym('eyeSquint', 0.2), jawOpen: 0.08, mouthShrugUpper: 0.1 },
  'E5 Curiosa': { browDownLeft: 0.2, ...sym('mouthSmile', 0.15), eyeLookOutLeft: 0.5, eyeLookInRight: 0.5 },
  'E6 Preoccupata': { browInnerUp: 0.4, ...sym('browDown', 0.2), ...sym('mouthFrown', 0.15), ...sym('mouthPress', 0.2) },
  'E7 Sorpresa': { browInnerUp: 0.7, ...sym('browOuterUp', 0.6), ...sym('eyeWide', 0.5), jawOpen: 0.2 },
};
const exprTarget = {};          // pesi del preset scelto
const exprNow = {};             // pesi attuali (transizione morbida verso il target)

const store = createXRStore({ emulate: false });

// Stato condiviso semplice (fuori da React per non ri-renderizzare ogni frame)
const morph = Object.fromEntries([...SHAPES, ...VISEMES].map((n) => [n, 0]));
const flags = { autoBlink: true, visemeCycle: false };
const stats = { fps: 0, calls: 0, tris: 0, loadMs: null, textures: 0, geometries: 0, xr: false };

function Lyra() {
  const { scene } = useGLTF(GLB);
  const targets = useMemo(() => {
    const list = [];
    scene.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false; // skin + morph: il bounding box statico non è affidabile
        if (o.material && o.material.name === 'Lyra_Capelli_Cards') {
          // hair cards: ritaglio + alpha-to-coverage (niente problemi di ordinamento delle trasparenze in VR)
          o.material.transparent = false; o.material.alphaTest = 0.1; o.material.alphaToCoverage = true;
          o.material.depthWrite = true; o.material.side = THREE.DoubleSide; o.material.needsUpdate = true;
        }
        if (o.morphTargetDictionary) list.push(o);
      }
    });
    return list;
  }, [scene]);

  useEffect(() => {
    stats.loadMs = Math.round(performance.now() - T0);
    window.__lyra = { scene, THREE, morph, flags, stats, setExpression, lipState, playFile }; // ispezione da console (solo test locale)
    console.log('[lyra-slice] caricato in', stats.loadMs, 'ms; mesh con morph:',
      targets.map((m) => `${m.name}(${Object.keys(m.morphTargetDictionary).length})`).join(', '));
  }, [targets]);

  const rootRef = useRef();
  useFrame((_, dt) => {   // rotazione morbida verso l'angolo scelto
    lyraRot.now += (lyraRot.target - lyraRot.now) * Math.min(1, dt * 4);
    if (rootRef.current) rootRef.current.rotation.y = lyraRot.now;
  });
  // L3c: sguardo, testa, respiro sulle ossa (in VR la "camera" è la testa dell'utente)
  const alive = useMemo(() => createAlive(scene), [scene]);
  useFrame((state, dt) => {
    const cam = state.gl.xr.isPresenting ? state.gl.xr.getCamera() : state.camera;
    alive(Math.min(dt, 0.1), cam);
  });

  const blink = useRef({ next: 2, t: -1 });
  const cyc = useRef({ i: 0, t: 0 });

  useFrame((_, dt) => {
    const now = performance.now() / 1000;
    const w = { ...morph };
    const s = Math.min(1, dt * 6);   // ~0,3 s di transizione tra un preset e l'altro
    for (const n of SHAPES) {
      exprNow[n] = (exprNow[n] || 0) + ((exprTarget[n] || 0) - (exprNow[n] || 0)) * s;
      w[n] = Math.min(1, w[n] + exprNow[n]);
    }
    if (flags.autoBlink) {
      const b = blink.current;
      if (b.t < 0 && now > b.next) b.t = 0;
      if (b.t >= 0) {
        b.t += dt;
        const v = b.t < 0.08 ? b.t / 0.08 : Math.max(0, 1 - (b.t - 0.08) / 0.12);
        w.eyeBlinkLeft = Math.max(w.eyeBlinkLeft, v);
        w.eyeBlinkRight = Math.max(w.eyeBlinkRight, v);
        if (b.t > 0.2) { b.t = -1; b.next = now + 2.5 + Math.random() * 3; }
      }
    }
    // lip-sync da audio (file o microfono): ha la precedenza sul ciclo finto dei visemi
    const lip = updateLip(Math.min(dt, 0.1));
    if (lipState.active || Object.values(lip).some((x) => x > 0.01)) {
      for (const v of VISEMES) w[v] = Math.max(w[v] || 0, lip[v] || 0);
    } else if (flags.visemeCycle) {
      // sequenza finta di parlato: ogni visema ~120 ms con transizione morbida
      const c = cyc.current;
      c.t += dt;
      if (c.t > 0.12) { c.t = 0; c.i = (c.i + 1) % VISEMES.length; }
      const k = Math.min(1, c.t / 0.06);
      VISEMES.forEach((v, j) => { w[v] = j === c.i ? k * 0.9 : 0; });
    }
    for (const m of targets) {
      const dict = m.morphTargetDictionary;
      for (const name in w) {
        const idx = dict[name];
        if (idx !== undefined) m.morphTargetInfluences[idx] = w[name];
      }
    }
  });

  // Genesis 9 esportato guarda verso +Z: lo mettiamo 1,2 m davanti all'utente.
  return <group position={LYRA_POS} ref={rootRef}><primitive object={scene} /></group>;
}

function Stats() {
  const gl = useThree((s) => s.gl);
  const cam = useThree((s) => s.camera);
  window.__cam = cam;   // ispezione (solo test locale)
  const acc = useRef({ n: 0, t: 0 });
  useFrame((_, dt) => {
    const a = acc.current;
    a.n++; a.t += dt;
    if (a.t >= 0.5) {
      stats.fps = Math.round(a.n / a.t);
      a.n = 0; a.t = 0;
    }
    stats.calls = gl.info.render.calls;
    stats.tris = gl.info.render.triangles;
    stats.textures = gl.info.memory.textures;
    stats.geometries = gl.info.memory.geometries;
    stats.xr = gl.xr.isPresenting;
  });
  return null;
}

// Pannello statistiche visibile anche in VR (CanvasTexture, niente font esterni)
function StatsBoard() {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, tex: t };
  }, []);
  const acc = useRef(0);
  useFrame((_, dt) => {
    acc.current += dt;
    if (acc.current < 0.5) return;
    acc.current = 0;
    const g = canvas.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#7ff'; g.font = '28px monospace';
    const lines = [
      `FPS ${stats.fps}  ${stats.xr ? 'XR' : 'desktop'}`,
      `draw call ${stats.calls}`,
      `triangoli ${stats.tris.toLocaleString('it-IT')}`,
      `texture ${stats.textures}  geom ${stats.geometries}`,
      `caricamento ${stats.loadMs ?? '…'} ms`,
    ];
    lines.forEach((l, i) => g.fillText(l, 16, 44 + i * 44));
    tex.needsUpdate = true;
  });
  return (
    <mesh position={[-0.75, 1.5, -1.2]} rotation={[0, 0.35, 0]}>
      <planeGeometry args={[0.5, 0.25]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

// ---- Comandi dentro la VR: pulsanti 3D cliccabili con il raggio dei controller ----
function useLabel(text, active) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => {
    const g = tex.image.getContext('2d');
    g.fillStyle = active ? '#0aa' : '#222';
    g.fillRect(0, 0, 256, 96);
    g.strokeStyle = '#7ff'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 92);
    g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 48);
    tex.needsUpdate = true;
  }, [tex, text, active]);
  return tex;
}

function VRButton({ position, label, active = false, onPress }) {
  const tex = useLabel(label, active);
  const [hover, setHover] = useState(false);
  return (
    <mesh position={position} scale={hover ? 1.08 : 1}
      onClick={(e) => { e.stopPropagation(); onPress(); }}
      onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
      <planeGeometry args={[0.2, 0.075]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

const exprState = { current: 'E0 Neutro', listeners: new Set() };
export function setExpression(name) {
  for (const n of SHAPES) exprTarget[n] = EXPRESSIONS[name][n] ?? 0;
  if (name === 'E0 Neutro') flags.visemeCycle = false;   // "Neutro" ferma anche il parlato: viso fermo
  exprState.current = name;
  exprState.listeners.forEach((f) => f(name));
}
function useExpr() {
  const [e, setE] = useState(exprState.current);
  useEffect(() => { exprState.listeners.add(setE); return () => exprState.listeners.delete(setE); }, []);
  return e;
}

function VRControls() {
  const [, force] = useState(0);
  const expr = useExpr();
  useXR((s) => s.session); // ridisegna i pulsanti quando si entra o si esce dalla VR
  const toggle = (k) => { flags[k] = !flags[k]; force((x) => x + 1); };
  const exit = () => store.getState().session?.end();
  // Pannello a destra di Lyra, inclinato verso l'utente, all'altezza delle mani
  return (
    <group position={[0.6, 1.15, -0.9]} rotation={[-0.35, -0.45, 0]}>
      <VRButton position={[-0.11, 0.45, 0]} label="◀ Ruota" onPress={() => rotateLyra(-45)} />
      <VRButton position={[0.11, 0.45, 0]} label="Ruota ▶" onPress={() => rotateLyra(45)} />
      <VRButton position={[0, 0.54, 0]} label="Di spalle / fronte" onPress={() => { lyraRot.target = Math.abs(((lyraRot.target % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) < 0.1 ? 0 : Math.PI; }} />
      <VRButton position={[-0.11, 0.36, 0]} label="Microfono" active={lipState.source === 'mic'}
        onPress={async () => { if (lipState.source === 'mic') stopLip(); else { try { await startMic(); } catch (e) { console.warn(e); } } force((x) => x + 1); }} />
      <VRButton position={[0.11, 0.36, 0]} label="Stop audio" onPress={() => { stopLip(); force((x) => x + 1); }} />
      <VRButton position={[-0.11, 0.27, 0]} label="Sguardo" active={aliveFlags.gaze}
        onPress={() => { aliveFlags.gaze = !aliveFlags.gaze; aliveFlags.head = aliveFlags.gaze; force((x) => x + 1); }} />
      <VRButton position={[0.11, 0.27, 0]} label="Respiro" active={aliveFlags.breath}
        onPress={() => { aliveFlags.breath = !aliveFlags.breath; force((x) => x + 1); }} />
      <VRButton position={[-0.11, 0.18, 0]} label="Visemi" active={flags.visemeCycle} onPress={() => toggle('visemeCycle')} />
      <VRButton position={[0.11, 0.18, 0]} label="Blink" active={flags.autoBlink} onPress={() => toggle('autoBlink')} />
      {Object.keys(EXPRESSIONS).map((n, i) => (
        <VRButton key={n} position={[i % 2 ? 0.11 : -0.11, 0.08 - Math.floor(i / 2) * 0.09, 0]}
          label={n.slice(3)} active={expr === n} onPress={() => setExpression(n)} />
      ))}
      <VRButton position={[0, -0.32, 0]} label="Esci dalla VR" onPress={exit} />
    </group>
  );
}

function Panel() {
  const [, force] = useState(0);
  const [txt, setTxt] = useState('');
  useEffect(() => {
    const id = setInterval(() => setTxt(
      `FPS ${stats.fps}  draw call ${stats.calls}\ntriangoli ${stats.tris}\ntexture ${stats.textures}  geom ${stats.geometries}\ncaricamento ${stats.loadMs ?? '…'} ms\nmemoria JS ${performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'n/d'}`
    ), 500);
    return () => clearInterval(id);
  }, []);
  const slider = (n) => (
    <label key={n}>{n}
      <input type="range" min="0" max="1" step="0.01" defaultValue={0}
        onChange={(e) => { morph[n] = parseFloat(e.target.value); }} />
    </label>
  );
  return (
    <div id="panel">
      <b>Lyra 2.0 — slice test</b><br />
      <button onClick={() => store.enterVR()}>Entra in VR</button>
      <label><span>Blink automatico</span>
        <input type="checkbox" defaultChecked onChange={(e) => { flags.autoBlink = e.target.checked; force((x) => x + 1); }} /></label>
      <label><span>Sguardo e testa</span>
        <input type="checkbox" defaultChecked onChange={(e) => { aliveFlags.gaze = aliveFlags.head = e.target.checked; }} /></label>
      <label><span>Respiro</span>
        <input type="checkbox" defaultChecked onChange={(e) => { aliveFlags.breath = e.target.checked; }} /></label>
      <label><span>Ciclo visemi</span>
        <input type="checkbox" onChange={(e) => { flags.visemeCycle = e.target.checked; force((x) => x + 1); }} /></label>
      <hr /><b>Rotazione</b><br />
      <button onClick={() => rotateLyra(-45)}>◀ Ruota</button>
      <button onClick={() => rotateLyra(45)}>Ruota ▶</button>
      <button onClick={() => { lyraRot.target = 0; }}>Di fronte</button>
      <button onClick={() => { lyraRot.target = Math.PI; }}>Di spalle</button>
      <hr /><b>Lip-sync da audio</b><br />
      <input type="file" accept="audio/*" onChange={(e) => e.target.files[0] && playFile(e.target.files[0])} style={{ width: '100%' }} /><br />
      <button onClick={() => startMic().catch((err) => alert('Microfono non disponibile: ' + err.message))}>Microfono</button>
      <button onClick={() => stopLip()}>Stop</button>
      <hr /><b>Espressioni dei video</b><br />
      {Object.keys(EXPRESSIONS).map((n) => <button key={n} onClick={() => setExpression(n)}>{n}</button>)}
      <details><summary>ARKit-52 (cursori)</summary>{SHAPES.map(slider)}</details>
      <details><summary>Visemi (15)</summary>{VISEMES.map(slider)}</details>
      <div id="stats">{txt}</div>
    </div>
  );
}

export default function App() {
  // In VR il pannello HTML non si vede: il ciclo visemi parte da solo dopo l'ingresso.
  // In VR il ciclo visemi parte acceso una volta all'ingresso; poi lo comandano i pulsanti 3D.
  useEffect(() => {
    let was = false;
    return store.subscribe((s) => {
      if (s.session && !was) flags.visemeCycle = true;
      was = !!s.session;
    });
  }, []);
  return (
    <>
      <Panel />
      <Canvas camera={{ position: [0, 1.5, 0.9], fov: 40 }} gl={{ antialias: true }}>
        <XR store={store}>
          <color attach="background" args={['#202428']} />
          <hemisphereLight args={['#ffffff', '#444444', 1.2]} />
          <directionalLight position={[1, 2.5, 1.5]} intensity={2.2} />
          <directionalLight position={[-1.5, 1.8, 0.5]} intensity={0.8} color="#cfe8ff" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LYRA_POS[1] - 0.001, LYRA_POS[2]]}>
            <circleGeometry args={[1.5, 48]} />
            <meshStandardMaterial color="#333a40" />
          </mesh>
          <Suspense fallback={null}><Lyra /></Suspense>
          <StatsBoard />
          <VRControls />
          <Stats />
          {/* 18/12: camera mai sotto l'altezza del punto inquadrato, punto inquadrato mai sotto i fianchi */}
          <OrbitControls target={[0, 1.3 + LYRA_POS[1], LYRA_POS[2]]} maxPolarAngle={Math.PI / 2} minDistance={0.3} onChange={camGuard} />
        </XR>
      </Canvas>
    </>
  );
}
