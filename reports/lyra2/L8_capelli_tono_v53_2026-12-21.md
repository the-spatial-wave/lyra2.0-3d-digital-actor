# L8 — Capelli V5.3: tono più arancio (2026-12-21)

**Richiesta dell'utente**: capelli non più lunghi, «solo forse un tono più arancio» come nel video di riferimento 1 (`references/moodboard/video/lyra2_ref_video1_presentazione.mp4`).

## Misure (colore mediano dei capelli, zona alta, luce V4.1 della Sala)

| | Colore | Tonalità | Saturazione |
|---|---|---|---|
| Video 1 (8 s) | `BE806B` | 15° | 0,44 |
| A — V5.2 (prima) | `B78E7C` | 18° | 0,32 |
| B lieve (`FFE8D8`) | `B78C78` | 19° | 0,34 |
| C medio (`FFD8BE`) | `B78973` | 19° | 0,37 |
| **D deciso (`FFC8A4`) — scelto** | `B88670` | 18° | **0,39** |
| E forte (`FFB890`) | `B8836D` | 18° | 0,41 |

✅ La tonalità era già vicina al video: mancava saturazione. Varianti provate solo in anteprima (colore del materiale), poi scelta **D**.

## Cosa è cambiato
- **Texture V5.3**: `public/v5/capelli_v53_d.webp` = colore V5.2 (PNG senza perdita) × `#FFC8A4` in spazio lineare, lo stesso calcolo dell'anteprima, **pieno su radici e lunghezze e attenuato verso le punte** (richiesta dell'utente «mantieni le punte più chiare»: pieno fino al 55% del filo, nullo dall'85%, raccordo morbido); alfa invariato. Ultimo 10% del filo identico alla V5.2 (`E5C1A1`). `capelli_v53_n.webp` e `capelli_v53_orm.webp` = copie della V5.2. Sorgente PNG in `exports/glb/textures_v15_V5/capelli_v53_d.png`. Script: `web/lyra-slice/scripts/crea-capelli-v53.mjs`. Colore medio della mappa (pesato sull'alfa): `E29177` → `E27754` (con il tono pieno anche sulle punte sarebbe stato `E2714A`).
- **Sala**: V5.3 è il tono predefinito; le scene salvate con `capelli: v52` recitano con la V5.3; nuove schede e copioni da registrazione scrivono `v53`; «📦 Esporta GLB» prende le mappe dei capelli in uso (V5.3). V5.2 resta selezionabile in Archivio → Versioni e provini.
- `quest.html` B1 apre con la V5.3 (B2 = v37 archivio, invariato).
- La lunghezza resta com'è.

## Verifiche
- ✅ PC: la Sala carica `capelli_v53_*`; in alto il colore è quello dell'anteprima D (primo piano `BA8570`, S 0,40); sulle punte (figura intera) S 0,29 contro 0,26 della V5.2 e 0,37 del tono D pieno: restano chiare; «Mi presento» (file con `v52`) resta sulla V5.3; nessun errore nuovo in console.
- ❓ GLB animato con la V5.3: non esportato in questa prova (il server cerca `capelli_v53_*.webp`, presenti).
- ❓ Quest: da vedere nel visore.
- Sito pubblico: invariato finché non si pubblica.
