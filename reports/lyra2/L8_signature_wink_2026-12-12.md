# L8 · Signature Wink: anteprime A–D · 12/12/2026

> GLB v36 · luce V4.1 · capelli V5.2 + `v1_ok_rifinito` · camera della scena `scena02_smirk_prova` a 13,9 s (primo piano 9:16).
> Fotogrammi congelati: tutti i morph vengono azzerati prima di ogni cattura e sono attivi solo i pesi della variante. Blink, Human e idle sono neutralizzati solo nella cattura.
> Nessun preset salvato, nessuna scena modificata, nessun GLB, nessuna modifica in Blender. **In attesa del giudizio artistico.**

Mosaico: `L8_signature_wink_ABCD_2026-12-12.jpg` (copia in `making_of/`).
- Riga 1: riferimento (Video 5, 7,71 s) · A · B · C · D.
- Riga 2: dettaglio dell'occhio sinistro e della guancia per A–D · D con la testa inclinata verso l'occhio aperto.

## Pesi (solo morph ARKit esistenti, `LYRA_Signature_Smile_Corrective` = 0)

| Morph | A attuale | B + Smirk | C | D |
|---|---|---|---|---|
| eyeBlinkLeft | 1 | 1 | 0,95 | 0,93 |
| eyeSquintLeft | – | – | 0,30 | 0,35 |
| cheekSquintLeft | 0,25 | 0,30 | 0,70 | 1,00 |
| cheekSquintRight | – | 0,09 | 0,06 | 0,10 |
| browDownLeft | 0,15 | 0,15 | 0,12 | 0,20 |
| mouthSmileLeft | 0,25 | 0,5625 | 0,80 | 1,00 |
| mouthSmileRight | – | 0,1875 | 0,12 | 0,18 |
| mouthDimpleLeft | – | 0,1875 | 0,35 | 0,50 |
| mouthStretchLeft | – | – | 0,10 | 0,18 |
| noseSneerLeft | – | – | 0,06 | 0,14 |
| eyeSquintRight | – | – | – | 0,18 |

A è l'occhiolino del lettore (`l8-p01-face.js`, ripreso dal video 1). B unisce A e `LYRA_Signature_Smirk` prendendo il valore più alto di ciascun morph.

## Osservazioni tecniche (il giudizio artistico è dell'utente)

- ✅ In tutte le varianti la bocca resta chiusa e i denti non si vedono. In C e D l'angolo sinistro di Lyra si alza in modo chiaro; il destro resta quasi fermo.
- ✅ La guancia sinistra sale in modo progressivo da A a D, senza cheekPuff e senza effetto palloncino.
- ⚠️ **Limite delle ciglia.** Con `eyeBlinkLeft` = 1, `eyeSquintLeft` sopra 0,3 fa uscire le ciglia superiori attraverso la palpebra chiusa. Abbassando la chiusura a 0,93–0,95 lo squint resta pulito fino a circa 0,30.
  - In D (0,35) si vede ancora qualche filo al centro.
  - Per il preset finale propongo `eyeSquintLeft` 0,30.
- ❓ **Limiti dei morph esistenti rispetto al riferimento:**
  1. La palpebra chiusa resta una linea quasi dritta. Nel riferimento è curva, "sorridente", spinta dal basso, e nessun morph ARKit lo ricrea.
  2. La piega nasolabiale non compare: mancano wrinkle e normal map dinamiche. `noseSneerLeft` alto deformerebbe il naso.
  3. Nel riferimento il sopracciglio sopra l'occhio chiuso scende in modo più marcato.

  Soluzioni possibili, oggi **non** in programma: un morph correttivo dedicato in Blender (come `LYRA_Signature_Smile_Corrective`), cioè un nuovo GLB; oppure una normal map dinamica.
- 💡 L'inclinazione della testa è stata fatta con `setTilt(-4)` del modulo P01, lo stesso verso del video. L'osso della testa ruota di circa 2,3°, il resto lo prende il collo, quindi nel fotogramma l'inclinazione è appena percepibile.

## Dinamica (dopo la scelta)

