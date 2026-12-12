# L8 — Performance 01: analisi del video 5 e piano (2026-12-03)

> **Stato**: SOLO ANALISI E PIANO. Non è stato implementato nulla: codice, GLB, Blender e viewer non sono stati toccati. I servizi 5180/5181 sono fermi.
> **Riferimento**: `references/moodboard/video/lyra2_ref_video5_turnaround.mp4`, identico a `Desktop\5-.mp4` (SHA-256 `d6bbe2624873e04c`). Finora il video era stato usato solo per l'aspetto (fronte, pelle): l'analisi dei comportamenti è nuova.
> **Legenda**: ✅ verificato sui fotogrammi o nel codice · 💡 deduzione o proposta · ❓ non ricostruibile con certezza.

---

## 1. Il video

| Dato | Valore ✅ |
|---|---|
| Durata e formato | 10,0 s · 24 fps · 240 fotogrammi · verticale 480×848 · H.264 |
| Origine | 💡 Video generato da AI: logo "✦" in basso a destra e incoerenze tipiche (vedi §2.4). **La sua "fisica" è un indizio debole**: va imitata l'intenzione, non ogni dettaglio |
| Personaggio | Lyra: capelli corallo-pesca, abito nero, décolleté. Coincide con il nostro design |
| Metodo d'analisi | Fotogrammi estratti con PyAV, già presente in `tools/venv_stt` (niente installato): panoramica ogni 0,5 s; rotazione e primo piano ogni 0,125 s; occhiolini e avvicinamento a 24 fps (tutti i fotogrammi); tono dello sfondo per fotogramma. Script: `docs/scripts/L8_estrai_fotogrammi.py`, `docs/scripts/L8_ritagli_video.py` |

### 1.1 Fotogrammi di riferimento (in `reports/lyra2/`)
| File | Contenuto |
|---|---|
| `L8_P01_video5_panoramica_0-10s_passo0.5s_2026-12-03.png` | Tutto il video, 20 fotogrammi |
| `L8_P01_video5_A_frontale_0-3s_2026-12-03.png` | Posa iniziale, ogni 0,25 s |
| `L8_P01_video5_G_sorriso_volto_0-3.5s_2026-12-03.png` | Volto ritagliato: nascita del sorriso |
| `L8_P01_video5_B_rotazione_3-5.9s_2026-12-03.png` | Giro di 360°, ogni 0,125 s |
| `L8_P01_video5_C_pensiero_6-7s_2026-12-03.png` | Posa "pensierosa", mano al mento |
| `L8_P01_video5_F_avvicinamento_24fps_6.6-7.6s_2026-12-03.png` | Mano che lascia il mento, avvicinamento della camera |
| `L8_P01_video5_D_primopiano_occhiolino_7.1-10s_2026-12-03.png` | Primo piano: occhiolini e sorriso finale |
| `L8_P01_video5_E_occhiolini_24fps_7.4-9.05s_2026-12-03.png` | Occhi a 24 fps |
| `L8_P01_video5_tono_sfondo_3.4-6.6s.txt` | Tono degli angoli dello sfondo per fotogramma |

---

## 2. Analisi

### 2.1 Camera, inquadratura, tagli (da separare dall'avatar)

| Intervallo | Camera | Prova |
|---|---|---|
| 0–2,0 s | Fissa, figura intera frontale | ✅ |
| 2,0–3,5 s | Leggero avvicinamento: la figura si ingrandisce di poco | ✅ confronto 0,00 / 2,50 / 3,00 |
| **3,6–6,4 s** | **Orbita di ~360° attorno a Lyra** (verso: da destra verso il retro) | 💡 quasi certo: il tono degli angoli dello sfondo cambia durante il giro (sinistra 188 → 166 → 195, destra 194 → 166 → 192). Con la camera ferma e l'avatar su un piatto girevole lo sfondo resterebbe costante. Lyra quindi **non gira su se stessa**: è la camera che le gira intorno |
| 6,4–6,9 s | Fissa, frontale | ✅ |
| **6,9–7,6 s** | **Avvicinamento rapido** dalla figura intera al primo piano (busto e testa) | ✅ È **continuo, non un taglio**: il picco di differenza a 7,08 s viene dal braccio che si muove insieme alla camera, la posa resta continua |
| 7,6–10,0 s | Primo piano quasi fisso, minimo avvicinamento | ✅ |

