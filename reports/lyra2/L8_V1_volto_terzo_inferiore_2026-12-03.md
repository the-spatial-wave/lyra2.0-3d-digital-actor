# L8-V1 — Terzo inferiore del volto: varianti A e B (Fable, 2026-12-03)

> Approvazione dell'utente: analisi V0 e proposta V1 (03/12). **Nessuna modifica al Basis, al MASTER v11, alla REALTIME v75, ai GLB o al viewer. Nessun GLB v34.** ✅ verificato · 💡 proposto · ❓ non verificato.

## 1. File
- **`blender/realtime/lyra2_REALTIME_v76_volto_wip.blend`** (copia sperimentale da v75, salvata con le chiavi a 0). Contiene:
  - `Genesis 9 Mesh`: shape key **`LYRA_V1_A`** e **`LYRA_V1_B`**, relative al Basis, valore 0. Si valutano **una alla volta** (A = 1 oppure B = 1; mai entrambe).
  - `Lyra_Capelli_Cards`: chiavi omonime (5.568 vertici seguono la pelle entro 12–40 mm, max 7,2 mm) per non lasciare ciocche sospese sulla guancia.
  - camere `V1_cam_front / _34 / _profilo` (100 mm a 1 m, puntate fra occhi e bocca).
  - impostazioni di render salvate nel file (diverse dalla v75, stato verificato a fine lavoro con il file non modificato dopo il salvataggio): SubSurf con `show_render` spento, esposizione −0,6, Cycles GPU 64 campioni + denoising, camera attiva `V1_cam_34`, risoluzione 700×900, percorso di output che punta alla cartella temporanea della sessione. Sono solo per i confronti; da ripristinare o ignorare quando la chiave scelta passerà su un file ufficiale.
  - ⚠️ Le chiavi sui capelli sono un aiuto per il confronto: in un eventuale GLB il viewer azzera le influenze a ogni frame, quindi andrebbero **cotte** nella geometria (o rimosse) in fase di export. Non è un problema oggi: nessun export previsto.
- Copia di analisi V0 conservata: `blender/checkpoints/lyra2_REALTIME_v75_copia_analisi_volto_2026-12-03.blend`.
- Script: `docs/scripts/VOLTO_V1_chiavi_AB.py` (costruzione delle chiavi), `docs/scripts/VOLTO_V1_setup_render_mosaico.py` (camere, render, misure, mosaici), `docs/scripts/BLENDER_MCP_socket_client.py` (client per il socket del Blender MCP). Lo script delle chiavi legge i delta DAZ da un file `daz_face_morphs.npy` copiato in `docs/scripts/VOLTO_V1_daz_face_morphs.npy` (si rigenera anche dai `.dsf` di `Head Asymmetry`, sezione iniziale dello stesso script); i render sorgente (36 PNG) sono anch'essi temporanei, i mosaici in `reports/` sono la copia durevole.
- Hash ricontrollati a fine lavoro: v75 `0dff87e8ca564bff`, MASTER v11 `b4568383a79db97c` ✅.

## 2. Come sono fatte le chiavi ✅
Delta = morph DAZ di forma (`Head Asymmetry`, solo vertici, senza formule sulle ossa; ordine dei vertici verificato con `cheekPuff`, errore 0,0001 mm) + quattro campi morbidi procedurali (restringimento laterale della mandibola, incavo sotto lo zigomo lungo la normale, leggero rilievo dello zigomo, raccordo mento–mandibola), il tutto moltiplicato per una maschera: pieno sotto gli zigomi, zero dall'orbita in su, dissolvenza verso il collo (1,44–1,47 m) e verso orecchie/nuca; **labbra** (ellisse attorno alla bocca) e **palpebre/occhi** (raggio 20–30 mm dal centro dell'occhio) escluse.

| | A · conservativa | B · più vicina alla Lyra AI |
|---|---|---|
| DAZ FaceHeart / FaceRound / FaceSquare / CheekSize | +0,30 / −0,30 / −0,60 / −0,30 | +0,50 / −0,50 / −1,00 / −0,50 |
| Restringimento laterale della mandibola | 2,5 mm | 4,5 mm |
| Ampiezza dei termini procedurali: incavo / rilievo zigomo / raccordo mento | 0,8 / 0,6 / 0,4 mm | 1,4 / 1,0 / 0,7 mm |
| Spostamento massimo · vertici mossi | 4,3 mm · 1.613 | 7,5 mm · 1.719 |
| **Risultato netto** nella zona dell'incavo (media lungo la normale, tutti i termini insieme: DAZ + restringimento + incavo) | −3,0 mm | −5,3 mm |
| **Risultato netto** sullo zigomo (media lungo la normale, \|x\| 50–62 mm) | ≈ 0 (−0,05 mm) | ≈ 0 (−0,11 mm) |

Larghezze misurate **davanti alle orecchie** (vertici con y < −15 mm, cioè solo il viso), in mm:

