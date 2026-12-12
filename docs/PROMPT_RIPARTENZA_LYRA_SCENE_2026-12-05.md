# Prompt di ripartenza — Lyra 2.0, produzione delle scene (05/12/2026)

> Da incollare (o richiamare) all'inizio della nuova sessione. Lingua: italiano. Sostituisce `docs/PROMPT_RIPARTENZA_LYRA_SONNET_2026-12-03.md`.

## Contesto in breve

Lyra 2.0 è un'**attrice digitale** in WebXR (Three.js, Quest 3). Il modello e gli strumenti sono pronti per recitare. **Si parte direttamente dalla produzione delle scene, senza ripetere analisi già fatte.**

Leggi solo, in quest'ordine:
1. `CLAUDE.md` (§10);
2. `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md`, blocco "Ripartenza dal 05/12" in cima;
3. `reports/lyra2/L8_SCENA01_lettore_2026-12-05.md` (§Passo 3) solo se serve un dettaglio.

Non rileggere i report storici, non rifare misure o verifiche già registrate.

Configurazione corrente (solo pagina di prova `web/lyra-slice/test-v33.html`, `src/test-v33.jsx`):
- GLB v34 sperimentale · luce V4.1 · capelli V5.2 + acconciatura `v1_ok_rifinito` · sorriso `sorriso__denti_`;
- Scene Player a 5 tracce (`src/l8-scene-player.js`: camera solo PC, corpo, espressioni, testa, occhi);
- scene in `web/lyra-slice/public/scene/`: `scena01.json` (originale, intatta), `scena01_natural.json` (Natural Motion), libreria `gesti.json`;
- pulsante A/B tra le due.

Avvio:
- dev server `lyra-slice` (https 5173) e `lyra-slice-http` (5174) da `.claude/launch.json`;
- PC: `https://localhost:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena01_natural`;
- Quest: `https://192.168.1.19:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena01_natural&vr=1`;
- editor: `?editor=1` (espressioni), `?hair_ed=1` (capelli).

## Priorità (in ordine; ogni passo va proposto e approvato)

1. **Validazione artistica del Natural Motion in tempo reale** su PC e Quest (A/B con l'originale). Raccogli il giudizio dell'utente e, se c'è, una registrazione Quest; misura gli FPS solo dalla registrazione. Punti aperti da proporre, non da fare d'iniziativa:
   - nuova posa per l'appoggio del gomito (B3_a non lo consente);
   - valore di `uscita` (`precedente` su pagina nuova = A-pose; alternative `A1` o `P01_B1_R22`);
   - mani fuori quadro nel primo piano a 7,42 s.
2. **Chiusura della SCENA 01** dopo l'approvazione: congelare la versione scelta (nuovo file numerato, l'altra conservata).
3. **SCENA 02 — Lyra si presenta**, parlando e gesticolando:
   - voce Sara (L7-A), testo fornito dall'utente;
   - gesti dalla libreria `gesti.json`, estesa solo con gesti richiesti;
   - stessa struttura a tracce, aggiungendo una traccia di parlato.
4. **Coordinamento** di voce Sara, lip-sync, espressioni, gesti e camera:
   - temporizzazione dal parlato;
   - nessun conflitto tra lip-sync, sorrisi ed Expression Editor.
5. Più avanti: **registrazione ed esportazione di clip** (PC 9:16) per il montaggio video.

## Decisioni da rispettare

- L'utente non è ancora pienamente soddisfatta dell'estetica: è una **riflessione artistica, non una richiesta** di rimodellare Lyra. I raffinamenti avverranno progressivamente durante le riprese, con gli strumenti esistenti.
- Expression Editor, Hair Editor e libreria dei gesti sono **strumenti di produzione permanenti**: conservarli con tutti i preset.
  - Espressioni: `sorriso__denti_`, `sorriso_denti_2`.
  - Capelli: `piega_1-3`, `piega_dimezzata_1-2`, `v1_ok`, `v1_ok_rifinito`.
- XR Scene Generator e Lyra Intelligence Studio sono **progetti separati**: nessuna integrazione. C2 sospesa. v35 non consolidata.

## Vincoli

