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
- **Capelli**: lunghi, mossi, riga centrale, **corallo-pesca con schiarimento caldo solo sulle punte**. Rampa approvata il 2026-11-23 (video 4–5), dalla radice alla punta: `EE8C70` (0) → `F09C86` (0,60) → `F2B596` (0,85) → `F3D0AE` (0,97) → dissolvenza; applicata alla copia del materiale nei file di lavoro (MASTER v10+; la v08–v09 usava `F08A6C` → `F2D8B9`). L'asset MASTER (§4b) conserva la rampa originale `CE8492` → `F2D8B9` (Reflection RoughnessU 0,27). Nel realtime, dal 2026-12-21 il tono è **V5.3** (mappe V5.2 × `FFC8A4` in lineare, più arancio come nel video 1: scelta «D deciso», pieno su radici e lunghezze e attenuato verso le punte, che restano chiare come nella V5.2; la V5.2 resta in archivio). **Lunghezza: resta com’è** (decisione del 2026-12-21, niente allungamento).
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

> Aggiornato il 2026-12-20. **Ripartenza: `docs/PROMPT_RIPARTENZA_LYRA_SALA_2026-12-20.md`** (prompt leggero: leggere solo i file che indica). Storico completo di questa sezione: `docs/STORICO_STATO_CLAUDE_MD.md`; handoff: `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md` (aprirli solo se servono).

