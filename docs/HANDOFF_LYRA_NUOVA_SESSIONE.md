# Lyra 2.0 — Handoff per una nuova sessione (aggiornato il 2026-12-05)

> ## ▶ AGGIORNAMENTO 18/12 — sito pubblico, pannello e menu a tendina
> **Ripartenza: `docs/PROMPT_RIPARTENZA_LYRA_PRODUZIONE_2026-12-18.md`** (supera il prompt Gesture del 17/12). Regia B, R2 v6 e saccadi approvate sul Quest; FPS misurati. Repository **pubblico** `github.com/the-spatial-wave/lyra2.0-3d-digital-actor` + sito **https://lyra2-3d-digital-actor.vercel.app** (home v36, deploy a ogni push). Camera senza inquadrature dal basso, pannello responsive (desktop/cellulare), editor sul cellulare, Espressioni/Pose/Gesti a tendina con la regia B. Report `reports/lyra2/L8_sito_pubblico_pannello_2026-12-18.md`. **In attesa di scelta**: scheda di produzione (P1/P2) o archivio a parte (P3), proposta `docs/L8_SCHEDA_PRODUZIONE_proposta_2026-12-18.md`.

> ## ▶ AGGIORNAMENTO 14/12 — sei pose della scheda realizzate (PC)
> Repertorio v36 in `public/scene/gesti.json` (pose `G36_*`, gesti `v36_*`, solo aggiunte; nuovo parametro `thumbOp` del pollice), catalogo `gesti_v36_catalogo.json`, copia di prova `scena02_r2_sig_presento.json` («Mi presento» su «Lyra» a 2,84 s; R2 Signature originale intatta), pulsanti PC 🎬 Gesti v36 / 🎬 R2 · Mi presento. Tavole e video: report `reports/lyra2/L8_GESTURE_v36_sei_pose_2026-12-14.md`. **Da approvare artisticamente; Quest non provato; pannello VR non toccato.** Sessione chiusa il 14/12 con «per adesso va bene» dell'utente (giudizio provvisorio, nessuna approvazione formale). Corretto anche l'esportatore video (voce ~1,4 s in anticipo nei vecchi MP4). Ripartenza: `docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-12.md` § Aggiornamento 14/12.
>
> ## ▶ RIPARTENZA DAL 12/12 NOTTE — Gesture Library, Fase 1
> Aggiornamento notte: pulizia VR fatta (avvio standard = riprese v36, pannello Scene/Espressioni/Pose + Debug, archivio sul PC) e workspace in Git locale; vedi `reports/lyra2/L8_pulizia_VR_v36_2026-12-12.md` e `docs/GIT_E_BACKUP.md`.
> **Prompt: `docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-12.md`** (supera quello del 05/12): stato v36 + Signature Smile/Smirk/Wink, Wink alla riga 12 del catalogo di regia, ⏺ Esporta video, pannello VR riordinato, brief integrale delle sei pose (LYRA_Presence, Introduce, Offer, Compare, Detail, Think) e catalogo `references/moodboard/pose/Lyra_v36_Scheda_pose_e_regia.pdf` (❓ non ancora letto). Notion §3quinquies.
>
> ## ▶ AGGIORNAMENTO 12/12 — v35 = nuova base sperimentale
> - 06/12: su richiesta dell'utente GLB **v35** = v78 (soft heart, occhi V2, sopracciglia −2 mm) + pelle V4 + denti V3, **labbra di v78**. Validato (0 errori; rispetto a v34 cambiano solo forma/colore labbra e manca il correttivo `LYRA_V3_sorriso_angoli`). Report `reports/lyra2/L8_V35_volto_v78_pelle_V4_2026-12-06.md`.
> - **12/12: v35 APPROVATA** («va bene così, andiamo avanti con la 35»), con soft heart integrato. Configurazione di lavoro: **v35** + V5.2 + `v1_ok_rifinito` + V4.1 → `test-v33.html?glb=v35&light=v41&hair=v52&hair_style=v1_ok_rifinito`. **12/12: `scena02.json` → `modello: v35`** (backup in `web/lyra-slice/backup/`); SCENA 01/01 Natural restano su v34 (chiuse); le nuove scene partono da `modello: v35`. **12/12: v35 provata e approvata sul Quest** dall'utente (SCENA 02; FPS non misurati). Da fare: Notion; variante `v35b` (senza soft heart, creata da un'altra sessione il 12/12) solo come confronto.
>
> ## ▶ RIPARTENZA DAL 05/12 — produzione delle scene
> **Prompt: `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`** (supera il prompt Sonnet del 03/12). Notion aggiornato al 05/12: https://app.notion.com/p/42bd9cb0aa008107bc4dc3e24195fc84 (§3ter, §10) + sottopagina "Making of Lyra 2.0 — Archivio contenuti social" https://app.notion.com/p/42dd9cb0aa0081ae84c8e28b1f024a7a. Report consolidato: §L "Aggiornamento 4–5 dicembre".
>
> **Decisioni del 05/12 (utente)**
> - "Non sono ancora pienamente soddisfatta dell'aspetto estetico di Lyra 2.0": **riflessione artistica, non richiesta** di modificare di nuovo il modello.
> - Priorità: Lyra **attrice funzionante**. Expression Editor, Hair Editor e libreria dei gesti (`public/scene/gesti.json`) sono **strumenti di produzione permanenti**; i raffinamenti artistici avverranno progressivamente durante le riprese.
> - XR Scene Generator e Lyra Intelligence Studio restano **progetti separati**: nessuna integrazione in questa fase. C2 sospesa. v35 non consolidata.
>
> **Aggiornamento 05/12 (nuova sessione)**: **SCENA 01 Natural Motion APPROVATA artisticamente e CONCLUSA** (utente; nessun confronto o modifica ulteriore, `scena01.json` e `scena01_natural.json` restano come sono). Avviata **SCENA 02 — Lyra si presenta**: proposta di copione e storyboard in `docs/L8_SCENA02_proposta_copione_storyboard_2026-12-05.md`, **in attesa di approvazione**, nulla implementato. **Poi approvata la regia e fatto il provino 1 sul PC** (copione definitivo, voce Sara per battute, traccia `parlato` nel lettore, sguardo/testa diretti): report `reports/lyra2/L8_SCENA02_provino1_2026-12-05.md`, scena `public/scene/scena02.json` (13,9 s), URL `…/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena02`; Provato sul Quest (video 30 VR: voce ok, FPS 63–70; video 31 pagina 2D: regia camera ok); variante v33 (`?scene_glb=v33`, pulsanti VR/PC "🎬 Scena 02 · v33/v34"). **Sessione e provino 1 APPROVATI dall'utente il 05/12 (notte).** Ripartenza: `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`, sezione "Aggiornamento 05/12 notte".
>
> **Stato al 05/12 sera**
> - SCENA 01 originale (`public/scene/scena01.json`, sha1 `54515f3f…`, intatta) provata sul Quest (video `Desktop\VARIEEE\29-com.oculus.vrshell-20261205-165151-0.mp4`, 64–75 FPS).
> - **P01-2 Natural Motion fatto e verificato tecnicamente sul PC**, in attesa del **giudizio estetico** e della **prova sul Quest**: libreria `public/scene/gesti.json` (gesti `mano_al_mento` 1,3 s e `rilascio_mento` 1,1 s; pose `G_*`), variante `public/scene/scena01_natural.json` (`confronto: "scena01"`, `uscita: "precedente"`), pulsante **A/B** (PC barra della scena, VR "A/B Scena 01"). Dettagli e misure: `reports/lyra2/L8_SCENA01_lettore_2026-12-05.md` §Passo 3.
> - Limiti noti: appoggio del gomito destro non ottenibile con B3_a (serve una nuova posa); uscita `precedente` su pagina appena aperta = A-pose (valutare `"A1"` o `"P01_B1_R22"`); mani fuori quadro nel primo piano a 7,42 s.
>
> **File creati/modificati il 05/12** (backup in `web/lyra-slice/backup/*_2026-12-05.*`)
> - Modificati: `web/lyra-slice/src/l8-scene-player.js` (gesti a Bézier, sfasamento, busto, uscita, A/B; backup `l8-scene-player_pre_natural_2026-12-05.js`) · `web/lyra-slice/src/test-v33.jsx` (`buildPose`, `toQuats`, voce VR "A/B Scena 01"; backup `test-v33_pre_natural_2026-12-05.jsx`). File in CRLF: scrivere con `newline='\r\n'`.
> - Creati: `public/scene/gesti.json`, `public/scene/scena01_natural.json`, `reports/lyra2/making_of/` (+ `INDICE.md`), `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`.
> - Invariati: GLB, geometria, materiali, Blender, viewer ufficiale (`index.html`/`App.jsx`), file protetti `alive.js`, `speech-life.js`, `human-face.js`, `lipsync*.js`.
>
> **Avvio** (dev server `lyra-slice` https 5173, `lyra-slice-http` 5174 da `.claude/launch.json`)
> - PC: `https://localhost:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena01_natural` (oppure `scene=scena01`).
> - Quest: `https://192.168.1.19:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena01_natural&vr=1`.
> - Editor: `?editor=1` (Expression Editor) · `?hair_ed=1` (Hair Editor).
> - Preset da conservare: espressioni `reports/lyra2/expr_presets/sorriso__denti_.json`, `sorriso_denti_2.json`; capelli `reports/lyra2/hair_presets/` `piega_1-3`, `piega_dimezzata_1-2`, `v1_ok`, `v1_ok_rifinito`.
>
> ---
> *Storico sotto (03–04/12).*
>
> **Ripartenza dal 03/12 sera** (superata dal blocco sopra): `docs/PROMPT_RIPARTENZA_LYRA_SONNET_2026-12-03.md` (il prompt `PROMPT_RIPARTENZA_2026-12-03.md` del mattino è superato) · stato completo: `reports/lyra2/LYRA_2.0_REPORT_CONSOLIDATO_2026-12-03.md` (inventario, porte, comandi, problemi aperti, roadmap). Il prompt del 28/11 è superato. Notion: https://app.notion.com/p/42bd9cb0aa008107bc4dc3e24195fc84.
>
> **DECISIONE DEL 03/12**: C2 (cervello conversazionale) **SOSPESA**, non eliminata. Priorità: **completare Lyra come attrice digitale** (voce, lip-sync, emozioni, sguardo, testa, gesti, corpo, sincronizzazione) capace di interpretare script. **Lyra Intelligence Studio = regista, Lyra 2.0 = attrice**. Collegamento futuro tramite contratto strutturato, solo ad avatar completato. Non aprire lo Studio, non costruire qui Video Studio o Scene Planner. Roadmap: report consolidato §H.
> **DECISIONE DEL 04/12 — L8 Expression Editor**: i sorrisi D/E (P01) passano le verifiche tecniche ma **NON sono approvati esteticamente** (occhi troppo a mandorla, sorriso troppo orizzontale, troppi denti/gengive, poco naturale). Nuova priorità: **Expression Editor** dentro `test-v33.html` per definire a mano le espressioni sulla v34 (proposta `docs/L8_EXPRESSION_EDITOR_proposta_2026-12-04.md`, in attesa di approvazione). Ricette esistenti, GLB e geometria invariati; morph compositi rinviati a dopo la definizione delle espressioni; **V5 capelli sospesa**.
> **EE-1 FATTO (04/12)**: Expression Editor nella pagina di prova (pulsante "🎛 Expression Editor" o `?editor=1`), modulo `src/l8-expr-editor.js`; preset in `reports/lyra2/expr_presets/` (versioni precedenti in `_storico/`) + bozza automatica nel browser. Dettagli e verifiche: report L8_V34 §9. Prossimo: EE-2 (controlli artistici come offset separati, prove con blink/visemi/Sara), poi EE-3 (preset in VR).
> **DECISIONE DEL 04/12 (sera) — V5 Natural Hair**: EE-1 approvato; l'utente ha personalizzato il sorriso con denti (preset `reports/lyra2/expr_presets/sorriso__denti_.json`, da conservare con l'editor). Le altre espressioni si costruiranno durante le riprese di "Lyra Attrice". **EE-2, EE-3 e morph compositi SOSPESI.** **Ripresa V5 — Natural Hair**: realismo dei capelli via texture, alpha, normali, roughness, variazioni cromatiche e riflessi; geometria, volume, lunghezza, colore e ritocchi manuali invariati. Proposta `docs/L8_V5_natural_hair_proposta_2026-12-04.md` (V5-1 mappe → V5-2 prova in tempo reale nella pagina di prova → V5-3 v83/GLB v35), in attesa di approvazione.
> **V5-1 + V5-2 FATTI (04/12)**: opzione A approvata. Mappe derivate dall'atlante v08d (stesso layout) in `exports/glb/textures_v15_V5/` (colore+alpha 2048, normali 2048, ORM 1024; WebP in `web/lyra-slice/public/v5/`); A/B nella pagina di prova: "Capelli v34 (rif.) / V5 Natural" (PC, VR, `?hair=v5`). Verificato sul PC; mosaico e misure in `reports/lyra2/L8_V5_natural_hair_2026-12-04.md`. **In attesa di approvazione estetica**; niente v83/GLB v35, opzione B non implementata.
> **V5.1 FATTA (04/12)**: variante richiesta dall'utente (fibre più morbide, radici/interno più profondi, punte bionde, bordi più sfrangiati contro lo zig-zag). Stesso script con `V5_VAR=51` → `capelli_v51_*`; selettore v34 / V5 / V5.1 (`?hair=v51`). Verificata tecnicamente sul PC (texture 200, nessun errore). V5 conservata. Report §4 di `L8_V5_natural_hair_2026-12-04.md`. **In attesa del giudizio estetico** nel viewer.
> Leggi questo file, poi `CLAUDE.md`. Non rileggere i report storici se non servono. Lingua: italiano. ✅ verificato · 🧪 sperimentale · ❓ non verificato.
> Report completo della fase: Notion "Lyra 2.0 — Evoluzione WebXR, rig completo e animazioni (27 novembre 2026)" https://app.notion.com/p/425d9cb0aa00812e9c1ad3d8a8ccd84b · copia locale `reports/lyra2/NOTION_L8_evoluzione_webxr_2026-11-27.md`.

