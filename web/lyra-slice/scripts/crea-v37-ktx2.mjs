// L8 (20/12) — prova B: GLB v37 SPERIMENTALE = copia della v36 con le 29 texture in KTX2 (Basis Universal).
// Uso: PATH con KTX-Software 4.4+ (comando `ktx`), poi
//   node scripts/crea-v37-ktx2.mjs public/lyra2_quest3_v36_L8_signature.glb ../../exports/glb/quest3/lyra2_quest3_v37_L8_ktx2.glb
// - WebP decodificate SENZA perdite in PNG (sharp), poi KTX2: UASTC (qualità alta) per volto, bocca, occhi, sopracciglia, ciglia,
//   capelli, pelle del corpo e tutte le normal map; ETC1S per abito, scarpe e ruvidità del corpo.
// - Mappe di testa e bocca SEPARATE come nella v36 (head_d_cuoio/head_r ≠ head_d_v35/head_r_v35: verifica del 20/12).
// - Geometria: Meshopt riscritto in modalità QUANTIZE senza filtri = senza perdite sui dati già quantizzati della v36.
//   Lo script rilegge v36 e v37 e verifica che OGNI accessor (posizioni, normali, UV, pesi, indici, morph) sia identico.
// - Non sovrascrive: se il file di uscita esiste, si ferma.
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { toktx, Mode } from '@gltf-transform/cli';
import sharp from 'sharp';

const [IN, OUT] = process.argv.slice(2);
if (!IN || !OUT) throw new Error('uso: node scripts/crea-v37-ktx2.mjs <v36.glb> <v37.glb>');
if (fs.existsSync(OUT)) throw new Error(`esiste già: ${OUT} (non sovrascrivo)`);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const ETC1S = /^(dress_d|dress_r|Lyra_Decollete_colore|arms_r_v4|legs_r_v4|body_r_v4|fingernails_r)$/;
const doc = await io.read(IN), root = doc.getRoot();

// 1. WebP → PNG senza perdite
for (const t of root.listTextures()) {
  if (t.getMimeType() !== 'image/webp') continue;
  const png = await sharp(Buffer.from(t.getImage())).png({ compressionLevel: 6 }).toBuffer();
  t.setImage(new Uint8Array(png)).setMimeType('image/png');
  if (t.getURI()) t.setURI(t.getURI().replace(/\.webp$/i, '.png'));
}
for (const e of root.listExtensionsUsed()) if (e.extensionName === 'EXT_texture_webp') e.dispose();

// 2. KTX2
const uastcRe = new RegExp(`^(?!(${ETC1S.source.slice(1, -1)})$).+$`);   // .+ : l'URI vuoto delle texture interne al GLB non deve combaciare (toktx prova URI e nome)
await doc.transform(toktx({ mode: Mode.UASTC, pattern: uastcRe, level: 2, zstd: 18, jobs: 2 }));
await doc.transform(toktx({ mode: Mode.ETC1S, pattern: ETC1S, quality: 128, jobs: 2 }));
const nonKtx = root.listTextures().filter((t) => t.getMimeType() !== 'image/ktx2').map((t) => t.getName());
if (nonKtx.length) throw new Error('texture non convertite: ' + nonKtx.join(', '));

// 3. Meshopt senza filtri (senza perdite) e scrittura
root.listExtensionsUsed().find((e) => e.extensionName === 'EXT_meshopt_compression')?.setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(OUT, doc);

// 4. Verifica: geometria identica alla v36
const [A, B] = [await io.read(IN), await io.read(OUT)];
const acc = (d) => { const out = []; for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  out.push([`${m.getName()}#idx`, p.getIndices()]);
  for (const s of p.listSemantics()) out.push([`${m.getName()}#${s}`, p.getAttribute(s)]);
  p.listTargets().forEach((t, i) => t.listSemantics().forEach((s) => out.push([`${m.getName()}#t${i}${s}`, t.getAttribute(s)]))); } return out; };
const a = acc(A), b = acc(B); let diversi = 0;
if (a.length !== b.length) throw new Error(`accessor: ${a.length} contro ${b.length}`);
a.forEach(([n, x], i) => { const y = b[i][1]; const xa = x?.getArray(), ya = y?.getArray();
  if (!xa !== !ya || (xa && (xa.length !== ya.length || x.getComponentType() !== y.getComponentType() || x.getNormalized() !== y.getNormalized() || xa.some((v, k) => v !== ya[k])))) { diversi++; console.log('DIVERSO', n); } });
const ossa = (d) => d.getRoot().listSkins().map((s) => s.listJoints().map((j) => j.getName()).join(',')).join('|');
const nomiMorph = (d) => d.getRoot().listMeshes().map((m) => (m.getExtras()?.targetNames || []).join(',')).join('|');
const tex = B.getRoot().listTextures();
const rep = { uscita: OUT, byte: fs.statSync(OUT).size, accessor: a.length, accessor_diversi: diversi, ossa_uguali: ossa(A) === ossa(B), morph_uguali: nomiMorph(A) === nomiMorph(B),
  materiali: [A.getRoot().listMaterials().length, B.getRoot().listMaterials().length], texture: tex.length,
  estensioni: B.getRoot().listExtensionsUsed().map((e) => e.extensionName),
  per_texture: tex.map((t) => ({ nome: t.getName(), byte: t.getImage().byteLength, modo: ETC1S.test(t.getName()) ? 'ETC1S' : 'UASTC' })) };
fs.writeFileSync(OUT.replace(/\.glb$/, '.json'), JSON.stringify(rep, null, 1));
console.log(JSON.stringify({ ...rep, per_texture: undefined }, null, 1));
if (diversi) process.exitCode = 1;
