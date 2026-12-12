# Lyra 2.0 — Evoluzione WebXR, rig completo e animazioni (27 novembre 2026)

> Riepilogo tecnico della fase 25–27/11/2026. Copia locale del report Notion (anche pronta per importazione manuale).
> Legenda: ✅ verificato · 🧪 sperimentale · ❓ non verificato · ⚠️ limite noto.
> Approfondimenti nel workspace `C:\Users\utente\LYRA_3D_WORKSPACE`: report `reports/lyra2/L8_M3-0_catena_scheletrica_v33_2026-11-25.md` (§1–§13), ricerca `docs/L8_AVATAR_BEHAVIOR_RESEARCH.md`, piano voce `docs/L7_piano_voce_visemi_2026-11-25.md`, ripartenza `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md`.

## 1. Evoluzione dal MASTER v11 alla v33
- **MASTER v11** (`blender/master/lyra2_MASTER_v11_pelle.blend`): fonte di verità (aspetto, pelle, capelli Hair Curves). ✅ Invariato (SHA-256 `b4568383…`).
- **REALTIME v75** (`blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend`): derivazione ottimizzata con hair cards, abito e décolleté adattate dal GLB dell'utente (approvate). ✅ Invariato (`0dff87e8…`).
- **GLB v32** (`exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb`): export ufficiale e stabile, 132 ossa, `SLICE_POSE=1`. ✅ Invariato (`8df2d50e…`); viewer ufficiale `index.html`/`App.jsx`.
- **GLB v33** 🧪 (`exports/glb/{quest3,desktop}/lyra2_*_v33_L8_ossa_complete.glb`): stesso modello con la catena scheletrica completa a 181 ossa (`SLICE_ALL_BONES=1`). Sperimentale, **non promosso**.

## 2. Il problema delle 49 ossa escluse e la soluzione
- L'esportatore glTF con `export_def_bones=True` teneva solo le 132 ossa di deformazione. Restavano fuori **49 ossa** a peso 0 (`hip`, `l/r_thigh`, `l/r_upperarm`, `l/r_forearm`, ancore delle mani, rig del viso e 38 ausiliarie `(drv)`).
- Conseguenza: nel browser mancavano i genitori naturali della catena del braccio. Non si potevano ruotare spalla → braccio → avambraccio → mano come nel rig Genesis 9 (le ossa di torsione seguono le `(drv)`).
- **Soluzione**: variabile opzionale `SLICE_ALL_BONES=1` in `docs/scripts/SLICE_D_export_glb.py` (→ `export_def_bones=False`). Senza la variabile l'export resta identico a prima. Le 49 ossa aggiunte hanno peso 0: non cambiano la deformazione.

## 3. Confronto v32 / v33
- Ossa: 132 → **181**. Nodi: aumentano di conseguenza.
- Geometria, pesi, morph target e materiali: identici (differenza massima dei vertici **0,0007 mm**).
- Dimensione Quest: 7.510.388 B → 7.508.664 B (meshopt + WebP, `gltf-transform`).
- glTF Validator: **0 errori** su entrambe.

## 4. Test eseguiti
- **PC (T0–T7)** ✅: caricamento, conteggio ossa, rotazioni della catena del braccio, torsione ripartita sulle ossa twist, polso, dita, coscia, assenza di deformazioni anomale. Dettagli nel report L8 §9.
- **Quest 3 (T8)** ✅: video utente del 26/11 (`Desktop\14-com_oculus_vrshell-20261126-092500-0.mp4`), pagina di prova in VR con pannello 3D e FPS.
- Pose e idle: verificati sul PC con contatti misurati sui vertici reali; l'utente ha valutato le pose sul Quest il 27/11 e le ha approvate così come sono.

## 5. Prestazioni FPS e limiti del confronto
- Quest 3, pagina di prova: **v32 85–91 FPS**, **v33 97–116 FPS** (circa 470k triangoli disegnati, 84–94 draw call).
- ⚠️ Le due misure non sono nello stesso istante né con la stessa inquadratura. Il collo di bottiglia è la GPU (capelli), non lo scheletro. Conclusione corretta: la v33 **non peggiora** le prestazioni. Non va letto come un guadagno dovuto alle ossa.
- Animazioni procedurali: costo dell'idle misurato circa 0,005 ms per fotogramma (PC).

