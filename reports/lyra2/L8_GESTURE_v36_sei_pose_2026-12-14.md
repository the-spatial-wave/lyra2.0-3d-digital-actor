# L8 — Gesture Library v36: le sei pose della scheda di produzione (14/12/2026)

> Brief: «LYRA v36 — Realizza le sei pose della scheda di produzione». Riferimento: `references/moodboard/pose/Lyra_v36_Scheda_pose_e_regia.pdf` (pagina 1 pose, pagina 2 tempi di «Sono Lyra»).
> Configurazione: GLB v36 · luce V4.1 · capelli V5.2 · acconciatura `v1_ok_rifinito`. Tutù rigido invariato (nessun intervento su GLB, abito o Blender).
> ✅ verificato · 💡 proposta · ❓ non verificato. **Prove eseguite solo sul PC** (browser integrato). Quest: ❓ non provato.

## 1. Cosa c'è di nuovo

| File | Cambiamento |
|---|---|
| `public/scene/gesti.json` | **solo aggiunte**: 9 pose `G36_*` e 10 gesti `v36_*` (entrata + `_rilascio` verso Presenza). `mano_al_mento`, `rilascio_mento` e le pose `G_*` invariati (backup `backup/gesti_pre_v36_2026-12-14.json`) |
| `src/test-v33.jsx` | `pose()` accetta `thumbOp` (opposizione del pollice, osso `thumb1`, X locale); passato da `buildFixed`/`buildPose`. Valore predefinito 0 = pose esistenti identiche. Due pulsanti PC in *Strumenti*: **🎬 Gesti v36** e **🎬 R2 · Mi presento**. Pannello VR non toccato (backup `backup/test-v33_pre_gesti_v36_2026-12-14.jsx`) |
| `src/l8-video-export.js` | **correzione sincronia audio** (backup `backup/l8-video-export_pre_sync_audio_2026-12-14.js`): fondo audio costante inaudibile dall'inizio. Prima l'MP4 faceva partire l'audio alla prima battuta (voce ~1,36 s in anticipo sull'immagine in tutti i video esportati finora) |
| `src/l8-p01-poses.js` | `applyCfg` passa anche `thumbOp` (strumento di misura) |
| `public/scene/gesti_v36_catalogo.json` | provino senza voce, 36,7 s: i cinque gesti da Presenza e ritorno, prima frontale poi di tre quarti (camera −35°, lato destro di Lyra) |
| `public/scene/scena02_r2_sig_presento.json` | **copia di prova** di `scena02_r2_sig.json`: cambia solo la traccia `corpo`. Voce, lip-sync, durata 14,3 s, camera, testa, occhi, Signature Smile 70 % a 12,55 s identici (confronto automatico delle tracce) |

Link (PC `http://localhost:5174`, Quest `https://192.168.1.19:5173`):
- R2 di prova: `test-v33.html?scene=scena02_r2_sig_presento`
- catalogo: `test-v33.html?scene=gesti_v36_catalogo`
(oppure i pulsanti 🎬 della riga *Strumenti* sul PC, poi ▶ sulla barra della scena)

## 2. Repertorio

Controlli delle dita già presenti sul rig: `curl` (indice-medio-anulare-mignolo, tre falangi) con dosaggio per dito `casc`, `thumb` (flessione di `thumb2`). Ossa presenti ma non pilotate: `thumb1`, `thumb3`, divaricazione. **Aggiunto `thumbOp`** perché senza l'opposizione del pollice la «pinza» di 05 restava a 37–45 mm (mano ad artiglio).

Capelli, misurati a parte (capsule del braccio, `collisions()`; punti dentro la capsula oltre la base R22, che ne ha 57 sul braccio destro):

| Gesto | Capelli: picco oltre R22 |
|---|---|
| 02 Mi presento | avambraccio 154 (salita), mano 11 (salita), **0 in posa**: la mano resta davanti alle ciocche |
| 03 Ti propongo · 04 Due possibilità | 0 |
| 05 Un dettaglio | braccio 6 (trascurabile) |
| 06 Ci penso | braccio 257, avambraccio 203: **il braccio passa dietro/dentro le ciocche davanti alla spalla destra**; nella scheda il braccio sta davanti |

