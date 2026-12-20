# L8 — Riordino della Sala di ripresa e recupero delle funzioni Live (20/12/2026)

Branch `codex/lyra-p1-prova`, commit locale, **niente push**. Pagina `web/lyra-slice/test-v33.html` (`src/test-v33.jsx`).

Legenda: ✅ provato in pagina · 📖 verificato leggendo il codice · ❓ non verificato.

## 1. Funzioni Live ritrovate

| Modalità | Dove si attiva | Cosa funziona | Stato |
|---|---|---|---|
| **Prova con Sara** (C0, 03/12) | Archivio › Laboratorio Live › «Testo libero · Sara dal vivo» e Frase 1/2. Nuovo accesso: Produzione › + Nuovo copione › «▶ Ascolta con Sara» | ✅ Testo → `/tts/speak` (servizio `docs/scripts/L7C0_sara_server.py`, 5180) → WAV 24 kHz + timeline di fonemi e parole → labiale e strati di vita. ✅ Nulla su disco: gli ultimi 6 risultati restano nel servizio, la frase nel browser fino al ricaricamento | 🧪 Sperimentale: report C0 «in attesa di valutazione»; Quest ❓. Massimo 300 caratteri |
| **Dettatura** (C1, 03/12) | Archivio › Laboratorio Live › «Ascolto · microfono (C1)». Nuovo accesso: Produzione › + Nuovo copione › «🎤 Detta» | ✅ Con un microfono finto (la voce di `visita_studio.wav`) e il servizio 5181: «🎤 Detta» ha aggiunto «Oggi ti propongo una visita al mio studio. C'è un dettaglio da…» come nuova riga sotto quella scritta a mano. ✅ Servizio di trascrizione (`L7C1_stt_server.py`, 5181, faster-whisper small): con un WAV ha restituito il testo esatto in circa 7 s. ✅ Il testo è modificabile e «Ripeti con Sara» pronuncia quello corretto. ❓ Microfono vero: il pannello del browser lo blocca. 📖 Audio e testo non vengono salvati | Approvata per l'uso immersivo (storico 03/12). Resta aperto il bug dopo l'uscita dalla VR (📖 storico). ⚠ Dopo «Ripeti con Sara» la casella del testo libero mostra ancora il testo vecchio |
| **La mia voce in diretta** (anticipo L7) | Nel viewer v32 (`index.html` → `src/App.jsx`, pulsante «Microfono» e pannello VR). **Recuperata** in Archivio › Laboratorio Live › «🎙 Avvia la voce in diretta» | 📖 Stessa funzione `startMic` di `src/lipsync.js`: Web Audio, stima acustica dei 15 visemi da volume e spettro, nessun servizio, niente registrato. Nella Sala la usa lo stesso percorso di «Dal suono» (`updateLip`). ✅ Con il microfono finto: livello fino a 1, visemi della bocca sulla mesh `Genesis9` da 0 a 0,53. Nella barra in alto compare «● microfono aperto» (clic = chiude). Il microfono si chiude alla chiusura dell'Archivio; si chiude anche aprendo una scena o una posa (`ripFree` → `speakStop` → `stopLip`) e prima di «Esporta video» o «Esporta GLB». ❓ Voce vera: il pannello del browser blocca il microfono («Permission denied», mostrato accanto al pulsante) | 🧪 Approssimazione acustica, mai approvata come labiale definitivo |
| **Conversazione AI** (C2) | Non trovata nel codice né nella cronologia Git: nessuna chiamata a un modello AI in `src/`, `docs/scripts` o nei commit | Solo la proposta `docs/L7_C2_cervello_proposta_2026-12-03.md` | **Sospesa dal 03/12** (decisione ferma in CLAUDE.md). Non mostrata nell'interfaccia |

Nel pannello VR della Sala non c'è nessun comando Live: `micLine` e `liveNextSample` sono definiti ma non vengono più usati.

## 2. Doppioni tolti (controllato che richiamassero la stessa funzione)

