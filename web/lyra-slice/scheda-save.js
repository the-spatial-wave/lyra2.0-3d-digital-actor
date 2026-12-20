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
import { compila, conVolto, firmaVoce, voceDir, voceNome } from './src/l8-scheda.js';
import { pulisci } from './ripresa-save.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DIRS = { scene: path.join(HERE, 'public/scene'), schede: path.join(HERE, 'public/scene/schede'), voce: path.join(HERE, 'public/l7a/scene'), importati: path.join(HERE, 'public/l7a/importati') };
const timelineDi = (clip) => path.join(voceDir(clip) === 'importati' ? DIRS.importati : DIRS.voce, safe(voceNome(clip)) + '.timeline.json');
const safe = (n) => String(n || '').replace(/[^\w\-]/g, '_').slice(0, 60);
const readJ = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

export function elenco() {
  const schede = fs.existsSync(DIRS.schede) ? fs.readdirSync(DIRS.schede).filter((f) => f.endsWith('.scheda.json')).map((f) => f.slice(0, -12)) : [];
  const riprese = fs.readdirSync(DIRS.scene).filter((f) => /_scheda_v\d+\.json$/.test(f)).map((f) => f.slice(0, -5))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return { schede, riprese };
}

/** Compila la scheda e scrive la ripresa. Errore leggibile se la voce non è stata generata.
 *  chiavi (19/12 sera): chiavi del volto da mettere nella scheda (quelle della scena aperta, anche non ancora salvate);
 *  firma: 'nuova' = le chiavi sono state appena posate/riviste sulla voce attuale (salvataggio dal Volto); un oggetto =
 *  impronta della voce su cui le chiavi sono state posate (dalla scena aperta: { firma } oppure { clip, inizio_parlato }
 *  se non hanno ancora un'impronta); assente = quella che la scheda aveva già. ripresa: {base} per l'elenco «Riprese con il volto ritoccato». */
export function compilaESalva(scheda, { salva = false, chiavi, firma, base } = {}) {
  scheda = JSON.parse(JSON.stringify(scheda));
  const id = safe(scheda?.id); if (!id) throw new Error('scheda senza id');
  const clip = String(scheda.voce?.clip || ''); if (!/^(scene|importati):/.test(clip)) throw new Error('voce.clip deve essere "scene:<nome>" o "importati:<nome>"');
  const tlf = timelineDi(clip);
  if (!fs.existsSync(tlf) && clip.startsWith('importati:')) throw new Error(`registrazione non trovata: manca public/l7a/importati/${path.basename(tlf)} → ricaricala da «+ Nuovo copione»`);
  if (!fs.existsSync(tlf)) throw new Error(`voce non ancora generata: manca public/l7a/scene/${path.basename(tlf)} → tools/venv_tts/Scripts/python.exe -I docs/scripts/L8_SP_sara_scheda.py web/lyra-slice/public/scene/schede/${id}.scheda.json`);
  const moduli = readJ(path.join(DIRS.scene, 'gesti_moduli_v36b.json'));
  const tl = readJ(tlf);
  if (chiavi !== undefined) {
    const ch = pulisci(chiavi);
    let f = scheda.volto?.firma;
    if (firma === 'nuova') f = firmaVoce(scheda, tl);
    else if (firma?.impronta) f = firma;
    else if (firma?.clip) {   // chiavi posate su una voce ancora senza impronta: si calcola su QUELLA voce, non sulla nuova
      const vf = timelineDi(String(firma.clip));
      f = fs.existsSync(vf) ? firmaVoce({ voce: { clip: firma.clip }, inizio_parlato: firma.inizio_parlato }, readJ(vf)) : { clip: firma.clip, impronta: 'sconosciuta' };
    }
    if (ch.length) scheda.volto = { chiavi: ch, firma: f || firmaVoce(scheda, tl) };
    else delete scheda.volto;
  }
  const { scena, avvisi, agganci } = compila(scheda, tl, moduli);
  avvisi.push(...conVolto(scena, tl)); scena.compilazione.avvisi = avvisi;
  let nome = `${id}_scheda_prova`;
  if (salva) { let n = 1; while (fs.existsSync(path.join(DIRS.scene, `${id}_scheda_v${n}.json`))) n++; nome = `${id}_scheda_v${n}`; }
  scena.nome = `${scena.nome} · ${salva ? nome.split('_').pop() : 'prova'}`;
  scena.compilazione.salvata = new Date().toISOString();
  const nk = scena.tracce.volto_chiavi?.length || 0;
  if (nk) scena.ripresa_volto = { base: base || scheda.id, salvata: scena.compilazione.salvata, chiavi: nk };
  fs.writeFileSync(path.join(DIRS.scene, nome + '.json'), JSON.stringify(scena, null, 1), salva ? { flag: 'wx' } : undefined);
  return { nome, avvisi, agganci, durata: scena.durata, chiavi: nk };
}

