// L8 (20/12): GLB ANIMATO E PARLATO della ripresa aperta nella Sala (solo server di sviluppo del PC).
//   POST /__glb {campioni della ripresa}  → exports/glb/anim/lyra2_<modello>_<scena>_anim_vNN.glb (+ .wav + .json)
//   GET  /__glb                            → elenco dei GLB animati
//   GET  /__glb/file?nome=<file>           → uno dei file (prova di reimportazione in pagina)
// Il GLB è una COPIA del GLB in uso (public/): mesh, ossa, morph e texture restano quelle del file, compressione meshopt e
// texture WebP comprese. Si aggiungono: 1 animazione (rotazioni/posizioni/scale delle ossa e pesi dei morph che si muovono
// o differiscono dal riposo, 30 fotogrammi al secondo), i capelli come nella Sala (geometria con l'acconciatura e mappe dei capelli in uso (V5.3 dal 21/12)
// con taglio dell'alfa 0,1 come a schermo). La voce non può stare nel glTF (nessun audio letto dai visori): WAV accanto,
// già allineato all'istante 0 dell'animazione. Mai sovrascritto nulla: numerazione vNN, scrittura con flag wx.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(HERE, 'public');
export const OUT = path.join(HERE, '../../exports/glb/anim');
const safe = (n) => String(n || '').replace(/[^\w\-]/g, '_').slice(0, 80);
const TIPI = { Float32Array, Int16Array, Int8Array, Uint8Array, Uint16Array, Uint32Array };
const dec = (s, C) => { const b = Buffer.from(s, 'base64'); const u = new Uint8Array(b.byteLength); u.set(b); return new C(u.buffer); };

let IO = null;
async function io() {
  if (IO) return IO;
  const [{ NodeIO }, { ALL_EXTENSIONS }, { MeshoptDecoder, MeshoptEncoder }] = await Promise.all([import('@gltf-transform/core'), import('@gltf-transform/extensions'), import('meshoptimizer')]);
  await MeshoptDecoder.ready; await MeshoptEncoder.ready;
  return (IO = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }));
}

/** Primo nome libero: <radice>_v01, _v02… */
function nomeLibero(radice) { let n = 1; while (fs.existsSync(path.join(OUT, `${radice}_v${String(n).padStart(2, '0')}.glb`))) n++; return `${radice}_v${String(n).padStart(2, '0')}`; }

