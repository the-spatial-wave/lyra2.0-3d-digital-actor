# L8 — «Visita allo studio» v4 e formati di ripresa (19/12/2026 sera)

Branch `codex/lyra-p1-prova`, commit locale, **niente push**. Solo PC.

## Ripresa v4
- `web/lyra-slice/public/scene/visita_studio_scheda_v4.json`, da `visita_studio_scheda_v3`. Link locale: `http://localhost:5174/test-v33.html?scene=visita_studio_scheda_v4`.
- ✅ Cambia **solo la traccia camera**: corpo, gesti (con il rilascio +0,3 della v3), espressioni, testa, occhi, parlato, chiave del volto su «prova», durata 10,07 s e impronta della voce identici alla v3.
- Camera:
  - da 0 s: campo largo `dist 2,0 · h 1,45 · look 1,15 · x −0,06 · fov 40`. Calcolata proiettando nel 9:16 le ossa di mani e dita (falangi distali di tutte le dita) ogni 0,05 s dall'entrata al rilascio dei due gesti: il punto più esterno arriva a 0,86 del bordo (14 % di margine);
  - da 6,10 s (fine di «Un dettaglio» 6,07 s, ancorata a «Facciamo» −0,9) ritorno morbido in 1,5 s al primo piano della R2 (`dist 0,85 · h 1,66 · look 1,56`), fermo da 7,60 s: prima del sopracciglio (7,71 s) e del Signature Smile.
- ✅ Volto nel finale (7,6–10 s, tutti e tre i formati): sommità della testa a 0,67 e mento a −0,07 dell'altezza del quadro, centrato.
- ⚠ **Il campo largo è misurato sul 9:16.** Nel 9:16 il punto più esterno delle mani arriva a 0,86 del bordo; nel 1:1 e nel 16:9 a 0,60: lì la camera è più larga del necessario e nel 16:9 Lyra è piccola nel quadro (a figura intera fino a metà gamba, `screens/L8_visita_studio_v4_16x9_quadro_5s_2026-12-19.png`). 💡 Una camera per formato sarebbe una v5: non fatta.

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

- ✅ Mani a risoluzione piena nel 16:9 e nel 1:1 (1,7–5,6 s): dita distinguibili all'entrata, al culmine e al rilascio dei due gesti → `screens/L8_visita_studio_v4_{16x9,1x1}_mani_2026-12-19.png`.
- ✅ Fotogrammi 1,5–9,9 s dei tre file: mano e dita leggibili all'entrata, al culmine e al rilascio di «Ti propongo» (2,2–2,9 s) e «Un dettaglio» (5,0–5,7 s); primo piano dal 7,8 s, sopracciglio e sorriso finale visibili → `screens/L8_visita_studio_v4_{9x16,1x1,16x9}_fotogrammi_2026-12-19.png`.
- ✅ MP4 = monitor: stessa inquadratura e stessa posa a 5,03 s (9:16 e 16:9) e a 8,5 s nel primo piano (1:1).
- ✅ Cambio di formato durante la riproduzione (1:1 → 16:9 a 2,9 s): la scena continua (3,86 → 4,86 s in 1 s), proporzioni della camera aggiornate subito.
- ✅ Finestra stretta (< 760 px): il selettore è nascosto e il monitor non ha le proporzioni del formato; ora «Esporta video» non registra e chiede di allargare la finestra (provato a 700 px).
- ✅ «Facciamo una prova?» nel verticale: labbra chiuse 7,65–7,68 s, silenzio della «p» nell'audio 7,69–7,73 s, esplosione 7,75 s; labbra riaperte 7,72 s → labbra ~30–40 ms in anticipo sulla voce (entro un fotogramma) → `screens/L8_visita_studio_v4_9x16_labbra_prova_2026-12-19.png`.
- ✅ Trascrizione della traccia audio del verticale (faster-whisper base, locale): «Facciamo» 6,92 · «una» 7,46 · «prova» 7,66 s, contro 7,00 / 7,50 / 7,71 dei tempi della scena (scarti −40…−80 ms, dentro la precisione dei tempi di Whisper). Tutta la frase letta correttamente (il modello base sbaglia solo «osservare»).
- ❓ **Ascolto a orecchio**: non possibile in questa sessione; al posto suo energia della voce, trascrizione con i tempi e labbra.
- ❓ Quest: non provato (fuori da questa fase).

## Test
- `scripts/test-volto.mjs` 48/48 (compresa la v4 ricompilata identica), `scripts/test-scheda.mjs` senza ❌, `npm run build` = 0, nessun endpoint di scrittura nel build.