> **03/12, dopo il checkpoint**: checkpoint documentale e cambio di direzione **APPROVATI dall'utente**. Servizi Sara (5180) e Whisper (5181) **fermati** (installazioni e configurazioni conservate; si riavviano con i comandi del report consolidato §I.3). Viewer di prova v33 disponibile (dev 5173/5174 attivi). **Prossima milestone: L8 — Performance 01**: riprodurre il comportamento del video di riferimento `5-.mp4` (= `references/moodboard/video/lyra2_ref_video5_turnaround.mp4`, stesso hash `d6bbe2624873e04c`) sul **GLB v33**, sviluppando solo i comportamenti che il video richiede e preservando asset e sistemi approvati. **Pianificazione avviata (03/12)**: analisi e piano in `docs/L8_PERFORMANCE_01_VIDEO_5_ANALISI_E_PIANO.md` (fotogrammi `reports/lyra2/L8_P01_*`). Fatti chiave: il giro è un'orbita della camera; a 7,08 s c'è un avvicinamento, non un taglio; due occhiolini su occhi diversi; rischio principale: braccia lungo i fianchi contro la gonna. Strategia: pose chiave + piccola timeline nella pagina di prova. Primo esperimento proposto: P01-0 pose statiche. **Nulla implementato; attesa delle scelte dell'utente.** Non avviare C2, non correggere ora gli aperti vocali, non aprire Intelligence Studio.

