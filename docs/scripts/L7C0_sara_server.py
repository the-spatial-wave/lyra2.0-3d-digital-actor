"""L7 C0 — Servizio locale "Sara dal vivo": testo italiano → audio Kokoro if_sara + timeline dei fonemi.

Uso (venv esistente, nessuna dipendenza nuova):
    tools/venv_tts/Scripts/python.exe -I docs/scripts/L7C0_sara_server.py [--port 5180]
Fermare: Ctrl+C nella finestra, oppure chiudere il processo (vedi report C0).

Sicurezza:
  - ascolta SOLO su 127.0.0.1: dalla rete (Quest) ci si arriva attraverso il proxy HTTPS del server di sviluppo Vite
    (stessa origine della pagina → nessun mixed content, nessun secondo certificato);
  - testo massimo MAX_CHARS caratteri; una sola sintesi alla volta (richiesta sovrapposta → 409 "busy");
  - nessun file scritto: gli ultimi KEEP risultati restano in memoria e poi vengono scartati.

Rotte:
  GET  /tts/health                         stato, tempi di caricamento e riscaldamento
  POST /tts/speak   {"text": "..."}        sintesi → {id, tempi, qualità dei tempi}
  GET  /l7a/live/<id>.wav                  audio (WAV PCM 16 bit, 24 kHz, mono)
  GET  /l7a/live/<id>.timeline.json        timeline (stesso schema dei file sara_ts: phonemes [{t,d,ph}], words [{t,w}])
I due ultimi percorsi coincidono con quelli che `loadClip('live:<id>')` di src/lipsync-it.js già richiede.

Tempi dei fonemi (distinti in `timing`):
  - "engine": durate prodotte dal modello Kokoro timestamped (uscita `durations`);
  - "reconstructed": accenti fusi nel fonema successivo, ː nel precedente, spazi/punteggiatura = pausa (norm_events);
  - "measured": correzioni MISURATE SU QUESTO AUDIO (mai costanti copiate dalle frasi it01/it02):
      (1) fonema prima di una pausa troncato alla fine reale della voce;
      (2) spostamento globale che massimizza le vocali dentro la voce; si riporta l'intero intervallo di spostamenti
          equivalenti: se è ampio la stima è "poco determinata" e viene dichiarata come tale.
"""
import json, os, sys, time, io, wave, re, uuid, threading, unicodedata
from collections import OrderedDict
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from L7A_tts_piper_kokoro import MODELS, norm_events, words_from   # noqa: E402  (solo funzioni, nessun effetto)
from L7A_timing_quality import metrics                               # noqa: E402

MAX_CHARS = 300
KEEP = 6
SHIFTS_MS = range(0, 151, 10)
# fonemi riconosciuti dall'adattatore della pagina (copia di IPA in src/lipsync-it.js, solo per la diagnostica)
IPA_KNOWN = set('p b m f v ɱ t d l n ŋ k g ɡ tʃ dʒ ʃ ʒ ɲ ʎ s z ts dz r ɾ a e ɛ ə i j o ɔ u w ʊ'.split())
SILENT_OK = {'', 'ʲ', '-', '̃'}

sys.stdout.reconfigure(encoding='utf-8')
STATE = {'ready': False, 'loadSec': None, 'warmSec': None, 'served': 0, 'busy': False, 'last': None}
CACHE = OrderedDict()
LOCK = threading.Lock()
K = VOICE = None
K_BASIC = None      # sessione di riserva (ottimizzazione ONNX "basic"), caricata solo al primo bisogno


def _basic_session():
    """Il modello fp16 dà audio NaN su alcune frasi (es. «Ciao Lyra, come stai oggi?»), in modo diverso secondo
    l'ottimizzazione del grafo ONNX: con "all" (predefinita) e con "basic" falliscono frasi DIVERSE (verificato su 16
    frasi, 03/12). Si usa "basic" solo come secondo tentativo: il percorso normale resta identico a C0."""
    global K_BASIC
    if K_BASIC is None:
        import onnxruntime as ort
        from kokoro_onnx import Kokoro
        so = ort.SessionOptions(); so.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
        sess = ort.InferenceSession(os.path.join(MODELS, 'kokoro_ts', 'model_fp16.onnx'), so, providers=['CPUExecutionProvider'])
        K_BASIC = Kokoro.from_session(sess, os.path.join(MODELS, 'kokoro', 'voices-v1.0.bin'))
        K_BASIC.has_timings = True
        log('sessione di riserva "basic" caricata')
    return K_BASIC


