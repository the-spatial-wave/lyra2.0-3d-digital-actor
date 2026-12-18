// L8 Scheda di produzione (P1) — compilazione da riga di comando, senza browser.
//   node scripts/compila-scheda.mjs public/scene/schede/prova_propongo.scheda.json              → <id>_scheda_prova.json
//   node scripts/compila-scheda.mjs public/scene/schede/prova_propongo.scheda.json --aggancio 1=prova
//   node scripts/compila-scheda.mjs public/scene/schede/r2_presento.scheda.json --salva       → <id>_scheda_v<N>.json (mai sovrascritto)
//   node scripts/compila-scheda.mjs … --confronta scena02_r2_sig_presento_v6                 → differenze traccia per traccia
// --aggancio <battuta>=<parola>[#occorrenza] sposta il gesto di quella battuta senza toccare la voce.
import fs from 'node:fs';
import path from 'node:path';
import { compilaESalva, DIRS } from '../scheda-save.js';

const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const file = argv.find((a) => a.endsWith('.json'));
if (!file) { console.log('uso: node scripts/compila-scheda.mjs <scheda.json> [--aggancio N=parola] [--salva] [--confronta <scena>]'); process.exit(1); }
const scheda = JSON.parse(fs.readFileSync(file, 'utf8'));
for (let i = 0; i < argv.length; i++) if (argv[i] === '--aggancio') {
  const [n, w] = argv[i + 1].split('='), [parola, occ] = w.split('#'), b = scheda.battute[+n - 1];
  if (!b?.gesto) { console.error(`la battuta ${n} non ha un gesto`); process.exit(1); }
  b.parola = parola; b.occorrenza = occ ? +occ : 1;
}
let r;
try { r = compilaESalva(scheda, { salva: argv.includes('--salva') }); } catch (e) { console.error('❌ ' + e.message); process.exit(1); }
console.log(`✅ ${r.nome}.json · durata ${r.durata} s → ?scene=${r.nome}`);
for (const a of r.agganci) console.log(`   battuta ${a.battuta} · ${a.gesto} → «${a.parola}»: attacco ${a.attacco} · entrata ${a.entrata} · mano in posa ${a.arrivo} · rilascio ${a.rilascio} · fine ${a.fine}`);
for (const a of r.avvisi) console.log('   ' + a);

const ref = opt('--confronta');
if (ref) {
  const A = JSON.parse(fs.readFileSync(path.join(DIRS.scene, ref + '.json'), 'utf8')).tracce, B = JSON.parse(fs.readFileSync(path.join(DIRS.scene, r.nome + '.json'), 'utf8')).tracce;
  let diff = 0;
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k] || [], b = B[k] || [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const x = a[i] || {}, y = b[i] || {};
      const d = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((q) => q !== 'nota').filter((q) => {
        const vx = x[q] ?? (['oriz', 'vert', 'incl', 'annuisce', 'gira'].includes(q) ? 0 : undefined), vy = y[q] ?? (['oriz', 'vert', 'incl', 'annuisce', 'gira'].includes(q) ? 0 : undefined);   // nel lettore chiave assente = 0
        return typeof vx === 'number' && typeof vy === 'number' ? Math.abs(vx - vy) > 0.0051 : JSON.stringify(vx) !== JSON.stringify(vy);
      });
      if (d.length) { diff++; console.log(`   ≠ ${k}#${i}: ` + d.map((q) => `${q} ${JSON.stringify(x[q])} → ${JSON.stringify(y[q])}`).join(' · ')); }
    }
  }
  console.log(diff ? `❓ ${diff} azioni diverse da ${ref}` : `✅ identica a ${ref} su tutte le tracce (tempi entro 0,005 s, note escluse)`);
}
