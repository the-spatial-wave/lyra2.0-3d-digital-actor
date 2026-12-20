# L8 — Copione da una registrazione (20/12/2026)

Branch `codex/lyra-p1-prova`, solo in locale (niente push). Richiesta: in «+ Nuovo copione» caricare un audio, trascriverlo con il servizio C1, dividerlo in battute dalle pause registrate, correggere il testo senza toccare l'audio e aprirlo in Produzione come voce della scheda (timeline e labiale), con i gesti agganciabili alle parole.

## Come funziona

1. **📂 Carica audio**: il browser decodifica il file una sola volta (24 kHz mono per la scena, 16 kHz per la trascrizione). Trascrizione, pause, labiale e riproduzione usano gli stessi campioni. Massimo 120 s.
2. **Trascrivi e rileva pause**: `POST /stt/transcribe?words=1` (servizio C1, faster-whisper small, `word_timestamps`). Le **pause** non vengono dalla trascrizione ma dal **volume** della registrazione (inviluppo RMS a 100 Hz; soglia = rumore di fondo + max(8 dB, 22% della dinamica)); i silenzi più corti della «pausa minima» (0,20–0,80 s, predefinita 0,30) restano dentro la battuta. Ogni parola va alla battuta che contiene il suo centro; la prima parola parte all'inizio della voce misurato, l'ultima finisce alla fine.
3. Tra le battute: **«Pausa 0,90 s»** (durata misurata), più il silenzio iniziale. Ogni parola mostra il suo istante nella registrazione (clic = la si ascolta; ▶ = la battuta).
4. **Correzioni**: l'audio non cambia mai. Stesso numero di parole → si rinominano sul posto, tempi invariati («✓ corretta»). Numero diverso → le parole invariate tengono i loro tempi, quelle nuove sono stimate nel tratto libero e compare «⚠ … serve un nuovo allineamento». Le correzioni partono sempre dalle parole trascritte (tornare al testo originale ridà i tempi originali).
5. **Apri in Produzione**: scrive `public/l7a/importati/audio_<nome>_v<N>.wav` + `.timeline.json` e `public/scene/schede/audio_<nome>_v<N>.scheda.json` (N primo libero, mai sovrascritto), carica la scheda nella tabella di Produzione e compila una prova. La voce della scheda è `importati:<nome>`, bocca **Mista**, `inizio_parlato` 1,4 s; le pause sono quelle della registrazione (nessuna pausa aggiunta). I gesti si agganciano alle parole nella tabella come per le schede di Sara; 💾 salva `audio_<nome>_v<N>_scheda_v<M>`.

Scrittura manuale, dettatura e «Ascolta con Sara» restano nel riquadro, sopra, invariati (la richiesta di dettatura non usa `words=1`: risposta identica a prima, ✅).

## Dati per il labiale e precisione

La trascrizione dà **solo le parole** con inizio e fine. Il labiale delle voci di Sara usa invece i **fonemi** con i tempi. Per la voce importata:
- **apertura della bocca**: dal volume vero della registrazione (bocca Mista): istante esatto;
- **forma delle vocali e chiusure P/B/M, F/V**: fonemi **stimati** dal testo con regole di pronuncia italiane (c/g dolci e dure, ch/gh, gn, gli, sc, qu, z, h muta, doppie, i/u semivocali) e distribuiti dentro l'intervallo di ogni parola (vocali ×1,5); un evento muto nei buchi tra le parole chiude la bocca nelle pause.

✅ Misurato sulla registrazione di prova contro la verità (fonemi di Sara con cui è stata generata), `scripts/test-copione-audio.mjs`:

| Misura | Risultato |
|---|---|
| Attacco delle parole (17) | mediana **32 ms**, massimo 95 ms |
| Pause | 0,90 vs 0,88 s (+20 ms) · 1,47 vs 1,42 s (+50 ms) |
| Chiusure P/B/M (10) | mediana **19 ms**, massimo 98 ms |
| Vocali: stessa classe di visema | 64% del tempo vocalico |

❓ Voce umana vera, rumore di fondo, musica sotto la voce: non provati (la prova è una voce sintetica pulita).

## Prova dal pannello (1366×768)

Registrazione di prova: tre battute di Sara con pause di 0,62 e 1,18 s inserite fra i clip (silenzio vero, contando le code dei clip: 0,88 e 1,42 s), rumore di fondo leggero, 9,69 s. Caricata con il vero campo file del pannello.

- ✅ Tre battute, «Pausa 0,90 s» e «Pausa 1,47 s», silenzio iniziale 0,44 s; trascrizione in 2,7–3,3 s.
- ✅ Correzione «gesto.» → «gesto?» (stesso numero di parole): tempi invariati. «Qui io preparo…» (parola in più): avviso di nuovo allineamento; tornando al testo originale tornano i tempi originali.
- ✅ Apri in Produzione → `audio_prova_tre_battute_v1`, prova compilata senza avvisi ⚠, parlato `importati:audio_prova_tre_battute_v1` a 1,4 s.
- ✅ Gesto «Ti propongo» sulla battuta 2, clic su «preparo»: attacco 4,97 s (= 1,4 + 3,57), mano in posa 5,05 s; 💾 → `audio_prova_tre_battute_v1_scheda_v1`.
- ✅ Riaperta con `?scene=audio_prova_tre_battute_v1_scheda_v1` (pagina ricaricata): stesse battute, stesse pause, stesso aggancio (attacco 4,97, entrata 4,45), clip di 9,694 s alla stessa posizione; bocca (funzione Mista sulla clip caricata) 1 / 0,28 / 0,22 nel parlato, 0,002 / 0 / 0 nelle due pause. Durante la riproduzione, sulla mesh: parlato fino a 1,0, pausa 1 a 0.
- ✅ Nessun errore in console; build 0; test copione 40/40, test volto 48/48, test scheda 0 ❌.

## Formati

✅ Verificati nel pannello sullo stesso audio, con battute e pause uguali al WAV (confini entro 10 ms): **WAV PCM 16 bit, MP3, M4A (AAC), FLAC, Opus (Ogg), WebM (Opus)**. Il browser legge il file; al server va sempre un WAV PCM 16 bit.
❓ **OGG Vorbis**: non è stato possibile generare il file di prova su questo PC (codificatore Vorbis sperimentale in PyAV). ❓ Altri browser oltre a quello del pannello (Chromium).

## Privacy (repository pubblico)

La registrazione caricata è la voce dell'utente: `public/l7a/importati/`, `public/scene/schede/audio_*` e `public/scene/audio_*` sono **esclusi da Git** (`.gitignore`). Restano solo sul PC; nessun file della prova è nel commit. Il servizio C1 non salva nulla.

## File

`src/l8-copione-audio.js` (logica pura), `src/l8-copione-audio-panel.jsx` (riquadro), `scripts/test-copione-audio.mjs`, `scheda-save.js` (`POST /__copione-audio`, `/__copione-audio/scheda`), `src/l8-scheda.js` (voce `importati:`), `src/l8-scheda-panel.jsx` (apertura della scheda nuova), `src/l8-studio.jsx` (riga «Registrazione» nella timeline), `docs/scripts/L7C1_stt_server.py` (`words=1`), `test-v33.html` (stili).
