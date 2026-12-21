// L8 (20/12): esportazione della ripresa aperta come GLB ANIMATO E PARLATO, per inserire Lyra in altre scene XR (solo PC).
// Come per il video, la ripresa si riproduce dall'inizio alla fine in tempo reale; dopo ogni disegno si leggono le rotazioni,
// posizioni e scale di TUTTI i nodi del GLB in uso e i pesi di TUTTI i morph, cioè il risultato finale di tutti gli strati
// (scena, gesti, vita, sguardo, labiale, chiavi del volto). I campioni vengono riportati a 30 fotogrammi al secondo e
// mandati al server di sviluppo (/__glb, glb-save.js), che li scrive come animazione dentro una COPIA del GLB in uso, con
// i capelli come nella Sala (texture V5.2 e acconciatura) e la voce in un WAV accanto, già allineato all'istante 0.
// Sguardo: durante la registrazione gli occhi e la testa seguono uno spettatore fermo (in piedi, occhi a 1,6 m, 1,8 m davanti
// a Lyra), non la camera del monitor che si muove: nella scena XR Lyra guarda verso chi le sta davanti.
import * as THREE from 'three';
import { SCENE, restart } from './l8-scene-player.js';

export const GLBX = { on: false };
const FPS = 30;
const b64 = (ta) => { const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };

/** Voce della ripresa in un solo WAV lungo quanto la scena: ogni battuta (traccia "parlato") al suo istante. */
async function voceWav(dur) {
  const tr = SCENE.data?.tracce?.parlato || []; if (!tr.length) return null;
  const clips = await Promise.all(tr.map((a) => window.__l7a.loadClip(a.clip)));
  const sr = clips[0].buffer.sampleRate, n = Math.ceil(dur * sr), ch = Math.max(...clips.map((c) => c.buffer.numberOfChannels));
  const out = Array.from({ length: ch }, () => new Float32Array(n));
  tr.forEach((a, i) => { const B = clips[i].buffer, o = Math.round(a.t * sr);
    for (let c = 0; c < ch; c++) { const x = B.getChannelData(Math.min(c, B.numberOfChannels - 1)); for (let k = 0; k < x.length && o + k < n; k++) out[c][o + k] += x[k]; } });
  const buf = new ArrayBuffer(44 + n * ch * 2), v = new DataView(buf), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  for (let k = 0, p = 44; k < n; k++) for (let c = 0; c < ch; c++, p += 2) v.setInt16(p, Math.max(-1, Math.min(1, out[c][k])) * 32767, true);
  return { bytes: new Uint8Array(buf), sr, canali: ch, battute: tr.map((a) => ({ t: a.t, clip: a.clip })) };
}

/** Nodi del GLB in uso (indice glTF → oggetto three) e mesh con morph, dalle associazioni del GLTFLoader (i nomi three sono ripuliti e non bastano). */
function mappa(T) {
  const A = T.gltf?.parser?.associations, J = T.gltf?.parser?.json; if (!A || !J) throw new Error('GLB senza associazioni del loader');
  const nodi = []; T.scene.traverse((o) => { const a = A.get(o); if (a && a.nodes !== undefined && J.nodes[a.nodes]) nodi.push({ i: a.nodes, o }); });
  nodi.sort((x, y) => x.i - y.i);
  const morph = [];
  for (const { i, o } of nodi) {
    const md = J.nodes[i].mesh; if (md === undefined) continue; const nT = J.meshes[md].primitives[0].targets?.length || 0; if (!nT) continue;
    const m = o.morphTargetInfluences ? o : o.children.find((c) => c.morphTargetInfluences); if (!m || m.morphTargetInfluences.length !== nT) throw new Error(`morph del nodo ${i} non allineati`);
    morph.push({ i, m, n: nT });
  }
  let capelli = null; T.scene.traverse((o) => { if (o.isSkinnedMesh && o.material?.name === 'Lyra_Capelli_Cards') capelli = o; });
  const ci = capelli && (A.get(capelli)?.nodes ?? A.get(capelli.parent)?.nodes);
  return { nodi, morph, capelli, ci };
}