## 6. Controlli di movimento già funzionanti (pagina `test-v33.html`)
- ✅ `pose()`: swing, inward, gomito, roll, torsione (rigida o ripartita sulle twist), polso (asse Z locale, segno sx −/dx +), dita (asse X locale, cascata per dito `casc`), pollice (`thumb`), coscia.
- ✅ Transizioni tra pose: slerp dei quaternioni in circa 1,2 s (`setPosture` / `stepPosture`).
- ✅ Pose **A1 / A2 / A3** con 0 contatti con l'abito.
- ✅ Idle Mixamo come strato additivo (pulsante "A1 + idle").
- ✅ Sguardo, respiro, testa e blink (`alive.js`).
- ✅ Pannello comandi anche in VR, con FPS e pulsante "Esci dalla VR".
- Viewer ufficiale (`App.jsx`, v32): ✅ espressioni **E0–E7**; ✅ 15 visemi Oculus; ✅ lip-sync acustico da file e microfono (`lipsync.js`); ❓ mai provato con voce reale sul Quest.

## 7. Pose sperimentate e decisioni estetiche
- **A1** (approvata, variante **B3**): gomiti vicini al corpo (circa 10 cm dal busto), mani appena sotto la cintura separate di circa 2 cm, dita morbide a cascata (V2), pollice raccolto. Iterazioni scartate dall'utente:
  1. dita piegate all'infuori: asse sbagliato, corretto;
  2. dita incrociate che "si fondono";
  3. solo le punte degli indici a contatto;
  4. dita troppo distese.
- **A2** e **A3**: verificate il 26/11 con assi corretti, 0 contatti. Conservate così come sono.
- `person_1.glb` (posa di riferimento): non applicabile così com'è, perché le mani finirebbero dentro la gonna (fino a 26 cm). Ripreso solo lo stile delle dita.
- Mosaici delle scelte: `reports/lyra2/L8_A1_dita_morbide_mosaico_2026-11-27.png`, `reports/lyra2/L8_A1_gomiti_vicini_mosaico_2026-11-27.png`.

