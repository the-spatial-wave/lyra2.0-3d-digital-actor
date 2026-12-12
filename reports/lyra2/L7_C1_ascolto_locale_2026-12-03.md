# L7 Conversazione — C1: ascolto locale ("tieni premuto per parlare" → testo italiano) — 2026-12-03

> Piano: `docs/L7_conversazione_piano_2026-12-03.md` §5. Solo pagina di prova `test-v33.html`.
> Legenda: ✅ verificato · 💡 proposta · ❓ non verificato. **Stato: ✅ approvata dall'utente per l'uso immersivo il 03/12 (prova reale sul Quest 3: microfono in VR molto buono, trascrizione precisa). 🐞 Bug aperto: trascrizione distorta dopo l'uscita dalla VR — non modificare l'ascolto finché l'utente non lo chiede.**
> Nessun cloud, nessuna API a pagamento, nessuna AI, nessun ascolto permanente. C2 (cervello) **non avviata**.

## 1. Installazione (autorizzata il 03/12)

| Componente | Fonte | Licenza | Dimensione | Verifica |
|---|---|---|---|---|
| `tools/venv_stt` (Python 3.13.17, ambiente isolato) | PyPI, solo wheel binarie | faster-whisper MIT · ctranslate2 MIT · onnxruntime MIT · av BSD · tokenizers Apache-2.0 · … | **289 MB** | versioni in `tools/venv_stt_versioni.txt` (faster-whisper 1.2.1, ctranslate2 4.9.1, onnxruntime 1.32.0, numpy 2.5.5, av 19.0.2) |
| `tools/stt_models/faster-whisper-base` | HF `Systran/faster-whisper-base` (rev. `ebe41f70d5b6`), repository ufficiale usato da faster-whisper | MIT | **141 MB** | `model.bin` `d01c3014881c9c6f` |
| `tools/stt_models/faster-whisper-small` | HF `Systran/faster-whisper-small` (rev. `536b0662742c`) | MIT | **464 MB** | `model.bin` `3e305921506d8872` |

- Totale **≈ 0,9 GB**.
- Non installati: modelli medium e large, CUDA, nessun'altra dipendenza.
- Non toccati: Python di sistema e `tools/venv_tts`.
- Calcolo solo su CPU, INT8.
- ⚠️ **Compatibilità** (verificata): faster-whisper 1.2.1 **non funziona con `av` 19**, la versione installata come sua dipendenza. Il decodificatore chiama `av.open(..., metadata_errors=…)`, un parametro che non esiste più.
  - Soluzione adottata: il servizio **non usa `av`**. Il WAV si decodifica con la libreria standard e si ricampiona a 16 kHz con numpy (`load_wav16k`); il browser invia già 16 kHz.
  - Non ho fatto nessun downgrade.

## 2. Benchmark base vs small (MSI, i5-11400H, 8 GB, CPU INT8, servizio Sara attivo)

**Campioni**: 8 frasi italiane con i termini del progetto (`tools/stt_bench/frasi.json`), ognuna in 4 versioni, per un totale di 32 campioni:
- 2 voci sintetiche (Sara/Kokoro e Paola/Piper);
- ogni voce in versione pulita e in "simulazione microfono" (volume 0,5, rumore a ~20 dB, 16 kHz).

Si carica un solo modello per processo. VAD attivo.

| | **base** | **small** |
|---|---|---|
| Caricamento | 0,9 s | 8,5 s (15 s nel servizio con RAM sotto pressione) |
| RAM del processo (attiva / picco) | 222 / 318 MB | 412 / 692 MB |
| **Errori di parola (WER)**, greedy | 29,4 % | 15,2 % |
| WER, beam 5 | 24,4 % | 16,6 % |
| **WER, greedy + vocabolario** (scelta) | 21,9 % | **7,6 %** (microfono simulato 6,9 %) |
| Termini (Lyra, WebXR, Quest, Blender, realtà estesa, XR Reset) senza → con vocabolario | 19/32 → 32/32 | 20/32 → **32/32** |
| **Tempo per frase** (2–4,5 s di audio) | **~1,0 s** (max 1,1) | **~2,9 s** (max 3,2) |
| Con Sara che genera nello stesso momento | 1,35 s (Sara 3,2 s) | 4,2 s (Sara 3,8 s) |