**Conseguenza**: nel visore la camera è l'utente, quindi le tracce di camera valgono **solo per il PC** (video o registrazione). Sul Quest si possono riprodurre soltanto le azioni dell'avatar.

### 2.2 Timeline delle azioni dell'avatar

| # | Tempo | Corpo e braccia | Volto e testa |
|---|---|---|---|
| **S1** | 0,0–2,0 | In piedi frontale, peso centrato. Piedi alla larghezza delle anche, punte appena aperte, **fermi**. **Braccia distese lungo i fianchi**, staccate di poco dalla gonna, palmi verso le cosce, dita rilassate. Micro-movimenti appena percettibili (respiro) ❓ | Neutra con un accenno di sorriso a bocca chiusa; sguardo in camera; testa diritta |
| **S2** | 2,0–3,5 | Invariati | **Sorriso progressivo**: labbra che si aprono a 2,25 s, sorriso con denti da 2,5 s, pieno a 2,75–3,5 s. Occhi socchiusi dal sorriso (guance alzate) |
| **S3** | 3,6–5,5 | **Ferma** (la camera orbita). Nessun passo distinguibile: i piedi restano nello stesso punto ❓ (a 4,0–4,4 s un piede sembra un po' avanti, ma potrebbe essere la prospettiva) | Sorriso tenuto fino al profilo (4,5 s), poi non visibile |
| **S4** | 5,5–6,0 | Mentre è di spalle, il **braccio destro sale verso il volto** e il sinistro si piega davanti alla vita | Non visibile |
| **S5** | 6,0–6,9 | **Posa pensierosa**: nocche e indice della mano destra sotto il mento; avambraccio sinistro orizzontale davanti alla vita, a sostenere il gomito destro (che poggia sulla mano o sul polso sinistro) | Sorriso sparito: **espressione pensierosa**, neutra, labbra chiuse. Sguardo in camera, testa appena inclinata ❓ |
| **S6** | 6,9–7,1 | La mano destra **lascia il mento** e scende davanti al petto (piccolo gesto, indice semi-teso); il braccio sinistro si scioglie | Accenno di sorriso |
| **S7** | 7,1–7,4 | Braccia che tornano lungo i fianchi; durante l'avvicinamento la figura sembra venire avanti ❓ (avvicinamento della camera o passo: indistinguibile) | Sorriso a bocca chiusa, testa leggermente inclinata |
| **S8** | 7,42–8,0 | Fuori quadro (primo piano) | **Occhiolino 1 con l'occhio SINISTRO di Lyra** (a destra nell'immagine): inizia a 7,42, chiuso 7,50–7,88, si riapre 7,92–8,04. Sorriso asimmetrico a bocca chiusa (angolo sollevato dal lato dell'occhiolino), sopracciglio dello stesso lato abbassato, testa inclinata verso quel lato |
| **S9** | 8,04–8,92 | — | **Occhiolino 2 con l'occhio DESTRO** (a sinistra nell'immagine): chiuso 8,12–8,79, riapre 8,83–8,92. Sorriso a bocca chiusa tenuto, testa inclinata dall'altra parte |
| **S10** | 8,92–10,0 | — | **Sorriso aperto con denti**, progressivo (9,0 → 9,3 pieno), occhi aperti e socchiusi dal sorriso, testa diritta, sguardo in camera. **Nessun ritorno alla neutralità**: il video finisce sul sorriso |

### 2.3 Dettagli del corpo richiesti
- **Equilibrio e peso**: centrato per tutto il video; nessun trasferimento di peso evidente ✅. Bacino e busto fermi: le rotazioni viste sono della camera 💡.
- **Piedi**: fermi, punte appena aperte. Tacchi: nessun sollevamento visibile ✅.
- **Spalle**: rilassate. Durante S5 la spalla destra si alza appena con il braccio ❓.
- **Transizioni**: S4 (braccio dietro, mentre è di spalle) e S6–S7 (scioglimento della posa) sono rapide, circa 0,4–0,5 s.
- **Mano sul volto**: sì, in S5 (contatto con il mento) ✅.

