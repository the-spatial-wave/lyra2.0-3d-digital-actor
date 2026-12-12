# L7 · C2 — Cervello conversazionale: proposta architetturale (2026-12-03)

> Stato: **⏸ SOSPESA dall'utente il 03/12** (resta opzione futura, Priorità 4 della roadmap). Era solo una proposta: niente installato, scaricato o implementato. Vedi `reports/lyra2/LYRA_2.0_REPORT_CONSOLIDATO_2026-12-03.md` §F–H.
> Legenda: ✅ verificato · 💡 stima o proposta · ❓ non verificato.

## 1. Pipeline obiettivo

```
Microfono (C1) → Whisper small (C1, 127.0.0.1:5181) → testo
  → CERVELLO (nuovo servizio, 127.0.0.1:5182, dietro il proxy Vite /brain)
      → eventi frase per frase: {text, expr E0–E7, intent, pauseAfter}
  → Sara (C0, 127.0.0.1:5180), una frase alla volta → lip-sync → Human Realism
```

La voce, il volto e l'ascolto **non cambiano**: il cervello è un modulo sostituibile (opzione D).

## 2. Misure di partenza sul MSI (✅ 03/12)

| Risorsa | Valore |
|---|---|
| GPU dedicata | GTX 1650 Max-Q, **4096 MiB di VRAM, 0 MiB usati** (il browser usa la GPU integrata) |
| RAM libera | **747–881 MB su 7,9 GB**, file di paging 8,4 GB in uso |
| Chi la occupa | 4–5 processi `claude` (app desktop, ~1,7 GB), Chrome ~0,9 GB, **Sara 445 MB**, **Whisper small 302 MB**, Defender 148 MB. Blender è chiuso |
| Runtime LLM già presenti | **nessuno** (Ollama e llama.cpp assenti, nessun `.gguf`): qualsiasi LLM locale richiede un download |
| Tempi misurati in C0/C1 | Whisper small ~2,9 s per frase (4,2 s se Sara sintetizza nello stesso momento); Sara ~1 s per frase breve |

**Conclusione** 💡: il limite vero è la **RAM**, non la VRAM. Un modello locale ha senso solo se gira **interamente sulla GPU**, che oggi è inutilizzata. In più, la GPU non contende la CPU a Whisper e Sara: il dato C1 (2,9 s → 4,2 s con contesa) mostra quanto costa la contesa sulla CPU.

## 3. Confronto delle soluzioni

| | **A. Motore a regole** | **B. LLM locale piccolo, quantizzato, su GPU** | **C. API gratuita** | **D. Architettura modulare** |
|---|---|---|---|---|
| Cos'è | Intenzioni riconosciute da parole chiave → risposte scritte a mano, con espressione | Modello 1,5–4 B parametri in Q4, via `llama-server` (llama.cpp) | Gemini / Groq / Mistral via Internet | Contratto unico; A, B e C sono adattatori intercambiabili |
| Italiano | Perfetto ma **chiuso**: solo ciò che è scritto | 💡 Da discreto a buono sui 3–4 B; scarso sotto 1,5 B. Da misurare | 💡 Ottimo | = adattatore scelto |
| RAM host | ✅ ~0 (dentro un servizio Python leggero, ~30 MB 💡) | 💡 ~300–600 MB (runtime + contesto), con modello tutto in VRAM | 💡 ~30 MB | +0 |
| VRAM | 0 | 💡 1,2 GB (1,5 B) – 2,8 GB (4 B) | 0 | — |
| Dimensione su disco | KB | 💡 1–2,5 GB per modello + runtime ~100–300 MB | 0 | — |
| Latenza alla prima frase | 💡 < 50 ms | 💡 0,5–1,5 s (prefill + prima frase; GPU stimata 20–40 token/s) | 💡 0,3–1,5 s + rete; picchi e limiti | — |
| Costo | 0 | 0 (energia) | 0 entro i limiti | 0 |
| Privacy | Totale, locale | Totale, locale | **Il testo esce dal PC** (vedi §4) | Dipende dall'adattatore |
| Compatibilità con Lyra | ✅ Contratto pieno, espressioni sempre valide | 💡 Buona con output vincolato da grammatica (GBNF) | 💡 Buona, ma account e chiave | Nucleo della proposta |
| Rischi | Rigido; non "conversa" davvero | RAM al limite; driver CUDA o crash Vulkan (CLAUDE.md §4); qualità variabile; licenze | Termini che cambiano; limiti giornalieri; dipendenza dalla rete; account dell'utente | Poco, se il contratto è stabile |

Le stime 💡 sui modelli vengono dalla mia conoscenza generale, non da misure su questa macchina: **vanno sostituite da un banco di prova** (§7, passo 2).

