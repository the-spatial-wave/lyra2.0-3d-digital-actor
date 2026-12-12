"""L8 Performance 01 — ritagli e misure su un video (sola lettura). PyAV + numpy, PNG scritti con zlib.
Uso: tools/venv_stt/Scripts/python.exe -I docs/scripts/L8_ritagli_video.py <video> <out.png> <t0> <t1> <passo_s> <x0> <y0> <x1> <y1> <larghezza_cella> [--sfondo]
Coordinate del ritaglio in frazioni (0–1) del fotogramma. --sfondo stampa per ogni fotogramma il tono medio di due angoli in alto."""
import sys, zlib, struct
import av, numpy as np


def png(path, a):
    h, w, _ = a.shape
    raw = b''.join(b'\x00' + a[y].tobytes() for y in range(h))
    def ch(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 6)) + ch(b'IEND', b''))


def label(a, txt):
    F = {'0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
         '5': '111100111001111', '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111', '.': '000000000000010', 's': '000011010001110'}
    s = 2
    a[0:7 * s, 0:(len(txt) * 4 + 1) * s] = 0
    for i, ch_ in enumerate(txt):
        for k, b in enumerate(F.get(ch_, '0' * 15)):
            if b == '1':
                y, x = k // 3, k % 3
                a[(y + 1) * s:(y + 2) * s, (i * 4 + x + 1) * s:(i * 4 + x + 2) * s] = (255, 255, 0)


src, out = sys.argv[1], sys.argv[2]
t0, t1, step, x0, y0, x1, y1 = map(float, sys.argv[3:10]); cw = int(sys.argv[10]); bg = '--sfondo' in sys.argv
c = av.open(src); v = c.streams.video[0]
cells, nxt = [], t0
for fr in c.decode(v):
    t = float(fr.pts * v.time_base)
    if t < t0 - 1e-6 or t > t1 + 1e-6:
        continue
    a = fr.to_ndarray(format='rgb24')
    if bg:
        print(f'{t:.3f}', round(float(a[:40, :40].mean()), 1), round(float(a[:40, -40:].mean()), 1))
    if t >= nxt - 1e-6:
        H, W = a.shape[:2]
        r = a[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
        k = max(1, r.shape[1] // cw); r = r[::k, ::k].copy()   # sottocampionamento semplice
        label(r, f'{t:.2f}s'); cells.append(r); nxt += step
c.close()
cols = 8; h = min(x.shape[0] for x in cells); w = min(x.shape[1] for x in cells)
rows = (len(cells) + cols - 1) // cols
sheet = np.zeros((rows * h, cols * w, 3), np.uint8)
for i, x in enumerate(cells):
    sheet[(i // cols) * h:(i // cols + 1) * h, (i % cols) * w:(i % cols + 1) * w] = x[:h, :w]
png(out, sheet); print('celle', len(cells))
