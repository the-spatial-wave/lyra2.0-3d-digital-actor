# L8 — Gesture v36 · regia B: postura, gesto ed espressione insieme (17/12/2026)

> Brief: «LYRA v36 — Dirigi insieme postura, gesto ed espressione». Punto di partenza: tavola comparativa del 17/12 (`L8_GESTURE_v36_confronto_scheda_2026-12-17.jpg`), scheda di produzione, catalogo v3.
> Verificato sul PC (pagina di prova, http 5174, pannello Browser di Claude) e **provato dall'utente sul Quest il 17/12: APPROVATO** (FPS non riferiti).

## 1. File

| File | Cosa |
|---|---|
| `public/scene/gesti.json` | **solo aggiunte** (backup `backup/gesti_pre_v36b_regia_2026-12-17.json`): 12 pose `G36b_*`, 10 gesti `v36b_*`. Pose e gesti precedenti invariati |
| `public/scene/gesti_v36b_regia_catalogo.json` | **nuovo catalogo di prova**, 39 s, senza voce: sei varianti, prima frontale poi di tre quarti (camera e luce del catalogo v3), tracce corpo + testa + occhi + espressioni. Catalogo v3 intatto |
| `public/scene/scena02_r2_sig_presento_v4.json` | **R2 di prova v4** con Sara: copia della v3, braccio identico; cambiano solo volto e cenno |
| `reports/lyra2/expr_presets/LYRA_v36b_*.json` | 4 preset nuovi: `sguardo_caldo`, `sopracciglio`, `pensa` (senza morph della bocca, usabili sulle battute) e `accenno_sorriso` (con bocca, solo nel catalogo muto). Preset esistenti non toccati |
| `reports/lyra2/L8_GESTURE_v36b_regia_tavola_2026-12-17.jpg` | tavola: sei pose in tenuta, frontale e tre quarti (fotogrammi reali) |
| `reports/lyra2/video/L8_GESTURE_v36b_regia_catalogo_2026-12-17.mp4` | clip di revisione **1080×1920, 30 fps, 39 s, 1170 fotogrammi** (gitignored) |

Nessuna modifica a GLB v36, tutù, lettore (`l8-scene-player.js`), `test-v33.jsx`, pulsanti 🎬, viewer ufficiale, SCENA 01, R2 Signature, catalogo v3.

## 2. Le sei varianti

Ogni gesto: **lo sguardo (o la testa) anticipa** di 0,15–0,3 s · **la mano arriva sull'accento** · **il volto accompagna il rilascio**. Testa ≤ 4°, occhi ≤ 10°.

| # | Variante | Corpo | Testa / occhi / volto | Stato |
|---|---|---|---|---|
| 01 | Presenza B `G36b_presenza` | da R22: gomiti **1,8 cm** più vicini al busto, mani **7,6 cm** più verso il centro e **3,4 cm** più avanti (appena davanti alla gonna; spazio dal tutù 5,0 cm sx / 10,1 cm dx), dita più morbide (curl 18→24, pollice 12). Partenza e rientro di tutti i gesti del catalogo B | — | IMPLEMENTATO · VERIFICATO PC · DA APPROVARE |
| 02 | Mi presento `v36b_presento` | traiettoria v3 (`G36_presento2`, avambraccio davanti alle ciocche) da Presenza B | volto `sguardo_caldo` mentre la mano sale; cenno (4°) all'arrivo; il volto si scioglie col rilascio | IMPL. · VERIF. PC · DA APPROVARE |
| 03 | Ti propongo `v36b_propongo` | palmo **~6 cm più avanti, ~3 cm più alto, ~5 cm più verso l'esterno** (palmo in su 0,96); busto avanti 1,5° e girato 2,5° | testa appena inclinata 0,2 s prima; accenno di sorriso con il palmo che si apre | IMPL. · VERIF. PC · DA APPROVARE |
| 04 | Due possibilità `v36b_due` | destra più alta e avanti (133 cm), sinistra palmo in su più bassa (122 cm): scarto 10,6 cm (era 7,5); sinistra 0,45 s dopo la destra; rientro una mano alla volta (destra, poi sinistra a +0,4 s) | sguardo anticipa la destra, poi **breve cambio di sguardo** sulla sinistra (−8°, giù 4°) e ritorno; volto caldo al rilascio | IMPL. · VERIF. PC · DA APPROVARE |
| 05 | Un dettaglio `v36b_dettaglio` | **polso ruotato** (roll −50, twist −40, polso −25) perché il palmo guardi fra camera frontale e tre quarti; medio/anulare/mignolo più raccolti, indice 0,9, `thumbOp` 22: fessura fra le punte **~26 mm** (stima sulle punte estrapolate; v36 del 14/12 ~14 mm, che però di tre quarti non si leggeva); mano accanto alla spalla | testa appena verso la mano; **accento del sopracciglio quando la pinza si chiude** (fine gesto, dita +0,18 s), sciolto 0,4 s dopo | IMPL. · VERIF. PC (render a −35°) · DA APPROVARE |
| 06 | Ci penso `v36b_pensa` | traiettoria v2 da Presenza B | **sguardo di lato 0,3 s prima della salita** (nel catalogo v3 partiva dopo); sopracciglia della riflessione in tenuta; **lo sguardo torna all'interlocutore all'inizio della discesa** (v3: prima) | IMPL. · VERIF. PC · DA APPROVARE |