> **03/12 · P01-0 pose statiche FATTO. Scelta dell'utente: apertura `P01_B1_R22`, posa pensosa `P01_B3_a`.**
> **03/12 · P01-1 volto su comando FATTO (PC), in valutazione.**
> - Report `reports/lyra2/L8_P01-1_volto_su_comando_2026-12-03.md`, mosaico `L8_P01_1_volto_mosaico.png`.
> - Modulo `src/l8-p01-face.js`, pannello "L8 P01-1", console `window.__p01f`.
> - **Raffinamento del 03/12** (report §7, mosaico `L8_P01_1_raffinamento_mosaico.png`). Il sorriso artificiale veniva dalle ricette (mouthStretch, mouthLowerDown e jawOpen sono antagonisti), non dal modello. Nuove ricette `d_occhi`, `d_denti` e `d_denti2` più `riposo`, non collegate ai pulsanti. L'unico limite di forma indicato è la curvatura degli angoli (circa 60 % del video). In attesa della scelta dell'utente; Blender solo con approvazione.
> - **Scelta provvisoria dell'utente (03/12)**: B2 = D `d_denti`, B9 = E `d_denti2`, più `riposo`. In più `e_occhi`, cioè E con gli occhi più aperti e le guance invariate. Sono collegate al pannello; le precedenti restano disponibili. E0 ufficiale invariato. Transizioni e blink verificati sulla geometria delle palpebre (report §8).
>   - Limite: lo strato P01-1 scrive con `Math.max` e non può ridurre i morph degli strati precedenti. Le ricette valgono quindi solo con E0 e a voce ferma.
> - **Prossimo esperimento deciso dall'utente**: raffinamento artistico del volto in una **copia Blender separata**, affidato a Fable, per aumentare la somiglianza con la Lyra AI senza compromettere rig, morph e visemi. Non avviato. **P01-2 sospeso.**
> - **Raffinamento artistico del volto (Fable, 03/12) — stato consolidato a fine sessione**
>   - V1 ✅ variante **C "soft heart"** approvata (base sperimentale; A/B conservate a 0, Basis intatto) — v76.
>   - V2 ✅ sguardo approvato: iride ×1,28 con ritocco V ×0,80 / S +0,05 (`eyes_d_x128_ritocco.png`), sopracciglia −2 mm (`LYRA_V2_sopracciglia_2mm`), 18 nuove chiavi follower delle ciglia, trucco V2; **geometria delle palpebre invariata** — v78.
>   - V3 ✅ geometria labbra approvata (`LYRA_V3_labbra`, **intensità 1 come scelta iniziale**; `LYRA_V3_sorriso_angoli` **0,65 in D/E, da validare**); — v79.
>   - V4 ✅ provvisorio: pelle, incarnato e texture labbra in `exports/glb/textures_v14_V4/` (**non aumentare oltre la saturazione della pelle**) — **ultima versione sperimentale `blender/realtime/lyra2_REALTIME_v80_pelle.blend`**.
>   - Nessun GLB v34; nessuna promozione a MASTER v11 / REALTIME v75 / viewer ufficiale; rig, morph, visemi, capelli, viewer intatti.
>   - Scostamenti e limiti dichiarati (dettagli nei report L8_V1C/V2/V3/V4): V3 muove la mucosa nella piega delle commessure (≤ 1,5 mm entro 3 mm), scalino del correttivo 2,78 mm solo al bordo cavità interno; scurimento della rima non fatto; **in v79 su disco le roughness v3 sono taggate sRGB** (corretto solo in v80); chiavi V1–V3 e follower da **cuocere nel GLB** (il viewer azzera i morph sconosciuti); SSS non esportabile in glTF; anteprime a 24 campioni, nessuna prova su Quest.
>   - Verifiche ancora da fare: correttivo 0,65 nelle ricette D/E reali della pagina di prova; chiavi V1–V3 con blink/visemi in movimento (solo pose statiche misurate); resa delle texture V4 in Three.js/Quest (AgX ≠ viewer); conteggio ossa/morph del futuro GLB v34; FPS con le texture V4; luce (V4.1).
>   - **V4.1 luce FATTA (03/12 sera)** → `blender/realtime/lyra2_REALTIME_v81_luce.blend`: collection `V4.1_Luce` (key 30 W a ~45°, fill 10 W 3:1, rim 12 W), world `V4.1_World` = forest.exr a 0,30, AgX Medium High Contrast, esposizione −0,6; luci e world vecchi conservati. Pelle resa S 0,18→0,33, V 0,82→0,75 (nel range del riferimento) solo con la luce. **APPROVATA il 04/12 come riferimento estetico**; v81 = base sperimentale corrente; verificato che v81 differisce da v80 solo per luce/world/look (nessuna modifica a mesh, morph, pesi, rig, posa, materiali). Prossimo: proposta GLB v34 (`docs/L8_GLB_v34_proposta_2026-12-04.md`), in attesa di approvazione. Report `L8_V4.1_luce_confronto_2026-12-03.md`.
>   - **GLB v34 sperimentale ESPORTATO e VALIDATO (04/12)**: `exports/glb/quest3/lyra2_quest3_v34_L8_volto.glb` (8,88 MB) da copia tecnica `lyra2_REALTIME_v82_export_v34.blend` (V1_C, V2 2 mm, V3_labbra integrate nella Basis anche su sopracciglia e card dei capelli; `LYRA_V3_sorriso_angoli` morph a 0; 18 follower ciglia; 181 ossa, posa tacco). Validator 0 errori; topologia/skin/delta = v33; morph 139→158. NON in `public/`, viewer intatto. Normali dei capelli in v82 = "libere" FLOAT_VECTOR (necessario, vedi report). Da decidere: Mouth Cavity usa ancora head_d_cuoio/head_r (+45 MB VRAM). v34 APPROVATO come asset sperimentale (04/12; Mouth Cavity da NON ottimizzare per ora). **Pagina di prova pronta per la prova sul Quest (04/12)**: selettori Modello v33/v34 e Luce Originale/V4.1 Realism (PC e VR, senza ricaricare), luci legate a Lyra, AgX 1,1, occhi env ×4, correttivo 0,65 in D/E con v34; link `https://192.168.1.19:5173/test-v33.html?glb=v34&light=v41&vr=1`; backup `web/lyra-slice/backup/test-v33_pre_v34_2026-12-04.jsx`. In attesa del giudizio sul Quest. Report `L8_V34_export_glb_2026-12-04.md` §6.
>   - **Ciclo automatico di validazione dinamica v34 (04/12)**: pulsante "▶ Validazione v34" (PC) / "▶ VALIDAZIONE v34" (menu VR) in `test-v33.html`; 9 fasi ≈ 3 min (riposo, E0–E7, sorrisi D/E, blink/occhiolino, Sara, Human Realism, testa/sguardo, pose, prestazioni v34⇄v33); diagnostica FPS/draw call/triangoli; risultati in `window.__val`. Verificato sul PC (24 dc, 230.422 tri per entrambi, 0 errori); FPS del PC non indicativi. Quest 04/12: ciclo 9/9 ok, v34 67,4 / v33 67,9 FPS (AR, registrando), fasi del volto 29–52 FPS. Report L8_V34 §7.1. Diagnosi FPS 4 config (v33/v34 × Orig/V4.1 × riposo/D/E) pronta 04/12, risultati in `reports/lyra2/diag/`; Quest 04/12: v34 = v33 anche nei sorrisi; luce V4.1 +2,3 ms; sorrisi D/E +6 ms ≈ 0,55 ms per morph attivo (GPU, CPU 5,2 ms fissa); nessuna ottimizzazione (§8.1).
>   - (storico) Prossimo passo era: V4.1 Lighting & Tone Mapping (quanto della distanza dalla Lyra AI è luce: una sola prova, un solo mosaico, confronto in sola lettura con le impostazioni del viewer v33; nessuna modifica a mesh o texture). V5 capelli da valutare, non autorizzato. C2 e P01-2 sospesi. Studio non integrato.
>   - Report: `reports/lyra2/L8_V0…L8_V4_*_2026-12-03.md` + mosaici omonimi `.png`; misure `.json`; script `docs/scripts/VOLTO_V*_*.py`.
> - Comandi: occhiolino sx/dx, sorriso asimmetrico, testa ±5°, sorrisi B2/B4/B9.
> - Fatti: al primo occhiolino la testa s'inclina verso la spalla destra (il piano diceva il contrario). L'ipotesi iniziale "sorriso limitato dalle forme del modello" è stata corretta dal raffinamento (report §7).
> - P01-2 sospeso. (Storico) Prossima sessione era Sonnet, ripartenza da `docs/PROMPT_RIPARTENZA_LYRA_SONNET_2026-12-03.md` (03/12 sera): V4.1 Lighting & Tone Mapping — superata, vedi blocco "Ripartenza dal 05/12" in cima.

