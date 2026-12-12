# S2-A (12/12): diagnosi della sporgenza sulla guancia lontana (3/4). Copia di S1_B; v83 in SOLA LETTURA, niente salvataggi.
# S1-B (12/12): apre la v83 in SOLA LETTURA, aggiunge IN MEMORIA i delta FACS del MASTER, rende anteprime del volto. Non salva nulla.
import bpy, numpy as np, sys, json, math, os
from mathutils import Vector
a = sys.argv[sys.argv.index('--')+1:]; NPZ, OUT = a[0], a[1]; os.makedirs(OUT, exist_ok=True)
D = dict(np.load(NPZ)); o = bpy.data.objects['Genesis 9 Mesh']; kb = o.data.shape_keys.key_blocks; n = len(o.data.vertices)
b = np.empty(n*3, np.float32); kb[0].data.foreach_get('co', b); b = b.reshape(n,3)
dist = np.linalg.norm(b - D['basis'], axis=1)*1000
rep = {'ordine_mm': dict(mediana=float(np.median(dist)), p99=float(np.percentile(dist,99)), max=float(dist.max())), 'scala_obj': list(o.scale)}
# punta del naso e angoli: solo per camera e segni
head = np.where(b[:,2] > b[:,2].max()-0.25)[0]; NI = int(head[np.argmin(b[head][:,1])]); nose = b[NI]
def add(name, delta):
    k = o.shape_key_add(name=name, from_mix=False); arr = (b + delta).astype(np.float32).ravel(); k.data.foreach_set('co', arr); k.value = 0; return k
for s in ('Left','Right'):
    add('S1_CheekInflate'+s, D['facs_bs_CheekInflate'+s]); add('S1_NasalCreaseFlex'+s, D['facs_bs_NasalCreaseFlex'+s])
    dl = D['facs_bs_MouthCornerMoveUp_Down'+s]; m = np.linalg.norm(dl,axis=1); sgn = 1.0 if (dl[:,2]*m).sum() > 0 else -1.0
    k = add('S1_MouthCornerUp'+s, dl*sgn); rep['segno_corner_'+s] = sgn
# CheekInflate limitato alla guancia alta (maschera morbida in altezza rispetto alla punta del naso, solo in memoria)
zr = b[:,2] - nose[2]; mask = np.clip((zr + 0.030) / 0.020, 0, 1)[:, None]   # 0 sotto -30 mm, 1 sopra -10 mm
for s in ('Left','Right'): add('S1_CheekInflateAlto'+s, D['facs_bs_CheekInflate'+s] * mask)
def sstep(x): x = np.clip(x, 0, 1); return x*x*(3-2*x)
for s_ in ('Left','Right'):
    ci = D['facs_bs_CheekInflate'+s_]
    add('S2_CI_lin'+s_, ci * np.clip((zr + 0.030)/0.020, 0, 1)[:,None])
    add('S2_CI_smooth'+s_, ci * sstep((zr + 0.030)/0.020)[:,None])
    add('S2_CI_largo'+s_, ci * sstep((zr + 0.040)/0.036)[:,None])
    add('S2_CI_pieno'+s_, ci)
rep['custom_normals'] = bool(getattr(o.data, 'has_custom_normals', False))
E = {"jawOpen":0.12,"mouthSmileLeft":1.0,"mouthSmileRight":0.95,"cheekSquintLeft":0.70,"cheekSquintRight":0.70,"mouthUpperUpLeft":0.50,"mouthUpperUpRight":0.50,"mouthLowerDownLeft":0.08,"mouthLowerDownRight":0.08,"mouthDimpleLeft":0.18,"mouthDimpleRight":0.18,"eyeSquintLeft":0.05,"eyeSquintRight":0.05}
rep['mancanti_E'] = [k for k in E if k not in kb]
VAR = [('D0_E', {}), ('D1_lineare', {'S1_MouthCornerUp':0.85,'S1_NasalCreaseFlex':0.85,'S2_CI_lin':0.7}), ('D2_smoothstep', {'S1_MouthCornerUp':0.85,'S1_NasalCreaseFlex':0.85,'S2_CI_smooth':0.7}), ('D3_largo', {'S1_MouthCornerUp':0.85,'S1_NasalCreaseFlex':0.85,'S2_CI_largo':0.7}), ('D4_pieno', {'S1_MouthCornerUp':0.85,'S1_NasalCreaseFlex':0.85,'S2_CI_pieno':0.7}), ('D5_senza_guancia', {'S1_MouthCornerUp':0.85,'S1_NasalCreaseFlex':0.85}),
       ('0_E', {}), ('1_E_CheekInflate', {'S1_CheekInflate':1}), ('2_E_NasalCreaseFlex', {'S1_NasalCreaseFlex':1}),
       ('3_E_MouthCornerUp', {'S1_MouthCornerUp':1}), ('4_E_tre_100', {'S1_CheekInflate':1,'S1_NasalCreaseFlex':1,'S1_MouthCornerUp':1}),
       ('5_E_tre_060', {'S1_CheekInflate':0.6,'S1_NasalCreaseFlex':0.6,'S1_MouthCornerUp':0.6}), ('6_E_angoli_piega_guanciaAlta', {'S1_MouthCornerUp':1,'S1_NasalCreaseFlex':1,'S1_CheekInflateAlto':1}), ('7_E_angoli_piega_guanciaAlta_070', {'S1_MouthCornerUp':0.85,'S1_NasalCreaseFlex':0.85,'S1_CheekInflateAlto':0.7}), ('R_riposo', None)]
