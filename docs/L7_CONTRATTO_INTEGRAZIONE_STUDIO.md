# L7 — Contratto di integrazione `lyra.speech` (Claude ↔ Codex)

> **Stato: PROPOSTA v1.0.0-draft (2026-11-25)**. Non approvata: richiede la revisione dal lato Lyra Intelligence Studio (Codex) e l'approvazione dell'utente.
> Nessuna implementazione avviata. Legenda: ✅ verificato · 💡 proposta · ❓ da verificare.
> Contesto: `docs/LYRA_ECOSYSTEM_ARCHITECTURE.md` · piano: `docs/L7_piano_voce_visemi_2026-11-25.md`.

---

## 1. Scopo e principi

Un **pacchetto parlato** descrive *una battuta* di Lyra: l'audio più tutto ciò che deve muoversi in sincronia con esso. Lo stesso pacchetto serve in due modalità:
- **A, realtime**: viewer WebXR su PC e Quest 3;
- **B, produzione video**: render deterministico delle riprese di Lyra 2.0, montate nello Studio.

Principi:
1. **L'audio è la timeline master.** È coerente con la regola dello Studio (`AGENTS.md`). Tutti i tempi sono in **secondi dall'inizio dell'audio decodificato**.
2. **Dato, non codice**: nessun segreto, nessuna URL firmata, nessun riferimento a un fornitore nella parte normativa (il fornitore compare solo in `provenance`).
3. **Determinismo**: i pesi al tempo `t` sono una funzione pura del pacchetto (§7). Nessuno smoothing che dipenda dal fotogramma.
4. **Compatibilità in avanti**: i consumatori ignorano i campi sconosciuti; cambi incompatibili solo con una nuova versione maggiore.
5. **Nomi stabili**: visemi ed espressioni usano gli identificatori di `docs/L3_mappa_arkit_visemi.json` e i preset E0–E7 approvati.

---

## 2. File

| File | Contenuto |
|---|---|
| `<id>.speech.json` | il pacchetto (questo contratto), UTF-8 |
| `<id>.wav` / `<id>.mp3` | audio referenziato con percorso **relativo** al JSON |

Studio 💡: i file stanno accanto alle generazioni vocali del progetto, cioè vicino a dove oggi `voice.ts` scrive `<gen>.mp3` e `<gen>.json`. La collocazione esatta la decide Codex.

---

## 3. Schema (v1)

```jsonc
{
  "schema": "lyra.speech",            // costante
  "version": "1.0.0",                 // semver del contratto
  "id": "6f0c…-uuid",                 // uuid v4
  "createdAt": "2026-11-25T10:00:00Z",
  "language": "it-IT",
  "text": "Prima capire. Poi fare.",  // testo pronunciato (esatto)

  "audio": {
    "uri": "6f0c….wav",               // relativo al JSON; mai URL firmate
    "format": "wav",                  // "wav" (produzione, PCM 16/24 bit) | "mp3" (realtime)
    "sampleRate": 48000,              // produzione: 48000 (= render.py dello Studio)
    "channels": 1,
    "durationSec": 2.437,             // durata dell'audio DECODIFICATO
    "sha256": "…",                    // del file audio: lega il pacchetto all'audio esatto
    "leadInSec": 0.0                  // eventuale silenzio iniziale già incluso nell'audio
  },

  "words": [                          // opzionale ma raccomandato
    { "text": "Prima", "start": 0.05, "end": 0.42 },
    { "text": "capire.", "start": 0.42, "end": 1.02 }
  ],

  "phonemes": [                       // opzionale (se il fornitore o un allineatore li dà)
    { "p": "p", "start": 0.05, "end": 0.11 }
  ],

  "visemes": {
    "set": "oculus15",                // unico valore ammesso in v1
    "segments": [                     // OBBLIGATORIO: segmenti, non campioni per fotogramma
      { "v": "PP", "start": 0.05, "end": 0.11, "w": 1.0 },
      { "v": "I",  "start": 0.11, "end": 0.19, "w": 0.8 }
    ],
    "curve": {                        // parametri del valutatore (§7), in SECONDI
      "model": "lyra-coart-1",
      "attackSec": 0.04,
      "releaseSec": 0.08,
      "minClosureSec": 0.06,          // PP/FF tenuti almeno così
      "gain": 1.0                     // scala globale (taratura L7.4)
    }
  },

  "expressions": [                    // preset E0–E7 sovrapposti al parlato
    { "preset": "E1", "start": 0.0, "end": 2.437, "weight": 0.6, "easeInSec": 0.3, "easeOutSec": 0.3 }
  ],

  "head": [                           // piccoli movimenti (ossa head/neck), opzionale
    { "type": "nod", "t": 0.45, "durationSec": 0.35, "amplitudeDeg": 3.0 },
    { "type": "tilt", "t": 1.30, "durationSec": 0.60, "amplitudeDeg": 2.0 }
  ],

  "gaze": [                           // opzionale; in assenza vale il default del consumatore
    { "start": 0.0, "end": 2.437, "target": "viewer" }   // "viewer" | "camera" | {"yawDeg":…, "pitchDeg":…}
  ],

  "events": [                         // marcatori di sincronizzazione liberi
    { "t": 1.02, "type": "marker", "name": "fine-frase-1" }
  ],

  "provenance": {                     // informativo, MAI usato per la logica
    "tts": { "provider": "elevenlabs", "model": "…", "voiceId": "…" },
    "alignment": { "source": "tts-characters", "tool": "…" },  // tts-visemes | tts-characters | whisper-words | manual
    "generator": "lyra-speech@0.1.0",
    "rules": "it-visemi-1"
  }
}
```

