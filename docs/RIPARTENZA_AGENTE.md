# Lyra 2.0 — Ripartenza per agente

> Aggiornato: 2026-11-25 (checkpoint §00); corpo storico dal 2026-11-23. Scopo: permettere a un agente nuovo, senza la conversazione originale, di riprendere o rifare da zero la pipeline di Lyra 2.0.
> Lingua di lavoro con l'utente: **italiano**. Legenda: ✅ verificato · 💡 proposta · ❓ non verificato.

## 000. CHECKPOINT 2026-11-27 — LEGGI QUESTO PRIMA
- **Ripartenza**: `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md` (sostituisce `HANDOFF_L7_NUOVA_SESSIONE.md` come punto d'ingresso).
- Report della fase 25–27/11: Notion "Lyra 2.0 — Evoluzione WebXR, rig completo e animazioni (27 novembre 2026)" https://app.notion.com/p/425d9cb0aa00812e9c1ad3d8a8ccd84b; copia locale `reports/lyra2/NOTION_L8_evoluzione_webxr_2026-11-27.md`.
- Pose A1 (B3), A2, A3 e idle Mixamo **approvati sul Quest (27/11)**: non modificarli. GLB v33 (181 ossa) resta sperimentale; v32 è l'ufficiale.
- Prossima priorità: **L7, voce italiana e lip-sync**. Ancora nulla di implementato.
- **Aggiornamento 27/11**: L7-A approvato (Sara + bocca Mista); **L7.5** (E0–E7 + Vita nel parlato) fatto nella pagina di prova, in attesa di prova Quest e scelta Sobria/Espressiva → `docs/L7_piano_voce_visemi_2026-11-25.md` §13.

## 00. CHECKPOINT 2026-11-25 (storia)
- **Ripartenza rapida**: `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md` (il vecchio `HANDOFF_L7_NUOVA_SESSIONE.md` è in `archive/handoff_2026-11-25/`) (stato verificato, decisioni, prossimo task, file da leggere).
- **Ecosistema** (Studio di Codex, Immersive Web, XR Reset; audit in sola lettura): `docs/LYRA_ECOSYSTEM_ARCHITECTURE.md`.
- **L7**: piano `docs/L7_piano_voce_visemi_2026-11-25.md`; contratto proposto `docs/L7_CONTRATTO_INTEGRAZIONE_STUDIO.md`; handoff per Codex `archive/handoff_2026-11-25/HANDOFF_CODEX_INTEGRATION.md`. **Nulla di L7 è implementato**: si attende l'approvazione dell'utente e la revisione di Codex.
- **File correnti** ✅: REALTIME `blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` · GLB `exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb` (viewer `:5175`) · MASTER `blender/master/lyra2_MASTER_v11_pelle.blend` (+ render `v13_render_fili_v29`).
- Export GLB sempre con **`SLICE_POSE=1`**. Capelli: non rigenerare (ritocchi manuali). Gonna: non toccare senza richiesta.
- Aperto: FPS della v32 sul Quest.
- **Ricerca "L8" (nome provvisorio, non approvata)**: `docs/L8_AVATAR_BEHAVIOR_RESEARCH.md`. Confronta TalkingHead, three-vrm, 3D-Avatar-Chatbot e HeadTTS per parlato, espressioni, sguardo, postura e gesti; raccomanda un'architettura ibrida. ⚠️ Nel GLB v32 mancano `l/r_upperarm`, `l/r_forearm`, cosce e `hip` (ossa non-deform escluse dall'export): servono per postura e gesti.

## 0. Leggi prima
1. `C:\Users\utente\LYRA_3D_WORKSPACE\CLAUDE.md` — ruolo, identità di Lyra, milestone L0–L7, regole, naming.
2. `reports/lyra2/L1_registro_2026-11-22.md` e `reports/lyra2/L2_registro_2026-11-22.md` — ogni passo con valori, hash e screenshot.
3. Notion: "Lyra 2.0 — Caso studio … (22/11/2026)" e "Lyra — Guida illustrata: capelli DAZ → asset Blender RosaPerla".
5. Notion (sottopagina, 24/11): "Lyra 2.0 — Caso studio (24/11/2026): espressioni, lip-sync, Quest compilato e capelli realtime", https://app.notion.com/p/422d9cb0aa00810bbe13df204b2fbc20
4. Notion (sottopagina del caso studio): "Lyra 2.0 — Caso studio (23/11/2026): dal MASTER al Quest 3 e nuovo aspetto dai video", https://app.notion.com/p/421d9cb0aa0081338ba9f1149b0dcc6f · copia locale completa: `reports/lyra2/CASO_STUDIO_2026-11-23.md`.

- Riferimento aspetto ed espressioni: anche i video in `references/moodboard/video/` (fotogrammi in `frames/`), vedi `CLAUDE.md` §2.

