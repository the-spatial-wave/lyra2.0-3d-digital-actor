"""L7-A — Campioni it01/it02 con Piper (it_IT-paola-medium) e Kokoro (if_sara), venv tools/venv_tts.
Uso: tools/venv_tts/Scripts/python.exe -I docs/scripts/L7A_tts_piper_kokoro.py

Uscita (non sovrascrive Elsa): web/lyra-slice/public/l7a/<voce>/<id>.wav + <id>.timeline.json
Il JSON ha lo stesso schema dei file SAPI (phonemes [{t,d,ph}], words [{t,w}]) così l'adattatore B
esistente (sapiToSpeech in src/lipsync-it.js) lo legge senza modifiche al mapping o alla sincronia.
  - Piper: tempi PRODOTTI DAL MOTORE (phoneme_alignments, modello patchato in memoria, file .onnx intatto).
  - Kokoro: il modello v1.0 non espone l'uscita `duration` → tempi STIMATI (fonemi eSpeak distribuiti
    sulle zone con voce dell'audio, a pesi per classe). Etichettati come tali in `timing_source`.
"""
import json, os, sys, wave, re
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'web', 'lyra-slice', 'public', 'l7a')
MODELS = os.path.join(ROOT, 'tools', 'tts_models')
FRASI = {  # identiche a L7A_sapi_timeline.ps1
    'it01': 'Buongiorno, sono Lyra. Benvenuti a bordo: possiamo fare un viaggio favoloso, passo dopo passo, verso il futuro.',
    'it02': 'Mamma mia, vedo una bella vista sul mare. Proviamo insieme: parla piano e ascolta bene.',
}
SENT_PAUSE = 0.35          # pausa inserita da noi tra le frasi di Piper (durata esatta, nota)
STRESS = {'ˈ', 'ˌ'}
PUNCT = set(',.;:!?')