### Vincoli di validità
- `0 ≤ start < end ≤ audio.durationSec + 0.050`, per ogni elemento con intervallo.
- `visemes.segments` ordinati per `start`; sovrapposizioni ammesse (servono alla co-articolazione).
- `w`, `weight` ∈ [0, 1].
- `v` ∈ i 15 identificatori di §4; `preset` ∈ `E0…E7`.
- Pacchetto massimo: 10 minuti di audio, 20.000 segmenti (limiti di sicurezza, da confermare con Codex).

---

## 4. Visemi — 15 Oculus (✅ già nel GLB Lyra 2.0)

| `v` nel contratto | morph target nel GLB | Suoni italiani tipici (bozza regole `it-visemi-1`) |
|---|---|---|
| `sil` | `viseme_sil` | pausa, silenzio |
| `PP` | `viseme_PP` | p, b, m (chiusura labbra, almeno `minClosureSec`) |
| `FF` | `viseme_FF` | f, v |
| `TH` | `viseme_TH` | (inglese; non usato in italiano) |
| `DD` | `viseme_DD` | t, d, l |
| `kk` | `viseme_kk` | c/ch dura, g/gh dura, q |
| `CH` | `viseme_CH` | c/g dolce, sc, gl, gn |
| `SS` | `viseme_SS` | s, z |
| `nn` | `viseme_nn` | n |
| `RR` | `viseme_RR` | r |
| `aa` | `viseme_aa` | a |
| `E` | `viseme_E` | e, è, é |
| `I` | `viseme_I` | i |
| `O` | `viseme_O` | o, ò |
| `U` | `viseme_U` | u |

I consumatori applicano `viseme_<v>` ai morph target **per nome**, mai per indice.

## 5. Espressioni E0–E7 (✅ preset approvati nel viewer)

| `preset` | Nome | Note |
|---|---|---|
| `E0` | Neutro | ferma anche i visemi finti del ciclo di test |
| `E1` | Sorriso | |
| `E2` | Sicura | |
| `E3` | Entusiasta | "parlato entusiasta" nei video di riferimento |
| `E4` | Attenta | |
| `E5` | Curiosa | |
| `E6` | Preoccupata | |
| `E7` | Sorpresa | |

Le ricette (preset → pesi ARKit) oggi sono nel codice del viewer (`web/lyra-slice/src/App.jsx`). 💡 In L7.1 vanno estratte in `docs/L7_preset_espressioni.json`, così lo Studio e Immersive Web usano gli stessi numeri. Regola di composizione: le espressioni non toccano i morph della bocca usati dai visemi (jaw, mouth*), o li scalano: i dettagli vanno definiti in L7.1.

---

## 6. Movimenti della testa e sguardo
- `head[]`: `nod` (cenno su/giù), `tilt` (inclinazione laterale), `turn` (rotazione). Profilo a campana di durata `durationSec`, centrato in `t`.
- `gaze[]`: bersaglio per intervallo. Nel realtime `viewer` = utente/camera XR; nel render video `camera` = camera di ripresa.
- Questi segnali **si sommano** al comportamento procedurale di base (`alive.js`: micro-saccadi, respiro). Nel render deterministico anche il comportamento di base va reso funzione del tempo, con seme fisso (§8).

---

## 7. Valutatore deterministico (`lyra-coart-1`) 💡

`pesi(t)` restituisce `{ viseme_xx: [0,1], …15 }` e dipende **solo** da `t` e dal pacchetto:

1. Per ogni segmento `s`: `a(t) = s.w · rampa(t; s.start − attackSec, s.start) · (1 − rampa(t; s.end, s.end + releaseSec))`, dove `rampa` è uno smoothstep 0→1. PP/FF: `end` portato almeno a `start + minClosureSec`.
2. Per ogni visema: `peso = max` sui segmenti dello stesso visema.
3. Normalizzazione: se la somma supera `0,95`, tutti i pesi vengono scalati perché sommino `0,95`. Poi `× gain`.
4. `sil` riempie il resto (opzionale per il consumatore).

