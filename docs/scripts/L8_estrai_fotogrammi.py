"""Estrae fotogrammi da un video con PyAV e salva mosaici PNG (zlib, niente PIL).
Uso: python -I frames.py <video> <outdir> <passo_s> [t0 t1] [larghezza_cella]"""
import sys, os, zlib, struct, json
import av, numpy as np

src, out, step = sys.argv[1], sys.argv[2], float(sys.argv[3])
t0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
t1 = float(sys.argv[5]) if len(sys.argv) > 5 else 1e9
cw = int(sys.argv[6]) if len(sys.argv) > 6 else 240
os.makedirs(out, exist_ok=True)


def png(path, a):
    h, w, _ = a.shape
    raw = b''.join(b'\x00' + a[y].tobytes() for y in range(h))
    def ch(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 6)) + ch(b'IEND', b''))


def label(a, txt):
    # cifre 3x5 per il timestamp, in alto a sinistra
    F = {'0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
         '5': '111100111001111', '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111', '.': '000000000000010', 's': '000011010001110'}
    s = 3
    a[0:7 * s, 0:(len(txt) * 4 + 1) * s] = 0
    for i, c in enumerate(txt):
        g = F.get(c, '0' * 15)
        for k, b in enumerate(g):
            if b == '1':
                y, x = k // 3, k % 3
                a[(y + 1) * s:(y + 2) * s, (i * 4 + x + 1) * s:(i * 4 + x + 2) * s] = (255, 255, 0)


c = av.open(src)
v = c.streams.video[0]
info = {'durata': float(c.duration / 1e6) if c.duration else None, 'fps': float(v.average_rate or 0), 'w': v.width, 'h': v.height,
        'frames': v.frames, 'codec': v.codec_context.name}
print(json.dumps(info))
cells, nxt, diffs, prev = [], t0, [], None
for fr in c.decode(v):
    t = float(fr.pts * v.time_base)
    small = fr.to_ndarray(format='rgb24', width=64, height=int(64 * v.height / v.width))
    if prev is not None:
        diffs.append((round(t, 3), float(np.abs(small.astype(int) - prev.astype(int)).mean())))
    prev = small
    if t1 >= t >= nxt - 1e-6:
        a = fr.to_ndarray(format='rgb24', width=cw, height=int(cw * v.height / v.width) // 2 * 2).copy()
        label(a, f'{t:.2f}s')
        cells.append(a); nxt += step
c.close()
cols = 6
H, W = cells[0].shape[:2]
for p in range(0, len(cells), cols * 4):
    chunk = cells[p:p + cols * 4]
    rows = (len(chunk) + cols - 1) // cols
    sheet = np.zeros((rows * H, cols * W, 3), np.uint8)
    for i, a in enumerate(chunk):
        sheet[(i // cols) * H:(i // cols + 1) * H, (i % cols) * W:(i % cols + 1) * W] = a
    png(os.path.join(out, f'mosaico_{t0:05.2f}_{p // (cols * 4):02d}.png'), sheet)
# tagli: differenze grandi tra fotogrammi consecutivi
d = np.array([x[1] for x in diffs])
thr = d.mean() + 4 * d.std()
print('diff media', round(d.mean(), 2), 'std', round(d.std(), 2), 'picchi', [x for x in diffs if x[1] > thr][:20])
print('celle', len(cells))