/** Geometria dei capelli come nella Sala (acconciatura applicata, copie di card comprese): stessi tipi del GLB. */
function capelliGeo(m) {
  const g = m.geometry, at = (a) => ({ tipo: a.array.constructor.name, norm: !!a.normalized, size: a.itemSize, dati: b64(a.array) });
  return { POSITION: at(g.attributes.position), NORMAL: at(g.attributes.normal), TEXCOORD_0: at(g.attributes.uv), JOINTS_0: at(g.attributes.skinIndex), WEIGHTS_0: at(g.attributes.skinWeight), indici: at(g.index) };
}

export async function exportGLB({ gl, onStatus = () => {} }) {
  if (GLBX.on) return;
  if (!SCENE.on || !SCENE.data) { onStatus('Apri prima una ripresa'); return; }
  if (gl.xr?.isPresenting) { onStatus('Esportazione solo sul PC'); return; }
  const T = window.__t33, root = (() => { let r = T.scene; while (r.parent) r = r.parent; return r; })();
  let M; try { M = mappa(T); } catch (e) { onStatus('Errore: ' + e.message); return; }
  GLBX.on = true;
  // spettatore fermo per lo sguardo: in piedi davanti a Lyra (occhi a 1,6 m dal pavimento, 1,8 m davanti)
  const lp = new THREE.Vector3(); T.scene.getWorldPosition(lp);
  const spett = new THREE.Object3D(); spett.position.set(lp.x, lp.y + 1.6, lp.z + 1.8); spett.updateMatrixWorld(true); window.__glbCam = spett;
  const NN = M.nodi.length, NM = M.morph.reduce((s, x) => s + x.n, 0);
  let cap = [], finito = true;
  const prev = root.onAfterRender;
  root.onAfterRender = (...a) => {
    prev?.(...a);
    if (finito) return;
    const f = { t: SCENE.t, q: new Float32Array(NN * 4), p: new Float32Array(NN * 3), s: new Float32Array(NN * 3), w: new Float32Array(NM) };
    M.nodi.forEach(({ o }, k) => { o.quaternion.toArray(f.q, k * 4); o.position.toArray(f.p, k * 3); o.scale.toArray(f.s, k * 3); });
    let j = 0; for (const { m, n } of M.morph) { for (let x = 0; x < n; x++) f.w[j + x] = m.morphTargetInfluences[x] || 0; j += n; }
    if (!cap.length || f.t > cap[cap.length - 1].t + 1e-4) cap.push(f);
  };
  const fine = () => { finito = true; root.onAfterRender = prev || (() => {}); window.__glbCam = null; SCENE.tempoReale = false; GLBX.on = false; };
  // pausa del disegno = più di 0,1 s fra due campioni (lì il movimento e il labiale sarebbero solo interpolati)
  const pause = (c) => c.slice(1).map((f, i) => f.t - c[i].t).filter((d) => d > 0.1);
  const registra = async (n) => {
    // fotogrammi regolari prima di partire (come per il video)
    for (let ok = 0, tw = performance.now(), last = tw; ok < 10 && performance.now() - tw < 10000;) {
      await new Promise((r) => requestAnimationFrame(r)); const x = performance.now(); ok = x - last < 100 ? ok + 1 : 0; last = x;
    }
    cap = []; finito = false; onStatus(`● GLB: registro ${SCENE.name}${n > 1 ? ` (tentativo ${n})` : ''}…`);
    SCENE.tempoReale = true; const t0 = performance.now(); restart();
    await new Promise((res) => {
      const tick = () => {
        if (!SCENE.on || (!SCENE.playing && SCENE.t >= SCENE.dur - 1e-3) || performance.now() - t0 > (SCENE.dur + 20) * 1000) return setTimeout(res, 200);
        onStatus(`● GLB: registro ${SCENE.t.toFixed(1)} / ${SCENE.dur.toFixed(1)} s${n > 1 ? ` (tentativo ${n})` : ''}`); requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    finito = true; SCENE.tempoReale = false;
    if (!SCENE.on || cap.length < 10) throw new Error('registrazione interrotta');
    return cap;
  };
  try {
    // fino a 3 tentativi se il disegno si ferma: si tiene la registrazione con la pausa più breve
    let best = null;
    for (let n = 1; n <= 3; n++) {
      const c = await registra(n), pm = Math.max(0, ...pause(c));
      if (!best || pm < best.pm) best = { c, pm, n };
      if (!pause(c).length) break;
    }
    cap = best.c;
    const dur = SCENE.dur, buchi = pause(cap).length;
    // a 30 fotogrammi al secondo (rotazioni con slerp, il resto lineare), dall'istante 0 alla fine della ripresa
    const NF = Math.floor(dur * FPS + 1e-6) + 1, tempi = Array.from({ length: NF }, (_, i) => Math.min(dur, i / FPS)); if (tempi[NF - 1] < dur - 1e-4) tempi.push(dur);
    const F = tempi.length, Q = new Float32Array(F * NN * 4), P = new Float32Array(F * NN * 3), S = new Float32Array(F * NN * 3), W = new Float32Array(F * NM);
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
    let c = 0;
    tempi.forEach((t, i) => {
      while (c < cap.length - 2 && cap[c + 1].t <= t) c++;
      const A = cap[c], B = cap[Math.min(c + 1, cap.length - 1)], k = B.t > A.t ? Math.min(1, Math.max(0, (t - A.t) / (B.t - A.t))) : 0;
      for (let n = 0; n < NN; n++) {
        qa.fromArray(A.q, n * 4); qb.fromArray(B.q, n * 4); if (qa.dot(qb) < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); qa.slerp(qb, k).normalize().toArray(Q, (i * NN + n) * 4);
        for (let x = 0; x < 3; x++) { P[(i * NN + n) * 3 + x] = A.p[n * 3 + x] + (B.p[n * 3 + x] - A.p[n * 3 + x]) * k; S[(i * NN + n) * 3 + x] = A.s[n * 3 + x] + (B.s[n * 3 + x] - A.s[n * 3 + x]) * k; }
      }
      for (let x = 0; x < NM; x++) W[i * NM + x] = A.w[x] + (B.w[x] - A.w[x]) * k;
    });
    onStatus('● GLB: preparo voce e capelli…');
    const voce = await voceWav(dur);
    const corpo = {
      scena: SCENE.name, titolo: String(SCENE.data.nome || SCENE.name).split(' · ')[0], durata: dur, fps: FPS, glb: T.gltfUrl, modello: T.which,
      tempi, nodi: M.nodi.map((x) => x.i), morph: M.morph.map(({ i, n }) => ({ i, n })),
      Q: b64(Q), P: b64(P), S: b64(S), W: b64(W),
      capelli: M.capelli ? { nodo: M.ci, texture: window.__hairMode || 'v53', acconciatura: window.__he?.HE?.presetName || null, geo: capelliGeo(M.capelli) } : null,
      voce: voce ? { sr: voce.sr, canali: voce.canali, battute: voce.battute, wav: b64(voce.bytes) } : null,
      sguardo: 'spettatore fermo in piedi: occhi a 1,6 m dal pavimento, 1,8 m davanti a Lyra',
      registrazione: { campioni: cap.length, buchi, pausaMax_s: +best.pm.toFixed(3), tentativi: best.n, fpsMedi: +(cap.length / (cap[cap.length - 1].t - cap[0].t)).toFixed(1) },
    };
    if (window.__glbDebug) window.__glbDebug.ultimo = { corpo, cap };
    onStatus('● GLB: scrivo il file…');
    const r = await fetch('/__glb', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({ errore: 'risposta non valida (server senza /__glb?)' }));
    if (!r.ok || j.errore) throw new Error(j.errore || r.status);
    onStatus(`GLB esportato (${(j.byte / 1e6).toFixed(1)} MB, ${j.canali} tracce animate, ${F} fotogrammi${buchi ? `, ⚠ ${buchi} pause del disegno (max ${best.pm.toFixed(2)} s): riesporta` : ''}): ${j.glb}${j.wav ? ' + voce ' + j.wav.split('/').pop() : ''}`);
    return j;
  } catch (e) { onStatus('Errore GLB: ' + (e.message || e)); return null; } finally { fine(); }
}