def write_wav(path, audio_f32, sr):
    a = np.clip(audio_f32, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((a * 32767).astype('<i2').tobytes())


def save_json(path, obj):
    with open(path, 'w', encoding='utf-8') as f: json.dump(obj, f, ensure_ascii=False)


def norm_events(raw):
    """raw: [(ph, start, dur)] → accenti fusi nel fonema successivo, ː fuso nel precedente, spazi/punteggiatura = ''."""
    ev, carry = [], 0.0
    for ph, t, d in raw:
        if ph in STRESS:
            carry += d; continue
        if ph == 'ː' and ev:
            ev[-1]['d'] += d; continue
        if ph in ('^', '$', '_') and d == 0: continue
        if ph == ' ' or ph in PUNCT or ph in ('^', '$', '_'): ph = ''
        ev.append({'t': round(t - carry, 4), 'd': round(d + carry, 4), 'ph': ph}); carry = 0.0
    for e in ev: e['t'] = round(e['t'], 4); e['d'] = round(e['d'], 4)
    return [e for e in ev if e['d'] > 0]


def words_from(ev, text):
    """Parole: inizio = primo fonema dopo uno spazio/pausa. Usate solo come informazione."""
    words, starts, prev_sil = re.findall(r"[\wÀ-ÿ']+", text), [], True
    for e in ev:
        if e['ph'] == '': prev_sil = True; continue
        if prev_sil: starts.append(e['t']); prev_sil = False
    return [{'t': t, 'w': w} for t, w in zip(starts, words)] if len(starts) == len(words) else []


# ------------------------------------------------------------------ Piper
def piper():
    from piper import PiperVoice
    voice = PiperVoice.load(os.path.join(MODELS, 'piper', 'it_IT-paola-medium.onnx'), include_alignments=True)
    sr = voice.config.sample_rate
    os.makedirs(os.path.join(OUT, 'paola'), exist_ok=True)
    rep = {}
    for id_, text in FRASI.items():
        audio, raw, t, n_ok = [], [], 0.0, 0
        for k, ch in enumerate(voice.synthesize(text, include_alignments=True)):
            if k:  # pausa tra frasi inserita da noi
                audio.append(np.zeros(int(SENT_PAUSE * sr), np.float32)); raw.append(('', t, SENT_PAUSE)); t += SENT_PAUSE
            a = ch.audio_float_array.astype(np.float32); audio.append(a)
            al = ch.phoneme_alignments
            if al:
                n_ok += 1; tt = t
                for p in al:
                    d = p.num_samples / sr; raw.append((p.phoneme, tt, d)); tt += d
                rep.setdefault(id_, []).append({'samples_alignment': int(sum(p.num_samples for p in al)), 'samples_audio': int(len(a))})
            t += len(a) / sr
        y = np.concatenate(audio)
        write_wav(os.path.join(OUT, 'paola', f'{id_}.wav'), y, sr)
        ev = norm_events(raw)
        save_json(os.path.join(OUT, 'paola', f'{id_}.timeline.json'), {
            'id': id_, 'text': text, 'voice': 'Piper it_IT-paola-medium', 'sampleRate': sr,
            'timing_source': 'engine:piper phoneme_alignments' if n_ok else 'NONE',
            'note': f'pause tra frasi di {SENT_PAUSE}s inserite dallo script', 'phonemes': ev, 'words': words_from(ev, text)})
        print(f'paola {id_}: {len(y)/sr:.2f}s, {len(ev)} fonemi, frasi con allineamento {n_ok}, campioni {rep.get(id_)}')


# ------------------------------------------------------------------ Kokoro
W_CLASS = {'v': 1.0, 'c': 0.65}
VOW = set('aeiouɛɔəɪʊ')


def kokoro():
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(MODELS, 'kokoro', 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'kokoro', 'voices-v1.0.bin'))
    os.makedirs(os.path.join(OUT, 'sara'), exist_ok=True)
    for id_, text in FRASI.items():
        y, sr, timings = k.create_timed(text, voice='if_sara', lang='it')
        y = np.asarray(y, np.float32)
        write_wav(os.path.join(OUT, 'sara', f'{id_}.wav'), y, sr)
        ph = k.tokenizer.phonemize(text, lang='it')
        # --- stima: zone con voce (RMS 10 ms, silenzi >= 120 ms) e gruppi di fonemi separati dalla punteggiatura
        hop = sr // 100
        rms = np.array([np.sqrt(np.mean(y[i:i + hop] ** 2)) for i in range(0, len(y) - hop, hop)])
        voiced = rms > rms.max() * 0.03
        regions, s0, gap = [], None, 0
        for i, v in enumerate(list(voiced) + [False] * 13):
            if v:
                if s0 is None: s0 = i
                gap = 0
            elif s0 is not None:
                gap += 1
                if gap >= 12: regions.append((s0, i - gap + 1)); s0, gap = None, 0
        # ogni pausa misurata (>= 120 ms) viene assegnata al segno di punteggiatura più vicino in proporzione
        # (ordine conservato); le altre virgole restano dentro la zona con voce
        parts = [g.strip() for g in re.split(r'[,.;:!?]', ph) if g.strip()]
        wlen = [sum(0 if c in STRESS else (W_CLASS['v'] if c in VOW else W_CLASS['c']) for c in p) for p in parts]
        cum = np.cumsum(wlen)[:-1] / sum(wlen)                     # posizione relativa di ogni segno
        t0v, t1v = regions[0][0], regions[-1][1]
        cuts, last = [], -1
        for (a, b), (c, _) in zip(regions[:-1], regions[1:]):    # pause tra zone consecutive
            rel = (b - t0v) / (t1v - t0v)
            cand = [i for i in range(last + 1, len(cum))]
            if not cand: break
            i = min(cand, key=lambda j: abs(cum[j] - rel)); cuts.append(i); last = i
        groups, prev = [], 0
        for i in cuts: groups.append(' '.join(parts[prev:i + 1])); prev = i + 1
        groups.append(' '.join(parts[prev:]))
        regions = regions[:len(groups)] if len(regions) >= len(groups) else regions
        ev = []
        for g, (a, b) in zip(groups, regions):
            syms = [c for c in g if c not in STRESS]
            wts = [0.25 if c == ' ' else (0 if c == 'ː' else W_CLASS['v' if c in VOW else 'c']) for c in syms]
            tot, t = sum(wts) or 1, a / 100
            span = (b - a) / 100
            if ev or a > 0: ev.append({'t': round(ev[-1]['t'] + ev[-1]['d'] if ev else 0, 4), 'd': round(a / 100 - (ev[-1]['t'] + ev[-1]['d'] if ev else 0), 4), 'ph': ''})
            for c, w in zip(syms, wts):
                d = span * w / tot
                if c == 'ː' and ev: continue
                ev.append({'t': round(t, 4), 'd': round(d, 4), 'ph': '' if c == ' ' else c}); t += d
        ev = [e for e in ev if e['d'] > 0]
        save_json(os.path.join(OUT, 'sara', f'{id_}.timeline.json'), {
            'id': id_, 'text': text, 'voice': 'Kokoro v1.0 if_sara', 'sampleRate': sr,
            'timing_source': 'estimated:voiced-regions+phoneme-class-weights (il modello non espone durate)',
            'engine_timings': len(timings), 'pause_anchors': len(groups) - 1,
            'phonemes': ev, 'words': words_from(ev, text), 'phonemes_espeak': ph})
        print(f'sara {id_}: {len(y)/sr:.2f}s, tempi dal motore: {len(timings)}, gruppi/zone: {len(groups)}/{len(regions)}, fonemi {len(ev)}')
        print('   eSpeak:', ph)