def create_timed_safe(text):
    """Sintesi con il modello predefinito; se l'audio è NaN (o la libreria fallisce per audio vuoto), secondo tentativo."""
    for name, get in (('all', lambda: K), ('basic', _basic_session)):
        try:
            y, sr, tim = get().create_timed(text, voice=VOICE, lang='it')
            y = np.asarray(y, np.float32)
            if len(y) and not np.isnan(y).any():
                return y, sr, tim, name
        except ValueError:
            pass
    raise ValueError('il modello non riesce a sintetizzare questa frase (audio non valido): prova a riformularla')


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


def load():
    global K, VOICE
    t = time.perf_counter()
    from kokoro_onnx import Kokoro
    K = Kokoro(os.path.join(MODELS, 'kokoro_ts', 'model_fp16.onnx'), os.path.join(MODELS, 'kokoro', 'voices-v1.0.bin'))
    K.has_timings = True                                  # vedi L7A_tts_piper_kokoro.kokoro_ts(): libreria non modificata
    VOICE = np.fromfile(os.path.join(MODELS, 'kokoro_ts', 'if_sara.bin'), dtype=np.float32).reshape(-1, 1, 256)
    STATE['loadSec'] = round(time.perf_counter() - t, 2)
    t = time.perf_counter()
    K.create_timed('Ciao, sono pronta.', voice=VOICE, lang='it')   # riscaldamento: la prima sintesi è ~5 volte più lenta
    STATE['warmSec'] = round(time.perf_counter() - t, 2)
    STATE['ready'] = True
    log(f'modello caricato in {STATE["loadSec"]} s, riscaldamento {STATE["warmSec"]} s')


def voiced_arr(y, sr):
    """Come L7A_timing_quality.voiced(), ma sull'audio in memoria (stessa soglia: 3 % del massimo RMS a 10 ms)."""
    a = np.clip(y, -1, 1) * 32767
    hop = sr // 100
    r = [float(np.sqrt(np.mean(a[i:i + hop] ** 2))) for i in range(0, len(a) - hop, hop)]
    if not r:
        return []
    thr = max(r) * 0.03
    return [x > thr for x in r]


def measure_fix(ev, v):
    """Correzioni misurate su questo audio. Ritorna (eventi corretti, info)."""
    ev = [dict(e) for e in ev]
    cut = 0
    for k in range(len(ev) - 1):                         # (1) troncamento del fonema prima di una pausa
        e, n = ev[k], ev[k + 1]
        if e['ph'] and not n['ph']:
            t, end = e['t'], e['t'] + e['d']
            f = int(t * 100)
            while f < len(v) and f < end * 100 and v[f]:
                f += 1
            off = max(t + 0.04, f / 100)
            if off < end - 0.03:
                e['d'] = round(off - t, 4); n['d'] = round(n['d'] + (end - off), 4); n['t'] = round(off, 4); cut += 1
    scores = {sh: metrics([{**e, 't': max(0, e['t'] - sh / 1000)} for e in ev], v)[0] for sh in SHIFTS_MS}   # (2)
    best = max(scores.values())
    ties = [sh for sh, s in scores.items() if s >= best - 1e-9]
    lo, hi = min(ties), max(ties)
    sh = (lo + hi) // 2 // 10 * 10 if hi - lo > 20 else lo   # intervallo ampio: centro dell'intervallo, dichiarato
    for e in ev:
        e['t'] = round(max(0.0, e['t'] - sh / 1000), 4)
    return ev, {'truncatedBeforePause': cut, 'shiftMs': -sh, 'shiftRangeMs': [-hi, -lo],
                'underdetermined': hi - lo > 20, 'vowelsInVoiceBest': round(best, 3)}


def synth(text):
    t0 = time.perf_counter()
    y, sr, tim, session = create_timed_safe(text)
    t_syn = time.perf_counter() - t0
    if not len(y) or not tim:
        raise ValueError('nessun suono generato per questo testo')
    raw = [(x.phoneme, x.start, x.end - x.start) for x in tim]
    ev_engine = norm_events(raw)                          # motore + ricostruzione (accenti, ː, pause)
    v = voiced_arr(y, sr)
    q_engine = metrics(ev_engine, v)
    ev, fix = measure_fix(ev_engine, v)
    q_fix = metrics(ev, v)
    unmapped = sorted({e['ph'] for e in ev if e['ph'] not in IPA_KNOWN and e['ph'] not in SILENT_OK
                       and not all(c in IPA_KNOWN for c in e['ph'])})
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    words = words_from(ev, text)
    timing = {
        'engine': 'Kokoro timestamped fp16, uscita durations (tempi del modello)',
        'reconstructed': 'accenti fusi nel fonema successivo, ː nel precedente, spazi e punteggiatura = pausa',
        'measured': fix,
        'quality': {
            'engine': {'vowelsInVoice': round(q_engine[0], 3), 'labialsNearVoice': round(q_engine[1], 3), 'resumeMs': q_engine[2]},
            'corrected': {'vowelsInVoice': round(q_fix[0], 3), 'labialsNearVoice': round(q_fix[1], 3), 'resumeMs': q_fix[2]},
        },
        'wordsMatched': bool(words), 'unmappedPhonemes': unmapped,
        'onnxSession': session,   # 'all' = come C0; 'basic' = secondo tentativo dopo audio NaN
    }
    src = ('engine:kokoro durations (onnx-community timestamped) + correzioni misurate su questo audio '
           f'(troncamento pre-pausa ×{fix["truncatedBeforePause"]}, spostamento {fix["shiftMs"]} ms'
           f'{", poco determinato: intervallo " + str(fix["shiftRangeMs"]) + " ms" if fix["underdetermined"] else ""})')
    tl = {'id': None, 'text': text, 'voice': 'Kokoro v1.0 if_sara (export timestamped fp16) · dal vivo',
          'sampleRate': sr, 'timing_source': src, 'timing': timing, 'phonemes': ev, 'words': words}
    return buf.getvalue(), tl, {'synthMs': round(t_syn * 1000), 'session': session, 'durationSec': round(len(y) / sr, 3),
                                'totalMs': round((time.perf_counter() - t0) * 1000), 'phonemes': len(ev)}


