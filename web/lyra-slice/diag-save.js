// L8 diagnosi FPS (04/12): il Quest invia i risultati con POST /__diag; il server di sviluppo li salva in
// reports/lyra2/diag/ (solo scrittura di JSON in quella cartella, nessun'altra funzione).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../reports/lyra2/diag');
// L8 Expression Editor (EE-1): preset in reports/lyra2/expr_presets/<nome>.json. Una versione precedente con lo stesso nome
// non si perde: viene spostata in expr_presets/_storico/<nome>_<data>.json prima di scrivere la nuova.
const PDIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../reports/lyra2/expr_presets');
const HDIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../reports/lyra2/hair_presets');
const VDIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../reports/lyra2/video');
const safe = (n) => String(n || '').replace(/[^\w\-àèéìòù]/g, '_').slice(0, 80);
export default function diagSave() {
  return { name: 'lyra-diag-save', configureServer(server) {
    // preset dell'Expression Editor (/__preset) e del Hair Editor HE-1 (/__hairpreset → reports/lyra2/hair_presets/), stesso meccanismo
    for (const [route, dir, label] of [['/__preset', PDIR, 'expr_presets'], ['/__hairpreset', HDIR, 'hair_presets']]) server.middlewares.use(route, (req, res) => {
      const u = new URL(req.url, 'http://x'), send = (o, c = 200) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      if (req.method === 'GET') {
        fs.mkdirSync(dir, { recursive: true });
        const n = u.searchParams.get('name');
        if (!n) return send({ names: fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) });
        const f = path.join(dir, safe(n) + '.json'); return fs.existsSync(f) ? send(JSON.parse(fs.readFileSync(f, 'utf8'))) : send({}, 404);
      }
      if (req.method !== 'POST') return send({}, 405);
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => {
        try {
          const j = JSON.parse(body), n = safe(j.name); if (!n) return send({}, 400);
          fs.mkdirSync(path.join(dir, '_storico'), { recursive: true });
          const f = path.join(dir, n + '.json');
          if (fs.existsSync(f)) fs.renameSync(f, path.join(dir, '_storico', `${n}_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json`));
          fs.writeFileSync(f, JSON.stringify(j, null, 2)); send({ file: label + '/' + n + '.json' });
        } catch { send({}, 400); }
      });
    });
    // L8 (12/12): video della pagina di prova (pulsante Esporta video) in reports/lyra2/video/<nome>.mp4|webm.
    // Corpo binario; nome ripulito; mai sovrascrivere (suffisso _2, _3...); massimo 300 MB.
    server.middlewares.use('/__video', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
      const u = new URL(req.url, 'http://x'), ext = u.searchParams.get('ext') === 'webm' ? 'webm' : 'mp4', base = safe(u.searchParams.get('name') || 'video');
      const chunks = []; let n = 0;
      req.on('data', (c) => { n += c.length; if (n > 3e8) req.destroy(); else chunks.push(c); });
      req.on('end', () => {
        try {
          fs.mkdirSync(VDIR, { recursive: true }); let f = base + '.' + ext, i = 2;
          while (fs.existsSync(path.join(VDIR, f))) f = `${base}_${i++}.${ext}`;
          fs.writeFileSync(path.join(VDIR, f), Buffer.concat(chunks));
          res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ file: 'reports/lyra2/video/' + f, bytes: n }));
        } catch { res.statusCode = 500; res.end('{}'); }
      });
    });
    server.middlewares.use('/__diag', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
      req.on('end', () => {
        try {
          const j = JSON.parse(body); fs.mkdirSync(DIR, { recursive: true });
          const f = `L8_diag_fps_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json`;
          fs.writeFileSync(path.join(DIR, f), JSON.stringify(j, null, 2));
          res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ file: f }));
        } catch { res.statusCode = 400; res.end('{}'); }
      });
    });
  } };
}