## 4. API gratuite: condizioni lette alla fonte il 03/12

| Servizio | Cosa dice la pagina ufficiale | Limiti | Valutazione |
|---|---|---|---|
| **Google Gemini** (aistudio.google.com/docs/terms, in vigore dal 23/03/2026) ✅ | Gratuito: contenuti usati per migliorare i prodotti, possibile revisione umana. **Eccezione**: chi è nello SEE, in Svizzera o nel Regno Unito ha i termini dei servizi a pagamento (nessun addestramento) anche sulla quota gratuita. Però le **app rese disponibili a utenti SEE** devono usare servizi a pagamento. Età minima 18 anni; uso professionale | ❓ Non pubblicati per Flash e Flash-Lite: si leggono in AI Studio per progetto | Buona per un **prototipo personale**. Non per Lyra pubblica (servirebbe il piano a pagamento) |
| **Groq** (console.groq.com/docs/your-data) ✅ | Per impostazione predefinita **non conserva** i dati d'inferenza; registri di affidabilità e abuso fino a 30 giorni; dati su GCP negli USA. La pagina **non dice** nulla sull'addestramento | ❓ La tabella letta è del piano Developer (es. 30 richieste/min, 1.000/giorno); i limiti del piano Free non sono stati letti | Veloce; ma dati in USA e limiti gratuiti non verificati |
| **Mistral** (help.mistral.ai e docs.mistral.ai) ✅ | In modalità gratuita i dati **possono essere usati per l'addestramento** (opt-out possibile). Soprattutto: **la modalità Free non include l'uso dell'API** (errore HTTP 402) | — | **Escluso**: oggi non è gratuito via API |

Per tutte vale: **il testo trascritto lascia il PC** (finora tutto è locale). Inoltre servono un account e una chiave che **crea e inserisce l'utente**. La chiave starebbe solo nel servizio locale del cervello, mai nella pagina.

## 5. Contratto del cervello (opzione D)

**Pagina ⇄ servizio** (`POST /brain/turn`, risposta in streaming NDJSON, una riga per evento):

```json
{"type":"turn","id":"t42"}
{"type":"sentence","i":0,"text":"Ciao, sono Lyra.","expr":"E1","intent":"saluto","pauseAfter":0.25}
{"type":"sentence","i":1,"text":"Oggi esploriamo la realtà estesa.","expr":"E0","intent":"spiegazione","pauseAfter":0}
{"type":"end","id":"t42","reason":"done"}
```

- `expr` ∈ E0–E7 (catalogo L3); `intent` ∈ {saluto, risposta, spiegazione, domanda, conferma, scuse, non_so, chiusura}; `pauseAfter` 0–0,8 s.
- Massimo **4 frasi** per turno, ognuna **≤ 160 caratteri**. Il limite deriva dai vincoli di Sara, che non si toccano: 300 caratteri, una sintesi alla volta (409), `KEEP` 6.
- **Lato LLM** (solo B): il modello **non** produce JSON intero, che è fragile sui modelli piccoli e blocca lo streaming. Produce una riga per frase, `E1|saluto|Ciao, sono Lyra.`, vincolata da una grammatica GBNF. Il servizio la valida (espressione fuori elenco → E0) e la trasforma nell'evento sopra.
- Ogni adattatore (A regole, B llama-server, C API) implementa la stessa funzione `turn(testo, storia_breve) → eventi`. La pagina non sa quale c'è dietro.

## 6. Frase per frase, turno, interruzione

**Problema** ✅ (verificato nel codice): `lipsync-it.js` imposta `speechState.active = false` alla fine di ogni clip (riga 181). `human-face.js` (riga 325) fa partire il sorriso di fine enunciato quando "parla" passa da vero a falso. Concatenando più clip, Lyra sorriderebbe **tra una frase e l'altra**.

**Soluzione senza toccare i file protetti** 💡: il valore `speaking` arriva a Human Realism da `test-v33.jsx` (righe 593 e 600), che **non è protetto**. Si introduce un oggetto `TURN` nella pagina di prova:

- `speaking = speechState.active || TURN.open`: il turno resta "parlante" tra le frasi, quindi niente sorriso intermedio. Il sorriso arriva una sola volta, a fine turno, valutato sull'ultima frase.
- Coda sequenziale: mentre suona la frase *i*, Sara sintetizza la *i+1*. Il cervello intanto può già generare la *i+2*.
- `pauseAfter` diventa una breve attesa tra le clip.
- **Interruzione**: un solo `TURN.token`. Tenere premuto il microfono (`micDown` chiama già `speakStop`), oppure "Ferma", incrementa il token, interrompe il fetch del cervello (AbortController; il servizio smette di generare se la connessione cade), scarta le sintesi in coda e ferma l'audio. Il turno chiuso così è "incompleto": nessun sorriso (stessa regola di "Ferma" oggi).
- ❓ Da verificare in prova: se `speech-life` e i blink si comportano bene sul cambio di traccia a metà turno. Se servisse toccare `lipsync-it.js` o `human-face.js`, mi fermerei a chiedere.
- Più clip per turno rendono più importante la correzione aperta `forgetClip` (C0). Resta **aperta**, insieme a `'ɪ'`.