**Proprietà richieste**:
- stesso `t` → stessi pesi, in qualunque fps e in qualunque linguaggio (JS, TS, Python), entro `1e-6`;
- nessun accumulo di stato.

Il realtime calcola `t` dall'orologio audio (`AudioContext.currentTime − t0`). Il video usa `t = n / fps` (Studio: 30 fps).

---

## 8. Riproduzione

### A — Realtime (viewer, Quest)
- L'audio si riproduce con Web Audio e si avvia con un gesto dell'utente (❓ policy del browser Quest).
- Ogni fotogramma si applica `pesi(t)`. Il lip-sync acustico esistente resta il **ripiego** per audio senza pacchetto.
- Priorità: pacchetto > microfono > ciclo visemi di test.

### B — Video deterministico
- Il render delle riprese di Lyra 2.0 (offline, nel workspace 3D) valuta `pesi(n/fps)` e i movimenti con seme fisso.
- Produce MP4 (h264/aac, 30 fps, 48 kHz) o sequenza PNG con alfa.
- Nello Studio entra come **take `external`** di una scena ✅ (meccanismo esistente), con l'audio della scena identico per hash (`audio.sha256`).

---

## 9. Versionamento
- `version` semver. **Minore**: solo campi aggiunti e opzionali. **Maggiore**: rinomine, rimozioni, cambi di significato.
- Un consumatore che non conosce la versione **maggiore** rifiuta il pacchetto con un errore esplicito; con una versione minore più nuova, ignora i campi sconosciuti.
- Le regole di conversione hanno una versione propria (`provenance.rules`, es. `it-visemi-1`): cambiarle non cambia il contratto, ma va annotato.

## 10. Errori (codici comuni)

| Codice | Quando | Comportamento atteso |
|---|---|---|
| `SPEECH_SCHEMA_INVALID` | JSON non valido o fuori vincoli | rifiuto; messaggio con il percorso del campo |
| `SPEECH_VERSION_UNSUPPORTED` | versione maggiore sconosciuta | rifiuto |
| `SPEECH_AUDIO_MISSING` | audio non trovato | rifiuto (B); realtime: niente parlato |
| `SPEECH_AUDIO_MISMATCH` | hash o durata diversi da `audio` | B: rifiuto; A: avviso + uso dell'audio |
| `SPEECH_TIMING_OVERFLOW` | tempi oltre la durata + 50 ms | rifiuto |
| `SPEECH_NO_VISEMES` | `segments` vuoto | A: ripiego acustico; B: rifiuto |
| `SPEECH_PROVIDER_FAILED` | errore del TTS (solo nei servizi) | nessun pacchetto prodotto; nessun addebito ripetuto senza conferma |

## 11. Test di compatibilità 💡
- **Fixture di riferimento** (in L7.1): `fixtures/lyra.speech/it-001.speech.json` + `it-001.wav` (frase breve), più `it-001.expected.json` con i pesi attesi a `t` = 0,10 · 0,25 · 0,50 · … s.
- Ogni consumatore (viewer, render offline, Studio se adotta il valutatore) verifica i propri risultati contro `expected` con tolleranza `1e-6`.
- Validazione dello schema: JSON Schema (`docs/schemas/lyra.speech.v1.schema.json`, da creare in L7.1). Lo Studio può derivarne lo schema Zod.
- Casi limite: audio senza parole, pacchetto con solo `sil`, segmenti sovrapposti, durata al limite +50 ms, versione 1.1 con campi sconosciuti.

## 12. Sicurezza
- Nessuna chiave, token o URL firmata nel pacchetto.
- I servizi che chiamano un TTS leggono le chiavi lato server, ognuno dalla propria configurazione.
- Ogni generazione a pagamento richiede **preventivo e conferma**, come già fa lo Studio (`voice.ts`: quote → start).

## 13. Domande aperte (da chiudere con Codex e l'utente)
1. ElevenLabs con timestamp (allineamento per carattere) è utilizzabile nello Studio senza cambiare il flusso preventivo/conferma? ❓
2. Dove salvare `*.speech.json` nello storage di progetto dello Studio?
3. Clip di scena WAV a 48 kHz anche per l'audio TTS (oggi MP3 44,1 kHz)? Proposta: conversione in WAV 48 kHz al momento dell'approvazione.
4. Le riprese di Lyra 2.0 entrano come take `external` (formato, alfa sì o no, risoluzione)?
5. Lo Studio prevede scene 3D o camere proprie (oggi assenti)? Se sì, il contratto aggiunge `camera[]` in una versione 1.x.