- **Thread CPU** (0, 4, 6, 12): nessun guadagno. Small resta 2,85–3,0 s, base 0,97–1,04 s.
- **Tempo per frase**: è quasi costante, perché Whisper elabora sempre una finestra di 30 s. Le frasi brevi costano quanto le medie.
- **Vocabolario**: è un suggerimento iniziale (`initial_prompt`) con *Lyra, WebXR, Quest, Blender, realtà estesa, XR Reset*. Senza, «Lyra» non viene mai riconosciuta (0/8 in entrambi i modelli).
- **Esempi** (stesso audio, vocabolario attivo):
  - base: «Lyra **apprilla** scena successiva e **mostra milquizia**», «Mi sento un **post-ancho**»;
  - small: «Lyra apri la scena successiva e mostra 1000 quiz», «Mi sento un po' stanco, possiamo fare una pausa?».

### Modello consigliato: **small + vocabolario** 💡

Sbaglia circa 3 volte meno di base. Gli errori di base stravolgono parole intere, e questo confonderebbe il cervello di C2. Il costo è ~2 s in più di attesa per frase e circa 200 MB di RAM in più. Base resta disponibile come alternativa veloce: basta riavviare il servizio con `--model base`.
- ⚠️ I campioni sono **voci sintetiche**: l'accuratezza con la tua voce reale, con il microfono del Quest e in una stanza vera va misurata nella prova reale.

## 3. Servizio locale di ascolto

`docs/scripts/L7C1_stt_server.py`, venv `tools/venv_stt`, **solo 127.0.0.1:5181**.
- **Rete**: raggiunto dal proxy HTTPS di Vite (`/stt`), stessa origine della pagina.
  - ✅ `https://192.168.1.19:5173/stt/health` → 200;
  - ✅ `http://192.168.1.19:5181` dalla rete → rifiutato.
- **Privacy**: l'audio arriva solo durante la pressione, viene trascritto in memoria e scartato. Nessun file e nessun registro del testo; il servizio registra solo durata e numero di caratteri.
- **Limiti**: audio massimo 30 s (4 MB); una trascrizione alla volta, le richieste sovrapposte ricevono 409 "busy" e la pagina riprova.
- **Errori**: WAV non valido → errore 400 con messaggio.
- **Silenzio**: il VAD (Silero, incluso in faster-whisper) restituisce `speech: false`. ✅ Prova con 2 s di silenzio: testo vuoto, 8 ms.

## 4. Pagina di prova: riquadro "Ascolto · microfono (C1)"

- **"🎤 Tieni premuto per parlare"**: alla pressione Lyra smette di parlare (la sua voce non deve entrare nel microfono) e il microfono si apre. Al rilascio il microfono si chiude e l'audio viene trascritto.
- **Indicatore** del livello del microfono e indicazione "microfono aperto/chiuso".
- **Stato** Ascolto / Trascrizione / Pronta / Errore, con messaggi (silenzio, troppo breve, permesso negato, annullato).
- **Testo riconosciuto** in un campo modificabile, con il tempo di trascrizione (pagina e servizio).
- **"✕ Annulla"**: chiude il microfono e scarta l'audio o il risultato in arrivo.
- **"▶ Ripeti con Sara"**: prova di catena. Lyra pronuncia il testo riconosciuto tramite C0, **senza AI**.
- **VR**: pulsante **"🎤 TIENI PREMUTO"** (grilletto giù = ascolto; rilascio o raggio fuori dal pulsante = fine), **"Mic: annulla"**, **"Ripeti con Sara"**. Il tabellone ha una 4ª riga con stato, livello o testo riconosciuto.
- Il microfono si apre **solo** alla pressione. Si chiude (tracce fermate, AudioContext chiuso) al rilascio, all'annullamento, dopo 30 s o in caso di errore.

## 5. Test (PC)