- Non modificare GLB, geometria, materiali, Blender o viewer ufficiale (`index.html`, `App.jsx`).
- Non toccare i file protetti `alive.js`, `speech-life.js`, `human-face.js`, `lipsync*.js`, né le configurazioni MCP.
- Lavoro sperimentale solo nella pagina di prova. Backup prima di modificare `src/` (i file sono CRLF).
- Nessun commit o push, nessuna installazione senza approvazione.
- Segnala sempre ✅ verificato / 💡 proposto / ❓ non verificato.
- Verifica sul PC, poi fermati per il giudizio dell'utente.
- Risparmia crediti.

## Archivio per i social

Il materiale si raccoglie in `reports/lyra2/making_of/`, con indice `INDICE.md`, e sulla pagina Notion "Making of Lyra 2.0 — Archivio contenuti social" (https://app.notion.com/p/42dd9cb0aa0081ae84c8e28b1f024a7a). Aggiungi lì i fotogrammi autentici delle nuove scene, mai immagini generate. Le catture PC vanno fatte con la pagina in primo piano, altrimenti le espressioni non vengono applicate.

## Aggiornamento 05/12 notte (vale sopra le priorità 1–4)

- **SCENA 01 Natural Motion: approvata e chiusa.** `scena01.json` e `scena01_natural.json` restano come sono (punti aperti su gomito, uscita e mani fuori quadro: solo se l'utente li richiede).
- **SCENA 02 «Lyra si presenta» — provino 1 APPROVATO** (sessione approvata dall'utente). Report: `reports/lyra2/L8_SCENA02_provino1_2026-12-05.md`.
  - Copione: «Ciao… sono Lyra. Sono un'attrice digitale. Mi piacciono le scene in cui basta uno sguardo per cambiare il senso di una frase. Facciamo una prova?»
  - Audio: `docs/scripts/L8_S02_sara_scena02.py` (sintesi Sara per battute con la pipeline C0 + pause di regia) → `public/l7a/scene/scena02.wav` + `.timeline.json` (11,39 s); «Lyra» letto "Lìra", nessuna correzione.
  - Scena: `public/scene/scena02.json` (13,9 s): traccia `parlato` (clip `scene:scena02` a 1,40 s), sguardo fuori asse → obiettivo, cenno sul nome, avvicinamento mezzo busto → primo piano, sguardo spostato su «le scene» e ritorno su «uno sguardo», testa complice sulla domanda, sorriso asimmetrico ×0,75 dopo la voce. Posa R22 ferma, nessun gesto.
  - Lettore (`src/l8-scene-player.js`): traccia `parlato` (orologio della scena agganciato all'audio), testa `annuisce`/`gira`, occhi `oriz`/`vert`, `sceneUndo`; `confronto: null` nasconde A/B. Pagina (`src/test-v33.jsx`): agganci voce, pulsanti PC "🎬 Scena 02", "· v33/· v34", VR "🎬 SCENA 02 ▶/⏸", "⏮ Scena 02", "🎬 Scena 02 · v33/v34"; `?scene_glb=v33`. Backup `web/lyra-slice/backup/*_pre_scena02_2026-12-05.*`.
  - URL: PC `https://localhost:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena02` · Quest stesso indirizzo su `192.168.1.19` + `&vr=1`. Pannello browser dell'app: `http://localhost:5174/…` (il certificato https non è accettato lì).
  - Verifiche: PC (Play/Replay, sguardo misurato, sorriso dopo la voce), Quest video 30 (VR, FPS 63–70) e 31 (pagina 2D, regia camera). Limite: dopo pausa/salto a metà frase la scena prosegue muta fino a ⏮.
- Making of: `reports/lyra2/making_of/` + `INDICE.md` (3 fotogrammi SCENA 02: PC 1080×1920 a 13,0 s, Quest 30, Quest 31). **Notion non aggiornato** per la SCENA 02.

**Prossimi passi possibili (da proporre, non da fare d'iniziativa)**
1. Ripresa 2 della SCENA 02: variante `sorriso__denti_` sul finale; valutare `mano_al_petto` sul nome (gesto nuovo in `gesti.json`).
2. Esportazione di clip video 9:16 1080×1920 con voce e senza interfaccia, dalla pagina di prova (priorità 5).
3. Aggiornare la pagina Notion "Making of Lyra 2.0" con i fotogrammi della SCENA 02.
4. SCENA 03 (copione dell'utente).

