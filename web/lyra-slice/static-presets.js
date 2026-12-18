// 18/12 — build per il sito online (Vercel). In sviluppo i preset dell'Expression Editor e dell'Hair Editor arrivano dal
// server del PC (/__preset?name=…, /__hairpreset?name=…, vedi diag-save.js). Nella build li copio come file statici:
//   dist/presets/expr/<nome>.json · dist/presets/hair/<nome>.json · _elenco.json (lista dei nomi, come la GET senza nome)
// e vercel.json riscrive /__preset?name=X → /presets/expr/X.json. Il salvataggio (POST) online non esiste: solo lettura.
// Tolgo anche dalla build i GLB storici che il sito non usa (restano sul PC e nei link d'archivio del server locale).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = [['expr', path.resolve(HERE, '../../reports/lyra2/expr_presets')], ['hair', path.resolve(HERE, '../../reports/lyra2/hair_presets')]];
export const SITE_GLB = ['lyra2_quest3_v36_L8_signature.glb', 'lyra2_quest3_v32_L4_scarpe_asse.glb', 'lyra2_anim_idle_mixamo_v01.glb'];

export default function staticPresets() {
  let outDir = 'dist';
  return {
    name: 'lyra-static-presets', apply: 'build',
    configResolved(c) { outDir = path.resolve(c.root, c.build.outDir); },
    closeBundle() {
      for (const [kind, dir] of SRC) {
        const dst = path.join(outDir, 'presets', kind); fs.mkdirSync(dst, { recursive: true });
        const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
        for (const f of names) fs.copyFileSync(path.join(dir, f), path.join(dst, f));
        fs.writeFileSync(path.join(dst, '_elenco.json'), JSON.stringify({ names: names.map((f) => f.slice(0, -5)) }));
      }
      for (const f of fs.readdirSync(outDir)) if (f.endsWith('.glb') && !SITE_GLB.includes(f)) fs.rmSync(path.join(outDir, f));
      // 18/12: nel sito online la home (/) è la pagina delle riprese v36; il vecchio viewer v32 resta su /viewer-v32.
      // Solo nella build: in sviluppo index.html resta il viewer ufficiale e test-v33.html la pagina di prova.
      fs.renameSync(path.join(outDir, 'index.html'), path.join(outDir, 'viewer-v32.html'));
      fs.copyFileSync(path.join(outDir, 'test-v33.html'), path.join(outDir, 'index.html'));
    },
  };
}
