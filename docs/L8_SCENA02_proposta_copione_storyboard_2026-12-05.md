# SCENA 02 — "Lyra si presenta" · proposta di copione e storyboard (05/12/2026)

> Stato: **superata**. La regia approvata dall'utente (copione definitivo, ripresa continua, nessun gesto) è stata realizzata nel provino 1, **approvato il 05/12**: `reports/lyra2/L8_SCENA02_provino1_2026-12-05.md`. Questa proposta resta come storico (i gesti `mano_al_petto` / `apertura_palmi` sono ancora da valutare).
> Premessa registrata: **SCENA 01 Natural Motion approvata artisticamente dall'utente il 05/12 e considerata conclusa** (nessun confronto, analisi o modifica ulteriore).
> Configurazione: GLB v34 · luce V4.1 · capelli V5.2 + `v1_ok_rifinito` · sorriso `sorriso__denti_`. Solo pagina di prova `test-v33.html`.

## 1. Cosa si riusa (✅ verificato che esiste)

| Sistema | Dove | Uso in SCENA 02 |
|---|---|---|
| Scene Player a 5 tracce (camera PC, corpo, espressioni, testa, occhi) | `src/l8-scene-player.js` | struttura della scena, + **1 traccia nuova `parlato`** |
| Voce Sara (Kokoro `if_sara`, locale) + timeline fonemi | `public/l7a/sara/*.wav` + `.timeline.json`, script `docs/scripts/L7A_tts_piper_kokoro.py` | audio e tempi della scena |
| Bocca "Mista" + Vita nel parlato (Sobria / Espressiva) | file protetti `lipsync*.js`, `speech-life.js` (solo lettura, non si toccano) | lip-sync e micro-vita durante le battute |
| Ricette volto `riposo`, `pensierosa`, sorriso asimmetrico | `src/l8-p01-face.js` | espressioni nelle pause |
| Preset `sorriso__denti_` (Expression Editor) | `reports/lyra2/expr_presets/` | sorriso finale, **solo a bocca libera** |
| Pose `P01_B1_R22`, `P01_B3_a`; gesti `mano_al_mento`, `rilascio_mento` | `test-v33.jsx`, `public/scene/gesti.json` | posa di base e "pensiero" |

## 2. Copione (versione A consigliata, ≈ 16–18 s)

Durate stimate su Sara (it01: 20 parole in 6,21 s). Testo tutto modificabile: è una bozza, la parola finale è tua.

| # | Battuta | Intenzione |
|---|---|---|
| B1 | «Ciao… sono Lyra.» | calda, semplice; pausa dopo il nome |
| B2 | «Sono un'attrice digitale: ho una voce, un volto… e da oggi anche le mani per raccontare.» | leggera ironia sull'ultima parte |
| B3 | «Vivo tra il web e la realtà virtuale, e sto imparando, scena dopo scena.» | pensierosa → convinta |
| B4 | «Questa è la mia prima scena parlata. Ti va di vederla nascere con me?» | invito, sorriso pieno alla fine |

**Alternative**
- **A-corta** (≈ 10 s, per social): solo B1 + B2 + «Ti va di conoscermi?».
- **R (riuso, costo zero)**: frase già generata `it01` (6,21 s) «Buongiorno, sono Lyra. Benvenuti a bordo: possiamo fare un viaggio favoloso, passo dopo passo, verso il futuro.» — nessuna nuova sintesi; utile come prova tecnica della traccia `parlato` prima del copione definitivo.

## 3. Storyboard (9:16, camera solo PC)

