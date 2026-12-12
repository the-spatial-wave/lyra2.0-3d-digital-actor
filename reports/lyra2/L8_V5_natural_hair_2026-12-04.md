# L8-V5 — Natural Hair: V5-1 mappe + V5-2 A/B nella pagina di prova (2026-12-04)

Stato: **in attesa di approvazione estetica.** Proposta: `docs/L8_V5_natural_hair_proposta_2026-12-04.md`, approvata con l'opzione A.

Non sono stati creati né modificati: GLB, file Blender (nessuna v83, nessun GLB v35), geometria, UV, normali personalizzate, card, atlante v08d, viewer ufficiale. L'Expression Editor e il preset `sorriso__denti_` restano intatti.

## 1. V5-1 — mappe (✅ generate)
Script: `docs/scripts/V5_1_mappe_capelli.py` (Blender in background, numpy).
- **Sorgenti** (sola lettura): l'atlante in uso `capelli_atlas_v08d_lisci_d.png` e il suo render grezzo `…_raw.png`, cioè i fili veri del MASTER, con lo **stesso layout**.
- **Direzione dei fili**: nell'atlante i fili sono verticali (v = lungo il filo). Il "campo dei fili" combina:
  - rumore procedurale stirato lungo v, con leggera deriva;
  - la struttura reale del render grezzo (passa-alto in u, sfocato lungo v).

  Colore, alpha, normali e roughness seguono quindi la stessa direzione dei fili.

| File (`exports/glb/textures_v15_V5/`, copie WebP in `web/lyra-slice/public/v5/`) | Contenuto | Dimensione |
|---|---|---|
| `capelli_v5_d` (**colore + alpha nello stesso atlante**) | Fibre chiare/scure (±15 %/σ) con tinta appena più calda su quelle chiare. Ombra fra le ciocche (accanto ai vuoti, −30 %). Radici più scure (−16 % sul primo 18 %). Media di ogni riga riportata all'originale | 2048² RGBA · WebP 1,22 MB |
| `capelli_v5_n` | Normal map tangente: rilievo dei fili (dH/du) + **ciocca tonda** attraverso la colonna (inclinazione ±0,42; strato interno ±0,2). Convenzione glTF | 2048² · WebP 0,16 MB |
| `capelli_v5_orm` (**packing**) | R = occlusione (`aoMap`, solo luce ambiente), G = roughness 0,32–0,70 (fili più lucidi, punte e strato interno più ruvidi), B libero | 1024² · WebP 0,06 MB |

**Controlli** (`reports/lyra2/V5_1_mappe_capelli.json`):
- **Copertura alpha**: 0,494 → 0,507 (+2,6 %). Radici uguali o più dense in ogni colonna (es. colonna 3: 0,648 → 0,690). **Nessuna perdita di densità.**
  - Le zone semitrasparenti (bordi delle ciocche, punte) diventano **fibre** con la stessa copertura media: niente più sfumature che, con alpha clip, producevano bordi netti.
- **Colore medio** (sRGB, pesato con alpha): v08d 0,902/0,582/0,486 → V5 0,885/0,572/0,480. Circa −2 %, dovuto solo all'ombra delle radici; tinta invariata.
- **Layout**: stesso atlante e stesse colonne. I pixel con la stessa occupazione (alpha > 0,1) sono l'85 %: la differenza è nei bordi resi a fibre.

## 2. V5-2 — A/B nella pagina di prova (✅ verificato sul PC)
`src/test-v33.jsx` (copia di sicurezza `backup/test-v33_pre_V5_2026-12-04.jsx`).
- **Selettore "Capelli: v34 (rif.) / V5 Natural"** sul PC, "Capelli v34 ⇄ V5" in VR, oppure `?hair=v5`. Indipendente da modello e luce; si conserva anche dopo il cambio v33/v34.
- **V5** applica al materiale caricato `map` (colore+alpha V5), `normalMap` (scala 1/−1 come il GLTFLoader), `roughnessMap` e `aoMap` (ORM), con `roughness` 1.
  - Alpha clip 0,1, alpha-to-coverage e DoubleSide restano come prima.
  - Three gestisce il retro delle card (normal map con `faceDirection`) senza tangenti nel GLB.
  - **v34** ripristina esattamente il materiale originale.
- **Diagnostica**: riga info `v34 · capelli V5 · luce …`; tabellone VR `cap V5`.
- **Mosaico** `reports/lyra2/L8_V5_capelli_AB_mosaico_v1_2026-12-04.jpg` (fronte, tre quarti, retro × v34/V5 × V4.1/Originale). Lettura 💡:
  - V5 mostra fili e ciocche separate, bordi delle card meno netti e più profondità sul retro.
  - Riflessi morbidi, senza effetto plastica.
  - Con la V4.1 il colore appare un po' più chiaro e rosato: è la componente speculare sulle ciocche inclinate.
  - Il miglioramento è visibile ma moderato: le onde a gradini della geometria restano.
