# S1-A (12/12): legge in SOLA LETTURA il MASTER v11 e salva i delta di alcuni morph FACS (nessun salvataggio del .blend)
import bpy, numpy as np, sys, json
out = sys.argv[sys.argv.index('--')+1]
WANT = ['facs_bs_CheekInflateLeft','facs_bs_CheekInflateRight','facs_bs_NasalCreaseFlexLeft','facs_bs_NasalCreaseFlexRight',
        'facs_bs_MouthCornerMoveUp-DownLeft','facs_bs_MouthCornerMoveUp-DownRight','facs_bs_MouthSmileWidenLeft','facs_bs_MouthSmileWidenRight',
        'FACSDetails_facs_bs_CheekSquintLeft_HD2','FACSDetails_facs_bs_CheekSquintRight_HD2','facs_bs_MouthCornerTightnessUpperLeft','facs_bs_MouthCornerTightnessUpperRight']
o = bpy.data.objects['Genesis 9 Mesh']; kb = o.data.shape_keys.key_blocks; n = len(o.data.vertices)
def co(k):
    a = np.empty(n*3, np.float32); k.data.foreach_get('co', a); return a.reshape(n,3)
base = co(kb[0]); d = {'basis': base}; info = {}
for w in WANT:
    k = kb.get(w)
    if not k: info[w] = 'assente'; continue
    dl = co(k) - co(k.relative_key); d[w] = dl
    m = np.linalg.norm(dl, axis=1)
    info[w] = dict(rel=k.relative_key.name, min=k.slider_min, max=k.slider_max, max_mm=float(m.max()*1000*(1 if base[:,2].max()<10 else 0.01)), n_05mm=int((m*1000>0.5).sum()))
info['_zmax'] = float(base[:,2].max()); info['_n'] = n; info['_drivers'] = [f.data_path for f in (o.data.shape_keys.animation_data.drivers if o.data.shape_keys.animation_data else [])][:0]
np.savez_compressed(out, **{k.replace('-','_'): v for k, v in d.items()})
print('S1A', json.dumps(info))
