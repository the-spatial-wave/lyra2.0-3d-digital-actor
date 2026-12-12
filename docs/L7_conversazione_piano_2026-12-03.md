# L7 — Conversazione vocale interattiva: piano proposto (2026-12-03)

> **Stato: 💡 PROPOSTA, nessuna implementazione.** Ogni fase parte solo con l'approvazione dell'utente.
> Legenda: ✅ verificato · 💡 proposta · ❓ non verificato.
> Base: passi L7-A (voce Sara + bocca Mista, approvati), L7.5 Human (passi 1–3b, approvati in pagina di prova).
> Documenti collegati: `docs/L7_piano_voce_visemi_2026-11-25.md`, `docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md` (contratto `lyra.speech`, bozza), `docs/L7_CONVAI_RESEARCH.md`.

## 1. Obiettivo

Una persona parla a Lyra (PC o Quest 3), Lyra ascolta, risponde con la voce Sara, con bocca Mista, espressioni E0–E7 e il livello Human.
Ciclo: **ascolto → capisco → penso → parlo → torno ad ascoltare**.

## 2. Cosa esiste già

| Pezzo | Stato |
|---|---|
| Voce Sara (Kokoro locale, `tools/venv_tts`, modello `kokoro_ts` fp16 con durate) | ✅ installata e approvata; oggi le frasi sono **pre-generate** (`public/l7a/sara_ts/`) |
| Correzioni dei tempi (troncamento prima delle pause, −60 ms) | ✅ fatte a posteriori dallo script L7-A; vanno rese automatiche |
| Player: bocca Mista (`evaluateMix`), timeline `lyra.speech`, espressioni, Human 1–3b | ✅ nella pagina di prova |
| Microfono, riconoscimento vocale, cervello AI, server locale | ❌ nulla |

**Misura di oggi (✅, PC dell'utente, CPU, Sara fp16):**

| Frase | Audio | Tempo di sintesi |
|---|---|---|
| caricamento modello (una volta) | — | 1,95 s |
| «Ciao!» | 0,91 s | 0,30 s (1,64 s alla prima chiamata, riscaldamento) |
| 34 caratteri | 2,40 s | 0,67–0,73 s |
| 118 caratteri | 6,92 s | 2,3 s |

→ Sara genera circa **3 volte più veloce del tempo reale** (RTF ≈ 0,3). Generando **una frase alla volta**, la prima frase può partire ~0,3–0,7 s dopo che il testo è pronto. 💡 Il Quest non può eseguire Kokoro da solo in modo ragionevole: la voce si genera sul PC.

## 3. Architettura proposta 💡

```
Quest 3 / PC (browser, pagina di prova)            PC dell'utente (rete locale)
┌──────────────────────────────┐   HTTPS LAN   ┌─────────────────────────────────┐
│ microfono → (audio o testo)  │ ───────────►  │ server locale Lyra (Python)     │
│                              │               │  1. ascolto: STT (fase C1)      │
│ player Lyra: Sara + Mista +  │ ◄───────────  │  2. cervello (fase C2)          │
│ espressioni + Human          │  WAV + tempi  │  3. Sara/Kokoro → lyra.speech   │
│ stati: ascolta/pensa/parla   │  per frase    │     (una frase alla volta)      │
└──────────────────────────────┘               └─────────────────────────────────┘
```

- Il PC fa da **server locale** sulla rete di casa; nessun dato esce dalla LAN finché non si sceglie un servizio cloud.
- Le risposte arrivano **frase per frase** (pacchetti `lyra.speech`): Lyra inizia a parlare mentre il resto si genera.
- Il viewer ufficiale, `App.jsx`, `speech-life.js`, `lipsync*.js`, GLB e rig **non cambiano**: tutto in una pagina di prova (💡 nuova `test-conversazione.html` oppure una sezione di `test-v33.html`).
- Il cervello resta sostituibile: in futuro può essere Lyra Intelligence Studio (Codex) attraverso lo stesso contratto.

## 4. Decisioni che spettano a te

### 4.1 Ascolto (riconoscimento vocale)
| Opzione | Pro | Contro |
|---|---|---|
| **a. Whisper locale sul PC** (es. faster-whisper, modello small/medium) 💡 consigliata | privato, gratuito, buon italiano | **nuova dipendenza** (~0,5–1,5 GB); con 8 GB di RAM e CPU i5 la latenza va misurata ❓ (stima 1–3 s per frase) |
| b. Riconoscimento del browser (Web Speech API) | zero installazioni | sul Quest Browser ❓ supporto non verificato; in Chrome l'audio va ai server Google |
| c. Servizio cloud (es. ElevenLabs Scribe, OpenAI) | veloce, preciso | a pagamento, audio fuori casa, chiavi da gestire |

### 4.2 Cervello (chi scrive le risposte)
| Opzione | Pro | Contro |
|---|---|---|
| **a. Risposte predefinite** (copione/menù, nessuna AI) 💡 per partire | gratis, prevedibile, prova tutto il resto del flusso | non conversa davvero |
| b. Claude API (cloud) | qualità, italiano ottimo, tono di Lyra da `lyra_voice.md` | a pagamento, testo fuori casa, chiave sul server locale |
| c. LLM locale | privato | con 8 GB di RAM e GTX 1650 (4 GB): modelli piccoli, italiano e latenza scarsi ❓ |
| d. Lyra Intelligence Studio (Codex) | un solo cervello nell'ecosistema | dipende dal lavoro di Codex; repo da non toccare |

Il cervello restituisce anche l'**emozione** (E0–E7) per ogni frase, così il volto la segue.

### 4.3 Altre scelte
- Pronuncia del nome: «Lira» (Sara/eSpeak oggi) o «Laira».
- Avvio dell'ascolto: **pulsante "tieni premuto per parlare"** 💡 (semplice e affidabile in VR) oppure ascolto continuo con rilevamento della voce (più naturale, più rischio di falsi avvii e dell'eco della voce di Lyra).
- Interruzione (barge-in): rimandata a dopo C4 💡.

