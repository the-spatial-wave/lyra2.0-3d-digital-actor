# L8 (nome provvisorio) — Ricerca: Lyra 2.0 parlante e viva

> Ricerca del 2026-11-25 · Stato: **ricerca, nessuna implementazione** · Non è una milestone approvata.
> Legenda: ✅ verificato nel codice o nei file · 🟡 parziale · 💡 proposta/stima · ❓ non verificato.
> Metodo: lettura in sola lettura dei file sorgente ai commit indicati, scaricati come testo (nessun clone, nessuno script eseguito). Le misure di prestazione dei repository esterni sono **dei loro autori**, non nostre.
> Numerazione: le milestone di `CLAUDE.md` arrivano a **L7**; "L8" non è in conflitto. Le parti su voce e visemi **coincidono con L7**: vedi §6, dove propongo come evitare doppioni.

---

## 0. Punto di partenza verificato (Lyra 2.0)

| Elemento | Stato ✅ | Note |
|---|---|---|
| File correnti | REALTIME `blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend`, GLB `exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb` (ancora gli ultimi), viewer `web/lyra-slice` | |
| Morph | `Genesis9`: 66 (ARKit-52 senza `tongueOut` + 15 visemi `viseme_*`), `Genesis9Mouth`: 19 (incluso `tongueOut`), sopracciglia 41, ciglia 9 | nomi identici a quelli richiesti da TalkingHead |
| Scheletro nel GLB | 132 giunti, 8 skin, **0 animazioni** | |
| ⚠️ Catena del braccio | **`l_upperarm`, `l_forearm`, `l_thigh`, `hip` non esistono nel GLB**. `l_shoulder` ha come figli diretti `l_upperarmtwist1/2`, `l_forearmtwist1/2`, `l_hand` | Erano ossa senza deformazione in G9; l'export (`export_def_bones=True`) le ha escluse e ha appiattito la gerarchia. **Per ruotare un braccio bisogna oggi muovere 5 ossa sorelle in modo coerente** |
| Comportamento | `alive.js`: sguardo con micro-saccadi sulle ossa degli occhi, testa e collo verso l'utente, respiro (spine3/4, spalle), rotazioni in spazio mondo sopra la posa di riposo. `App.jsx`: preset E0–E7 con transizione, blink automatico, visemi (lip-sync acustico o ciclo di test) | ✅ approvati |
| Lip-sync | `lipsync.js`: volume + formanti F1/F2 → vocali; sibilanti; smoothing che dipende dal fotogramma (`dt`) | nessuna chiusura P/B/M né F/V |
| Postura | posa tecnica (braccia ad A), piedi in posa da tacco (`SLICE_POSE=1`) | |
| Prestazioni | 86–87 FPS in XR sul Quest con la v29 (202k triangoli); v32 ~222k ❓ non misurata | |
| Osservazione | `alive.js` crea `new THREE.Quaternion()` a ogni fotogramma (es. `sway`, `part`) | 💡 pressione sul garbage collector, da sistemare in ottimizzazione |

---

## 1. Analisi dei quattro repository

### A. TalkingHead — `met4citizen/TalkingHead`
**Commit analizzato `1563de1` (2026-11-04), versione 1.8.2, licenza MIT ✅, ~1.700 stelle, attivo.** Dipendenza unica: `three ^0.186`.