> Riepilogo P01-0:
> - Report: `reports/lyra2/L8_P01-0_pose_statiche_2026-12-03.md`. Mosaici: `reports/lyra2/L8_P01_B1_mosaico.png`, `reports/lyra2/L8_P01_B3_mosaico.png`.
> - ✅ B1 a 8°, 12° e 15°: le mani entrano nella gonna (rigida e svasata). Alternative pulite: R22 (mani sulla gonna, consigliata) e R28 (braccia distese).
> - ✅ B3_a: nocche sotto il mento a 7 mm, consigliata; B3_b a 14 mm. B3_c (testa inclinata) esiste solo nel mosaico.
> - Il gomito destro non poggia sulla mano sinistra (11 cm di distacco) senza aggiungere la clavicola alla catena delle pose: serve approvazione.
> - Pagina v33: menu "L8 P01-0 · pose statiche (prova)" (voci `P01_*` in `FIXED`); misure in `src/l8-p01-poses.js`.
> - Decisioni registrate:
>   - occhiolino: in futuro un occhio alla volta, nella performance uno solo;
>   - orbita della camera solo su PC; in VR Lyra resta ferma;
>   - finale con sorriso.
>   - Non sono implementate.
> - Prossimo passo: P01-1 o P01-2, solo dopo la scelta.

