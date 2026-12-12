import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import diagSave from './diag-save.js';

// HTTPS (certificato autofirmato) + host 0.0.0.0: necessario per WebXR sul Quest 3 via Wi-Fi.
export default defineConfig({
  plugins: [basicSsl(), diagSave()],
  server: {
    host: true, port: 5173, strictPort: true,
    // L7 C0 (sperimentale): servizio locale "Sara dal vivo" (docs/scripts/L7C0_sara_server.py) in ascolto SOLO su
    // 127.0.0.1:5180. Il Quest lo raggiunge attraverso questo server HTTPS: stessa origine, nessun mixed content.
    // L7 C1: servizio di ascolto (docs/scripts/L7C1_stt_server.py) SOLO su 127.0.0.1:5181, stesso principio.
    proxy: { '/tts': 'http://127.0.0.1:5180', '/l7a/live': 'http://127.0.0.1:5180', '/stt': 'http://127.0.0.1:5181' },
  },
  // versione compilata (un solo pacchetto JS): molto più veloce da caricare sul Quest
  preview: { host: true, port: 5175, strictPort: true },
});
