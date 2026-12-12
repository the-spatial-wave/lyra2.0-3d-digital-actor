# S2-B (12/12): v83 -> NUOVA copia v84 con UN solo morph additivo LYRA_Signature_Smile_Corrective.
# Contiene solo i delta aggiuntivi (MASTER v11, ordine vertici verificato in S1): MouthCornerMoveUp 0,85 + NasalCreaseFlex 0,85
# + CheekInflate 0,70 limitato alla guancia alta (maschera smoothstep larga: 0 a -40 mm, 1 a -4 mm dalla punta del naso).
# Nessun delta del preset E incorporato. La v83 non viene salvata.
import bpy, numpy as np, sys, json, os
a = sys.argv[sys.argv.index('--')+1:]; NPZ, OUT = a[0], a[1]
assert bpy.data.filepath.endswith('lyra2_REALTIME_v83_v35_da_v78.blend'); assert not os.path.exists(OUT)
D = dict(np.load(NPZ)); o = bpy.data.objects['Genesis 9 Mesh']; kb = o.data.shape_keys.key_blocks; n = len(o.data.vertices)
b = np.empty(n*3, np.float32); kb[0].data.foreach_get('co', b); b = b.reshape(n,3)
assert np.median(np.linalg.norm(b - D['basis'], axis=1)) < 1e-6
head = np.where(b[:,2] > b[:,2].max()-0.25)[0]; nose = b[int(head[np.argmin(b[head][:,1])])]
zr = b[:,2] - nose[2]; x = np.clip((zr + 0.040)/0.036, 0, 1); mask = (x*x*(3-2*x))[:,None]
W = dict(corner=0.85, crease=0.85, cheek=0.70)
delta = np.zeros_like(b)
for s in ('Left','Right'):
    delta += W['corner'] * D['facs_bs_MouthCornerMoveUp_Down'+s]
    delta += W['crease'] * D['facs_bs_NasalCreaseFlex'+s]
    delta += W['cheek'] * D['facs_bs_CheekInflate'+s] * mask
NAME = 'LYRA_Signature_Smile_Corrective'; assert NAME not in kb
k = o.shape_key_add(name=NAME, from_mix=False); k.data.foreach_set('co', (b + delta).astype(np.float32).ravel())
k.relative_key = kb[0]; k.slider_min, k.slider_max, k.value = 0.0, 1.0, 0.0
m = np.linalg.norm(delta, axis=1)*1000
rep = dict(file=OUT, morph=NAME, pesi=W, maschera='smoothstep, 0 a -40 mm, 1 a -4 mm (altezza rispetto alla punta del naso)',
           max_mm=float(m.max()), vertici_oltre_05mm=int((m>0.5).sum()), shape_keys=len(kb), valori_non_zero=[x_.name for x_ in kb[1:] if abs(x_.value)>1e-6])
bpy.ops.wm.save_as_mainfile(filepath=OUT, copy=True)
json.dump(rep, open(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(OUT))), 'reports', 'lyra2', 'S2_B_build_v84.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('S2B', json.dumps(rep, ensure_ascii=False))
