# L8 SCENA 01 — lettore a tracce + camera 9:16 (2026-12-05)

Stato: **passi 0, 1, 2 fatti e verificati sul PC. Prima versione della sequenza completa pronta per la tua visione.** Il passo 3 (transizioni naturali delle braccia) non è fatto, per tua scelta.

Piano: `docs/L8_PERFORMANCE_01_VIDEO_5_ANALISI_E_PIANO.md`, ripreso e approvato il 05/12 (SCENA 01 = video 5, 10 s, senza parlato). Configurazione: v34 + capelli V5.2 + acconciatura `v1_ok_rifinito` + luce V4.1 + sorriso `sorriso__denti_`.

Non sono stati toccati GLB, geometria, materiali, file Blender, editor, preset, viewer ufficiale né file protetti. Nessuna v35, nessun Intelligence Studio.

## Come si usa
- **PC**: pulsante "🎬 Scena 01", oppure `test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena01`.
  - Barra in basso a destra: ⏮ ricomincia, ▶/⏸, cursore per posizionarsi, 9:16 sì/no, "↻ file" (rilegge la scena dopo una modifica), ✕ esci.
- **VR**: menu "🎬 SCENA 01 ▶/⏸", "⏮ Scena 01", "✕ Scena 01". In VR la scena muove solo Lyra e lo sguardo resta libero.
- **Modificare la scena**: `web/lyra-slice/public/scene/scena01.json`. Si cambiano tempi e azioni, poi "↻ file".
- **Console**: `window.__scene` (play, pause, seek, restart…).

## Passo 0 — pose sulla configurazione attuale (✅ misurato)

| Posa | Misura v34 + V5.2 + `v1_ok_rifinito` | Riferimento v33 (03/12) |
|---|---|---|
| R22 (apertura) | mani nella gonna 0 (margine 12 mm), nessuna compenetrazione | 0 (11–12 mm) |
| B3_a (mano al mento) | nocche–mento **7,7 mm**, 0 dentro il viso; braccio destro su abito/busto ≤ 2,4/4,4 mm (appoggio); punti dei capelli sul braccio 666 | 7,4 mm; ≤ 2,4 mm; 666 |

Le pose restano valide e la nuova acconciatura non aumenta l'interferenza con la mano. Ho controllato il primo piano a vista.

## Passo 1 — lettore (`src/l8-scene-player.js`, nuovo)
- **5 tracce indipendenti**: `camera` (solo PC), `corpo`, `espressioni`, `testa`, `occhi`.
  - Ogni azione ha `t` (inizio), `dur` (transizione), `ease` (morbida / lineare / entrata / uscita) e i suoi parametri.
  - Una traccia va dal bersaglio dell'azione precedente a quello della successiva. Sulla camera ogni azione cambia solo i parametri che scrive.
- **Il valore di ogni traccia si calcola dal tempo**: per questo pausa, ripartenza e posizionamento sono esatti in ogni punto.
- **Riuso, senza duplicazioni**:
  - pose `FIXED` (R22, B3_a…), lette come quaternioni locali;
  - volto P01-1: sorriso, occhiolino, inclinazione;
  - ricette `SMILES` con correttivo v34;
  - preset dell'Expression Editor (`/__preset`);
  - acconciatura dell'Hair Editor;
  - `alive.js` per respiro, sguardo e blink naturale.
  - La testa si può "fermare" (`ferma: true`) durante la mano al mento.
- **Configurazione dichiarata nella scena**: modello, capelli, acconciatura e luce si applicano all'apertura.
- **Uscita**: tornano camera libera, controlli, inquadratura intera, flag di `alive`, braccia a riposo e volto azzerato.
- Pagina di prova: copia di sicurezza `backup/test-v33_pre_scena01_2026-12-05.jsx`. Modifiche:
  - `makeTest` espone `ARMS`, `postureQuats` e `stopPosture`;
  - agganci del lettore;
  - pulsanti PC e VR;
  - `?scene=`.

## Passo 2 — camera cinematografica 9:16 (solo PC)
- Il contenitore del canvas si restringe a 9:16, centrato, e la camera si aggiorna di conseguenza. In VR non si applica.
- Parametri: `az` (gradi attorno a Lyra), `dist`, `h`, `look`, `fov`.
- Percorso della scena 01:

| Tempo | Camera |
|---|---|
| 0–2 s | figura intera |
| 2–3,5 s | leggero avvicinamento |
| 3,6–6,4 s | orbita di 360° |
| 6,9–7,6 s | avvicinamento rapido al primo piano |
| 7,6–10 s | primo piano quasi fermo |

