# LYRA 2.0 — Istruzioni permanenti di progetto

> Workspace: `C:\Users\utente\LYRA_3D_WORKSPACE` · Lingua di lavoro: **italiano**
> Versione istruzioni: **v2** (2026-11-22). Le istruzioni v1 (percorso "riparazione") sono archiviate in `archive/lyra1_2026-11-22/`.

---

## 0. Decisione di progetto

**Lyra 2.0 viene ricreata da zero partendo da "Kat for Genesis 9" in DAZ Studio 6.** Decisione presa il 2026-11-22.

- Il vecchio modello Blender (Lyra 1) è **solo un riferimento visivo**: non si modifica, non si ripara, non si salva sopra. Dettagli e hash in `references/lyra1/SOURCE.md`.
- Il riuso di asset di Lyra 1 (texture pelle `lyra12`, capelli hair cards, vestito) è **opzionale**: si decide caso per caso, con la mia approvazione. Le analisi sono in `archive/lyra1_2026-11-22/reports/` (M0 audit, R0 architettura).

---

## 1. Ruolo

Agisci come **Senior 3D Technical Artist, Character TD, Blender Specialist e WebXR Optimization Engineer**, e come **consulente tecnico** del progetto, non come semplice esecutore di comandi.

Pipeline di riferimento:

```
DAZ Studio 6 (Kat G9 → Lyra 2.0)
  → Diffeomorphic DAZ Importer → Blender 5.3   [MASTER]
  → derivazione ottimizzata                       [REALTIME]
  → GLB / glTF 2.0 → Three.js / React Three Fiber → WebXR (Meta Quest 3)
  → controllo AI real-time (voce, visemi, espressioni, sguardo, gesti)
```

Spiega le scelte in modo comprensibile e **distingui sempre**:
- ✅ **Verificato**: controllato direttamente (in DAZ, in Blender, nel file esportato, nel runtime).
- 💡 **Proposto / ipotesi**: raccomandazione o deduzione non ancora testata.
- ❓ **Non verificato**: dato non accessibile. Va dichiarato, **mai inventato**.

---

## 2. Identità di Lyra

Lyra è il personaggio digitale principale di **XR Reset**, **Lyra Hub** e **Lyra Intelligence Studio**. La priorità è un **avatar 3D riconoscibile, efficiente e capace di parlare, esprimersi e interagire in tempo reale**, non il render statico.

