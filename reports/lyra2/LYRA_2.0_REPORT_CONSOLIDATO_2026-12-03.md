# Lyra 2.0 — Report consolidato (3 dicembre 2026, aggiornato al 5 dicembre)

> **Aggiornamento 05/12**: lo stato di 4–5 dicembre è nel nuovo **§L** in fondo. Ripartenza: `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`.

> Fotografia dello stato reale del progetto al 03/12/2026, ricavata **solo dai documenti esistenti** e da un controllo degli hash e del codice fatto oggi. Nessun test nuovo.
> Notion: "Lyra 2.0 — Report consolidato e stato del progetto (3 dicembre 2026)" https://app.notion.com/p/42bd9cb0aa008107bc4dc3e24195fc84 (figlia della pagina del caso studio del 22/11).
> Workspace `C:\Users\utente\LYRA_3D_WORKSPACE` · Punto di ripartenza (al 03/12, superato): `docs/PROMPT_RIPARTENZA_2026-12-03.md` → `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md`. **Dal 05/12: `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`.**
>
> **Legenda di stato**
> - ✅ **Approvato**: deciso dall'utente.
> - 🟢 **Implementato e verificato**: funziona ed è testato, ma non ancora approvato.
> - 🧪 **Sperimentale**: esiste solo nella pagina di prova `test-v33.html`.
> - 💡 **Proposto o pianificato**: niente è stato implementato.
> - ⏸ **Sospeso**.
> - ❓ **Da verificare**.
> - 🐞 **Bug aperto**.

---

## 0. Sintesi

**Cosa c'è oggi.** Lyra 2.0 è un avatar Genesis 9 completo:
- MASTER Blender e derivazione REALTIME;
- GLB per il Quest 3 validato e approvato (v32);
- un viewer WebXR funzionante sul visore.

Sopra il modello è cresciuto un sistema di performance, **tutto nella pagina di prova** e mai nel viewer ufficiale:
- voce italiana locale (Sara), con bocca sincronizzata;
- espressioni E0–E7 durante il parlato;
- "Human Realism": blink, volto, comportamenti del video 1, bocca emotiva;
- voce da testo libero (C0);
- ascolto del microfono (C1).

**Decisione del 03/12.** Il cervello conversazionale (C2) è **sospeso**. La priorità torna a **finire Lyra come attrice digitale** capace di interpretare script: voce, labbra, emozioni, sguardo, testa, gesti, corpo, tutto sincronizzato. Lyra Intelligence Studio sarà il **regista** (§G). L'integrazione arriverà solo ad avatar completato.

---

## A. Identità e modello 3D