## Scena 01 (`public/scene/scena01.json`, tempi dall'analisi del video 5)

| Traccia | Azioni |
|---|---|
| Corpo | R22 → B3_a a 5,5 s (0,5 s, di spalle durante l'orbita) → R22 a 6,9 s (0,5 s) |
| Espressioni | riposo → `sorriso__denti_` a 2,0 s (1,5 s) → pensierosa 5,6 s → riposo 6,9 s → asimmetrico sx 7,4 s → `sorriso__denti_` 8,9 s |
| Testa | ferma 5,6–6,9 s; inclinazione −5° a 7,35 s; diritta a 8,9 s |
| Occhi | sguardo in camera; occhiolino sinistro a 7,42 s (tenuta 0,38 s) |

## Verifiche sul PC (✅)
- **Fotogrammi** a 0,5 / 3,4 / 4,2 / 4,8 / 5,4 / 6,0 / 6,6 / 7,0 / 7,25 / 7,6 / 8,4 / 9,6 s: figura intera, orbita (lato e retro), mano al mento, avvicinamento, occhiolino e sorriso finale nei tempi previsti.
- **Riproduzione reale**: 10,00 s, circa 115 FPS sul PC (indicativo).
- **Uscita**: stato ripristinato (controlli attivi, inquadratura intera, flag di `alive` originali, barra chiusa).
- **Console**: nessun errore nuovo. Il 502 viene dal servizio voce spento, non dalla scena.
- **Errore trovato e corretto**: all'inizio orbita e avvicinamento non partivano dal valore precedente della camera.

## Limiti noti
- **Transizioni delle braccia** (passo 3): oggi è uno slerp di tutte le articolazioni insieme. Mancano lo sfasamento spalla → gomito → polso → dita, la posa di passaggio (mano davanti al petto) e il controllo dei contatti lungo il percorso.
- Durante l'orbita sguardo e testa seguono la camera, come fa `alive.js`. Nel video lo sguardo resta in camera finché il volto è visibile: da giudicare a vista.
- ❓ Non verificati: VR sul Quest (dovrebbe muovere solo Lyra) e FPS sul visore. Il gomito destro in B3_a non poggia sulla mano sinistra (11 cm, già noto).

## Analisi del video Quest 29 (05/12, SCENA 01 in VR)
Video `Desktop\VARIEEE\29-com.oculus.vrshell-20261205-165151-0.mp4`: 51,7 s, 30 fps. Fotogrammi esaminati ogni secondo, poi ogni 0,25 s sul volto e ogni 0,1 s nelle transizioni delle braccia.

**Andamento**
- **6–29 s**: Lyra è ferma in R22 accanto al pannello VR. ❓ Non si vede se la scena era già stata riprodotta prima.
- **30–31,6 s**: braccia in **posa di riposo (A-pose)**. È lo stato dopo "✕ Scena 01", che riporta le braccia a riposo. Poi parte "▶".
- **≈ 31,85 s**: inizio della scena. R22 compare di scatto, perché la prima azione ha durata 0.
- **Corrispondenza video ↔ scena** (inizio ≈ 31,85 s): tutti gli eventi cadono nei tempi del file, con uno scarto di circa 0,1–0,4 s dovuto all'andamento morbido.

| Scena (s) | Video (s) | Cosa si vede |
|---|---|---|
| 2,0–3,5 sorriso `sorriso__denti_` | 34–35,5 | ✅ il sorriso cresce in modo graduale (denti visibili a 35,0–35,5 s) |
| 5,5–6,0 R22 → B3_a | 37,7–38,0 | ✅ mano al mento raggiunta. ⚠️ Il movimento visibile dura solo **0,2–0,3 s** e appare come uno **scatto** |
| 5,6 pensierosa | 37,5–38,7 | ✅ il sorriso si spegne e il volto diventa pensieroso |
| 6,9–7,4 B3_a → R22 | 39,0–39,2 | ✅ ritorno. ⚠️ Anche qui è uno scatto di ~0,2 s, con la mano che attraversa le ciocche davanti al busto |
| 7,42 occhiolino sinistro | 39,27–39,77 | ✅ chiaramente visibile, sull'occhio sinistro di Lyra (a destra di chi guarda). L'inclinazione di −5° si vede appena |
| 8,9 sorriso finale | 41,0–42,3 | ✅ sorriso con denti |

**Separazione camera / VR** ✅
- Nel visore la camera cinematografica non agisce: l'osservatore resta libero e non c'è orbita né avvicinamento.
- La scena muove solo Lyra, come previsto. In VR la mano al mento si vede **di fronte**, non di spalle come sul PC durante l'orbita.

**Prestazioni** (pannello, ✅ letto)
- FPS **64–75** prima e durante la scena (34 s: 71, 38 s: 64, 42 s: 68).
- dc 138–140, tri 471–478k.
- Nessun calo evidente dovuto al lettore, in linea con le misure di v34 + V5.2. 💡 Una misura rigorosa richiederebbe la diagnosi automatica: non necessaria ora.

**Cosa conferma il passo 3** (💡, da decidere dopo il tuo giudizio)
1. **Transizioni delle braccia**: 0,5 s con andamento morbido diventano uno scatto visibile in VR, dove la mano al mento si vede di fronte. Servono:
   - durate più lunghe (≈ 0,9–1,2 s);
   - sfasamento spalla → gomito → polso → dita;
   - posa di passaggio con la mano davanti al petto;
   - controllo dei contatti con capelli e busto lungo il percorso.
2. **Apertura e uscita**:
   - l'avvio passa di scatto da riposo/A-pose a R22;
   - "✕" riporta le braccia in A-pose invece che alla posa precedente.
   
   💡 Possibile correzione: entrata morbida (≈ 0,6 s) nella posa iniziale e ripristino della posa che c'era prima della scena.

## Passo 3 — P01-2 Natural Motion (05/12, verificato sul PC)
Stato: **fatto e misurato sul PC, in attesa della tua valutazione.** ❓ Non ancora provato sul Quest.

**Come confrontare**
- Pulsante **A/B** nella barra della scena, oppure "A/B Scena 01" nel menu VR. Passa da `scena01` a `scena01_natural` alla stessa posizione temporale.
- Indirizzo diretto: `test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena01_natural`.
- **`scena01.json` è intatto** (sha1 54515f3f…, uguale alla copia `backup/scena01_pre_natural_2026-12-05.json`). Ricalcolata con il nuovo lettore, scarta dalla formula di prima di 0,03°.

### Perché 0,5 s sembravano 0,2 s (✅ misurato)
- Nella Scena 01 la mano destra percorre **61 cm in 0,5 s**.
- Con la curva "morbida" (smoothstep) il **60% del tragitto avviene nei 0,2 s centrali**, con un picco di **2,2 m/s**.
- Tutte le ossa partono e arrivano insieme.
- È quello che il video 29 mostra come uno scatto di circa 0,2–0,3 s.

### Cosa ho costruito (riutilizzabile)
- **`public/scene/gesti.json`** (nuovo): libreria di pose e gesti. Le pose hanno gli stessi parametri delle pose FIXED, con una `base` e solo i valori che cambiano.
- **Un gesto** contiene:
  - partenza (la posa precedente della traccia), pose di controllo (`chiavi`, con `spinta`) e `arrivo`;
  - `durata` e `andamento` (scatto minimo);
  - `sfasamento` per gruppo: spalla → gomito → polso (con le torsioni) → dita, comune o per lato;
  - ritardo per lato;
  - `busto`: picco in gradi su spine2, a campana, 0 all'inizio e alla fine.
- **Nella scena** un'azione `{ "t": 4.7, "gesto": "mano_al_mento" }` sostituisce `{ "posa": … }`. Le azioni `posa` funzionano come prima.
- Il valore resta **funzione pura del tempo**: pausa e posizionamento sono esatti.

### Gesti della Scena 01 Natural
| | Andata `mano_al_mento` | Rilascio `rilascio_mento` |
|---|---|---|
| Tempi | 4,7–6,0 s (arrivo invariato a 6,0) | 6,9–8,0 s (partenza invariata a 6,9) |
| Preparazione | la mano destra si stacca dalla gonna, appena verso l'esterno | le dita si aprono per prime |
| Passaggio | mano destra davanti al petto, avanti rispetto alle ciocche; mano sinistra sollevata e staccata dalla gonna | mani davanti alla vita, staccate dalla gonna |
| Ordine | destra: spalla → gomito → polso → dita. Sinistra: prima il gomito, così l'avambraccio non tocca la gonna; sinistra 0,1 s dopo la destra | dita → polso → gomito → spalla |
| Busto | 1,5° avanti, 2° verso destra a metà gesto; **0° nella tenuta** | 1° / 1° |

Altre modifiche alla scena:
- **Entrata**: R22 in 0,8 s dallo stato di prima, invece del salto.
- **Uscita** (`"uscita"` nel file):
  - `precedente` = braccia come prima della scena, in modo morbido (circa 1 s);
  - `ultima` = restano nella posa finale;
  - oppure il nome di una posa.

### Misure (✅ PC, lettore reale, campioni ogni 0,05 s)
| | Scena 01 originale | Natural |
|---|---|---|
| Picco di velocità della mano (andata / rilascio) | 2,22 / 2,22 m/s | **1,44 / 1,57 m/s** |
| Movimento visibile della mano | ≈ 0,25 s | **≈ 0,75 s** (5,05–5,8 s) |
| Contatti abito/busto lungo il percorso | max 23 | **max 29–30, cioè non oltre la posa ferma (30)**. La prima versione arrivava a 227: era la mano sinistra nella gonna, corretta |
| Capelli nelle capsule delle braccia | fino a 622 (tenuta) | fino a 543. Il percorso non supera mai la posa d'arrivo |
| Mano–mento nella tenuta (vertici) | 8,0 mm | 7,8 mm (braccio destro invariato) |
| Mano sinistra ↔ gomito destro | palmo–gomito 17,9 cm, superficie 11,7 cm | palmo–gomito 16,3 cm, superficie 12,3 cm |
| Primo piano dell'occhiolino (7,42 s) | — | mani già fuori dall'inquadratura 9:16 |

- **Ingresso** ✅: a 0,4 s le braccia sono esattamente a metà fra lo stato di prima e R22.
- **Uscita** ✅:
  - partendo da A1 si torna ad A1 (1,9° a 0,6 s, 0° a 1,6 s; fotogrammi simulati);
  - la scena originale torna a riposo come prima.
- **Console**: nessun errore nuovo.

### Limiti e scelte da valutare
1. **Appoggio del gomito: miglioramento non riuscito.**
   - Nella B3_a il gomito destro sta al fianco, all'altezza della cintura. Raggiungerlo con la mano sinistra porta il braccio dentro busto e abito (400–550 punti).
   - Avvicinare il gomito al centro (4,5 cm al massimo, con la mano ancora al mento) fa entrare il braccio destro nel busto (22 → 129 punti).
   - La nuova posa d'arrivo `G_B3_n` porta solo il palmo sinistro un po' più vicino e attraversa meno capelli (sinistra 95 → 26 punti).
   - 💡 Un appoggio vero richiede un'altra posa: braccio destro più avanti e mano sotto il mento con un angolo diverso. È un nuovo gesto, fuori da questo passo.
2. **Uscita "precedente"**: su una pagina appena aperta lo stato precedente è il riposo della pagina (A-pose). Se preferisci, nel file si può scrivere `"uscita": "P01_B1_R22"` oppure `"A1"`.
3. Sul PC buona parte dell'andata (4,7–6,0 s) avviene durante l'orbita, di spalle o di lato, come nel video 5. In VR si vede di fronte.
4. ❓ Non verificati: resa e FPS sul Quest; giudizio estetico del movimento in tempo reale (sul PC ho controllato solo fotogrammi fermi, perché il pannello di anteprima era nascosto).

**File**
- Nuovi: `public/scene/gesti.json`, `public/scene/scena01_natural.json`.
- Modificati:
  - `src/l8-scene-player.js`: gesti, entrata/uscita, A/B, `sceneTick` esposto per i test;
  - `src/test-v33.jsx`: `buildPose`, `toQuats`, voce VR A/B.
- Copie di sicurezza: `backup/*_pre_natural_2026-12-05.*`.
- Volto, capelli, materiali, GLB ed editor non toccati.

## Documentazione e archivio (05/12, chiusura sessione)

- Immagini autentiche della SCENA 01 (Quest video 29 e catture PC 9:16 / Natural Motion): `reports/lyra2/making_of/` (indice `INDICE.md`), caricate su Notion nella sottopagina "Making of Lyra 2.0 — Archivio contenuti social".
- Nota: le due catture PC "originale" a 5,75 s e 7,15 s erano identiche byte per byte. Era corretto: entrambe cadono a metà di una transizione di 0,5 s tra le stesse due pose, R22 e B3_a. Sono state cancellate per errore durante la selezione. **Manca quindi un fotogramma PC dell'originale a metà transizione** (da ricatturare: `scena01` a 5,75 s, vista frontale 1600×1200). Per ora, per il lato "originale" dell'A/B vale il fotogramma Quest `2026-12-05_quest29_posa_pensierosa.png` (posa ferma). Le catture PC fatte con la pagina in background non applicano le espressioni del volto.
- Ripartenza: `docs/PROMPT_RIPARTENZA_LYRA_SCENE_2026-12-05.md`. `scena01.json` e `scena01_natural.json` entrambe conservate.