- **Decisioni ferme**: Lyra 2.0 = **attrice digitale** (Lyra Intelligence Studio = regista, progetti separati, nessuna integrazione per ora); C2 sospesa; Expression/Hair Editor e libreria dei gesti = strumenti di produzione permanenti; l'estetica è una riflessione, non una richiesta di rifare il modello.
- **File ufficiali** (dal 20/12): **GLB finale v36** `lyra2_quest3_v36_L8_signature.glb` (+ desktop) · REALTIME di origine `lyra2_REALTIME_v84_signature_smile.blend` · MASTER `lyra2_MASTER_v11_pelle.blend` solo per i render (senza il volto dal 03/12 in poi); **configurazione di ripresa** = GLB v36 + luce V4.1 + capelli V5.2 + `v1_ok_rifinito` (pagina `web/lyra-slice/test-v33.html`). Scheda: `docs/LYRA2_GLB_FINALE_v36.md`. Il v32 (e il REALTIME v75) restano come archivio.
- **Approvati sul Quest**: pose A1/A2/A3 + idle, voce Sara + bocca Mista, regia B (Presenza B + 5 gesti `v36b_*`), R2 «Mi presento» v6 (`scena02_r2_sig_presento_v6.json`), saccadi 0,08 s come regola dello sguardo. FPS Quest: R2 v6 66,5 · catalogo B 74,1.
- **18/12**: repository pubblico + sito Vercel (home v36); pannello responsive con Espressioni/Pose/Gesti a tendina; **scheda di produzione P1** provata sul PC nel branch `codex/lyra-p1-prova` (non unito a `main`, niente push).
- **19/12**: Sala di ripresa (checkpoint `9f2face`) + **traccia Volto modificabile** (chiavi di microespressione, lip-sync prioritario, «💾 Salva come nuova ripresa»), ripresa `scena02_r2_sig_presento_v7` (sopracciglio su «prova»), export 9:16 esatto; commit locale `a2d690b`, stesso branch, niente push. Report `reports/lyra2/L8_volto_microespressioni_2026-12-19.md`.
- **19/12 sera**: flusso di produzione completo sul PC: chiavi del volto dentro la scheda (restano con i ritocchi dei gesti, avviso se cambia la voce), scena da copione nuovo `visita_studio_scheda_v3`, export **720×1280** con orologio in tempo reale (1080 troppo lento su questo PC). Report `reports/lyra2/L8_produzione_completa_2026-12-19.md`. Niente push.
- **19/12 notte**: ripresa `visita_studio_scheda_v4` (camera larga sui gesti, primo piano nel finale) + selettore **Formato** sotto il monitor (16:9 1280×720 · 1:1 960×960 · 9:16 720×1280 predefinito); l'export segue il formato e lo scrive nel nome. Camera dell'operatore per formato: zoom a carrellata 0,3×–4× che si ferma prima di entrare in Lyra, orbita 360° e altezza −30°…+70° (cursori, rotellina e trascinamento sul monitor), ricordata sul PC e scritta nel nome dell'MP4. Commit locale `2524e78` e successivi, in attesa di approvazione. Report `reports/lyra2/L8_visita_studio_v4_formati_2026-12-19.md`.
- **20/12**: Sala di ripresa a griglia: monitor a sinistra, schede Produzione / Volto / Repertorio a destra (linguette fisse, contenuto che scorre, stato conservato), timeline fissa a tutta larghezza; clic su una chiave → Volto, su un gesto → Produzione con la battuta; la prova ricompilata resta allo stesso punto. Report `reports/lyra2/L8_sala_ripresa_griglia_2026-12-20.md`. Commit locali, niente push.
- **20/12 (2)**: **GLB animato e parlato** della ripresa aperta («📦 Esporta GLB» in Produzione): copia del v36 + animazione cotta a 30 fps (corpo, sguardo verso uno spettatore fermo, volto, labiale), capelli come nella Sala, voce in un WAV accanto; file in `exports/glb/anim/`. Prova v4 → `lyra2_v36_visita_studio_scheda_v4_anim_v02.glb` (validator 0 errori, reimport OK). Uso: `docs/L8_GLB_ANIMATO_uso.md`; report `reports/lyra2/L8_glb_animato_2026-12-20.md`. Quest ❓.
- **20/12 (3)**: Sala riordinata. Doppioni tolti: le scene stanno nel Repertorio (+ Catalogo regia), MP4/GLB ed Expression/Hair Editor in Produzione, VR nella barra in alto. In cima a Produzione c'è «+ Nuovo copione» (dettatura + ascolto con Sara; voce e scheda: prossima fase). L'Archivio ha tre sezioni: Versioni e provini · Laboratorio Live (Prova con Sara, Dettatura, La mia voce in diretta recuperata dal viewer v32) · Diagnostica. Conversazione AI (C2): solo proposta, sospesa. Report `reports/lyra2/L8_sala_riordino_live_2026-12-20.md`.
- **20/12 (4)**: **Copione da una registrazione** in «+ Nuovo copione»: Carica audio → «Trascrivi e rileva pause» (C1 con tempi delle parole; pause misurate sul volume) → battute modificabili con «Pausa 0,90 s» e parole con i tempi → «Apri in Produzione» (voce `importati:<nome>`, bocca Mista, fonemi stimati dal testo; gesti agganciati in Produzione). Precisione sulla prova: attacco parole mediana 32 ms, chiusure P/B/M 19 ms. Registrazioni e testi fuori da Git. Report `reports/lyra2/L8_copione_da_registrazione_2026-12-20.md`.
- **20/12 (5)**: copione da registrazione fino a **10 minuti** (pezzi ≤ 28 s tagliati nelle pause, «Trascrivi questo tratto», didascalie inventate tolte), provato dall'utente con un MP3 di 145 s; clic su una parola della timeline → battuta evidenziata in Produzione; Sala sul telefono con schede e parole che scorrono nel loro riquadro. Anteprima della versione pubblica verificata (build pulita, nessuna registrazione dell'utente); pubblicazione (merge in `main` + push) solo con il via dell'utente.
- **20/12 (6)**: gesti **v36c** dalla scheda dell'utente **approvati sul PC** (Custodisci lo spazio B, Apri il passaggio B, Tre fasi; le A solo come confronto nel catalogo `gesti_v36c_catalogo_v2`), selezionabili in Repertorio → Gesti e in Produzione; pannello VR invariato, Quest ❓. Poi **«💡 Proponi gesti»** in Produzione: propone un gesto per le battute senza gesto dalle parole del copione (lessico e regole in `public/scene/proponi_gesti_regole.json`), come modifiche non salvate. Report `reports/lyra2/L8_GESTURE_v36c_tre_gesti_2026-12-20.md` e `L8_proposta_gesti_2026-12-20.md`. Commit locali, niente push.
- **20/12 (7)**: **prova sul Quest per la chiusura superata** (pagina `web/lyra-slice/quest.html`, scheda `docs/L8_PROVA_QUEST_2026-12-20.md`): gesti v36c approvati anche sul Quest (72,6 FPS, come la regia B 72,3 nella stessa sessione); **GLB animato e parlato funzionante in una scena XR separata** (`glb-anim-xr.html`, three.js puro: 70–80 FPS, minimi > 60), con uscita dalla VR aggiunta dopo la prova; Sala sul telefono ok. Chiavi del Volto su una registrazione importata ✅ sul PC. **GLB finale = v36** (promosso dall'utente il 20/12, `docs/LYRA2_GLB_FINALE_v36.md`). Restano: budget del realtime, pubblicazione.
