# L8 Performance 01 · P01-1: volto su comando (03/12/2026)

> Avviato su richiesta dell'utente dopo la scelta delle pose P01-0 (apertura `P01_B1_R22`, posa pensosa `P01_B3_a`).
> Solo nella pagina sperimentale `test-v33.html?glb=v33`. Comandi singoli: **nessuna timeline, nessuna transizione delle braccia, nessuna performance completa.**
> **Stato (fine sessione 03/12)**:
> - Comandi approvati tecnicamente.
> - Sorrisi raffinati scelti provvisoriamente: B2 = `d_denti`, B9 = `d_denti2` (+ `e_occhi`), `riposo` (§7–8). Le tabelle del §1 descrivono la prima versione.
> - ❓ Non provato sul Quest 3.

## 1. Cosa c'è

Modulo nuovo `web/lyra-slice/src/l8-p01-face.js`, con uno strato del volto applicato **dopo** tutti gli altri: espressione, Human Realism, blink e bocca emotiva.

| Comando | Comportamento (piano L8) | Come funziona |
|---|---|---|
| Sorriso con denti | **B2** sorriso progressivo | Rampa morbida di 1,2 s verso la ricetta "denti" (V2) |
| Pensierosa | **B4** | Rampa di 0,8 s: sorriso spento, labbra appena premute, sopracciglia un filo abbassate |
| Sorriso aperto finale | **B9** | Rampa di 0,6 s verso la ricetta "aperto" (V3): più largo, occhi più socchiusi, mascella 0,12 |
| Sorriso spento | — | Rampa verso zero |
| Occhiolino sx / dx | **B6** | Chiusura in 80 ms, tenuta 0,38 s, riapertura in 120 ms (tempi del video 5). Dallo stesso lato: sopracciglio 0,15, guancia 0,25 e sorriso 0,25 (valori del video 1). L'altro occhio resta aperto (≤ 0,12) anche se parte un blink |
| Sorriso asimmetrico sx | **B7** | Bocca chiusa: 0,75 dal lato dell'occhiolino e 0,25 dall'altro, guancia e fossetta da quel lato |
| Testa verso sx / dx / dritta | **B8** | Inclinazione laterale di 5° con rampa di 0,8 s, divisa tra neck2 (40 %) e head (60 %). Viene tolta a ogni fotogramma, quindi non si accumula |
| Azzera P01-1 | — | Toglie tutto lo strato |

Pannello: sezione **3 · Postura** → **"L8 P01-1 · volto su comando (prova)"**, chiuso per impostazione predefinita, sotto il menu P01-0. Console: `window.__p01f`.

Sorriso e occhiolino prendono il valore massimo tra lo strato e l'espressione già attiva, quindi si leggono meglio con **E0 Neutro**.

## 2. Verifiche ✅ (PC, browser della pagina di prova)

- **Occhiolino**:
  - chiuso del tutto da 76 ms, riaperto a 564 ms (atteso 580 ms);
  - l'altro occhio non supera 0,12 anche con un blink forzato durante la tenuta.
- **Inclinazione**:
  - con −5° la linea degli occhi passa da 0,2° a 5,2°;
  - tornando a 0° si ritrova esattamente 0,23° (fermo immagine).
- **Inclinazione con lo strato "vita" attivo**: dopo il ritorno la linea degli occhi oscilla tra 0 e 1,3°. È la stessa oscillazione naturale misurata senza alcuna inclinazione (12 s di campioni), quindi nessun accumulo.
- **Pannello**: i pulsanti cambiano lo stato atteso. La pagina appena ricaricata non ha errori in console. Gli errori presenti in console vengono da caricamenti precedenti.
- **File protetti e GLB invariati**: App.jsx, alive.js, speech-life.js, lipsync.js, lipsync-it.js, human-face.js, GLB v33 `c131d2b51b3be784`, v32 `8df2d50e48442cd4`.

## 3. Mosaico

`reports/lyra2/L8_P01_1_volto_mosaico.png`: fotogrammi del video (0,5 / 3,0 / 6,5 / 7,71 / 9,5 s) accanto a Lyra v33 in fermo immagine, con i pesi dei morph.

**Calibrazione del sorriso**: ho confrontato quattro intensità (V1–V4).
- Con i valori di partenza (sorriso 0,62) il sorriso su questo GLB **quasi non si vede**.
- Ho scelto V2 per B2 e V3 per B9.