def clean_text(s):
    s = unicodedata.normalize('NFC', str(s or ''))
    s = ''.join(c for c in s if c == '\n' or unicodedata.category(c)[0] != 'C')
    s = re.sub(r'\s+', ' ', s).strip()
    if not s:
        raise ValueError('testo vuoto')
    if len(s) > MAX_CHARS:
        raise ValueError(f'testo troppo lungo ({len(s)} caratteri, massimo {MAX_CHARS})')
    if not re.search(r'[A-Za-zÀ-ÿ0-9]', s):
        raise ValueError('il testo non contiene parole da pronunciare')
    return s


class H(BaseHTTPRequestHandler):
    server_version = 'LyraSaraC0/1'

    def log_message(self, fmt, *a):  # registro compatto
        pass

    def send(self, code, body, ctype='application/json; charset=utf-8'):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        p = self.path.split('?')[0]
        if p == '/tts/health':
            return self.send(200, {**STATE, 'maxChars': MAX_CHARS, 'keep': KEEP, 'cached': len(CACHE), 'pid': os.getpid()})
        m = re.fullmatch(r'/l7a/live/([0-9a-f]{12})\.(wav|timeline\.json)', p)
        if m and m.group(1) in CACHE:
            wav, tl = CACHE[m.group(1)]
            if m.group(2) == 'wav':
                return self.send(200, wav, 'audio/wav')
            return self.send(200, tl)
        return self.send(404, {'error': 'non trovato'})

    def do_POST(self):
        if self.path.split('?')[0] != '/tts/speak':
            return self.send(404, {'error': 'non trovato'})
        if not STATE['ready']:
            return self.send(503, {'error': 'modello non ancora pronto'})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if n > 8192:
                return self.send(413, {'error': 'richiesta troppo grande'})
            text = clean_text(json.loads(self.rfile.read(n) or b'{}').get('text'))
        except ValueError as e:
            return self.send(400, {'error': str(e)})
        except Exception:
            return self.send(400, {'error': 'richiesta non valida'})
        if not LOCK.acquire(blocking=False):
            return self.send(409, {'error': 'busy', 'message': 'sintesi già in corso'})
        try:
            STATE['busy'] = True
            wav, tl, t = synth(text)
            cid = uuid.uuid4().hex[:12]
            tl['id'] = cid
            CACHE[cid] = (wav, tl)
            while len(CACHE) > KEEP:
                CACHE.popitem(last=False)
            STATE['served'] += 1
            STATE['last'] = {'id': cid, **t, 'chars': len(text)}
            log(f'{cid} {len(text)} car → audio {t["durationSec"]} s, sintesi {t["synthMs"]} ms, '
                f'spostamento {tl["timing"]["measured"]["shiftMs"]} ms {tl["timing"]["measured"]["shiftRangeMs"]}')
            return self.send(200, {'id': cid, 'text': text, **t, 'timing': tl['timing'], 'timing_source': tl['timing_source']})
        except ValueError as e:
            return self.send(422, {'error': str(e)})
        except Exception as e:  # noqa: BLE001
            log('errore', repr(e))
            return self.send(500, {'error': 'errore di sintesi', 'detail': repr(e)[:200]})
        finally:
            STATE['busy'] = False
            LOCK.release()


if __name__ == '__main__':
    port = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 5180
    load()
    srv = ThreadingHTTPServer(('127.0.0.1', port), H)
    srv.daemon_threads = True
    log(f'Sara C0 in ascolto su http://127.0.0.1:{port} (solo questo PC; dalla rete passa dal proxy HTTPS di Vite)')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close(); log('servizio fermato')
