# L8 SCENA 02 — «Lyra si presenta» · provino 1 (PC) — 05/12/2026

> Stato: **✅ provino 1 APPROVATO dall'utente il 05/12 (notte)**, insieme alla sessione. Provato su PC e Quest (VR e pagina 2D), anche con v33. Sviluppi successivi: `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md` ("Aggiornamento 05/12 notte").
> Configurazione: GLB v34 · luce V4.1 · capelli V5.2 + `v1_ok_rifinito` · voce Sara locale · bocca Mista · vita nel parlato Sobria · camera 9:16 (solo PC).

## Apertura
- PC (https): `https://localhost:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena02` → ▶ o ⏮ sulla barra in basso (serve un clic: l'audio parte solo dopo un gesto dell'utente).
- Variante http (pannello browser dell'app): stessa URL su `http://localhost:5174/`.
- Pulsante PC "🎬 Scena 02" nel pannello. Scena 01 e Scena 01 Natural invariate.

## Copione e audio
- Copione approvato, sintesi locale Kokoro `if_sara` con la pipeline di "Sara dal vivo" (`L7C0_sara_server.synth`: tempi del motore + correzioni misurate), **per battute** con pause di regia: la lettura in un solo blocco schiacciava «Ciao… sono» (0,29 s).
- Script: `docs/scripts/L8_S02_sara_scena02.py`. Uscita: `web/lyra-slice/public/l7a/scene/scena02.wav` + `.timeline.json` (clip `scene:scena02`).
- Durata audio **11,39 s**; voce udibile 0,05–11,10 s; silenzi reali tra le battute 0,56 / 0,57 / 0,63 / 0,75 s (misurati, RMS 3 %).
- «Lyra» → eSpeak `lˈira` (lettura italiana "Lìra"). Nessuna correzione fonetica applicata; il nome scritto resta "Lyra". Se si vuole "Laira" serve una grafia fonetica solo per la sintesi (da decidere).
- ❓ Le correzioni di tempo sulle battute corte sono "poco determinate" (intervallo di spostamento ampio): normale per frasi brevi, la bocca Mista prende comunque l'apertura dal volume reale.

## Scena (`web/lyra-slice/public/scene/scena02.json`, durata 13,9 s)
Parlato a 1,40 s. Istante scena = 1,40 + istante audio.

| Tempo | Evento |
|---|---|
| 0–0,6 | sguardo fuori asse (oriz 12°, vert −3°, testa girata 6°) |
| 0,6–1,35 | gli occhi incontrano l'obiettivo, la testa segue |
| 1,45 | «Ciao…» |
| 2,80–3,40 | piccolo cenno del capo su «Lyra» |
| 6,2–10,5 | lento avvicinamento: mezzo busto (dist 1,25, camera all'altezza degli occhi 1,66 m) → primo piano (dist 0,74, look 1,57) |
| 6,75 | su «le scene» lo sguardo si sposta (oriz −9°, vert 3°) |
| 7,85–8,13 | torna in obiettivo su «uno sguardo» |
| 11,15 | «Facciamo una prova?» complice: incl 4°, mento giù 2° |
| 12,50 | fine della voce |
| 12,55–13,15 | sorriso accennato (asimmetrico sx ×0,75, ricetta P01 esistente) |
| 13,9 | fine (≈ 1 s di contatto visivo dopo il sorriso) |

Variante per una ripresa successiva: preset `sorriso__denti_`. Gesti: nessuno, posa `P01_B1_R22` ferma (mano_al_petto da valutare dopo).

## Codice (backup `web/lyra-slice/backup/*_pre_scena02_2026-12-05.*`, CRLF conservato)
- `src/l8-scene-player.js`: traccia facoltativa `parlato` (pre-caricamento, partenza al passaggio dell'istante, orologio della scena agganciato all'audio udito); testa `annuisce`/`gira`; occhi `oriz`/`vert` (delta sopra alive/vita, tolti a ogni fotogramma con `sceneUndo`); pausa/salto/⏮ fermano la voce; pulsante A/B nascosto se `confronto: null`.
- `src/test-v33.jsx`: agganci `preload`, `speak` (stesso `speakClip` delle frasi preregistrate), `speechT`, `silence`, `stop`; `sceneUndo()` nel fotogramma; pulsante "🎬 Scena 02".
- Invariati: GLB, geometria, materiali, capelli, Blender, viewer ufficiale, `alive.js`, `speech-life.js`, `human-face.js`, `lipsync*.js`, Scena 01.

## Verifiche sul PC (✅, pannello browser http 5174)
- Scena caricata senza errori in console; clip 11,387 s pre-caricata.
- Play da ⏮: voce a 1,43 s, vita "Sobria" attiva, orologio della scena = 1,40 + tempo audio per tutta la frase; fine voce, poi sorriso da 12,55 s (a voce finita), fine a 13,9 s.
- Play a scena finita: riparte da 0 con voce. ⏮ a metà frase (4,7 s): voce fermata e ripartita da 1,40 s, orologio riallineato.
- Sguardo misurato (angolo asse occhio ↔ camera): 0,3 s = 15,3° verso la destra di Lyra; 1,3 s = 3,2° (solo micro-saccadi); 7,3 s = 12,8°; **8,2 s ("sguardo") = 3,3°, di nuovo in obiettivo**. Cenno sul nome: 3,8° di rotazione della testa.
- Audio udibile: ❓ non ascoltato da me (verificato solo che l'orologio dell'AudioContext avanzi). FPS non misurati (pannello nascosto/ridotto).

## Limiti noti
- Il parlato parte solo passando il suo istante: dopo un salto o una pausa a metà frase la scena prosegue muta fino a ⏮.
- Quest: non provato (in VR la camera della scena non si applica, voce e volto sì).

## Making of
- `reports/lyra2/making_of/2026-12-05_pc_scena02_dopo_facciamo_una_prova_13.0s_9x16.jpg`: render 1080×1920 della pagina di prova a 13,0 s, subito dopo «Facciamo una prova?», sorriso accennato in salita. Non ancora caricato su Notion.

## Quest (05/12, sera)
- Aggiunti al menu VR "🎬 SCENA 02 ▶/⏸" e "⏮ Scena 02" (`src/test-v33.jsx`, stesso backup). URL: `https://192.168.1.19:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena02&vr=1`. Prova sul visore: in attesa.
- **Prova sul Quest fatta (05/12)**: registrazione `Desktop\VARIEEE\30-com.oculus.vrshell-20261205-190557-0.mp4` (48,7 s, 1920×1080, 30 fps).
  - ✅ Audio: due riproduzioni complete, voce a 8,5–19,7 s e 28,1–39,2 s; intervalli tra le battute uguali al file di Sara entro 0,1 s → voce e scena partono e ripartono correttamente sul visore.
  - ✅ FPS letti sul tabellone VR: 65 prima della voce · 64 su «Lyra» · 63 a metà frase · 70 dopo il sorriso (dc 136–154, ~480k triangoli; come la SCENA 01 sul Quest, 64–75).
  - ✅ Tabellone: vita Sobria, bocca Mista, E0. Pulsanti "🎬 SCENA 02 ▶/⏸" e "⏮ Scena 02" visibili e usati.
  - ❓ Nella registrazione Lyra è vista a figura intera, da lontano, con il pannello VR a metà campo: sguardo, cenno e sorriso non si giudicano dal video; il giudizio artistico resta all'utente.
- **Seconda registrazione Quest (05/12)**: `Desktop\VARIEEE\31-com.oculus.vrshell-20261205-191955-0.mp4` (49,7 s). Pagina **2D nel browser del Quest** (non immersiva): si vede la regia della camera.
  - ✅ Una riproduzione completa: voce 31,2–42,4 s, pause come il file di Sara.
  - ✅ Camera: mezzo busto fino all'avvicinamento, primo piano assestato prima della domanda, sorriso accennato finale nel primo piano.
  - ❓ FPS non leggibili (niente tabellone VR in 2D); sguardo e cenno troppo piccoli nel fotogramma per misurarli.

## Variante con GLB v33 (05/12, sera)
- Parametro URL `scene_glb=v33` (`src/test-v33.jsx`, hook `setup`): la scena viene recitata dal modello indicato; `scena02.json` invariato (dichiara sempre v34). Senza il parametro, comportamento di prima.
- PC: `https://localhost:5173/test-v33.html?glb=v33&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena02&scene_glb=v33` · Quest: stesso indirizzo su `192.168.1.19`, + `&vr=1` per la VR.
- ✅ Verificato sul PC (http 5174): modello v33 caricato, nessun errore; sguardo 15,2° a 0,3 s · 2,4° a 1,3 s · 12,9° a 7,3 s · 3,9° a 8,2 s (in obiettivo su «sguardo»); voce attiva, orologio scena = 1,40 + audio, vita Sobria. Quest non provato con v33.
- Pulsanti diretti (05/12, sera): VR "🎬 Scena 02 · v33" / "🎬 Scena 02 · v34" (aprono e avviano), PC "🎬 Scena 02 · v33" / "· v34" (aprono, poi ▶). Priorità: pulsante > `scene_glb` > file. ✅ PC: v34 → v33 → v34 con scena aperta, nessun errore. Quest: da provare (ricaricare la pagina sul visore).