### 2.4 Elementi non ricostruibili con certezza (❓)
1. Rotazione propria dell'avatar contro orbita della camera: l'orbita è la lettura più probabile, ma non è dimostrabile al 100 %.
2. Eventuale passo avanti a 7,1–7,3 s.
3. Respiro e micro-ondeggiamenti in S1: sotto la risoluzione del video, e un movimento della camera di pochi pixel non si distingue.
4. Blink spontanei in S1–S2: a 4 fps non se ne vedono; a 24 fps non è stato controllato.
5. **Due occhiolini su occhi diversi**, con l'inclinazione della testa che si inverte: possibile "artefatto" del video generato. 💡 Intenzione probabile: un occhiolino complice seguito da un sorriso aperto. **Decide l'utente** (§10).
6. La posizione esatta delle dita sotto il mento e del gomito sul braccio sinistro (parzialmente coperti).

---

## 3. Inventario delle capacità esistenti

| Comportamento del video | Cosa c'è già | Stato | Classe |
|---|---|---|---|
| GLB e rig | v33: catena spalla → braccio → avambraccio → mano, twist, polso, dita, pollice, coscia | 🧪 v33 non promossa; uso autorizzato per L8 | — |
| S1 respiro, micro-movimenti, blink, sguardo | `alive.js` (sguardo, respiro, testa, blink) + Human Blink | ✅ approvati | **Già implementato** |
| S1 braccia lungo i fianchi | `pose()` può farlo (swing, inward, roll, polso). C'è il pulsante diagnostico "Braccia giù". **Ma** il report del 27/11 dice: «braccia lungo i fianchi impossibili senza modificare la gonna» | ⚠️ limite noto | **Da adattare** (§9, rischio R1) |
| S2 sorriso progressivo | E1/E3 (sorriso) + Human Volto + sorriso dopo il parlato "Video 1 — Distanza" | ✅ / provvisorio | **Da adattare**: serve una crescita guidata nel tempo, non legata al parlato |
| S3 giro | Nessuno. Sul PC: camera della pagina di prova (OrbitControls) ❓ da verificare se esiste un percorso di camera | — | **Mancante** (traccia di camera solo PC) |
| S4–S5 posa pensierosa, mano al mento | `pose()` per lato + controllo collisioni (capsule e vertici) + `computePostures()` (ricerca offline) | 🟢 strumenti verificati | **Da adattare**: posa nuova, con contatto mano-mento senza IK |
| S5 espressione pensierosa | E0 neutra · E5 (sguardo) · Human Volto (sopracciglia) | ✅ | **Già implementato** (scelta della ricetta) |
| S6 gesto della mano | `pose()` + dita (`curl`, `casc`) | 🟢 | **Da adattare** (una posa intermedia) |
| Transizioni tra pose | `setPosture`/`stepPosture`: slerp di **tutte** le articolazioni insieme, ~1,2 s, quaternioni **locali** ✅ | ✅ approvate per A1–A3 | **Da adattare**: servono durata per passo e ritardo tra le articolazioni (spalla → gomito → polso → dita) |
| S8–S9 occhiolino | Morph ARKit `eyeBlinkLeft`/`eyeBlinkRight` separati ✅; nel video 1 l'occhiolino è già analizzato (170 ms, `browDown` 0,15 e `cheekSquint` 0,25 dello stesso lato), mai implementato | 💡 | **Mancante**: ma durano ~0,4 e ~0,7 s, molto più del video 1 |
| S8–S9 sorriso asimmetrico | Microasimmetria del passo 3a (Video 1) + morph `mouthSmileLeft/Right` separati | 🟢 | **Da adattare** (asimmetria più marcata e su comando) |
| S8–S9 inclinazione della testa | Cenni e inclinazione di `speech-life` (solo durante il parlato) · testa di `alive.js` | ✅ | **Da adattare**: un'inclinazione su comando |
| S10 sorriso aperto | E1/E3 + bocca emotiva 3b (che vale durante il parlato) | ✅ / provvisorio | **Già implementato** (ricetta con denti) ❓ da verificare quanto si avvicina |
| Riproduzione con un solo comando | Il ciclo "▶ Verifica 3a/3b" è già una piccola timeline a fasi | 🟢 | **Da adattare** (stesso schema) |
| Sincronizzazione con Sara | Player con orologio della timeline | ✅ | Fuori da Performance 01 (passo successivo) |