**Bilancio dei tempi** (dalla fine del parlato dell'utente all'inizio della voce di Lyra):

| Tratto | A | B |
|---|---|---|
| Whisper small | ✅ ~2,9 s | ✅ ~2,9 s |
| Cervello, prima frase | 💡 < 0,05 s | 💡 0,5–1,5 s |
| Sara, prima frase | ✅ ~1 s | ✅ ~1 s (💡 meno contesa CPU se l'LLM sta in GPU) |
| **Totale** | **💡 ~4 s** | **💡 ~4,5–5,5 s** |

Oggi il tratto più lungo è **Whisper**, non il cervello.

## 7. Raccomandazione

1. **D come struttura**, sempre.
2. **Primo esperimento a costo zero: A** (§8). Nessun download, ~0 RAM. Collauda tutto ciò che resta valido per qualsiasi cervello: contratto, coda di frasi, turno senza sorrisi intermedi, interruzione ed espressioni sul Quest.
3. **Passo successivo, che richiede la tua approvazione: B su GPU**. Banco di prova di 2–3 modelli (💡 candidati da verificare: Qwen 2.5/3 da 1,5–4 B, Gemma 3 da 1–4 B, Llama 3.2 3B; licenza per l'uso in UE ❓ da controllare per ciascuno). Su un set fisso di 15 domande italiane misurerei: tempo alla prima frase, VRAM, RAM host, frasi fuori grammatica. **La qualità la giudichi tu.** Runtime proposto: `llama-server` portabile (cartella in `tools/`, nessun servizio di sistema, si chiude come Sara). Versione **CUDA**, che però avevi escluso in C1: serve un tuo sì esplicito. Vulkan è sconsigliato per i crash già visti (CLAUDE.md §4).
4. **C solo come adattatore facoltativo**, se B non convince: Gemini con account tuo, per uso personale, sapendo che il testo esce dal PC.

## 8. Primo esperimento C2-A (proposto, non avviato)

- `docs/scripts/L7C2_brain_server.py`, Python standard senza dipendenze nuove: venv di Sara oppure Python di sistema ❓ da decidere. In ascolto solo su 127.0.0.1:5182, proxy `/brain` aggiunto alle due config Vite (è l'unica modifica di config).
- Adattatore "regole": ~25 intenzioni (saluto, chi sei, cosa sai fare, WebXR, Quest, realtà estesa, XR Reset, formazione digitale, AI, grazie, ripeti, non ho capito, arrivederci…), 2–3 varianti ciascuna, con espressione e intento. Risposta di ripiego elegante: "Non lo so ancora, ma posso raccontarti…".
- Pagina di prova: `TURN`, coda di frasi, interruzione. Pulsante "Parla con Lyra" (microfono → cervello → Sara).
- Test: sorriso solo a fine turno, interruzione a metà turno, 409 di Sara, cervello spento, regressioni L7.5/C0/C1. Poi verifica sul Quest.
- Nessuna modifica a `App.jsx`, `alive.js`, `speech-life.js`, `lipsync*.js`, `human-face.js`, GLB, rig, Blender, voce di Sara, Whisper, viewer ufficiale.

## 9. Personalità (bozza del testo di sistema, per B e C)

> Sei Lyra, guida digitale di XR Reset. Elegante, curiosa, calma e autorevole. Parli italiano naturale e parlato, frasi brevi (massimo 4 per risposta, ognuna sotto le 25 parole). Non usi elenchi, emoji, markdown, né numeri scritti in cifre complicate. Se non sai, lo dici con garbo. Ti occupi di realtà estesa, WebXR, intelligenza artificiale, esperienze immersive e formazione digitale. Per ogni frase scegli un'espressione tra E0–E7 e un intento.

Per A, le stesse regole valgono come guida di stile delle risposte scritte a mano.

## 10. Decisioni richieste all'utente

1. Avviare l'esperimento **C2-A** (zero download)?
2. In seguito, autorizzare il **banco di prova B**: download di `llama-server` CUDA e di 2–3 modelli GGUF (~1–2,5 GB ciascuno) in `tools/`?
3. Considerare o no **C** (Gemini) come adattatore di riserva?