## 4. Limiti e punti aperti

- ~~Il limite del sorriso è nelle forme del modello~~ **Affermazione corretta dal raffinamento (§7)**: la causa principale erano le **ricette**, che contenevano morph antagonisti. Resta un limite parziale, solo sulla curvatura degli angoli (§7.4).
- **Correzione rispetto al piano**: misurando la linea degli occhi nei fotogrammi, durante il **primo occhiolino (occhio sinistro)** la testa s'inclina di **circa 5° verso la spalla destra**, cioè dalla parte opposta all'occhiolino. L'occhio che ammicca risulta più alto. Il piano L8 (S8) diceva "verso il lato dell'occhiolino". Il pulsante "Testa verso dx (video, occhiolino sx)" riproduce quindi il video.
- **Occhiolino**: entrambi i lati sono già controllabili da soli, come previsto per il futuro. Nella performance se ne userà uno solo (decisione del 03/12).
- **Durante il parlato** lo strato prende il massimo sopra la bocca del lip-sync: i sorrisi P01-1 vanno usati a voce ferma. ❓ La convivenza con il parlato non è verificata.
- **VR**: comandi non aggiunti al pannello VR. ❓ Non provato sul Quest.
- **Ricevitore locale temporaneo** (127.0.0.1:5199): usato solo per i fotogrammi e il salvataggio del mosaico, fermato a fine lavoro.

## 5. File

- Nuovo: `web/lyra-slice/src/l8-p01-face.js`.
- Modificato: `web/lyra-slice/src/test-v33.jsx`.
  - Aggiunti l'import, `createP01Face` (`window.__p01f`), `pf.undo()` a inizio fotogramma, `pf.update()` dopo lo strato "vita" e `pf.write()` prima della scrittura dei morph.
  - Aggiunto il pannello "L8 P01-1".
  - Copia dopo P01-1: `archive/L8_backup/test-v33_dopo_P01-1_2026-12-03.jsx`. Backup prima di P01-0: `archive/L8_backup/test-v33_prima_P01-0_2026-12-03.jsx`.
- Nuovo: `reports/lyra2/L8_P01_1_volto_mosaico.png`.
- Nessuna modifica a GLB, Blender, rig, abito, capelli, scarpe, viewer ufficiale o file protetti. Nessuna installazione e nessun commit. C2 resta sospesa; Sara e Whisper restano fermi.

## 7. Raffinamento del realismo facciale (03/12, sperimentale)

> Richiesto dopo la valutazione dell'utente: B2 e B9 troppo artificiali, occhi troppo aperti, guance ferme, angoli bassi, denti inferiori troppo visibili, pensierosa troppo simile al neutro.
> **Le espressioni attuali non sono state sostituite.** Le nuove ricette sono in `l8-p01-face.js` (`SMILES`) ma **non sono collegate ai pulsanti**.
> Mosaico: `reports/lyra2/L8_P01_1_raffinamento_mosaico.png`.

### 7.1 Diagnosi per categoria (✅ misurata / 💡 ipotesi)

**Ricette (combinazioni) — causa principale ✅**
- Spostamento per unità su Genesis9_5:
  - `mouthStretch` abbassa gli angoli di 5,4 mm: è antagonista del sorriso;
  - `mouthLowerDown` abbassa il labbro inferiore di 5,4 mm e scopre i denti inferiori;
  - `jawOpen` 0,08–0,12 abbassa l'arcata inferiore.
- B2 e B9 contenevano tutti e tre questi morph. Ne derivava una smorfia con i denti inferiori in vista.
- **Leve non usate**:
  - `eyeBlink` parziale (0,15–0,20) abbassa la palpebra superiore, e le ciglia la seguono;
  - `cheekSquint` alto (0,75–0,8);
  - `noseSneer` leggero (0,15) dà volume alla guancia;
  - `eyeSquint` da solo dà circa 1 mm: troppo poco.

**Interferenze tra strati: nessuna ✅**
- Nel neutro E0 nessun morph è attivo, tranne il blink.
- Lo strato P01-1 scrive il massimo dopo gli altri strati.
- La prova del blink è al §7.3.