export async function costruisciGLB(c) {
  const src = path.join(PUB, path.basename(String(c.glb || '')));
  if (!/\.glb$/i.test(src) || !fs.existsSync(src)) throw new Error('GLB di partenza non trovato: ' + c.glb);
  const tempi = Float32Array.from(c.tempi || []), F = tempi.length;
  if (F < 2 || F > 30 * 600) throw new Error('tempi non validi');
  for (let i = 1; i < F; i++) if (!(tempi[i] > tempi[i - 1])) throw new Error('tempi non crescenti');
  const NN = c.nodi.length, Q = dec(c.Q, Float32Array), P = dec(c.P, Float32Array), S = dec(c.S, Float32Array), W = dec(c.W, Float32Array);
  const NM = c.morph.reduce((s, x) => s + x.n, 0);
  if (Q.length !== F * NN * 4 || P.length !== F * NN * 3 || S.length !== F * NN * 3 || W.length !== F * NM) throw new Error('dimensioni dei campioni non coerenti');

  const doc = await (await io()).read(src), root = doc.getRoot(), nodes = root.listNodes(), buf = root.listBuffers()[0];
  if (Math.max(...c.nodi) >= nodes.length) throw new Error('nodi della pagina diversi da quelli del GLB');
  const nome = c.scena ? safe(c.scena) : 'ripresa';
  const anim = doc.createAnimation(`Lyra · ${String(c.titolo || nome).slice(0, 60)}`);
  const input = doc.createAccessor('tempi').setType('SCALAR').setArray(tempi).setBuffer(buf);
  const canale = (node, pathT, arr, type) => {
    const out = doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
    const smp = doc.createAnimationSampler().setInput(input).setOutput(out).setInterpolation('LINEAR');
    anim.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(pathT).setSampler(smp));
  };
  let nR = 0, nT = 0, nS = 0, nW = 0;
  c.nodi.forEach((gi, k) => {
    const node = nodes[gi], r0 = node.getRotation(), t0 = node.getTranslation(), s0 = node.getScale();
    const q = new Float32Array(F * 4), p = new Float32Array(F * 3), s = new Float32Array(F * 3); let dq = 0, dp = 0, ds = 0;
    for (let i = 0; i < F; i++) {
      const o = (i * NN + k);
      let x = Q[o * 4], y = Q[o * 4 + 1], z = Q[o * 4 + 2], w = Q[o * 4 + 3];
      if (i && x * q[(i - 1) * 4] + y * q[(i - 1) * 4 + 1] + z * q[(i - 1) * 4 + 2] + w * q[(i - 1) * 4 + 3] < 0) { x = -x; y = -y; z = -z; w = -w; }   // emisfero continuo
      q.set([x, y, z, w], i * 4);
      dq = Math.max(dq, 1 - Math.abs(x * r0[0] + y * r0[1] + z * r0[2] + w * r0[3]));
      for (let a = 0; a < 3; a++) { p[i * 3 + a] = P[o * 3 + a]; s[i * 3 + a] = S[o * 3 + a]; dp = Math.max(dp, Math.abs(p[i * 3 + a] - t0[a])); ds = Math.max(ds, Math.abs(s[i * 3 + a] - s0[a])); }
    }
    if (dq > 1e-7) { canale(node, 'rotation', q, 'VEC4'); nR++; }   // ~0,05° dal riposo
    if (dp > 1e-5) { canale(node, 'translation', p, 'VEC3'); nT++; }
    if (ds > 1e-5) { canale(node, 'scale', s, 'VEC3'); nS++; }
  });
  let j = 0;
  for (const { i: gi, n } of c.morph) {
    const node = nodes[gi], mesh = node.getMesh(); if (!mesh) throw new Error('nodo senza mesh per i morph: ' + gi);
    const w0 = mesh.getWeights(), w = new Float32Array(F * n); let d = 0;
    for (let i = 0; i < F; i++) for (let x = 0; x < n; x++) { const v = W[i * NM + j + x]; w[i * n + x] = v; d = Math.max(d, Math.abs(v - (w0[x] || 0))); }
    if (d > 1e-4) { canale(node, 'weights', w, 'SCALAR'); nW++; }
    j += n;
  }

  // capelli come nella Sala: geometria con l'acconciatura (stessi tipi del GLB) e mappe dei capelli in uso (V5.3 dal 21/12)
  let capelli = null;
  if (c.capelli?.geo && c.capelli.nodo != null) {
    const node = nodes[c.capelli.nodo], prim = node?.getMesh()?.listPrimitives()[0]; if (!prim) throw new Error('mesh dei capelli non trovata');
    const g = c.capelli.geo, acc = (a, type) => { const C = TIPI[a.tipo]; if (!C) throw new Error('tipo non previsto: ' + a.tipo); return doc.createAccessor().setType(type).setArray(dec(a.dati, C)).setNormalized(!!a.norm).setBuffer(buf); };
    const typ = { 2: 'VEC2', 3: 'VEC3', 4: 'VEC4' };
    for (const k of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']) prim.setAttribute(k, acc(g[k], typ[g[k].size]));
    prim.setIndices(acc(g.indici, 'SCALAR'));
    const mat = prim.getMaterial(), tx = safe(c.capelli.texture || 'v53');
    if (tx !== 'v34') {
      const img = (k) => { const f = path.join(PUB, 'v5', `capelli_${tx}_${k}.webp`); if (!fs.existsSync(f)) throw new Error('texture capelli mancante: ' + f); return doc.createTexture(`capelli_${tx}_${k}`).setImage(fs.readFileSync(f)).setMimeType('image/webp'); };
      const d = img('d'), n = img('n'), orm = img('orm');
      mat.setBaseColorTexture(d).setNormalTexture(n).setNormalScale(1).setOcclusionTexture(orm).setOcclusionStrength(1)
        .setMetallicRoughnessTexture(orm).setRoughnessFactor(1);
    }
    const metal = mat.getMetallicFactor();
    mat.setAlphaMode('MASK').setAlphaCutoff(0.1).setDoubleSided(true);   // come a schermo: alfa tagliato a 0,1, scritto nella profondità
    capelli = { texture: tx, acconciatura: c.capelli.acconciatura, vertici: g.POSITION.size && dec(g.POSITION.dati, TIPI[g.POSITION.tipo]).length / 3, metallicFactor: metal };
  }
  const { prune } = await import('@gltf-transform/functions');
  await doc.transform(prune({ propertyTypes: ['Accessor', 'Texture'], keepAttributes: true, keepIndices: true, keepLeaves: false }));
  root.setExtras({ ...(root.getExtras() || {}), lyra: { scena: c.scena, titolo: c.titolo, durata: c.durata, fps: c.fps, voce: c.voce ? 'WAV accanto, stesso nome, istante 0 = istante 0 dell\'animazione' : null, sguardo: c.sguardo, capelli } });
  const bytes = await (await io()).writeBinary(doc);

  fs.mkdirSync(OUT, { recursive: true });
  const base = nomeLibero(`lyra2_${safe(c.modello || 'v36')}_${nome}_anim`);
  fs.writeFileSync(path.join(OUT, base + '.glb'), bytes, { flag: 'wx' });
  let wav = null;
  if (c.voce?.wav) { wav = base + '.wav'; fs.writeFileSync(path.join(OUT, wav), Buffer.from(c.voce.wav, 'base64'), { flag: 'wx' }); }
  const manifest = {
    glb: base + '.glb', voce: wav, animazione: anim.getName(), scena: c.scena, titolo: c.titolo, durata_s: c.durata, fps: c.fps, fotogrammi: F,
    allineamento: 'avviare animazione e voce insieme: istante 0 del WAV = istante 0 dell\'animazione (battute già al loro istante)',
    battute: c.voce?.battute || [], sguardo: c.sguardo, capelli, modello_di_partenza: path.basename(src),
    tracce: { rotazioni: nR, posizioni: nT, scale: nS, morph: nW }, registrazione: c.registrazione,
    non_compreso: ['luci e ombre della Sala (luce V4.1), tone mapping AgX', 'riflesso degli occhi ×4 della luce V4.1', 'alpha-to-coverage dei capelli (nel GLB: taglio dell\'alfa 0,1)'],
    creato: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(OUT, base + '.json'), JSON.stringify(manifest, null, 1), { flag: 'wx' });
  return { glb: `exports/glb/anim/${base}.glb`, wav: wav && `exports/glb/anim/${wav}`, byte: bytes.byteLength, canali: nR + nT + nS + nW, tracce: manifest.tracce, capelli };
}