| # | Posa / gesto | Riusato | Nuovo | Parlato | Collisioni con abito, busto, gambe, testa (vertici reali, campioni ogni 0,05 s; capelli nella tabella sopra) | Limiti | Stato |
|---|---|---|---|---|---|---|---|
| 01 | Presenza `P01_B1_R22` | posa intera, base e rientro di tutti i gesti | — | sì (base della R2) | 0 | — | IMPLEMENTATO · VERIFICATO PC |
| 02 | Mi presento `G36_presento` · `v36_presento` / `_rilascio` | base R22, motore dei gesti | posa, passaggio `G36_presento_via`, arco di discesa `G36_presento_arco` | sì: bocca e viso liberi | salita/discesa: contatto braccio↔corpetto 2 mm (2 campioni, 2,60 e 3,30 s) | la mano si ferma davanti alle ciocche, che sullo sterno sporgono di ~4–6 cm dal corpetto (misura sulla posa precedente, non ripetuta): «un po' prima del petto» come da scheda | IMPLEMENTATO · VERIFICATO PC · DA APPROVARE |
| 03 | Ti propongo `G36_propongo` | base R22 | posa e gesto | sì | 0 | palmo leggibile di fronte e di tre quarti; gomito a ~10 cm dal busto (la gonna non lascia avvicinarlo di più) | IMPLEMENTATO · VERIFICATO PC · DA APPROVARE |
| 04 | Due possibilità `G36_due` | destra di 03 | sinistra palmo in su più bassa; scarto 0,35 s all'entrata e al ritorno (`lati`) | sì | 0 | sinistra appoggiata appena sopra il bordo del tutù | IMPLEMENTATO · VERIFICATO PC · DA APPROVARE |
| 05 | Un dettaglio `G36_dettaglio` | base R22 | posa, **`thumbOp` 25°**, dita in cascata; al ritorno le dita si sciolgono prima del braccio (`sfasamento` dita 0 → spalla 0,24 s) | sì: mano lontana da occhi e viso | 0 (dopo la correzione: braccio 8° più staccato dal fianco) | fessura pollice–indice ~14 mm (stima sulle punte); divaricazione non controllabile | IMPLEMENTATO · VERIFICATO PC · DA APPROVARE |
| 06 | Ci penso `G36_pensa` · `v36_pensa` / `_rilascio` | struttura di `mano_al_mento` (stessi tempi, `G_mento_prep` come prima chiave) | **variante**: indice disteso di lato al mento (~2 cm), altre dita raccolte, **sinistra in Presenza**; sguardo appena di lato nel catalogo (traccia occhi, non nella posa) | la mano scende prima della battuta successiva (da regolare in scena) | salita: avambraccio↔corpetto 3 mm per ~0,1 s; in posa 0 | l'avambraccio passa dietro le ciocche davanti alla spalla destra (come in SCENA 01) | IMPLEMENTATO · VERIFICATO PC · DA APPROVARE |

`mano_al_mento` / `rilascio_mento` **non** coincidono con la scheda: nocche sotto il mento a pugno e sinistra che sostiene il gomito. Restano invariati (SCENA 01); la variante v36 è nuova.

## 3. «Mi presento» sulla battuta (copia R2)

Timeline di Sara (`public/l7a/scene/scena02.timeline.json`): «Lyra» a 1,443 s audio + 1,40 = **2,843 s** scena ✅; «Sono un'attrice» parte a 3,82 s.

| Tempo | Corpo |
|---|---|
| 0 – 2,25 s | R22 ferma |
| 2,25 – 2,84 s | `v36_presento` (0,59 s): gomito → polso → dita sfasati, dita davanti allo sterno a 2,84 |
| 2,84 – 3,10 s | tenuta (+ cenno della testa già presente a 2,8 s) |
| 3,10 – 3,85 s | `v36_presento_rilascio` (0,75 s): arco davanti alla gonna, in R22 a 3,85 |

✅ Misurato: mano ferma (posizione) da ~2,75 a 3,2 s; R22 di nuovo a 3,8 s; 0 compenetrazioni con abito, busto, gambe, testa (campioni ogni 25 ms; un solo contatto di 2 mm del braccio).
✅ Video esportato con il pulsante ⏺ (dopo la correzione della sincronia): `reports/lyra2/video/L8_R2_mi_presento_prova_2026-12-14.mp4` (1080×1916, 14,8 s, audio e video della stessa durata). Controllo sul file: «Ciao» parte a 1,58 s (scena 1,40), la mano comincia a salire a ~2,25 s e arriva allo sterno a ~2,80 s: audio ~0,15 s dietro l'immagine, la mano arriva ~0,2 s prima di «Lyra» nel file. Fotogrammi letti dal file (tempi del file): `L8_GESTURE_v36_R2_mi_presento_dal_video_2026-12-14.jpg`.
❓ Il PC rallenta durante la registrazione a 1080 px (3 pause del disegno saltate, ~16 fps effettivi): per giudicare i tempi conta il link dal vivo; il video serve a vedere e sentire la scena.

