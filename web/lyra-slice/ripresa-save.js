// L8 (19/12 sera): riprese con le chiavi del volto (Sala di ripresa, solo server di sviluppo del PC).
//   GET  /__ripresa                 → { riprese: [{ nome, base, chiavi }] }   (scene di public/scene salvate da qui)
//   POST /__ripresa {base, chiavi}  → scrive public/scene/<radice>_v<N>.json: COPIA del file <base>.json letto dal disco,
//                                     in cui cambia SOLO tracce.volto_chiavi (+ nome, riferimento, ripresa_volto).
//                                     N = primo numero libero dopo quello della base, MAI sovrascritto. La base non si tocca.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compilaESalva } from './scheda-save.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public/scene');
const safe = (n) => String(n || '').replace(/[^\w\-]/g, '_').slice(0, 80);
const num = (x, lo, hi) => { const v = +x; if (!Number.isFinite(v)) throw new Error('valore non numerico nelle chiavi'); return Math.min(hi, Math.max(lo, Math.round(v * 1e4) / 1e4)); };

/** Chiavi ripulite: solo i campi noti, numeri limitati, pesi con nomi di morph semplici. */
export function pulisci(chiavi, durata = 600) {
  if (!Array.isArray(chiavi) || chiavi.length > 200) throw new Error('chiavi non valide');
  return chiavi.map((c) => {
    const pesi = {};
    for (const [n, v] of Object.entries(c?.pesi || {})) { if (!/^\w{1,64}$/.test(n)) throw new Error('morph non valido: ' + n); const x = num(v, -1, 1); if (x) pesi[n] = x; }
    const k = { t: num(c.t, 0, durata), entrata: num(c.entrata ?? 0.2, 0, 10), tenuta: num(c.tenuta ?? 0.4, 0, 60), uscita: num(c.uscita ?? 0.5, 0, 10), k: num(c.k ?? 1, 0, 2), pesi };
    if (c.controlli && typeof c.controlli === 'object') k.controlli = JSON.parse(JSON.stringify(c.controlli));
    if (c.nota) k.nota = String(c.nota).slice(0, 300);
    return k;
  }).sort((a, b) => a.t - b.t);
}

/** Nome della nuova ripresa di una scena scritta a mano (primo numero libero): <scena>_vN → <scena>_v(N+1)…
 *  Le scene compilate da una scheda non passano da qui: si salvano come <id>_scheda_vN (numerazione delle schede). */
export function prossimoNome(b, esiste) {
  let radice, n;
  const m = b.match(/^(.*)_v(\d+)$/);
  if (m) { radice = m[1]; n = +m[2] + 1; } else { radice = b; n = 2; }
  while (esiste(`${radice}_v${n}`)) n++;
  return `${radice}_v${n}`;
}

export function salvaRipresa(base, chiavi) {
  const b = safe(base), fb = path.join(DIR, b + '.json');
  if (!b || !fs.existsSync(fb)) throw new Error('scena di partenza non trovata: ' + b);
  const src = JSON.parse(fs.readFileSync(fb, 'utf8')), out = JSON.parse(JSON.stringify(src));
  const ch = pulisci(chiavi, src.durata || 600);
  // 19/12 sera: scena compilata da una scheda → le chiavi entrano NELLA SCHEDA e la ripresa si ricompila e si salva come
  // <id>_scheda_vN, con il gesto della base (anche la prova con ±0,1 non salvati) e la firma della voce attuale.
  if (src.scheda) { const r = compilaESalva(src.scheda, { salva: true, chiavi: ch, firma: 'nuova', base: b }); return { nome: r.nome, chiavi: r.chiavi, base: b, avvisi: r.avvisi }; }
  out.tracce = out.tracce || {};
  if (ch.length) out.tracce.volto_chiavi = ch; else delete out.tracce.volto_chiavi;
  const nome = prossimoNome(b, (x) => fs.existsSync(path.join(DIR, x + '.json'))), n = +nome.match(/_v(\d+)$/)[1];
  out.nome = `${String(src.nome || b).split(' · PROVA')[0]} · v${n}: ${ch.length} chiavi del volto (Sala di ripresa, 19/12)`;
  out.riferimento = `copia di ${b}.json: cambia SOLO tracce.volto_chiavi (chiavi di microespressione sopra la recitazione di base). Corpo, testa, occhi, espressioni, voce e camera identici. ${b}.json intatto.`;
  out.ripresa_volto = { base: b, salvata: new Date().toISOString(), chiavi: ch.length };
  fs.writeFileSync(path.join(DIR, nome + '.json'), JSON.stringify(out, null, 1), { flag: 'wx' });   // wx: errore se esiste già
  return { nome, chiavi: ch.length, base: b };
}

export function elencoRiprese() {
  const r = [];
  for (const f of fs.readdirSync(DIR)) {
    if (!f.endsWith('.json') || f.endsWith('_scheda_prova.json')) continue;   // le prove non salvate non sono riprese
    try { const s = fs.readFileSync(path.join(DIR, f), 'utf8'); if (!s.includes('"ripresa_volto"')) continue;
      const j = JSON.parse(s); r.push({ nome: f.slice(0, -5), base: j.ripresa_volto.base, chiavi: j.tracce?.volto_chiavi?.length || 0, durata: j.durata, titolo: j.scheda ? String(j.nome || '').split(' · ')[0] : null }); } catch { /* file non leggibile */ }
  }
  return r.sort((a, b) => a.nome.localeCompare(b.nome, undefined, { numeric: true }));
}

export default function ripresaSave() {
  return { name: 'lyra-ripresa-save', configureServer(server) {
    server.middlewares.use('/__ripresa', (req, res) => {
      const send = (o, c = 200) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      if (req.method === 'GET') return send({ riprese: elencoRiprese() });
      if (req.method !== 'POST') return send({}, 405);
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => { try { const j = JSON.parse(body); send(salvaRipresa(j.base, j.chiavi)); } catch (e) { send({ errore: String(e.message || e) }, 400); } });
    });
  } };
}