**Comportamenti completamente mancanti**: occhiolino su comando · posa "mano al mento" · transizioni a stadi · timeline della performance (un comando) · traccia di camera per il PC.

---

## 4. Valutazione di Fable (consulenza del 03/12, 💡)

| Strategia | Giudizio |
|---|---|
| **Procedurale sulle ossa** | Va bene per respiro e micro-movimenti, che **ci sono già**. Non sa raggiungere un bersaglio intenzionale come la mano al mento |
| **Pose parametrizzate con interpolazione** | ✅ **Consigliata**. `pose()` e le transizioni esistono già; ogni posa si controlla contro le collisioni; costo nullo sul Quest; è un dato semplice, quindi riutilizzabile da un futuro "regista". Per non sembrare robotica servono curve con accelerazione e decelerazione, articolazioni sfasate e pose di passaggio |
| **Clip di animazione** | Le più naturali per un giro a passi o un trasferimento di peso, ma richiedono lavoro in Blender o nuovi download. L'idle Mixamo ha già dovuto azzerare le braccia per i contatti con la gonna. **Non servono per questi 10 s** |
| **Ibrida** | È già l'architettura approvata (clip + strati). L'unica cosa nuova è una **piccola timeline** sopra |

**Trappole da evitare** (indicate da Fable e verificate nel codice dove possibile)
- `pose()` lavora su assi mondo: le pose vanno calcolate con Lyra frontale e salvate come quaternioni locali. ✅ `buildFixed()` già lo fa.
- **Mano al mento senza IK**: la testa di `alive.js` e l'idle muovono il mento, quindi la mano "scivola". Soluzioni: smorzare la testa durante la tenuta (dalla pagina di prova, `alive.js` è protetto), lasciare 1–2 cm d'aria, oppure calcolare la posa offline come `computePostures()`.
- **Collisioni anche durante le transizioni**, non solo nelle pose finali (il braccio sale mentre è di spalle).
- **Occhiolino**: va scritto dopo il blink nella pagina di prova, sospendendo il blink periodico; le chiusure del video sono lunghe.
- **Gambe e bacino fermi** in Performance 01: così l'appoggio sui tacchi resta corretto per costruzione.
- **Camera**: solo per il PC. Nel visore la camera è l'utente.

---

## 5. Strategia tecnica consigliata (💡)

**Pose chiave su una timeline, sopra i livelli esistenti.** Niente clip nuove, niente libreria IK, nessuna modifica ai file protetti.

```
performance (dati)  →  piccolo player nella pagina di prova (test-v33.jsx o modulo nuovo)
  ├─ braccia:  pose chiave (quaternioni locali da pose()) + transizione a stadi con easing
  ├─ volto:    ricette E0–E7 / Human + occhiolino (eyeBlink di un lato) + sorriso asimmetrico
  ├─ testa:    inclinazione additiva su comando (come gli strati di speech-life)
  └─ camera:   percorso solo PC (avvicinamento, orbita); spento in VR
```

Ogni comportamento è una voce con `t`, `durata`, `tipo` e parametri: si attiva da solo, si combina con gli altri, e la sequenza completa parte con un comando. In seguito il formato si allinea al contratto attrice/regista, senza integrare ora nulla.

---

## 6. Piano Performance 01: comportamenti