## 4. Immagini (fotogrammi reali della v36, pagina di prova)
- Tavola numerata frontale: `L8_GESTURE_v36_tavola_frontale_2026-12-14.jpg` (+ `making_of/2026-12-14_pc_gesture_v36_tavola_frontale.jpg`)
- Tavola di tre quarti: `L8_GESTURE_v36_tavola_tre_quarti_2026-12-14.jpg` (+ Making of)
- Gesti 02–06 in movimento (entrata · metà · posa · ritorno · R22), frontale e tre quarti: `L8_GESTURE_v36_in_movimento_2026-12-14.jpg` ✅ guardati: polsi e dita senza torsioni strane, passaggio sopra il bordo del tutù pulito, ritorni che chiudono in R22
- R2 in movimento, 8 istanti 2,20–3,85 s: `L8_GESTURE_v36_R2_mi_presento_frontale_2026-12-14.jpg`, `…_tre_quarti_…jpg`

## 5. Da approvare artisticamente
0. **06 Ci penso: il braccio destro passa dietro le ciocche davanti alla spalla** (nella scheda è davanti). Correggerlo richiede una posa con il gomito più avanti (gomito dentro il campo del viso) o spostare le ciocche nell'Hair Editor: da decidere.
1. Altezza della mano in 02 (metà petto, davanti alle ciocche) e la salita che passa un po' all'esterno, sopra il bordo del tutù.
2. Apertura del palmo in 03/04 e altezza della sinistra in 04.
3. Leggibilità della «pinza» in 05 (fessura ~14 mm).
4. Distanza indice–mento in 06 (~2 cm) e sguardo laterale.
5. Tempi del gesto sulla battuta (scheda: 2,25 / 2,84 / 3,10 / 3,85 s, rispettati).
6. 💡 Se il passaggio di 02 resta affollato: alternativa della scheda = palmo di 03 su «digitale».

Non fatto: prova sul Quest, integrazione nel pannello VR (`RIP_POSES`), modifiche alla R2 originale.

---

## 6. Aggiornamento 17/12 — «Ci penso» v2 e tempi della R2 su «Lyra»

> Prove solo sul PC (browser integrato). Quest: ❓ da provare. Nessun file approvato modificato: `gesti.json` solo aggiunte (backup `backup/gesti_pre_pensa2_2026-12-17.json`), catalogo e R2 del 14/12 intatti.

### 6.1 Ci penso v2 (`G36_pensa2` · `v36_pensa2` / `v36_pensa2_rilascio`)
Ricerca numerica nella pagina (capsule del braccio contro i capelli, distanza indice–mento, orientamento del palmo verso il viso), poi controllo a vista.

| | v1 (14/12) | **v2 (17/12)** |
|---|---|---|
| Gomito | sotto la spalla, chiuso (133°) | basso e avanti (127°), all'esterno delle ciocche |
| Salita | il braccio attraversa le ciocche | gomito al fianco, mano ~26 cm davanti al petto (`G36_pensa2_via`), poi su verso il mento |
| Posa: capelli (punti nelle capsule) | braccio 286 · avambraccio 168 · abito 18 | braccio 172 (parte vicino alla spalla, sotto le ciocche che cadono sulla spalla: inevitabile senza fisica dei capelli; R22 ne ha 55) · avambraccio 7 · mano 12 · **abito/busto 0** |
| Salita e rientro | avambraccio fino a 209 | avambraccio e mano **0 fino all'ultimo decimo di secondo prima della posa** (4/4 a 0,1 s dall'arrivo, 4/12 alla partenza del rientro; campioni ogni 0,1 s); abito e busto 0 |
| Mano | indice di lato al mento ~2 cm | dorso verso la camera, indice teso di lato al mento, punta a **~1,5 cm** dalla pelle (minimo misurato, anche con i movimenti di testa del catalogo); bocca libera |

✅ Clip di tre quarti (camera −35°, 5,2 s, senza voce): `reports/lyra2/video/L8_GESTURE_v36_ci_penso_v2_tre_quarti_2026-12-17.mp4` (scena `gesti_v36_pensa2_clip.json`); striscia di fotogrammi dal file `L8_GESTURE_v36_ci_penso_v2_striscia_2026-12-17.jpg` (salita davanti alle ciocche, posa, rientro in Presenza).
✅ Passaggi visti a tutta immagine (tre quarti, salita 1,45–1,75 s e rientro 3,60–3,90 s): `L8_GESTURE_v36_ci_penso_v2_passaggi_2026-12-17.jpg`, avambraccio e mano sempre davanti alle ciocche.
⚠️ Il **braccio** (tratto spalla–gomito) resta sotto le ciocche che cadono sulla spalla: davanti ci sono avambraccio e mano, non tutto il braccio.
❓ Il PC rallenta registrando a 1080 px: per la fluidità vale il link dal vivo.
✅ Catalogo aggiornato: `gesti_v36_catalogo_v2.json` = catalogo 14/12 con 06 → v2 (tutto il resto identico).