Un dettaglio: la fessura misurata solo sui numeri si leggeva male di tre quarti (si vedeva il dorso, pollice nascosto). Scelta sul render reale a −35° fra 7 orientamenti: in questa variante il palmo è rivolto fra le due camere e pollice e indice restano separati in entrambe le viste.

## 3. Collisioni (✅ PC)

Catalogo intero, campioni ogni 0,05 s, entrambe le braccia, salite, tenute e **rientri** compresi (capsule braccio 4,0 / avambraccio 3,4 / mano 2,4 cm contro nuvole di punti di abito, busto, capelli):

- **Abito (corpetto e tutù) e busto: 0 ovunque.**
- Avambraccio/mano ↔ capelli: **solo Ci penso** (avambraccio 10, mano 13), come la v2.
- Limite del controllo: testa e capelli sono quelli a riposo (nuvola di punti calcolata una volta). Per Ci penso, dove la testa ora gira di 3° verso la mano, ho misurato a parte la punta dell'indice contro la mesh del volto (con la testa animata): **11 mm** in tenuta, come con la testa dritta.
- Braccio spalla–gomito ↔ capelli (ciocche che cadono sulla spalla, categoria già accettata): Presenza B 69 (R22 56), Mi presento 146 (come v3), Ci penso 181 al rilascio, altri 76–87.

## 4. R2 di prova v4 con Sara (`scena02_r2_sig_presento_v4`)

Braccio **identico alla v3** (R22, `v36_presento2` 2,33 s / rilascio 3,30 s): Presenza B resta nel catalogo, la R2 non cambia postura. Cambiano:
- `LYRA_v36b_sguardo_caldo` da 2,36 s (la mano si muove da ~2,40), sciolto da 3,42 s, dopo il nome. Nessun morph della bocca: la bocca resta al lip-sync.
- Cenno della testa anticipato di 0,10 s (2,70 invece di 2,80): fondo sull'accento di «Ly».
- Signature Smile 70% finale invariato (12,55 s).
- ⚠️ Effetto collaterale della correzione delle chiavi a 0 (§ sotto): anche l'inclinazione della testa su «Facciamo una prova?» (11,15 s) ora arriva in 0,5 s invece di scattare in un fotogramma. È fuori da «Mi presento»: da accettare o togliere.

✅ **Misura nel lettore con la voce di Sara in riproduzione** (PC; `speechState.active` per tutto il tratto 2,3–3,6 s e tempo della scena = audio + 1,40 s esatti, cioè agganciato alla voce; tre riproduzioni, l'ultima a ~62 fps):
- mano in moto da ~2,42; **entro 1 cm a 2,79–2,82** (attacco di «Ly» 2,83); ferma fino a 3,38; riparte a ~3,41–3,48 (ultima misura 3,44), a parola finita (fine «Lyra» 3,38);
- cenno: parte a ~2,72, **fondo a ~2,97** (vocale accentata 2,92–3,07), rientrato a ~3,29.

**Difetto trovato (preesistente, nel lettore):** in `headAt`/`eyesAt` una chiave assente nell'azione precedente prende **subito** il valore della nuova azione. Nella R2 v3 (e nelle R2 dal provino 1) il cenno su «Lyra» scattava di ~5° in un solo fotogramma a 2,80; anche l'inclinazione di «Facciamo una prova?» (11,15) scattava. Nelle due scene nuove ho scritto le chiavi a 0 (`nota_interp`): transizioni morbide (misurato). **Il lettore non è stato toccato**: correggerlo cambierebbe anche le scene approvate (da decidere).

## 5. Clip di revisione

Fotogrammi disegnati uno per uno dal lettore, 1080×1920, 30 fps: **nessun fotogramma saltato** (1170/1170). Durante la cattura l'orologio della pagina avanza esattamente di 1/30 s per fotogramma, così blink, respiro e micro-movimenti dell'app scorrono a velocità reale e volto, sguardo e preset sono quelli che l'app mostra. Una prima cattura senza questo orologio aveva blink e micro-movimenti ~13 volte troppo veloci (sfarfallio): scartata e rifatta. Catalogo muto: nessuna voce né lip-sync.

## 6. Link

PC (revisione artistica):
- Catalogo B: `http://localhost:5174/test-v33.html?scene=gesti_v36b_regia_catalogo`
- R2 v4 con Sara: `http://localhost:5174/test-v33.html?scene=scena02_r2_sig_presento_v4`

Quest (provato dall'utente il 17/12): `https://192.168.0.23:5173/test-v33.html?scene=gesti_v36b_regia_catalogo` · `…?scene=scena02_r2_sig_presento_v4`

## 7. Da decidere

1. Giudizio artistico sulle sei varianti e su Presenza B (il rig delle pose non comanda le clavicole: «spalle rilassate» = spalle a riposo, non abbassate).
2. Se la R2 debba usare Presenza B (oggi R22).
3. Se correggere l'interpolazione di testa/occhi nel lettore (migliora anche le scene approvate, ma le cambia).

## 8. Esito (17/12/2026)

✅ **Approvato dall'utente dopo la prova sul Quest**: catalogo regia B (Presenza B + cinque varianti `v36b_*`, preset `LYRA_v36b_*`) e R2 di prova v4 `scena02_r2_sig_presento_v4` così come sono (compresa l'inclinazione morbida a 11,15 s). FPS sul Quest non riferiti ❓.
Restano aperti: R2 su Presenza B (oggi R22), correzione dell'interpolazione testa/occhi nel lettore, puntamento dei pulsanti 🎬 (oggi catalogo v3 / R2 v3), FPS sul Quest.