**Limiti dei morph: parziali ✅/💡**
- Larghezza e guance non sono limitate (§7.4).
- La curvatura degli angoli sembra di circa la metà rispetto al video (§7.4).
- Le **ciglia** (`Genesis_9_Eyelashes_Mesh`) non hanno `eyeSquint`. Quando la palpebra inferiore sale, le ciglia inferiori restano un po' basse. Il difetto è leggero alla distanza di prova. È un limite dell'asset.

**Materiali, luce e camera ✅**
- Il mosaico precedente era ripreso da 0,5 m con fov 40°. Quella prospettiva allarga gli occhi e la fronte.
- Il nuovo mosaico usa 3 m con fov 4,2°, identici per tutte le celle di Lyra, più una colonna 3/4. La luce frontale e piatta della pagina nasconde il volume della guancia: nella vista 3/4 si legge meglio.
- **Occhi "spalancati" nel neutro**: dipendono dalla forma di base. Sotto l'iride si vede la sclera e il bordo interno della palpebra è chiaro. Non dipendono da uno strato.
- **Da considerare come aspetto (da non correggere qui)**:
  - il trucco degli occhi del video è più marcato;
  - le ciglia sono più folte;
  - i denti di Lyra sono più grigi e più stretti di quelli del video.

### 7.2 Varianti e misure

Misure su Genesis9_5 rispetto al neutro, Lyra ferma. Precisione circa ±0,5 mm.
- **Angoli**: salita media degli angoli della bocca.
- **Curvatura**: angoli rispetto al centro delle labbra.
- **Occhi**: distanza tra le palpebre, in % rispetto al neutro.

| Variante | Pesi principali | Angoli | Curvatura | Guance | Occhi | Labbro inf. | Apertura |
|---|---|---|---|---|---|---|---|
| B2 attuale `denti` | smile 0,85, cheekSq 0,45, eyeSq 0,3, upperUp 0,35, **lowerDown 0,35**, **stretch 0,15**, jaw 0,08 | +6,3 | +4,8 | +8,7 | 81 % | **−1,2** | 5,8 |
| B9 attuale `aperto` | smile 1, cheekSq 0,55, upperUp 0,5, **lowerDown 0,5**, **stretch 0,25**, jaw 0,12 | +7,0 | +5,5 | +10,4 | 78 % | **−2,8** | 8,9 |
| Solo `mouthSmile` 1,0 (prova) | — | +7,5 | +4,7 | +4,7 | 100 % | +3,7 | −1,9 |
| `c_pulito` | smile 1, cheekSq 0,45, eyeSq 0,3, upperUp 0,25, dimple 0,2, jaw 0,03 | +8,7 | +5,1 | +9,4 | 81 % | +3,2 | 0,7 |
| **C** `d_occhi` (bocca chiusa) | c_pulito + cheekSq 0,8, eyeSq 0,5, **eyeBlink 0,2**, **noseSneer 0,15** | +9,0 | +5,3 | +13,1 | 49 % | +3,2 | 0,7 |
| `e_labbro` | d_occhi + mouthPress 0,15 | +9,6 | +5,5 | +13,2 | 49 % | +3,9 | 0,1 |
| **D** `d_denti` | smile 1, cheekSq 0,75, eyeSq 0,5, eyeBlink 0,15, noseSneer 0,15, **upperUp 0,5**, dimple 0,2, jaw 0,05 | +9,5 | +5,0 | +12,8 | 54 % | +2,7 | 3,4 |
| **E** `d_denti2` | D + upperUp 0,65, mouthPress 0,1, jaw 0,08 | +10,1 | +5,0 | +12,9 | 54 % | +2,3 | 5,2 |
| `riposo` (proposta di neutro) | eyeBlink 0,12, smile 0,15, cheekSq 0,1 | +1,1 | +0,7 | +1,6 | 87 % | +0,5 | −0,3 |

Lettura ✅:
- Togliendo gli antagonisti, gli angoli salgono di più: da +6,3 a +9,5/+10,1 mm.
- Il labbro inferiore sale (+2,3/+2,7 mm) invece di scendere. Si vedono **solo i denti superiori**.
- Le guance salgono del 50 % in più: +12,8 mm contro +8,7.
- Gli occhi si chiudono davvero (54 % contro 81 %).

Lettura 💡:
- C (49 %) può sembrare assonnata.
- D ed E (54 %) sono più vicine al video, che stringe gli occhi soprattutto dal basso.