La sequenza richiesta è: Smirk −0,20 s; chiusura 0,10 s; tenuta 0,12–0,16 s; riapertura 0,15 s; Smirk +0,40 s; ritorno al riposo. Si può fare con le chiavi già presenti nel lettore, senza nuovi sistemi:
- traccia `volto` con un `preset` (`LYRA_Signature_Wink`, senza gli occhi);
- traccia `occhi` con `tipo: occhiolino` e `chiusura` 0,10 / `tenuta` 0,14 / `apertura` 0,15.

Va però verificato un punto: l'occhiolino del lettore aggiunge i suoi pesi fissi (guancia 0,25, sorriso 0,25, sopracciglio 0,15) e chiude l'occhio a 1. Con lo squint della variante scelta potrebbero tornare a vedersi le ciglia.

---

## Rifinitura finale (12/12): D → E / F e inclinazione della testa

L'utente ha scelto **D** come base. Il mosaico a sei riquadri più i dettagli è **`L8_signature_wink_DEF_testa_2026-12-12.jpg`** (copia in `making_of/`):
1. riferimento;
2. D;
3. E;
4. F;
5. F con la testa a −5° effettivi;
6. F con la testa a −8° effettivi.

L'ultima riga mostra i dettagli di occhio, guancia e angolo della bocca per D, E e F. Le condizioni sono le stesse delle catture precedenti: tutti i morph azzerati prima di ogni variante, blink automatico neutralizzato.

### Correttivo Signature nell'occhiolino (prova in memoria a 0 / 0,1 / 0,2 / 0,3 su D)
- ✅ Da 0,1 a 0,3 riempie la guancia alta e le labbra restano chiuse, senza denti visibili.
- ⚠️ È **bilaterale**: alza anche l'angolo destro della bocca e la guancia destra. A 0,3 lo Smirk diventa quasi simmetrico.
- Soluzione adottata: compensare il lato destro abbassando `mouthSmileRight` e `cheekSquintRight` (a 0 in F). Così l'asimmetria resta e il volume alto del Signature Smile si somma solo dove serve.
- Non ho usato `cheekPuff`. `cheekSquintLeft` era già a 1 in D (al limite) e non l'ho aumentato.

### Pesi

| Morph | D | E | F |
|---|---|---|---|
| eyeBlinkLeft | 0,93 | 0,94 | 0,94 |
| eyeSquintLeft | 0,35 | 0,30 | 0,30 |
| cheekSquintLeft | 1 | 1 | 1 |
| cheekSquintRight | 0,10 | 0,04 | 0 |
| LYRA_Signature_Smile_Corrective | 0 | 0,20 | 0,30 |
| mouthSmileLeft | 1 | 1 | 1 |
| mouthSmileRight | 0,18 | 0,08 | 0 |
| mouthDimpleLeft | 0,50 | 0,60 | 0,70 |
| mouthStretchLeft | 0,18 | 0,18 | 0,24 |
| mouthUpperUpLeft | – | – | 0,12 |
| noseSneerLeft | 0,14 | 0,14 | 0,18 |
| browDownLeft | 0,20 | 0,16 | 0,16 |
| browOuterUpLeft | – | 0,08 | 0,12 |
| eyeSquintRight | 0,18 | 0,18 | 0,18 |

### Inclinazione della testa
- ✅ **Misura**: è l'angolo della linea tra gli occhi (ossa `l_eye`/`r_eye` proiettate sulla camera). Valori negativi significano che l'occhio chiuso è più alto, come nel riferimento, dove la linea è a circa −11°.
- ⚠️ Con la scena aperta `setTilt` non ha effetto: la traccia `testa` della scena sovrascrive l'osso, e la linea resta a +3 ± 0,2° qualunque valore si passi. Il −4° del mosaico precedente era quasi invisibile per questo.
- ⚠️ La posa della scena a 13,9 s ha già **+3 / +3,8°** nel verso opposto, l'occhio chiuso più basso. Per ottenere **−5°** effettivi l'osso `head` ruota di **−8,8°** attorno all'asse della camera; per **−8°** effettivi di **−11,8°**. Il collo non si muove.
- 💡 Per la versione animata servirà una chiave nella traccia `testa` della scena, non `setTilt`.