- **Prestazioni e memoria**:
  - PC 103 → 99 FPS: indicativo, nessuna misura sul Quest.
  - VRAM 💡 circa **+28 MB** (normali 2048² con mipmap ≈ 22 MB + ORM 1024² ≈ 6 MB). Il colore sostituisce l'atlante attuale con le stesse dimensioni.
  - Nella pagina A/B l'atlante originale resta in memoria.
- ❓ Non verificati: resa e FPS sul Quest 3 (la diagnosi FPS esistente non ha ancora la dimensione "capelli"), giudizio estetico.

## 3. Regolazioni possibili dopo il tuo giudizio (parametri in testa allo script, nessun lavoro nuovo)
- Fibre: più marcate (`fiber`) o più morbide.
- Profondità: ombra fra le ciocche (`gapAO`) e radici (`rootAO`).
- Volume: ciocca più o meno tonda (`tilt`).
- Lucentezza: `rough`, `roughVar`.
- Memoria: normali a 1024² (−17 MB).

## 4. V5.1 — variante (✅ generata e verificata sul PC, in attesa di giudizio estetico)
Richiesta (04/12): V5 migliore della v34, ma prima dell'approvazione serve una variante.
- Fibre più morbide e meno uniformi.
- Più profondità alle radici e negli strati interni.
- Punte bionde luminose.
- Riflessi naturali.
- Zig-zag attenuato tramite texture.

La V5 resta intatta. Stesso script (`V5_VAR=51`), nessun GLB, nessun file Blender, nessun mosaico. File: `capelli_v51_{d,n,orm}` (WebP 1,25 / 0,13 / 0,05 MB).

| Parametro | V5 | V5.1 | Effetto |
|---|---|---|---|
| `fiber` / `mix` | 0,15 / (0,35, 0,30, 0,20, 0,35) | 0,09 / (0,12, 0,30, 0,45, 0,25) | Fibre più morbide, meno "pettinate" |
| `clumpVar` (nuovo) | 0 | 0,10 | Variazione lenta di luminosità fra ciocche: meno uniformità |
| `gapAO` / `rootAO` / `rootLen` | 0,30 / 0,16 / 0,18 | 0,38 / 0,32 / 0,28 | Ombra fra ciocche e radici più profonda |
| `inDark` (nuovo) | 1 | 0,82 | Strato interno (colonne 6–7) più scuro |
| `tipBlond` / `tipFrom` (nuovi) | 0 | 0,55 / 0,6 | Punte verso `F3D0AE` (rampa approvata) |
| `sat` / `hue` | 1 / 0,035 | 1,06 / 0,025 | Corallo un po' più pieno |
| `nStr` / `tilt` / `tiltIn` | 0,55 / 0,42 / 0,2 | 0,40 / 0,30 / 0,15 | Rilievo più morbido; riflessi meno "a nastro" |
| `rough` / `roughVar` | 0,47 / 0,10 | 0,53 / 0,07 | Lucentezza più diffusa, niente plastica |
| `ditherW` / `edgeFib` (nuovo) | 0,18 / 0 | 0,24 / 0,14 | Bordi delle card più sfrangiati: zig-zag meno leggibile |

**Controlli** (`reports/lyra2/V5_1_mappe_capelli51.json`):
- **Copertura alpha**: 0,494 → 0,497.
- **Colore medio** (sRGB): 0,880 / 0,566 / 0,466. È più scuro della V5 per l'ombra di radici e interno; le punte sono più chiare.
- ⚠️ In alcune colonne la copertura alle radici cala di poco (es. colonna 1: 0,627 → 0,589), per effetto delle fibre sui bordi. 💡 Da osservare nel viewer: se l'attaccatura sembra più rada, si riduce `edgeFib`.
- **Pagina di prova**:
  - Selettore **v34 (rif.) / V5 / V5.1** sul PC, `?hair=v51`; in VR "Capelli v34 → V5 → V5.1".
  - ✅ Le 3 texture caricano (200), nessun errore in console.
  - ✅ Il cambio v34 ⇄ V5 ⇄ V5.1 funziona; la v34 ripristina il materiale originale (roughness 0,45, nessuna normal map).
- ❓ Non verificati: giudizio estetico, resa e FPS sul Quest.
- 💡 Sulla preferenza "profondità con la luce originale, volto con la V4.1": le texture non possono separare le due cose. Se serve, il passo successivo sarebbe ridurre solo per il materiale dei capelli il contributo dell'ambiente/speculare della V4.1 (`envMapIntensity`). Non è implementato.
