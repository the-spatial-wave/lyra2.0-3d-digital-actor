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