## 1. Regole non negoziabili
- **Lyra 1 è solo riferimento, in sola lettura.** Non modificare né salvare `Desktop\rig 1.blen--kkkk.blend`; non usare i suoi asset. Originale salvato in `references/lyra1/lyra1_original_0853_2026-11-22.blend`.
- **Non modificare** configurazioni MCP, impostazioni del DAZ Importer (`Documents\DAZ Importer\import_daz_settings.json`) o file sorgente in `Documents\Lyra_Assets\`.
- **Mai sovrascrivere**: salvare sempre con numero di versione nuovo (`Save As`, mai Ctrl+S su una versione esistente). Prima di sovrascrivere o cancellare, chiedere.
- DAZ Studio **non è pilotabile via MCP**: guidare l'utente un passo alla volta e attendere screenshot + conferma.
- Nessuna riconversione dei capelli (Make Hair) né simulazione dForce senza autorizzazione esplicita.
- PC fragile (GTX 1650 Max-Q 4 GB, 8 GB RAM): in Blender backend **OpenGL**, anteprima **Cycles GPU (CUDA) 64 campioni + denoise**; **mai Material Preview/EEVEE** con i capelli. Chiudere DAZ prima di import pesanti.
- Dati personali dell'utente (email nei percorsi texture) non vanno inviati a servizi esterni.

## 2. Stato attuale (fine sessione 2026-11-23, ~08:45)

**File di lavoro MASTER: `blender/master/lyra2_MASTER_v10_colore_capelli.blend`** (SHA `3ee14de79291bf0c`).
Catena delle versioni (ognuna da quella prima, nessuna sovrascritta; dettagli nel registro L2, sezioni N e O):

| Versione | Cosa aggiunge | Come si torna indietro |
|---|---|---|
| v05_neutro | shape key `LYRA_NeutralFix` (−0,5 × MouthSmile, sorriso tolto dal neutro) | valore 0 |
| v06_occhi | pelle senza occhi/sopracciglia "stampati" (`blender/textures/lyra2_head_D_v06_occhi.jpg`), sopracciglia castane più sottili (nodo `LYRA_Sopracciglia_Spessore`), `LYRA_CigliaLunghe` 0,6, iride `Iris_13`, collezione `Lyra2_Luci_Ritratto` | immagine originale con fake user; valori originali nelle proprietà |
| v07_trucco | trucco occhi nello shader `Head`: Amelia Eyeshadow02 0,80 · SnowQueen Eyeliner02 1,00 · Amelia Eyeliner04 0,35 (nodi `LYRA_Trucco_*_Intensita`) | intensità a 0 |
| v08_pelle_capelli | `LYRA_Pelle_Tono` (MULTIPLY 0,88/0,74/0,58) su tutti i materiali pelle | Factor 0 |
| v09_fronte | `LYRA_FronteBassa` (calotta −16 mm sopra le sopracciglia) + capelli spostati con la pelle | valore 0 + capelli della v08 |
| v10_colore_capelli | rampa capelli `EE8C70`→`F09C86`(0,6)→`F2B596`(0,85)→`F3D0AE`(0,97) | proprietà `lyra_rampa_v09` |

**Fatto oggi (2026-11-23)** — caso studio completo: `reports/lyra2/CASO_STUDIO_2026-11-23.md`.
1. ✅ Vertical slice: GLB → React Three Fiber → **Quest 3: 116–120 FPS, caricamento 2,4–3,1 s**, scala corretta, comandi 3D in VR (Esci, Visemi, Blink, espressioni) verificati sul visore. Report `reports/lyra2/SLICE_test_2026-11-23.md`. Viewer `web/lyra-slice/` (HTTPS `https://192.168.1.19:5173` per il Quest; HTTP `localhost:5174` per l'anteprima; `.claude/launch.json`).
2. ✅ Neutro senza sorriso (v05). ✅ Aspetto allineato ai video (v06–v10). Video di riferimento in `references/moodboard/video/` (1–5), fotogrammi in `frames/`; analisi espressioni E0–E7 in `reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md`.

**Prossimi passi decisi dall'utente, in quest'ordine:**
1. **GLB dalla v10 e prova sul Quest.** ✅ GLB fatto il 2026-11-23 (`exports/glb/desktop/lyra2_desktop_v01_lyra_v10.glb`, script `docs/scripts/RT_v10_slice.py`, già nel viewer); ❓ manca la prova sul Quest. Ricetta usata (adattare gli script `SLICE_*`, che partono dalla v02):
   - partire dalla v10, capelli esclusi (in realtime servono hair cards, L4);
   - neutro = mesh valutata con `LYRA_NeutralFix`, `LYRA_FronteBassa`, `LYRA_CigliaLunghe` → cuocere nel Basis prima delle 12 forme (o usare il metodo npz di `NEUTRO_3_slice.py`);
   - cuocere le 12 forme come `SLICE_B` (ricordare `kb.value = 0` e il trasferimento alle sopracciglia);
   - texture: viso = `lyra2_head_D_v06_occhi.jpg` + trucco (alfa delle D DAZ × intensità) × tono pelle; corpo/braccia/gambe/unghie = D × tono; sopracciglia = albedo × colore `Mix` A; occhi = sclera + `Iris_13` (iride nella metà alta delle UV, vedi `SLICE_C2_occhi.py`); UV UDIM → 0–1;
   - export come `SLICE_D` (variabili `SLICE_IN` / `SLICE_GLB`), glTF Validator (`web/lyra-slice/validate.mjs`), copia in `web/lyra-slice/public/` e aggiornare `GLB` in `src/App.jsx`.
