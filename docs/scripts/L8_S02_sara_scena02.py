"""L8 SCENA 02 — audio + timeline di Sara per il copione approvato (05/12/2026).

Riusa SENZA modifiche la sintesi del servizio "Sara dal vivo" (L7C0_sara_server.synth: Kokoro timestamped fp16,
tempi del motore + correzioni misurate su questo audio). Il server NON viene avviato: si importano solo le funzioni.
Uscita: web/lyra-slice/public/l7a/scene/scena02.wav + scena02.timeline.json  → nella pagina: loadClip('scene:scena02').

Uso: tools/venv_tts/Scripts/python.exe -I docs/scripts/L8_S02_sara_scena02.py
"""
import io, json, os, sys, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import L7C0_sara_server as S   # noqa: E402  (il server parte solo con __main__)

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'web', 'lyra-slice', 'public', 'l7a', 'scene')
# Copione approvato (apostrofo tipografico normalizzato per la sintesi; parole e nome invariati)
COPIONE = ('Ciao… sono Lyra. Sono un’attrice digitale. Mi piacciono le scene in cui basta uno sguardo '
           'per cambiare il senso di una frase. Facciamo una prova?')
TESTO = COPIONE.replace('’', "'")

# Lettura in un solo blocco (prima prova, 05/12): «Ciao… sono» senza pausa (0,29 s). Si sintetizza quindi per
# battute, con le pause della regia inserite tra un pezzo e l'altro (silenzio digitale, durata esatta e dichiarata).
# (testo del pezzo, pausa DOPO il pezzo in s): ogni pezzo di Kokoro ha già ~0,25–0,35 s di coda muta; silenzi reali
# misurati (RMS 3 %): Ciao→sono 0,56 · Lyra→Sono 0,57 · digitale→Mi 0,63 · frase→Facciamo 0,75 s
BATTUTE = [
    ('Ciao…', 0.22),
    ('sono Lyra.', 0.14),
    ("Sono un'attrice digitale.", 0.21),
    ('Mi piacciono le scene in cui basta uno sguardo per cambiare il senso di una frase.', 0.38),
    ('Facciamo una prova?', 0.0),
]


def pcm(wav_bytes):
    with wave.open(io.BytesIO(wav_bytes), 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), '<i2'), w.getframerate()


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    S.load()
    parts, ph, words, info, t0, sr = [], [], [], [], 0.0, 24000
    for text, pause in BATTUTE:
        wav, tl, inf = S.synth(S.clean_text(text))
        y, sr = pcm(wav)
        for e in tl['phonemes']:
            ph.append({'t': round(e['t'] + t0, 4), 'd': e['d'], 'ph': '' if e['ph'] in ('…', '.', '?') else e['ph']})
        words += [{'t': round(w['t'] + t0, 4), 'w': w['w']} for w in tl['words']]
        dur = len(y) / sr
        info.append({'testo': text, 'inizio': round(t0, 3), 'durata': round(dur, 3), 'pausa_dopo': pause,
                     'sessione': inf['session'], 'misure': tl['timing']['measured'], 'non_mappati': tl['timing']['unmappedPhonemes']})
        if pause:
            ph.append({'t': round(t0 + dur, 4), 'd': pause, 'ph': ''})
        parts += [y, np.zeros(int(round(pause * sr)), '<i2')]
        t0 += dur + pause
    y = np.concatenate(parts)
    with wave.open(os.path.join(OUT, 'scena02.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
    tl = {'id': 'scena02', 'text': ' '.join(b for b, _ in BATTUTE), 'copione': COPIONE,
          'voice': 'Kokoro v1.0 if_sara (export timestamped fp16)', 'sampleRate': sr,
          'timing_source': 'engine:kokoro durations per battuta + correzioni misurate (L7C0 synth) + pause di regia inserite',
          'battute': info, 'phonemes': ph, 'words': words,
          'phonemes_espeak': S.K.tokenizer.phonemize(TESTO, lang='it')}
    with open(os.path.join(OUT, 'scena02.timeline.json'), 'w', encoding='utf-8') as f:
        json.dump(tl, f, ensure_ascii=False, indent=1)
    print('durata totale', round(len(y) / sr, 3))
    for b in info:
        print(json.dumps(b, ensure_ascii=False))
    for w in words:
        print(f"{w['t']:7.3f}  {w['w']}")
