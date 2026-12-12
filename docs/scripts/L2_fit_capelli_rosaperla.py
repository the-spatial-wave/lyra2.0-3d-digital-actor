"""L2.4 — Adatta i capelli RosaPerla (fatti su Kat for Genesis 9) alla testa di
Lyra 2.0 e li collega all'osso "head". Nessuna riconversione dei capelli.

Metodo: Kat e Lyra sono entrambe Genesis 9 (stessa topologia, 25.182 vertici).
Si calcola la trasformazione di similitudine (scala uniforme + rotazione +
traslazione, metodo di Umeyama) che porta i vertici del cranio di Kat su quelli
di Lyra, e la si applica all'oggetto capelli.

PREREQUISITO (una volta, in un processo separato, sola lettura):
  blender.exe --factory-startup -b "C:/Users/utente/Documents/Lyra_Assets/Lyra_Capelli_BrandyRose_Test.blend" ^
      --python export_kat_vertices.py
  dove export_kat_vertices.py salva in KAT_NPY le coordinate mondo (riposo,
  senza deformazioni) dei vertici di "Kat for Genesis 9 Mesh":
      co = mesh.vertices (foreach_get 'co') @ matrix_world  -> np.save(KAT_NPY, w)
  Nota: in quel file l'armatura di Kat ha scala 0,938; le coordinate mondo la includono.

Valori ottenuti il 2026-11-22: scala 1,0626 · t = (0,0035; 0,082; −0,0599) m ·
rotazione 2,6° · scarto medio 4,3 mm (max 8 mm) su 759 vertici.
"""
import bpy, numpy as np, mathutils

SRC_HAIR = r"C:\Users\utente\Documents\Lyra_Assets\Lyra_Capelli_RosaPerla.blend"
HAIR_OBJ = "Lyra_Capelli_RosaPerla"
KAT_NPY = r"C:\path\to\Kat_for_Genesis_9_Mesh.npy"   # <- da impostare
BODY = "Genesis 9 Mesh"
EYES = "Genesis 9 Eyes Mesh"
RIG = "Genesis 9"

# 1) Append (non Link, non riconversione)
if HAIR_OBJ not in bpy.data.objects:
    with bpy.data.libraries.load(SRC_HAIR, link=False) as (df, dt):
        dt.objects = [n for n in df.objects if n == HAIR_OBJ]
    col = bpy.data.collections.new("Lyra2_Capelli")
    bpy.context.scene.collection.children.link(col)
    for o in dt.objects:
        col.objects.link(o)
hair = bpy.data.objects[HAIR_OBJ]

# 2) Corrispondenza cranio Kat -> Lyra (stessi indici di vertice)
kat = np.load(KAT_NPY)
body = bpy.data.objects[BODY]
co = np.empty(len(body.data.vertices) * 3)
body.data.vertices.foreach_get('co', co)
co = co.reshape(-1, 3)
M = np.array(body.matrix_world)
lyr = co @ M[:3, :3].T + M[:3, 3]
eye_top = max(v.co.z for v in bpy.data.objects[EYES].data.vertices)
idx = np.where(lyr[:, 2] > eye_top + 0.005)[0]
idx = idx[np.abs(lyr[idx, 0]) < 0.2]
A, B = kat[idx], lyr[idx]

# 3) Similitudine di Umeyama
ma, mb = A.mean(0), B.mean(0)
Ac, Bc = A - ma, B - mb
U, S, Vt = np.linalg.svd(Bc.T @ Ac / len(A))
D = np.eye(3); D[2, 2] = np.sign(np.linalg.det(U @ Vt))
R = U @ D @ Vt
s = np.trace(np.diag(S) @ D) / (Ac ** 2).sum(1).mean()
t = mb - s * R @ ma
err = np.linalg.norm((s * (R @ A.T)).T + t - B, axis=1)
print("scala", round(s, 4), "t", t.round(4), "scarto medio mm", round(err.mean() * 1000, 2))

# 4) Applica all'oggetto (una sola volta!)
F = (mathutils.Matrix.Translation(t) @ mathutils.Matrix(R.tolist()).to_4x4()
     @ mathutils.Matrix.Diagonal((s, s, s, 1)))
hair.matrix_world = F @ hair.matrix_world
bpy.context.view_layer.update()

# 5) Parent all'osso head mantenendo la posizione
rig = bpy.data.objects[RIG]
mw = hair.matrix_world.copy()
hair.parent = rig
hair.parent_type = 'BONE'
hair.parent_bone = 'head'
bpy.context.view_layer.update()
hair.matrix_world = mw
print("parent:", hair.parent.name, hair.parent_bone)

# Verifica consigliata: le radici devono stare a circa 0 mm dallo scalpo (media −0,5 mm
# il 2026-11-22). Una quota di punti "dentro" la mesh base (~16 %) è normale: è identica
# sull'originale di Kat ed è dovuta alla superficie suddivisa, più interna della gabbia.