### 7.3 Compatibilità ✅

- **Human Blink**: con D attiva ho campionato 12 s per strato (`l75` e `natural`). La palpebra:
  - non scende mai sotto 0,15 (la ricetta), quindi non si riapre di scatto;
  - nei blink sale fino a 0,95–0,97, con le ciglia insieme. Il campionamento è per fotogramma, quindi il picco reale non è stato colto.
- **Occhiolino durante il sorriso**: l'occhio aperto conserva la palpebra della ricetta (correzione del limite a 0,12).
- **Parlato**: ❓ non provato, come richiesto. Le espressioni non sono integrate con la voce.

### 7.4 I morph esistenti bastano?

Confronto normalizzato sulla distanza tra le pupille (IPD), per evitare il problema della scala. Le misure del video sono prese a mano sul fotogramma a 9,5 s ingrandito 4×, quindi sono approssimate (±15 %).

| | Video 9,5 s | Lyra E | Esito |
|---|---|---|---|
| Larghezza della bocca / IPD | ≈ 0,99 | 0,97 (neutro 0,75) | ✅ basta |
| Angoli sopra il centro delle labbra / IPD | ≈ 0,13 | 0,07–0,08 | ⚠ circa 60 % del video |
| Guance | salgono, volume visibile | +12,9 mm, visibile in 3/4 | ✅ buono |

Conclusione:
- **I morph bastano per larghezza, guance, occhi e denti superiori.**
- La **curvatura** degli angoli (la "U" del sorriso) resta circa al 60 % del video anche con `mouthSmile` a 1,0 e senza antagonisti. È l'unico punto in cui il confronto indica un limite delle forme.
- ⚠ Il video è generato e ha un sorriso molto marcato, e la misura è manuale.
- 💡 Se l'utente lo ritiene necessario dopo aver visto D ed E, una correzione mirata in Blender riguarderebbe solo questo aspetto: una forma correttiva che alzi gli angoli, senza toccare l'identità. Non è stata fatta.

### 7.5 Proposte (non applicate)

- **B2** → D (`d_denti`); **B9** → E (`d_denti2`), eventualmente con una rampa più rapida. Scelta all'utente.
- **Neutro** → `riposo`: palpebre all'87 % e accenno di sorriso, come il video a 0,5 s. Toglie l'effetto "occhi spalancati" senza cambiare la forma. Va provato con Human Blink e con il parlato prima di qualsiasi uso.
- **Pensierosa**: non ancora rifatta. 💡 Andrebbe distinta dal neutro con lo sguardo laterale o in basso, `browInnerUp` leggero, `mouthPress` e bocca un po' asimmetrica. Da preparare se l'utente lo chiede.

## 8. Scelta provvisoria dell'utente e collegamento ai controlli (03/12)

**Scelte dell'utente**: B2 → **D** (`d_denti`), B9 → **E** (`d_denti2`), più la variante **riposo**. Richiesta anche una E con gli occhi un po' più aperti.

### 8.1 Nuova variante `e_occhi`

È E con `eyeBlink` 0,06 (era 0,15) ed `eyeSquint` 0,3 (era 0,5). Gli altri pesi restano uguali.

| | E `d_denti2` | E-occhi `e_occhi` |
|---|---|---|
| Guance | +12,8 mm | **+12,8 mm** (invariate) |
| Angoli | +10,4 mm | +10,4 mm |
| Apertura geometrica degli occhi* | 39 % / 34 % | **58 % / 56 %** |

\* sx / dx. 0 % corrisponde alla distanza tra le palpebre con il blink pieno, 100 % al neutro (✅ misurato sui vertici). Questa scala è più severa di quella del §7.2, che non toglieva lo spessore delle palpebre chiuse.

### 8.2 Pannello (sezione "L8 P01-1 · volto su comando (prova)")

| Pulsante | Ricetta | Rampa |
|---|---|---|
| Sorriso con denti (B2 · D) | `d_denti` | 1,2 s |
| Sorriso aperto finale (B9 · E) | `d_denti2` | 0,6 s |
| B9 · E occhi più aperti | `e_occhi` | 0,6 s |
| Riposo (prova) | `riposo` | 1,0 s |
| Precedenti: B2 vecchio / B9 vecchio / C bocca chiusa | `denti` / `aperto` / `d_occhi` | invariate |