## 1. Stato attuale
- Pose e animazioni **approvate dall'utente sul Quest 3 (27/11)**: non modificarle senza richiesta.
- Prossima priorità (dal 03/12): **Priorità 1 — completamento dell'attrice** (consolidamento voce e volto, sguardo, testa, gesti, corpo, sincronizzazione). La voce italiana e il lip-sync sono già fatti (L7-A).
- 🧪 **L7.5 (27/11)**: E0–E7 nella pagina di prova (ricette da `App.jsx`) + "Vita nel parlato" Spenta/Sobria/Espressiva (`src/speech-life.js`); test PC tutti ✅, **Quest e scelta della modalità in attesa dell'utente**. Dettagli: piano L7 §13.
- 🧪 **L7.5 Human Realism (28/11)**: consulenza Fable 5.2 approvata come direzione tecnica (non come piano completo): `reports/lyra2/L7.5_human_realism_review_2026-11-28.md`. Si procede per passi, con approvazione a ogni passo. Passo 0 (baseline) + Passo 1 (blink "Human Natural", `src/human-face.js`, selettore "Palpebre" nella pagina di prova, predefinito L7.5) fatti, test PC ✅, report `reports/lyra2/L7.5_human_passo1_blink_2026-11-28.md`. Quest (registrazione 28/11): blink più lungo con tenuta visibile, nessuno scatto, E1 chiuso; E7 e sguardo in basso non registrati; FPS non attribuibili (+0,02 ms) → `reports/lyra2/L7.5_human_passo1_quest_2026-11-28.md`. **Passo 1 approvato come variante sperimentale preferita per il blink (non promosso nel viewer ufficiale).** Passo 2 (profili emotivi di sopracciglia e guance, selettore "Volto", VR "Human: – / H / HV / V") fatto, test PC ✅, **approvato provvisoriamente dall'utente il 29/11** ("per il momento"; non promosso nel viewer ufficiale). Quest 29–30/11 (registrazioni 19–22): E4/E6/E7 con "+HV" e confronto E7 HV/L7.5; con E7 il blink L7.5 lascia una fessura, quello Human chiude del tutto; FPS 73–95 in ambiente virtuale, 37–64 in passthrough (non dovuto al volto Human, ≤ 0,08 ms) → `reports/lyra2/L7.5_human_passo2_volto_2026-11-28.md`. Bocca emotiva, sguardo e cenni: **non avviati**.
- 🧪 **L7.5 Passo 3a (30/11)**: comportamenti dal video di riferimento 1 (analisi `reports/lyra2/L7.5_human_riferimento_video1_comportamenti_2026-11-30.md`): sorriso dopo il parlato, enfasi lunga delle sopracciglia, microasimmetria, chiusura lenta degli occhi. Selettore "Comportamenti: Off / Video 1" (VR: stato "HV1"), test PC ✅ e dal vivo nella pagina ✅. Registrazione Quest del 30/11 non conclusiva (Vita Spenta, nessuna E1/E2 con "+HV1", espressioni cambiate subito dopo la frase). A ~2 m si vedono solo la chiusura lenta e, appena, il sorriso di E0; enfasi e microasimmetria sono sotto ~2 px. Pulsante "▶ Verifica 3a" (PC e VR, ~50 s): ciclo automatico +HV1 E1 → +HV1 E6 → +HV E1, Vita Sobria, per la registrazione sul Quest. Registrazione 24 (30/11, passthrough): ciclo ok; chiusura lenta visibile; E6 senza sorriso; sorriso dopo il parlato ed enfasi non distinguibili a ~2 m (report §6b). Poi, su scelta dell'utente, variante **«Video 1 — Distanza»** (sorriso ed enfasi più ampi, Video 1 conservata, VR "+HVD"), stato azzerato alla riattivazione, ciclo in 4 fasi, test PC ✅, Quest da provare (report §6c). FPS: passthrough 33–79 contro 62–97 in ambiente scuro; la libreria XR offre al browser una sessione `immersive-ar`, mentre "Entra in VR" apre `immersive-vr`; il tabellone mostra "· VR"/"· AR" (report §6d). Registrazione 25 (ciclo a 4 fasi, sessione "· AR", 41–62 FPS): chiusura lenta ok; E6 senza sorriso; con Distanza il sorriso dopo il parlato di E1 si nota negli occhi e nelle guance, la bocca resta simile; enfasi non valutabile (report §6c-bis). Registrazione 26 (sessione "· VR"): sorriso dopo il parlato di E0 con Distanza riconoscibile (lieve); FPS stesso ciclo VR 55–84 contro AR 41–62 (report §6c-ter e §6d). **Variante Distanza approvata dall'utente il 30/11** come variante preferita del passo 3a (solo pagina di prova, non promossa nel viewer ufficiale). Occhiolino e gesti: non avviati.
- ✅ **L7.5 Passo 3b (30/11) — approvato provvisoriamente il 03/12** (non promosso nel viewer ufficiale): "Bocca emotiva: Off / Human" (`createEmotionalMouth` in `human-face.js`, dopo i visemi). Con E1/E3 il sorriso segue il visema: pieno su A/E/I, ridotto su P/B/M e O/U, circa come L7.5 su F/V. Su P/B/M e F/V toglie il residuo di apertura dell'espressione, così la prima P di «Buongiorno» con E3/E7 è chiusa (solo con Human). VR "+HVDB", ciclo "▶ Verifica 3b". Test MT1–MT9 e regressioni ✅; Quest non provato → `reports/lyra2/L7.5_human_passo3b_bocca_2026-11-30.md`. Aperti: contatto F/V non raggiunto nemmeno in baseline (visema del modello); correzione della prima P per Off/viewer ufficiale solo modificando `speech-life.js` (serve autorizzazione). (Storico: dopo il 3b si è passati alla conversazione vocale, piano `docs/L7_conversazione_piano_2026-12-03.md`; C0 e C1 fatte, C2 sospesa il 03/12.) Decisione aperta: ampiezze sobrie o variante tarata sulla distanza → `reports/lyra2/L7.5_human_passo3a_video1_2026-11-30.md` §6. Occhiolino e gesti: **non avviati**.
- 🧪 **L7 C0 — Sara dal vivo (03/12)**, in attesa di valutazione, **Quest non provato**: testo libero (max 300 car.) → servizio locale `docs/scripts/L7C0_sara_server.py` (venv `tools/venv_tts`, Kokoro if_sara fp16, solo 127.0.0.1:5180, nessun file scritto) raggiunto via proxy HTTPS di Vite (`/tts`, `/l7a/live`; aggiunta in `vite.config.js` e `vite.http.config.js`) → `loadClip('live:<id>')` → stesso player (Mista, V2 ×1,3, Human). Pagina: riquadro "Testo libero · Sara dal vivo (C0)" + VR "▶ Testo scritto", "Prova C0 ▶", "Preset C0". Tempi: motore + correzioni misurate per frase (nessuna costante; it01/it02 dal vivo identici agli approvati). Clic→suono ≈ sintesi + 0,15 s (1,1 s breve · 2,5 s media · 5,4 s lunga, con RAM quasi piena e Blender aperto). Regressioni ✅. Limiti: `ɪ` non mappato e cache di `loadClip` senza scarto (~1 MB/frase) → correzioni in `lipsync-it.js` solo con autorizzazione. Avvio: `tools\venv_tts\Scripts\python.exe -I docs\scripts\L7C0_sara_server.py` + `npm --prefix web/lyra-slice run dev` → `reports/lyra2/L7_C0_sara_dal_vivo_2026-12-03.md`. **C1 (Whisper) non avviata.**
- ✅ **L7 C1 — Ascolto locale (03/12) — APPROVATA dall'utente per l'uso immersivo (03/12, prova reale sul Quest 3: microfono in VR molto buono, trascrizione italiana precisa).** 🐞 **Bug aperto**: dopo l'uscita dalla VR la trascrizione risulta distorta (non analizzato; per ordine dell'utente il sistema di ascolto NON si modifica per ora). Dettagli: venv isolato `tools/venv_stt` (faster-whisper 1.2.1, CPU INT8, 289 MB) + modelli `tools/stt_models/faster-whisper-{base,small}` (Systran, MIT, 141/464 MB). Servizio `docs/scripts/L7C1_stt_server.py` (solo 127.0.0.1:5181, proxy Vite `/stt`, audio in memoria e scartato, niente `av`: incompatibile con faster-whisper 1.2.1). Benchmark (voci sintetiche, 32 campioni): small + vocabolario WER 7,6 %, termini 32/32, ~2,9 s/frase · base 21,9 %, ~1,0 s → **consigliato small**. Pagina: riquadro "Ascolto · microfono (C1)" (tieni premuto, livello, stati, testo modificabile, Annulla, Ripeti con Sara) + VR "🎤 TIENI PREMUTO", "Mic: annulla", "Ripeti con Sara", 4ª riga del tabellone. Correzione C0: Kokoro fp16 dava audio NaN su alcune frasi → seconda sessione ONNX "basic" solo in quel caso (it01/it02 invariate); soluzione definitiva fp32 da autorizzare. Correzioni `ɪ` e `forgetClip` NON fatte (lipsync-it.js protetto). Avvio: + `tools\venv_stt\Scripts\python.exe -I docs\scripts\L7C1_stt_server.py --model small` → `reports/lyra2/L7_C1_ascolto_locale_2026-12-03.md`. **C2 (cervello) non avviata.**
- ⏸ **L7 C2 — Cervello conversazionale: SOSPESA dall'utente il 03/12** (resta opzione futura, Priorità 4). Era solo una proposta, niente installato né implementato: `docs/L7_C2_cervello_proposta_2026-12-03.md`. Raccomandazione: architettura modulare (D) con contratto frase-per-frase; primo esperimento C2-A a regole (zero download); poi banco di prova LLM locale su GPU (llama-server CUDA, 2–3 modelli 1,5–4 B) solo con approvazione; API gratuite (Gemini) solo come riserva. Verificato: lo streaming a frasi senza sorrisi intermedi si può fare in `test-v33.jsx` (oggetto TURN), senza toccare i file protetti; il concetto di turno multi-frase serve anche all'esecuzione di script (Priorità 2).
- ✅ **L7-A approvato (27/11)**: voce **Sara** (Kokoro `if_sara`, export onnx-community timestamped fp16, tempi dal motore + correzioni misurate) e bocca **Mista** (apertura dal volume + P/B/M e F/V dalla timeline), solo nella pagina di prova. TTS locali: venv `tools/venv_tts`, modelli `tools/tts_models`, script `docs/scripts/L7A_*`. Dettagli e aperti: `docs/L7_piano_voce_visemi_2026-11-25.md` §12–12.7. Nessun asset ufficiale modificato.