### Osservazioni (il giudizio è dell'utente)
- 💡 F è la più vicina al riferimento. L'angolo sinistro sale verso lo zigomo, il destro resta morbido e quasi fermo, la fossetta e la guancia alta sono più evidenti, le labbra chiuse.
- E è una via di mezzo più delicata.
- 💡 A −8° la posa ricorda di più il riferimento; −5° è più sobrio.
- ❓ **Limiti che restano:**
  - la palpebra chiusa è dritta, cosa già accettata;
  - la piega nasolabiale si accenna appena tramite `noseSneerLeft` e il correttivo;
  - a squint 0,30 compare ancora, a tratti, un filo di ciglia sulla linea della palpebra, visibile solo nel dettaglio ingrandito.
- Nessun preset salvato (`LYRA_Signature_Wink` attende l'approvazione), nessuna scena modificata, nessun file protetto toccato.

---

## Provino animato (12/12): F, testa −5°

L'utente ha scelto **F con la testa a −5° effettivi** (riquadro 5 del mosaico).

### Preset
- **Nuovo `reports/lyra2/expr_presets/LYRA_Signature_Wink.json`** con i pesi della F (tabella sopra).
- L'inclinazione della testa non è nel preset: sta nella traccia `testa`.
- I preset precedenti (Smile, Smile_70, Smirk, Smirk_D, provino1) non sono stati toccati.

### Coordinamento delle tracce
Piccole estensioni opzionali, con backup in `web/lyra-slice/backup/*_pre_wink_2026-12-12.*`. Le scene esistenti non le usano, quindi si comportano come prima.

- **`l8-scene-player.js`:**
  - `escludi` sulla chiave `preset` della traccia `espressioni`: toglie dal preset i morph elencati. Qui toglie `eyeBlinkLeft`, così l'occhio non resta chiuso durante tutto lo Smirk.
  - `ampiezza` ed `extra` sulla chiave `occhiolino`.
  - Finestra `SCENE.blinkHold`, da 0,8 s prima a 0,6 s dopo l'occhiolino.
- **`l8-p01-face.js`:**
  - la chiusura dell'occhiolino è moltiplicata per `ampiezza`: 0,94 invece di 1;
  - con `extra: false` non aggiunge i contributi fissi (sopracciglio 0,15, guancia 0,25, sorriso 0,25), che arrivano già dal preset.
- **`test-v33.jsx`:**
  - durante `blinkHold` il blink automatico L7.5 viene rimandato, con lo stesso meccanismo del parlato;
  - pulsante PC **🎬 Prova Wink** e, nella scheda Scene della VR, «Prova Wink ▶/⏸» e «⏮ Prova Wink».
- Ho corretto subito un mio errore durante l'implementazione: un conflitto di nome di variabile in `eyesAt`. Mentre c'era, si bloccavano i fotogrammi delle scene con occhiolino.

### Scena `public/scene/signature_wink_prova.json` (5 s, senza parlato)
- **Configurazione:** v36, luce V4.1, capelli V5.2 con `v1_ok_rifinito`, camera 9:16 in primo piano (come il finale della SCENA 02), posa `P01_B1_R22`.
- **Volto:**
  - riposo fino a 1,00 s;
  - da 1,00 a 1,60 s il preset sale al 75 %;
  - da 1,60 a 1,80 s arriva al 100 %, la guancia piena;
  - da 2,19 a 2,65 s scende all'85 %;
  - da 2,65 a 3,60 s torna al riposo.
- **Occhio:** occhiolino sinistro a 1,80 s, con chiusura 0,10 s, tenuta 0,14 s, riapertura 0,15 s, ampiezza 0,94, `extra: false`.
- **Testa:** `incl` −4,9 tra 1,00 e 1,80 s, poi ritorno a 0 tra 2,65 e 3,60 s.

### Verifica (PC)
- ✅ **Culmine (1,95 s)**: i pesi letti dalla mesh sono esattamente quelli della F, con `eyeBlinkLeft` a 0,94 e l'occhio destro aperto (0). Il fotogramma coincide con il riquadro 5 del mosaico.
  - Unica differenza: lo sguardo dell'occhio aperto, che nella scena segue la camera.
  - Le labbra restano chiuse (`jawOpen` 0 in tutta la scena) e le ciglia sono pulite al culmine.
- ✅ **Inclinazione effettiva al culmine**, su tre riproduzioni: da −4,2° a −5,4°, cioè circa −5°. Il naturale movimento della testa aggiunge circa ±0,7°.
  - Relazione misurata: `incl` sposta la linea degli occhi quasi 1:1.
- ✅ **Blink automatici:** a 0,8 s, prima dello Smirk, e dopo 3,3 s; mai sopra l'occhiolino.
- ✅ **Ritorno a riposo:** a 4,5–5 s i pesi tornano quelli del riposo e la testa torna a circa 0°.
- ✅ **Play e Replay** (restart più volte): stesso andamento, palpebra a 0,94 per tutta la tenuta.
- ✅ **Esportazione:** `reports/lyra2/video/L8_signature_wink_provino_2026-12-12.mp4`, MP4 1080×1922, 5,08 s, 3,5 MB, senza audio perché la scena non ha parlato.
- 🎞️ Fotogrammi: `L8_signature_wink_provino_animato_2026-12-12.jpg` (copia in `making_of/`).
- ❓ Non ancora provato sul Quest.

In attesa del giudizio artistico definitivo.

## Prova sul Quest (video 38, 12/12 mattina)

- Video `Desktop\VARIEEE\38-com.oculus.vrshell-20261212-080332-0.mp4` (2 min 36 s, HEVC), fotogrammi estratti con PyAV (`docs/scripts/L8_ritagli_video.py`).
- Scene provate (lette dal tabellone): Signature R2 (FPS 48–51), Prova Smirk (57), Scena 02 R2 sulla v35 (58), **Prova Wink due volte (55)**, Catalogo regia fino alla riga 12 «Signature Wink» (59–62). Pannello a schede e «Lyra vicina» funzionanti.
- ❗ **Occhiolino sul Quest**: alle due riproduzioni (65,5 s e 70,6 s) si chiudono **entrambi gli occhi** per ~0,15 s, come un blink, invece del solo sinistro. Sul PC, nella stessa pagina con `&vr=1`, le palpebre della mesh durante l'occhiolino sono sx 0,94 / dx 0,00 (misurate a ogni fotogramma). Nel codice non c'è un percorso diverso per la VR. Nel catalogo l'occhiolino della riga 12 non è inquadrato nel video.
- Diagnosi aggiunta (solo pagina di prova, backup `backup/test-v33_pre_diag_wink_quest_2026-12-12.jsx`): la seconda riga del tabellone VR mostra `wink#N sx … dx …` = valori massimi delle palpebre della mesh Genesis9 durante l'ultimo occhiolino. Serve una nuova prova sul Quest per capire se il problema è nei pesi (dx alto) o nel rendering del visore (dx ≈ 0).
- Video 39 (12/12, 16 s): la riga `wink#` non compariva perché il tabellone VR è largo 512 px e la seconda riga era già piena (testo tagliato). Spostata al posto della riga del microfono mentre una scena è aperta. Prova sul Quest da ripetere.
- **Video 40 (12/12, 24 s) ✅**: due riproduzioni della Prova Wink, tabellone `wink#1` e `wink#2` = **sx 0,94 · dx 0,00**; nei fotogrammi si chiude **solo l'occhio sinistro** (10,87–11,14 s), l'altro resta aperto; FPS 58–71. L'occhiolino funziona sul Quest. La chiusura doppia del video 38 non si è ripetuta (❓ causa non individuata; nel codice non c'è un percorso diverso per la VR e l'altro occhio è sempre limitato a 0,12 durante l'occhiolino). Diagnosi tolta: `test-v33.jsx` ripristinato dal backup.