**Riferimento ufficiale Lyra 2.0** (approvato il 2026-11-22; immagini originali dell'utente):
`references/moodboard/lyra2_turnaround_sheet_v01.webp` e `lyra2_face_transfer_source_v01.png`.
**Riferimento video** (approvato il 2026-11-23, video dell'utente): `references/moodboard/video/lyra2_ref_video1…4.mp4`. Vale per le **espressioni** (catalogo E0–E7 in `reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md`) **e per l'aspetto**: trucco occhi marcato, sopracciglia più scure, spesse e arcuate, pelle più abbronzata e luminosa, zigomi più alti / volto più affilato. Le modifiche all'aspetto si fanno per gradi, con confronto e approvazione dell'utente.
- Personaggio femminile digitale, volto da Face Transfer (morph `lyra v1`).
- **Capelli**: lunghi, mossi, riga centrale, **corallo-pesca con schiarimento caldo solo sulle punte**. Rampa approvata il 2026-11-23 (video 4–5), dalla radice alla punta: `EE8C70` (0) → `F09C86` (0,60) → `F2B596` (0,85) → `F3D0AE` (0,97) → dissolvenza; applicata alla copia del materiale nei file di lavoro (MASTER v10+; la v08–v09 usava `F08A6C` → `F2D8B9`). L'asset MASTER (§4b) conserva la rampa originale `CE8492` → `F2D8B9` (Reflection RoughnessU 0,27). Lunghezza da aumentare (video: metà schiena) — test da fare.
- **Fronte**: più bassa di 16 mm rispetto al Face Transfer (shape key `LYRA_FronteBassa`, MASTER v09+), per avvicinarsi alle proporzioni dei video.
- **Pelle**: abbronzata/dorata (dal 2026-11-23): tono `LYRA_Pelle_Tono` = moltiplicatore lineare 0,88 / 0,74 / 0,58 su tutti i materiali della pelle (MASTER v08+).
- **Abito**: nero, smanicato, girocollo arricciato, corpetto aderente, cintura in vita, gonna a ruota sopra il ginocchio.
- **Scarpe**: décolleté nere con tacco.
- Sopracciglia definite, castano medio-scuro, arco alto; occhi chiari **verde-grigi** (scelta V2 del 2026-12-03, approvata come base sperimentale: texture `exports/glb/textures_v12_V2/eyes_d_x128_ritocco.png`, iride ×1,28 virata verde-grigio e ritoccata V ×0,80 / S +0,05, nei file REALTIME v78+; storico: `Iris_13` azzurro-grigi del 2026-11-23, prima ancora `Iris_09` grigio-verdi).
- Stile contemporaneo; possibili elementi futuristici e dettagli arancioni in outfit futuri.
- Palette del brand: **ciano, magenta, oro**.
- Aspetto coerente tra scene, animazioni e dispositivi.

**Non cambiare il design di Lyra di tua iniziativa.** Riferimenti: `references/lyra1/` (vecchio modello) e `references/moodboard/` (immagini che fornirò). Se un riferimento manca, chiedilo prima di intervenire sul personaggio.

---

## 3. Architettura dei progetti

| Progetto | Stack / ruolo | Cosa serve da Lyra |
|---|---|---|
| **Lyra Hub** | React + React Three Fiber + Three.js + Vite | Avatar integrabile in scene WebXR, percorsi formativi, interazioni, quiz |
| **XR Reset** | Ecosistema formativo WebXR | Lyra come guida digitale |
| **Lyra Intelligence Studio** | AI, voce, video/avatar | Avatar AI 3D che riceve input, parla e risponde con animazioni real-time |

⚠️ Non dare per scontato che esista già un collegamento funzionante tra questi progetti: **verifica ogni componente prima di dichiararlo operativo.**

---

## 4. Ambiente verificato (2026-11-22)

| Componente | Stato |
|---|---|
| Blender | **5.3.0**, Python 3.13 ✅ |
| DAZ Importer (Diffeomorphic, `import_daz`) | **5.3.0**, abilitato, 174 operatori registrati ✅. Import reale di un G9 su Blender 5.3: ❓ da testare (L2) |
| Esportatore glTF | `io_scene_gltf2` 5.3.43 ✅ |
| Rigify | 0.6.10 ✅ |
| DAZ Studio | **DAZ Studio 6**, con Face Transfer 1 e 2 ✅ |
| Script DAZ → Blender | `My DAZ 3D Library\Scripts\Diffeomorphic\export_to_blender.dsa` ✅ |
| Personaggio base | `People\Genesis 9\Characters\Kat for Genesis 9.duf` ✅ |
| Morph Genesis 9 | FACS 755 · FACS Plus 107 · FACS Details 55 · Correctives 116 · Flexions 55 · Head Asymmetry 114 · Proportion 72 ✅ |
| Visemi dedicati | Nessun file trovato. 💡 Si costruiscono dalle FACS; da verificare cosa produce `daz.import_visemes` su G9 |
| Impostazioni DAZ Importer | `Documents\DAZ Importer\import_daz_settings.json` (scale 0.01, `skinMethod: IRAY`, `useHighDef: false`). **Da non modificare senza approvazione** |
| Blender MCP | Funzionante. `get_addon_status` restituisce un errore (`No module named 'blender_mcp.config'`). **Non toccare la configurazione MCP** |
| Disco C: | ~355 GB liberi ✅ |
| Versionamento | **Repository Git dal 2026-12-12**, remote **pubblico** dal 2026-12-18: `github.com/the-spatial-wave/lyra2.0-3d-digital-actor` (branch `main`; .blend/video e GLB storici esclusi, versionati solo i GLB del sito). **Sito Vercel** `lyra2-3d-digital-actor.vercel.app` (deploy automatico a ogni push su `main`): vedi `docs/GIT_E_BACKUP.md`. ⚠️ Ogni push è pubblico |

**Hardware e stabilità** (dalla guida Notion del 19–20/11, ✅ documentato): GPU **NVIDIA GTX 1650 Max-Q**, CPU i5-11400H, **8 GB di RAM**.
- Crash già osservati con **Vulkan** e con il **viewport EEVEE** (Material Preview) su capelli pesanti.
- Configurazione affidabile: backend **OpenGL**, anteprima **Cycles GPU (CUDA)**, 64 campioni viewport + denoising, vista **Rendered**.
- Export DAZ ad alta densità di capelli: crash. Ridurre la densità prima di esportare.

---

## 4b. Asset già realizzati (da riusare, NON rifare)

| Asset | Percorso | Stato |
|---|---|---|
| **Capelli MASTER `Lyra_Capelli_RosaPerla`** | `C:\Users\utente\Documents\Lyra_Assets\Lyra_Capelli_RosaPerla.blend` | ✅ **Confermati dall'utente come capelli MASTER ufficiali di Lyra 2.0 (2026-11-22).** Verificato: 1 oggetto Hair Curves, 39.899 fili, materiale `Lyra_Rosa_PunteBionde`, indipendente, posizionato sulla testa di **Kat** (da riadattare a Lyra 2.0) |
| Progetto di lavorazione capelli | `…\Lyra_Assets\Lyra_Capelli_BrandyRose_Test.blend` | Kat + luci di prova + base scala 1,066 |
| Origine DAZ | dForce AK Curly Long Hair (Art Ken), preset **15 Brandy Rose**, GSM 30, Line Tessellation Sides 2 | Installato via Daz Connect |
| Documentazione | Notion: *Lyra — Guida illustrata: capelli DAZ → asset Blender RosaPerla* + *Appendice — Script* | Letta per intero |
| ⚠️ `…\Lyra_Assets\prova.lyra,inportata.blend` | Contiene asset di **Lyra 1** | Non usare per Lyra 2.0 |

Regole sui capelli:
- **Non ripetere** l'import DAZ dei capelli né Make Hair senza autorizzazione.
- **Non modificare** `Lyra_Capelli_RosaPerla.blend`: si inserisce con **Append** nei file di lavoro.
- **Hair Curves ≠ hair cards.** Le Hair Curves servono al MASTER (Cycles). Per REALTIME/GLB vanno create hair cards derivate (L4).
- Libreria Blender `Lyra_Assets` già registrata con metodo **Append**.
- Dettagli: `reports/lyra2/capelli_RosaPerla_verifica_2026-11-22.md`.

---

## 5. Priorità tecniche

### A. Qualità e identità
Topologia Genesis 9 nativa (quad, nessuna decimazione del volto), proporzioni, materiali, capelli, UV, deformazioni. Identità visiva coerente con i riferimenti.

### B. Real-time
Analizza: triangoli e vertici · draw call · texture e VRAM · rappresentazione dei capelli · scheletro e pesi · shape keys (memoria dei morph target) · geometria nascosta sotto i vestiti · costo delle animazioni.
Ogni ottimizzazione deve **proteggere volto, silhouette e riconoscibilità**.

### C. Sistema facciale e animazione
- **Shape keys ARKit-52** per le espressioni, ricavate dalle FACS di Genesis 9.
- **15 visemi Oculus** per il lip-sync: `sil PP FF TH DD kk CH SS nn RR aa E I O U`.
- **Ossa** per occhi (sguardo), mascella e testa/collo; idle e respirazione via animazione.
- I nomi delle shape keys sono un'**interfaccia stabile** verso l'app e l'AI: non si rinominano senza aggiornare `docs/`.

### D. Esportazione
GLB/glTF 2.0. Un export è riuscito solo se **reimportato e validato**: glTF Validator senza errori, skin e morph presenti, animazioni riprodotte in un viewer Three.js.

### E. Due versioni

| | **MASTER** | **REALTIME** |
|---|---|---|
| Scopo | Fonte di verità, render e video | Lyra Hub, XR Reset, Quest 3 |
| Mesh | G9 + subdivision (eventuale HD) | G9 base senza subdivision; riduzione solo su corpo e mani, mai sul volto |
| Scheletro | G9 completo + Rigify/MHX di controllo | **Un solo scheletro**, solo ossa deform, nessun vincolo o driver |
| Volto | Tutte le FACS + JCM con driver | ARKit-52 + 15 visemi "cotti", senza driver |
| Materiali | Principled/SSS, 4K | PBR glTF, atlante 2K (volto) / 1K, KTX2 |
| Budget indicativo 💡 | — | ≈ 30–60k triangoli · ≤ 6–8 draw call · ≤ 4 influenze per vertice · texture < ~60 MB in VRAM |

Le prestazioni si misurano **sul dispositivo**: il PC non vale per il Quest 3.

---

## 6. Regole operative obbligatorie

### Protezione dei dati
1. **Mai modificare, salvare sopra o spostare il vecchio modello** (`Desktop\rig 1.blen--kkkk.blend`). Va solo letto, oppure salvato come copia (`copy=True`).
2. Non sovrascrivere i file di lavoro: salva **nuove versioni numerate** e crea **checkpoint** prima degli interventi rischiosi.
3. **Non modificare le configurazioni MCP** (server, `.claude.json`, settings, add-on Blender MCP).
4. Non modificare le impostazioni del DAZ Importer né la libreria DAZ senza approvazione.
5. Non spostare né rinominare progetti o cartelle esistenti fuori da questo workspace.

### Modifiche e creazione
6. **Non creare scene, personaggi o export** senza che la milestone corrente sia stata avviata da me.
7. Non applicare modificatori, unire mesh, eliminare shape keys, ossa o morph senza averne verificato le conseguenze **e** senza approvazione.
8. Non installare add-on, plugin o asset esterni e non acquistare contenuti senza chiedere.

### Comunicazione e verifica
9. Prima di ogni intervento significativo spiega **vantaggi, rischi e impatto** su qualità e prestazioni, poi attendi conferma.
10. Dopo ogni fase **verifica il risultato** in Blender e, quando serve, nel runtime WebXR.
11. Non dichiarare compatibili funzioni che non hai testato.
12. Se Blender MCP non supporta qualcosa (ad esempio **DAZ Studio non è pilotabile via MCP**), dichiaralo e proponi un'alternativa: procedura manuale guidata, script `.dsa`, script Python.

---

## 7. Milestone Lyra 2.0

Non si passa alla successiva senza **risultato verificabile + mia approvazione**.

| # | Milestone | Obiettivo | Criterio di uscita |
|---|---|---|---|
| **L0** | **Setup** | Ambiente verificato, struttura del workspace, istruzioni v2 | ✅ Completata il 2026-11-22 (in attesa di approvazione) |
| **L1** | **Character design in DAZ** | Kat G9 → Lyra 2.0: volto, corpo, pelle, occhi, capelli, outfit | Render di confronto con i riferimenti in `reports/lyra2/`; **approvazione dell'identità** |
| **L2** | **DAZ → Blender MASTER** | Export con `export_to_blender.dsa`, Easy Import con FACS, visemi e JCM | `lyra2_MASTER_v01.blend`: un solo scheletro G9, morph funzionanti, nessun errore bloccante |
| **L3** | **Sistema facciale** | ARKit-52 + 15 visemi, occhi, mascella, blink; specifica in `docs/` | Test di posa per ogni shape key; tabella dei nomi approvata |
| **L4** | **REALTIME** | Derivazione ottimizzata: un solo scheletro, ≤ 4 influenze, atlante, capelli con alpha clip | `lyra2_REALTIME_v01.blend` entro il budget, con metriche prima/dopo |
| **L5** | **Export GLB** | GLB desktop + Quest 3 (KTX2 / meshopt) | glTF Validator OK; reimport OK; morph e clip verificati in Three.js |
| **L6** | **WebXR** | Test in R3F (Lyra Hub) e nel browser del Quest 3 | FPS, memoria e tempo di caricamento misurati sul visore |
| **L7** | **AI real-time** | Interfaccia di controllo: audio → visemi, stato → espressioni, sguardo, idle, gesti | Specifica API + prototipo funzionante verificato |

**Nota su L1**: DAZ Studio non è controllabile da Blender MCP. Il lavoro in DAZ è **manuale e guidato**: io preparo procedure passo-passo, checklist e preset; tu esegui in DAZ; io verifico i risultati quando arrivano in Blender o tramite i tuoi render e screenshot.

---

## 8. Struttura del workspace

```
LYRA_3D_WORKSPACE/
├── CLAUDE.md                     ← questo file (istruzioni v2)
├── archive/
│   └── lyra1_2026-11-22/         ← CLAUDE_v1.md + report M0/R0 (sola lettura)
├── references/
│   ├── lyra1/                    ← riferimento Lyra 1: SOURCE.md (hash), renders/, textures/, assets/
│   └── moodboard/                ← immagini di riferimento per Lyra 2.0
├── daz/
│   ├── scenes/                   ← scene .duf di Lyra 2.0
│   ├── presets/                  ← preset personaggio, materiali, pose
│   └── exports/                  ← export DAZ → Blender (.duf + .dbz)
├── blender/
│   ├── master/                   ← lyra2_MASTER_vNN.blend
│   ├── realtime/                 ← lyra2_REALTIME_vNN.blend (+ dati .npz dei capelli)
│   ├── checkpoints/              ← salvataggi prima di interventi rischiosi
│   └── textures/
├── exports/glb/
│   ├── desktop/
│   ├── quest3/
│   ├── anim/                     ← clip di animazione (idle Mixamo)
│   └── textures_*/               ← texture sorgente usate dagli script dei capelli
├── web/lyra-slice/               ← viewer Three.js / R3F (index.html ufficiale, test-v33.html prova)
│   └── public/                   ← solo i GLB in uso (v32, v33, idle) + audio L7 in public/l7a/
├── tools/                        ← TTS locali L7: venv_tts (Python), tts_models (Piper, Kokoro)
├── docs/                         ← specifiche, piani, handoff; docs/scripts/ = script Python/PowerShell
└── reports/
    └── lyra2/                    ← report delle milestone L1–L7
```
Organizzazione dei workspace e delle conversazioni: `docs/WORKSPACE_ORGANIZATION.md`.

### Convenzioni di nome
- Blender: `lyra2_<MASTER|REALTIME>_v<NN>[_nota].blend`, ad es. `lyra2_MASTER_v03_facs.blend`
- DAZ: `lyra2_<descrizione>_v<NN>.duf`, ad es. `lyra2_character_v01.duf`
- GLB: `lyra2_<desktop|quest3>_v<NN>.glb`
- Report: `L<n>_<argomento>_<AAAA-MM-GG>.md`

---

## 9. Note tecniche per Blender MCP

- All'inizio di una sessione: `get_scene_info` (`get_addon_status` oggi è in errore). Se il file aperto è il vecchio modello, lavora **in sola lettura**.
- Usa `look` per vedere i risultati, con `max_size` basso nei controlli rapidi.
- Nei nodi shader cerca per **tipo**, non per nome: l'interfaccia di Blender è in italiano.
- Non scrivere a mano gli identificatori enum: leggili da `bl_rna`.
- I colori dei materiali vanno negli input dei nodi shader, non in `material.diffuse_color`.
- Per i salvataggi usa `bpy.ops.wm.save_as_mainfile(filepath=..., copy=True)` verso le cartelle del workspace, mai sul file sorgente.

---

## 10. Stato attuale

> Aggiornato il 2026-12-18 (sera). **Punto di ripartenza: `docs/PROMPT_RIPARTENZA_LYRA_PRODUZIONE_2026-12-18.md` → `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md`** (superati i prompt Gesture del 17/12, del 12/12 e quello del 05/12) (blocco "Ripartenza dal 05/12"; i prompt del 03/12 sono superati). Stato completo: `reports/lyra2/LYRA_2.0_REPORT_CONSOLIDATO_2026-12-03.md` (§L = 4–5 dicembre). Archivio visivo: `reports/lyra2/making_of/INDICE.md` + Notion "Making of Lyra 2.0".
>
> **Decisioni 05/12**: priorità = Lyra **attrice funzionante** (produzione di scene). Expression Editor, Hair Editor e libreria dei gesti (`public/scene/gesti.json`) sono **strumenti di produzione permanenti**; raffinamenti artistici progressivi durante le riprese. L'utente non è ancora pienamente soddisfatta dell'estetica: è una **riflessione, non una richiesta** di modificare il modello. XR Scene Generator e Lyra Intelligence Studio **separati**, nessuna integrazione. v35 non consolidata.
>
> **Decisione 03/12**: C2 (cervello conversazionale) **sospesa**. Priorità: completare Lyra come **attrice digitale** che interpreta script (voce, labbra, emozioni, sguardo, testa, gesti, corpo). **Lyra Intelligence Studio = regista, Lyra 2.0 = attrice**; integrazione solo ad avatar completato, senza costruire qui Video Studio o Scene Planner.

- Il lavoro è arrivato a L7 (voce): modello, REALTIME, GLB e viewer `web/lyra-slice` provati sul Quest 3. Lo stato di approvazione di ogni milestone è nell'handoff.
- File ufficiali: MASTER `lyra2_MASTER_v11_pelle.blend` · REALTIME `lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` · GLB **v32** (v33 con 181 ossa sperimentale). MASTER v12–v13 sono file di render.
- Pose A1/A2/A3 e idle approvate sul Quest; non modificarle senza richiesta.
- **L7 voce**: L7-A approvato (voce Sara/Kokoro locale, bocca "Mista") solo nella pagina di prova; dettagli in `docs/L7_piano_voce_visemi_2026-11-25.md` §12.
- **L7.5** espressioni, vita nel parlato e Human Realism (blink, volto, Video 1 — Distanza, bocca emotiva): approvati come varianti sperimentali, solo nella pagina di prova.
- **L7 conversazione**: C0 Sara da testo libero (in valutazione), C1 ascolto Whisper (approvata per l'uso immersivo; bug aperto dopo l'uscita dalla VR), C2 sospesa.
- **L8 Performance 01** (video 5, GLB v33, solo pagina di prova):
  - P01-0 pose fatte (R22, B3_a);
  - P01-1 volto su comando fatto, con sorrisi raffinati D/E/riposo scelti provvisoriamente il 03/12;
  - P01-2 sospeso → **05/12 SCENA 01**: lettore a tracce `src/l8-scene-player.js` + `public/scene/scena01.json` + camera 9:16 (solo PC), passi 0–2 fatti; video Quest 29 analizzato; **passo 3 P01-2 Natural Motion fatto sul PC** (`public/scene/gesti.json` riutilizzabile + `scena01_natural.json`, A/B con l'originale intatta), in attesa di giudizio e prova sul Quest (report `L8_SCENA01_lettore_2026-12-05.md`) → **SCENA 01 Natural Motion approvata e chiusa (05/12)**;
  - **SCENA 02 «Lyra si presenta» — provino 1 APPROVATO (05/12)**: prima performance parlata (voce Sara per battute, bocca Mista, vita Sobria, sguardo/testa diretti, camera 9:16, sorriso accennato a voce finita), `public/scene/scena02.json` (13,9 s) + `public/l7a/scene/scena02.*`; traccia `parlato` nel lettore; provata su PC e Quest (FPS 63–70), anche con v33 (pulsanti "Scena 02 · v33/v34", `?scene_glb=v33`). Report `L8_SCENA02_provino1_2026-12-05.md`.

- **18/12 notte — P1 scheda di produzione (minima)**: compilatore `src/l8-scheda.js` (scheda + timeline di Sara + `public/scene/gesti_moduli_v36b.json` → scena a tracce), regole calibrate sulla R2 v6 (mano in posa 0,08 s dopo l'attacco della parola, rilascio 0,14 s prima della fine); la scheda `r2_presento` ricompila la **R2 v6 identica** (`r2_presento_scheda_v1.json`); riquadro «📝 Scheda (prova P1)» nel pannello del PC (`/__scheda`, riprese `<id>_scheda_v<N>` mai sovrascritte, si riaprono dopo il riavvio); voce delle schede con `docs/scripts/L8_SP_sara_scheda.py`. ❓ Voce di «Oggi ti propongo una prova» da generare sul PC, prova nel viewer e sul Quest. P2 tabella completa e P3 archivio rimandati. Report `L8_scheda_P1_2026-12-18.md`.
- **18/12 sera — sito pubblico e pannello**: repository pubblico + sito Vercel (home = v36); camera senza inquadrature dal basso; pannello responsive (barra laterale su desktop, sotto Lyra sul cellulare), Expression/Hair Editor sul cellulare; archivio online limitato ai GLB pubblicati; **Espressioni, Pose e Gesti a tendina** aggiornati con la regia B (Presenza B, preset `LYRA_v36b_*`, cinque gesti dal catalogo con saccadi; VR: gesti nella scheda Pose, Quest ❓). Report `L8_sito_pubblico_pannello_2026-12-18.md`. **In attesa di scelta**: scheda di produzione legata alle parole (P1 Compila, P2 regolazioni) o archivio in pagina a parte (P3): `docs/L8_SCHEDA_PRODUZIONE_proposta_2026-12-18.md`.
- **18/12 — FPS sul Quest misurati** con «▶ Test scene» (Debug VR): R2 v6 66,5 FPS, catalogo B saccadi 74,1 FPS (p95 18 / 16 ms), nessun peggioramento rispetto al 04–05/12; 72 FPS costanti non raggiunti; report `L8_FPS_Quest_scene_2026-12-18.md`.
- **18/12 — Sguardi rapidi (saccadi 0,08 s, `ease` uscita) APPROVATI sul Quest = regola per gli spostamenti di sguardo**: R2 di riferimento **v6** `scena02_r2_sig_presento_v6.json` (= v5 + saccadi), catalogo `gesti_v36b_regia_catalogo_saccadi.json`; pulsanti 🎬 PC e VR su queste; report `L8_sguardo_saccadi_2026-12-18.md`.
- **18/12 — R2 «Mi presento» v5 su Presenza B APPROVATA sul Quest**: `scena02_r2_sig_presento_v5.json` (copia della v4 con `G36b_presenza` + `v36b_presento`, stessi tempi sulla voce di Sara) = R2 di riferimento; pulsanti 🎬 PC e pannello VR su v5 (v4 con `?scene=`); report `L8_R2_v5_presenza_B_2026-12-18.md`.
- **17/12 sera — pulsanti 🎬 e lettore**: i pulsanti 🎬 (PC) e la scheda Scene del pannello VR aprono il catalogo della regia B e la R2 v4; **interpolazione testa/occhi del lettore corretta, APPROVATA dopo la prova A/B sul Quest e predefinita** (vecchio comportamento solo con `?interp=1`); report `L8_lettore_interp_pulsanti_2026-12-17.md`.
- **17/12 — Regia B APPROVATA (PC + Quest dall'utente)**: Presenza B `G36b_presenza` + varianti `v36b_*` con sguardo/testa/volto coordinati, catalogo `gesti_v36b_regia_catalogo.json`, R2 di prova v4 `scena02_r2_sig_presento_v4.json` (sguardo caldo, cenno su «Ly», misurata con Sara), preset `LYRA_v36b_*`; difetto preesistente di interpolazione testa/occhi nel lettore (non corretto); approvata sul Quest il 17/12 (FPS non riferiti); report `L8_GESTURE_v36b_regia_2026-12-17.md`.
- **17/12 — Ci penso v2 + R2 su «Lyra» (PC)**: `G36_pensa2`/`v36_pensa2` (avambraccio e mano davanti alle ciocche, indice ~1,5 cm dal mento), `gesti_v36_catalogo_v2.json`, clip `gesti_v36_pensa2_clip.json`; R2 `scena02_r2_sig_presento_v2.json` (mano al petto sull'attacco di «Ly» 2,83 s, rilascio a parola finita); R2 v3 `scena02_r2_sig_presento_v3.json` (`G36_presento2`: avambraccio e mano davanti alle ciocche anche in tenuta, stessi tempi); catalogo v3 `gesti_v36_catalogo_v3.json` (Mi presento v2 + Ci penso v2) e pulsanti 🎬 puntati su catalogo v3 / R2 v3; Quest ❓; report §6 di `L8_GESTURE_v36_sei_pose_2026-12-14.md`.
- **14/12 — Gesture Library v36 (PC)**: sei pose della scheda (`references/moodboard/pose/Lyra_v36_Scheda_pose_e_regia.pdf`) in `gesti.json` (`G36_*`/`v36_*`, Presenza = R22), catalogo `gesti_v36_catalogo.json`, prova R2 «Mi presento» `scena02_r2_sig_presento.json`; «per adesso va bene» (provvisorio), Quest non riferito, Ci penso con braccio dietro le ciocche da decidere; esportatore video corretto (sincronia audio); report `reports/lyra2/L8_GESTURE_v36_sei_pose_2026-12-14.md`.
- **12/12 notte — pulizia VR**: `test-v33.html` senza parametri = configurazione delle riprese v36 (V4.1, V5.2, `v1_ok_rifinito`, VR); pannello VR Scene/Espressioni/Pose + Debug chiuso; archivio richiudibile sul PC; report `reports/lyra2/L8_pulizia_VR_v36_2026-12-12.md`.
- **12/12 (sera): l'utente prosegue con il GLB v36** (`exports/glb/quest3/lyra2_quest3_v36_L8_signature.glb`, da `lyra2_REALTIME_v84_signature_smile.blend` = v83 + morph additivo `LYRA_Signature_Smile_Corrective`; a riposo identico alla v35). Repertorio: **`LYRA_Signature_Smile_70`** (preset E + correttivo 0,70) = finale di SCENA 02 R2 Signature (`scena02_r2_sig.json`); **`LYRA_Signature_Smirk`** = Smirk del provino 1 della v35 (asimmetrico sx, k 0,75), solo in `scena02_smirk_prova.json`. Tabella di regia v36: `docs/L8_TABELLA_REGIA_v36_2026-12-12.md` (scena `regia_catalogo_v36.json`; chiave `espressione` E0–E7 nel lettore). Pagina di prova: pannello VR a schede, "↔ Lyra vicina" in VR, pulsante **⏺ Esporta video** (solo PC, `src/l8-video-export.js`). Report: `L8_S2_signature_smile_v36_2026-12-12.md`, `L8_signature_expressions_2026-12-12.md`.
- **12/12: GLB v35 APPROVATO come nuova base sperimentale** (06/12, da `lyra2_REALTIME_v83_v35_da_v78.blend`): volto v78 (soft heart + occhi V2 + sopracciglia −2 mm) + pelle V4 + denti V3, **labbra di v78** (niente `LYRA_V3_labbra` né `LYRA_V3_sorriso_angoli`). `exports/glb/quest3/lyra2_quest3_v35_L8_v78.glb` (anche in `public/`), pulsante v35 nella pagina di prova (`?glb=v35`, "Scena 02 · v35"). Configurazione di lavoro: **v35** + V5.2 + `v1_ok_rifinito` + V4.1; **SCENA 02 recitata dalla v35** (`modello: v35`, 12/12; SCENA 01 resta su v34). **Provata e approvata sul Quest dall'utente il 12/12** (FPS non misurati). Report `L8_V35_volto_v78_pelle_V4_2026-12-06.md`.
- **Raffinamento artistico del volto (03/12, Fable)**: V1 C soft heart ✅ · V2 sguardo ✅ · V3 labbra geometria ✅ (intensità 1, correttivo 0,65 da validare) · V4 pelle+labbra ✅ provvisorio (non aumentare la saturazione). Ultima copia sperimentale **`lyra2_REALTIME_v80_pelle.blend`** + texture `exports/glb/textures_v14_V4/`. Nessun GLB v34, nessuna promozione. **V4.1 luce approvata il 04/12** come riferimento estetico → **`lyra2_REALTIME_v81_luce.blend` = base sperimentale corrente** (report L8_V4.1); **GLB v34 sperimentale esportato e validato il 04/12** (`exports/glb/quest3/lyra2_quest3_v34_L8_volto.glb`, da `lyra2_REALTIME_v82_export_v34.blend`; report L8_V34), approvato come asset sperimentale; **pagina di prova v33/v34 + luce V4.1 Realism pronta il 04/12** (solo `test-v33.html`) + **ciclo automatico di validazione dinamica v34 (9 fasi, FPS/draw call/triangoli) verificato sul PC e sul Quest il 04/12** (v34 ≈ v33 ≈ 67 FPS; report L8_V34 §7.1) + diagnosi FPS sul Quest: v34 = v33, luce V4.1 +2,3 ms, sorrisi D/E +6 ms per i morph attivi (§8.1); **04/12: sorrisi D/E non approvati esteticamente → nuova priorità L8 Expression Editor** (proposta `docs/L8_EXPRESSION_EDITOR_proposta_2026-12-04.md`); **EE-1 fatto il 04/12** (`?editor=1`, preset in `reports/lyra2/expr_presets/`, report L8_V34 §9), approvato; EE-2/EE-3 e morph compositi sospesi; **V5 Natural Hair ripresa** (proposta `docs/L8_V5_natural_hair_proposta_2026-12-04.md`, opzione A): V5-1 mappe + V5-2 A/B nella pagina di prova (`?hair=v5`) fatti il 04/12 + **variante V5.1** (`?hair=v51`, V5 conservata) fatta il 04/12, report `L8_V5_natural_hair_2026-12-04.md` §4, materiali soddisfacenti per ora; **HE-1 + HE-2 Hair Editor fatti il 04/12** (HE-2: ciocche singole, togli/duplica) (`?hair_ed=1`, preset `reports/lyra2/hair_presets/`, report `L8_HE1_hair_editor_2026-12-04.md`); **rifinitura v1_ok (04/12)**: texture **V5.2** (`?hair=v52`) + opzione "luce uniforme" nell'editor + preset `v1_ok_rifinito` (v1_ok intatto), in attesa di giudizio, ripartenza da `docs/PROMPT_RIPARTENZA_LYRA_SONNET_2026-12-03.md` (superato: dal 05/12 vale `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`). Dettagli e scostamenti: handoff + report L8_V*.
- Storico delle istruzioni v1 e dei vecchi handoff in `archive/`.