## 2. File (SHA-256, primi 16, verificati il 27/11)
**Ufficiali, intoccabili:**
- MASTER `blender/master/lyra2_MASTER_v11_pelle.blend` — `b4568383a79db97c`
- REALTIME `blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` — `0dff87e8ca564bff`
- GLB stabile v32 `exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb` — `8df2d50e48442cd4` (copia uguale in `web/lyra-slice/public/`)

**Sperimentali 🧪 (non promossi):**
- GLB v33, 181 ossa: `exports/glb/quest3/lyra2_quest3_v33_L8_ossa_complete.glb` (`c131d2b51b3be784`) e la versione desktop (`5d600c0840f2c383`)
- Clip idle: `exports/glb/anim/lyra2_anim_idle_mixamo_v01.glb` (`47de284519a34ad3`), sorgente `references/animation/Idle.fbx` (`b0432960415c1327`)

**Script:**
- `docs/scripts/SLICE_D_export_glb.py`: `SLICE_POSE=1` sempre; `SLICE_ALL_BONES=1` per la v33.
- `docs/scripts/ANIM_1_mixamo_retarget.py`
- `docs/scripts/SHOES_3_adatta_glb.py`

## 3. Viewer (dev server `lyra-slice`, https, porta 5173)
- **Ufficiale** `index.html` + `src/App.jsx` (v32):
  - E0–E7;
  - 15 visemi;
  - lip-sync acustico da file e microfono (`src/lipsync.js`);
  - `src/alive.js` (sguardo, respiro, testa, blink);
  - comandi VR.
