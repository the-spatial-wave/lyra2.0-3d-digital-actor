# Lyra 2.0 — Prompt di ripartenza: Gesture Library, Fase 1 (12/12/2026)

> Supera `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`. Contesto completo: `CLAUDE.md` §10 → `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md` (blocco 12/12) → Notion "Lyra 2.0 — Report consolidato" §3quinquies.
> **Da incollare all'inizio della prossima sessione** (il brief dell'utente è riportato per intero più sotto).

## 0. Stato al 12/12 notte (in breve, non ripetere le verifiche)

| Elemento | Stato |
|---|---|
| GLB **v36** (`exports/glb/quest3/lyra2_quest3_v36_L8_signature.glb`, da `lyra2_REALTIME_v84_signature_smile.blend`) | base di lavoro; a riposo = v35 |
| `LYRA_Signature_Smile_70` | finale di SCENA 02 R2 Signature (`scena02_r2_sig.json`) |
| `LYRA_Signature_Smirk` | solo in `scena02_smirk_prova.json` |
| **`LYRA_Signature_Wink`** (variante F, testa −5° effettivi) | preset `reports/lyra2/expr_presets/LYRA_Signature_Wink.json`; provino `public/scene/signature_wink_prova.json` (5 s); **sostituisce l'occhiolino non approvato alla riga 12 di `regia_catalogo_v36.json`** (backup `backup/regia_catalogo_v36_pre_wink_2026-12-12.json`). Report `reports/lyra2/L8_signature_wink_2026-12-12.md` |
| Tabella di regia v36 | `docs/L8_TABELLA_REGIA_v36_2026-12-12.md` (§3: E4/E5/E6 non corrispondono, da decidere) |
| ⏺ Esporta video (solo PC) | `src/l8-video-export.js`; salva in `reports/lyra2/video/` tramite `/__video` (`diag-save.js`) e scarica; pausa automatica della registrazione se il disegno si ferma. L'utente: «esportazione riuscita». ❓ Il controllo dei file dei cataloghi del 12/12 (un solo frammento MP4, 57 fotogrammi, ~4,5 s invece di 29,4 s) va confermato guardando il video: se è corto, è un bug aperto dell'esportatore, **da non toccare nella Fase 1** |
| Pannello VR, scheda 🎬 Scene | righe da 3: Signature · Prova Smirk · Catalogo regia / Prova Wink ▶ · ⏮ Prova Wink · ↔ Lyra vicina / Scena 02 R2 … (12/12 notte; backup `backup/test-v33_pre_vr_wink_righe_2026-12-12.jsx`). ❓ Prova sul Quest da fare |

Server: `preview_start lyra-slice` (https 5173, Quest `https://192.168.1.19:5173`) e `lyra-slice-http` (http 5174, verifica sul PC). URL di lavoro:
`test-v33.html?glb=v36&light=v41&hair=v52&hair_style=v1_ok_rifinito[&scene=<nome>]`

## 1. Materiale per la Fase 1 Gesture

- **Catalogo di riferimento dell'utente** (Lyra AI originale): `references/moodboard/pose/Lyra_v36_Scheda_pose_e_regia.pdf` (copia da `Desktop\VARIEEE`, 3,1 MB). ❓ **Non ancora letto**: nel PC manca `pdftoppm` e `pypdf`. Chiedere all'utente le pagine come PNG/JPG, oppure il permesso di installare un lettore PDF (regola 8), prima di usarlo.
- Libreria esistente: `web/lyra-slice/public/scene/gesti.json` → `pose` + `gesti` (`mano_al_mento` 1,3 s, `rilascio_mento` 1,1 s: Bézier sui quaternioni, minimum-jerk, `sfasamento` spalla→gomito→polso→dita, `busto` spine2 ≤ 2,5°, `uscita`). Report `reports/lyra2/L8_SCENA01_lettore_2026-12-05.md`.
- Pose esistenti: `P01_B1_R22` (apertura, candidata per LYRA_Presence), `P01_B3_a` (pensierosa); A1/A2/A3 approvate sul Quest. Definite in `src/test-v33.jsx` e richiamate dalla traccia `corpo` di `src/l8-scene-player.js`.
- Limite noto: la gonna rigida tiene i gomiti a ~10 cm dal busto; l'appoggio del gomito sulla mano non si ottiene con B3_a.
- Metodo di cattura già pronto: rendering fuori schermo 1080×1920 con `/__diag` (un file al secondo), mosaici autentici in `reports/lyra2/` + copia in `making_of/` con riga in `making_of/INDICE.md`.

