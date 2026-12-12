# Ecosistema Lyra — Architettura verificata

> Audit tecnico in **sola lettura** del 2026-11-25 (Claude Code, sessione LYRA_3D_WORKSPACE).
> Legenda: ✅ implementato e verificato nel codice · 🟡 parziale · 💡 pianificato/proposto · ❓ non verificato · ❌ assente.
> Nessun repository esterno è stato modificato. Le conclusioni citano file e commit; i commit si riferiscono allo stato **locale** dei cloni in `C:\Users\utente\Dev\` (ultimo fetch non verificato).

---

## 1. Mappa dei progetti

| Progetto | Repository | Percorso locale ✅ | Tecnologie | Responsabilità | Stato | Agente |
|---|---|---|---|---|---|---|
| **Lyra 2.0 (LYRA_3D_WORKSPACE)** | nessuno: **non è un repository git** ✅ | `C:\Users\utente\LYRA_3D_WORKSPACE` | DAZ Studio 6 → Blender 5.3 (script Python) → GLB; viewer React 19 + R3F 9.8 + three 0.187 + @react-three/xr 6.6 + Vite 8 (JS) | Avatar unico Lyra 2.0: MASTER, REALTIME, GLB, espressioni, visemi, lip-sync, viewer WebXR | L0–L4 sostanzialmente completate, L5–L6 in corso (GLB Quest validato, viewer su Quest), L7 solo pianificata | Claude Code |
| **Lyra Intelligence Studio** | `the-spatial-wave/lyra-intelligence-studio` (**privato**: non compare nell'elenco pubblico) | `C:\Users\utente\Dev\lyra-intelligence-studio` (+ worktree `C:\Users\utente\.codex\worktrees\lyra-montaggio-4d\…`) | Node ≥ 22, TypeScript ESM, Zod, YAML, Vitest; UI React 19 + Vite 5; Python 3.13 (faster-whisper, PyAV) | Produzione video: script → trascrizione → regia (LLM) → asset → scene → anteprima → MP4 | Pipeline CLI fasi 0–1F ✅; Studio web milestone 1–4c ✅ in locale | Codex |
| **Lyra Immersive Web (v1)** | `the-spatial-wave/-xr-immersive-web-v1` (pubblico) | `C:\Users\utente\Dev\XR_IMMERSIVE_WEB` | React 19.2 + TS 5.9 + R3F 9.5 + three 0.182 + drei 10.7 + @react-three/xr 6.6 + zustand 5 + Vite 7 | Esperienza WebXR con 4 scene, quiz profilo XR Reset, Lyra come presenza | v1 chiusa il 2026-03-14 (`04bccdb`) | non dichiarato (Claude/Cursor in passato ❓) |
| **XR Reset — landing** | `the-spatial-wave/xr-reset-landing` (pubblico) | `C:\Users\utente\Dev\XR_RESET_BUNDLE\landing-page` | React 19 + Tailwind 4 + framer-motion + Vercel Analytics; MailerLite | Pagina di vendita del corso, lead capture | Live su Vercel; ultimo commit `af38bdb` (2026-07-16) | — |
| **XR Reset — bundle contenuti** | parte locale (non tutto è un repo); pubblici correlati: `xr-reset` (docs), `xr-reset-kit-starter` (R3F) | `C:\Users\utente\Dev\XR_RESET_BUNDLE` | Markdown, video MP4 (Canva, D-ID), starter R3F 8 / React 18 / three 0.163 | Corso 7 giorni / 6 settimane, guida di tono di Lyra, starter kit per studenti | Materiale prodotto (marzo 2026) | — |
| Storici / collaterali | `lyrahub` (solo `packages/vr-quiz`, 2025-10), `lyra-quiz-2d` (2025-10), `xr-spatial-kit-plugin`, `xr-my-scenes`, `ai-video-factory`, `ai-content-factory` | parziale | vari | Prototipi precedenti, dashboard kanban, plugin per scene WebXR | non pertinenti per L7 (non approfonditi) | — |

---

## 2. Tre "Lyre" diverse nell'ecosistema (scoperta principale) ⚠️

| Dove | Che Lyra è | Fonte ✅ |
|---|---|---|
| LYRA_3D_WORKSPACE | **Lyra 2.0**: Genesis 9 (Face Transfer), capelli corallo-pesca a card, abito nero, décolleté; 52 ARKit + 15 visemi; GLB Quest 7,5 MB | `exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb` |
| Immersive Web | **Avatar generato con Meshy AI** (biped), circa 80k vertici, animazione idle; animato solo nel codice (galleggia, ruota verso la camera); nessun lip-sync né espressione ❓ (morph target non ispezionati in dettaglio) | `public/models/lyra_character.glb`, `src/components/lyra/LyraCharacter.tsx` |
| Intelligence Studio | **Lyra 2D**: immagini di riferimento (Gemini) + **HeyGen photo avatar**; video "talking" generati da servizi esterni (HeyGen Avatar IV, InfiniteTalk su fal.ai, Seedance su RunComfy) | `references/lyra/catalog.json`, `AVATAR-LYRA.md`, `PROJECT_PROGRESS.md` §0 |

**Conseguenza**: l'obiettivo "una sola Lyra 2.0" richiede che Immersive Web e Studio passino a consumare l'avatar e i dati di parlato prodotti qui. Oggi nessun collegamento automatico esiste ✅.

---

## 3. Diagramma delle dipendenze

```
                       ┌───────────────────────────────────────────┐
                       │ LYRA_3D_WORKSPACE (Lyra 2.0)              │
                       │  DAZ → Blender → GLB (MASTER/REALTIME)    │
                       │  viewer lyra-slice (R3F, WebXR, Quest)    │
                       │  [L7 💡] lyra-speech: contratto + player  │
                       └──────┬──────────────────┬─────────────────┘
          GLB Lyra 2.0 💡     │                  │ pacchetto parlato
          (file, versionato)  │                  │ "lyra.speech" 💡 (JSON + audio)
                              ▼                  ▼
   ┌──────────────────────────────┐   ┌──────────────────────────────────────┐
   │ LYRA IMMERSIVE WEB (R3F)     │   │ LYRA INTELLIGENCE STUDIO (Node/TS)    │
   │ oggi: Lyra Meshy ✅           │   │ oggi: Lyra 2D + HeyGen ✅              │
   │ futuro: Lyra 2.0 + parlato 💡 │   │ futuro: riprese Lyra 2.0 importate    │
   └──────────────┬───────────────┘   │ come take "external" 💡; parlato TTS  │
                  │ link/scene 💡      │ con tempi ElevenLabs 💡                │
                  ▼                   └───────────────┬──────────────────────┘
   ┌──────────────────────────────┐                   │ video/lezioni MP4 ✅ (statiche)
   │ XR RESET                     │◄──────────────────┘ 💡 lezioni con Lyra 2.0
   │ landing ✅ (link a Skool/MailerLite) · bundle corso ✅ (video Canva/D-ID)
   └──────────────────────────────┘