| ID | Intervallo | Descrizione | Ossa / morph | Si riusa | Manca | Metodo | Difficoltà / rischio | Validazione |
|---|---|---|---|---|---|---|---|---|
| **B1 Posa d'apertura** | 0–3,6 · 7,1–7,4 | Braccia lungo i fianchi, palmi verso le cosce | upperarm, forearm, hand, dita | `pose()`, controllo collisioni, "Braccia giù" | Posa senza contatti con la gonna | Posa chiave (ricerca offline se serve) | **Alta** (gonna, R1) | 0 vertici dentro l'abito; confronto con il fotogramma 1,0 s |
| **B2 Sorriso progressivo** | 2,0–3,5 | Neutro → sorriso con denti in ~1,2 s | mouthSmile, cheekSquint, jawOpen leggero, mouthUpperUp | E1/E3, Human Volto | Crescita su comando con curva | Rampa tra due ricette | Bassa | Mosaico accanto ai fotogrammi 2,0 / 2,5 / 3,0 |
| **B3 Mano al mento** | 5,5–6,9 | Destra al mento, sinistra davanti alla vita | entrambe le braccia, polso, dita | `pose()`, collisioni, `computePostures()` | La posa; testa ferma durante la tenuta | Posa chiave + ricerca offline + smorzamento della testa | **Alta** (contatto senza IK, R2) | Distanza mano-mento 0–15 mm misurata; 0 contatti con il busto |
| **B4 Espressione pensierosa** | 6,0–6,9 | Sorriso spento, sguardo in camera | ricetta E0 + sopracciglia | E0–E7, Human Volto | — | Cambio di ricetta | Bassa | Confronto con il fotogramma 6,5 s |
| **B5 Scioglimento + gesto** | 6,9–7,4 | La mano lascia il mento, scende al petto, poi lungo il fianco | braccia, dita | `pose()` | Posa di passaggio + transizione a stadi | Via-pose + transizione sfasata | Media | Nessun contatto lungo la transizione (campioni ogni 50 ms) |
| **B6 Occhiolino** | 7,42–8,04 (e 8,04–8,92 ❓) | Un occhio chiuso ~0,4 s (il secondo ~0,7 s) | eyeBlinkL/R, browDown, cheekSquint, mouthSmile di un lato | Chiusura esatta del passo 1, parametri del video 1 | Comando occhiolino (lato, durata) | Strato facciale dopo il blink | Bassa tecnica, **rischio caricatura** | Palpebra chiusa del tutto; l'altro occhio resta aperto; confronto a 7,6 e 8,4 s |
| **B7 Sorriso asimmetrico** | 7,4–8,9 | Bocca chiusa, angolo alzato dal lato dell'occhiolino | mouthSmileL/R, cheekSquint | Microasimmetria del passo 3a | Ampiezza su comando | Pesi per lato | Bassa | Mosaico accanto ai fotogrammi |
| **B8 Inclinazione della testa** | 7,4–8,9 | Inclinazione laterale lenta, verso il lato dell'occhiolino | neck, head | Strato additivo di speech-life (schema) | Inclinazione su comando | Strato additivo nella pagina di prova | Bassa | Angolo misurato; nessuno scatto (passo per fotogramma ≤ limiti di L7.5) |
| **B9 Sorriso aperto finale** | 8,9–10 | Sorriso con denti, occhi socchiusi | ricetta E1/E3 | E1/E3, Human | Rampa | Come B2 | Bassa | Fotogrammi 9,3 / 9,8 s |
| **B10 Camera (solo PC)** | 2–3,5 · 3,6–6,4 · 6,9–7,6 | Avvicinamento lieve, orbita 360°, avvicinamento rapido al primo piano | camera | Camera della pagina di prova ❓ | Percorso di camera | Interpolazione di posizione e bersaglio | Media | Inquadrature simili ai fotogrammi; in VR spento |
| **B11 Timeline completa** | 0–10 | Un comando → B1…B10 nei tempi del video | — | Schema dei cicli "Verifica 3a/3b" | Player della performance | Lista di eventi dati | Media | Riproduzione su PC con registrazione accanto al video; poi Quest |

**Fuori da Performance 01**: passi, trasferimento del peso, rotazione propria dell'avatar (salvo tua scelta, §10), sincronizzazione con Sara (passo successivo: la timeline potrà ancorare gli eventi a parole e pause).

---

## 7. Percorso minimo di implementazione (proposto, da approvare passo per passo)