## 2. Brief dell'utente (12/12/2026, testo integrale)

LYRA 2.0 — PRODUCTION STUDIO
GESTURE LIBRARY — RECITAZIONE CORPOREA PER SCENE PARLATE
FASE 1 — STUDIO E ANTEPRIME DELLE SEI POSE

Riprendiamo la produzione di Lyra come attrice digitale programmabile.

Workspace: C:\Users\utente\LYRA_3D_WORKSPACE

Consulta la documentazione locale aggiornata, il sistema Gesture Library, lo Scene Player e gli allegati. Evita di ripetere diagnosi e verifiche già concluse.

**CONFIGURAZIONE ARTISTICA DI RIFERIMENTO**
- GLB v36. Illuminazione V4.1. Capelli V5.2. Acconciatura v1_ok_rifinito. Camera cinematografica 9:16.
- Voce Sara. Bocca Mista. Vita nel parlato Sobria.
- Signature Smile con correttivo al 70%. Signature Smirk. Signature Wink.

La SCENA 01 resta conclusa e intoccabile. Le versioni esistenti della SCENA 02 devono essere preservate.

**DECISIONE ARTISTICA SUL VESTITO**
Mantenere per questa fase il vestito nero con la gonna rigida a campana, simile a un tutù architettonico. Questa silhouette è presente anche nella Lyra AI originale e potrebbe diventare una caratteristica distintiva del personaggio. Pertanto: nessuna simulazione cloth; nessuna modifica alla geometria del vestito; nessuna modifica ai materiali; nessuna modifica al GLB; nessun intervento in Blender; nessun tentativo di rendere morbida la gonna. Progettare i movimenti rispettando il volume esistente dell'abito.

**OBIETTIVO**
Ampliare la Gesture Library esistente con un primo repertorio di sei pose di recitazione, utilizzabili durante le scene parlate. Utilizza come riferimento visivo il catalogo allegato, realizzato con la Lyra AI originale. Le immagini sono riferimenti artistici per postura, intenzione e gestualità. Mantieni invariata l'identità della v36.

**DIREZIONE DELLA RECITAZIONE**
Lyra deve apparire elegante, naturale, sicura, intelligente, femminile e leggermente ironica; deve dare la sensazione di parlare direttamente a una persona. Movimenti controllati, fluidi, intenzionali e variati.
Evitare: gesticolazione continua; simmetria meccanica; movimenti robotici; oscillazioni ripetitive; spalle eccessivamente sollevate; dita rigide o completamente divaricate; movimenti teatrali esagerati; rotazioni eccessive del bacino; mani che attraversano gonna, busto, volto o capelli.
Il busto può partecipare con piccoli movimenti naturali. I piedi devono mantenere un appoggio credibile. La gonna conserva la sua silhouette.

**REPERTORIO DA REALIZZARE**

01 — PRESENZA · `LYRA_Presence` — presenza naturale, ascolto, attesa, inizio frase. Verifica se R22 può essere riutilizzata integralmente. Spalle rilassate. Gomiti leggermente flessi. Mani morbide, distanziate dalla gonna. Dita con curvatura naturale. Busto stabile e rilassato. Sarà la posa di riferimento per le transizioni.

02 — MI PRESENTO · `LYRA_Introduce` — identità, sincerità, presentazione personale. La mano destra di Lyra sale verso lo sterno. Palmo verso il busto. Dita morbide e leggermente separate. Gomito basso e naturale. Mano sinistra a riposo. Evitare interferenze con i capelli. Battuta: «Ciao… sono Lyra.»