### 6.2 R2 «Mi presento»: quando la mano arriva al petto
- ✅ **Voce** (`scena02.wav`, inviluppo a 10 ms + timeline): «sono» 2,52 s scena · attacco di «Ly» **2,83 s** · vocale accentata «i» ~2,92–3,07 s · fine di «Lyra» ~3,38 s · «Sono un'attrice» 3,85 s.
- ✅ **Lettore sul PC**: il tempo della scena è agganciato all'orologio dell'audio di Sara; con la latenza di uscita (48 ms) l'immagine sta sulla voce udita entro ~±15 ms. Lo scarto di ~0,15 s riguarda solo l'MP4. ❓ Latenza audio del Quest non misurata.
- **Prova 14/12** (`scena02_r2_sig_presento`): mano ferma entro 1 cm a **2,70 s** (su «sono», ~0,13 s prima di «Ly»), ripartenza a 3,20 s (durante «-ra»).
- **v2 17/12** (`scena02_r2_sig_presento_v2.json`, cambia solo la traccia corpo): (proposta) entrata 2,33 s (moto visibile da ~2,40, nella pausa dopo «Ciao» e su «sono»), **mano ferma a 2,80–2,84 s = attacco di «Ly»**, tenuta per tutta la parola, rilascio 3,30 s (moto visibile da ~3,40, a parola finita), Presenza a 3,90 s. Scostamento dalla scheda: rilascio 3,30 invece di 3,10 e Presenza a 3,90 invece di 3,85.
- ⚠️ Visto oggi di tre quarti: in posa l'**avambraccio di «Mi presento» passa sotto le ciocche del petto** (capsule: avambraccio 145, abito 19 in tenuta). Di fronte la mano resta davanti ai capelli e la cosa quasi non si vede; nel visore, girando attorno a Lyra, sì. Il «0 in posa» della tabella del 14/12 non è confermato da questa misura. Controprova con gli ostacoli ricalcolati in R22 (`clearObstacles`), nel catalogo v2 in tenuta (1,5–2,1 s): avambraccio 151, mano 11, abito 21 (R22: 0) → dipende dal gesto, non dalla testa o dal busto della R2. Le capsule sono più larghe del braccio reale (il controllo sui vertici del 14/12 dava 2 mm con il corpetto). Da decidere se correggerlo come per Ci penso.

### 6.3 Link
PC `http://localhost:5174/test-v33.html?scene=…` · Quest `https://192.168.0.23:5173/test-v33.html?scene=…` (indirizzo di rete cambiato: era 192.168.1.19), poi ▶ Play nel pannello VR:
`gesti_v36_catalogo_v2` · `scena02_r2_sig_presento_v2` · `gesti_v36_pensa2_clip`.

### 6.4 R2 «Mi presento» v3: braccio destro davanti alle ciocche (17/12)
Richiesta: gomito un po' più avanti, avambraccio davanti alle ciocche anche in tenuta; stessi tempi (arrivo su «Lyra», rilascio dopo il nome). Catalogo: resta `gesti_v36_catalogo_v2` con Ci penso v2.

- **Posa** `G36_presento2` (solo aggiunta in `gesti.json`, backup `backup/gesti_pre_presento2_2026-12-17.json`): ricerca numerica con la mano tenuta come nell'originale (orientamento del palmo e direzione delle dita entro ~13°), scelta a vista fra tre varianti. Gomito ~4,5 cm più avanti (e ~6 cm più all'esterno, ~5 cm più alto), mano ~3,7 cm più staccata dallo sterno.
- **Gesti** `v36_presento2` / `v36_presento2_rilascio`: stessa salita (`G36_presento_via`) e stessa discesa ad arco (`G36_presento_arco`) del 14/12, arrivo nella nuova posa.
- **Scena** `scena02_r2_sig_presento_v3.json` = v2 con i nuovi gesti; tempi identici (entrata 2,33 · rilascio 3,30). v2 e prova 14/12 intatte.