export default function glbSave() {
  return { name: 'lyra-glb-save', configureServer(server) {
    server.middlewares.use('/__glb', (req, res) => {
      const send = (o, code = 200) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      const u = new URL(req.url, 'http://x');
      if (req.method === 'GET' && u.pathname === '/file') {
        const f = path.join(OUT, path.basename(u.searchParams.get('nome') || ''));
        if (!/\.(glb|wav|json)$/.test(f) || !fs.existsSync(f)) return send({ errore: 'file non trovato' }, 404);
        res.setHeader('Content-Type', f.endsWith('.glb') ? 'model/gltf-binary' : f.endsWith('.wav') ? 'audio/wav' : 'application/json');
        return fs.createReadStream(f).pipe(res);
      }
      if (req.method === 'GET') return send({ file: fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((f) => f.endsWith('.glb')) : [] });
      if (req.method !== 'POST') return send({}, 405);
      const parti = []; let n = 0;
      req.on('data', (x) => { n += x.length; if (n > 80e6) req.destroy(); else parti.push(x); });
      req.on('end', async () => {
        try { send(await costruisciGLB(JSON.parse(Buffer.concat(parti).toString('utf8')))); }
        catch (e) { send({ errore: String(e.message || e) }, 400); }
      });
    });
  } };
}
