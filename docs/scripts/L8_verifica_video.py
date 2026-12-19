"""L8 (19/12) — controllo di un video esportato dalla Sala di ripresa (sola lettura). PyAV + numpy.
Uso: tools/venv_stt/Scripts/python.exe -I docs/scripts/L8_verifica_video.py <video> <scena.json> <timeline.json> [--wav <voce.wav>] [--bocca x0 y0 x1 y1 t0 t1]
--wav: confronta i tratti di voce del file con quelli della voce originale spostati all'istante del parlato (stesso metodo, nessun errore di soglia).
--bocca: apertura della bocca (quanto è scuro l'interno della bocca nel riquadro, frazioni 0–1) contro l'inviluppo dell'audio fra t0 e t1: ritardo stimato.
Stampa: formato e durata (video e audio), inizio dei tratti di voce nel file confrontato con l'inizio atteso delle battute
(istante del parlato nella scena + inizio della battuta nella timeline di Sara)."""
import sys, json
import av, numpy as np
sys.stdout.reconfigure(encoding="utf-8")

arg = sys.argv[1:]
opt = lambda k, n: arg[arg.index(k) + 1:arg.index(k) + 1 + n] if k in arg else None
src, scena, tl = sys.argv[1], json.load(open(sys.argv[2], encoding='utf-8')), json.load(open(sys.argv[3], encoding='utf-8'))
c = av.open(src)
v = c.streams.video[0]
a = c.streams.audio[0] if c.streams.audio else None
print(f'video {v.codec_context.width}x{v.codec_context.height} ({v.codec_context.width / v.codec_context.height:.4f}; 9:16 = 0.5625)',
      f'· {float(v.average_rate or 0):.1f} fps · contenitore {c.duration / 1e6 if c.duration else 0:.2f} s')
nf, tlast = 0, 0.0
for f in c.decode(video=0):
    nf += 1; tlast = float(f.pts * f.time_base)
print(f'fotogrammi {nf} · ultimo a {tlast:.2f} s · durata della scena {scena.get("durata")} s')
if not a:
    print('AUDIO ASSENTE'); sys.exit(1)
c.close(); c = av.open(src)
sr, chunks, t0 = None, [], None
for f in c.decode(audio=0):
    x = f.to_ndarray().astype(np.float32)
    if x.ndim == 2 and x.shape[0] <= 8: x = x.mean(axis=0)
    else: x = x.reshape(-1)
    sr = f.sample_rate
    if t0 is None: t0 = float(f.pts * f.time_base) if f.pts is not None else 0.0
    chunks.append(x)
x = np.concatenate(chunks)


def segments(x, sr, t0=0.0):
    hop = int(sr * 0.01)
    rms = np.sqrt(np.convolve(x * x, np.ones(hop) / hop, 'same'))[::hop]
    thr = max(0.01, rms.max() * 0.06); on = rms > thr; seg, i = [], 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and (on[j] or on[j:j + 15].any()): j += 1
            seg.append((t0 + i * 0.01, t0 + j * 0.01)); i = j
        else: i += 1
    return seg, rms, thr
print(f'audio {sr} Hz · inizio {t0:.3f} s · durata {len(x) / sr:.2f} s · picco {np.abs(x).max():.3f}')
seg, rms, thr = segments(x, sr, t0)   # tratti di voce: sopra soglia, uniti se il silenzio dura meno di 0,15 s
parl = (scena.get('tracce', {}).get('parlato') or [{}])[0].get('t', 0)
att = [parl + b['inizio'] for b in tl.get('battute', [])]
print(f'tratti di voce (soglia {thr:.3f}):', ' '.join(f'{s:.2f}–{e:.2f}' for s, e in seg))
for k, ex in enumerate(att):
    best = min(seg, key=lambda s: abs(s[0] - ex)) if seg else None
    if best: print(f'battuta {k + 1} «{tl["battute"][k]["testo"][:28]}»: attesa {ex:.2f} s · nel file {best[0]:.2f} s · scarto {1000 * (best[0] - ex):+.0f} ms')

w = opt('--wav', 1)
if w:
    cw = av.open(w[0]); xs = []; swr = None
    for f in cw.decode(audio=0):
        y = f.to_ndarray().astype(np.float32); swr = f.sample_rate
        xs.append(y.mean(axis=0) if y.ndim == 2 and y.shape[0] <= 8 else y.reshape(-1))
    ref, _, _ = segments(np.concatenate(xs), swr, parl)
    print('voce originale spostata a', parl, 's:', ' '.join(f'{s:.2f}–{e:.2f}' for s, e in ref))
    d = [1000 * (min(seg, key=lambda q: abs(q[0] - r[0]))[0] - r[0]) for r in ref]
    print('scarto file − originale per tratto (ms):', ' '.join(f'{v:+.0f}' for v in d), f'· medio {np.mean(d):+.0f} ms')
b = opt('--bocca', 6)
if b:
    x0, y0, x1, y1, ta, tb = map(float, b); c.close(); c = av.open(src); ts, mv, prev = [], [], None
    for f in c.decode(video=0):
        t = float(f.pts * f.time_base)
        if t < ta - 0.2 or t > tb + 0.2: continue
        g = f.to_ndarray(format='gray').astype(np.float32); H, W = g.shape
        r = g[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
        ts.append(t); mv.append(np.clip(np.percentile(r, 50) - r, 0, None).mean())   # parti più scure della mediana del riquadro = bocca aperta
    ts, mv = np.array(ts), np.array(mv)
    env = np.interp(ts, t0 + np.arange(len(rms)) * 0.01, rms)
    best = None
    for lag in np.arange(-0.30, 0.301, 0.01):   # lag > 0: la bocca si muove DOPO il suono
        e2 = np.interp(ts - lag, t0 + np.arange(len(rms)) * 0.01, rms)
        k = np.corrcoef(mv, e2)[0, 1]
        if best is None or k > best[1]: best = (lag, k)
    print(f'bocca {ta}–{tb} s: {len(ts)} fotogrammi, correlazione migliore {best[1]:.2f} con ritardo {1000 * best[0]:+.0f} ms (bocca dopo il suono se +)')