2. **L3 — espressioni dei video**: ARKit-52 + 15 visemi dalla v10, poi i 7 preset E1–E7 (ricette nel report L3), pannello nel viewer/VR, confronto con i fotogrammi, approvazione dell'utente preset per preset.


### ▶ RIPARTENZA (aggiornata 2026-11-23 ~09:00, l'utente riprende alle 11)
**[2026-11-24] FATTO anche: GLB Quest approvato per pelle/trucco; ciglia e sopracciglia in BLEND; L3a (ARKit-52 + 15 visemi) e preset E0–E7 nel viewer (GLB `lyra2_desktop_v08_L3_arkit.glb`). Preset approvati (più delicati); L3c fatto (sguardo, testa, respiro: `web/lyra-slice/src/alive.js`). L3c provato sul Quest (ok; Lyra spostata a 1,8 m e +8 cm). Lip-sync da audio fatto (`web/lyra-slice/src/lipsync.js`, file + microfono, 5 vocali riconosciute nel test). Lip-sync provato col microfono (ok). Quest: versione compilata `npm --prefix web/lyra-slice run quest` → `https://192.168.1.19:5175` + GLB compresso `exports/glb/quest3/lyra2_quest3_v01_L3.glb` (4,8 MB, caricamento 1,2 s). L4 hair cards prima versione fatta (`HAIR_1/2/3`, GLB `lyra2_quest3_v03_L4_capelli.glb` 5,5 MB); ❓ prova sul Quest e ritocchi colore/aspetto. Dettagli in fondo a `reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md`.**

**[2026-11-24] Punto 1 e 2 FATTI: MASTER v11 (pelle dorata chiara) + GLB `lyra2_desktop_v02_lyra_v11.glb`. Prossimo: prova Quest, poi L3.**

**Esito prova Quest del GLB v10** (video utente `Desktop-com.oculus.browser-20261123-085717-0.mp4`, non ancora analizzato): **la pelle è troppo abbronzata** → l'utente chiede di **tornare indietro verso i riferimenti** (pelle dorata chiara come nei video, non abbronzata).

**Piano, in ordine:**
1. **Pelle più chiara** — nuova versione `blender/master/lyra2_MASTER_v11_pelle.blend` dalla v10: nel nodo `LYRA_Pelle_Tono` (Head, Body, Arms, Legs, Fingernails, Toenails) provare 3 varianti accanto ai fotogrammi dei video (`references/moodboard/video/frames/video5_09.6s.png`, `video1_08.5s_*`): tono 0,97/0,92/0,84 · 0,94/0,86/0,74 · Factor 0 (pelle originale). Render Cycles con luce da ritratto (script base: `PELLE_CAPELLI_1_prove.py`) → mosaico → l'utente sceglie.
2. Rigenerare il GLB: copiare `RT_v10_slice.py` cambiando sorgente (v11) e output (`lyra2_REALTIME_v02_slice_v11.blend`), poi `SLICE_IN=... SLICE_GLB=lyra2_desktop_v02_lyra_v11.glb` con `SLICE_D_export_glb.py`, validare (`web/lyra-slice/validate.mjs`), copiare in `web/lyra-slice/public/`, aggiornare `GLB` in `src/App.jsx`. 💡 In Three.js la pelle appare più satura che in Cycles (niente SSS): valutare un tono realtime ancora un po' più chiaro.
3. Prova sul Quest (server: `npm --prefix web/lyra-slice run dev`, `https://192.168.1.19:5173`).
4. **L3 — espressioni dei video**: ARKit-52 + 15 visemi, poi preset E1–E7 (`reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md`).
5. Aperti: lunghezza/ricci capelli (hair cards in L4), gonna, scarpe.