- **Prova** `test-v33.html?glb=v32|v33[&vr=1]` + `src/test-v33.jsx` (comandi riorganizzati il 27/11: 1 Parla con Sara, frase 1/2, bocca precisa/dal suono · 2 Espressione · 3 Postura · Diagnostica chiusa; vedi piano L7 §12.5):
  - pose A1/A2/A3 con transizioni;
  - idle Mixamo (solo "A1 + idle");
  - `pose()` con braccia, polso, dita (`casc`), pollice (`thumb`);
  - controlli di collisione;
  - pannello VR con FPS.
  - La pagina parte dalla posa di riposo: nessuna posa applicata in automatico.
- Il browser del pannello può chiedere di riaccettare il certificato autofirmato.
- Quest: `https://192.168.1.19:5173/...`.

## 4. Funzioni da conservare (approvate)
- **A1 = B3**: swing 25, inward 15, gomito 75, roll 30, polso −20, curl 25 con cascata `SOFT` (0,7/1,1/1,35/1,6), pollice 15. Gomiti a ~10 cm dal busto, mani separate ~2 cm, 0 contatti.
- **A2 e A3** come nel `FIXED` attuale.
- Idle: colonna 0,4; spalle, braccia e mani 0.
- `alive.js`.
- E0–E7, visemi e lip-sync del viewer ufficiale.

**Da completare (non rimuovere senza permesso):**
- Nella pagina di prova: solo E0/E1/E3 e visemi a ciclo.
- Pulsanti diagnostici solo per il lato sinistro.
- "A1 elegante" duplica "A1 statica".
- "Sguardo on/off" congela tutto `alive.js`.
- Idle non verificato con A2/A3.

## 5. Decisioni approvate
- Capelli: ritocchi manuali, non rigenerare.
- Scarpe v75: approvate.
- Gonna: non toccarla senza richiesta. È il limite delle pose: il gomito non può avvicinarsi a meno di ~10 cm dal busto.
- Architettura ibrida: clip di base + strati procedurali.
- Nessuna API o TTS a pagamento senza approvazione.
- Non toccare Intelligence Studio, Immersive Web, XR Reset (vedi `docs/LYRA_ECOSYSTEM_ARCHITECTURE.md`).
- Nessun commit/push; niente `/clear`; non cancellare file.