## 5. Fasi 💡

| Fase | Contenuto | Nuove dipendenze / costi | Criterio di uscita |
|---|---|---|---|
| **C0 — Sara dal vivo, senza microfono né AI** | server locale Python (solo libreria standard + venv già esistente) che riceve un testo e restituisce WAV + tempi corretti in automatico, frase per frase; nella pagina di prova: campo di testo / frasi pronte → Lyra parla. Stati base pensa/parla | **nessuna** | latenza misurata (PC e Quest), lip-sync identico ai campioni approvati, HTTPS su LAN funzionante |
| **C1 — Ascolto** | microfono nel browser (anche sul Quest), STT scelto in 4.1, trascrizione mostrata a schermo; stato «ascolto» nel volto (sguardo verso l'utente, piccolo cenno) | secondo 4.1 (richiede consenso) | italiano trascritto correttamente su 20 frasi di prova; latenza misurata |
| **C2 — Cervello** | collegamento al cervello scelto in 4.2, con risposta + emozione; tono da `lyra_voice.md`; risposte brevi | secondo 4.2 (richiede consenso) | 10 scambi di prova coerenti; costi misurati se cloud |
| **C3 — Vita nella conversazione** | transizioni ascolta → pensa → parla → ascolta con Human (blink, volto, Distanza, bocca emotiva), emozione per frase | nessuna | test automatici sugli stati + valutazione video sul Quest |
| **C4 — Prova sul Quest** | sessione completa in VR, misure di FPS, latenza «fine domanda → prima parola», privacy | nessuna | risultati misurati sul visore e tua approvazione |

**Latenza obiettivo** 💡: fine della domanda → prima parola di Lyra ≤ 2–3 s (STT + cervello + prima frase Sara ≈ 0,3–0,7 s). Durante l'attesa Lyra mostra lo stato «pensa» (sguardo che si sposta, sopracciglia), non resta ferma.

## 6. Rischi

- **HTTPS**: la pagina è servita in HTTPS (necessario per il microfono); il server locale deve essere raggiungibile in HTTPS o tramite il proxy del server di sviluppo ❓ (eventuale modifica di `vite.config` da approvare).
- **RAM 8 GB**: Kokoro (~0,5 GB) + Whisper + Blender aperto possono saturare la memoria ❓.
- **Eco**: con ascolto continuo il microfono può sentire la voce di Lyra (soprattutto sul PC con casse).
- **Correzioni dei tempi dal vivo**: oggi fatte a posteriori; vanno automatizzate e verificate (chiusure P/B/M/F/V ≥ 0,84 come in L7-A).
- **FPS in AR**: la conversazione si prova in VR («Entra in VR»), dove gli FPS sono più alti.

## 7. Cosa NON cambia

MASTER v11, REALTIME v75, GLB v32/v33, rig G9, pose/idle, capelli/abito/scarpe, voce Sara e bocca Mista, `App.jsx`, `alive.js`, `speech-life.js`, `lipsync*.js`, viewer ufficiale, Studio di Codex e altri progetti.

## 8. Prossimo passo proposto

Con la tua approvazione: **fase C0** (nessuna dipendenza nuova, nessun costo, niente microfono né AI). Intanto scegli le opzioni di 4.1 e 4.2, che servono solo da C1 in poi.