| | originale | A | B |
|---|---|---|---|
| Sotto gli zigomi (z 1,55) | 149,0 | 143,4 | 139,0 |
| A livello della bocca | 137,1 | 131,2 | 126,6 |
| 15 mm sotto la bocca | 119,2 | 112,8 | 107,9 |
| Mento (z 1,49 / 1,48) | 93,1 · 75,6 | 87,9 · 73,8 | 83,8 · 72,3 |
| Zigomi (z 1,573) | 152,3 | 152,4 | 152,4 |

Silhouette frontale **completa** (testa intera, orecchie comprese): a livello della bocca 137,1 → 131,2 (A) / 128,4 (B); 15 mm sotto la bocca 119,2 → 113,6 / 110,2; zigomi, sotto zigomi e mento invariati, perché lì la silhouette è data da orecchie e collo, non dalla guancia.

⚠️ Nota onesta: ✅ misurato, lo zigomo **non sporge di più**: il termine "rilievo dello zigomo" è compensato dagli altri termini (💡 più probabilmente dai pesi negativi di CheekSize e FaceRound, non verificato termine per termine). La maggiore definizione che si legge nei render viene solo dall'incavo sotto lo zigomo (−3,0 / −5,3 mm), cioè per contrasto. Uno zigomo davvero più alto o sporgente sarà un intervento a parte (V2).

## 3. Verifiche ✅
- Labbra, palpebre, zona sopra gli occhi, collo sotto 1,44 m: **0,000 mm** in entrambe le varianti. Occhi, ciglia, sopracciglia, lacrima: pelle vicina ferma (0 mm) → nessuna chiave necessaria.
- Bocca interna: distanza minima fra la mesh Mouth e la **pelle effettivamente mossa** dalle chiavi, calcolata a riposo, con jawOpen 0,7 e con il sorriso D (combinazione lineare come nel GLB): 1,83–2,15 mm, **identica** con originale, A e B (le chiavi non avvicinano la guancia ai denti).
- Raccordo verso l'orecchio: spostamento medio sulla mandibola laterale (|x| > 55 mm) pieno davanti (y < −12 mm), in dissolvenza nella fascia ±12 mm, **0 mm** dietro (y > 12 mm): nessun gradino davanti all'orecchio, confermato dai render senza capelli.
- Topologia, ordine dei vertici, rig, pesi, 66 morph ARKit/visemi: intatti (solo chiavi aggiunte).
- Continuità: differenza massima del delta fra vertici adiacenti 1,7 mm (A) / 2,9 mm (B) su uno spigolo di 8,4 mm della guancia; nessuno scalino visibile nei render.
- `jawOpen` 0,7 e sorriso D con A e B: deformazione coerente (chiave additiva, pivot della mandibola invariato), vedi ultime righe del mosaico.
- Render: Cycles GPU, 64 campioni, SubSurf spento (= superficie del GLB), stessa camera, luce ed esposizione per le tre colonne 3D.

## 4. Mosaici
- `reports/lyra2/L8_V1_volto_terzo_inferiore_mosaico_2026-12-03.png`: 12 righe (neutro frontale/¾/profilo · riposo frontale/¾ · sorriso D frontale/¾ · jawOpen 0,7 · le 4 righe senza capelli) × 4 colonne (Lyra AI · originale · A · B). La colonna "Lyra AI" è vuota dove non esiste un fotogramma confrontabile (riposo ¾, D ¾, jawOpen, righe senza capelli).
- `reports/lyra2/L8_V1_volto_terzo_inferiore_neutro_2026-12-03.png`: solo le tre righe del neutro.
- `reports/lyra2/L8_V1_volto_terzo_inferiore_senza_capelli_2026-12-03.png`: capelli nascosti (frontale, ¾, profilo, jawOpen ¾) per leggere mandibola, raccordo con l'orecchio e linea mandibola–mento–collo senza occlusioni.
- Riferimenti: frontale = `lyra2_face_transfer_source_v01.png`; ¾ = video 1 a 24,5 s; profilo = video 2 a 44,5 s; riposo = video 5 a 0,4 s; sorriso = video 5 a 2,9 s (fotogrammi a bassa risoluzione, solo per il confronto d'insieme).

## 5. Nota artistica 💡
A e B agiscono solo sul contorno: l'effetto si legge nel frontale e nel ¾ (mandibola e guancia bassa), poco nel profilo. B è la più vicina alla "V" morbida della Lyra AI senza rendere il mento appuntito; A è quasi impercettibile da sola, ma più sicura. Se B dovesse sembrare ancora timida, una variante C più spinta si ottiene con gli stessi parametri (restringimento 6–7 mm). Il resto della distanza dal riferimento sta in zigomi veri (rilievo), luce, occhi e labbra (V2–V4), non toccati qui.

## 6. Prossimo passo
Scelta dell'utente fra originale, A, B (o C da preparare). Poi: eventuale port della chiave scelta sul MASTER (stesso ordine di vertici) e GLB v34 di prova, solo con approvazione.

## 7. Seguito
Variante C ("soft heart", richiesta dall'utente dopo il rifiuto estetico di A e B): `reports/lyra2/L8_V1C_volto_soft_heart_2026-12-03.md`.