# ------------------------------------------------------------------ Kokoro con durate dal motore
def kokoro_ts():
    """Export HF onnx-community/Kokoro-82M-v1.0-ONNX-timestamped (fp16): uscita `durations`.
    kokoro-onnx 0.6.1 riconosce solo il nome `duration`, quindi si abilita has_timings sull'istanza
    (la libreria installata non viene modificata). Voce if_sara: vettori identici a voices-v1.0.bin."""
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(MODELS, 'kokoro_ts', 'model_fp16.onnx'), os.path.join(MODELS, 'kokoro', 'voices-v1.0.bin'))
    k.has_timings = True
    voice = np.fromfile(os.path.join(MODELS, 'kokoro_ts', 'if_sara.bin'), dtype=np.float32).reshape(-1, 1, 256)
    os.makedirs(os.path.join(OUT, 'sara_ts'), exist_ok=True)
    for id_, text in FRASI.items():
        y, sr, tim = k.create_timed(text, voice=voice, lang='it')
        y = np.asarray(y, np.float32)
        write_wav(os.path.join(OUT, 'sara_ts', f'{id_}.wav'), y, sr)
        raw = [(x.phoneme, x.start, x.end - x.start) for x in tim]
        ev = norm_events(raw)
        save_json(os.path.join(OUT, 'sara_ts', f'{id_}.timeline.json'), {
            'id': id_, 'text': text, 'voice': 'Kokoro v1.0 if_sara (export timestamped fp16)', 'sampleRate': sr,
            'timing_source': 'engine:kokoro durations (onnx-community timestamped)', 'phonemes': ev, 'words': words_from(ev, text)})
        print(f'sara_ts {id_}: {len(y)/sr:.2f}s, tempi dal motore {len(tim)}, fine ultimo {tim[-1].end if tim else 0:.2f}s, eventi {len(ev)}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    which = sys.argv[1:] or ['piper', 'kokoro']
    if 'piper' in which: piper()
    if 'kokoro' in which: kokoro()
    if 'kokoro_ts' in which: kokoro_ts()