// 20/12 — Copione da una registrazione: «Apri in Produzione» del riquadro + Nuovo copione (solo server del PC).
//   POST /__copione-audio?base=<slug>  corpo audio/wav (RIFF PCM 16 bit mono, ≤ 32 MB) → { nome } = audio_<slug>_v<N>, primo
//                                      N libero tra registrazioni e schede, MAI sovrascritto: scrive public/l7a/importati/<nome>.wav
//   POST /__copione-audio/scheda {nome, timeline, scheda} → <nome>.timeline.json accanto al WAV + public/scene/schede/<nome>.scheda.json
// La registrazione dell'utente e il suo testo restano sul PC: public/l7a/importati/ e i file audio_* sono esclusi da Git.
const MAX_WAV = 32 * 1024 * 1024;   // 10 minuti a 24 kHz mono = 28,8 MB
function nomeLibero(base) {
  const b = 'audio_' + (safe(base).toLowerCase().replace(/^audio_/, '').slice(0, 40) || 'registrazione');
  let n = 1; while (fs.existsSync(path.join(DIRS.importati, `${b}_v${n}.wav`)) || fs.existsSync(path.join(DIRS.schede, `${b}_v${n}.scheda.json`))) n++;
  return `${b}_v${n}`;
}
function copioneAudio(req, res, send) {
  const u = new URL(req.url, 'http://x');
  const chunks = []; let size = 0, troppo = false;
  req.on('data', (c) => { size += c.length; if (size > MAX_WAV) { troppo = true; req.destroy(); } else chunks.push(c); });
  req.on('end', () => {
    if (troppo) return send({ errore: 'registrazione troppo grande (massimo 32 MB di WAV, 10 minuti)' }, 413);
    const body = Buffer.concat(chunks);
    try {
      if (u.pathname === '/' || u.pathname === '') {
        if (body.length < 44 || body.toString('ascii', 0, 4) !== 'RIFF' || body.toString('ascii', 8, 12) !== 'WAVE' || body.readUInt16LE(20) !== 1 || body.readUInt16LE(34) !== 16)
          return send({ errore: 'serve un WAV PCM 16 bit' }, 400);
        fs.mkdirSync(DIRS.importati, { recursive: true });
        const nome = nomeLibero(u.searchParams.get('base'));
        fs.writeFileSync(path.join(DIRS.importati, nome + '.wav'), body, { flag: 'wx' });
        return send({ nome });
      }
      if (u.pathname === '/scheda') {
        const j = JSON.parse(body.toString('utf8')), nome = safe(j.nome);
        if (!/^audio_\w+_v\d+$/.test(nome) || !fs.existsSync(path.join(DIRS.importati, nome + '.wav'))) return send({ errore: 'registrazione non trovata' }, 404);
        const tl = j.timeline, sc = j.scheda;
        if (!tl?.words?.length || !tl?.battute?.length || sc?.id !== nome || sc?.voce?.clip !== `importati:${nome}`) return send({ errore: 'timeline o scheda non valide' }, 400);
        fs.writeFileSync(path.join(DIRS.importati, nome + '.timeline.json'), JSON.stringify({ ...tl, id: nome, scheda: nome }, null, 1), { flag: 'wx' });
        fs.writeFileSync(path.join(DIRS.schede, nome + '.scheda.json'), JSON.stringify(sc, null, 1), { flag: 'wx' });
        return send({ nome });
      }
      send({}, 404);
    } catch (e) { send({ errore: e.code === 'EEXIST' ? 'file già esistente: non si sovrascrive' : String(e.message || e) }, 400); }
  });
}

export default function schedaSave() {
  return { name: 'lyra-scheda-save', configureServer(server) {
    server.middlewares.use('/__copione-audio', (req, res) => {
      const send = (o, c = 200) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      if (req.method !== 'POST') return send({}, 405);
      copioneAudio(req, res, send);
    });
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
        try { const j = JSON.parse(body); send(compilaESalva(j.scheda, { salva: !!j.salva, chiavi: j.chiavi, firma: j.firma, base: j.base })); } catch (e) { send({ errore: String(e.message || e) }, 400); }
      });
    });
  } };
}
