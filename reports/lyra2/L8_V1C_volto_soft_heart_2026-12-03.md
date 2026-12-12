# L8-V1-C — "Soft heart face": variante C del terzo inferiore (Fable, 2026-12-03)

> Richiesta dell'utente (03/12): A e B non approvate esteticamente (B troppo squadrata e scavata). Variante C dal Basis originale, A e B conservate. **Nessuna modifica al Basis, al MASTER v11, alla REALTIME v75, ai GLB o al viewer. Nessun GLB v34. V2 non avviata.** ✅ verificato · 💡 proposto · ❓ non verificato.
> Contesto e metodo: `reports/lyra2/L8_V1_volto_terzo_inferiore_2026-12-03.md`.

## 1. File
- **`blender/realtime/lyra2_REALTIME_v76_volto_wip.blend`** (salvato con le tre chiavi a 0, capelli visibili). Contiene ora `LYRA_V1_A`, `LYRA_V1_B`, **`LYRA_V1_C`** su `Genesis 9 Mesh` (relative al Basis) e le chiavi omonime sulle card dei capelli (`LYRA_V1_C`: 6.590 vertici seguono la pelle, max 3,7 mm). Si valuta **una chiave alla volta**, mai sommate.
- Impostazioni di render salvate nel file come in V1 (SubSurf render off, esposizione −0,6, camera attiva `V1_cam_34`, 700×900, output nella cartella temporanea): solo per i confronti.
- Script: `docs/scripts/VOLTO_V1C_esplorazione_termini.py` (effetto dei singoli morph), `VOLTO_V1C_candidati.py` (confronto dei set di parametri), `VOLTO_V1C_chiave_C.py` (costruzione + verifiche + salvataggio), `VOLTO_V1C_render_mosaico.py` (render e mosaici a 5 colonne), `VOLTO_V1C_misure_ABC.py` (rilettura delle chiavi salvate). Cache dei delta DAZ: `docs/scripts/VOLTO_V1_daz_face_morphs.npy`.

## 2. Effetto dei singoli termini ✅ (metodo V1, larghezze davanti alle orecchie, y < −15 mm; variazione in mm a peso 1)

| termine | zigomi 1,573 | sotto zig. 1,55 | bocca | −15 mm | mento 1,49 | zigomo netto (normale) | incavo netto (normale) |
|---|---|---|---|---|---|---|---|
| FaceHeart +1 | +0,2 | +0,8 | −0,1 | −0,4 | −0,1 | +0,09 | +0,43 |
| FaceRound +1 | +0,1 | +1,7 | +0,6 | +0,8 | +0,8 | +0,13 | +1,20 |
| FaceSquare +1 | 0 | +1,1 | +2,0 | +2,7 | +0,2 | −0,04 | −0,43 |
| CheekSize +1 | 0 | +0,2 | +0,1 | +0,1 | 0 | +0,23 | +2,12 |
| restringimento mandibola 1 mm (banda V1) | 0 | −1,8 | −2,0 | −2,0 | −1,9 | −0,04 | −0,68 |
| rilievo zigomo V1 (1 mm, maschera V1) | 0 | +0,1 | 0 | 0 | 0 | **+0,25** | +0,03 |
| rilievo zigomo C (1 mm, maschera propria) | +0,3 | 0 | 0 | 0 | 0 | **+0,71** | +0,04 |

Lezioni: (1) i morph DAZ da soli spostano poco le larghezze (≤ 2,7 mm a peso 1); la forma la fa il restringimento procedurale. (2) Il rilievo dello zigomo di V1 era tagliato dalla maschera `w_top` (peso 0,30 alla quota dello zigomo): per C ha una maschera propria che arriva fino a 1,585–1,600 m, sotto l'orbita. (3) L'incavo sotto lo zigomo di A/B veniva per lo più dal restringimento, che in V1 arrivava fino a 1,545–1,575 m: in C la banda finisce più in basso (1,535–1,565 m) e il sotto-zigomo resta quasi libero.

## 3. Parametri di C ✅
Punto di partenza dell'utente → scelta finale dopo il confronto di 5 set (solo misure):

| | partenza (utente) | **C finale** |
|---|---|---|
| FaceHeart / FaceRound / FaceSquare / CheekSize | +0,40 / +0,15 / −0,40 / +0,15 | +0,40 / **+0,20** / −0,40 / **+0,25** |
| Restringimento laterale mandibola | 2,5 mm (banda V1) | **3,0 mm, banda che finisce a 1,535–1,565 m** |
| Incavo procedurale | 0 | 0 |
| Rilievo procedurale zigomo | 1,5 mm | **2,0 mm** (maschera propria) |
| Accorciamento mento | 1,5–2 mm | spinta verticale 1,8 mm centrata sulla **punta vera del mento** (y −50, z 1 476,8 mm), raggio 14 mm |

Perché: con i valori di partenza C era quasi indistinguibile da A (larghezze entro 1,5 mm); la differenza voluta doveva venire da guance piene, zigomo e mento. La prima prova del mento (campo centrato a y −33 mm) alzava il sottomento di 1,8 mm e la punta di solo 0,8 mm: ricentrata sulla punta.

## 4. Risultato misurato ✅ (stesso metodo V1)

