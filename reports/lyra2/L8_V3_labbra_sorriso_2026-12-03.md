# L8-V3 — "Natural lips & smile": risultato (Fable, 2026-12-03)

> Approvazione dell'utente (03/12): eversione marcata ma in **una sola chiave regolabile 0–1**, angoli a riposo +1,5 mm in geometria, correttivo del sorriso sì, materiali labbra e denti sì. Eseguito in una nuova copia **v79** a partire da v78. Nessuna modifica a MASTER v11 / REALTIME v75 / v32 / v33 / viewer / texture originali; nessun GLB. ✅ verificato · 💡 proposto · ❓ non verificato.
> Proposta e misure di partenza: `L8_V3_proposta_labbra_sorriso_2026-12-03.md`.

## 1. File ✅
- **`blender/realtime/lyra2_REALTIME_v79_labbra.blend`** (hash `a884568f1a8e6921`, tutte le chiavi a 0; costruito in quattro passate, l'ultima è quella descritta qui). Nuove su `Genesis 9 Mesh`, relative al Basis:
  - `LYRA_V3_labbra` — chiave di identità, slider 0–1 (381 vertici, max 1,80 mm);
  - `LYRA_V3_sorriso_angoli` — correttivo del sorriso, +2,0 mm sulle commessure (429 vertici), **indipendente**, da usare solo nelle ricette D/E (per nome, nel secondo argomento di `sym()` della pagina di prova, come `jawOpen`).
  - Camera `V3_cam_bocca` (100 mm, 0,42 m dalla rima) per i confronti.
- Texture: nuova cartella **`exports/glb/textures_v13_V3/`** con copie `head_d_v3.jpg`, `head_r_v3.jpg`, `mouth_d_v3.jpg`, `mouth_r_v3.jpg`; i materiali `Head`, `Mouth`, `Teeth` di v79 puntano lì. Le cartelle `textures_v11_L3b` e `textures_v12_V2` sono intatte (dimensioni e date invariate).
- Mosaico: **`reports/lyra2/L8_V3_labbra_sorriso_2026-12-03.png`** (chiave 0 / 0,65 / 1 a riposo e nel sorriso D con i nuovi materiali; D senza correttivo; volti; riferimenti). Misure: `L8_V3_labbra_sorriso_misure_2026-12-03.json`.
- Script: `docs/scripts/VOLTO_V3_chiavi_texture_v79_passo1.py` (texture, materiali, camera, prima versione delle chiavi), `VOLTO_V3_chiavi_ricalibrate_v79.py` (versione finale delle chiavi, verifiche, render), `VOLTO_V3_mosaico.py`, `VOLTO_V3_diag_roughness_colorspace.py`.

## 2. Come è costruita `LYRA_V3_labbra` ✅
Regione labbra 539 vertici (rima 107, interni 242, vermiglio dalla tonalità della texture: 40 sup. / 78 inf.). Termini 1–4 azzerati sulla **superficie interna** (dietro il contatto locale della rima) e sulla cavità; il termine 5 entra nell'interno solo nella piega della commessura (dissolvenza 3→8 mm):
1. morph DAZ LipUpper/LowerThickness ×0,8, solo davanti al contatto, con dissolvenza verso la rima (1→6 mm); nella banda del bordo superiore la loro componente verticale è tolta (il bordo lo governa il termine 3);
2. **eversione** lungo la normale orizzontale, profilo sin(πt) dalla rima al bordo, spenta verso le commessure (14→21 mm), **calibrata sul picco in avanti totale al centro** (DAZ + eversione): sup. **1,51 mm**, inf. **1,21 mm** (richiesti 1,5 / 1,2; ampiezze 1,04 / 1,22 mm; il DAZ da solo dava 0,59 / 0,44);
3. **bordo superiore** +0,8 mm (calibrato: 0,81 misurato), banda che sfuma fino a 5 mm sopra il bordo;
4. **arco di Cupido**: due picchi a |x| ≈ 6 mm, +0,6 mm sopra il bordo (1,40 mm totali misurati);
5. **angoli a riposo** +1,5 mm, gaussiana r 6 mm sulle commessure vere (vertici 4387 / 16252); la piega della commessura sale intera (mucosa entro 3 mm dalla commessura 1,5 mm, dissolta a 0 a 8 mm).

Misure della chiave a 1: picco in avanti 1,51 (sup.) / 1,21 mm (inf.); bordo +0,81; Cupido +1,40; angoli +1,50 / +1,50; naso (z > 1,545) 0,001, mento (z < 1,495) 0. **Scostamenti dichiarati da "preserva rigorosamente"**: la superficie interna è a 0,000 mm ovunque **tranne** nella piega delle commessure (max 1,50 mm entro 3 mm dalla commessura, che sale con l'angolo: altrimenti l'angolo non si alza); i sei vertici di contatto della rima si muovono in assoluto ≤ 0,23 mm (e **insieme**: distanza relativa Δ 0 in tutti i test, §4); un vertice della rima vicino alla commessura (16287) sale di 1,25 mm con l'angolo. Continuità: scalino massimo della chiave 1,17 mm su uno spigolo di 3,3 mm (labbro inferiore laterale, vertice 14780); **con il correttivo sommato** 2,78 mm su 2,8 mm, ma sul bordo fra la piega della commessura e la cavità (vertici 3693–4440, interni, dentro la bocca): nel ritaglio ingrandito del sorriso D a 1 non si vede nulla. Nessun'altra mesh entro 30 mm dai vertici mossi (ciglia, sopracciglia, capelli, lacrima: nessuna chiave follower necessaria).

Passate precedenti scartate: (1) il termine DAZ alzava da solo il bordo di 1,17 mm e sommato al +0,8 dava 1,98 mm con una piega scura sopra il labbro, e gli angoli non salivano perché le commessure risultavano "interne"; (2) taglio netto dell'interno a 4 mm dalla commessura (scalino) ed eversione sotto obiettivo (0,94 / 0,89 mm); (3) **le mappe di roughness V3 erano state assegnate come sRGB** invece che Non-Color (il nodo le leggeva ≈ 0,09 sulle labbra e tutto il volto e i denti risultavano più lucidi): i render e il mosaico sono stati rifatti con il tag corretto, **ma il tag è stato impostato dopo il salvataggio: nel file v79 su disco `head_r_v3.jpg` e `mouth_r_v3.jpg` risultano ancora sRGB** (scoperto il 03/12 sera durante V4; v79 non viene riaperto in scrittura perché approvato, la correzione è in v80). Chi riusa v79 deve impostare Non-Color su quelle due immagini. I valori nei file sono giusti in entrambi i casi (lettura byte grezza verificata).

## 3. Materiali ✅ (copie)
- Labbra (`head_d_v3.jpg`): maschera dal vermiglio (tonalità < 9° o > 354°, saturazione > 0,15, nel riquadro UV del vermiglio, sfumata 3 px; 26.635 px): **S +0,10, V ×0,92, 30 % verso il corallo** (0,78 · 0,45 · 0,45); roughness labbra **0,48 → 0,34** (valori grezzi nei pixel modificati, media con la sfumatura di 3 px; 0,32 nel pieno della maschera; mappa `head_r_v3.jpg` in **Non-Color**).
- Denti (`mouth_d_v3.jpg`, maschera denti V > 0,45 e S < 0,30 nel riquadro UV `Teeth`): S ×0,65, V ×1,12 → colore medio (0,73 · 0,58 · 0,57) → **(0,81 · 0,70 · 0,69)**: più chiari e meno grigi, non bianchi; roughness denti 0,07 → 0,35 (come nella proposta L8_V3; era molto lucida); `mouth_r_v3.jpg` in **Non-Color**.
- Non fatto: lo scurimento del 10 % della rima proposto in L8_V3 (la rima è già leggibile con il nuovo contrasto; da aggiungere solo se lo chiedi).

## 4. Verifiche essenziali ✅ (combinazione lineare delle chiavi = comportamento del GLB)
Confronto base (C + sopracciglia −2 mm) contro **base + V3 a 1** (e + correttivo a 1 per D/E). Valori in mm; Δ = differenza rispetto alla base.

| Test | contatto rima 2870–2871 | apertura al centro | **min labbra–denti** | denti sup. vs labbro |
|---|---|---|---|---|
| riposo | −0,02 · Δ 0 | −0,87 · Δ 0 | 1,95 · **Δ 0** | 0,22 · Δ 0 |
| PP | −2,28 · Δ 0 | −2,72 · Δ −0,01 | 1,04 · **Δ 0** | −0,70 · Δ 0 |
| FF | 6,18 · Δ 0 | 6,11 · Δ 0 | 1,52 · **Δ 0** | 2,96 · Δ +0,01 |
| sil | 0,08 · Δ 0 | −0,90 · Δ −0,01 | 2,02 · **Δ 0** | −0,11 · Δ +0,01 |
| mouthClose | −29,44 · Δ 0 | −29,44 · Δ 0 | 0,84 · **Δ 0** | −12,83 · Δ +0,01 |
| aa / O / U / E | Δ ≤ 0,001 | Δ ≤ 0,01 | 2,37 / 1,77 / 4,43 / 2,94 · **Δ 0** | Δ ≤ 0,01 |
| jawOpen 0,7 | 19,39 · Δ 0 | 17,87 · Δ 0 | 1,98 · **Δ 0** | −0,07 · Δ +0,01 |
| sorriso D (V3) | 5,09 · Δ 0 | 4,85 · Δ 0 | 0,90 · **Δ 0** | 6,70 · Δ 0 |
| sorriso D + correttivo | Δ +0,004 | 4,79 · Δ −0,06 | 0,90 · **Δ 0** | 6,75 · Δ +0,05 |
| sorriso E (V3) | 7,21 · Δ 0 | 6,96 · Δ −0,01 | 0,58 · **Δ 0** | 8,33 · Δ 0 |
| sorriso E + correttivo | Δ +0,005 | 6,91 · Δ −0,06 | 0,58 · **Δ 0** | 8,38 · Δ +0,05 |

Il vertice di minima distanza è lo stesso prima e dopo in ogni test (es. 16312 in D/E/mouthClose, interno, 12,9 mm dalla commessura). Contatti della rima (relativi), visemi PP/FF/sil/mouthClose e vocali: identici alla base entro 0,01 mm; con il correttivo gli unici scostamenti > 0,01 sono l'apertura al centro (−0,06) e il bordo del labbro superiore rispetto agli incisivi (+0,05) in D/E. `mouthClose` è stato provato da solo a 1 (−29 mm: non è una posa reale, serve solo a vedere che la chiave non cambia la distanza dai denti). Esposizione dei denti nei sorrisi invariata (il correttivo alza gli angoli, non il labbro superiore al centro).

## 5. Lettura artistica 💡
- A 1: labbra più piene e tridimensionali, arco di Cupido leggibile, angoli non più "tristi" a riposo, lucido morbido (roughness 0,32: sheen, non vernice); nessun effetto filler (spostamento massimo 1,8 mm, profilo continuo). 0,65 è una via di mezzo credibile se 1 sembra troppo. Se vuoi labbra più "bagnate" come nel riferimento, basta scendere a 0,25 di roughness nella stessa maschera.
- Il correttivo nel sorriso D alza visibilmente le commessure (confronto "D chiave 1 senza correttivo" nel mosaico); le ricette D/E approvate restano valide: basta aggiungervi `LYRA_V3_sorriso_angoli` (0,65–1) e `LYRA_V3_labbra` secondo l'intensità scelta.
- Resta, rispetto alla Lyra AI, la distanza data da pelle/luce (V4) e dal vermiglio inferiore del riferimento, più scuro al bordo.

## 6. Limiti e cose da sapere
- Anteprime Cycles a 24 campioni; luce/esposizione dei confronti V1–V2.
- Le chiavi vanno **cotte nel GLB** (il viewer azzera i morph sconosciuti): nessun GLB generato, come richiesto. Ordine consigliato quando si esporterà: Basis + C + V2 + V3 cotte nella geometria, correttivo come morph target con nome stabile.
- Hash ricontrollati a fine lavoro: v75 `0dff87e8ca564bff`, MASTER v11 `b4568383a79db97c` (invariati); v78 `839b1969048ee13c` (ultima scrittura 15:46, cioè la sua creazione: non riaperto in scrittura).
- CLAUDE.md §2 aggiornato: occhi **verde-grigi** (V2), con storico Iris_13 / Iris_09.

## 7. Decisione dell'utente (03/12, sera) e prossimo passo
- **Geometria V3 approvata** come base sperimentale (chiavi `LYRA_V3_labbra` e `LYRA_V3_sorriso_angoli` di v79; intensità da fissare in V4).
- **Texture delle labbra non definitiva**: nel mosaico risultano troppo pallide, uniformi e leggermente secche rispetto alla Lyra AI. Da correggere **in V4, insieme a pelle e incarnato**, valutando insieme diffuse, normal e roughness, senza toccare la geometria e senza render dedicati solo alle labbra. Criteri: colore più caldo, rosa-corallo naturale; minore differenza cromatica fra labbro superiore e inferiore; transizione morbida vermiglio–pelle; microtexture naturale, non secca; riflessi delicati da labbra idratate; roughness indicativa 0,25–0,30, da giudicare a vista; maschera UV precisa, senza irregolarità cromatiche.
- Tutte le funzionalità V3 restano come sono. Le `head_d_v3.jpg` / `head_r_v3.jpg` attuali sono quindi un **passaggio intermedio**: V4 le sostituirà con nuove copie (`textures_v14_V4`), senza modificare queste.