- ✅ Ogni pulsante imposta la ricetta attesa (prova con un clic in pagina).
- Il **riposo** passa dallo strato P01-1. **La baseline E0 ufficiale non è modificata**: `E0 Neutro` resta senza morph.
- Copia della pagina: `archive/L8_backup/test-v33_dopo_P01-1_raffinamento_2026-12-03.jsx`.

### 8.3 Transizioni in movimento e blink, verificati sulla geometria ✅

Lyra non era ferma: alive era attivo e il blink predefinito girava. Ho fatto una sequenza **D → E → E-occhi → riposo → spento**, con 3–5 s per passo, e misurato a ogni fotogramma (circa 700 per passo) la **distanza reale tra le palpebre** sui vertici di Genesis9_5. Non ho guardato i soli pesi.

| Passo | Apertura a regime (sx/dx) | Minimo durante i blink | Fotogramma più lungo |
|---|---|---|---|
| D | 39 / 34 % | −1 / −6 % | 16 ms |
| E | 39 / 34 % | −1 / −5 % | 21 ms |
| E-occhi | 58 / 56 % | −1 / −5 % | 17 ms |
| Riposo | 83 / 81 % | 0 / −1 % | 16 ms |
| Spento | 100 / 100 % | 0 / −1 % | 14 ms |

- **I blink chiudono davvero gli occhi** in ogni variante: la distanza scende al livello del blink pieno. Un valore negativo vuol dire che la palpebra si chiude un po' oltre il riferimento.
- **Nessuno scatto nelle transizioni**: rampe smoothstep a partire dal valore corrente, nessun fotogramma oltre 21 ms.
- **Controllo a vista**, con blink pieno sopra D, E ed E-occhi (primo piano frontale e 3/4): palpebre chiuse, nessuna fessura, niente sclera visibile.
- ⚠ **Sovrapposizione delle palpebre**:
  - Con sorriso + blink pieno, il vertice della palpebra superiore scende **4,2 mm** (3,4 mm con E-occhi) sotto quello della palpebra inferiore, che il sorriso ha alzato.
  - Nel neutro + blink la differenza è 0,1–0,6 mm.
  - Alla distanza di prova non si vede: la palpebra superiore copre l'inferiore. ❓ Non verificato in VR da molto vicino.
  - Le ciglia inferiori, prive di `eyeSquint`, restano un po' basse.

### 8.4 Limite dello strato P01-1: scrive con `Math.max` ⚠

`P.write(w)` fa `w[n] = Math.max(w[n], valore)`.
- Lo strato **può solo aumentare** un morph già scritto dagli strati precedenti (espressione E1–E7, Human Realism, bocca emotiva, lip-sync, blink). **Non può ridurlo né annullarlo.**
- Conseguenza: se un'espressione o il parlato tengono alto un antagonista (ad esempio `mouthLowerDown`, `mouthStretch`, `jawOpen`, `eyeWide`), quel valore resta anche con le ricette D/E. Il sorriso torna parzialmente "artificiale".
- Il riposo non può nemmeno "calmare" un'espressione più aperta: alza soltanto i propri pesi.

Eccezioni:
- l'occhiolino limita l'altro occhio con `Math.min`;
- per questo D/E/riposo si leggono correttamente **solo con E0 Neutro** e a voce ferma.

💡 Per l'uso nella performance o con il parlato, lo strato dovrebbe:
- avere una modalità "sostituisci" (peso di miscela verso la ricetta);
- oppure un elenco di antagonisti da ridurre.

Non fatto, perché toccherebbe la convivenza con la voce, che non va ancora integrata.

## 6. Prossimo passo (dopo la valutazione)

**P01-2** (transizioni a stadi B1_R22 ↔ B3_a, con controllo delle collisioni lungo il percorso) è **sospeso**.

**Prossimo esperimento, deciso dall'utente il 03/12**: raffinamento artistico del volto in una **copia Blender separata**, con Fable come modello principale. Lo scopo è avvicinare Lyra alla Lyra AI dei video senza compromettere rig, morph e visemi. Punti da considerare:
- la curvatura degli angoli della bocca (§7.4);
- le ciglia senza `eyeSquint`;
- la forma degli occhi nel neutro, dove si vede la sclera sotto l'iride.