1. **P01-0 Pose statiche**: mosaico delle varianti B1 e B3 su v33, accanto ai fotogrammi del video, con il conteggio dei contatti. **Nessuna animazione.** È il primo esperimento (§10).
2. **P01-1 Volto su comando**: occhiolino, sorriso asimmetrico, inclinazione della testa, rampe di sorriso (B2, B4, B6–B9) come pulsanti singoli.
3. **P01-2 Transizioni a stadi**: B3 ↔ B1 con via-pose, controllo delle collisioni lungo il percorso.
4. **P01-3 Timeline**: "▶ Performance 01" su PC, con camera B10, più un mosaico di confronto con il video.
5. **P01-4 Quest**: stessa performance senza camera; FPS e leggibilità a ~1,5–2 m.
6. (Dopo, Priorità 2) ancoraggio al parlato di Sara.

---

## 8. Rischi

| # | Rischio | Mitigazione |
|---|---|---|
| **R1** | **Braccia lungo i fianchi contro gonna svasata**: secondo il report del 27/11 è impossibile senza toccare la gonna. Nel video le braccia restano giù per oltre metà del tempo | Il mosaico P01-0 misura le alternative: (a) braccia appena allargate (swing 8–15°), mani appena fuori dalla gonna, come nel video; (b) A1 approvata come posa d'apertura; (c) modifica della gonna, **solo se la chiedi tu** |
| **R2** | Mano al mento senza IK: scivolamento o compenetrazione | Ricerca offline, 1–2 cm d'aria, testa smorzata durante la tenuta |
| R3 | Transizioni robotiche (tutte le articolazioni insieme) | Sfasamento spalla → gomito → polso → dita, easing, via-pose |
| R4 | Occhiolino caricaturale | Ampiezze del video 1; scelta dell'utente sul secondo occhiolino |
| R5 | Il video generato contiene incoerenze | Imitare l'intenzione; ogni scostamento va dichiarato |
| R6 | Orbita della camera non riproducibile in VR | Traccia di camera solo PC; in VR, se vuoi, giro dell'avatar (scelta tua) |
| R7 | FPS in passthrough già bassi (33–79) | Le pose costano ~0; misura sul Quest in P01-4 |

**Criteri di validazione generali**
- ✅ Hash invariati per GLB, rig, file protetti e viewer ufficiale.
- 0 vertici delle braccia dentro l'abito, in pose e transizioni.
- Mosaici accanto agli stessi istanti del video.
- Test di regressione L7.5, Human e C0/C1 superati.
- FPS sul Quest ≥ 72 in ambiente virtuale.

---

## 9. Note sul perimetro
- Nessuna clip nuova, nessuna libreria di animazioni generiche: solo B1–B11.
- File protetti (`alive.js`, `speech-life.js`, `human-face.js`, `lipsync*.js`, `App.jsx`) non si toccano: ogni strato nuovo vive nella pagina di prova o in un modulo nuovo.
- Intelligence Studio non si apre. Il formato degli eventi resta semplice, così un regista futuro potrà comandarlo.

---

## 10. Primo esperimento proposto: P01-0 "Pose statiche" (non avviato)

**Cosa**: con Lyra v33 nella pagina di prova (servizi vocali spenti), calcolo solo pose statiche e le confronto con il video in un mosaico.
- **B1**, 3–4 varianti: braccia giù con swing 8 / 12 / 15°, palmi verso le cosce, più la A1 approvata come alternativa.
- **B3**, 2–3 varianti di mano al mento, dalla ricerca offline.
- Per ogni variante: contatti misurati (vertici dentro l'abito, distanza mano-mento) e fotogramma del video allo stesso istante (1,0 s e 6,5 s).

**Costo**: nessuna installazione; nessun file protetto toccato; solo funzioni di prova e un mosaico. **Uscita**: scegli tu la posa d'apertura e la posa pensierosa. Solo dopo si passa alle animazioni.

**Decisioni che ti chiederò**
1. Posa d'apertura: braccia giù leggermente allargate (fedele al video) o A1 (già approvata)?
2. Occhiolino: uno solo (complice) o due su occhi diversi come nel video?
3. Il giro di 360°: solo come camera sul PC, oppure anche come giro dell'avatar in VR?
4. Finale: restare sul sorriso, come nel video, o tornare alla neutralità (aggiunta nostra)?
