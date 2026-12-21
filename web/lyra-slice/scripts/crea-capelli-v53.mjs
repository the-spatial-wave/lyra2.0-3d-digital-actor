// L8 21/12 — capelli V5.3 = V5.2 con il tono «D deciso» scelto dall'utente (più arancio, come nel video di riferimento 1).
// Il colore V5.2 (PNG senza perdita, exports/glb/textures_v15_V5) viene moltiplicato in spazio LINEARE per #FFC8A4:
// è lo stesso calcolo che fa three.js con material.color = #FFC8A4 sopra la mappa (anteprima approvata nella Sala).
// 21/12 (2): l'utente vuole le PUNTE CHIARE come nella V5.2 → il tono è pieno su radici e lunghezze e si attenua verso le punte
// (s = posizione lungo il filo, 0 radice in alto nell'atlante, 1 punta in basso: pieno fino a s 0,55, nullo da s 0,85, raccordo smoothstep).
// Alfa, normali e ORM non cambiano (n e orm sono copie identiche della V5.2). La V5.2 resta intatta come archivio.
// Uso (da web/lyra-slice): node scripts/crea-capelli-v53.mjs
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const WS = path.resolve('..', '..');
const SRC = path.join(WS, 'exports', 'glb', 'textures_v15_V5');
const PUB = path.join('public', 'v5');
const TINT = 'FFC8A4';

const s2l = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const l2s = (x) => { x = Math.min(1, Math.max(0, x)); return x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055; };
const tint = [0, 2, 4].map((i) => s2l(parseInt(TINT.slice(i, i + 2), 16) / 255));

const { data, info } = await sharp(path.join(SRC, 'capelli_v52_d.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
if (info.channels !== 4) throw new Error('attesi 4 canali, trovati ' + info.channels);
const S0 = 0.55, S1 = 0.85;
const peso = (s) => { const x = Math.min(1, Math.max(0, (s - S0) / (S1 - S0))); return 1 - x * x * (3 - 2 * x); };   // 1 = tono pieno, 0 = come V5.2
const LIN = Float64Array.from({ length: 256 }, (_, v) => s2l(v / 255));
const out = Buffer.from(data), W = info.width, H = info.height;
let n = 0; const m0 = [0, 0, 0], m1 = [0, 0, 0], tip = [[0, 0, 0, 0], [0, 0, 0, 0]];
for (let y = 0; y < H; y++) {
  const w = peso(y / (H - 1)), f = tint.map((t) => 1 - w * (1 - t));
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = data[i + 3] / 255;
    for (let c = 0; c < 3; c++) { out[i + c] = Math.round(l2s(LIN[data[i + c]] * f[c]) * 255); m0[c] += data[i + c] * a; m1[c] += out[i + c] * a; }
    n += a;
    if (y / (H - 1) > 0.9) for (let c = 0; c < 3; c++) { tip[0][c] += data[i + c] * a; tip[1][c] += out[i + c] * a; }
    if (y / (H - 1) > 0.9) { tip[0][3] += a; tip[1][3] += a; }
  }
}
const raw = { raw: { width: info.width, height: info.height, channels: 4 } };
await sharp(out, raw).png({ compressionLevel: 9 }).toFile(path.join(SRC, 'capelli_v53_d.png'));
await sharp(out, raw).webp({ quality: 95, alphaQuality: 100 }).toFile(path.join(PUB, 'capelli_v53_d.webp'));
for (const k of ['n', 'orm']) fs.copyFileSync(path.join(PUB, `capelli_v52_${k}.webp`), path.join(PUB, `capelli_v53_${k}.webp`));

const hex = (m, k = n) => m.slice(0, 3).map((v) => Math.round(v / k).toString(16).padStart(2, '0')).join('').toUpperCase();
console.log(JSON.stringify({ tinta: '#' + TINT, punte: { pieno_fino_a: S0, nullo_da: S1 }, dimensioni: [W, H], colore_medio_pesato_alfa: { v52: hex(m0), v53: hex(m1) },
  ultimo_10pc_punte: { v52: hex(tip[0], tip[0][3]), v53: hex(tip[1], tip[1][3]) },
  file: ['exports/glb/textures_v15_V5/capelli_v53_d.png', 'public/v5/capelli_v53_d.webp', 'public/v5/capelli_v53_n.webp (= v52)', 'public/v5/capelli_v53_orm.webp (= v52)'] }, null, 1));
