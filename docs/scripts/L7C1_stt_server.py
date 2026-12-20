"""L7 C1 — Servizio locale di ascolto (STT): audio WAV dal microfono della pagina → testo italiano (faster-whisper, CPU INT8).

Uso (venv isolato, separato da quello di Sara):
    tools/venv_stt/Scripts/python.exe -I docs/scripts/L7C1_stt_server.py [--model base|small] [--port 5181]
Fermare: Ctrl+C nella finestra (vedi report C1).

Sicurezza e privacy:
  - ascolta SOLO su 127.0.0.1; dalla rete (Quest) si passa dal proxy HTTPS di Vite (/stt), stessa origine della pagina;
  - l'audio arriva SOLO quando l'utente tiene premuto il pulsante; resta in memoria il tempo della trascrizione e poi
    viene scartato: nessuna registrazione salvata, nessun registro del testo;
  - una sola trascrizione alla volta (richiesta sovrapposta → 409 "busy"); audio massimo MAX_SEC secondi.

Rotte:
  GET  /stt/health                    stato, modello, tempi di caricamento, memoria del processo
  POST /stt/transcribe[?prompt=0|1]   corpo audio/wav (PCM 16 bit) → {text, speech, sec, audioSec, ...}
       [&words=1]                     (20/12, copione da audio caricato) + parole con inizio/fine in secondi e segmenti;
                                      file fino a MAX_FILE_SEC. Senza words=1 tutto resta come prima (microfono, 30 s).

Nota di compatibilità (verificata il 03/12): faster-whisper 1.2.1 non funziona con `av` 19 installato come dipendenza
(`av.open(... metadata_errors=...)` non esiste più). Il servizio non usa `av`: decodifica il WAV con la libreria
standard e ricampiona a 16 kHz con numpy (load_wav16k).
"""
import ctypes, ctypes.wintypes as wt, io, json, os, sys, threading, time, wave
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MAX_SEC = 30
MAX_FILE_SEC = 120                 # audio caricato nel copione (words=1): WAV 16 kHz mono ≈ 3,8 MB
MAX_BYTES = 4 * 1024 * 1024
PROMPT = 'Lyra, WebXR, Quest, Blender, realtà estesa, XR Reset.'   # vocabolario del progetto (solo suggerimento)


def load_wav16k(data):
    """WAV PCM 16 bit (mono o stereo, qualsiasi frequenza) → float32 mono a 16 kHz.
    Ricampionamento: filtro passa-basso FIR (sinc finestrato, taglio a 7,6 kHz) + interpolazione lineare."""
    w = wave.open(io.BytesIO(data))
    if w.getsampwidth() != 2:
        raise ValueError('formato audio non supportato (serve PCM 16 bit)')
    sr, ch = w.getframerate(), w.getnchannels()
    y = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    if ch > 1:
        y = y.reshape(-1, ch).mean(1)
    if sr != 16000:
        if sr > 16000:
            fc = 7600 / sr; n = np.arange(-48, 49)
            h = 2 * fc * np.sinc(2 * fc * n) * np.hamming(len(n)); h /= h.sum()
            y = np.convolve(y, h, mode='same').astype(np.float32)
        t = np.arange(int(len(y) * 16000 / sr)) * (sr / 16000)
        y = np.interp(t, np.arange(len(y)), y).astype(np.float32)
    return y


class _PMC(ctypes.Structure):
    _fields_ = [('cb', wt.DWORD), ('PageFaultCount', wt.DWORD), ('PeakWorkingSetSize', ctypes.c_size_t), ('WorkingSetSize', ctypes.c_size_t),
                ('a', ctypes.c_size_t), ('b', ctypes.c_size_t), ('c', ctypes.c_size_t), ('d', ctypes.c_size_t),
                ('PagefileUsage', ctypes.c_size_t), ('PeakPagefileUsage', ctypes.c_size_t)]


def mem_mb():
    c = _PMC(); c.cb = ctypes.sizeof(_PMC)
    k32 = ctypes.windll.kernel32; k32.GetCurrentProcess.restype = wt.HANDLE
    ps = ctypes.windll.psapi; ps.GetProcessMemoryInfo.argtypes = [wt.HANDLE, ctypes.c_void_p, wt.DWORD]
    ps.GetProcessMemoryInfo(k32.GetCurrentProcess(), ctypes.byref(c), c.cb)
    return {'ws': round(c.WorkingSetSize / 2**20), 'peakWs': round(c.PeakWorkingSetSize / 2**20)}


STATE = {'ready': False, 'model': None, 'loadSec': None, 'warmSec': None, 'served': 0, 'busy': False}
LOCK = threading.Lock()
M = None


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


