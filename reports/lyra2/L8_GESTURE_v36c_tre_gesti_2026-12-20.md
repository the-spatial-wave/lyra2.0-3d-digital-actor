# L8 — Gesture v36c: tre gesti nuovi dalla scheda dell'utente (20/12/2026)

> Richiesta: aggiungere al catalogo i gesti della scheda fornita in chat: **Custodisci lo spazio** (su «controllo», palmi uno verso l'altro), **Apri il passaggio** (su «pubblico», dal centro verso l'esterno), **Tre fasi** (su «tre», indice, medio e anulare). Prima fase della scelta 2 (gesti proposti automaticamente dal copione): la proposta automatica viene dopo l'approvazione di questi gesti.

## 1. File

| File | Cosa |
|---|---|
| `web/lyra-slice/public/scene/gesti.json` | **solo aggiunte** (backup `backup/gesti_pre_v36c_2026-12-20.json`): 4 pose `G36c_*`, 6 gesti `v36c_*`, `nota_v36c`. Pose e gesti precedenti identici (controllo `deepStrictEqual` su tutte le voci) |
| `web/lyra-slice/public/scene/gesti_v36c_catalogo.json` | **nuovo catalogo di prova**, 26,3 s, senza voce: i 3 gesti prima frontali, poi di tre quarti (camera del catalogo B), con testa, occhi e volto |
| `reports/lyra2/L8_GESTURE_v36c_tavola_2026-12-20.jpg` | tavola: Presenza B + 3 gesti in tenuta, frontale e tre quarti (fotogrammi reali del catalogo) |

(Stato del mattino, aggiornato in §6.) Nessuna modifica a GLB v36, lettore, `test-v33.jsx`, moduli della scheda (`gesti_moduli_v36b.json`), catalogo B, riprese salvate. I gesti nuovi **non** compaiono ancora nel menu di Produzione: li aggiungo ai moduli della scheda dopo l'approvazione.

## 2. I tre gesti

Come i v36b: partenza e rientro in **Presenza B**, andamento a scatto minimo, dita per ultime.

| # | Gesto | Corpo | Testa / occhi / volto (catalogo) | Stato |
|---|---|---|---|---|
| 07 | Custodisci lo spazio `v36c_custodisci` (0,8 s · rilascio 0,8 s) | due mani davanti alla vita, appena sopra la cintura, **palmi uno verso l'altro** (normale ±0,99), ~27 cm fra i polsi; polso esteso (−30) perché le dita puntino avanti; dita morbide a C; busto avanti 1° | sguardo caldo 0,8 mentre le mani salgono, cenno 2° all'arrivo | IMPL. · VERIF. PC · DA APPROVARE |
| 08 | Apri il passaggio `v36c_apri` (0,9 s · 0,85 s) | la destra passa **dal centro** (posa di controllo `G36c_apri_via`, palmo in su davanti al busto) e si apre **verso l'esterno**: braccio disteso, mano all'altezza della cintura ~38 cm dal centro, palmo in su; busto avanti 0,5° e girato 3° verso la mano | lo sguardo accompagna la mano (8°) e torna sull'interlocutore; testa gira 3°; sguardo caldo | IMPL. · VERIF. PC · DA APPROVARE |
| 09 | Tre fasi `v36c_tre` (0,7 s · 0,8 s) | destra accanto alla spalla, palmo verso la camera (0,86); **indice, medio e anulare tesi**, mignolo chiuso e pollice sopra (`casc` 0/0/0/1, curl 85, pollice 45 + opposizione 45); le dita si aprono per ultime (+0,2 s) | testa 2° verso la mano, accento del sopracciglio quando le dita si aprono | IMPL. · VERIF. PC · DA APPROVARE |

Volto solo con preset **senza morph della bocca** (`sguardo_caldo`, `sopracciglio`): usabili anche nel parlato.

## 3. Collisioni (✅ PC)

Catalogo intero, **509 campioni ogni 0,05 s** (entrate, tenute e rientri, frontale e tre quarti):