Microfono simulato nel browser: un flusso audio generato da Sara al posto del microfono reale, perché non posso concedere io il permesso del microfono.

| Prova | Risultato |
|---|---|
| Frase normale (4,2 s) | ✅ «Ciao Lyra, vorrei provare la realtà estesa con il visore Quest.» **esatta** · trascrizione **3,04 s** (servizio 3,02 s) |
| Lyra che parla alla pressione | ✅ si ferma subito |
| Microfono durante la pressione / dopo il rilascio | ✅ aperto / ✅ chiuso, traccia `ended` |
| Silenzio | ✅ "nessuna voce rilevata", audio **non inviato** |
| Annulla durante l'ascolto | ✅ microfono chiuso, audio scartato |
| Annulla durante la trascrizione | ✅ risultato ignorato |
| Tocco breve (< 0,3 s) | ✅ "tieni premuto mentre parli" |
| Limite di durata (2 s nel test, 30 s normale) | ✅ chiusura automatica, trascrizione dei primi 2 s |
| Permesso negato | ✅ "permesso del microfono negato", nessun microfono aperto |
| Rilascio delle risorse | ✅ tutte le 6 tracce aperte nei test risultano chiuse |
| Pagina HTTPS dalla rete (`test-v33.html`, `test-v33.jsx`, `mic-c1.js`) | ✅ 200 |

**RAM con Sara e Whisper (small) attivi** (Blender chiuso in quel momento):
- Sara: 424 MB attivi (picco 1,1 GB con la sessione di riserva, §6);
- ascolto: 383 MB (picco 527 MB);
- **libera: 947 MB su 7,9 GB**.
- 💡 Con Blender aperto la memoria libera scende sotto 0,5 GB e i tempi peggiorano (già visto in C0): durante le prove di conversazione conviene chiuderlo.

**Regressioni** ✅ tutte superate: L7.5 9 · passo 1 7 · passo 2 5 · Video 1 10 · Distanza 10 · bocca 3b 9.

## 6. Protezione di C0 e correzione trovata

- ⚠️ **Difetto di C0 scoperto durante C1**: il modello Kokoro fp16 produce **audio NaN** su alcune frasi (es. «Ciao Lyra, come stai oggi?», «Che ore sono?»). In C0 queste frasi davano errore (422).
  - La causa è l'ottimizzazione del grafo ONNX: con "all" (predefinita) e con "basic" falliscono **frasi diverse** (verificato su 16 frasi).
  - **Correzione** nel servizio Sara: il percorso normale resta **identico** a quello approvato. Solo se l'audio è NaN si ripete la sintesi con una sessione di riserva "basic", caricata al primo bisogno e segnalata nel pacchetto (`timing.onnxSession`).
  - ✅ it01 e it02 dal vivo sono ancora identiche alle approvate (0,0 ms).
  - ✅ Le frasi prima rotte ora funzionano.
  - Con la sessione "basic" l'audio non è identico bit per bit: tempi entro 10 ms, stessa voce.
  - 💡 Soluzione definitiva: il modello **fp32** timestamped dello stesso repository (325 MB) → richiede la tua autorizzazione al download.
- **Le due correzioni discusse in C0 NON sono implementate** (verificato nel file, hash di `lipsync-it.js` invariato):
  - mapping `'ɪ'` assente;
  - nessuna funzione `forgetClip` per liberare la memoria audio (~1 MB per frase dal vivo resta nel browser fino al ricaricamento).
  - Entrambe richiedono la modifica di `lipsync-it.js` (protetto): servono la tua autorizzazione.
- Voce if_sara, bocca Mista, V2 ×1,3, Human, Distanza, bocca 3b ed E0–E7 sono invariati (hash di `lipsync-it.js`, `speech-life.js`, `human-face.js` uguali).

## 7. Quest 3 — ❓ da verificare con la prova reale

Non verificabile dal PC:
- permesso del microfono nel Quest Browser;
- `getUserMedia` e AudioWorklet **durante la sessione immersiva**;
- grilletto premuto e rilasciato sul pulsante VR;
- qualità del microfono del visore;
- tempi in rete.