### ▶ RIPARTENZA AGGIORNATA (2026-11-24, fine sessione — crediti esauriti)
**Fatto oggi (in ordine):** MASTER v11 (pelle dorata chiara) · GLB realtime con pelle originale, trucco ×0,5, ciglia/sopracciglia in BLEND (approvati) · **L3**: ARKit-52 + 15 visemi (`docs/L3_mappa_arkit_visemi.json`), preset E0–E7 (approvati, "più delicati"), sguardo/testa/respiro (`web/lyra-slice/src/alive.js`, approvati), Lyra a 1,8 m · **lip-sync** da file/microfono (`src/lipsync.js`, ok) · viewer compilato `npm --prefix web/lyra-slice run quest` → **`https://192.168.1.19:5175`** · GLB compresso con `@gltf-transform/cli` (meshopt + WebP): caricamento Quest **1,2 s** · rotazione di Lyra (pulsanti Ruota / Di spalle) · **L4 hair cards** v01→v05 (`docs/scripts/HAIR_1_campiona.py`, `HAIR_2_cards.py`, `HAIR_3_render.py`; ultimo GLB `exports/glb/quest3/lyra2_quest3_v05_L4_capelli.glb`; dettagli in fondo a `reports/lyra2/L3_analisi_video_espressioni_2026-11-23.md`).

**Feedback utente sui capelli v05 (Quest): NON approvati** — "hanno dei buchi, troppo squadrate; ammorbidire e ricreare **onde morbide e setose come nella foto**". Riferimento: foto inviata dall'utente in chat (ragazza con capelli pesca-rosa lunghi, mossi a onde morbide, riga centrale, ciocche che incorniciano il viso, occhi liberi) — ❓ chiedere all'utente di salvarla in `references/moodboard/` (es. `lyra2_capelli_rif_v01.png`).

**Capelli v06 FATTI il 2026-11-24 (vedi report L3, ultima voce): pieni, onde morbide, normali morbide, 83,6k triangoli. ❓ Prova Quest + FPS. Piano originale:**
1. **Niente buchi**: più card (2.000–2.400) e/o **secondo strato interno** di card corte e più scure a 2–3 mm dallo scalpo; texture con più capelli e riempimento alfa più alto (`fill`); radici più dense.
2. **Niente "squadrato"**: più punti per ciocca (`HAIR_K=24`), card a sezione curva (3 vertici di larghezza, leggermente piegata a V verso la testa), punte molto affusolate, **normali morbide** (normali radiali dalla testa per tutte le card → ombreggiatura uniforme e "setosa").
3. **Onde morbide come in foto**: onde ampie e regolari dalla metà in giù (ampiezza 1–1,5 cm, passo 6–8 cm), ciocche vicine raggruppate (clump) che ondeggiano in fase.
4. **Aspetto setoso**: riflesso anisotropo (`KHR_materials_anisotropy`, supportato da three.js) oppure banda di luce nella texture; colore pesca-rosa più chiaro come la foto.
5. Ciocche frontali (`HAIR_FRAME=2`): radici senza rialzo, onde come il resto.
6. Ogni prova: render `HAIR_3_render.py` → mosaico → GLB (`SLICE_D` + `gltf-transform optimize ... --simplify false`) → viewer → Quest. Comando completo usato per v05 nel report L3.

Dopo i capelli: TTS con visemi (L7) e gonna/scarpe.


### ▶ CAPELLI REALTIME — STATO E PIANO v08 (2026-11-24, fine sessione)
- Sul Quest c'è la **v07** (`exports/glb/quest3/lyra2_quest3_v07_L4_capelli.glb`, `blender/realtime/lyra2_REALTIME_v19_L4_capelli.blend`): migliore finora ma **non approvata** (buchi, riga/fronte piatta, punte sfilacciate). Il tentativo v20 (strato interno) è peggiore e non è pubblicato.
- Riferimento desiderato ✅ salvato dall'utente (2026-11-24): `references/moodboard/lyra2_capelli_rif_v01.png` (**tavola turnaround**: fronte intera, primo piano, destra, sinistra, retro, dettaglio di spalle) e `references/moodboard/2LYRA.png` (primo piano frontale). Capelli pesca-rosa lunghi fino a metà schiena, onde morbide e setose dalla metà in giù, riga centrale, ciocche che incorniciano il viso, occhi liberi, punte che si stringono; abito nero e décolleté come da brief.
- **Cambio di tecnica consigliato (💡):**
  1. **Texture delle card "cotte" dai capelli veri del MASTER**: renderizzare con Cycles ciocche reali (Hair Curves RosaPerla) in piano su sfondo trasparente → atlante di 6–8 ciocche realistiche (colore + alfa + normale), al posto della texture procedurale. È la tecnica standard dei giochi e dà l'aspetto setoso.
  2. **Card per gruppi (clump) invece che per singola ciocca**: ~300–500 card larghe 2–4 cm che seguono la curva media di un gruppo di ciocche (più sovrapposte, niente buchi), 2–3 strati (interno scuro/denso → esterno con le ciocche più fini), sezione leggermente curva.
  3. Calotta: card dedicate che partono dalla riga e si dispongono a ventaglio (niente riga piatta); attaccatura con card piccole e corte.
  4. In alternativa, valutare uno strumento dedicato (add-on Blender per hair cards, es. generatori da Hair Curves) — **chiedere all'utente prima di installare/acquistare**.