# altri oggetti con gli stessi nomi ARKit (ciglia, sopracciglia, bocca) seguono il preset
others = [x for x in bpy.data.objects if x.type=='MESH' and x.data.shape_keys and x is not o]
for x in bpy.data.objects:
    if 'Capelli' in x.name or 'Hair' in x.name: x.hide_render = True
sc = bpy.context.scene
for x in [x for x in bpy.data.objects if x.type=='LIGHT' or x.type=='CAMERA']: x.hide_render = True
cam = bpy.data.objects.new('S1_cam', bpy.data.cameras.new('S1_cam')); sc.collection.objects.link(cam); sc.camera = cam
mw = o.matrix_world; dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh(); tgt = ev.matrix_world @ (me.vertices[NI].co + Vector((0,0.02,0.012))); ev.to_mesh_clear(); rep['naso_mondo'] = list(tgt); cam.data.lens = 100
cam.location = tgt + Vector((0, -0.58, 0.0)); cam.rotation_euler = (math.radians(90), 0, 0)
def light(name, loc, energy, size):
    L = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA')); L.data.energy = energy; L.data.size = size; sc.collection.objects.link(L)
    L.location = tgt + Vector(loc); d = tgt - L.location; L.rotation_euler = d.to_track_quat('-Z','Y').to_euler(); return L
light('S1_key', (-0.45, -0.45, 0.25), 60, 0.35); light('S1_fill', (0.5, -0.4, 0.05), 20, 0.5)
w = sc.world or bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
bg = [n_ for n_ in w.node_tree.nodes if n_.type=='BACKGROUND'][0]; bg.inputs[0].default_value = (0.6,0.6,0.62,1); bg.inputs[1].default_value = 0.3
sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'CUDA'; pr.get_devices()
    for dv in pr.devices: dv.use = True
    sc.cycles.device = 'GPU'
except Exception as e: rep['gpu'] = str(e)
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 600, 680, 100
try: sc.view_settings.view_transform = 'AgX'
except Exception: pass
def setw(P, extra):
    for k in kb:
        if k.name == 'Basis' or k == kb[0]: continue
        if k.name.startswith(('S1_','S2_')): k.value = 0
        elif k.name in E or k.name.startswith(('mouth','jaw','cheek','eye','brow','nose','viseme')): k.value = 0
    for x in others:
        for k in x.data.shape_keys.key_blocks[1:]:
            if k.name in E: k.value = 0
    if P is None: return
    for nme, v in P.items():
        if nme in kb: kb[nme].value = v
        for x in others:
            kk = x.data.shape_keys.key_blocks.get(nme)
            if kk: kk.value = v
    for base, v in extra.items():
        for s in ('Left','Right'): kb[base+s].value = v
def place(az):
    r = 0.58; a_ = math.radians(az); cam.location = tgt + Vector((math.sin(a_)*r, -math.cos(a_)*r, 0.0))
    cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z','Y').to_euler()
ONLY = os.environ.get('S1_ONLY')
for view, az, names in (('Q', -32, None),) if os.environ.get('S2_DIAG') else (('F', 0, None), ('Q', -32, ('0_E','4_E_tre_100','5_E_tre_060','6_E_angoli_piega_guanciaAlta','7_E_angoli_piega_guanciaAlta_070','R_riposo'))):
    place(az)
    for name, extra in VAR:
        if names and name not in names: continue
        if ONLY and not name.startswith(tuple(ONLY.split(','))): continue
        setw(E if extra is not None else None, extra or {})
        sc.render.filepath = os.path.join(OUT, view + '_' + name + '.png'); bpy.ops.render.render(write_still=True)
rep['varianti'] = [v[0] for v in VAR]
print('S1B', json.dumps(rep))