| Comando | Prima | Ora (un solo accesso) | Controllo |
|---|---|---|---|
| 🎬 Catalogo regia (`regia_catalogo_v36`) | Produzione + Archivio | **Repertorio › Scene** | Stesso file di scena e stesso modello: `__sceneGlb = null` in entrambi i pulsanti e in `ripSelect` |
| 🎬 Gesti v36 · 🎬 R2 · Mi presento | Produzione + Repertorio | **Repertorio › Scene** | Stesse scene (`gesti_v36b_regia_catalogo_saccadi`, `scena02_r2_sig_presento_v6`) |
| 🎬 Scena 02 · R2 Signature | Archivio + Repertorio | **Repertorio › Scene** | Stessa scena `scena02_r2_sig`, stesso modello |
| 🎬 Prova Wink | Archivio + Repertorio › Espressioni › Signature Wink | **Repertorio › Espressioni** | Stesso provino `signature_wink_prova` (il Repertorio lo avvia già in riproduzione) |
| ⏺ Esporta video | Produzione + Archivio | **Produzione** | Stessa `exportVideo`. Quello dell'Archivio con chiavi non salvate scriveva in un elemento inesistente (`vid-st-arch`) |
| Entra in VR | Archivio + barra in alto | **Barra in alto (🥽 VR)** | Stesso `store.enterVR()` |
| A2 naturale · A3 presentatrice | Archivio + Repertorio › Pose | **Repertorio › Pose** | Stessa `setPosture('A2' / 'A3')`. Unica differenza: il Repertorio ferma prima voce e scena, quindi non si cambia posa mentre Lyra parla dal Laboratorio. «Torna a riposo» resta nel Laboratorio accanto ad A1 per questo motivo |
| 🎛 Expression Editor · 💇 Hair Editor | Archivio + Produzione (riga dei test; nell'inventario precedente me l'ero perso) | **Produzione › Strumenti di produzione** | Stesse funzioni `openExprEditor` / `openHairEditor`. Ognuno si chiude con il suo ✕ |
| ▶ Test scene · ▶ Test v36 | Produzione | **Archivio › Diagnostica** | Spostati, non duplicati. Restano anche nel pannello VR › Debug, che c'era già |

Restano nell'Archivio, perché sono provini diversi:
- **Prova Smirk**: scena `scena02_smirk_prova`. Il Repertorio applica solo il preset al volto.
- **Scena 02** e **Scena 02 · ripresa 2**.
- **Scena 02 · v33/v34/v35/v35b** e **Scena 01**.
- **A1** e **A1 + idle**, che non esistono nel Repertorio.
- **E0–E7** (espressioni L3, diverse dai preset della regia B).
- Pose P01-0, volto P01-1, diagnostica del braccio.

## 3. Nuova disposizione
- **Sala**: Produzione, Volto e Repertorio a destra; monitor e timeline sempre visibili (✅ 1366×768).
- **Produzione**, dall'alto:
  1. **+ Nuovo copione**: casella del copione, una battuta per riga, conservata nel browser. «🎤 Detta» aggiunge la frase riconosciuta come nuova riga; «▶ Ascolta con Sara» fa dire la riga del cursore. Voce e scheda dal copione: prossima fase.
  2. Scheda di produzione.
  3. Riprese ed export: MP4 e GLB.
  4. Strumenti di produzione: Expression Editor e Hair Editor.
  5. Configurazione di ripresa.
- **Repertorio**: scene (+ Catalogo regia), espressioni, pose, gesti, riprese salvate.
- **Archivio**: tre sezioni richiudibili, chiuse all'apertura. Conversazione AI cercata solo in questo workspace e nella sua cronologia Git (dal 12/12): il repository dello Studio non è stato guardato (❓).
  - 📼 Versioni e provini: link, modello, luce, capelli, provini, P01.
  - 🎙 Laboratorio Live: Prova con Sara con gli strati del parlato, Dettatura, La mia voce in diretta.
  - 🧪 Diagnostica: validazione, diagnosi, test, confronti e verifiche, braccio sinistro.

  Nessun file, preset o scena è stato tolto.

## 4. Verifiche
- ✅ Il Catalogo regia apre dal Repertorio (`regia_catalogo_v36`, 29,4 s, modello in uso).
- ✅ Expression Editor e Hair Editor si aprono da Produzione e si chiudono con il loro ✕; il pannello torna visibile.
- ✅ «▶ Ascolta con Sara» del copione non applica il preset C0: bocca, vita, palpebre, volto, comportamenti e bocca emotiva restano uguali, così una ripresa riprodotta o esportata dopo l'ascolto resta quella approvata. Con il servizio di Sara spento compare l'errore «servizio non raggiungibile».
- ✅ Nessun errore in console.
- ✅ `npm run build` 0 · test-volto 48/48 · test-scheda senza ❌ · nel sito nessun indirizzo di scrittura (resta solo il controllo `__glbCam`, come prima).
- Schermate in `reports/lyra2/screens/`:
  - `L8_riordino_produzione_2026-12-20.jpg`
  - `L8_riordino_archivio_2026-12-20.jpg`
  - `L8_riordino_laboratorio_live_1_2026-12-20.jpg`
  - `L8_riordino_laboratorio_live_2_2026-12-20.jpg`
- ❓ Dettatura e voce in diretta con il microfono vero: da provare sul PC in Chrome (`http://localhost:5174/test-v33.html`) con i servizi 5180/5181 accesi.