- **Capsule braccio/avambraccio/mano ↔ abito e busto: 0 ovunque.**
- **Compenetrazione dei vertici: 0 entro 3 cm dalle superfici, confermata a vista.** La misura a griglia (`penetration()`, celle da 2 cm) segnala 14 istanti (1 vertice per lato, 6–8 mm, Custodisci a metà entrata e a metà rilascio); il **controllo esatto** (vertice più vicino fra tutti i 23 mila vertici di abito, busto e gambe nella posa corrente) dà **0 in tutti i 14**: falso positivo della griglia, che a volte prende un vertice che non è il più vicino. Il fotogramma è stato guardato anche di lato: braccia vicine alla cintura, nessuna intersezione.
- Tre fasi: la prima versione (spalla 25 / inward 30 / roll −20) appoggiava 1 vertice sul fianco a 2,2 mm (soglia 2 mm): corretta a 22 / 25 / −25 → 0, mano un poco più alta.
- Braccio ↔ capelli (ciocche sulla spalla, categoria già accettata): Presenza B 68, **Custodisci 224**, Apri 148, Tre fasi 86 (v36b: fino a 181 con Ci penso). Custodisci è il valore più alto finora: da guardare sul visore.

## 3b. Varianti più vicine alla scheda (scelta dell'utente 20/12: Custodisci B e Apri B, vedi §6)

Tavola `reports/lyra2/L8_GESTURE_v36c_varianti_2026-12-20.jpg` (pose ferme, frontale e tre quarti). Tutte e quattro: griglia, controllo esatto e capsule con abito/busto a 0.

| Variante | Differenza | Note |
|---|---|---|
| Custodisci **A** (nel catalogo) | mani ~8 cm sopra la cintura (polso 1,32 m) | fra le punte dei capelli nella vista frontale; contatto braccio ↔ capelli più alto (224) |
| Custodisci **B** | mani **sulla cintura** (1,26 m), come nella scheda: spalla 10 / inward 40 / gomito 60 / roll 30 / torsione ∓70 | palmi uno verso l'altro (1,0) |
| Apri **A** (nel catalogo) | braccio quasi teso (gomito 10°) | |
| Apri **B** | **gomito piegato**, braccio più vicino al corpo, avambraccio in fuori, come nella scheda: spalla 15 / inward 50 / gomito 40 / roll −40 / torsione 120 | palmo in su 0,89 |

Movimento controllato: Apri passa dal centro con il palmo in su (fotogramma a 5,4 s) e poi si apre verso l'esterno ✅. Il Repertorio → Gesti elenca ancora solo i 5 gesti v36b (elenco fisso): il catalogo v36c si apre per ora dall'indirizzo.

## 4. Link

- Catalogo: `http://localhost:5174/test-v33.html?scene=gesti_v36c_catalogo`
- Quest: `https://<IP del PC>:5173/test-v33.html?scene=gesti_v36c_catalogo`

## 5. Da verificare / decidere

- ❓ Quest: leggibilità delle tre dita a distanza e FPS del catalogo.
- ❓ Tre fasi con «uno / due» (contare a voce): oggi c'è solo il tre.
- Dopo l'approvazione: moduli della scheda per i 3 gesti (tempi di volto, testa e occhi come nel catalogo), poi la proposta automatica dei gesti (scelta 2).

## 6. Aggiornamento 20/12 (2): scelte B, gesti selezionabili, ripresa parlata

> Scelta dell'utente: **Custodisci B**, **Apri B**, **Tre fasi** (versione corretta). Le A restano solo per il confronto nel catalogo.

**File**

| File | Cosa |
|---|---|
| `public/scene/gesti.json` | `G36c_custodisci` e `G36c_apri` ora sono le **B**; le A restano come `G36c_custodisci_A` / `G36c_apri_A` con i gesti `v36c_custodisci_A` / `v36c_apri_A`. Tutte le altre pose e i gesti identici (`deepStrictEqual`) |
| `public/scene/gesti_v36c_catalogo.json` | punta alle varianti A: aspetto identico al provino del mattino |
| `public/scene/gesti_v36c_catalogo_v2.json` | **nuovo**, 35,6 s: B frontali, B di tre quarti, poi Custodisci A e Apri A frontali per il confronto. Volto, testa e occhi con gli stessi tempi dei moduli; sguardi a saccadi di 0,08 s |
| `public/scene/gesti_moduli_v36b.json` | **3 moduli aggiunti** in coda (`custodisci`, `apri`, `tre`): compaiono nel menu dei gesti di Produzione. Riprese esistenti ricompilate **identiche** (`visita_studio_scheda_v1`, `scena02_r2_sig_presento_v6`); `test-scheda` ✅ |
| `src/test-v33.jsx` | Repertorio → Gesti: + Custodisci lo spazio, Apri il passaggio, Tre fasi (dal catalogo v2, etichetta «v36c · nuovo, da approvare»). Il pannello VR resta con i 5 gesti approvati sul Quest. Backup `backup/test-v33_pre_gesti_v36c_2026-12-20.jsx` |
| `reports/lyra2/L8_GESTURE_v36c_traiettorie_B_2026-12-20.jpg` | fotogrammi delle due B lungo la traiettoria, di fronte e dal lato destro di Lyra |

