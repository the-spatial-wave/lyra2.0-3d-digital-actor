"""L7-A — Qualità dei tempi dei fonemi rispetto all'audio (solo libreria standard) + correzioni misurate per Kokoro.
Metriche: % di vocali il cui centro cade in un frame con voce; % di consonanti P/B/M/F/V con il centro entro 60 ms
dalla voce; scarto (ms) tra ripresa della voce dopo una pausa e inizio del fonema successivo.
Uso: python -I L7A_timing_quality.py <cartella> [--fix-kokoro]   (con --fix scrive <id>.timeline.json corretto,
     conservando l'originale del motore in <id>.timeline.engine.json)"""
import json, os, sys, wave, array, math
sys.stdout.reconfigure(encoding='utf-8')
VOW = set('aeiouɛɔəɪʊ')
LAB = set('pbmfv')


def voiced(path):
    w = wave.open(path); sr = w.getframerate(); a = array.array('h', w.readframes(w.getnframes())); hop = sr // 100
    r = [math.sqrt(sum(x * x for x in a[i:i + hop]) / hop) for i in range(0, len(a) - hop, hop)]
    thr = max(r) * 0.03
    return [x > thr for x in r]


def metrics(ev, v):
    at = lambda t: v[min(len(v) - 1, max(0, int(t * 100)))]
    near = lambda t: any(at(t + k / 100) for k in range(-6, 7))
    vo = [e for e in ev if e['ph'] in VOW]; lb = [e for e in ev if e['ph'] in LAB]
    pv = sum(at(e['t'] + e['d'] / 2) for e in vo) / max(1, len(vo))
    pl = sum(near(e['t'] + e['d'] / 2) for e in lb) / max(1, len(lb))
    # ripresa della voce dopo silenzi >= 100 ms vs primo fonema non vuoto che inizia dopo l'inizio del silenzio
    res, i = [], 1
    while i < len(v):
        if v[i - 1] and not v[i]:
            j = i
            while j < len(v) and not v[j]: j += 1
            if j - i >= 10 and j < len(v):
                nxt = next((e for e in ev if e['ph'] and e['t'] >= i / 100 - 0.02), None)
                if nxt: res.append(round((nxt['t'] - j / 100) * 1000))
            i = j
        i += 1
    return pv, pl, res


def fix_kokoro(ev, v):
    """(1) fonema prima di una pausa troncato alla fine reale della voce; (2) spostamento globale (-150..0 ms) che
    massimizza le vocali dentro la voce. Entrambe MISURATE sull'audio, non prodotte dal motore."""
    ev = [dict(e) for e in ev]
    for k in range(len(ev) - 1):
        e, n = ev[k], ev[k + 1]
        if e['ph'] and not n['ph']:
            t, end = e['t'], e['t'] + e['d']
            f = int(t * 100)
            while f < len(v) and f < end * 100 and v[f]: f += 1
            off = max(t + 0.04, f / 100)
            if off < end - 0.03:
                e['d'] = round(off - t, 4); n['d'] = round(n['d'] + (end - off), 4); n['t'] = round(off, 4)
    best = (0, -1)
    for sh in range(0, 151, 10):
        pv = metrics([{**e, 't': max(0, e['t'] - sh / 1000)} for e in ev], v)[0]
        if pv > best[1] + 1e-9: best = (sh, pv)
    sh = best[0] / 1000
    for e in ev: e['t'] = round(max(0.0, e['t'] - sh), 4)
    return ev, best[0]


if __name__ == '__main__':
    d, fix = sys.argv[1], '--fix-kokoro' in sys.argv
    for id_ in ('it01', 'it02'):
        v = voiced(os.path.join(d, f'{id_}.wav'))
        src = os.path.join(d, f'{id_}.timeline.engine.json')
        if not os.path.exists(src): src = os.path.join(d, f'{id_}.timeline.json')
        tl = json.load(open(src, encoding='utf-8'))
        pv, pl, res = metrics(tl['phonemes'], v)
        print(f'{os.path.basename(d)} {id_} motore    : vocali nella voce {pv:.0%} · P/B/M/F/V vicino alla voce {pl:.0%} · ripresa dopo pausa (ms) {res}')
        if fix:
            ev, sh = fix_kokoro(tl['phonemes'], v)
            pv, pl, res = metrics(ev, v)
            print(f'{os.path.basename(d)} {id_} corretto  : vocali nella voce {pv:.0%} · P/B/M/F/V vicino alla voce {pl:.0%} · ripresa dopo pausa (ms) {res} · spostamento -{sh} ms')
            eng = os.path.join(d, f'{id_}.timeline.engine.json')
            if not os.path.exists(eng): json.dump(tl, open(eng, 'w', encoding='utf-8'), ensure_ascii=False)
            out = dict(tl, phonemes=ev, timing_source=tl['timing_source'] + f' + correzioni misurate (troncamento pre-pausa, spostamento -{sh} ms)')
            json.dump(out, open(os.path.join(d, f'{id_}.timeline.json'), 'w', encoding='utf-8'), ensure_ascii=False)