### A.1 Evoluzione
| Fase | Esito | Riferimento |
|---|---|---|
| **L0** Setup (22/11) | ✅ completata | `CLAUDE.md` v2 |
| **L1** Personaggio in DAZ Studio 6 (22/11) | ✅ completata. Base **Genesis 9 + Face Transfer `lyra v1` al 100 %** (Kat 0 %, scelta dell'utente); abito **Dancing Queen Dress** nero; sopracciglia Card Style 12 | `reports/lyra2/L1_registro_2026-11-22.md` |
| **L2** DAZ → Blender MASTER (22/11) | ✅ un solo scheletro G9; FACS (285 morph, 17 visemi DAZ); capelli RosaPerla in Append; Cycles GPU | `reports/lyra2/L2_registro_2026-11-22.md` |
| Aspetto dai video (23/11) | ✅ pelle abbronzata `LYRA_Pelle_Tono`, fronte −16 mm, iride `Iris_13`, rampa capelli corallo-pesca | `CLAUDE.md` §2, `docs/piano_aspetto_video_2026-11-23.md` |
| **L3** Sistema facciale (23/11) | ✅ approvata: ARKit-52 + 15 visemi Oculus, catalogo espressioni E0–E7 | `reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md`, `docs/L3_mappa_arkit_visemi.json` |
| **L4** REALTIME (23–25/11) | ✅ hair cards (atlante dal MASTER + card per gruppi, ritocchi a mano dell'utente, **v29 approvata**); décolleté dal GLB dell'utente (**v75 approvata**) | memoria di progetto; `reports/lyra2/SLICE_test_2026-11-23.md` |
| **L5** Export GLB | ✅ GLB Quest (meshopt + WebP), glTF Validator 0 errori, reimport verificato | `reports/lyra2/slice_D_*`, `validate_quest3_*` |
| **L6** WebXR | ✅ viewer `web/lyra-slice` provato sul Quest 3 | `reports/lyra2/NOTION_L8_evoluzione_webxr_2026-11-27.md` |
| **L8** (nome provvisorio) Rig completo e pose (25–27/11) | GLB v33 🧪 con 181 ossa; pose A1/A2/A3 e idle ✅ approvate sul Quest | `reports/lyra2/L8_M3-0_catena_scheletrica_v33_2026-11-25.md` |
| **L8-V** Raffinamento artistico del volto (03/12, Fable) | ✅ sperimentale: V1 C soft heart · V2 sguardo · V3 labbra (geometria) · V4 pelle+labbra (provvisorio). Copie v76→**v80** (`lyra2_REALTIME_v80_pelle.blend`), texture `textures_v12_V2`, `_v13_V3`, `_v14_V4`. Nessun GLB v34, nessuna promozione. Prossimo: **V4.1 luce** | §A.6, `reports/lyra2/L8_V1C…L8_V4_*_2026-12-03.md` |

### A.2 File ufficiali (hash ricontrollati il 03/12, tutti invariati ✅)
| Asset | Percorso | SHA-256 (primi 16) | Stato |
|---|---|---|---|
| MASTER v11 | `blender/master/lyra2_MASTER_v11_pelle.blend` | `b4568383a79db97c` | ✅ fonte di verità (v12–v13 sono solo file di render) |
| REALTIME v75 | `blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` | `0dff87e8ca564bff` | ✅ |
| GLB **v32** (ufficiale) | `exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb` (copia identica in `web/lyra-slice/public/`) | `8df2d50e48442cd4` | ✅ 132 ossa, 7,5 MB |
| GLB **v33** | `exports/glb/quest3/lyra2_quest3_v33_L8_ossa_complete.glb` | `c131d2b51b3be784` | 🧪 181 ossa, geometria identica alla v32 (scarto 0,0007 mm), **non promossa** |
| Clip idle | `exports/glb/anim/lyra2_anim_idle_mixamo_v01.glb` | `47de284519a34ad3` | ✅ approvata (solo "A1 + idle", colonna 0,4) |

### A.2b Copie sperimentali del volto (03/12)
| File | SHA-256 (16) | Contenuto |
|---|---|---|
| `blender/realtime/lyra2_REALTIME_v79_labbra.blend` | `a884568f1a8e6921` | C + V2 + V3 (⚠ roughness v3 taggate sRGB nel file) |
| **`blender/realtime/lyra2_REALTIME_v80_pelle.blend`** | `89bc49c4086a0f42` | **ultima**: + texture V4, roughness Non-Color, normal 1,15 |

### A.3 Rig, morph, materiali, capelli, abito, scarpe
- **Rig**: scheletro G9 unico.
  - La v32 esporta solo le 132 ossa di deformazione.
  - La v33 aggiunge 49 ossa a peso 0 (`SLICE_ALL_BONES=1`): spalla → braccio → avambraccio → mano diventano controllabili. Questa è la **base necessaria per i gesti**.
- **Morph**: ARKit-52 + 15 visemi Oculus "cotti" nel GLB, nessun driver.
- **Materiali**: PBR glTF, texture WebP.
- **Capelli**: MASTER = Hair Curves RosaPerla (Cycles). REALTIME = hair cards con ritocchi manuali (**non rigenerare**).
- **Abito**: Dancing Queen nero. ⚠️ La gonna svasata parte all'altezza del gomito e limita le pose: il gomito non può stare a meno di ~10 cm dal busto. La gonna **non si tocca senza richiesta**.
- **Scarpe**: décolleté dal GLB dell'utente (creato con SAM), adattate in v75. ✅ Approvate.

### A.6 Raffinamento artistico del volto V1–V4 (03/12) — stato a fine sessione
**Raffinamento artistico del volto (Fable, 03/12) — stato consolidato a fine sessione**
- V1 ✅ variante **C "soft heart"** approvata (base sperimentale; A/B conservate a 0, Basis intatto) — v76.
- V2 ✅ sguardo approvato: iride ×1,28 con ritocco V ×0,80 / S +0,05 (`eyes_d_x128_ritocco.png`), sopracciglia −2 mm (`LYRA_V2_sopracciglia_2mm`), 18 nuove chiavi follower delle ciglia, trucco V2; **geometria delle palpebre invariata** — v78.
- V3 ✅ geometria labbra approvata (`LYRA_V3_labbra`, **intensità 1 come scelta iniziale**; `LYRA_V3_sorriso_angoli` **0,65 in D/E, da validare**); — v79.
- V4 ✅ provvisorio: pelle, incarnato e texture labbra in `exports/glb/textures_v14_V4/` (**non aumentare oltre la saturazione della pelle**) — **ultima versione sperimentale `blender/realtime/lyra2_REALTIME_v80_pelle.blend`**.
- Nessun GLB v34; nessuna promozione a MASTER v11 / REALTIME v75 / viewer ufficiale; rig, morph, visemi, capelli, viewer intatti.
- Scostamenti e limiti dichiarati (dettagli nei report L8_V1C/V2/V3/V4): V3 muove la mucosa nella piega delle commessure (≤ 1,5 mm entro 3 mm), scalino del correttivo 2,78 mm solo al bordo cavità interno; scurimento della rima non fatto; **in v79 su disco le roughness v3 sono taggate sRGB** (corretto solo in v80); chiavi V1–V3 e follower da **cuocere nel GLB** (il viewer azzera i morph sconosciuti); SSS non esportabile in glTF; anteprime a 24 campioni, nessuna prova su Quest.
- Verifiche ancora da fare: correttivo 0,65 nelle ricette D/E reali della pagina di prova; chiavi V1–V3 con blink/visemi in movimento (solo pose statiche misurate); resa delle texture V4 in Three.js/Quest (AgX ≠ viewer); conteggio ossa/morph del futuro GLB v34; FPS con le texture V4; luce (V4.1).
- **Prossimo passo: V4.1 Lighting & Tone Mapping** (quanto della distanza dalla Lyra AI è luce: una sola prova, un solo mosaico, confronto in sola lettura con le impostazioni del viewer v33; nessuna modifica a mesh o texture). V5 capelli da valutare, non autorizzato. C2 e P01-2 sospesi. Studio non integrato.
- Report: `reports/lyra2/L8_V0…L8_V4_*_2026-12-03.md` + mosaici omonimi `.png`; misure `.json`; script `docs/scripts/VOLTO_V*_*.py`.

### A.4 Compatibilità WebXR e prestazioni sul Quest 3 (misurate)
| Misura | Valore | Fonte |
|---|---|---|
| v29 (capelli) | 86–87 FPS in XR | 24/11 |
| v32 / v33, pagina di prova | 85–91 / 97–116 FPS (sessioni non omogenee: la v33 **non peggiora**, ma il confronto non vale come guadagno) | 26/11 |
| L7-A mentre parla | 91–112 FPS | 27/11 |
| Human passo 2 | 73–95 in ambiente virtuale · 37–64 in passthrough (il costo non viene dal volto: ≤ 0,08 ms) | 29–30/11 |
| Ciclo 3a, stessa sequenza | sessione VR 55–84 · sessione AR 41–62 | 30/11 |

- Il collo di bottiglia è la GPU del Quest: capelli e, in AR, il passthrough.
- "Entra in VR" apre `immersive-vr`, mentre la libreria offre anche `immersive-ar`. Il tabellone mostra "· VR" o "· AR".

### A.5 Pose e animazioni (✅ approvate sul Quest il 27/11, non modificarle)
- **A1 = B3**: swing 25, inward 15, gomito 75, roll 30, polso −20, dita a cascata morbida, pollice 15. Gomiti a ~10 cm dal busto, 0 contatti.
- **A2 e A3** come nel `FIXED` attuale. Transizioni slerp di ~1,2 s.
- **Idle Mixamo** come strato additivo: colonna 0,4, braccia 0. ❓ Non verificato con A2/A3.
- `alive.js` (viewer ufficiale): sguardo, respiro, testa, blink.
- Architettura **ibrida approvata**: clip di base + strati procedurali (`docs/L8_AVATAR_BEHAVIOR_RESEARCH.md`).

---

## B. Voce e sincronizzazione labiale (L7-A)

| Elemento | Stato | Note |
|---|---|---|
| Evoluzione | — | Elsa (SAPI) → Piper Paola → **Kokoro Sara**, confronto d'ascolto il 27/11 |
| Voce **Sara** (Kokoro `if_sara`, export timestamped fp16) | ✅ approvata 27/11 | Tempi dal motore + correzioni misurate frase per frase |
| Bocca **Mista** | ✅ approvata 27/11 | Apertura dal volume + P/B/M e F/V dalla timeline |
| Vocali **V2 ×1,3** | ✅ scelta 27/11 | V4 con `jawOpen` scartata |
| Visemi | ✅ | 15 Oculus, co-articolazione `lyra-coart-1` in `src/lipsync-it.js` |
| Verifiche | 🟢 | Chiusura reale delle labbra misurata sui vertici (P sempre a contatto, −2,55…−2,96 mm); Quest 91–112 FPS mentre parla |
| Dove | 🧪 | Solo pagina di prova. Il viewer ufficiale ha ancora il lip-sync acustico di `lipsync.js` |

**Aperti**
- Pronuncia del nome: "Lira" (eSpeak) o "Laira".
- Contatto F/V mai raggiunto, nemmeno in baseline (dipende dal visema del modello).
- Specifica `lyra.speech` da aggiornare con bocca Mista e inviluppo.
- Correzione della prima P nella modalità Off / viewer ufficiale: richiede di modificare `speech-life.js`, file protetto.

Dettagli: `docs/L7_piano_voce_visemi_2026-11-25.md` §12–12.7.

**L7.5 Vita nel parlato** (27/11, 🧪)
- E0–E7 durante il parlato, più le modalità Spenta / Sobria / Espressiva (`src/speech-life.js`): cenni, sopracciglia, sguardo e blink ricavati dal testo, mai dal volume.
- Test PC T1–T9 ✅.
- ❓ Scelta tra Sobria ed Espressiva non definitiva. I preset C0/C1 usano Sobria.
- Dettagli: piano L7 §13.

---

## C. Human Realism (L7.5, 28/11–03/12)

Direzione tecnica da consulenza Fable, approvata come direzione e non come piano completo: `reports/lyra2/L7.5_human_realism_review_2026-11-28.md`. Si procede un passo alla volta.

| Passo | Contenuto | Stato | Quest | Report |
|---|---|---|---|---|
| **1 — Human Blink** | Blink "Human Natural": più lungo, con tenuta e chiusura completa | ✅ approvato come variante sperimentale preferita (28/11) | ✅ registrato: nessuno scatto | `L7.5_human_passo1_blink_2026-11-28.md`, `…_passo1_quest_…` |
| **2 — Human Volto** | Profili emotivi di sopracciglia e guance (selettore "Volto") | ✅ approvato **provvisoriamente** (29/11) | ✅ E4/E6/E7 registrate; con E7 il blink Human chiude del tutto | `L7.5_human_passo2_volto_2026-11-28.md` |
| **3a — Video 1** | Sorriso dopo il parlato, enfasi lunga, microasimmetria, chiusura lenta | 🟢 fatto | Chiusura lenta visibile; sorriso ed enfasi quasi invisibili a ~2 m | `L7.5_human_passo3a_video1_2026-11-30.md` |
| **3a — variante Distanza** | Sorriso ed enfasi più ampi per la distanza VR (VR "+HVD") | ✅ **approvata come preferita** (30/11) | ✅ sorriso di E0/E1 riconoscibile (lieve) | stesso report §6c |
| **3b — Bocca emotiva** | Sorriso che segue il visema; P/B/M e F/V puliti (VR "+HVDB") | ✅ approvato **provvisoriamente** (03/12) | ❓ non provato | `L7.5_human_passo3b_bocca_2026-11-30.md` |

**Verificato sul Quest**
- Blink Human.
- Volto con E4/E6/E7.
- Chiusura lenta.
- Sorriso dopo il parlato con Distanza.
- FPS VR/AR.

**Da verificare sul Quest**
- Bocca emotiva 3b.
- Enfasi delle sopracciglia (non valutabile a ~2 m).
- Leggibilità della modalità Sobria/Espressiva.

**Non avviati**: occhiolino, sguardo avanzato, cenni Human, gesti.

**Pagina sperimentale e viewer ufficiale.** Tutto Human Realism vive **solo** in `test-v33.html` (`src/human-face.js`, `src/test-v33.jsx`). Il viewer ufficiale (`index.html` + `App.jsx`) **non contiene nulla** di L7-A, L7.5, Human, C0 o C1: hash `App.jsx` `b79e6d1f556d310d` invariato.

---

## D. C0 — Voce dinamica (03/12) 🧪 in valutazione · Quest ❓ non provato

| Voce | Stato reale |
|---|---|
| Generazione locale di testo arbitrario | 🟢 fino a 300 caratteri → Sara → stesso player (Mista, V2, Human) |
| Servizio | `docs/scripts/L7C0_sara_server.py`: solo `127.0.0.1:5180`, venv `tools/venv_tts`, ultimi 6 risultati in RAM, **nessun file scritto**, una sintesi alla volta (409) |
| Architettura HTTPS | Il Quest raggiunge solo Vite HTTPS (5173). Il proxy `/tts` e `/l7a/live` porta a 5180. Stessa origine, niente mixed content, servizio non esposto sulla LAN |
| Tempi (clic → primo suono ≈ sintesi + 0,15 s) | breve 1,10 s · media 2,49 s · domanda 1,89 s · lunga 5,37 s (misure con Blender aperto e RAM quasi piena) |
| RAM / CPU | Processo 520–546 MB (picco 568). Velocità di sintesi (RTF, secondi di calcolo per secondo di audio) 0,3 con RAM libera, 0,45–0,7 con RAM satura |
| Regressioni | ✅ tutte superate (it01/it02 dal vivo identiche alle approvate) |
| **NaN di Kokoro fp16** | 🟢 Risolto con un ripiego: se l'audio contiene NaN si ripete con una seconda sessione ONNX "basic" (`timing.onnxSession`) |
| **Variante fp32** | ❓ **non fatta**. Il modello timestamped fp32 non è scaricato (verificato: in `tools/tts_models/kokoro_ts` c'è solo `model_fp16.onnx`). `tools/tts_models/kokoro/kokoro-v1.0.onnx` è l'export standard senza tempi, usato in L7-A: non è la stessa cosa. Il download richiede autorizzazione |
| **Mapping di `ɪ`** | 🐞 **NON fatto** (verificato oggi: `lipsync-it.js` non contiene `ɪ`). Sta in un file protetto e serve autorizzazione |
| **Liberazione delle clip** (`forgetClip`) | 🐞 **NON fatta** (verificato: `const clips = new Map()` senza scarto, circa 1 MB per frase dal vivo). Sta in `lipsync-it.js`, protetto |

Report: `reports/lyra2/L7_C0_sara_dal_vivo_2026-12-03.md`.

---

## E. C1 — Ascolto locale (03/12) ✅ approvata per l'uso immersivo

- **Motore**: faster-whisper 1.2.1, CPU INT8, nel venv **separato** `tools/venv_stt` (289 MB). Sara resta in `tools/venv_tts`.
  - Modelli `tools/stt_models/faster-whisper-{base,small}` (Systran, MIT, 141 / 464 MB).
  - `av` 19 è incompatibile, quindi il WAV si decodifica a mano.
- **Benchmark** su 32 campioni sintetici:

  | Modello | WER | Termini | Tempo per frase |
  |---|---|---|---|
  | small + vocabolario | **7,6 %** | 32/32 | ~2,9 s (4,2 s se Sara sintetizza in contemporanea) |
  | base + vocabolario | 21,9 % | — | ~1,0 s |

  → **small** consigliato e in uso.
- **Vocabolario** (`initial_prompt`): "Lyra, WebXR, Quest, Blender, realtà estesa, XR Reset."
- **Risorse**: small in uso 412 MB, picco 692 MB. Caricamento 8,5 s (15 s dentro il servizio). Più thread non aiutano.
- **Microfono** (`src/mic-c1.js`): **tieni premuto per parlare**.
  - Il microfono si apre solo alla pressione; le tracce si chiudono al rilascio, all'annullamento o dopo 30 s.
  - Il silenzio non viene inviato. Nessuna registrazione salvata e nessun testo nei log.
- **Servizio**: `docs/scripts/L7C1_stt_server.py`, solo `127.0.0.1:5181`, proxy `/stt`.
- **Test simulati** (PC) ✅: trascrizione esatta in 3,04 s per 4,2 s di audio; silenzio; annullamento in registrazione e in trascrizione; tocco breve; stop automatico; permesso negato; tracce chiuse.
- **Test reale dell'utente sul Quest 3 (03/12)**:
  > "Ho provato Lyra in VR. Il microfono funziona molto bene e la trascrizione italiana è precisa. Quando esco dalla VR, la trascrizione risulta distorta."
- ✅ **C1 approvata per l'utilizzo immersivo.**
- 🐞 **Bug aperto**: trascrizione distorta dopo l'uscita dalla VR. Non analizzato; per tua indicazione il sistema di ascolto non si modifica per ora.

Report: `reports/lyra2/L7_C1_ascolto_locale_2026-12-03.md`.

---

## F. C2 — Cervello conversazionale ⏸ SOSPESA (03/12)

**Implementato: nulla.** Nessun runtime né modello installato. Nessun servizio, nessuna riga di codice.

**Proposta** (`docs/L7_C2_cervello_proposta_2026-12-03.md`), che resta come opzione futura:
- **A. Risposte predefinite**: motore a regole, zero download.
- **B. LLM locale piccolo** (1,5–4 B, Q4) **sulla GPU NVIDIA** GTX 1650 4 GB, oggi inutilizzata. Runtime `llama-server` CUDA, banco di prova di 2–3 modelli. Le stime sono 💡; il limite vero è la RAM (~750–880 MB liberi).
- **C. API esterne** (condizioni lette il 03/12):
  - **Gemini**: nello Spazio Economico Europeo (SEE) i dati della quota gratuita non si usano per l'addestramento, ma le app per utenti SEE richiedono il piano a pagamento.
  - **Groq**: non conserva i dati per impostazione, ma li tiene negli USA.
  - **Mistral Free**: non include l'API (errore 402).
- **D. Architettura modulare**: contratto frase per frase `{text, expr, intent, pauseAfter}`, cervelli intercambiabili.
- **Turno conversazionale**: il sorriso di fine enunciato scatta oggi alla fine di ogni clip (`lipsync-it.js:181` → `human-face.js:325`). La soluzione verificata sulla carta è un oggetto `TURN` in `test-v33.jsx` (`speaking = speechState.active || TURN.open`) con interruzione tramite un solo token. ❓ Non provato.

**Cosa sopravvive alla sospensione**: il concetto di **turno multi-frase** e la **coda di sintesi** servono anche all'**esecuzione di script** (Priorità 2), perché uno script è una sequenza di battute.

---

## G. Decisione architetturale: Lyra 2.0 attrice, Lyra Intelligence Studio regista (03/12)

| | **Lyra Intelligence Studio — il regista** | **Lyra 2.0 — l'attrice digitale** |
|---|---|---|
| Responsabilità | Script, pianificazione delle scene, regia e timeline, indicazioni emotive e di movimento, inquadrature, automazione della produzione video | Ricevere istruzioni, interpretare il testo, generare la voce, sincronizzare le labbra, manifestare emozioni, eseguire movimenti, riprodurre la performance in tempo reale |
| Dove | Repository separato (Codex) — **non si apre né si modifica ora** | Questo workspace |
| Collegamento | 💡 futuro, tramite un **contratto strutturato**. Una bozza esiste già: `docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md` (`lyra.speech` v1.0.0-draft, **non approvato**) | — |

**Regole**
- Nel workspace Lyra 2.0 **non si costruisce** un secondo Video Studio né uno Scene Planner.
- Non si dà per implementata nessuna funzione prevista dello Studio. L'audit dell'ecosistema (`docs/LYRA_ECOSYSTEM_ARCHITECTURE.md`, 25/11) ha verificato che oggi **non esiste alcun collegamento automatico**.
- L'integrazione avviene **dopo** il completamento dell'avatar.

---

## H. Roadmap aggiornata (💡 proposta di pianificazione, non autorizzazione)

**Priorità 0 — Volto (in corso, copie sperimentali)**
> Aggiornamento 04/12: V4.1 fatta e approvata; GLB v34 sperimentale esportato e validato (report L8_V34). **Nuova priorità: L8 Expression Editor** (sorrisi D/E non approvati esteticamente; proposta `docs/L8_EXPRESSION_EDITOR_proposta_2026-12-04.md`); poi definizione delle espressioni definitive; solo dopo morph compositi/ottimizzazione. **V5 capelli sospesa.**
1. **V4.1 Lighting & Tone Mapping** (prossimo, Sonnet): una prova, un mosaico, confronto in sola lettura col viewer v33; niente mesh/texture.
2. Validazione del correttivo 0,65 e delle chiavi V1–V3 in movimento; poi decisione su GLB v34 (chiavi cotte) e sul port al MASTER, solo con approvazione.
3. V5 capelli: da valutare, non autorizzato.
> Aggiornamento 04/12 sera: Expression Editor EE-1 fatto e approvato (preset sorriso con denti); **EE-2/EE-3 e morph compositi sospesi**, le espressioni si definiranno nelle riprese di Lyra Attrice. **V5 Natural Hair riattivata come priorità**: proposta `docs/L8_V5_natural_hair_proposta_2026-12-04.md` (mappe su UV e geometria invariate; prova in tempo reale prima di qualsiasi GLB).

**Priorità 1 — Completamento dell'attrice**
1. Consolidamento voce e volto: scelta Sobria/Espressiva; prova 3b sul Quest; decisione su `ɪ`, `forgetClip` ed fp32.
2. Realismo dello sguardo: fissazioni, saccadi, distoglimenti in ascolto e parlato.
3. Movimenti naturali della testa: cenni ed inclinazioni oltre L7.5, ascolto.
4. Gestualità di mani e braccia sulla catena v33, nei limiti della gonna.
5. Movimenti del corpo compatibili con il rig: peso, busto, respiro, idle esteso ad A2/A3.
6. Sincronizzazione gesto ↔ emozione ↔ parlato.

**Priorità 2 — Esecuzione di script**
1. Contratto strutturato per testo, espressioni, intenzioni e azioni: evoluzione di `lyra.speech` più eventi di azione.
2. Coordinamento temporale: turno multi-frase, coda di sintesi, azioni ancorate a parole e pause.
3. Riproduzione di una scena breve.
4. Verifica su PC e Quest.

**Priorità 3 — Ottimizzazione e consolidamento**
- Prestazioni VR/AR (passthrough 33–79 FPS).
- Stabilità della memoria (clip dal vivo).
- Correzioni aperte.
- Validazione dell'avatar.
- **Promozione nel viewer ufficiale solo con approvazione.**

**Priorità 4 — Integrazione futura**
- Lyra Intelligence Studio.
- Produzione video automatizzata.
- Export delle performance.
- Lezioni immersive.
- Eventuale riattivazione di C2.

---

## I. Inventario tecnico

### I.1 Architettura attuale
```
DAZ Studio 6 (G9 + lyra v1) → Diffeomorphic → Blender 5.3 MASTER v11 → REALTIME v75 → GLB v32 (v33 🧪)
  → web/lyra-slice (React 19 + R3F + three + @react-three/xr + Vite 8)
       ├─ index.html + App.jsx        VIEWER UFFICIALE (v32, E0–E7, visemi, lip-sync acustico, alive.js)
       └─ test-v33.html + test-v33.jsx PAGINA DI PROVA 🧪 (pose, idle, Sara, Mista, L7.5, Human, C0, C1)
            ├─ proxy /tts, /l7a/live → 127.0.0.1:5180  Sara (venv_tts)
            └─ proxy /stt            → 127.0.0.1:5181  Whisper small (venv_stt)
```

### I.2 Moduli JavaScript (`web/lyra-slice/src/`, SHA ricontrollati il 03/12)
| File | Ruolo | SHA | Protezione |
|---|---|---|---|
| `App.jsx` | viewer ufficiale | `b79e6d1f556d310d` | protetto |
| `alive.js` | sguardo, respiro, testa, blink | `6033f411fc595c55` | protetto |
| `lipsync.js` | lip-sync acustico (ufficiale) | `75c1baa43e76f563` | protetto |
| `lipsync-it.js` | player timeline italiano, Mista, co-articolazione | `d0a9767b6cfa7562` | protetto |
| `speech-life.js` | Vita nel parlato | `3f8a33d8b462bd60` | protetto |
| `human-face.js` | Human Realism (blink, volto, Video 1, bocca) | `542ff626d8714085` | protetto (sistemi approvati) |
| `test-v33.jsx` | pagina di prova (L7-A … C1) | `5518dff40554a6c3` | sperimentale |
| `mic-c1.js` | microfono C1 | `162f9d7304eb406b` | sperimentale |
| `vite.config.js` / `vite.http.config.js` | HTTPS 5173 / HTTP 5174, proxy | `c6ebc6cf8b0eb0b6` / `5012926938d1151c` | — |

Test da console: `human-face-tests*.js`, `speech-life-tests.js`.

### I.3 Servizi, porte, ambienti
| Servizio | Porta | Ambiente | Avvio (dalla cartella del workspace) | Arresto |
|---|---|---|---|---|
| Vite dev HTTPS (Quest) | 5173 (LAN) | Node | `npm --prefix web/lyra-slice run dev` | Ctrl+C |
| Vite HTTP (browser pane) | 5174 | Node | config `lyra-slice-http` in `.claude/launch.json` | — |
| Vite build + preview (ufficiale, veloce) | 5175 | Node | `npm --prefix web/lyra-slice run quest` | Ctrl+C |
| Sara C0 | 5180 (solo localhost) | `tools/venv_tts` | `tools\venv_tts\Scripts\python.exe -I docs\scripts\L7C0_sara_server.py` | Ctrl+C |
| Whisper C1 | 5181 (solo localhost) | `tools/venv_stt` | `tools\venv_stt\Scripts\python.exe -I docs\scripts\L7C1_stt_server.py --model small` | Ctrl+C |
| Blender MCP | 9876 | Blender GUI | — | **non toccare la configurazione** |
| (C2 proposto) | 5182 | — | ⏸ non esiste | — |

Versioni installate: `tools/venv_tts_versioni.txt`, `tools/venv_stt_versioni.txt`. Modelli: `tools/tts_models/{kokoro,kokoro_ts,piper}`, `tools/stt_models/`.

### I.4 Link
- **PC, pagina di prova**: `https://localhost:5173/test-v33.html?glb=v33` (oppure `http://localhost:5174/test-v33.html?glb=v33`).
- **Quest, pagina di prova**: `https://192.168.1.19:5173/test-v33.html?glb=v33&vr=1`.
- **Quest, viewer ufficiale**: `https://192.168.1.19:5173/` (dev) oppure `https://192.168.1.19:5175/` (build).
- L'IP LAN è quello misurato il 03/12 e può cambiare.

### I.5 Hardware MSI e consumo risorse
- **CPU / GPU / RAM**: i5-11400H · GTX 1650 Max-Q 4 GB (driver 610.62) · 8 GB RAM (7,9 utilizzabili) · ~355 GB liberi su C: (22/11).
- **Stabilità**: backend OpenGL; Cycles CUDA. Crash noti con Vulkan e con il viewport EEVEE sui capelli.
- **RAM al 03/12**, con Sara e Whisper attivi e Blender chiuso:
  - liberi 747–881 MB;
  - file di paging 8,4 GB in uso;
  - app Claude ~1,7 GB, Chrome ~0,9 GB, Sara 445 MB, Whisper 302 MB.
- **Con Blender aperto** la RAM libera scende a 150–500 MB e Sara rallenta.

### I.6 Problemi aperti
- (03/12 sera, volto) v79 su disco: roughness v3 taggate sRGB (usare v80); chiavi V1–V3/follower non ancora nel GLB; texture V4 non viste in Three.js/Quest; correttivo sorriso 0,65 da validare nelle ricette reali; resa pallida = luce/AgX (V4.1).
| # | Problema | Dove | Serve |
|---|---|---|---|
| 1 | 🐞 Trascrizione distorta dopo l'uscita dalla VR | C1 | Analisi (bloccata per tua scelta) |
| 2 | 🐞 `ɪ` non mappato | `lipsync-it.js` | Autorizzazione per un file protetto |
| 3 | 🐞 Clip dal vivo mai liberate (~1 MB/frase) | `lipsync-it.js` | Autorizzazione per un file protetto |
| 4 | Kokoro fp16: NaN gestiti con ripiego; fp32 timestamped non scaricato | C0 | Autorizzazione al download |
| 5 | C0 mai provata sul Quest | C0 | Tua prova |
| 6 | 3b mai provato sul Quest | Human | Tua prova |
| 7 | Sobria / Espressiva non scelta | L7.5 | Tua decisione |
| 8 | Prima P in modalità Off / viewer ufficiale | `speech-life.js` | Autorizzazione |
| 9 | Contatto F/V non raggiunto (visema del modello) | GLB / visemi | Analisi |
| 10 | Pronuncia di "Lyra" | Voce | Tua decisione |
| 11 | Idle non verificato con A2/A3; "Sguardo on/off" congela tutto `alive.js`; "A1 elegante" duplica "A1 statica"; la pagina di prova mostra solo E0/E1/E3 nella sezione pose | Pagina di prova | Pulizia |
| 12 | FPS v32/v33 mai misurati nella stessa scena; promozione v33 da decidere | Modello | Misura e decisione |
| 13 | Pagina di prova e viewer ufficiale separati: nessuna funzione L7+ è nell'ufficiale | Viewer | Tua approvazione |
| 14 | Contratto `lyra.speech` ancora in bozza | Integrazione | Revisione futura |

---

## J. Discrepanze trovate tra documentazione e stato reale (03/12)

1. **`CLAUDE.md` §10** è aggiornato al 27/11: non cita Human Realism, C0, C1, C2 né la decisione del 03/12. Si rimanda all'handoff, che invece è aggiornato. 💡 Proposto: aggiornare §10 (vedi consegna).
2. **Handoff §1, riga del passo 3b**: diceva "Prossima milestone: L7 conversazione vocale". Superata dalla decisione del 03/12 → aggiornata.
3. **Handoff §6–§7** ("Prossimo obiettivo L7: scegliere una voce…") erano fermi al 27/11, mentre voce e lip-sync sono già fatti → aggiornati.
4. **Handoff §8, test alla ripartenza**: cita solo i tre file ufficiali. Ora c'è anche `docs/PROMPT_RIPARTENZA_2026-12-03.md`.
5. **`docs/LYRA_ECOSYSTEM_ARCHITECTURE.md`** (25/11) dice "L7 solo pianificata": era vero allora, oggi L7-A, C0 e C1 esistono, solo nella pagina di prova. Documento lasciato com'è, perché è un audit datato.
6. **Contratto `lyra.speech`**: c'è un `L7_CONTRATTO_INTEGRAZIONE_STUDIO.md` del 25/11 in bozza. Non va confuso con un contratto approvato.
7. **"fp32"**: nel workspace esiste un modello Kokoro fp32 (`kokoro-v1.0.onnx`), ma è l'export **senza tempi**. La "soluzione fp32" del C0 richiede l'export timestamped fp32, **non presente**.

---

## K. Indice dei report

| Area | Documento |
|---|---|
| Istruzioni | `CLAUDE.md` |
| Ripartenza | **`docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`** (dal 05/12), `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md`; storici: `docs/PROMPT_RIPARTENZA_2026-12-03.md`, `docs/PROMPT_RIPARTENZA_LYRA_SONNET_2026-12-03.md` |
| L1 / L2 | `reports/lyra2/L1_registro_2026-11-22.md`, `L2_registro_2026-11-22.md`, `capelli_RosaPerla_verifica_2026-11-22.md` |
| Caso studio e slice | `reports/lyra2/CASO_STUDIO_2026-11-23.md`, `SLICE_test_2026-11-23.md`, `docs/piano_vertical_slice_2026-11-23.md` |
| L3 | `reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md`, `docs/L3_mappa_arkit_visemi.json` |
| Rig, pose (L8) | `reports/lyra2/L8_M3-0_catena_scheletrica_v33_2026-11-25.md`, `NOTION_L8_evoluzione_webxr_2026-11-27.md`, `docs/L8_AVATAR_BEHAVIOR_RESEARCH.md` |
| Voce L7-A, L7.5 | `docs/L7_piano_voce_visemi_2026-11-25.md` (§12–13) |
| Human Realism | `reports/lyra2/L7.5_human_*` (review, passo1, passo1_quest, passo2, riferimento_video1, passo3a, passo3b) |
| Conversazione | `docs/L7_conversazione_piano_2026-12-03.md`, `reports/lyra2/L7_C0_*`, `L7_C1_*`, `docs/L7_C2_cervello_proposta_2026-12-03.md` |
| Ecosistema e Studio | `docs/LYRA_ECOSYSTEM_ARCHITECTURE.md`, `docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md`, `docs/WORKSPACE_ORGANIZATION.md` |
| Archivio | `archive/lyra1_2026-11-22/`, `archive/L7.5_backup/`, `archive/L7.5_human_backup/` |

---

## L. Aggiornamento 4–5 dicembre 2026 (da editor a set)

> Sintesi dei report del 04–05/12, senza nuove verifiche. Legenda di questa sezione: **implementato** (codice presente) · 🟢 **verificato tecnicamente** (misurato sul PC o sul Quest) · ✅ **approvato artisticamente** (scelta dell'utente). Tutto solo nella pagina di prova `test-v33.html`; GLB, geometria, materiali, Blender e viewer ufficiale invariati.

### L.1 Stato per area

| Area | Stato | Dove / report |
|---|---|---|
| GLB v34 sperimentale (volto V1–V4 cotto) | ✅ asset sperimentale · 🟢 Validator 0 errori | `exports/glb/quest3/lyra2_quest3_v34_L8_volto.glb` · `L8_V34_export_glb_2026-12-04.md` |
| Pagina di prova v33/v34 + luce V4.1 | 🟢 PC e Quest: v34 67,4 / v33 67,9 FPS; V4.1 +2,3 ms; sorrisi D/E +6 ms (~0,55 ms per morph attivo, GPU) | L8_V34 §7–§8 · `reports/lyra2/diag/` |
| Expression Editor EE-1 | ✅ approvato · preset `sorriso__denti_`, `sorriso_denti_2` · EE-2/EE-3 ⏸ | `?editor=1` · L8_V34 §9 · `reports/lyra2/expr_presets/` |
| Capelli V5 → V5.1 → V5.2 | 🟢 · materiali soddisfacenti per ora · V5.2 ≈ +1 ms (Quest 05/12) | `?hair=v52` · `L8_V5_natural_hair_2026-12-04.md` |
| Hair Editor HE-1/HE-2 | implementato 🟢 · preset dell'utente · `v1_ok_rifinito` in attesa di giudizio | `?hair_ed=1`, `?hair_style=` · `L8_HE1_hair_editor_2026-12-04.md` · `reports/lyra2/hair_presets/` |
| Scene Player (5 tracce) + camera 9:16 | 🟢 PC | `src/l8-scene-player.js` · `L8_SCENA01_lettore_2026-12-05.md` |
| SCENA 01 originale | 🟢 PC + Quest (video 29, 64–75 FPS) · conservata intatta per A/B | `public/scene/scena01.json` |
| P01-2 Natural Motion + `gesti.json` | 🟢 PC · ❓ giudizio estetico e Quest | `public/scene/gesti.json`, `scena01_natural.json` |

### L.2 Scene Player e differenze PC / Quest

- Tracce indipendenti: **camera** (solo PC), **corpo**, **espressioni**, **testa**, **occhi**. Valori funzione pura del tempo → seek esatto. Avvio `?scene=<nome>`; barra sul PC, voci nel menu VR.
- PC = set cinematografico (camera 9:16 con orbita e primo piano, sguardo in camera). Quest = immersivo (camera ignorata, l'utente si muove, sguardo verso l'osservatore).

### L.3 Natural Motion (P01-2)

- Perché 0,5 s sembrava 0,2 s: l'andamento "morbida" concentra lo spostamento al centro e tutte le ossa si muovevano insieme.
- Gesti come Bézier sui quaternioni con pose di passaggio, andamento minimum-jerk, sfasamento spalla → gomito → polso → dita per lato, busto (spine2 ≤ 2,5°), uscita configurabile (`uscita`: `precedente` | nome posa | `ultima`).
- Misure PC: picco mano 2,22 → 1,44/1,57 m/s; movimento visibile ~0,25 → ~0,75 s; contatti in transito ≤ 29–30 (= posa ferma); capelli 622 → 543 punti; mento 8,0 → 7,8 mm; originale rivalutata entro 0,03°.
- Limiti: appoggio del gomito non ottenibile con B3_a (nuova posa 💡); uscita `precedente` su pagina nuova = A-pose; mani fuori quadro nel primo piano a 7,42 s.

### L.4 Decisioni del 04–05/12

- 04/12: v34 approvato come asset sperimentale; sorrisi D/E automatici non approvati → EE-1; V5 capelli ripresa; Hair Editor.
- 05/12: "Non sono ancora pienamente soddisfatta dell'aspetto estetico di Lyra 2.0" — **riflessione artistica, non richiesta di modificare il modello**.
- 05/12: priorità = attrice funzionante; Expression Editor, Hair Editor e libreria dei gesti = **strumenti di produzione permanenti**; raffinamenti artistici progressivi durante le riprese.
- 05/12: XR Scene Generator e Lyra Intelligence Studio **separati**, nessuna integrazione in questa fase. C2 sospesa, v35 non consolidata.

### L.5 Priorità dal 05/12 (💡 pianificazione, non autorizzazione)

1. Validazione artistica del Natural Motion in tempo reale su PC e Quest.
2. Chiusura della SCENA 01 dopo l'approvazione.
3. SCENA 02: Lyra si presenta, parlando e gesticolando.
4. Coordinamento voce Sara, lip-sync, espressioni, gesti e camera.
5. Poi registrazione ed esportazione di clip per il montaggio.

### L.6 Archivio visivo e documenti

- Immagini autentiche: `reports/lyra2/making_of/` (indice `INDICE.md`) + mosaici 03–04/12 in `reports/lyra2/`; Notion: sottopagina "Making of Lyra 2.0 — Archivio contenuti social" https://app.notion.com/p/42dd9cb0aa0081ae84c8e28b1f024a7a.
- Indice report 04–05/12: `L8_V34_export_glb_2026-12-04.md` · `L8_V5_natural_hair_2026-12-04.md` · `L8_HE1_hair_editor_2026-12-04.md` · `L8_SCENA01_lettore_2026-12-05.md` · proposte `docs/L8_EXPRESSION_EDITOR_proposta_2026-12-04.md`, `docs/L8_V5_natural_hair_proposta_2026-12-04.md`, `docs/L8_HAIR_EDITOR_proposta_2026-12-04.md`.
