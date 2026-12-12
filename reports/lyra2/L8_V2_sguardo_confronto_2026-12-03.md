# L8-V2 — Natural eyes: texture sperimentali e confronto (Fable, 2026-12-03)

> Approvazione dell'utente: avvio V2 su C (base sperimentale), con le 4 decisioni: ritintura della texture (no DAZ), iride ×1,22 e ×1,28 a confronto, materiali + ricetta riposo (nessuna geometria delle palpebre, **nessuna `LYRA_V2_palpebre`**), sopracciglia più scure/definite/leggermente più basse. **Nessuna modifica a MASTER v11, REALTIME v75, v76, GLB v32/v33, viewer, `textures_v11_L3b`, `textures_capelli`. Nessun GLB v34. Labbra non toccate.** ✅ verificato · 💡 proposto · ❓ non verificato.

## 1. File
- **`blender/realtime/lyra2_REALTIME_v77_sguardo_wip.blend`** (copia di v76; v76 su disco invariata). Salvato con tutte le chiavi a 0, materiali che puntano alle **copie** delle texture in **`exports/glb/textures_v12_V2/`** (le cartelle v11 restano intatte):
  - `eyes_d_x122.png` (attiva nel file) e `eyes_d_x128.png`; `head_d_v2.jpg`; `eyebrows_d_v2.png`; `eyelashes_d_v2.png`.
  - Nessun nodo di prova: i materiali hanno la stessa struttura di v76 (Principled + immagine), cambia solo l'immagine → compatibili glTF come prima.
  - Chiavi aggiunte: `LYRA_V2_sopracciglia_1mm` e `_2mm` sulle card delle sopracciglia (una alla volta); **18 chiavi** sulle ciglia (§4). Nessuna chiave sul volto.
  - Camere `V2_cam_occhi` (100 mm a 0,42 m) e `V2_cam_occhi34`; collezione `V2_luci_simmetriche` (3 area light, **spente in render**; servono solo al controllo di simmetria).
- Script: `docs/scripts/VOLTO_V2_setup_v77_texture_chiavi.py` (texture, chiavi, camere, luci, salvataggio), `VOLTO_V2_texture_volto_contorno.py`, `VOLTO_V2_texture_occhi_pupilla_fix.py`, `VOLTO_V2_render_confronti.py`, `VOLTO_V2_mosaici.py`, `VOLTO_V2_verifica_v77_luce_simmetrica.py`, `VOLTO_V2_diag_griglia_*.py`, `VOLTO_V2_loop_palpebre_ispezione.py`.

## 2. Texture ✅ (come sono state fatte)
| Texture | Intervento | Parametri |
|---|---|---|
| `eyes_d_x122/x128` | rimappatura radiale dell'iride attorno a ciascun centro (255,253)/(768,254), sclera compressa fra l'iride e 150 px | ×1,22 e ×1,28; limbo 89 px → 109 / 114 px |
| | tinta verde-grigia con sfumatura azzurra verso il bordo, conservando le variazioni locali della texture (hue originale ±) | H = 78° al centro → 102° al bordo (+ 0,5·Δhue locale); S = S₀·0,42 limitata a 0,10–0,20; V = V₀·0,72 (max 0,46) |
| | anello interno caldo, limbo scuro morbido, pupilla invariata | anello (0,50·0,40·0,24) al 40 % nei primi 26 px; limbo gaussiano σ 9 px al 35 %; pupilla conservata fino a 24·K px con bordo morbido 4 px |
| | bordo esterno dell'iride sfumato (nessun cerchio netto) | peso 1 → 0 su 18 px |
| `head_d_v2` | riduzione del trucco scuro esistente (virgola e liner) nella zona occhi: pixel con luminanza < 0,40 portati verso la pelle locale (media mobile 41 px), in rampa da 0 (lum 0,40) **fino al 50 %** (lum ≤ 0,20) | riduzione fino al 50 % (richiesta 40–60 %) |
| | linea ciglia superiore ridisegnata **lungo la sola fila di vertici a contatto con la fessura** (12,9–13,6 mm dal centro del bulbo, eyeBlink > 6 mm, fila UV v < 0,566: 11 vertici a sinistra, 10 a destra), ombra morbida sulla palpebra mobile, margine inferiore (fila UV v > 0,554: 4 + 4 vertici) | linea σ 3,4 px al 62 %; ombra σ 34 px al 10 %; inferiore σ 2,4 px al 20 %; bruno (0,22·0,14·0,11) |
| | ⚠️ Errore corretto durante il lavoro: la prima selezione del margine prendeva 2–3 file di vertici (anche la pelle della palpebra subito sopra il margine, v 0,568–0,578, visibile solo a occhio chiuso): le linee lungo gli spigoli disegnavano una **griglia** che compariva nel blink e nel wink. Diagnosi: ritagli UV e render di controllo con la texture originale (pulita) in `docs/scripts/VOLTO_V2_diag_griglia_*.py`. | |
| `eyebrows_d_v2` | alpha ×1,6 (limitato a 1), colore × (0,60·0,47·0,38) = castano; i peli restano quelli della texture | richiesta ×1,4–1,8 |
| `eyelashes_d_v2` | alpha superiori ×1,22, inferiori ×1,08, colore ×0,85 | richiesta sup ×1,15–1,3, inf ×1–1,15 |