- Script esistenti riutilizzabili: `HAIR_1_campiona.py` (campioni), `HAIR_2_cards.py` (geometria + cuoio capelluto + skin), `HAIR_3_render.py` (mosaico vs MASTER), export `SLICE_D_export_glb.py` + `gltf-transform optimize` (parametri nel report L3).

**Ancora aperti sull'aspetto:** lunghezza dei capelli (video: metà schiena; il capello DAZ non ha un morph di lunghezza → allungamento in Blender, con rischio di compenetrazioni), ricci più definiti, gonna rigida, scarpe assenti, arco delle sopracciglia un po' più alto. Licenze Daz Interactive: ❓ da verificare prima di L5–L6.

**Metodo di lavoro di questa sessione:** Blender MCP non era disponibile → tutto con script Python in background (`blender.exe -b --enable-autoexec <file> --python docs/scripts/<script>.py`), render Cycles GPU (CUDA) e mosaici di confronto con i fotogrammi dei video; i video si leggono estraendo i fotogrammi con il sequencer di Blender (`REF_estrai_fotogrammi.py`). Ogni scelta estetica l'ha fatta l'utente su mosaici di varianti.

### ▶ CAPELLI v08 FATTI (2026-11-24, pomeriggio) — in attesa di prova Quest
- Tecnica nuova: atlante cotto dalle ciocche vere del MASTER (`docs/scripts/HAIR_4_atlante.py`) + card per gruppi a 2 strati (`docs/scripts/HAIR_5_cards_gruppi.py`, fase A sul MASTER, fase B sul realtime v19). Dettagli e parametri: ultima voce del report L3.
- Varianti A/B/C (`blender/realtime/lyra2_REALTIME_v23/v24/v25_L4_capelli.blend`), confronto `reports/lyra2/screens/HAIRCARDS_v08_confronto_varianti.png`. Pubblicata la **C** (v25): `exports/glb/quest3/lyra2_quest3_v08_L4_capelli.glb` (7,0 MB, 0 errori, 178,5k triangoli, 19 draw call) su `https://192.168.1.19:5175`.
- Quest v08: **79 FPS** ✅, migliorata; da correggere le ciocche davanti al collo → **v09** (`lyra2_REALTIME_v27_L4_capelli.blend`, `HAIR_NECK_X=0.06`) → `exports/glb/quest3/lyra2_quest3_v09_L4_capelli.glb`, pubblicata su :5175.
- Quest v09: "vanno meglio" → allungati come da riferimento: **v10** (`lyra2_REALTIME_v31_L4_capelli.blend`, `HAIR_LEN=1.5`, metà schiena) → `exports/glb/quest3/lyra2_quest3_v10_L4_capelli.glb`, pubblicata su :5175.
- v10: "vanno molto meglio"; tolte 3 ciocche ribelli sulle scapole (`HAIR_STRAY`) → **v11** (`lyra2_REALTIME_v32_L4_capelli.blend`) → `exports/glb/quest3/lyra2_quest3_v11_L4_capelli.glb`, pubblicata su :5174/:5175. Controllo del retro: `docs/scripts/HAIR_3b_render_retro.py`.
- v11: ancora una ciocca all'ascella → **v12** (`lyra2_REALTIME_v33_L4_capelli.blend`, `HAIR_XCLAMP=0.135`) → `exports/glb/quest3/lyra2_quest3_v12_L4_capelli.glb`, pubblicata su :5174/:5175.
- v12: ciocche sulla scapola/spalla con la testa girata → causa: pesi solo su `head`. **v13** (`lyra2_REALTIME_v34_L4_capelli.blend`, pesi sfumati head → neck2 → spine4, `HAIR_SKIN=blend`) → `exports/glb/quest3/lyra2_quest3_v13_L4_capelli.glb`, pubblicata su :5174/:5175. Prova con testa girata: `HAIR_POSE_YAW=-26` in `HAIR_3b_render_retro.py`.
- Richiesta: capelli **lisci con ricci solo in fondo**, stesso colore → **v14** (`lyra2_REALTIME_v37_L4_capelli.blend`: `HAIR_LEN_WAVE=0 HAIR_STRAIGHT=1 HAIR_CURL_A=0.018 HAIR_CURL_L=0.085 HAIR_CURL_START=0.78` + parametri della v13) → `exports/glb/quest3/lyra2_quest3_v14_L4_capelli.glb`, pubblicata su :5174/:5175. Varianti A/B in `v35/v36`.
- v14 non voluta: richiesta **tutti lisci, ben pettinati, distesi dietro le spalle, nessuna compenetrazione** → **v15** (`lyra2_REALTIME_v41_L4_capelli.blend`, atlante `capelli_atlas_v08d_lisci_d.png`, `HAIR_COMB=1` + controllo radiale; comando completo nel report L3) → `exports/glb/quest3/lyra2_quest3_v15_L4_capelli.glb`, pubblicata su :5174/:5175. Vertici dentro il corpo: 3 a riposo, 181 con testa girata 26°.
- v15 (tutto dietro) non voluta: ciocche **davanti alle spalle su entrambi i lati**, tutto **liscio a spaghetto** → **v16** (`lyra2_REALTIME_v42_L4_capelli.blend`, senza `HAIR_COMB`, `HAIR_STRAIGHT_N=30`, atlante liscio) → `exports/glb/quest3/lyra2_quest3_v16_L4_capelli.glb`, pubblicata su :5174/:5175.
- v16 → **v17** (`lyra2_REALTIME_v44_L4_capelli.blend`): retro a V fino alla cintura, ciocche davanti tagliate sul petto con punte verso il centro (`HAIR_VCUT=1 HAIR_VCUT_C=0.52 HAIR_VCUT_S=0.36` + parametri della v16) → `exports/glb/quest3/lyra2_quest3_v17_L4_capelli.glb`, pubblicata su :5174/:5175.
- v17 → **v18** (`lyra2_REALTIME_v46_L4_capelli.blend`): retro a U più corto con punte nette, ciocche del viso dritte sul petto (`HAIR_FACELOCK=1`; comando completo nel report L3) → `exports/glb/quest3/lyra2_quest3_v18_L4_capelli.glb`, pubblicata su :5174/:5175.
- v18 → **v19** (`lyra2_REALTIME_v47_L4_capelli.blend`): linea di taglio davanti uniforme, due ciocche del viso compatte (comando nel report L3) → `exports/glb/quest3/lyra2_quest3_v19_L4_capelli.glb`, pubblicata su :5174/:5175.
- v19 → **v21** (`lyra2_REALTIME_v49_L4_capelli.blend`): ciocche laterali davanti alle spalle (`HAIR_SIDE_FRONT=1`), U del retro larga, pesi `HAIR_SKIN_Z0=0.03 Z1=0.10 N0=0.10 N1=0.16` (compenetrazioni con testa girata 67 invece di 429) → `exports/glb/quest3/lyra2_quest3_v21_L4_capelli.glb`, pubblicata su :5174/:5175.
- v21 → **v22** (`lyra2_REALTIME_v54_L4_capelli.blend`): onde morbide come la foto 2LYRA (`HAIR_WAVE2_A=0.015 HAIR_WAVE2_L=0.10 HAIR_WAVE2_R=0.1 HAIR_WAVE2_PS=0.25 HAIR_WAVE2_J=0.35 HAIR_K=28 HAIR_INNER_K=10` + parametri v21) → `exports/glb/quest3/lyra2_quest3_v22_L4_capelli.glb` (191,8k triangoli), pubblicata su :5174/:5175.
- v22: **retro approvato** ("dietro sì"); davanti da allargare → **v23** (`lyra2_REALTIME_v55_L4_capelli.blend`, bande davanti più larghe, onde davanti al 55 %; comando nel report L3) → `exports/glb/quest3/lyra2_quest3_v23_L4_capelli.glb`, pubblicata su :5174/:5175.
- v23 → **v24** (`lyra2_REALTIME_v57_L4_capelli.blend`, onde un po' più marcate, davanti dal mento) → `exports/glb/quest3/lyra2_quest3_v24_L4_capelli.glb`, pubblicata su :5174/:5175. Render finale `reports/lyra2/screens/HAIR_v24_finale.png` (`docs/scripts/HAIR_6_render_finale.py`).
- v24 → **v25** (`lyra2_REALTIME_v58_L4_capelli.blend`, punte davanti chiuse/affusolate: `HAIR_FRONT_TIP=0.6 HAIR_FRONT_VEND=0.97 HAIR_FRONT_IN=0.025`) → `exports/glb/quest3/lyra2_quest3_v25_L4_capelli.glb`, pubblicata su :5174/:5175; render finale `reports/lyra2/screens/HAIR_v25_finale.png`.
- v25: "ci siamo", solo dettagli → **v26** (`lyra2_REALTIME_v60_L4_capelli.blend`: copie dietro la spalla per chiudere il buco spalla/collo, frammenti < 8 cm scartati; comando nel report L3) → `exports/glb/quest3/lyra2_quest3_v26_L4_capelli.glb` (199,5k triangoli), pubblicata su :5174/:5175; render finale `reports/lyra2/screens/HAIR_v26_finale.png`.
- v26 → **v27** (`lyra2_REALTIME_v62_L4_capelli.blend`: tolto filo davanti al collo, ciocca del viso a specchio; `HAIR_NECK_CLEAR=1 HAIR_NECK_CLEAR_X=0.045 HAIR_NECK_CLEAR_Y=0.03 HAIR_FACE_MIRROR=1 HAIR_FACE_MIRROR_SRC=1`) → `exports/glb/quest3/lyra2_quest3_v27_L4_capelli.glb` (202k triangoli), pubblicata su :5174/:5175. Copia per ritocchi a mano: `blender/realtime/lyra2_REALTIME_v63_L4_capelli_manuale.blend` (dopo modifiche manuali NON rigenerare con lo script).
- **Ritocchi manuali** dell'utente: v64 (ritocchi) → v65 (frammenti tolti) → **`blender/realtime/lyra2_REALTIME_v66_L4_capelli_manuale.blend`** (normali radiali rimesse) = **file corrente**; da qui in poi lavorare su questo file, NON rigenerare con lo script. Dopo ogni ritocco manuale ricalcolare le normali radiali (vedi report L3). Export: `SLICE_IN=<file>` + `SLICE_D_export_glb.py` + `gltf-transform optimize`. Pubblicato: `exports/glb/quest3/lyra2_quest3_v29_L4_capelli_manuale.glb`.
- ✅ **v29 (manuale) APPROVATA dall'utente** (2026-11-24 sera). FPS sul Quest misurati: **86–87 FPS in XR** (video 13, 2026-11-24 18:00) ✅ → L4 capelli chiusa. Dopo i capelli: TTS con visemi (L7), gonna/scarpe. **Scarpe (2026-11-25)**: décolleté dal GLB dell'utente adattate con `SHOES_3_adatta_glb.py` → v73 troppo lunga → v74 (grinze, ruotata) → ✅ **APPROVATE: `blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` (file corrente)**, GLB `exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb` (export con `SLICE_POSE=1`!). ❓ FPS Quest. GLB scarpe creato dall'utente con SAM (Meta). **L7 (2026-11-25)**: piano scritto `docs/L7_piano_voce_visemi_2026-11-25.md` (NON avviato: attende approvazione e scelte su fornitore TTS, voce, budget, privacy).
- (storico) ❓ Prossimo: conferma della v27, chiarire "più giù" e triangolino spalla/collo, **FPS sul Quest** (202k triangoli; se < 72: `HAIR_K=24`, `HAIR_INNER_K` o copie ridotte). Se gli FPS non bastano: variante A (50k triangoli) o `HAIR_K=12`. Ritocchi possibili: strato interno meno visibile alle tempie, lunghezza (metà schiena).

## 3. File chiave (SHA-256, primi 16 caratteri)
| File | Byte | SHA-256 | Note |
|---|---|---|---|
| `references/moodboard/lyra2_face_transfer_source_v01.png` | 465.467 | `e102039f0fce1d23` | Immagine sorgente Face Transfer (dell'utente) |
| `references/moodboard/lyra2_turnaround_sheet_v01.webp` | 129.496 | `ca015cab90d5b83a` | Riferimento ufficiale |
| `Public\…\My DAZ 3D Library\data\Daz 3D\Genesis 9\Base\Morphs\lyra\lyra2\lyra v1.dsf` | 106.167 | `2d6eb58151ffc1d2` | Morph Face Transfer (corpo); esiste anche quella degli occhi |
| `daz/scenes/lyra2_character_v05.duf` | 130.483 | `638c72e03fcb1d7c` | Scena DAZ finale L1 (risalvata 20:12, contenuto neutro verificato) |
| `daz/scenes/lyra2_character_v05.dbz` | 1.603.416 | `1af8c574421870e0` | Export per Blender |
| `blender/master/lyra2_MASTER_v01.blend` | 7.762.629 | `b3df3f9683120c9d` | Import base |
| `blender/master/lyra2_MASTER_v02.blend` | 15.459.253 | `fad88627a4cb650b` | + FACS/visemi |
| `blender/master/lyra2_MASTER_v03.blend` | 72.797.891 | `d9c4d3fd5f4e207e` | + capelli |
| `blender/master/lyra2_MASTER_v04.blend` | 72.798.177 | `93de8fc279f8deee` | + Cycles |
| `blender/master/lyra2_MASTER_v05_neutro.blend` | 72.830.791 | `1f18b3aa2ba003e0` | + `LYRA_NeutralFix` (variante C) |
| `blender/master/lyra2_MASTER_v06_occhi.blend` | 72.844.380 | `f6a299858d2c47db` | + occhi/sopracciglia/iride 13/luci |
| `blender/master/lyra2_MASTER_v07_trucco.blend` | 72.846.475 | `9fac70e0402c994c` | + trucco occhi (look 1 intenso) |
| `blender/master/lyra2_MASTER_v08_pelle_capelli.blend` | 72.848.416 | `e9868d0e0992c592` | + pelle abbronzata, capelli corallo |
| `blender/master/lyra2_MASTER_v09_fronte.blend` | 72.969.129 | `bb6fbc9b9effde5a` | + fronte più bassa 16 mm |
| `blender/master/lyra2_MASTER_v10_colore_capelli.blend` | 72.969.257 | `3ee14de79291bf0c` | + colore capelli corallo-pesca — **file corrente** |
| `Documents\Lyra_Assets\Lyra_Capelli_RosaPerla.blend` | 57.399.968 | `1e988cec23d8d741` | Asset capelli MASTER (non modificare) |
| `Documents\Lyra_Assets\Lyra_Capelli_BrandyRose_Test.blend` | 67.433.620 | `cc7fe60641b85106` | Contiene Kat: serve per l'adattamento capelli |
| `references/lyra1/lyra1_original_0853_2026-11-22.blend` | 389.675.268 | `0853183165d02249` | Lyra 1 originale |

## 4. Ricetta della pipeline (valori verificati)
### L1 — DAZ Studio 6
1. Genesis 9 + Base Feminine; Face Transfer dall'immagine sorgente → morph `lyra v1` al 100 %. Kat 0 %.
2. Salvare `lyra v1` come asset: Save As → Support Asset → **Modifier Asset(s)** (corpo con Head bone; poi Genesis 9 Eyes separatamente).
3. Ritocchi del volto (Shaping → Face/Eyes/Mouth, cursori **Asymmetry**, valori identici L = R):

| Cursore | Valore | | Cursore | Valore |
|---|---|---|---|---|
| Face Round | −70 | | Eyelids Lower Relax | +40 |
| Face Heart | −60 | | Eyelids Upper Relax | −40 |
| Face Square | −15 | | Eyes Angle | +10 |
| Cheek Size | −40 | | Lip Upper / Lower Thickness | +30 / +15 |
| Brow Height / Size | +20 / +5 | | Mouth Angle | −10 |
| Neck Length (Proportion) | +10 | | | |

4. Abito: `People/Genesis 9/Clothing/Daz Originals/Dancing Queen/Dancing Queen Dress` + preset **Black Color**; rimuovere G9 Base Shirt/Shorts. Nessuna simulazione dForce (gonna gestita in Blender).
5. Sopracciglia: `Anatomy/…/Eyebrows Card/Style 12` (Card, non Fiber).
6. Verifica espressioni (Smile, Stern, Scream, Mad, Breathy Fear) di fronte e di profilo; **annullarle prima di salvare/esportare**.

### L2 — Blender 5.3
1. Export: Content Library → My DAZ 3D Library → Scripts → Diffeomorphic → `export_to_blender` · Export HD **off**, HD Convention **off**, Default Location **on**.
2. Easy Import DAZ (file nuovo): Mesh Fitting **DBZ File**, Material **Extended Principled**, Merge Materials/Rigs, Eliminate Empties, Make All Bones Posable, Transfer To Face Meshes/Clothes; morph **FACS + FACS Details + JCMs** (Ignore Finger Morphs). Tutto il resto spento.
3. Se le FACS mancano: `docs/scripts/L2_import_facs.py`.
4. Capelli: `docs/scripts/L2_fit_capelli_rosaperla.py` (Append + similitudine Kat → Lyra + parent all'osso `head`).
5. Render di controllo: Cycles GPU, 64 campioni, denoise. Per inquadrare con lo strumento `look`, usare come bersaglio un oggetto con dimensioni (es. cubo 0,42 m nascosto al render), non un Empty: con un bersaglio di dimensione zero la camera taglia la testa (falso "buco").

## 5. Criteri di accettazione
| Fase | Deve risultare |
|---|---|
| L1 | Scena `.duf` senza capelli, senza riferimenti a Lyra 1 (`lyra12` = 0), `lyra v1` = 1, ossa facciali a riposo, cursori simmetrici |
| L2 import | 1 sola armatura (Genesis 9, 159 ossa); mesh figlie con modificatore Armature; nessun `daz_importer_errors.txt` |
| L2 FACS | ≥ 280 morph FACS sul corpo, presenti `facs_bs_JawOpen`, `facs_bs_EyeBlinkLeft`, `facs_bs_MouthSmileLeft`, 17 visemi `facs_ctrl_v*` |
| L2 capelli | Radici a ~0 mm dallo scalpo; parent all'osso `head`; rotazione della testa → i capelli seguono; asset sorgente con hash invariato |

## 6. Problemi noti
| Sintomo | Causa / soluzione |
|---|---|
| "Morph Asset(s)" non disponibile | DAZ 6: usare "Modifier Asset(s)" |
| Capelli DAZ non visibili | Applicato solo il preset materiale: caricare la figura dei capelli |
| Density non trovata | Pannello Surfaces (per superficie); default 180, il MASTER è fatto a 30 |
| Voce "Export To Blender" sparita | Un cambio di layout riscrive i menu; lanciare lo script dalla Content Library (o rieseguire `setup_menus`) |
| FACS non importate | Casella non spuntata: `Import Standard Morphs → FACS` senza reimport |
| Versione sovrascritta | Ctrl+S: usare sempre Save As con numero nuovo |
| Macchia nera / buco sulla testa in anteprima | Camera di anteprima con bersaglio di dimensione zero (vedi §4, L2 punto 5) |

## 7. Metriche della giornata 2026-11-22
Vedi la sezione "Metriche di sviluppo" della pagina Notion del caso studio (stessi dati).