| | originale | A | B | **C** | intervallo indicativo |
|---|---|---|---|---|---|
| Zigomi (z 1,573) | 152,3 | 152,4 | 152,4 | **153,0** | 152–154 |
| Sotto gli zigomi (z 1,55) | 149,0 | 143,4 | 139,0 | **146,9** | 144–147 |
| Bocca (z 1,5235) | 137,1 | 131,2 | 126,6 | **130,6** | 129–133 |
| 15 mm sotto la bocca | 119,2 | 112,8 | 107,9 | **112,4** | 110–115 |
| Mento (z 1,49) | 93,1 | 87,9 | 83,8 | **87,5** | 84–89 |
| Mento (z 1,48) | 75,6 | 73,8 | 72,3 | **73,9** | — |
| Zigomo netto lungo la normale (media / max) | — | −0,05 | −0,11 | **+1,55 / +2,03** | +1…+2 |
| Incavo netto sotto lo zigomo | — | −3,0 | −5,3 | **−0,47** | ≥ −1 |
| Punta del mento (risalita del vertice frontale più basso, Δz) | — | +0,4 | +0,6 | **+1,7** | 1,5–2 |
| Spostamento max · vertici mossi | — | 4,3 · 1.613 | 7,5 · 1.719 | **3,7 · 1.544** | |

Tutti gli intervalli sono rispettati. Dalla bocca in giù il contorno frontale di C è entro ~1 mm da quello di A; sotto gli zigomi C è 3,5 mm più larga di A (146,9 contro 143,4) e ha zigomo in rilievo, guance piene e mento più corto: la differenza si legge nel tre quarti e nel profilo più che nel contorno frontale.

## 5. Verifiche tecniche ✅
- Labbra, palpebre, zona sopra gli occhi (z > 1,60), collo (z < 1,44): **0,000 mm**. Pelle vicina a ciglia 0,06 mm, sopracciglia 0,01 mm, lacrima e occhi 0 (il rilievo dello zigomo arriva fino a sotto l'orbita; spostamenti trascurabili, nessuna chiave sulle mesh di contorno).
- Bocca interna vs pelle mossa (min, mm): riposo 1,83 → 1,88; jawOpen 0,7 **2,15 → 2,02**; sorriso D 1,87 → 1,89. Invariata o quasi; nessuna compenetrazione.
- Continuità: differenza massima del delta fra vertici adiacenti 1,5 mm su uno spigolo di 11,4 mm (mandibola laterale accanto al mento, x −36 mm, z 1,489 m); nessuno scalino nei render.
- Raccordo verso l'orecchio: 2,7 mm davanti (y < −12), 1,4 nella fascia ±12, **0** dietro.
- Profilo centrale sotto il mento (z 1,43–1,50), riletto dalla chiave salvata: curva monotona prima e dopo (risalita da 0 al collo a +1,7 mm alla punta), nessun gradino o fossetta; vedi riga "Senza capelli · profilo".
- jawOpen 0,7, ricetta riposo e sorriso D con C, guardati a piena risoluzione: nessuna cresta sotto la palpebra inferiore dove il rilievo dello zigomo si somma al sollevamento della guancia del sorriso; deformazione coerente (chiave additiva, pivot invariato).
- Topologia, ordine dei vertici, rig, pesi, 66 morph ARKit/visemi: intatti. Hash ricontrollati a fine lavoro: v75 `0dff87e8ca564bff`, MASTER v11 `b4568383a79db97c` (invariati) ✅.

## 6. Mosaici (Lyra AI · originale · A · B · C)
- `reports/lyra2/L8_V1C_volto_neutro_ABC_2026-12-03.png`: neutro frontale / ¾ / profilo.
- `reports/lyra2/L8_V1C_volto_senza_capelli_ABC_2026-12-03.png`: senza capelli frontale / ¾ / profilo + jawOpen 0,7 ¾.
- `reports/lyra2/L8_V1C_volto_mosaico_ABC_2026-12-03.png`: tutte le 12 righe (neutro, ricetta riposo, sorriso D, jawOpen, senza capelli).
- Render di originale, A e B riutilizzati da V1 (stessa camera, luce, esposizione); solo C è stata renderizzata di nuovo (12 viste).

## 7. Nota artistica 💡
C è la più morbida delle tre: ovale leggermente a cuore, zigomo presente senza guance scavate, mandibola arrotondata, mento più corto e delicato. Rispetto alla Lyra AI resta la distanza data da occhi, labbra, texture e luce (V2–V4). Se C piace ma sembra timida, la stessa chiave si può spingere (restringimento 3,5 mm, rilievo 2,5 mm): ❓ non misurato; l'unico set a 3,5 mm provato usciva dall'intervallo sotto gli zigomi (148,1 mm) e con 2,5 mm il picco del rilievo supererebbe i 2 mm, quindi servirebbe una banda ancora più bassa. Se invece lo zigomo sembra troppo alto, basta il rilievo a 1,5 mm (misurato: netto +1,06 mm).

## 8. Prossimo passo
Approvazione di C (o indicazioni di ritocco). Poi, solo con approvazione: port della chiave scelta sul MASTER e GLB v34 di prova, e V2 (occhi, sopracciglia, ciglia).
