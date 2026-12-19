# L8 — «Visita allo studio» v4 e formati di ripresa (19/12/2026 sera)

Branch `codex/lyra-p1-prova`, commit locale, **niente push**. Solo PC.

## Ripresa v4
- `web/lyra-slice/public/scene/visita_studio_scheda_v4.json`, da `visita_studio_scheda_v3`. Link locale: `http://localhost:5174/test-v33.html?scene=visita_studio_scheda_v4`.
- ✅ Cambia **solo la traccia camera**: corpo, gesti (con il rilascio +0,3 della v3), espressioni, testa, occhi, parlato, chiave del volto su «prova», durata 10,07 s e impronta della voce identici alla v3.
- Camera:
  - da 0 s: campo largo `dist 2,0 · h 1,45 · look 1,15 · x −0,06 · fov 40`. Calcolata proiettando nel 9:16 le ossa di mani e dita (falangi distali di tutte le dita) ogni 0,05 s dall'entrata al rilascio dei due gesti: il punto più esterno arriva a 0,86 del bordo (14 % di margine);
  - da 6,10 s (fine di «Un dettaglio» 6,07 s, ancorata a «Facciamo» −0,9) ritorno morbido in 1,5 s al primo piano della R2 (`dist 0,85 · h 1,66 · look 1,56`), fermo da 7,60 s: prima del sopracciglio (7,71 s) e del Signature Smile.
- ✅ Volto nel finale (7,6–10 s, tutti e tre i formati): sommità della testa a 0,67 e mento a −0,07 dell'altezza del quadro, centrato.
- 💡 Il campo largo, dovendo contenere nel 9:16 la mano di «Un dettaglio» che si alza a lato (x −0,35 m), mostra Lyra fino a metà gamba; nel 16:9 è piccola nel quadro. Una camera diversa per formato è possibile ma non fatta.

## Selettore Formato
- Sotto il monitor, unico selettore **Formato**: 16:9 · 1280×720, 1:1 · 960×960, **9:16 · 720×1280 (predefinito)**. Sostituisce il vecchio pulsante «9:16» del pannello.
- ✅ Il monitor prende subito le proporzioni dell'export (canvas 384×216, 380×380, 207×368 nella finestra di prova); scena aperta e posizione sulla timeline restano (provato a 5,03 s). La scritta del monitor indica il formato.
- La camera della scena non cambia: stesso campo verticale (fov 40), nei formati più larghi si vede più spazio ai lati. Nessuna deformazione (aspetto della camera = proporzioni del canvas).
- ✅ Corretto: con la finestra stretta la barra sotto il monitor sbordava e faceva scorrere il monitor di lato; ora va a capo.
- Sul telefono il selettore è nascosto (il monitor resta a tutta larghezza, come prima).

## Export
- «⏺ Esporta video» usa il formato scelto; il nome del file contiene il formato (`_16x9_`, `_1x1_`, `_9x16_`).

| File (`reports/lyra2/video/`) | Risoluzione | fps | Audio | Voce vs scena | Buchi > 90 ms |
|---|---|---|---|---|---|
| `lyra2_visita_studio_scheda_v4_16x9_2026-12-19-07-58-34.mp4` | 1280×720 | 27,5 | AAC 48 kHz stereo, 10,34 s | +17 ms | 3, tutti entro 0,6 s (prima della voce) |
| `lyra2_visita_studio_scheda_v4_1x1_2026-12-19-07-58-49.mp4` | 960×960 | 27,5 | AAC 48 kHz stereo, 10,30 s | +27 ms | 0 |
| `lyra2_visita_studio_scheda_v4_9x16_2026-12-19-07-59-05.mp4` | 720×1280 | 26,6 | AAC 48 kHz stereo, 10,30 s | 0 ms | 0 |

- ✅ Fotogrammi 1,5–9,9 s dei tre file: mano e dita leggibili all'entrata, al culmine e al rilascio di «Ti propongo» (2,2–2,9 s) e «Un dettaglio» (5,0–5,7 s); primo piano dal 7,8 s, sopracciglio e sorriso finale visibili → `screens/L8_visita_studio_v4_{9x16,1x1,16x9}_fotogrammi_2026-12-19.png`.
- ✅ MP4 = monitor: a 5,03 s il monitor (9:16 e 16:9) e il fotogramma del file hanno la stessa inquadratura e la stessa posa.
- ✅ «Facciamo una prova?» nel verticale: labbra chiuse 7,65–7,68 s, silenzio della «p» nell'audio 7,69–7,73 s, esplosione 7,75 s; labbra riaperte 7,72 s → labbra ~30–40 ms in anticipo sulla voce (entro un fotogramma) → `screens/L8_visita_studio_v4_9x16_labbra_prova_2026-12-19.png`.
- ❓ **Ascolto**: questa sessione non può ascoltare l'audio. Verificati solo l'andamento dell'energia della voce e la sincronia con le labbra.
- ❓ Quest: non provato (fuori da questa fase).

## Test
- `scripts/test-volto.mjs` 48/48 (compresa la v4 ricompilata identica), `scripts/test-scheda.mjs` senza ❌, `npm run build` = 0, nessun endpoint di scrittura nel build.