## 3. Sopracciglia: chiavi ✅
`LYRA_V2_sopracciglia_1mm` / `_2mm`: ogni vertice delle card scende di 1 / 2 mm **lungo la pelle** (riproiezione sulla superficie del volto con BVH, mantenendo la distanza originale dalla pelle). Misurato: Δz medio −0,86 / −1,72 mm, spostamento max 1,7 / 2,7 mm. Le 42 chiavi esistenti restano. Sono chiavi **follower**: all'export vanno cotte nella geometria (il viewer azzera le influenze sconosciute).

## 4. Ciglia: chiavi mancanti ✅
Conteggio verificato su tutte le 66 chiavi del volto: la pelle alle radici delle ciglia (vertice di pelle più vicino, entro 4 mm) si sposta di **più di 0,5 mm** in **18** chiavi assenti sulle ciglia. Riconciliazione dei numeri della proposta: l'elenco conteneva 17 nomi ma era etichettato "16" (errore di conteggio), e `viseme_RR` (0,5 mm, esattamente alla soglia) non era stato elencato: 17 + 1 = 18. Tutte e 18 trasferite (delta del vertice di pelle più vicino, come le chiavi dei capelli), valore 0, stesso nome → il viewer le applica da solo:
`browDownLeft/Right` (0,7 mm) · `browInnerUp` (1,2) · `browOuterUpLeft/Right` (1,4) · `cheekSquintLeft/Right` (2,5 inf.) · `eyeLookInLeft/Right` (1,2–1,3) · `eyeLookOutLeft/Right` (1,5) · `eyeSquintLeft/Right` (**3,6 inf.**) · `mouthSmileLeft/Right` (0,6–1,0 inf.) · `noseSneerLeft/Right` (1,8–1,9 inf.) · `viseme_RR` (0,5).
Le ciglia passano da 9 a **27** chiavi oltre al Basis (28 blocchi con il Basis; riletto dal file salvato dopo `revert`: eyeBlink L/R, eyeLookDown L/R, eyeLookUp L/R, eyeWide L/R, viseme_sil + le 18 nuove), 2.028 vertici ciascuna. Blink, wink, lookUp/Down, wide: invariate.

## 5. Confronti (anteprime leggere: Cycles 24 campioni + denoise)
- `reports/lyra2/L8_V2_sguardo_confronto_2026-12-03.png`: riferimenti (face transfer, turnaround) · C materiali originali · V2 ×1,22 · V2 ×1,28, ciascuna **neutra** e con **eyeBlink 0,12**; sotto, volto intero con capelli (ricetta riposo) nelle tre versioni accanto al riferimento AI.
- `reports/lyra2/L8_V2_sguardo_controlli_2026-12-03.png`: sopracciglia 0 (base) · −1 · −2 mm · luce simmetrica (originali vs V2) · controlli ciglia con le nuove chiavi: eyeBlink 1, wink, eyeSquint 1, cheekSquint 1, sorriso D.
- Nelle righe principali del confronto le sopracciglia sono a **0 mm** (chiavi spente); solo la riga dedicata mostra −1 / −2 mm, con la cella 0 mm accanto come base (a ~5 px/mm la differenza è piccola).
- Luce: stesse luci dei confronti V1 (chiave laterale); la riga "luce simmetrica" usa solo le 3 luci `V2_*` frontali speculari **a 1/3 della potenza** (a potenza piena le iridi bruciavano in bianco e il confronto non era leggibile).

