// L8 Scheda di produzione (P1, 18/12): compilazione e salvataggio delle riprese su disco (solo server del PC).
//   GET  /__scheda                 → { schede: [id…], riprese: [nome…] }
//   GET  /__scheda?id=<id>         → la scheda public/scene/schede/<id>.scheda.json
//   POST /__scheda {scheda, salva} → compila con la voce già generata e scrive public/scene/<id>_scheda_prova.json
//                                    (prova, riscritta a ogni Compila) oppure, con salva, <id>_scheda_v<N>.json:
//                                    N = primo numero libero, MAI sovrascritto. La ripresa contiene la scheda usata.
// Le riprese sono file normali di public/scene: si riaprono con ?scene=<nome> anche dopo il riavvio dei server.
// La voce NON si genera qui (docs/scripts/L8_SP_sara_scheda.py): spostare un gesto non cambia il WAV.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compila } from './src/l8-scheda.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DIRS = { scene: path.join(HERE, 'public/scene'), schede: path.join(HERE, 'public/scene/schede'), voce: path.join(HERE, 'public/l7a/scene') };
const safe = (n) => String(n || '').replace(/[^\w\-]/g, '_').slice(0, 60);
const readJ = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

export function elenco() {
  const schede = fs.existsSync(DIRS.schede) ? fs.readdirSync(DIRS.schede).filter((f) => f.endsWith('.scheda.json')).map((f) => f.slice(0, -12)) : [];
  const riprese = fs.readdirSync(DIRS.scene).filter((f) => /_scheda_v\d+\.json$/.test(f)).map((f) => f.slice(0, -5))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return { schede, riprese };
}

/** Compila la scheda e scrive la ripresa. Errore leggibile se la voce non è stata generata. */
export function compilaESalva(scheda, { salva = false } = {}) {
  const id = safe(scheda?.id); if (!id) throw new Error('scheda senza id');
  const clip = String(scheda.voce?.clip || ''); if (!clip.startsWith('scene:')) throw new Error('voce.clip deve essere "scene:<nome>"');
  const tlf = path.join(DIRS.voce, safe(clip.slice(6)) + '.timeline.json');
  if (!fs.existsSync(tlf)) throw new Error(`voce non ancora generata: manca public/l7a/scene/${path.basename(tlf)} → tools/venv_tts/Scripts/python.exe -I docs/scripts/L8_SP_sara_scheda.py web/lyra-slice/public/scene/schede/${id}.scheda.json`);
  const moduli = readJ(path.join(DIRS.scene, 'gesti_moduli_v36b.json'));
  const { scena, avvisi, agganci } = compila(scheda, readJ(tlf), moduli);
  let nome = `${id}_scheda_prova`;
  if (salva) { let n = 1; while (fs.existsSync(path.join(DIRS.scene, `${id}_scheda_v${n}.json`))) n++; nome = `${id}_scheda_v${n}`; }
  scena.nome = `${scena.nome} · ${salva ? nome.split('_').pop() : 'prova'}`;
  scena.compilazione.salvata = new Date().toISOString();
  fs.writeFileSync(path.join(DIRS.scene, nome + '.json'), JSON.stringify(scena, null, 1));
  return { nome, avvisi, agganci, durata: scena.durata };
}

export default function schedaSave() {
  return { name: 'lyra-scheda-save', configureServer(server) {
    server.middlewares.use('/__scheda', (req, res) => {
      const send = (o, c = 200) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      const u = new URL(req.url, 'http://x');
      if (req.method === 'GET') {
        const id = u.searchParams.get('id');
        if (!id) return send(elenco());
        const f = path.join(DIRS.schede, safe(id) + '.scheda.json'); return fs.existsSync(f) ? send(readJ(f)) : send({ errore: 'scheda non trovata' }, 404);
      }
      if (req.method !== 'POST') return send({}, 405);
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => {
        try { const j = JSON.parse(body); send(compilaESalva(j.scheda, { salva: !!j.salva })); } catch (e) { send({ errore: String(e.message || e) }, 400); }
      });
    });
  } };
}