**Traiettorie delle B** (✅ PC, catalogo v2, un campione ogni 0,05 s da 0,1 s prima dell'entrata a 0,1 s dopo il rientro, 469 campioni su tutti i passaggi)

| Passaggio | Compenetrazione (controllo esatto) | Distanza minima mano/braccio ↔ abito | Braccio ↔ capelli (max · in posa) |
|---|---|---|---|
| Custodisci B (fronte · tre quarti) | 0 · 0 | 5,1 · 6,1 mm | 163 · 111 |
| Apri B (fronte · tre quarti) | 0 · 0 | 5,8 · 4,1 mm | 210 · 177–181 |
| Tre fasi | 0 · 0 | 5,9 · 5,6 mm | 97 · ~88 |
| Custodisci A · Apri A (confronto) | 0 · 0 | 4,0 · 3,5 mm | 212 · 163 |

- Il controllo rapido a griglia segnala ancora 10–11 istanti su Apri B: il controllo esatto li dà tutti a 0 (falsi allarmi già noti).
- Capelli: con la B, Custodisci scende da 224 a 163. Apri B in posa resta a 177–181, cioè al massimo dei gesti v36b approvati (181); il 210 è un solo campione all'arrivo della mano. A vista il braccio passa sotto le ciocche, dietro la spalla ✅. Sul visore ❓.

**Ripresa parlata** (locale, fuori da Git: `public/scene/audio_*` e `reports/lyra2/video/` sono in `.gitignore`)

- Scheda della registrazione dell'utente con i 3 gesti agganciati, salvata come scheda v1 della registrazione (145,4 s, voce originale, bocca Mista). La scheda di partenza non è stata modificata.

| Battuta | Gesto → parola | Entrata | Mano in posa | Rilascio | Fine |
|---|---|---|---|---|---|
| 5 | Custodisci → «controllo» (attacco 14,78) | 14,06 | 14,86 | 15,57 | 16,37 |
| 9 | Apri → «pubblico» (attacco 28,21) | 27,39 | 28,29 | 29,32 | 30,17 |
| 13 | Tre fasi → «tre» (attacco 50,37), rilascio sulla fine della battuta | 49,75 | 50,45 | 51,57 | **52,37** |

- Tre fasi è di nuovo in Presenza B a 52,37 s: **0,38 s prima** dell'inizio della battuta 14 (52,75 s) ✅.
- **Ripresa v1** (camera della scheda, mezzo busto fisso): il provino MP4 mostra Custodisci, ma la mano di Apri e quella di Tre fasi escono quasi del tutto dal bordo del 9:16 (fotogrammi in `reports/lyra2/video/L8_GESTURE_v36c_provino_fotogrammi_2026-12-20.jpg`). Resta come confronto.
- **Ripresa v2** scheda v2 della registrazione: stessi agganci; camera a mezzo busto con **carrellata indietro** 0,85 s prima di ogni gesto (0,8 s, morbida) verso un'inquadratura larga misurata (distanza 2,3 · altezza 1,48 · mira 1,2 · x −0,12: articolazioni di mani e dita dentro il 9:16 per tutto il gesto, valore più esterno 0,84 su 1), e **ritorno al mezzo busto** 0,3 s dopo il rientro (1,2 s). Carrellate: 13,21 → 16,67 · 26,54 → 30,47 · 48,90 → 52,67 s. 💡 Proposta di regia: la camera si muove mentre Lyra parla, come nella v4 di «Visita allo studio».
- Provino MP4 9:16 720×1280 con il parlato: in `reports/lyra2/video/` (fuori da Git).

**Link**

- Catalogo v2: `http://localhost:5174/test-v33.html?scene=gesti_v36c_catalogo_v2`
- Ripresa: Produzione → riprese salvate → scheda v2 della registrazione (v1 per il confronto)

**Da verificare**

- ✅ 20/12: l'utente approva i 3 gesti e la carrellata della ripresa v2 (sul PC). ❓ Quest: tre dita leggibili a distanza, contatto con i capelli di Apri B, FPS.
- Prima della pubblicazione: le parole d'aggancio citate qui vengono dalla registrazione dell'utente. Decide l'utente se restano nel report.