## 8. Analisi dei repository (sola lettura, commit fissati)
- **TalkingHead** (met4citizen): pipeline testo/audio → visemi Oculus con lip-sync per lingua, worklet audio, retargeter, comportamento della testa e degli occhi. Fonte principale di idee per L7. [talkinghead.mjs](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/talkinghead.mjs), [retargeter.mjs](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/retargeter.mjs), [playback-worklet.js](https://github.com/met4citizen/TalkingHead/blob/1563de1/modules/playback-worklet.js)
- **three-vrm** (pixiv): gestione delle espressioni a pesi, mappa dei limiti dello sguardo, rig umanoide normalizzato e conversione di clip in animazioni. [VRMExpressionManager.ts](https://github.com/pixiv/three-vrm/blob/f0a0e13/packages/three-vrm-core/src/expressions/VRMExpressionManager.ts), [VRMLookAtRangeMap.ts](https://github.com/pixiv/three-vrm/blob/f0a0e13/packages/three-vrm-core/src/lookAt/VRMLookAtRangeMap.ts), [VRMHumanoidRig.ts](https://github.com/pixiv/three-vrm/blob/f0a0e13/packages/three-vrm-core/src/humanoid/VRMHumanoidRig.ts)
- **HeadTTS** (met4citizen): TTS locale con tempi di fonemi e visemi, utile per la voce italiana senza API a pagamento (supporto dell'italiano ❓ da verificare). [README](https://github.com/met4citizen/HeadTTS/blob/5ae6d5e/README.md)
- **3D-Avatar-Chatbot** (ruslanmv): lip-sync semplice basato sull'audio, utile come confronto. [LipSyncEngine.js](https://github.com/ruslanmv/3D-Avatar-Chatbot/blob/051e8f6/src/LipSyncEngine.js)
- Decisione dell'utente: **architettura ibrida** approvata (clip di base + strati procedurali). Dettagli e confronto completo: `docs/L8_AVATAR_BEHAVIOR_RESEARCH.md`.

## 9. Mixamo: ricerca e retargeting
- Sorgente: `references/animation/Idle.fbx` (Mixamo, 65 ossa, T-pose, 229 fotogrammi a 30 fps; SHA `b0432960…`).
- Script: `docs/scripts/ANIM_1_mixamo_retarget.py`. Apre la v75 senza salvarla. La rotazione in spazio mondo di ogni osso, relativa al primo fotogramma, viene applicata alla posa base di Lyra su 13 ossa (colonna, collo, testa, spalle, braccia, mani). Anche, gambe e dita sono escluse.
- Output: `exports/glb/anim/lyra2_anim_idle_mixamo_v01.glb` (circa 214 KB, solo animazione), copiato in `web/lyra-slice/public/`.
- ✅ 11 ossa legate nel browser, piedi fermi (0 mm). Il riferimento è il **quaternione medio** della clip, così Lyra oscilla attorno al centro e non resta piegata.

## 10. Stato effettivo dell'animazione Idle
- ✅ Implementata e funzionante **solo nella pagina di prova**, pulsante "A1 + idle".
- Pesi attuali: colonna 0,4; spalle, braccia e mani 0, perché con le mani vicine il movimento delle braccia creava contatti. Testa e collo restano a `alive.js`.
- ✅ 0 contatti su tutta la clip con la A1 attuale.
- ❓ Non verificata con A2/A3. Non presente nel viewer ufficiale.

## 11. Collisioni residue e limiti noti
- Controllo a due livelli:
  - capsule (braccio 40 mm, avambraccio 34 mm, mano 24 mm) contro abito, busto e capelli;
  - vertici reali delle braccia contro il profilo radiale dell'abito.
- ⚠️ La gonna svasata parte all'altezza del gomito: sotto circa 10 cm dal busto il gomito entra nella gonna. Pose con le braccia lungo i fianchi o le mani sul basso ventre sono impossibili senza modificare la gonna (solo su richiesta dell'utente).
- ⚠️ Gli assi del pollice non sono speculari tra i due lati (thumb1 Z invertito a destra): `thumb` usa solo thumb2 sull'asse X, che è speculare.
- ⚠️ Il controllo a capsule è prudente (falsi positivi braccio↔corpetto); per le decisioni finali vale il controllo sui vertici.

## 12. Funzioni approvate da conservare
- Pose A1 (B3), A2, A3 e relative transizioni; controlli di braccia, gomiti, polsi, dita e pollice.
- Idle Mixamo (strato additivo, pesi attuali).
- Sguardo, respiro, testa e blink (`alive.js`).
- Espressioni E0–E7, 15 visemi e lip-sync acustico (viewer ufficiale).
- v32 come GLB ufficiale; v33 come base sperimentale per i movimenti.

## 13. Funzioni da completare (documentate, non rimosse)
- Pagina di prova: solo **E0, E1, E3** (mancano E2 ed E4–E7). Visemi solo come **ciclo di prova** (nessun lip-sync audio).
- Pulsanti diagnostici, solo lato sinistro: "Braccia giù", "Gomito 90°", "Polso + dita", torsioni, "Coscia 10°". Servono per i test, non sono pose.
- "A1 elegante" duplica "A1 statica" (non spegne l'idle).
- "Sguardo on/off" in VR in realtà congela tutto `alive.js` (sguardo, respiro, testa).
- `computePostures()`: strumento di ricerca (circa 8 s), non usato a runtime.
- Unificare pagina di prova e viewer ufficiale; decidere la promozione della v33 (serve l'approvazione dell'utente).
- Misura FPS v32/v33 nella stessa scena e inquadratura.

## Media (inseriti anche nella pagina Notion)
- Immagini:
  - scarpe: `screens/SCARPE_v67_v68_confronto.png`, `SCARPE_glb_t1_scarpe.png`, `SCARPE_v74_vs_v75_confronto.png`, `SCARPE_v75_bianco.png`;
  - Quest v29: `screens/QUEST_v29_fps_fronte.jpg`, `QUEST_v29_fianco.jpg`;
  - pose: `L8_pose_A1_A2_A3_mosaico_2026-11-27.png`, `L8_A1_dita_morbide_mosaico_2026-11-27.png`, `L8_A1_gomiti_vicini_mosaico_2026-11-27.png` (contiene la foto di riferimento dell'utente: verificarne i diritti prima di un uso pubblico);
  - abito: `screens/GONNA_v00_stato_attuale.png`.
- Video del Quest, divisi in spezzoni da 5 MiB al massimo per il limite di Notion (960×540, H.264), in `reports/lyra2/video/` (`QUEST_T8_v32_v33_2026-11-26_parte1-3.mp4`, `QUEST_prova_2026-11-26_0947_parte1-2.mp4`, `QUEST_v29_FPS_2026-11-24.mp4`). Nella stessa cartella ci sono anche due copie intere a 17–18 MB (`*_web.mp4`), troppo grandi per Notion. Gli originali restano sul Desktop:
  - `13-com.oculus.browser-20261124-180048-0.mp4` — FPS della v29;
  - `14-com_oculus_vrshell-20261126-092500-0.mp4` — T8 v32/v33;
  - `16-com.oculus.vrshell-20261126-094702-0.mp4` — prova del 26/11, 09:47.

## 14. Prossime milestone (L7 e oltre)
1. **Voce italiana** locale o gratuita (nessuna API a pagamento senza approvazione): scelta del TTS e verifica della qualità italiana.
2. **Lip-sync naturale**: fonemi/tempi → 15 visemi con co-articolazione, partendo dal `lipsync.js` esistente.
3. **Espressioni E0–E7 durante il parlato**, guidate dallo stato del discorso.
4. **Sguardo e testa coordinati** con il parlato (micro-movimenti, pause, ascolto).
5. **Piccoli gesti naturali** sulle pose approvate, solo dopo voce e visemi.

Riferimenti: piano `docs/L7_piano_voce_visemi_2026-11-25.md` · contratto proposto `docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md` (Intelligence Studio non si tocca) · report precedenti in Notion: caso studio 22/11, 23/11 e 24/11.