## Zoom per formato (aggiunto su richiesta, 19/12 notte)
- Sotto il monitor, accanto a Formato: cursore **Zoom** (0,5×–2,5×), valore in ×, pulsante **1×** per tornare alla camera della scena. Con una scena aperta anche la **rotellina sul monitor** regola lo zoom (la camera della scena resta fissa; a scena chiusa la rotellina torna alla camera libera).
- ✅ Ogni formato parte dalla camera fissa della scena (1×) e ha il suo zoom: provato 9:16 a 1,16× con la rotellina, poi 16:9 che riparte da 1,00×. Lo zoom si ricorda per ripresa e formato sul PC (localStorage), anche dopo il ricaricamento.
- Zoom **ottico** (campo visivo più stretto, stesso punto di vista): non deforma e non cambia la prospettiva. Il **bordo alto del quadro resta fermo**: ingrandendo si taglia da sotto e dai lati, non la testa (con lo zoom centrato, a 1,4× nel 16:9 la testa usciva dal quadro: sommità a 1,21; ora a 0,79).
- ✅ 16:9 a 1,4×: mani entro il quadro (x 0,37, y fino a −0,84), primo piano finale con sommità 0,53 e mento −0,49.
- ⚠ Lo zoom vale per tutta la scena: moltiplica sia il campo largo sia il primo piano del finale. Esempio `lyra2_visita_studio_scheda_v4_9x16_zoom250_2026-12-19-08-13-20.mp4` (zoom 2,5× scelto dall'utente): nel campo largo è un primo piano del viso (mani fuori quadro), nel finale la bocca esce dal quadro → `screens/L8_visita_studio_v4_9x16_zoom250_fotogrammi_2026-12-19.png`.
- Export: lo zoom entra nel file e nel nome in percentuale (`_zoom250_`); a 1× il nome resta senza zoom. ✅ 720×1280, voce +27 ms, 27,9 fps.
- ✅ Corretto: durante l'export un clic sulla timeline (o sul cursore della posizione) spostava la ripresa. L'export `…_16x9_zoom1_21_2026-12-19-08-12-07.mp4` è **da scartare** (voce −0,56 s, 21,6 fps). Ora durante la registrazione posizione e pausa sono bloccate nel player e i comandi sotto il monitor sono disattivati; provato con un clic simulato a metà export: la ripresa prosegue, voce +27 ms.
- Test: test-volto 48/48, test-scheda senza ❌, build 0.

## Camera dell'operatore: zoom a carrellata, limite su Lyra, orbita (19/12 notte, v2)
Sostituisce lo zoom ottico della sezione precedente.
- **Zoom = carrellata**: la camera si avvicina e si allontana davvero (stessa ottica, fov della scena). Da **0,3×** (≈3,3 volte più lontana: nel campo largo 6,7 m, Lyra intera e piccola) a **4×**. Avvicinandosi il centro del quadro scivola verso il viso (a 1× il punto della scena, a 4× quasi gli occhi): il volto resta in quadro.
- **Limite**: la camera si ferma prima di entrare in vestito, pelle o capelli. Controllo su ~600 punti campione per mesh (pelle, vestito, decolleté, capelli) con la posa del momento, 10 volte al secondo; distanza minima 0,22 m (il piano di taglio della camera è a 0,10 m). Quando interviene, accanto allo zoom compare «limite».
  - ✅ 12 prove a zoom 4× (fronte, lato, dietro, dall'alto 60°, dal basso −30°, campo largo e primo piano): distanza vera dal vertice più vicino di **tutte** le mesh ≥ 0,217 m → nessun taglio.
  - ✅ Costo: il controllo salta quando la camera è a più di 1 m dall'asse del corpo; anche ripetuto a ogni fotogramma da vicino il monitor resta a 105 fps (138 senza).
- **Orbita**: giro attorno a Lyra di 360° e altezza da −30° a +70°, con i cursori «Orbita» e «Altezza» oppure trascinando sul monitor. La rotellina sul monitor fa lo zoom. ⟲ torna alla camera della scena. ✅ Trascinamento reale sul monitor: orbita −32°, altezza +10°.
- Ogni formato ha la sua camera dell'operatore e parte da quella della scena; il PC la ricorda per ripresa e formato. Durante l'export i comandi sono bloccati.
- ✅ Monitor: fotografie a 0,3× (figura intera), 90° di lato, 180° da dietro, +35° dall'alto, 2× e 4× sul viso, 2× di tre quarti nel primo piano (lì i capelli coprono in parte il viso, come succederebbe dal vero).
- **Export**: la camera entra nel video e nel nome, es. `lyra2_visita_studio_scheda_v4_1x1_zoom160_orbita35_altezza10_2026-12-19-08-21-41.mp4`: ✅ 960×960, 24,3 fps, voce +7 ms, nessuno scatto oltre 90 ms (`screens/L8_visita_studio_v4_1x1_camera_operatore_2026-12-19.png`). La prima prova uguale (`…08-21-06`) era uscita a 21,3 fps con 2 pause del disegno: variabilità dell'export su questo PC, ripetuta pulita.
- Le regolazioni fatte nelle prove sono state riportate alla camera della scena su tutti e tre i formati.
- Test: test-volto 48/48, test-scheda senza ❌, build 0.
