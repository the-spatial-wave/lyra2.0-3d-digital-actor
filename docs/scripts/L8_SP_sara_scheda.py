"""L8 Scheda di produzione (P1, 18/12/2026) — voce di Sara per le battute di una scheda.

Generalizza L8_S02_sara_scena02.py (stessa sintesi, nessuna modifica): legge una scheda
web/lyra-slice/public/scene/schede/<id>.scheda.json, sintetizza ogni battuta con L7C0_sara_server.synth (Kokoro
if_sara timestamped fp16, tempi del motore + correzioni misurate), inserisce le pause di regia (`pausa_dopo`) e scrive
    web/lyra-slice/public/l7a/scene/<nome>.wav + <nome>.timeline.json     (<nome> = voce.clip senza "scene:")
I file restano su disco: la scena si riapre anche dopo il riavvio del server di Sara o di Vite.

Il server di Sara NON viene avviato (si importano solo le funzioni) e NON serve che sia acceso.
Una voce esistente non viene mai sovrascritta: se il testo è lo stesso esce senza fare nulla; se è cambiato si ferma
(cambia voce.clip nella scheda, oppure --forza). Spostare un gesto su un'altra parola NON richiede di rigenerare la voce.

Uso (dalla radice del workspace):
    tools/venv_tts/Scripts/python.exe -I docs/scripts/L8_SP_sara_scheda.py web/lyra-slice/public/scene/schede/prova_propongo.scheda.json
"""
import io, json, os, sys, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'web', 'lyra-slice', 'public', 'l7a', 'scene')


def pcm(wav_bytes):
    with wave.open(io.BytesIO(wav_bytes), 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), '<i2'), w.getframerate()


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    forza = '--forza' in sys.argv
    if not args:
        print(__doc__); sys.exit(1)
    with open(args[0], encoding='utf-8') as f:
        scheda = json.load(f)
    clip = scheda['voce']['clip']
    if not clip.startswith('scene:'):
        sys.exit('voce.clip deve essere "scene:<nome>"')
    nome = clip.split(':', 1)[1]
    battute = [(b['testo'].replace('’', "'"), float(b.get('pausa_dopo', 0) or 0)) for b in scheda['battute']]
    wav_f, tl_f = os.path.join(OUT, nome + '.wav'), os.path.join(OUT, nome + '.timeline.json')
    if os.path.exists(tl_f) and not forza:
        with open(tl_f, encoding='utf-8') as f:
            old = json.load(f)
        prima = [(b['testo'], b['pausa_dopo']) for b in old.get('battute', [])]
        if prima == battute:
            print(f'voce già pronta, nulla da fare: {nome}.wav ({len(prima)} battute, stesso testo e stesse pause)')
            return
        sys.exit(f'STOP: {nome} esiste con un testo o pause diverse.\n  prima: {prima}\n  ora:   {battute}\n'
                 f'Cambia voce.clip nella scheda (es. scene:{nome}_2) oppure usa --forza.')

    import L7C0_sara_server as S   # noqa: E402  (il server parte solo con __main__)
    os.makedirs(OUT, exist_ok=True)
    S.load()
    parts, ph, words, info, t0, sr = [], [], [], [], 0.0, 24000
    for text, pause in battute:
        wav, tl, inf = S.synth(S.clean_text(text))
        y, sr = pcm(wav)
        for e in tl['phonemes']:
            ph.append({'t': round(e['t'] + t0, 4), 'd': e['d'], 'ph': '' if e['ph'] in ('…', '.', '?', '!', ',') else e['ph']})
        words += [{'t': round(w['t'] + t0, 4), 'w': w['w']} for w in tl['words']]
        dur = len(y) / sr
        info.append({'testo': text, 'inizio': round(t0, 3), 'durata': round(dur, 3), 'pausa_dopo': pause,
                     'sessione': inf['session'], 'misure': tl['timing']['measured'], 'non_mappati': tl['timing']['unmappedPhonemes']})
        if pause:
            ph.append({'t': round(t0 + dur, 4), 'd': pause, 'ph': ''})
        parts += [y, np.zeros(int(round(pause * sr)), '<i2')]
        t0 += dur + pause
    y = np.concatenate(parts)
    with wave.open(wav_f, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
    testo = ' '.join(b for b, _ in battute)
    tl = {'id': nome, 'scheda': scheda.get('id'), 'text': testo, 'copione': testo,
          'voice': 'Kokoro v1.0 if_sara (export timestamped fp16)', 'sampleRate': sr,
          'timing_source': 'engine:kokoro durations per battuta + correzioni misurate (L7C0 synth) + pause di regia inserite',
          'battute': info, 'phonemes': ph, 'words': words,
          'phonemes_espeak': S.K.tokenizer.phonemize(testo, lang='it')}
    with open(tl_f, 'w', encoding='utf-8') as f:
        json.dump(tl, f, ensure_ascii=False, indent=1)
    print('scritti', os.path.relpath(wav_f, ROOT), '+ timeline · durata', round(len(y) / sr, 3), 's')
    for w in words:
        print(f"{w['t']:7.3f}  {w['w']}")


if __name__ == '__main__':
    main()