💡 Il permesso va concesso **prima** di entrare in VR: nella pagina 2D tieni premuto una volta il pulsante. La richiesta di permesso potrebbe non comparire dentro la sessione immersiva.

## 8. File

| File | Azione | SHA-256 (16) |
|---|---|---|
| `docs/scripts/L7C1_stt_server.py` | **nuovo**: servizio di ascolto | `ba54c58dabe9608b` |
| `web/lyra-slice/src/mic-c1.js` | **nuovo**: microfono, WAV 16 kHz, stati, annulla, rilascio | `162f9d7304eb406b` |
| `web/lyra-slice/src/test-v33.jsx` | riquadro C1, pulsanti VR (tieni premuto), 4ª riga del tabellone | `5518dff40554a6c3` |
| `docs/scripts/L7C0_sara_server.py` | sessione di riserva in caso di audio NaN (§6) | `d02e7e7c8dfefb27` → `aed019b0636353c8` |
| `web/lyra-slice/vite.config.js` · `vite.http.config.js` | proxy `/stt` → 127.0.0.1:5181 (aggiunta) | `c6ebc6cf8b0eb0b6` · `5012926938d1151c` |
| `tools/stt_bench/` | campioni, `frasi.json`, `genera_campioni.py`, `benchmark_stt.py`, `risultati_base.json`, `risultati_small.json` | — |
| `reports/lyra2/L7_C1_pannello_2026-12-03.jpg` | screenshot del pannello | — |
| `archive/L7.5_human_backup/` | `test-v33_prima_C1_…`, `vite.config_C0_…`, `L7C0_sara_server_prima_C1_…` | — |

**Non toccati** (hash uguali):
- `App.jsx` `b79e6d1f556d310d` · `alive.js` `6033f411fc595c55` · `speech-life.js` `3f8a33d8b462bd60`;
- `lipsync.js` `75c1baa43e76f563` · `lipsync-it.js` `d0a9767b6cfa7562` · `human-face.js` `542ff626d8714085`;
- `index.html` · `test-v33.html`;
- GLB v32 `8df2d50e48442cd4` · v33 `c131d2b51b3be784` · MASTER v11 `b4568383a79db97c` · REALTIME v75 `0dff87e8ca564bff`.

## 9. Avvio e arresto

Dalla cartella `C:\Users\utente\LYRA_3D_WORKSPACE`, tre finestre PowerShell:
1. Sara: `tools\venv_tts\Scripts\python.exe -I docs\scripts\L7C0_sara_server.py`
2. Ascolto: `tools\venv_stt\Scripts\python.exe -I docs\scripts\L7C1_stt_server.py --model small` (pronto in ~10–20 s; `--model base` per la versione veloce)
3. Pagina: `npm --prefix web/lyra-slice run dev`

- **Fermare**: Ctrl+C in ciascuna finestra. In alternativa:
  - `Stop-Process -Id (Get-NetTCPConnection -LocalPort 5181 -State Listen).OwningProcess` (ascolto);
  - lo stesso con la porta 5180 (Sara).
- **Link**:
  - PC: `https://localhost:5173/test-v33.html?glb=v33`
  - Quest: `https://192.168.1.19:5173/test-v33.html?glb=v33&vr=1`

## 10. Prova sul Quest (da fare)

1. Apri il link Quest. Nella pagina 2D **tieni premuto "🎤 Tieni premuto per parlare"**, accetta il permesso del microfono e di' una frase: deve comparire il testo.
2. Premi "Entra in VR" e avvia la registrazione video.
3. Punta **"🎤 TIENI PREMUTO"**, tieni il grilletto, parla e rilascia. Ripeti 4–5 volte con frasi che contengono «Lyra», «Quest», «WebXR», «Blender», «realtà estesa».
4. Prova anche: silenzio (tieni premuto senza parlare), "Mic: annulla" durante l'ascolto, "Ripeti con Sara".
5. Da osservare:
   - il testo sul tabellone (4ª riga);
   - il tempo di attesa;
   - che la spia del microfono del Quest si spenga dopo il rilascio;
   - gli FPS.
