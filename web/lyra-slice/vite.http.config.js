import { defineConfig } from 'vite';
import diagSave from './diag-save.js';
import schedaSave from './scheda-save.js';   // L8 scheda di produzione (P1)
import ripresaSave from './ripresa-save.js';   // L8 19/12: riprese con le chiavi del volto (/__ripresa)
import glbSave from './glb-save.js';   // L8 20/12: GLB animato e parlato (/__glb)
// Solo per l'anteprima sul PC (localhost è un contesto sicuro anche in HTTP).
// L7 C0/C1: stesso proxy di vite.config.js verso i servizi locali "Sara dal vivo" (5180) e ascolto (5181).
export default defineConfig({ plugins: [diagSave(), schedaSave(), ripresaSave(), glbSave()], server: { host: 'localhost', port: 5174, strictPort: true,
  proxy: { '/tts': 'http://127.0.0.1:5180', '/l7a/live': 'http://127.0.0.1:5180', '/stt': 'http://127.0.0.1:5181' } } });