| Capsule (campioni ogni 20 ms, 2,30–4,00 s) | v2 (posa 14/12) | **v3** |
|---|---|---|
| Avambraccio ↔ capelli | fino a 145 in tenuta | **0 ovunque** |
| Mano ↔ capelli | 8 | **0** |
| Abito / busto | 19 / 6 | **0 / 0** |
| Braccio (spalla–gomito) ↔ capelli | — | 56 in Presenza → max 146 in salita, 128 in tenuta (ciocche che cadono sulla spalla) |

✅ Tempi (lettore, PC): mano entro 1 cm a 2,78 s, ferma a 2,82 s (attacco di «Ly» 2,83), tenuta fino a 3,38, moto di rientro visibile da ~3,42, Presenza a 3,88.
✅ Clip di tre quarti con la voce di Sara: `reports/lyra2/video/L8_R2_mi_presento_v3_tre_quarti_2026-12-17.mp4` (480×852, 30 fps, 5,0 s; scena `scena02_r2_presento_v3_clip.json`). Il pannello del browser era nascosto e la registrazione dal vivo usciva a scatti (22 fotogrammi): la clip è stata **disegnata fotogramma per fotogramma** (posizioni del lettore a passi di 1/30 s) e montata con la voce (PyAV del `tools/venv_stt`, voce a 1,40 s come nella scena). Immagine e voce sono quindi esatte; **la bocca è ferma** (il lip-sync gira solo dal vivo). Striscia dal file: `L8_GESTURE_v36_R2_mi_presento_v3_tre_quarti_2026-12-17.jpg`.
❓ Quest non provato. Link: `https://192.168.0.23:5173/test-v33.html?scene=scena02_r2_sig_presento_v3`.

### 6.5 Catalogo v3 e pulsanti (17/12)
- `gesti_v36_catalogo_v3.json` = catalogo v2 con 02 Mi presento → `v36_presento2` / `_rilascio` (stessi tempi). v1 e v2 intatti.
- ✅ Collisioni su tutto il catalogo v3 (36,7 s, campioni ogni 0,05 s, entrambe le braccia; escluso il tratto spalla–gomito sotto le ciocche della spalla): **0 per 02–05** (frontale e tre quarti); solo 06 Ci penso in tenuta avambraccio 10 · mano 13 (ciocche accanto alla guancia); abito e busto **0 ovunque**.
- Pulsanti PC (`src/test-v33.jsx`, backup `backup/test-v33_pre_pulsanti_v3_2026-12-17.jsx`, pannello VR non toccato): **🎬 Gesti v36 → `gesti_v36_catalogo_v3`**, **🎬 R2 · Mi presento → `scena02_r2_sig_presento_v3`** ✅ verificati (aprono le scene giuste, console senza errori). Le versioni 14/12 restano con `?scene=gesti_v36_catalogo` / `?scene=scena02_r2_sig_presento`.
- Quest: `https://192.168.0.23:5173/test-v33.html?scene=gesti_v36_catalogo_v3` · `…?scene=scena02_r2_sig_presento_v3` ❓ da provare.

### 6.6 Confronto con la scheda di produzione (17/12)
`L8_GESTURE_v36_confronto_scheda_2026-12-17.jpg` (copia `making_of/2026-12-17_pc_confronto_scheda_sei_pose.jpg`): per ogni posa la figura della scheda (immagine AI estratta dal PDF, pagina 1) accanto al fotogramma reale della v36 dal catalogo v3, camera frontale ritagliata dalla testa al ginocchio, volto a riposo. Il PDF ha 3 pagine: 1 pose, 2 tempi di «Ciao… sono Lyra», 3 modulo «La prossima ripresa» (stesse sei pose, nessuna posa in più).

Differenze viste a confronto (💡 da giudicare):
- **03 Ti propongo**: la più lontana. Nella scheda la mano è aperta di lato, all'altezza del petto e fuori dalla sagoma; nella v36 il palmo resta davanti alla vita, vicino al corpo.
- **04 Due possibilità**: nella scheda entrambe le mani sono aperte e larghe all'altezza della vita; nella v36 la destra è davanti alla pancia e la sinistra più bassa, apertura più stretta.
- **01 Presenza**: nella v36 mani più staccate e più avanti sulla gonna.
- **02 Mi presento**: vicina; nella scheda le dita toccano il petto sotto la clavicola, nella v36 la mano resta un po' più bassa e staccata (davanti alle ciocche, scelta del 17/12).
- **05 Un dettaglio** e **06 Ci penso**: vicine (in 06 le dita della v36 restano un po' più lontane dal mento).
- In generale: la scheda ha volto sorridente e parlante, gonna più piena e simmetrica, capelli più voluminosi; la v36 ha volto a riposo (scelta del catalogo) e luce più scura.