03 — TI PROPONGO · `LYRA_Offer` — invito, proposta, apertura verso lo spettatore. Avambraccio destro sollevato. Palmo verso l'alto. Mano leggermente proiettata verso lo spettatore. Gomito vicino al corpo. Polso rilassato. Mano sinistra a riposo. Battuta: «Facciamo una prova?»

04 — DUE POSSIBILITÀ · `LYRA_Compare` — spiegare, confrontare, presentare due alternative. Entrambi gli avambracci sollevati. Palmi aperti verso l'alto. Mani a due altezze leggermente diverse. Apertura naturale delle braccia. Evitare la perfetta simmetria. Preparare la possibilità di attivare prima una mano e poi l'altra.

05 — UN DETTAGLIO · `LYRA_Detail` — sottolineare un concetto, una precisione, un piccolo particolare. Mano destra vicino alla spalla. Pollice e indice leggermente avvicinati, con piccolo spazio visibile. Altre dita rilassate. Gomito basso. Mano lontana dagli occhi e dai capelli. Particolare attenzione all'articolazione delle dita.

06 — CI PENSO · `LYRA_Think` — riflessione, curiosità, pausa narrativa. Riutilizza `mano_al_mento` e `rilascio_mento` se compatibili con il riferimento. Indice destro vicino al mento. Altre dita morbide. Gomito in posizione credibile. Possibile sguardo laterale. La mano deve liberare la bocca prima della ripresa del parlato.

**ARCHITETTURA TECNICA**
Riutilizza prioritariamente: Gesture Library esistente; `gesti.json`; Scene Player; sistema delle pose corporee; interpolazioni già disponibili; rig e ossa delle dita esistenti.
Mantieni indipendenti, per quanto consentito dall'architettura attuale: corpo e braccia; mani e dita; testa; occhi; espressioni; parlato; camera. Le pose corporee devono poter essere abbinate a espressioni e battute differenti. Non incorporare automaticamente un sorriso, un movimento della testa o una direzione dello sguardo in ogni posa. Non creare nuovi sistemi se gli strumenti esistenti sono sufficienti.

**REGOLE DI MOVIMENTO PER LA FASE SUCCESSIVA**
Ogni gesto: 1 preparazione · 2 movimento verso la posa · 3 accento sulla parola importante · 4 breve mantenimento · 5 rilascio · 6 ritorno naturale alla posa di base.
Tempi iniziali (da adattare alla voce): preparazione 0,15–0,30 s prima dell'accento · entrata 0,40–0,70 s · mantenimento 0,30–0,80 s · rilascio 0,50–0,90 s. Accelerazione e decelerazione morbide; evitare partenze e arresti simultanei di tutte le ossa.

**CONTROLLO DELLE COLLISIONI**
Per ogni posa: mani/gonna · polsi/busto · gomiti/corpo · dita/capelli · mano/volto · deformazioni innaturali delle spalle. Controllare anche le traiettorie intermedie: due pose corrette possono produrre una collisione durante la transizione.

**FASE 1 — AUTORIZZAZIONE ATTUALE**
Autorizzati esclusivamente: 1 analisi mirata degli strumenti e delle pose esistenti; 2 individuazione degli elementi riutilizzabili; 3 preparazione delle sei pose sperimentali sulla v36; 4 anteprime statiche e controllo delle traiettorie in ambiente di prova; 5 confronti visivi. Lavorare preferibilmente in memoria o con file sperimentali separati e reversibili. Non modificare ancora le scene di produzione o i preset salvati.

**CONSEGNA VISIVA**
Mosaico autentico della v36: sei pose, 3 colonne × 2 righe, numerazione e nome, stessa luce V4.1, stessa acconciatura, stessa distanza della camera, inquadratura dalla testa a sotto il ginocchio, gonna interamente visibile, espressione neutra, nessuna interfaccia del viewer. Più le viste di tre quarti necessarie a valutare pose e collisioni. Solo fotogrammi reali del modello 3D. Risultati significativi nel Making of + indice locale.