def load(name):
    global M
    from faster_whisper import WhisperModel
    t = time.perf_counter()
    M = WhisperModel(os.path.join(ROOT, 'tools', 'stt_models', f'faster-whisper-{name}'), device='cpu', compute_type='int8')
    STATE['loadSec'] = round(time.perf_counter() - t, 2)
    t = time.perf_counter()
    list(M.transcribe(np.zeros(16000, np.float32), language='it', vad_filter=False)[0])   # riscaldamento
    STATE['warmSec'] = round(time.perf_counter() - t, 2)
    STATE.update(ready=True, model=name)
    log(f'modello {name} caricato in {STATE["loadSec"]} s, riscaldamento {STATE["warmSec"]} s, memoria {mem_mb()}')


def transcribe(data, prompt, words=False):
    t0 = time.perf_counter()
    y = load_wav16k(data)
    dur = len(y) / 16000
    if dur < 0.2:
        raise ValueError('registrazione troppo breve')
    lim = MAX_FILE_SEC if words else MAX_SEC
    if dur > lim + 1:
        raise ValueError(f'registrazione troppo lunga (massimo {lim} s)')
    peak = float(np.abs(y).max()) if len(y) else 0.0
    rms = float(np.sqrt(np.mean(y ** 2))) if len(y) else 0.0
    segs, info = M.transcribe(y, language='it', beam_size=1, vad_filter=True, condition_on_previous_text=False,
                              initial_prompt=PROMPT if prompt else None, word_timestamps=words)
    segs = list(segs)
    text = ' '.join(s.text.strip() for s in segs).strip()
    speech = bool(segs) and bool(text)
    return {'text': text, 'speech': speech, 'sec': round(time.perf_counter() - t0, 3), 'audioSec': round(dur, 2),
            'voicedSec': round(getattr(info, 'duration_after_vad', dur) or 0, 2), 'peak': round(peak, 3), 'rms': round(rms, 4),
            'segments': len(segs), 'noSpeechProb': round(max((s.no_speech_prob for s in segs), default=1.0), 3),
            'model': STATE['model'], 'prompt': bool(prompt),
            **({'words': [{'w': w.word.strip(), 't0': round(w.start, 3), 't1': round(w.end, 3), 'p': round(w.probability, 3)}
                          for s in segs for w in (s.words or []) if w.word.strip()],
                'segs': [{'t0': round(s.start, 3), 't1': round(s.end, 3), 'text': s.text.strip()} for s in segs]} if words else {})}


class H(BaseHTTPRequestHandler):
    server_version = 'LyraSttC1/1'

    def log_message(self, fmt, *a):
        pass

    def send(self, code, body):
        b = json.dumps(body, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers(); self.wfile.write(b)

    def do_GET(self):
        if self.path.split('?')[0] == '/stt/health':
            return self.send(200, {**STATE, 'maxSec': MAX_SEC, 'mem': mem_mb(), 'pid': os.getpid()})
        return self.send(404, {'error': 'non trovato'})

    def do_POST(self):
        path, _, q = self.path.partition('?')
        if path != '/stt/transcribe':
            return self.send(404, {'error': 'non trovato'})
        if not STATE['ready']:
            return self.send(503, {'error': 'modello non ancora pronto'})
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 44 or n > MAX_BYTES:
            return self.send(413 if n > MAX_BYTES else 400, {'error': 'audio mancante o troppo grande'})
        data = self.rfile.read(n)
        if not LOCK.acquire(blocking=False):
            return self.send(409, {'error': 'busy', 'message': 'trascrizione già in corso'})
        try:
            STATE['busy'] = True
            r = transcribe(data, prompt='prompt=0' not in q, words='words=1' in q)
            STATE['served'] += 1
            log(f'{r["audioSec"]} s di audio → {r["sec"]} s, voce={r["speech"]}, {len(r["text"])} caratteri')   # il testo non si registra
            return self.send(200, r)
        except (ValueError, wave.Error, EOFError) as e:
            return self.send(400, {'error': str(e) or 'audio non valido'})
        except Exception as e:  # noqa: BLE001
            log('errore', repr(e)[:200])
            return self.send(500, {'error': 'errore di trascrizione'})
        finally:
            del data
            STATE['busy'] = False
            LOCK.release()


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    name = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else 'small'
    port = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 5181
    load(name)
    srv = ThreadingHTTPServer(('127.0.0.1', port), H)
    srv.daemon_threads = True
    log(f'Ascolto C1 ({name}) su http://127.0.0.1:{port} (solo questo PC; dalla rete passa dal proxy HTTPS di Vite)')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close(); log('servizio fermato')
