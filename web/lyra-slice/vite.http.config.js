import { defineConfig } from 'vite';
import diagSave from './diag-save.js';
// Solo per l'anteprima sul PC (localhost è un contesto sicuro anche in HTTP).
// L7 C0/C1: stesso proxy di vite.config.js verso i servizi locali "Sara dal vivo" (5180) e ascolto (5181).
export default defineConfig({ plugins: [diagSave()], server: { host: 'localhost', port: 5174, strictPort: true,
  proxy: { '/tts': 'http://127.0.0.1:5180', '/l7a/live': 'http://127.0.0.1:5180', '/stt': 'http://127.0.0.1:5181' } } });