**REPORT FINALE**
Tabella: nome della posa · elementi riutilizzati · elementi nuovi · compatibilità con il parlato · collisioni osservate · limiti · stato di verifica. Distinguere IMPLEMENTATO / VERIFICATO / DA APPROVARE ARTISTICAMENTE.

**FERMATI DOPO LE ANTEPRIME.** Non procedere con: integrazione definitiva nella Gesture Library; modifica della SCENA 02; nuove scene parlate; interventi sull'esportazione video; nuovi GLB; modifiche al viewer ufficiale; commit o push. Attendi il giudizio artistico sulle sei pose.

**OTTIMIZZAZIONE CREDITI**: non ripetere analisi delle milestone precedenti; nessuna verifica generale del progetto; nessuna funzionalità estranea; riutilizzare quanto disponibile; report sintetico.

## 3. Prima mossa consigliata alla prossima sessione 💡

1. Leggere il catalogo PDF (o chiedere le immagini all'utente) e `gesti.json`.
2. Prove in memoria (pagina di prova, `window.__t33`) delle sei pose partendo da R22; file sperimentale separato, ad es. `public/scene/gesti_fase1_prova.json`, senza toccare `gesti.json`.
3. Mosaico 3×2 frontale + viste di tre quarti, controllo collisioni (mani/gonna, dita/capelli, mano/volto) anche nelle traiettorie da R22.
4. Report `reports/lyra2/L8_GESTURE_fase1_pose_<data>.md`, Making of, poi **fermarsi**.

Vincoli permanenti: nessun commit/push; file protetti `alive.js`, `speech-life.js`, `human-face.js`, `lipsync*.js`; viewer ufficiale (`index.html`/`App.jsx`, v32) intatto; configurazioni MCP intatte; backup in `web/lyra-slice/backup/` prima di modificare file di `src/`; ✅/💡/❓.


---
## Aggiornamento 12/12 notte — pulizia VR e Git (vale sopra a quanto scritto sopra sulle righe del pannello VR)
- `test-v33.html` **senza parametri** = riprese v36 (V4.1, V5.2, `v1_ok_rifinito`, VR). Link storici con `?glb=…` invariati (archivio richiudibile sul PC).
- Pannello VR: schede **Scene / Espressioni / Pose** + riga fissa (Lyra vicina · 🛠 Debug · Esci dalla VR). Le sei pose della Gesture Library, quando approvate, si aggiungono a `RIP_POSES` in `src/test-v33.jsx`; le espressioni a `RIP_EXPR`.
- Workspace = **repository Git locale** (`main`, nessun remote): checkpoint `bf02b37` + commit della pulizia. Si fa commit a fine fase; push solo quando l'utente avrà deciso un remote (`docs/GIT_E_BACKUP.md`).
- Report: `reports/lyra2/L8_pulizia_VR_v36_2026-12-12.md`. Quest non ancora provato con il nuovo pannello.

---
## Aggiornamento 14/12 — sei pose realizzate (brief «Realizza le sei pose della scheda di produzione»)
- PDF letto (le pagine si leggono direttamente). Pose/gesti v36 in `gesti.json`, catalogo `gesti_v36_catalogo.json`, R2 di prova `scena02_r2_sig_presento.json`, tavole + video: `reports/lyra2/L8_GESTURE_v36_sei_pose_2026-12-14.md` §5 = cosa resta da approvare.
- Prossimo: giudizio artistico, prova sul Quest (`?scene=scena02_r2_sig_presento`, `?scene=gesti_v36_catalogo`), poi eventuale aggiunta delle pose approvate a `RIP_POSES` (pannello VR).
- **Chiusura 14/12**: l'utente: «per adesso va bene» (provvisorio). Commit f915bcd + 435c218 (+ chiusura). Esportatore video corretto (sincronia audio). Link Quest: `https://192.168.1.19:5173/test-v33.html?scene=scena02_r2_sig_presento` e `?scene=gesti_v36_catalogo`, poi ▶ Play nel pannello VR.
- Aperti: esito della prova sul Quest (non riferito), Ci penso con il braccio dietro le ciocche (report §5 punto 0), eventuale inserimento delle pose in `RIP_POSES`.