## 6. Esito visivo (letto dai render, 24 campioni) ✅
- **Iride**: più grande e verde-grigia chiara in entrambe le varianti; pupilla nera (la prima versione la tingeva di bruno: raggio della pupilla non scalato con K, corretto). ×1,22 resta "umana"; ×1,28 si avvicina di più alla Lyra AI nel rapporto iride/apertura, senza uscire dalla cornea.
- **Occhio a sinistra nell'immagine più chiaro** (iride quasi bianca sotto la chiave laterale): presente anche con i materiali originali e sparisce con la luce simmetrica a 1/3 → è la luce chiave + il riflesso del guscio umido, non la texture ✅ (stessa texture per i due occhi).
- **Tono dell'iride** sotto luce simmetrica: V2 legge grigio-verde **chiaro**, più chiaro del face transfer (V 0,33–0,37); è l'effetto dei limiti richiesti (S 0,10–0,20, V ≤ 0,46) più la riflessione del guscio. 💡 Se la vuoi più piena: V ×0,80 e S +0,05 come primo ritocco, tinta invariata; non misurato.
- **Sopracciglia**: più scure, piene e definite (alpha ×1,6); −1 mm e −2 mm si distinguono poco in questa inquadratura: −2 mm avvicina l'arco all'occhio come nel riferimento senza chiudere lo sguardo.
- **Contorno**: virgola esterna ridotta del 50 %, linea ciglia continua sul margine, ombra morbida; a occhio chiuso (blink 1, wink) la palpebra è pulita dopo la correzione della griglia ✅. Nessun tratteggio.
- **Ciglia**: le inferiori ora seguono eyeSquint, cheekSquint e sorriso D (prima restavano ferme, staccate dalla pelle); blink e wink invariati ✅. Alpha superiore ×1,22 leggibile ma non "finta".
- **Meno spalancato**: con eyeBlink 0,12 (ricetta riposo) + iride più grande la lettura "da bambola" si riduce già senza toccare la geometria; la fessura resta 9,4 mm (nessuna `LYRA_V2_palpebre`, come richiesto).

## 7. Vincoli e verifiche ✅
- Mesh del volto, rig, pesi, 66 morph e visemi: intatti; labbra non toccate; nessuna chiave sul volto.
- Chiavi aggiunte solo su sopracciglia (2) e ciglia (18); valori a 0 nel file salvato.
- Stato salvato di v77 riletto dopo `revert_mainfile` ✅: nessuna chiave diversa da 0; materiali `Eye Left` / `Head` / sopracciglia / ciglia = Principled + immagini (nessun nodo Mix/Math), immagini non impacchettate, percorsi alle copie `textures_v12_V2` (normal/roughness restano in `textures_v11_L3b`); luci `V2_*` con `hide_render` attivo; impostazioni di render salvate = quelle di v76 (64 campioni, `V1_cam_34`, 700×900).
- Hash ricontrollati a fine lavoro: v75 `0dff87e8ca564bff`, MASTER v11 `b4568383a79db97c` (invariati); v76 ultima scrittura 14:34 (salvataggio di C); cartelle `textures_v11_L3b` e `textures_capelli` intatte. v77 salvato alle 15:09 (hash `b38b74218db8e282`); i render successivi non lo hanno sporcato (`dirty False`).
- Le luci di prova `V2_*` restano nel file con `hide_render` attivo; i render di confronto a 24 campioni sono anteprime, non render finali.

## 8. Approvazione (03/12) e seguito ✅
- **V2 approvata dall'utente come base sperimentale**: iride **×1,28**, sopracciglia **−2 mm**, texture V2, 18 chiavi delle ciglia.
- Ritocco richiesto applicato come **post-processo** sulla texture approvata: `exports/glb/textures_v12_V2/eyes_d_x128_ritocco.png` = `eyes_d_x128.png` con, nel solo anello dell'iride (pupilla esclusa, bordi morbidi), **V ×0,80 e S +0,05**. Verificato: differenza 0 fuori dall'iride e nella pupilla; S media 0,153 → 0,203, V media 0,284 → 0,228. `eyes_d_x128.png` e `x122` restano intatte. Nessun render dedicato (richiesta dell'utente); la texture si vede nei volti del mosaico V3.
- **`blender/realtime/lyra2_REALTIME_v78_sguardo_x128.blend`**: copia di v77 con `Eye Left` → `eyes_d_x128_ritocco.png`, tutte le chiavi a 0 (anche `LYRA_V2_sopracciglia_1mm`, conservata). **Ricetta base da qui in poi: `LYRA_V1_C` 1 + `LYRA_V2_sopracciglia_2mm` 1** (le ricette del viewer azzerano le chiavi non nominate: va inclusa in ogni ricetta o cotta all'export).
- Script: `docs/scripts/VOLTO_V2_ritocco_iride_v78.py`. Seguito: `L8_V3_proposta_labbra_sorriso_2026-12-03.md`.