| Funzione | Stato nel codice | Dove |
|---|---|---|
| Lip-sync da parole con tempi | ✅ `speakAudio({audio, words, wtimes, wdurations})`: ogni parola → visemi tramite un **modulo di lingua**. Ogni visema diventa 3 chiavi: inizio `t − min(60, 2d/3)` ms, picco `t + min(25, d/2)`, rilascio `t + d + min(60, d/2)`. **PP e FF a 0,9**, gli altri 0,6–1,0 in base al tempo disponibile | [talkinghead.mjs#L3106](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L3106) |
| Visemi già pronti dal TTS | ✅ `visemes/vtimes/vdurations` (Azure, HeadTTS) | stesso metodo |
| Moduli di lingua | ✅ en, de, fr, fi, lt, bn, pt_br — **❌ niente italiano**. Il modulo finlandese (lingua fonetica come l'italiano) è una tabella lettere → visemi + durate relative, 4 KB | [lipsync-fi.mjs](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/lipsync-fi.mjs) |
| Umori ed espressioni | ✅ 8 umori (`neutral, happy, angry, sad, fear, disgust, love, sleep`). Ognuno = **baseline** (es. `mouthSmile 0.2`) + **modelli di animazione casuali** (respiro, cambio posa ogni 5–30 s, testa idle/parlato, occhi, blink, micro-movimenti di bocca e sopracciglia) | [animMoods L418](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L418) |
| Sguardo e blink | ✅ contatto visivo con probabilità diverse in ascolto e mentre parla, rotazioni casuali degli occhi, blink singolo e doppio con ritardi casuali | [animTemplateEyes L378](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L378), `lookAtCamera`, `makeEyeContact` |
| Pose e gesti | ✅ 10 pose (`side, hip, turn, bend, back, straight, wide, oneknee, kneel, sitting`) e 8 gesti (`handup, index, ok, thumbup, thumbdown, side, shrug, namaste`) come **rotazioni assolute per osso Mixamo**, riferite agli assi del modello di riferimento | [poseTemplates L207](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L207), [gestureTemplates L281](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L281) |
| Mani mentre parla | 🟡 `speakWithHands`: bersagli **casuali** (gaussiani) per le mani risolti con una IK semplice; nessun legame con il significato | [L4188](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L4188) |
| Streaming e interruzioni | ✅ `streamStart / streamAudio / streamInterrupt / streamStop`, AudioWorklet di riproduzione | [L3530](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L3530), [playback-worklet.js](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/playback-worklet.js) |
| Ascolto | 🟡 `startListening`: soglie di volume e silenzio (VAD semplice), nessun riconoscimento vocale | [L4320](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs#L4320) |
| Uso dentro una scena esistente | ✅ modalità `avatarOnly` + `head.animate(dt)` nel nostro loop | README, Appendix H |
| **Requisiti dell'avatar** | Rig **compatibile Mixamo** (nomi `Hips, Spine…, LeftArm, LeftForeArm…`) **e** assi/roll delle ossa come il modello di riferimento; ARKit-52 + 15 visemi | README, Appendix A; [retargeter.mjs](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/retargeter.mjs) (lavora solo su scheletri già Mixamo) |
| Test | ❌ nessun test automatico (`"test": "echo Error"`); demo HTML | package.json |
| WebXR / Quest | ❓ nessun riferimento nel README; il loop interno è a 30 fps di default (`modelFPS`) | |

### B. three-vrm — `pixiv/three-vrm`
**Commit `f0a0e13` (2026-11-24, v3.6.0), licenza MIT ✅, ~2.300 stelle, molto attivo, test presenti.** Funziona solo su modelli VRM: **Lyra non lo è**, quindi si riusano i concetti, non la libreria.

| Concetto | Cosa fa | Utile per Lyra | Dove |
|---|---|---|---|
| Regole di precedenza tra espressioni | Ogni espressione può **bloccare o attenuare** blink, look-at e bocca; il manager calcola moltiplicatori e li applica | ✅ Risolve il conflitto tra preset (E3 ed E7 aprono `jawOpen`) e visemi, e tra blink ed `eyeSquint` | [VRMExpressionManager.ts](https://github.com/pixiv/three-vrm/blob/f0a0e13/packages/three-vrm-core/src/expressions/VRMExpressionManager.ts) |
| Scheletro umanoide normalizzato | Ossa "proxy" con orientamento standard; ogni fotogramma `raw = inv(parentWorldRest) · normalized · parentWorldRest · restLocal` | ✅ Permette di scrivere pose e gesti **una volta**, in assi standard, e applicarli alle ossa G9 senza conoscerne gli assi. Il nostro `alive.js` fa già una cosa simile per la testa | [VRMHumanoidRig.ts](https://github.com/pixiv/three-vrm/blob/f0a0e13/packages/three-vrm-core/src/humanoid/VRMHumanoidRig.ts) |
| Look-at con mappe di range | Angolo d'ingresso limitato → uscita scalata (gradi o peso morph) | ✅ Evita occhi strabici o troppo ruotati | [VRMLookAtRangeMap.ts](https://github.com/pixiv/three-vrm/blob/f0a0e13/packages/three-vrm-core/src/lookAt/VRMLookAtRangeMap.ts) |
| Retargeting animazioni | Clip umanoidi (VRMA) → ossa normalizzate | 💡 Con lo scheletro normalizzato si potrebbero usare clip Mixamo o VRMA anche su G9 | [createVRMAnimationClip.ts](https://github.com/pixiv/three-vrm/blob/f0a0e13/packages/three-vrm-animation/src/createVRMAnimationClip.ts) |

### C. 3D-Avatar-Chatbot — `ruslanmv/3D-Avatar-Chatbot`
**Commit `051e8f6` (2026-11-23), licenza Apache-2.0 ✅, 11 stelle, attivissimo, ~4.000 file** (bundle `app.js` da 1,9 MB, 416 file di test, molti audit). Applicazione "companion" centrata su VRM. Contiene anche funzioni **non pertinenti** a un uso educativo (es. `PLAN-spicy-mode.md`, `assets/wardrobe/fantasies.json`).

| Parte | Rilievo | Dove |
|---|---|---|
| Layer di animazione | ✅ **ottimo concetto**: livelli con **maschere per osso**, una sola scrittura per osso per fotogramma, posa base come "pavimento", **viso e look-at sempre sopra** (il lip-sync continua sotto un gesto) | [LayerMixer.js](https://github.com/ruslanmv/3D-Avatar-Chatbot/blob/051e8f6/src/behavior/mixer/LayerMixer.js) |
| Postura naturale | ✅ correzione T/A-pose → posa naturale; per VRM con le ossa normalizzate, per GLB generici con allineamento in spazio mondo | [NaturalPosePlugin.js](https://github.com/ruslanmv/3D-Avatar-Chatbot/blob/051e8f6/src/NaturalPosePlugin.js) |
| Animazione procedurale | ✅ pose base (`lecturerNeutral, presenterOpen, anchorGrounded…`), respiro, testa verso il mouse, stili di gesto mentre parla (`explainCalm, explainEmphasis`) | [ProceduralAnimator.js](https://github.com/ruslanmv/3D-Avatar-Chatbot/blob/051e8f6/src/ProceduralAnimator.js) |
| Lip-sync | ❌ debole: 3 visemi VRM (`aa, ee, oh`) cadenzati dal testo, senza tempi reali | [LipSyncEngine.js](https://github.com/ruslanmv/3D-Avatar-Chatbot/blob/051e8f6/src/LipSyncEngine.js) |
| TTS | Piper (locale) + `speechSynthesis` del browser | [TTSProvider.js](https://github.com/ruslanmv/3D-Avatar-Chatbot/blob/051e8f6/src/TTSProvider.js) |
| WebXR | 🟡 classe con VRButton per Quest; three "globale" (script non ESM) | [WebXRChatbot.js](https://github.com/ruslanmv/3D-Avatar-Chatbot/blob/051e8f6/src/WebXRChatbot.js) |
| Forma del codice | script globali (`window.NEXUS_*`), dipendenti da VRM e da `vendor/` | sconsigliato da importare |

### D. HeadTTS — `met4citizen/HeadTTS`
**Commit `5ae6d5e` (2026-10-24), licenza MIT ✅, ~190 stelle.** Kokoro-82M (ONNX, Apache-2.0) via transformers.js, nel browser (WebGPU/WASM) o su un server Node (WebSocket/REST).

| Punto | Rilievo |
|---|---|
| Uscita | ✅ esattamente quello che ci serve: `words/wtimes/wdurations` + **`visemes` Oculus** con `vtimes/vdurations` + fonemi, in ms ([README, risposta `audio`](https://github.com/met4citizen/HeadTTS/blob/5ae6d5e/README.md)) |
| Compatibilità con i 15 visemi di Lyra | ✅ stessi nomi (TH, I, SS, aa, PP…) |
| **Italiano** | ❌ "English is currently the only supported language". Moduli: `en-us` e `fi` (il finlandese usa voci inglesi). Kokoro ha voci italiane ❓, ma HeadTTS non ha un modulo di fonetizzazione italiano |
| Prestazioni (misure dell'autore, MacBook Air M2) | WebGPU nel browser RTF 0,23 · WASM RTF 1,46 (più lento del tempo reale) · server Node CPU RTF 0,21. Primo caricamento lento e "consuma molta memoria" |
| Quest 3 | 💡 **non adatto a girare sul visore** (memoria, WebGPU ❓). Solo come server sul PC |
| Uso per Lyra | Riferimento del **formato** (compatibile con TalkingHead e con il nostro contratto) e opzione futura se si scrive un modulo italiano e si verificano le voci italiane di Kokoro |

---

## 2. Tabella comparativa

| Criterio | TalkingHead | three-vrm | 3D-Avatar-Chatbot | HeadTTS |
|---|---|---|---|---|
| Qualità dell'animazione | alta (viso, sguardo, umori) ✅ | n/a (infrastruttura) | media (corpo buono, lip-sync debole) | n/a |
| Naturalezza | alta nel viso; mani casuali | — | pose da presentatore buone | voce buona in inglese ❓ |
| Compatibilità col nostro GLB | **morph sì ✅, rig no ❌** (serve rig Mixamo con assi di riferimento) | no (VRM) ❌, concetti sì | no (VRM/global script) ❌, concetti sì | n/a (solo dati) ✅ |
| Genesis 9 | ❌ senza conversione del rig | ❌ | ❌ | — |
| Visemi Oculus 15 | ✅ nativi | (5 visemi VRM) | ❌ (3 visemi) | ✅ nativi |
| three.js / R3F | three 0.186 ✅; R3F tramite `avatarOnly` 🟡 | ✅ (R3F con adattatore) | three globale ❌ | n/a |
| Quest 3 | ❓ non dichiarato | ✅ usato in XR da terzi ❓ | 🟡 dichiarato | ❌ sul visore |
| Italiano | ❌ (modulo da scrivere, facile) | n/a | 🟡 (testo generico) | ❌ |
| Difficoltà d'integrazione | alta se integrale, bassa se porti gli algoritmi | media (solo concetti) | alta se integrale, bassa per i concetti | media (server PC) |
| Manutenzione e dipendenze | 1 dipendenza; file unico da 220 KB | ottima | molte, bundle grande | transformers.js + modello ~centinaia di MB ❓ |
| Licenza | MIT | MIT | Apache-2.0 (NOTICE e attribuzione se si copia codice) | MIT (+ Kokoro Apache-2.0) |
| Attività | 2026-11-04 | 2026-11-24 | 2026-11-23 | 2026-10-24 |
| Test reali | ❌ | ✅ | ✅ (molti) | 🟡 (jest + app di latenza) |

---

## 3. Componenti riutilizzabili (selezione) 💡

| # | Da | Cosa riusare | Forma |
|---|---|---|---|
| R1 | TalkingHead | **Algoritmo di timing dei visemi** (3 chiavi, anticipo/picco/rilascio, PP/FF a 0,9) | ripreso nel nostro valutatore `lyra-coart-1`, con attribuzione MIT |
| R2 | TalkingHead | **Struttura dei moduli di lingua** (lettere → visemi + durate relative) | nostro `lipsync-it` (digrammi italiani: ch, gh, gn, gl, sc, c/g dolci, doppie) |
| R3 | TalkingHead | **Motore di "vita" a modelli** (baseline per umore + animazioni casuali con ritardi, durate, probabilità) | riscritto per E0–E7 + micro-espressioni; parametri in JSON |
| R4 | TalkingHead | Coda del parlato, **streaming e interruzione** (concetto e, se serve, l'AudioWorklet MIT) | modalità A realtime |
| R5 | TalkingHead / HeadTTS | **Formato `words/wtimes/wdurations` + `visemes/vtimes/vdurations`** | adattatore d'ingresso del contratto `lyra.speech` (interoperabilità con Azure, HeadTTS, ElevenLabs allineato) |
| R6 | three-vrm | **Regole di precedenza** blink / look-at / bocca tra espressioni | nel mixer delle morph di Lyra |
| R7 | three-vrm | **Scheletro normalizzato** (formula parent-world) | "rig umanoide G9" leggero: pose e gesti in assi standard |
| R8 | three-vrm | **Mappe di range** del look-at | limiti di occhi e testa |
| R9 | 3D-Avatar-Chatbot | **Layer mixer con maschere** (posa base → idle → gesto → viso/look-at sopra; una scrittura per osso) | architettura del corpo di Lyra |
| R10 | 3D-Avatar-Chatbot | Catalogo di **pose da presentatrice** e stili di gesto (`explainCalm`, `explainEmphasis`) | come ispirazione, ricreati per G9 |

## 4. Componenti sconsigliati

| Cosa | Perché |
|---|---|
| Adottare **TalkingHead integralmente** | Rinominare e ri-orientare lo scheletro G9 in stile Mixamo vuol dire cambiare rig ed export già approvati. Inoltre carica il GLB da sé (perderemmo il trattamento dei capelli e la posa dei piedi), è un monolite da 220 KB senza test e senza WebXR dichiarato |
| **three-vrm a runtime** | Richiede la conversione in VRM: cambia l'asset, rischio sull'identità |
| **Codice di 3D-Avatar-Chatbot** | Script globali, bundle enorme, dipendente da VRM, contenuti non pertinenti; lip-sync più debole del nostro |
| **HeadTTS per l'italiano** oggi | Non supportato; e comunque non sul Quest |
| Gesti solo **casuali** (`speakWithHands`) | Movimento meccanico, nessun legame con il ritmo o il senso |
| Clip Mixamo come base del corpo | Licenza Adobe da verificare ❓; retargeting su G9 solo dopo lo scheletro normalizzato (R7) |

---

## 5. Architettura raccomandata

### Confronto delle opzioni

| | A — Migliorare l'esistente | B — Integrare open source | **C — Ibrida (raccomandata)** |
|---|---|---|---|
| Cosa | Estendere `alive.js`, `lipsync.js`, preset | Adottare TalkingHead e three-vrm come librerie | Nostro player e nostro mixer; si portano **algoritmi e concetti** esterni dove danno un vantaggio misurabile |
| Vantaggi | Zero rischi sull'asset, controllo totale | Molte funzioni pronte | Riuso del lavoro approvato + idee già collaudate (timing visemi, modelli di vita, layer, normalizzazione) |
| Rischi | Reinventare cose già risolte; qualità limitata dal tempo | Conversione del rig (asset approvati), doppio caricamento del GLB, dipendenza da un monolite | Disciplina nel portare solo ciò che serve; attribuzione delle licenze |
| Complessità | media, crescente | alta all'inizio | media, a piccoli passi |
| Prestazioni attese 💡 (stime) | uguali a oggi + pochi µs/frame | ❓ (loop e materiali di terzi) | uguali a oggi + < 1 ms/frame di JS per mixer e IK (da misurare sul Quest) |

### Schema dei livelli (C)

```
VOCE: contratto lyra.speech (L7) ──► valutatore visemi (R1+R2) ─┐
UMORE/ESPRESSIONE: E0–E7 + motore di vita (R3) ─────────────────┼─► MIXER MORPH con precedenze (R6) ─► morph del GLB
SGUARDO/BLINK: alive.js + range map (R8) ───────────────────────┘
CORPO: posa base naturale → idle (respiro, peso) → gesti (maschere) → testa/collo/occhi sopra
        └─ LAYER MIXER (R9) su RIG UMANOIDE G9 NORMALIZZATO (R7) ─► ossa del GLB
ASCOLTO (futuro): VAD + stati "ascolta / pensa / risponde" che guidano umore, sguardo e gesti
```

**Prerequisito tecnico ⚠️**: la catena del braccio va resa disponibile (§0). Proposta: **nuovo export di prova (v33)** con le ossa di controllo `l/r_upperarm`, `l/r_forearm` (e cosce/stinchi) **come nodi senza pesi**, ripristinando la gerarchia. Modello, pesi e morph restano identici; cambia solo l'export. Da approvare. In alternativa si emula la catena via codice (più fragile).

---

## 6. Roadmap progressiva (proposta)

**Ordine diverso da quello indicativo, con motivazione.**
- La voce TTS richiede scelte tue (fornitore, voce, costi, L7.0). Il **motore** di lip-sync invece si può costruire e approvare **senza alcun servizio**, con un audio registrato. Per questo separo M1 (motore) da M6 (TTS dal vivo).
- La postura (M3) richiede prima la catena del braccio (M3.0).
- Per evitare doppioni con L7: **M1 = L7.1 + L7.2** e **M6 = L7.3 + L7.6** (stessa sostanza, una sola implementazione).

| # | Milestone | Obiettivo | File interessati | Riuso | Nuovo | Rischi | Test | Risultato da approvare |
|---|---|---|---|---|---|---|---|---|
| **M1** | Lip-sync deterministico in italiano (= L7.1–L7.2) | Visemi precisi, P/B/M chiuse, transizioni morbide | `web/lyra-slice/src/` (nuovi `speech/*.js`), `App.jsx` (collegamento), `docs/schemas/` | contratto `lyra.speech`, R1, R2, R5, `lipsync.js` come ripiego | valutatore `lyra-coart-1`, `lipsync-it`, player Web Audio | timing delle parole senza TTS (audio registrato + tempi a mano o Whisper ❓) | fixture `it-001` con pesi attesi; video affiancato acustico vs nuovo | Lyra pronuncia 3–4 frasi di prova con labbra chiuse su P/B/M |
| **M2** | Espressioni coordinate e "vita" del viso | Sorriso, curiosa, riflessiva, entusiasta, neutra senza eccessi; micro-espressioni | `App.jsx` (preset → JSON), nuovi `face/*.js` | E0–E7, R3, R6, `alive.js` | umori come baseline + modelli casuali; regole di precedenza; preset "riflessiva" ❓ (oggi manca) | espressioni che "litigano" con i visemi | confronto affiancato; nessun picco di jaw/occhi oltre soglia | 5 umori approvati, anche mentre parla |
| **M3.0** | Catena del braccio | Gerarchia completa nel GLB | script export (`SLICE_D…` o variante), nuovo GLB v33 | export attuale | nodi di controllo senza pesi | ❓ comportamento dell'exporter glTF con ossa non-deform; dimensione e FPS | glTF Validator, confronto vertice per vertice in posa di riposo con la v32 | GLB v33 identico a vista, con la catena completa |
| **M3** | Postura naturale + idle del corpo | Braccia rilassate, spalle e busto discreti, peso | nuovi `body/rig-g9.js`, `body/mixer.js`, `alive.js` | R7, R9, R10, respiro di `alive.js` | rig normalizzato G9, layer mixer, 2–3 pose base | ⚠️ **mani e avambracci contro la gonna svasata**; capelli sulle spalle | render di controllo (come per capelli e scarpe), conteggio compenetrazioni | Lyra in piedi naturale, con piccoli spostamenti del peso |
| **M4** | Braccia e mani | Dita rilassate, polsi naturali, IK con limiti | `body/ik.js`, pose delle mani | R9, IK semplice ispirata a TalkingHead | libreria di pose delle mani, limiti articolari | compenetrazioni con corpo e abito | casi limite registrati, controllo mani-corpo | mani credibili in idle e in 3 pose |
| **M5** | Gesti durante il parlato | Gesti legati a ritmo (parole accentate) e significato (eventi del contratto) | `body/gestures.js`, contratto (`events`, eventuale `gestures[]` in 1.x) | R3 (casualità controllata), R10 | gesti "beat" sulle sillabe accentate + 6–8 gesti semantici, anti-ripetizione | ripetitività, gesti troppo ampi | stessa frase 5 volte: varianti diverse; review su video | gesti naturali su 3 frasi tipo lezione |
| **M6** | Voce italiana dal vivo (= L7.3/L7.6) | TTS reale con tempi | servizio voce locale (PC), viewer | M1–M5, adattatore R5 | adattatore del fornitore scelto (ElevenLabs ❓ allineamento) | costi, latenza, chiavi | latenza dal testo al primo suono, sincronia | Lyra pronuncia un testo nuovo con voce scelta |
| **M7** | Ascolto e risposta | Capire quando l'utente ha finito, reagire | `listen/*.js` | R4 (interruzione), VAD a soglie (TalkingHead) come base | stati ascolta/pensa/risponde; ❓ ASR (Whisper locale come nello Studio, o del browser) | falsi positivi del VAD, eco | dialoghi di prova | Lyra ascolta, annuisce, risponde |
| **M8** | Ottimizzazione Quest | ≥ 72 FPS stabili con tutto attivo | tutto | — | niente allocazioni per frame, budget JS | CPU/GC | FPS, tempo JS per frame, memoria sul visore | misure sul Quest |

---

## 7. Test di accettazione per milestone (sintesi)

| M | Criteri misurabili | Criteri visivi (tuoi) |
|---|---|---|
| M1 | `pesi(t)` uguali entro 1e-6 a 30 e 90 fps; PP/FF ≥ 0,85 per ≥ 60 ms su ogni p/b/m/f/v; anticipo della bocca 0–60 ms | labbra credibili su frasi italiane |
| M2 | nessun morph oltre il tetto dell'umore; nessun conflitto jaw/visemi (precedenze) | "delicata", riconoscibile |
| M3.0 | Validator 0 errori; differenza di posa di riposo v32/v33 < 0,1 mm | identica |
| M3 | 0 compenetrazioni mani-gonna e capelli-spalle nelle pose base (conteggio come per i capelli) | postura naturale |
| M4 | angoli entro i limiti; 0 dita che attraversano altre dita | mani rilassate |
| M5 | nessun gesto ripetuto uguale entro 10 s; ampiezza entro limiti | gesti pertinenti |
| M6 | primo suono < 1,5 s ❓ (da fissare dopo L7.0); sincronia ok a vista | voce approvata |
| M7 | fine turno rilevata in 600–900 ms di silenzio 💡; nessun auto-ascolto della voce di Lyra | conversazione fluida |
| M8 | ≥ 72 FPS in XR con viso, corpo e voce attivi; tempo JS < 2 ms/frame 💡 | — |

## 8. Rischi su Quest 3

| Rischio | Nota |
|---|---|
| CPU JS per frame | mixer + IK + modelli di vita: stimato < 1 ms 💡, da misurare; il collo di bottiglia oggi è la GPU (capelli, 222k triangoli) |
| Garbage collector | allocazioni per frame (già presenti in `alive.js`) → micro-scatti in VR |
| Audio | avvio solo dopo un gesto dell'utente ❓; latenza di Web Audio sul Quest ❓; AudioWorklet supportato ❓ |
| TTS sul visore | Kokoro/HeadTTS non praticabile (memoria) → TTS su PC o cloud |
| Microfono e VAD | eco della voce di Lyra (serve cancellazione d'eco o ascolto disattivato mentre parla) |
| Compenetrazioni | braccia ↔ gonna svasata, capelli ↔ spalle nei gesti (già visto con la testa girata) |
| Morph | il costo dei 66 morph è già pagato (lo shader li scorre tutti): attivarne di più non dovrebbe cambiare gli FPS 💡 |

## 9. Licenze da verificare

| Elemento | Licenza | Azione |
|---|---|---|
| TalkingHead (codice) | MIT ✅ | attribuzione nei file che portano algoritmi o codice |
| three-vrm | MIT ✅ | attribuzione se si copia codice |
| 3D-Avatar-Chatbot | Apache-2.0 ✅ | se si copia codice: NOTICE, attribuzione, indicazione delle modifiche (sconsigliato comunque) |
| HeadTTS | MIT ✅; Kokoro Apache-2.0 (dichiarato) | voci Kokoro ❓, dizionari ❓ |
| Clip Mixamo | ❓ condizioni Adobe (uso nei progetti sì, ridistribuzione dei file?) | verificare prima di usarle |
| Avatar e asset di esempio dei repository | ❓ | **non usarli** |
| Fornitore TTS (L7.0) | ❓ condizioni d'uso commerciale della voce | in L7.0 |

## 10. Primo esperimento pratico consigliato (dopo la tua approvazione)

**"Esperimento P/B/M"**: un giorno, costo zero, nessun asset modificato.
1. Registri col telefono una frase italiana con molte labbiali, ad es. *"Prima capire, poi fare: possiamo proprio provarlo."*
2. Scrivo a mano i tempi delle parole (oppure li ricavo con Whisper ❓, solo se lo autorizzi).
3. Copia sperimentale del player nel viewer, in una pagina di test separata: algoritmo di timing tipo TalkingHead (R1) + regole italiane (R2) + valutatore deterministico.
4. Video affiancato, come per le varianti dei capelli: **lip-sync acustico attuale | nuovo**, PC e Quest.

Decidi tu se il salto di qualità giustifica M1 completa.

Secondo esperimento, in parallelo: **"Braccia giù"**. Prima un export di prova v33 con la catena del braccio (M3.0), poi un render di controllo della posa naturale contro gonna e capelli. Serve a scoprire subito se la gonna attuale impedisce una postura naturale; in quel caso la gonna andrebbe rivista, ma solo su tua richiesta.

---

## 11. Valutazione Mixamo → Genesis 9 (v33), 2026-11-26 — analisi, nessun esperimento avviato

**Strumenti presenti** ✅ (Blender 5.3): import FBX e BVH, Rigify, Diffeomorphic (`import_daz`).
- Gli operatori di Diffeomorphic (`import_action`, `import_pose`, `convert_to_mhx/rigify`) caricano pose e animazioni **DAZ (.duf)**, non file Mixamo.
- **Nessun add-on di retargeting installato** (né Rokoko, né BVH Retargeter).
- Opzioni: uno script nostro di retargeting (nessuna installazione), oppure un add-on da approvare.

**Mappa delle ossa (Mixamo → G9)**: Hips → `hip` (+`pelvis`) · Spine/Spine1/Spine2 → `spine1`/`spine2`/`spine3`+`spine4` · Neck → `neck1`+`neck2` · Head → `head` · Left/RightShoulder → `l/r_shoulder` · Arm → `upperarm` · ForeArm → `forearm` · Hand → `hand` · dita 1-3 → `thumb/index/mid/ring/pinky1-3` (metacarpi senza corrispondenza, restano a riposo) · UpLeg/Leg/Foot/ToeBase → `thigh/shin/foot/toes`. Tutte presenti nella v33 ✅ (nella v32 mancavano braccio, avambraccio, coscia e `hip`).
- **Spine, collo e torsioni**: Mixamo ha 3 vertebre e 1 collo, G9 ne ha 4 e 2 → ripartizione delle rotazioni.
- Le torsioni di braccio e avambraccio non esistono in Mixamo: nel GLB non ci sono vincoli né driver, quindi la ripartizione della torsione va fatta in fase di bake (le ossa di torsione seguono rigidamente; T5: −2,5 % al gomito) oppure a runtime.

**Riposo e orientamento**: Mixamo è in T-pose, Lyra è in A-pose con assi delle ossa diversi. Si trasferisce la **rotazione relativa al riposo in spazio mondo**, stessa formula del rig normalizzato di three-vrm (§1B), osso per osso. Non serve modificare il rig.

**Vincoli specifici di Lyra** ⚠️:
- (a) **tacchi**: le animazioni Mixamo hanno i piedi piatti, quindi piedi e dita vanno esclusi;
- (b) **rialzo di 8 cm su `hip`**: la traslazione delle anche di Mixamo va tolta o sommata;
- (c) **gonna svasata**: gli idle Mixamo tengono le braccia lungo i fianchi, che entrano nella gonna (vedi §10 del report M3.0);
- (d) **capelli lunghi a card**: braccia alzate o incrociate possono attraversarli.

Ogni clip va quindi mascherata (solo busto, braccia, testa) e verificata con il controllo a capsule già scritto.

**Export senza toccare il modello** 💡: retargeting e bake su una **copia temporanea** di v75/v33, poi export di un **GLB con sola animazione** (stessi nomi d'osso, senza mesh). Nel viewer `AnimationMixer` la applica alla v33 per nome. Peso stimato: ~60 tracce × 30 fps × 10 s ≈ 0,3 MB grezzi per clip, molto meno dopo il campionamento.

**Quest 3** 💡: `AnimationMixer` su ~60 ossa costa ≪ 0,5 ms per fotogramma, quindi FPS invariati.

**Licenza** ❓: secondo Adobe le animazioni Mixamo sono utilizzabili royalty-free in progetti personali, commerciali e non profit (citato anche nel README di TalkingHead). Serve un **account Adobe**, che deve creare l'utente. Da verificare il divieto di ridistribuire i file come asset a sé (un GLB pubblico con le clip potrebbe ricadervi).

**Confronto**

| | Mixamo (bake offline) | Procedurale (A1–A3) |
|---|---|---|
| Naturalezza | alta: movimento umano registrato, peso, micro-movimenti | buona nelle pose; il movimento va costruito |
| Controllo e collisioni | basso: clip pensate per altri corpi, da mascherare e filtrare | alto: zero collisioni per costruzione |
| Sincronia col parlato | nessuna (clip fisse) | piena (eventi del contratto `lyra.speech`) |
| Costo di lavoro | medio (script di retarget, pulizia per clip) | medio-basso per pose e gesti semplici |
| Rischi | licenza, piedi/anche, gonna/capelli | ripetitività se i gesti sono pochi |

**Raccomandazione: combinazione.**
- **Posa base procedurale** (A1 o la variante scelta) e volto/sguardo come oggi.
- **Mixamo solo come "materiale di movimento" per il busto e le braccia**: pochi clip di idle con spostamento del peso e di gesti mentre parla, mascherati e mescolati (additivi) sopra la posa base, usati come libreria dal sistema di gesti.

**Primo esperimento proposto** (da approvare):
1. Scarichi tu da Mixamo **un solo clip** (es. "Talking" o "Standing Idle", FBX senza skin, 30 fps).
2. Script nostro, senza add-on: retargeting e bake su copia temporanea, maschera busto/braccia/testa, export di un GLB con sola animazione.
3. Pagina di prova v33: riproduzione sopra A1, controllo collisioni fotogramma per fotogramma, FPS sul Quest.

Nessuna modifica a v32/v33, v75 o alla gonna.
