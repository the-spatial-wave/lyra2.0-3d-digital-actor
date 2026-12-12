# L7 — Piano: voce di Lyra e visemi sincronizzati

> Data: 2026-11-25 · Stato: **piano, da approvare** — nessuna implementazione avviata, nessun servizio esterno contattato.
> Legenda: ✅ verificato · 💡 proposta · ❓ da verificare

---

## 1. Obiettivo

Lyra riceve un **testo** (oggi scritto a mano, domani prodotto dall'AI), lo **pronuncia con la sua voce** e muove la bocca con **visemi sincronizzati all'audio**. Insieme alla voce arrivano l'espressione del viso (preset E0–E7), lo sguardo e piccoli movimenti della testa.

Criterio di uscita di L7 (CLAUDE.md §7): **specifica API + prototipo funzionante verificato** sul PC e sul Quest 3.

---

## 2. Cosa esiste già

| Componente | Stato | Dove |
|---|---|---|
| 15 visemi Oculus nel GLB (`viseme_sil … viseme_U`), nomi stabili | ✅ | `docs/L3_mappa_arkit_visemi.json`, GLB v32 |
| ARKit-52 + preset espressioni E0–E7 (approvati) | ✅ | `web/lyra-slice/src/App.jsx` |
| Sguardo verso l'utente, testa, respiro (ossa) | ✅ | `web/lyra-slice/src/alive.js` |
| Lip-sync **acustico** da file o microfono (volume + formanti F1/F2 → vocali, sibilanti) | ✅ funziona, ❓ mai provato con voce reale sul Quest | `web/lyra-slice/src/lipsync.js` |
| Limite del lip-sync acustico: niente P/B/M (labbra chiuse) né F/V; le vocali sono stimate | ✅ noto | report L3 |
| Collegamento a un motore di sintesi vocale (TTS) | ❌ non esiste | — |
| Collegamento a un'AI che genera le risposte | ❌ non esiste (fuori da questo piano, vedi §9) | — |

---

## 3. Architettura proposta 💡

```
testo (+ emozione)
   │
   ▼
[Servizio voce]  ── backend locale (Node, sul PC) ── chiave del fornitore TTS qui, MAI nel browser
   │   chiama il TTS → audio + tempi (visemi, fonemi o caratteri)
   │   converte tutto nei 15 visemi Oculus
   ▼
"pacchetto parlato" JSON  { audio, timeline visemi, parole, emozione }
   │
   ▼
[Player nel viewer]  speech.js
   │   riproduce l'audio con l'orologio di Web Audio
   │   ogni fotogramma: visemi dalla timeline + co-articolazione + ampiezza dal volume reale
   │   emozione → preset E0–E7; parole accentate → piccoli cenni della testa
   ▼
morph target del GLB (stessa interfaccia di oggi: { viseme_xx: peso })
```

Il player non deve dipendere dal fornitore di TTS:
- ogni fornitore ha un piccolo **adattatore** che produce lo stesso pacchetto;
- il **lip-sync acustico** di oggi resta come **ripiego**, per l'audio senza tempi e per il microfono.

---

## 4. Scelte che spettano a te (L7.0)

### 4.1 Fornitore della voce

Disponibilità di voci italiane, eventi visema in italiano e prezzi vanno **tutti verificati ❓** prima di decidere.

| Opzione | Come dà i tempi | Pro | Contro |
|---|---|---|---|
| **A. Azure AI Speech** (cloud) | Eventi "viseme" con tempi; anche pesi blendshape stile ARKit | Visemi nativi, voci neurali italiane | Account Azure, costi a consumo, ❓ supporto visemi per l'italiano |
| **B. Amazon Polly** (cloud) | "Speech marks" di tipo viseme e word | Visemi nativi, voci neurali italiane; AWS è già collegato a questa sessione | Account AWS, costi, voci meno espressive |
| **C. ElevenLabs** (cloud) | Tempi per **carattere** (allineamento) → fonemi italiani → visemi | Voci molto naturali ed espressive, possibile voce personalizzata | Visemi ricavati da noi (l'italiano si legge quasi come si scrive, quindi è fattibile); costi |
| **D. Piper / sherpa-onnx** (locale, gratuito) | Fonemi con durate dal motore stesso | Gratis, privato, funziona offline, anche nel browser | Voce meno naturale; ❓ prestazioni sul Quest |

💡 **Raccomandazione**: fare il prototipo con **due fornitori a confronto**, uno con visemi nativi (A o B) e uno con voce più espressiva (C). Lo scopo è decidere sulla base di prove concrete, con il metodo solito: varianti affiancate e scelta tua.

### 4.2 Altre decisioni
- **La voce di Lyra**: ascolto di 4–6 voci femminili italiane sulle stesse frasi; scegli tu. Eventuale voce personalizzata solo con tua decisione esplicita.
- **Budget mensile** e account da usare. Le chiavi le crei tu: io non creo account e non inserisco chiavi o password.
- **Privacy**: con un fornitore cloud i testi pronunciati vanno ai suoi server. Va bene per demo e corsi XR Reset?

---

## 5. Fasi

| # | Fase | Contenuto | Risultato verificabile |
|---|---|---|---|
| **L7.0** | Decisioni e verifiche | Supporto italiano e visemi dei fornitori scelti, prezzi, scelta della voce | Tabella con fonti; tue scelte |
| **L7.1** | Specifica API | `docs/L7_api_voce_visemi.md`: formato del pacchetto parlato, tabelle di conversione fornitore → 15 visemi Oculus, regole italiane fonema → visema, emozioni → E0–E7 | Documento approvato (interfaccia stabile come i nomi delle shape key) |
| **L7.2** | Player nel viewer | `speech.js`: riproduzione precisa con Web Audio, timeline, co-articolazione (anticipo ~40 ms, sovrapposizione tra visemi vicini), P/B/M sempre a labbra chiuse, ampiezza modulata dal volume reale, precedenza su ciclo visemi e microfono | Prova **senza rete** con un pacchetto di esempio scritto a mano |
| **L7.3** | Servizio voce locale | Piccolo server Node sul PC: `POST /speak {testo, voce, emozione}` → pacchetto parlato; chiave solo in `.env` lato server; cache per testo già detto | Pacchetti reali per le frasi di prova |
| **L7.4** | Confronto e taratura | 4–6 frasi italiane di prova che coprono tutti i visemi (p/b/m, f/v, s/z, r, l, gn, tutte le vocali). Varianti affiancate: acustico di oggi · fornitore 1 · fornitore 2; intensità dei visemi | Video del viewer PC + Quest; **tua scelta** |
| **L7.5** | Espressione mentre parla | Emozione → preset E0–E7 (con E3 "parlato entusiasta"); occhiolini e sguardo durante il parlato; cenni della testa sulle parole accentate (dai tempi delle parole) | Clip di prova approvate |
| **L7.6** | Quest | FPS (≥ 72), tempo dal testo al primo suono, sincronia audio-bocca; pulsanti VR "Parla" con frasi di prova | Misure sul visore |

Ordine 💡: L7.0 → L7.1 → **L7.2 subito dopo la specifica**, perché si prova con un pacchetto di esempio, senza account né costi. Poi L7.3 → L7.4 → L7.5 → L7.6.

---

## 6. Dettagli tecnici chiave 💡

- **Visemi Oculus usati** (CLAUDE.md §5C): `sil PP FF TH DD kk CH SS nn RR aa E I O U`.
- **Regole italiane fonema → visema** (bozza, da tarare in L7.4):

  | Fonemi | Visema |
  |---|---|
  | p b m | PP (labbra chiuse, durata minima garantita ~60 ms) |
  | f v | FF |
  | t d | DD |
  | n | nn |
  | l | DD / nn |
  | c/k g dura | kk |
  | c/g dolce, sc, gl, gn | CH |
  | s z | SS |
  | r | RR |
  | vocali | a → aa · e/è → E · i → I · o/ò → O · u → U |
  | pause | sil |

  TH (inglese) quasi mai usato in italiano.
- **Sincronia**: si usa l'orologio di Web Audio (`currentTime`), non i timer. Obiettivo: bocca leggermente in anticipo sul suono, mai in ritardo percettibile. ❓ Le soglie di tolleranza (indicativamente pochi decimi di secondo, più strette per il ritardo) vanno confermate sulla letteratura e provate a vista.
- **Volume reale**: l'analizzatore di `lipsync.js` si riusa sull'audio del TTS per scalare l'apertura (sillabe deboli = bocca meno aperta). Così l'articolazione non sembra "da robot".
- **Quest e browser**: l'audio parte solo dopo un gesto dell'utente (pulsante) ❓ da verificare nel browser del Quest. Il servizio voce gira sul PC e il Quest lo raggiunge in rete locale, come il viewer su `:5175`.
- **Latenza per l'AI (futuro)**: sintesi a frasi, cioè si parla la prima frase mentre si genera la seconda, oppure in streaming se il fornitore lo consente ❓.

---

## 7. Rischi

| Rischio | Impatto | Mitigazione |
|---|---|---|
| Il fornitore non dà visemi per l'italiano | Visemi imprecisi | Adattatore da fonemi o caratteri (regole §6) o ripiego acustico |
| Costi a consumo | Budget | Cache delle frasi ricorrenti (saluti, guide dei corsi), limite mensile |
| Chiave esposta | Sicurezza | Chiave solo nel servizio locale; mai nel codice del viewer né nei GLB |
| Ritardo percepito sul Quest | Esperienza | Pre-generazione delle frasi fisse; misura in L7.6 |
| Visemi troppo marcati o troppo deboli | Aspetto | Taratura con varianti affiancate (L7.4), come per le espressioni L3 |

---

## 8. Cosa NON cambia

- Il GLB: nessuna nuova shape key, servono quelle già cotte in L3. Eventuali ritocchi delle forme solo dopo il confronto L7.4 e con la tua approvazione.
- I nomi dei visemi e delle shape key (interfaccia stabile).
- Il lip-sync acustico attuale resta disponibile (microfono, file).

---

## 9. Fuori da questo piano (passi successivi)

- **Cervello AI**: domanda dell'utente → risposta testuale + emozione (Lyra Intelligence Studio). L'interfaccia del pacchetto parlato è pensata per collegarlo dopo, senza cambiare il player.
- **Riconoscimento vocale** dell'utente (parlare a Lyra), gesti delle mani, idle animati.

---

## 10. Prossimo passo proposto

Con la tua approvazione: **L7.0** (verifica fornitori e voci, nessun account creato da me) e **L7.1** (specifica API). Poi L7.2, il player provato con un pacchetto di esempio, senza costi.

---

## 11. Revisione dopo l'audit dell'ecosistema (2026-11-25)

Fonte: `docs/LYRA_ECOSYSTEM_ARCHITECTURE.md`.

- **Lo Studio (Codex) ha già ElevenLabs**, con preventivo e conferma per ogni generazione, ma senza timestamp. → ElevenLabs diventa il **primo candidato** di L7.0 (da verificare l'endpoint con allineamento per carattere ❓). Evitare un secondo flusso TTS di produzione: il servizio voce di L7.3 serve **solo al realtime** del viewer.
- **La modalità B (video) entra nello Studio come take `external`** (meccanismo già esistente), quindi la prima integrazione non richiede modifiche allo Studio.
- **Determinismo**: il formato del §3 diventa il contratto `lyra.speech` v1 (`docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md`), con visemi a segmenti e un valutatore funzione pura del tempo (`lyra-coart-1`). Il lip-sync acustico resta il ripiego.
- **L7.1** comprende ora anche: JSON Schema, estrazione dei preset E0–E7 in JSON, fixture `it-001` con pesi attesi, revisione di Codex.
- **Guida di tono** per la scelta della voce: `C:\Users\utente\Dev\XR_RESET_BUNDLE\04_STYLIZE\lyra_voice.md` (calma, autorevole, frasi brevi).

---

## 12. L7-A — Primo parlato italiano (2026-11-27) 🧪 prototipo, in attesa di valutazione

**Fonte audio e tempi (nessuna nuova dipendenza)**: voce Windows **Microsoft Elsa Desktop (it-IT, SAPI)**, già installata. Lo script `docs/scripts/L7A_sapi_timeline.ps1` genera WAV + eventi fonema/visema/parola **prodotti dal motore** (`PhonemeReached`, `SpeakProgress`). Frasi `it01`, `it02` in `web/lyra-slice/public/l7a/`.
- ✅ A **16 kHz** la timeline coincide con il WAV (rapporto 1,000; pause entro ~20–30 ms dai silenzi misurati, `L7A_check_timeline.py`). ⚠️ A 22 050 Hz i tempi SAPI risultano ×1,378: bug evitato.
- Tipi di allineamento distinti nel pacchetto: `provenance.alignment.source = "tts-phonemes"` (motore). Nessun tempo manuale o stimato in L7-A, salvo la divisione in parti uguali dei gruppi di fonemi con lo stesso istante (dittonghi, es. "a͡i") — **stimata**.

**Catena** (`web/lyra-slice/src/lipsync-it.js`): adattatore SAPI → pacchetto `lyra.speech` v1 → valutatore `lyra-coart-1` (funzione pura di t) → player Web Audio (orologio `AudioContext`, compensazione `outputLatency + baseLatency`). Mapping IPA → Oculus `it-visemi-1` riusabile per Piper e Kokoro (stessi fonemi IPA).
- **Estensione sperimentale** `closureDominance: 0.85` (non nel contratto v1): durante il nucleo di PP/FF gli altri visemi si attenuano. Senza, alcune P/B/M restano a 0,56 con la bocca ancora aperta (0,39).

**Pagina di prova** `test-v33.html`, sezione "L7-A": `itNN · A acustico` (lipsync.js attuale) / `itNN · B timeline`, stesso WAV e stesso modello; `Volto` / `Figura intera` (solo camera); pulsanti VR "Parla A/B". Mentre parla, l'espressione resta ma senza `jawOpen/mouthClose/mouthFunnel/mouthPucker`. Console: `__l7a.previewAt(id, t)` (fermo immagine), `__l7a.rec` (pesi registrati). Viewer ufficiale, GLB e pose non toccati.

**Risultati (PC, v33)**:
| Misura | A acustico | B timeline |
|---|---|---|
| Picco PP (P/B/M) | **0,00** (mai) | ≥ **0,84** su tutte le 19 chiusure, bocca aperta residua ≤ 0,11 |
| Picco FF (F/V) | **0,00** | ≥ **0,78** su tutte le 10 |
| Vocali (picco/nominale) | stimate da formanti | mediana 0,86–0,88, minimo 0,53 (vocali brevi tra due M) |
| Sincronia | segue il volume, ritardo ~40–110 ms di smussatura | pesi = valutatore(t) esatti (errore 0); compensazione latenza 58 ms sul PC |
- Verifica visiva a fermo immagine: PP labbra chiuse ✅, FF labbro sotto i denti ✅, "a" di "Mamma" apertura modesta → da tarare (`gain`, peso `aa`).

**Aperti**: ❓ qualità della voce Elsa (è robotica rispetto alle neurali, serve solo come banco di prova); ❓ latenza e sincronia sul Quest; taratura intensità (L7.4); Piper `it_IT-paola-medium` (GPL-3.0 il motore, voce MIT/dataset CC0, 63 MB, allineamenti solo dopo patch del modello `piper.patch_voice_with_alignment`) e Kokoro `if_sara` (Apache-2.0, voto C) **non installati**.

### 12.1 Prova sul Quest 3 (registrazione dell'utente, 27/11 08:04, 78 s, v33)
Analisi del video `Desktop\17-com.oculus.vrshell-20261127-080453-0.mp4`: frasi trovate confrontando l'audio con i WAV (correlazione 0,98–0,99): it01 a 11,04 / 24,25 / 51,08 / 62,46 s, it02 a 35,68 s. Fotogrammi della bocca a 30 fps su "possiamo fare" (t 4,05–4,85 s della frase).
- **Modalità** riconosciute dalla bocca: 11,04 e 51,08 = **A** (bocca molto aperta con i denti, nessuna chiusura su M e F); 24,25 e 62,46 = **B** (chiusura visibile sulla M di "possiamo").
- **Sincronia B** ✅: la M (timeline 4,59–4,65 s) appare chiusa a 4,52–4,62 s → entro 1 fotogramma (33 ms), leggermente in anticipo, mai in ritardo. Riferimento = audio della registrazione (❓ eventuale scarto audio/video della cattura del Quest non misurabile).
- **P/B/M** ✅ in B; **F/V** in B: labbra strette, leggibile poco a quella distanza (~1,8 m).
- ⚠️ **Vocali in B troppo poco aperte** nel visore rispetto ad A: da tarare (gain / pesi vocali), come già visto sul PC per la "a" di "Mamma".
- **FPS** sul pannello VR durante il parlato: 91–112 (≥ 72 ✅).

### 12.2 Varianti di apertura delle vocali (modalità B) — 27/11, in attesa di scelta
Pagina di prova: pulsanti "Vocali B" V1–V4 (anche nel pannello VR; la variante attiva è scritta sul pannello FPS) e **"Mosaico vocali"** (fermo immagine 5 momenti × 4 varianti, render fuori schermo). Mosaico salvato: `reports/lyra2/L7A_mosaico_vocali_V1-V4_2026-11-27.jpg`.
| Variante | Cosa cambia | Vocali (mediana / minimo / sature) | P/B/M |
|---|---|---|---|
| V1 ×1,0 | come la prova Quest | 0,68 / 0,26 / 0 su 76 | ≥ 0,84 |
| V2 ×1,3 | vocali ×1,3 dopo la normalizzazione | 0,88 / 0,34 / 17 su 76 | ≥ 0,84 |
| V3 ×1,6 | vocali ×1,6 | 1,00 / 0,42 / **49 su 76** (tutte uguali) | ≥ 0,84 |
| V4 ×1,3 + mandibola 0,3 | V2 + `jawOpen` ARKit dalle vocali (a > o > e > u/i) | come V2, più apertura della mandibola | ≥ 0,84; mandibola durante le chiusure ≤ 0,05 |
- Osservazione: `viseme_aa` del GLB, anche a 1,0, apre poco la mandibola → V1–V3 si somigliano; solo V4 apre davvero la "a". Nessuna modifica al GLB: `jawOpen` esiste già (ARKit-52).
- ❓ In V4 la "a" mostra l'interno della bocca e la lingua: valutare a vista se è credibile. `jawOpen` non è nel contratto `lyra.speech` v1: se scelta, va aggiunta alla specifica (L7.1).
- ✅ **Scelta dell'utente (27/11): V2 ×1,3**, ora predefinita nel prototipo (`speechState.vowelGain` e `curve.vowelGain` = 1,3). V1/V3/V4 restano selezionabili nella pagina di prova. `vowelGain` non è nel contratto v1: da aggiungere alla specifica in L7.1.

### 12.3 Confronto voci Elsa / Paola / Sara (27/11) — in attesa di ascolto e scelta dell'utente
**Installazione** (autorizzata): venv isolato `tools/venv_tts` (Python 3.13.17, 17 pacchetti, tutte wheel binarie win_amd64/cp313, nessuna compilazione) · versioni in `tools/venv_tts_versioni.txt` (piper-tts 1.8.0, kokoro-onnx 0.6.1, onnxruntime 1.32.0, onnx 1.23.2, numpy 2.5.5, phonemizer 3.6.0, espeakng-loader 0.2.4…). Python di sistema non toccato.
| Componente | Fonte | Licenza | Dimensione | SHA-256 (16) |
|---|---|---|---|---|
| venv `tools/venv_tts` | PyPI | piper GPL-3.0, kokoro-onnx MIT, onnxruntime MIT | 222 MB | — |
| `it_IT-paola-medium.onnx` (+ .json, MODEL_CARD) | HF `rhasspy/piper-voices` | voce MIT, dati CC0 | 63,2 MB | `f9b8658aa8c01f82` |
| `kokoro-v1.0.onnx` (fp32) | GitHub `thewh1teagle/kokoro-onnx` model-files-v1.0 | Apache-2.0 | 325,5 MB | `7d5df8ecf7d4b187` |
| `voices-v1.0.bin` | idem | Apache-2.0 | 28,2 MB | `bca610b8308e8d99` |
Totale modelli `tools/tts_models` 398 MB · totale complessivo ≈ 620 MB. Alternative Kokoro più leggere non scaricate: fp16 177 MB, int8 92 MB.

**Campioni** (Elsa invariata): `public/l7a/it0N.wav` (Elsa, 16 kHz) · `public/l7a/paola/it0N.wav` (22,05 kHz) · `public/l7a/sara/it0N.wav` (24 kHz), ciascuno con `.timeline.json` (schema SAPI). Script: `docs/scripts/L7A_tts_piper_kokoro.py`. Durata it01: Elsa 9,76 s · Paola 6,74 s · Sara 6,21 s.

**Timestamp**:
- **Piper ✅ prodotti dal motore**: `PiperVoice.load(..., include_alignments=True)` patcha il modello **in memoria** (file .onnx intatto); tutte le frasi hanno `phoneme_alignments`; somma dei campioni = lunghezza audio esatta; pause allineate ai silenzi misurati entro ~20–40 ms. Pause tra frasi (0,35 s) inserite dallo script (durata nota). Nessuna opzione CLI usata.
- **Kokoro ❌ dal motore / 🧪 stimati**: il modello v1.0 espone solo `audio` (nessuna uscita `duration`) → `create_timed()` restituisce 0 tempi. Stima: fonemi eSpeak distribuiti sulle zone con voce (pesi vocale 1 / consonante 0,65), pause ≥ 120 ms ancorate alla punteggiatura più vicina. `timing_source = "estimated:…"` nel JSON e `provenance.alignment.estimated = true` nel pacchetto.
- Chiusure P/B/M e F/V in B con ogni voce ≥ 0,82 (mapping e sincronia invariati).

**Pronuncia (dai fonemi, non da ascolto)**:
- "Lyra": Elsa dice **"Laira"** (a͡i), Paola e Sara **"Lira"** (eSpeak legge y = i) → va deciso come si pronuncia il nome (si può forzare scrivendo "Laira" o con fonemi).
- eSpeak (Paola e Sara) non allunga la doppia di "viaggio" (vjadʒo) e usa ɔ aperta in "buongiorno", "bordo" (in italiano standard sono chiuse); "u" trascritta ʊ. Da verificare all'ascolto.
- Kokoro `if_sara`: voto ufficiale C (VOICES.md).

**Ascolto nella pagina di prova**: sezione L7-A → "Voce: Elsa / Paola / Sara" poi `itNN · B timeline` (o A acustico); **"Ascolta 3 voci it01 / it02"** = stessa frase in modalità B, Elsa → Paola → Sara in sequenza. In VR: "Voce elsa/paola/sara" e "Ascolta 3 voci"; voce e variante scritte sul pannello FPS.
- ✅ **Scelta dell'utente (27/11): Sara (Kokoro `if_sara`)**, ora voce predefinita nella pagina di prova (Elsa e Paola restano selezionabili).
- Limite: con `kokoro-v1.0.onnx` i tempi sono **stimati**. 💡 Esiste un export pubblico con durate: HF `onnx-community/Kokoro-82M-v1.0-ONNX-timestamped` (Apache-2.0, agg. 2025-02-21; `onnx/model.onnx` 325,5 MB · `model_fp16.onnx` 163,2 MB · `model_quantized.onnx` 92,3 MB · `voices/if_sara.bin` 0,5 MB). ❓ Compatibilità con kokoro-onnx 0.6.1 (input `input_ids`, uscita `duration`) e uguaglianza della voce: da provare, **non scaricato**.

### 12.4 Sara con tempi dal motore (27/11) 🧪
- **Modello** (autorizzato): HF `onnx-community/Kokoro-82M-v1.0-ONNX-timestamped`, Apache-2.0 → `tools/tts_models/kokoro_ts/` (`model_fp16.onnx` 163,2 MB `220724d5c5e0cc01`, `if_sara.bin` 0,5 MB `409b69248798fcdc`, README, config). Ingressi `input_ids/style/speed`, uscite `waveform` + **`durations`**.
- ✅ Voce `if_sara` **identica** a quella di `voices-v1.0.bin` (differenza 0,0).
- kokoro-onnx 0.6.1 cerca un'uscita chiamata `duration` (singolare): lo script abilita `has_timings` sull'istanza, **libreria non modificata**. Sintesi in fp16 (non fp32 come i primi campioni di Sara): audio `public/l7a/sara_ts/` 6,51 s / 5,25 s (pause dopo ogni segno di punteggiatura, gestite dalla libreria).
- **Qualità dei tempi del motore** (`docs/scripts/L7A_timing_quality.py`): vocali nella voce 82–88 %; l'ultimo fonema prima di una pausa riceve anche il silenzio di coda (es. "a" di Lyra 440 ms, voce reale 110 ms); ritardo sistematico.
- **Correzioni misurate sull'audio** (dichiarate in `timing_source`; originale del motore conservato in `*.timeline.engine.json`): troncamento del fonema prima della pausa alla fine reale della voce + spostamento globale **−60 ms** (uguale nelle due frasi → sistematico). Risultato: vocali nella voce **100 %**, P/B/M/F/V 100 %, ripresa dopo le pause entro ±40 ms — **come Paola (Piper)**.
- Pagina di prova: voce **"Sara (motore)"** = predefinita; "Sara (stimati)" resta per confronto. Chiusure in B ≥ 0,84.
- ❓ Da ascoltare: la resa fp16 e le pause aggiunte rispetto ai primi campioni Sara.

### 12.5 Pulizia dei comandi della pagina di prova (27/11, richiesta dell'utente)
Pannello `test-v33.html` riorganizzato in sezioni: **1 · Lyra parla (voce Sara)** — ▶ Frase 1, ▶ Frase 2, ■ Ferma; Bocca: *Precisa* (= modalità B, tempi dei fonemi) / *Dal suono* (= A, lip-sync acustico, **predefinita dal 27/11: l'utente la trova migliore**); Vista: Volto / Figura intera · **2 · Espressione** — Neutra (E0), Sorriso (E1), Entusiasta (E3), Ciclo visemi · **3 · Postura** — A1, A1 + idle, A2, A3, Torna a riposo · **Diagnostica** (chiusa): pulsanti di prova del braccio sinistro, "A1 elegante (= A1)" e "Riposo ossa", conservati come da handoff. Pannello VR con lo stesso ordine (parlato in alto) e tabellone "FPS · bocca precisa/dal suono".
Tolti dai pannelli: Elsa, Paola, Sara (stimati), "Ascolta tutte le voci", varianti vocali V1–V4, Mosaico. **File e funzioni conservati**: audio in `public/l7a/` (Elsa), `paola/`, `sara/`; varianti e mosaico da console (`__t33.mosaic()`, `__l7a.speechState.vowelGain`). Vocali fisse su V2 ×1,3.

### 12.6 Bocca "mista" (27/11) 🧪 — in attesa di valutazione
L'utente preferisce "Dal suono" alla "Precisa". Misure su Sara it01: "Dal suono" **apre meno** (mediana vocali 0,32 contro ~0,6) ma è **fluida** (86 % dei fotogrammi con bocca aperta, ~3,6 variazioni/s); la "Precisa" saltella (~6,9/s); entrambe confermano che la preferenza riguarda la fluidità, non l'ampiezza.
**Mista** (`evaluateMix` in `src/lipsync-it.js`, funzione pura di clip e t, stesso orologio audio della B):
- apertura continua = inviluppo del volume dell'audio (calcolato una volta: RMS 20 ms, attacco ~40 ms, rilascio ~110 ms) × `MIX.open` 0,6;
- forma della vocale = vocali della timeline sfumate su ±60 ms; consonanti di lingua/denti × `MIX.cons` 0,35;
- P/B/M e F/V dalla timeline con curve **strette** (attacco 20 ms, tenuta min 50 ms, rilascio 30 ms): con le curve standard le vocali brevi di Kokoro ("Mamma mia", 30–90 ms) restavano chiuse.
Risultati (Sara it01/it02): chiusure ≥ 0,90 con apertura 0 al centro di ogni P/B/M/F/V; apertura mediana 0,34 (≈ "dal suono"); 2,7–2,9 variazioni/s (più fluida di entrambe). "Mamma": a 0,47 → M 1,00 → a 0,41 → M 1,00.
Pagina di prova: Bocca **Mista** predefinita; "Dal suono" e "Precisa" restano per confronto (anche in VR).
- ✅ **Approvata dall'utente (27/11): bocca Mista** con Sara (Kokoro, tempi dal motore + correzioni). Resta predefinita nella pagina di prova. ❓ Non ancora provata sul Quest.

### 12.7 Stato a fine L7-A (27/11)
Approvati: voce **Sara** (`sara_ts`), bocca **Mista**, vocali V2 ×1,3 (usate dalla Precisa). Tutto solo nella pagina di prova (`test-v33.html`, `src/lipsync-it.js`); viewer ufficiale, GLB, rig e pose non toccati.
Aperti: prova Mista sul Quest (sincronia, leggibilità a ~1,5 m, FPS); pronuncia del nome ("Lira" con eSpeak vs "Laira"); `vowelGain`, `closureDominance`, bocca mista e inviluppo da aggiungere alla specifica `lyra.speech` (L7.1); TTS dal vivo (oggi frasi pre-generate); espressioni E0–E7, sguardo e testa durante il parlato (L7.5).

## 13. L7.5 — Espressioni E0–E7 e "Vita nel parlato" (2026-11-27) 🧪 in attesa di valutazione
Solo pagina di prova (`test-v33.html` + `src/test-v33.jsx`). **Non toccati** (SHA-256 verificati prima/dopo): `App.jsx`, `alive.js`, `lipsync.js`, `lipsync-it.js`, `index.html`, GLB v32/v33, clip idle. Copia della pagina prima di L7.5: `archive/L7.5_backup/test-v33_prima_L7.5.jsx`.

**File nuovi**: `src/speech-life.js` (modulo), `src/speech-life-tests.js` (test e mosaici, caricati solo da console).

**Espressioni E0–E7**: ricette importate da `App.jsx` (`EXPRESSIONS`, unica fonte, nessuna copia; tolta la vecchia copia parziale E0/E1/E3 della pagina). Transizione esponenziale come il viewer ufficiale (`dt × 6`, ~0,3 s). Priorità del lip-sync: mentre parla le forme che aprono la bocca (`jawOpen`, `mouthClose/Funnel/Pucker/Shrug/UpperUp/LowerDown/Roll`, `jaw*`…) vanno a 0 e le altre forme della bocca (sorriso, broncio, pressione) a ×0,7, **sfumate** in ~0,2 s (prima: cancellate di colpo). Gestore pronto da riusare nel viewer ufficiale quando verrà sbloccato (oggi il viewer ufficiale ha la sua logica: non modificato).

**Vita nel parlato** (Spenta = riferimento, predefinita · Sobria · Espressiva), funzione pura di t sull'orologio della timeline (bocca Mista o Precisa; con "Dal suono" resta spenta perché `lipsync.js` non ha orologio). Eventi ricavati una volta per frase da parole, fonemi, pause e punteggiatura del testo; **mai dal volume**. Se il pacchetto porta `events` espliciti si usano quelli. Accento tonico **stimato** con la regola della parola piana (la timeline Kokoro non ha marcatori di accento). ⚠️ Nei JSON di Sara i tempi delle **parole** sono 60 ms dopo i fonemi (la correzione −60 ms è stata applicata solo ai fonemi): `buildLife` rileva lo scarto costante e lo toglie (JSON non modificato); esempi: «Buongiorno» → ɔ a 0,331 s, «Mamma» → a a 0,057 s.
| Canale | Quando | Sobria | Espressiva |
|---|---|---|---|
| Sopracciglia (`browInnerUp` + 0,8 × `browOuterUp`, somma ≤ 1) | nucleo delle frasi pari e di quelle che chiudono con `: ! ?`; Espressiva anche l'attacco delle altre | 0,14 | 0,26 (+0,10 attacco) |
| Cenno della testa (collo 35 % + testa 65 %) | nucleo di ogni frase (`.` 1,0 · `:` 0,9 · `,` 0,6; nessuno sulle domande) | 1,6° | 2,8° |
| Inclinazione laterale alternata per frase | — | 0 | 1,2° |
| Sguardo (ossa degli occhi, non `eyeLook*` usati da E5) | confini di periodo `. : ! ?` o pause ≥ 0,2 s | 2,5° | 4° |
| Blink | pause ≥ 0,25 s (Sobria) / ≥ 0,15 s + confini con punteggiatura (Espressiva), refrattario 1,2 s, riempitivo dopo 4 s; durante il parlato sostituiscono il blink periodico | 3 + 2 per frase | 4 + 4 |
Testa e occhi: delta **additivi** dopo `alive.js` (undo/apply a ogni fotogramma come il livello idle: nessun accumulo anche con "Sguardo on/off"); gli occhi compensano il cenno (restano sull'utente), quindi niente doppia animazione. Ingresso 0,15 s, uscita 0,25 s (anche con "Ferma" a metà cenno); durante l'uscita l'orologio della vita prosegue, così un blink o un cenno in corso si concludono (niente occhi fermi a metà); cambio di modalità durante il parlato sfumato in ~0,3 s.

**Comandi**: PC — sezione 1 "Vita nel parlato: Spenta/Sobria/Espressiva", "Confronta 3 modalità: Frase 1/Frase 2" (stessa frase Spenta → Sobria → Espressiva); sezione 2 tutte le E0–E7. VR — pannello a 3 colonne (prima 2 colonne × 13 righe; ora 10 righe, pulsante più basso a 0,74 m da terra, misurato): Vita ×3, Confronta F1/F2, ◀ Espressione ▶, Neutra; tabellone: FPS · bocca, "vita X · espressione · ms del modulo", confronto in corso. Diagnostica conservata.

**Test** (PC, `await __l75.runTests()`, 90 Hz simulati, v33) — tutti ✅:
- T1 E0–E7 senza parlato = ricetta (errore ≤ 3e-6), passo max 0,047/fotogramma.
- T2 1440 nuclei P/B/M e F/V × E0–E7 × 3 modalità: Mista ≥ **0,90**; Precisa ≥ 0,82 (invariata da L7-A); forme che aprono la bocca = 0; bocca identica nelle 3 modalità.
- T8 chiusura **reale** delle labbra (vertici mediani, spazio testa): 480 P × E0–E7 × 3 modalità, sempre labbra a contatto (−2,55…−2,96 mm; vocali aperte +2,8…+6,2 mm), scarto peggiore rispetto a E0 Spenta = 0.
- T3 scatti: passo max per fotogramma sopracciglia 0,027 · cenno 0,23° · inclinazione 0,10° · sguardo 0,60° · morph espressione 0,027 · blink 0,139 (limiti 0,03 · 0,45° · 0,2° · 0,7° · 0,06 · 0,15). Corretti un salto dell'inclinazione tra due frasi (somma invece di sovrascrittura) e il blink congelato a fine frase.
- T4 ritorno pulito in 72 casi (frase intera, "Ferma" a metà, fine del parlato a metà dell'ultimo blink): vita 0, blink di nuovo periodico, espressione = ricetta.
- T9 allineamento: scarto parole 0,06 s rilevato, 88/88 e 69/69 fonemi assegnati a una sola parola, vocali toniche attese, finestre dello sguardo dentro le pause reali (1,15–1,51 · 2,44–2,58 · 2,07–2,36 · 3,27–3,37 s).
- T5 ossa: cenno 2,8° sulla testa e 0,001° sull'occhio; sguardo 4° solo sull'occhio; undo esatto (differenza 0 per componente) e nessuna deriva in 300 cicli.
- T6 costo sul PC: `evalLife` 0,001 ms, ossa 0,025 ms, aggiornamento medio dal vivo ~0,01 ms. Tabellone VR: righe ≤ 443 px su 498 (nessun taglio). T7 ampiezze Spenta 0 < Sobria < Espressiva.
- Dal vivo (audio reale, Mista + Sobria + E1): picchi come previsti, blink dalla timeline, a fine frase tutto a 0.

**Confronto visivo** (fermo immagine, stessi istanti): `reports/lyra2/L7.5_vita_confronto_frase1_2026-11-27.jpg`, `…frase2…`, `L7.5_espressioni_E0-E7_chiusura_P_2026-11-27.jpg`. Rifarli: `__l75.mosaic(rows, cols)`.

**Aperti / da valutare**: ❓ Quest 3 non provato (FPS, leggibilità a ~1,8 m, sincronia): `https://192.168.1.19:5173/test-v33.html?glb=v33&vr=1`, leggere "vita … ms" e FPS sul tabellone. ❓ Scelta Sobria/Espressiva (nessuna è definitiva). ❓ Sorriso ×0,7 durante il parlato: da valutare a vista. Accento stimato dal testo (non dal motore). Da aggiungere alla specifica `lyra.speech` (L7.1): `events`, modalità di vita.