## 6. Problemi aperti
> Elenco completo e aggiornato al 03/12: report consolidato §I.6 (bug C1 dopo l'uscita dalla VR, `ɪ` e `forgetClip` non fatti, fp32 non scaricato, 3b e C0 non provati sul Quest, Sobria/Espressiva da scegliere…). Le voci qui sotto sono del 27/11.
- ~~❓ Lip-sync mai provato con una voce reale sul Quest~~ → provato il 27/11 (L7-A, 91–112 FPS).
- ❓ Supporto dell'italiano in HeadTTS da verificare (non più necessario: voce Sara scelta).
- FPS v32/v33 non misurati nella stessa scena.
- Promozione della v33 da decidere con l'utente.
- Pagina di prova e viewer ufficiale ancora separati.

## 7. Prossimo obiettivo tecnico (dal 03/12)
**Priorità 1 — completamento dell'attrice** (report consolidato §H): consolidamento voce/volto → sguardo → testa → gesti di mani e braccia (catena v33, limite della gonna) → corpo → sincronizzazione gesto/emozione/parlato. Poi Priorità 2: esecuzione di uno script breve. La roadmap non è un'autorizzazione: ogni passo va proposto e approvato.

*Storico (27/11), punti 1–4 già fatti con L7-A e L7.5:*
1. Scegliere una voce italiana locale o gratuita: confronto di qualità con campioni, decide l'utente.
2. Passare da testo e audio a tempi dei fonemi e poi ai 15 visemi con co-articolazione, partendo da `lipsync.js`.
3. Usare E0–E7 durante il parlato.
4. Coordinare sguardo e testa con il parlato.
5. Poi piccoli gesti.

Piano: `docs/L7_piano_voce_visemi_2026-11-25.md`. Ricerca: `docs/L8_AVATAR_BEHAVIOR_RESEARCH.md` (§ TalkingHead e HeadTTS).

## 8. Test alla ripartenza
1. Hash dei tre file ufficiali uguali a quelli del §2.
2. Viewer ufficiale: carica la v32, E0–E7 e lip-sync da file funzionano.
3. Pagina di prova (`?glb=v33`): A1/A2/A3 e "A1 + idle" senza errori in console.
4. Solo dopo: proporre il primo passo della Priorità 1 e attendere l'approvazione dell'utente.
5. Hash al 03/12 (tutti invariati rispetto al §2, più i moduli L7): report consolidato §I.2.
> **HAIR EDITOR proposto (04/12)**: materiali V5/V5.1 soddisfacenti per ora; nuova priorità Hair Editor nella pagina di prova, solo riga laterale + ciocche anteriori. Proposta `docs/L8_HAIR_EDITOR_proposta_2026-12-04.md` (editing diretto nel viewer cotto in CPU, zero GPU in recitazione, preset JSON). **In attesa di approvazione.**
> **HE-1 FATTO (04/12)**: Hair Editor nella pagina di prova (pulsante 💇 o `?hair_ed=1`; preset `reports/lyra2/hair_presets/`, `?hair_style=nome` anche sul Quest). Geometria dei capelli modificata in CPU, sempre ricalcolata dall'originale (verificato: non cumulativo, ripristino byte per byte). Riga, ciocche anteriori S/D, gruppi manuali col mouse. Report `reports/lyra2/L8_HE1_hair_editor_2026-12-04.md`. Nessun GLB/Blender/morph. **L'utente lavora nell'editor.**
> **HE-2 FATTO (04/12)**: ciocche singole nel Hair Editor (clic "ciocca singola" con controllo alpha, base laterale/avanti, orientamento, sollevamento, piega, Togli/Duplica, gemella interna); spostamento a catena senza stiramento; verificato non cumulativo e ripristino byte per byte. Report §HE-2 in `reports/lyra2/L8_HE1_hair_editor_2026-12-04.md`. L'utente lavora nell'editor (preset piega_1–3 conservati).
> **Rifinitura v1_ok (04/12)**: diagnosi: le chiazze vengono da card interne più scure, radici scure e retro delle card (c'erano già nell'originale). Fatti A + B: texture **V5.2** (`?hair=v52`, V5/V5.1 intatte) e opzione **"luce uniforme"** nell'editor (normali verso la forma della testa, cotte in CPU). Preset `v1_ok_rifinito` = v1_ok + luce 0,6 (v1_ok intatto). Punto C (copie più naturali, scalpo) non fatto. In attesa di giudizio. Report §Rifinitura in L8_HE1.
> **Diagnosi capelli per il Quest (05/12)**: pulsante "▶ Diagnosi capelli" (PC) / "▶ DIAGNOSI CAPELLI" (VR): v34 · V4.1 · riposo × {capelli GLB, V5.2, V5.2 + v1_ok_rifinito}, file in reports/lyra2/diag/. Verificata sul PC; **Quest 05/12 (VR 120 Hz)**: GLB 94,3 FPS · V5.2 86,3 (+1,0 ms) · V5.2+v1_ok_rifinito 84,6 (+0,2 ms); costi principali restano luce V4.1 e sorrisi. Link: `https://192.168.1.19:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&vr=1`.
> **05/12 — SCENA 01 (L8 Performance 01 ripresa, decisione dell'utente)**: estetica sospesa, v35 rinviata; Expression/Hair Editor restano strumenti permanenti di regia. Fatti passi 0–2: pose R22/B3_a verificate su v34+V5.2+v1_ok_rifinito; lettore a tracce `src/l8-scene-player.js` (camera solo PC, corpo, espressioni, testa, occhi; play/pausa/ricomincia/posizionamento); scena `public/scene/scena01.json`; camera 9:16 con orbita e primo piano. Avvio: pulsante "🎬 Scena 01" o `?scene=scena01`; VR "🎬 SCENA 01 ▶/⏸". Report `reports/lyra2/L8_SCENA01_lettore_2026-12-05.md`. **L'utente guarda la prima versione; passo 3 (transizioni delle braccia) dopo il suo giudizio.** SCENA 02 = parlato con Sara. → **Passo 3 P01-2 Natural Motion fatto il 05/12** (vedi blocco "Ripartenza dal 05/12" in cima).
> **Partenza calva (04/12)**: nel Hair Editor "Parti da calva" + clic "aggiungi (calva)" con pennello per rimettere le ciocche una alla volta (report L8_HE1 §Partenza calva). Nient'altro modificato.