```

Collegamenti **esistenti** ✅: solo manuali. Il bundle XR Reset contiene video prodotti fuori dallo Studio; la landing rimanda al corso; Immersive Web ha un CTA verso Skool (`af42cbf`).
Collegamenti **futuri** 💡: quelli in figura con 💡.

---

## 4. Audit per progetto

### 4.1 LYRA_3D_WORKSPACE (Lyra 2.0) — sintesi
Il dettaglio è in `docs/RIPARTENZA_AGENTE.md` e `archive/handoff_2026-11-25/HANDOFF_L7_NUOVA_SESSIONE.md`.

| Area | Stato |
|---|---|
| Asset | ✅ GLB Quest `lyra2_quest3_v32_L4_scarpe_asse.glb` (meshopt + WebP, 7,51 MB, glTF Validator 0 errori), circa 222k triangoli, 43 draw call |
| Volto | ✅ ARKit-52 + 15 visemi Oculus come morph target; nomi stabili in `docs/L3_mappa_arkit_visemi.json` |
| Animazione | ✅ procedurale in JS (`web/lyra-slice/src/alive.js`: sguardo, testa, respiro su ossa); posa dei piedi da tacco esportata come posa dei nodi (`SLICE_POSE=1`); nessuna clip di animazione nel GLB |
| Audio | ✅ lip-sync acustico Web Audio (`web/lyra-slice/src/lipsync.js`), da file o microfono; nessun TTS |
| Stato | ✅ oggetti mutabili a livello di modulo (`flags`, `lipState`, `aliveFlags`), nessuno store |
| Test | 🟡 solo `validate.mjs` (glTF Validator) e verifiche visive; nessun test automatico del codice |
| Deploy | ✅ locale: `vite build && vite preview` HTTPS su `:5175`, Quest in LAN; nessun hosting pubblico |

### 4.2 Lyra Intelligence Studio (focus)
Dettaglio in §5. Struttura ✅:
- `src/schemas` — Zod: job, transcript, shot, scene-plan, asset, routing, engine, bible.
- `src/pipeline/transcript-alignment` — faster-whisper, parole con tempi.
- `src/director` — regia LLM, provider OpenAI/Anthropic.
- `src/resolver` — riuso degli asset prima della generazione.
- `src/routing` — scelta del motore.
- `src/adapters` — ElevenLabs e RunComfy reali; fal, MuseTalk, InfiniteTalk, OpenArt, Nano Banana sono stub.
- `src/studio` — server HTTP locale e storage.
- `studio/` — UI React.
- `scripts/video-studio/render.py` — rendering MP4 con PyAV.
- `tests/` — 13 file Vitest.

### 4.3 Lyra Immersive Web
| Punto | Rilievo |
|---|---|
| Scopo | Esperienza WebXR in 4 scene con landing, selettore scene, quiz di profilo (navigator/architect/alchemist), CTA verso il corso |
| Struttura | `src/components/scenes/Scene1–4.tsx` (fino a ~1.160 righe ciascuna), `src/components/lyra/LyraCharacter.tsx` (+ 2 backup), `src/store/appStore.ts` (zustand: modalità, scena, profilo quiz, stato XR, riferimenti audio), `src/hooks/useSceneAudio.ts` |
| Avatar | `useGLTF('/models/lyra_character.glb')` e `lyra_2scena.glb` (Scene1/2): galleggiamento sinusoidale e rotazione del corpo verso la camera (±0,9 rad); nessun controllo di morph/visemi ✅ |
| Audio | `HTMLAudioElement` con autoplay e ritentativo al gesto utente; voice-over MP3 preregistrati (`public/audio/`) |
| Test | ❌ nessuno script di test |
| Compatibilità con Lyra 2.0 | ✅ alta: stesso stack React 19 / R3F 9 / three r18x / @react-three/xr 6. Il player L7 e il GLB 2.0 sono integrabili come componente. ⚠️ three 0.182 vs 0.187: da allineare quando si integra ❓ |

### 4.4 XR Reset
| Punto | Rilievo |
|---|---|
| Landing | Marketing puro: React + Tailwind + framer-motion, lead capture MailerLite, consenso e analytics. Nessun 3D, nessuna Lyra 3D ✅ |
| Bundle | `XR_RESET_BUNDLE/`: video del corso (Canva, D-ID, registrazioni), trascrizioni, master di brand (`00_MASTER/`), **guida di tono di Lyra** (`04_STYLIZE/lyra_voice.md`: "calmo, autorevole, visionario… frasi brevi, micro-pause"), starter kit R3F per gli studenti |
| Ruolo di Lyra | "Coscienza digitale / guida tra tecnica ed emozione" (`lyra_voice.md`); nei video è un avatar 2D (D-ID, Canva) |
| Integrazione futura 💡 | Lezioni generate dallo Studio con Lyra 2.0; scene di Immersive Web come esercizi; la guida di tono come **riferimento per la scelta della voce TTS** |

---

## 5. Intelligence Studio — audit approfondito

| Funzione richiesta | Stato | Evidenza |
|---|---|---|
| Gestione script | ✅ revisioni di script per progetto; la voce TTS accetta solo estratti esatti della revisione scelta | `src/studio/voice.ts` (`storage.revision`) |
| Storyboard / scene | ✅ **2D**: scena = `{id, title, text, audio (asset o clip WAV), visual: image, start, end}`, massimo 100 scene, revisione con controllo di concorrenza | `src/schemas/scene-plan.ts` (`version: 1`), `src/studio/scenes.ts`, `studio/scene-planner.tsx` |
| Scene 3D | ❌ nessuna dipendenza three/R3F, nessun GLB | `package.json`, ricerca nel codice |
| Camera virtuale | ❌ assente | — |
| Timeline | ✅ **l'audio è la timeline master** (regola di progetto); montaggio = scene in sequenza, tempi in secondi `float` | `AGENTS.md`, `studio/montage-preview.tsx` (`sequence()`) |
| Anteprima | ✅ riproduzione del montaggio nel browser (audio HTML + immagini/take approvati) | `studio/montage-preview.tsx`, commit `71691eb` |
| Montaggio | 🟡 solo anteprima; ❓ nessun export del montaggio intero trovato | `71691eb` "add montage playback" |
| Audio | ✅ import WAV/MP3, trascrizione locale faster-whisper (CPU int8), editor di clip, export clip `clip-NNN.wav` | `src/studio/audio.ts`, commit `9e2621e` |
| TTS | ✅ **ElevenLabs** con catalogo modelli/voci, **preventivo e conferma per ogni generazione**, MP3 `mp3_44100_128`, approvazione → asset del progetto. ❌ **nessun tempo di parole o caratteri richiesto** (endpoint `/v1/text-to-speech/{voice}`) | `src/adapters/elevenlabs-tts.ts`, `src/studio/voice.ts`, commit `9acab00` |
| Rendering | ✅ per scena: immagine statica + audio → MP4 h264/aac, **30 fps, 48 kHz**, 1080p/720p, massimo 60 s | `scripts/video-studio/render.py`, `src/studio/video.ts`, commit `e92c9b6` |
| Import video esterni | ✅ take per scena con motore `external · musetalk · infinitetalk · runcomfy · heygen`, approvazione del take | `src/studio/video.ts` (`importRequest`, `outputSchema`) |
| Automazione AI | ✅ regia LLM (OpenAI/Anthropic, piano validato), resolver asset-first, router motori; 🟡 adattatori video: RunComfy reale, gli altri stub | `src/director`, `src/resolver`, `src/routing`, `src/adapters` |
| Tempi delle parole | ✅ **già disponibili** dall'allineamento Whisper (`WhisperWord {word,start,end}`), usati per allineare lo script all'audio | `src/pipeline/transcript-alignment/types.ts` |
| Strutture per visemi / espressioni / eventi / movimenti | ❌ assenti | — |
| Test | ✅ 13 file Vitest (schemi, regia, resolver, ElevenLabs, RunComfy, scene planner, video studio…); ❓ non eseguiti in questo audit (repo di Codex con modifiche non salvate) | `tests/` |

**Stato git dello Studio (sola lettura)**
- Branch corrente `codex/milestone-4c-montaggio` @ `71691eb`, con una seconda worktree `codex/milestone-4d-montaggio` allo stesso commit.
- `origin` conosce solo `master` @ `3294ff2`: le milestone 1–4 della UI Studio (`c4af450` → `71691eb`) **risultano solo locali** ❓, da confermare con un fetch.
- Modifiche non salvate di Codex: `.env.example`, `.gitignore`, `PROJECT_PROGRESS.md`, `config/engines.yaml`, `jobs/…/alignment_report.md`.
- File non tracciati: `AVATAR-LYRA.md`, `experiments/`, `jobs/xr-reset-week-01-align-test-msi/`.
- `PROJECT_PROGRESS.md` §0 è fermo al 2026-08-31 e non descrive la UI Studio di novembre.

**Cosa lo Studio può già ricevere senza modifiche**: un **video esterno per scena** (import di un take). È il punto d'ingresso naturale per le riprese di Lyra 2.0 (modalità B, primo passo).

---

## 6. Componenti condivisibili

| Componente | Dove vive | Chi lo usa | Forma consigliata |
|---|---|---|---|
| Avatar GLB Lyra 2.0 | LYRA_3D_WORKSPACE `exports/glb/` | viewer, Immersive Web 💡, render per Studio 💡 | **File versionato** + manifest (nome, versione, hash, morph disponibili, `SLICE_POSE`). Niente copie modificate negli altri repo |
| Rig e morph target (nomi) | `docs/L3_mappa_arkit_visemi.json` | tutti | **Contratto** (nomi stabili, già in vigore) |
| Preset espressivi E0–E7 | oggi in `web/lyra-slice/src/App.jsx` | viewer; Studio 💡; Immersive Web 💡 | Da estrarre in **JSON dati** (id → pesi ARKit), stesso formato per tutti |
| Timeline visemi + player | 💡 L7 | viewer, Immersive Web, render per Studio | **Libreria JS piccola, senza dipendenze** (valutatore deterministico `pesi(t)`) + **contratto JSON** |
| Sguardo / testa / respiro | `web/lyra-slice/src/alive.js` | viewer; Immersive Web 💡 | Modulo JS riusabile (dipende solo da three) |
| Voce TTS | Studio (ElevenLabs) ✅; L7 💡 | entrambi | **Un solo adattatore per fornitore**, con preventivo e conferma come nello Studio; uscita = contratto `lyra.speech` |
| Tempi delle parole | Studio (Whisper) ✅; TTS con timestamp 💡 | entrambi | Campo `words` del contratto |
| Controlli camera | Immersive Web (`useDesktopControls`), viewer (OrbitControls) | — | Non condividere per ora: contesti diversi |
| Export video | Studio (`render.py`) ✅ | Studio | Resta nello Studio; Lyra 2.0 fornisce riprese (take) 💡 |
| Guida di tono | XR Reset `04_STYLIZE/lyra_voice.md` | scelta voce, regia, prompt | Riferimento documentale |

**Non unificare i repository**. Stack, cicli di rilascio e responsabili (Claude/Codex) sono diversi. Lo Studio è Node/TS server-side, il viewer è browser JS, Immersive Web è un'app TS. L'accoppiamento giusto è **contratti di dati + piccole librerie copiate o versionate**, non un monorepo.

---

## 7. Compatibilità e rischi tra progetti

| # | Tema | Rilievo | Rischio | Proposta |
|---|---|---|---|---|
| 1 | Identità di Lyra | Tre versioni diverse (§2) | Alto, di brand | Lyra 2.0 come unica fonte; Studio e Immersive Web la adottano per gradi |
| 2 | Versioni three/R3F | viewer three 0.187 / R3F 9.8; Immersive Web 0.182 / 9.5; starter studenti 0.163 / R3F 8 | Medio | Il player L7 non deve dipendere da three: calcola solo pesi; l'applicazione ai morph è un adattatore sottile |
| 3 | Linguaggi | Studio TS + Zod; viewer JS; Immersive Web TS | Basso | Schema JSON come fonte; Zod nello Studio, validatore JS nel viewer; tipi `.d.ts` per Immersive Web |
| 4 | Determinismo | Il lip-sync acustico usa uno smoothing dipendente dal `dt` (non ripetibile tra fps diversi) | Alto per la modalità B | Nel contratto, pesi come **funzione pura del tempo**; smoothing in secondi, non per fotogramma |
| 5 | Formati audio | Studio: clip WAV, render 48 kHz, TTS MP3 44,1 kHz | Medio (deriva temporale MP3) | Master WAV 48 kHz per la produzione; MP3 solo per il realtime; tempi sempre riferiti all'audio decodificato |
| 6 | Doppio TTS | Lo Studio ha già ElevenLabs; L7 ne aggiungerebbe un altro | Medio (duplicazione, chiavi) | Stesso fornitore e stesso contratto; il servizio L7 per il realtime **non** duplica il flusso di produzione dello Studio |
| 7 | Segreti | Studio: chiave in `00_private/elevenlabs.env`; RunComfy in `.env` | Medio | Ogni servizio legge la propria chiave lato server; mai nel browser né nei JSON del contratto |
| 8 | Stato git | Studio con lavoro solo locale e modifiche non salvate; LYRA_3D_WORKSPACE senza git | Alto (perdita di lavoro) | Segnalato all'utente; 💡 git (+ LFS per GLB/blend) per il workspace, su decisione dell'utente |
| 9 | Node | Node 24.22 installato; Studio richiede ≥ 22 ✅ | Basso | — |

---

## 8. Raccomandazione architetturale per L7

Confronto tra le opzioni richieste, sulla base dell'audit:

| Opzione | Complessità | Prestazioni | Manutenzione | Compatibilità | Costi | Sicurezza | Evoluzione |
|---|---|---|---|---|---|---|---|
| Libreria condivisa (stesso repo) | bassa | ottime | ⚠️ impossibile oggi: repository diversi | — | 0 | ok | — |
| Pacchetto npm interno | media (registry, versioni, build TS/JS) | ottime | media | buona | 0 | ok | buona, ma prematura |
| API locale (servizio HTTP sul PC) | media | ok (latenza LAN) | media | buona | 0 | chiavi protette | buona per il realtime |
| Servizio indipendente (cloud) | alta | dipende | alta | buona | hosting | superficie d'attacco | prematuro |
| **Contratto JSON + adattatori** | **bassa** | **ottime** (file statici) | **bassa** | **massima** (TS, JS, Python) | 0 | nessun segreto nel dato | **alta**: si aggiungono fornitori e consumatori senza rompere nulla |

**Raccomandazione 💡 (combinazione, in quest'ordine):**
1. **Contratto `lyra.speech` v1** (JSON Schema + esempi + test di riferimento) in `docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md`: è il confine tra Claude e Codex.
2. **Libreria di riferimento `lyra-speech`** in LYRA_3D_WORKSPACE: un file JS ESM, zero dipendenze, che fa due cose:
   - costruisce la timeline dei visemi da parole, caratteri o fonemi (regole italiane);
   - valuta `pesi(t)` in modo deterministico.

   La usano il viewer, il render offline delle riprese e, se Codex vuole, lo Studio (copiata o importata come file, senza registry npm).
3. **Servizio voce locale** (Node, nel workspace) **solo per la modalità A realtime**. Protegge la chiave, applica preventivo e conferma come lo Studio, restituisce pacchetti `lyra.speech`.
4. **Modalità B, primo passo senza toccare lo Studio**: le riprese di Lyra 2.0 (MP4/PNG renderizzati in modo deterministico dal contratto) entrano nello Studio come **take "external"**, già supportati. Il passo successivo è valutato da Codex: lo Studio salva `*.speech.json` accanto all'audio TTS (endpoint ElevenLabs con timestamp ❓) e lo passa al render di Lyra 2.0.

Niente servizio cloud né pacchetto npm finché i due consumatori reali (viewer e Studio) non hanno usato il contratto.

---

## 9. Priorità

1. Lyra 2.0: misurare gli FPS della v32 sul Quest (unico punto aperto di L4/L6).
2. L7.1: contratto `lyra.speech` v1 + fixture di riferimento → **revisione di Codex** (`archive/handoff_2026-11-25/HANDOFF_CODEX_INTEGRATION.md`).
3. L7.2: libreria `lyra-speech` + player nel viewer con fixture (nessun costo, nessun account).
4. L7.0: scelta del fornitore e della voce (ElevenLabs è già integrato nello Studio, quindi è il primo candidato da verificare per i timestamp).
5. Più avanti: render deterministico delle riprese per lo Studio, poi Lyra 2.0 in Immersive Web.