| Inq. | Tempo ≈ | Camera | Corpo / gesto | Volto | Testa / occhi |
|---|---|---|---|---|---|
| **S1** apertura | 0–1,2 s | piano americano frontale (dist ≈ 2,4 m, h 1,2) | entrata morbida in R22 | `riposo` | sguardo in camera |
| **S2** B1 «Ciao… sono Lyra» | 1,2–3,2 | lento push-in verso mezzo busto | **🆕 `mano_al_petto`** su «sono Lyra», rilascio nella pausa | parlato + `riposo`; dopo il nome accenno di sorriso a bocca chiusa | leggero cenno sì (pitch) sul nome |
| **S3** B2 «attrice digitale…» | 3,4–8,5 | mezzo busto, az +12° (lato luce key) | **🆕 `apertura_palmi`** su «una voce, un volto»; mani che si sollevano su «le mani» | parlato; sopracciglia su «da oggi» (Vita Sobria) | inclinazione laterale (roll) sull'ironia, sguardo torna in camera |
| **S4** B3 «Vivo tra il web…» | 8,7–12,5 | stacco morbido: az −15°, stessa distanza | inizio frase in R22; su «sto imparando» **`mano_al_mento`** breve → `rilascio_mento` | `pensierosa` leggera su «imparando», poi `riposo` | sguardo che scende/lato e ritorna in camera su «scena dopo scena» |
| **S5** B4 «Questa è la mia prima scena…» | 12,7–16,5 | push-in al primo piano (dist ≈ 0,8, h 1,5, **mani escluse per scelta**) | R22 fermo (le mani sono fuori quadro) | parlato; sul «con me?» sorriso asimmetrico | testa appena in avanti sull'invito |
| **S6** chiusura | 16,5–18 | primo piano fermo | — | **`sorriso__denti_`** pieno (bocca libera) | sguardo in camera, blink naturale |

🆕 = gesto nuovo da aggiungere a `gesti.json` **solo se lo approvi** (2 gesti). Alternativa a zero gesti nuovi: S2/S3 solo con testa e sguardo, mani in R22 con micro-movimento del busto.

## 4. Regole di coordinamento (💡 proposte)

1. **Il parlato comanda il tempo**: gli istanti di gesti, espressioni, camera sono agganciati a parole della timeline (`"su": "Lyra"`) invece che a secondi fissi; se rigeneri la voce, la scena si riallinea da sola.
2. **Nessun conflitto bocca**: mentre Sara parla, la traccia espressioni agisce solo su **occhi, sopracciglia, guance** e `mouthSmile` ≤ 0,3; i preset con denti (`sorriso__denti_`) e `mouthPress` solo nelle pause e nel finale. Il lip-sync resta il proprietario della bocca.
3. **Gesto in anticipo sulla parola** di ≈ 0,15–0,25 s (la preparazione del gesto precede l'accento, come nel parlato reale).
4. Bocca **Mista**, Vita nel parlato **Sobria** (Espressiva da provare come A/B).
5. **SCENA 01 resta intatta**: si crea `public/scene/scena02.json`; la scena 01 non si tocca.

## 5. Passi di implementazione (dopo l'approvazione, uno alla volta)

| Passo | Cosa | Costo |
|---|---|---|
| S02-0 | sintesi locale di Sara del copione approvato (stesso script L7-A, nessuna installazione) | basso |
| S02-1 | traccia `parlato` nel lettore + aggancio alle parole; prima prova con `it01` (riuso) | medio |
| S02-2 | `scena02.json` con camera, volto, testa, occhi | medio |
| S02-3 | eventuali gesti nuovi in `gesti.json` (solo quelli approvati) | medio |
| S02-4 | verifica PC → tuo giudizio → prova Quest (FPS solo dalla registrazione) | basso |

File toccati: solo `public/scene/` + `src/l8-scene-player.js` e `src/test-v33.jsx` con backup. Invariati: GLB, geometria, materiali, capelli, Blender, viewer ufficiale, file protetti.

## 6. Making of / social

Fotogrammi autentici dalla pagina di prova (pagina in primo piano): S1 apertura, S2 mano al petto, S3 apertura palmi, S5 primo piano, S6 sorriso finale, + uno screenshot del JSON della scena e del pannello del lettore. Destinazione `reports/lyra2/making_of/` (+ `INDICE.md`) e pagina Notion "Making of Lyra 2.0 — Archivio contenuti social". Nessuna immagine generata.

## 7. Decisioni da prendere

1. Copione: **A**, **A-corta**, oppure tuo testo.
2. Gesti nuovi: **sì ai 2** (`mano_al_petto`, `apertura_palmi`) oppure zero gesti nuovi.
3. Prova tecnica prima con `it01` (riuso, costo zero): sì / no.
