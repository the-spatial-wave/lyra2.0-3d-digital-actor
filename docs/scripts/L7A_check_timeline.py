"""L7-A — Controllo di coerenza timeline SAPI ↔ audio (solo libreria standard).
Confronta: durata WAV vs fine timeline; pause lunghe della timeline vs silenzi misurati nel WAV;
inizio di ogni parola vs primo frame con voce. Uso: python -I L7A_check_timeline.py <cartella> [suffisso json=.sapi.json] [pausa min s=0.2]"""
import json, sys, wave, array, math, os
sys.stdout.reconfigure(encoding='utf-8')
d = sys.argv[1]
SUF = sys.argv[2] if len(sys.argv) > 2 else '.sapi.json'
PMIN = float(sys.argv[3]) if len(sys.argv) > 3 else 0.2
for id_ in ('it01', 'it02'):
    w = wave.open(os.path.join(d, id_ + '.wav'))
    sr, n = w.getframerate(), w.getnframes()
    a = array.array('h', w.readframes(n))
    dur = n / sr
    tl = json.load(open(os.path.join(d, id_ + SUF), encoding='utf-8'))
    ph = tl['phonemes']
    end = max(p['t'] + p['d'] for p in ph)
    # energia RMS a finestre di 10 ms
    hop = sr // 100
    rms = [math.sqrt(sum(x * x for x in a[i:i + hop]) / hop) for i in range(0, len(a) - hop, hop)]
    thr = max(rms) * 0.03
    voiced = [r > thr for r in rms]
    # silenzi misurati >= 200 ms
    sil, s0 = [], None
    for i, v in enumerate(voiced + [True]):
        if not v and s0 is None: s0 = i
        if v and s0 is not None:
            if i - s0 >= round(PMIN * 100): sil.append((s0 / 100, i / 100))
            s0 = None
    # pause della timeline (fonema vuoto/silenzio con d >= 0.2)
    tp = [(p['t'], p['t'] + p['d']) for p in ph if p['ph'].strip() in ('', '\x04') and p['d'] >= PMIN]
    print(f'{id_}: sr={sr} WAV {dur:.2f}s · fine timeline {end:.2f}s · rapporto {end/dur:.3f}')
    print('  silenzi WAV  :', ' '.join(f'{a:.2f}-{b:.2f}' for a, b in sil))
    print('  pause timeline:', ' '.join(f'{a:.2f}-{b:.2f}' for a, b in tp))
    # scarto inizio parola: primo frame con voce dopo t-0.05
    errs = []
    for wd in tl['words']:
        i0 = max(0, int(wd['t'] * 100) - 5)
        j = next((k for k in range(i0, len(voiced)) if voiced[k]), None)
        if j is not None: errs.append(round((j / 100 - wd['t']) * 1000))
    print('  scarto inizio parole (ms, voce - timeline):', errs)
