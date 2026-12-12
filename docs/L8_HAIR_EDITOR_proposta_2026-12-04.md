# L8 — Lyra Hair Editor: proposta (2026-12-04)

Stato: **proposta, in attesa di approvazione.** Niente è stato modificato.

Decisione dell'utente (04/12):
- Materiali dei capelli V5/V5.1 **soddisfacenti per ora**.
- Nuova priorità: un **Hair Editor** nella pagina di prova, simile all'Expression Editor.
- Si comincia **solo** da due cose: spostare la riga e orientare le ciocche anteriori.

## 1. Struttura delle hair cards v34 (letta dal GLB nel viewer, ✅)
- **Mesh**: 1 mesh `Lyra_Capelli_Cards`, 110.754 vertici, 90.512 triangoli, **nessun morph**.
  - Posizioni quantizzate (Int16 normalizzate), normali Int8.
- **Card**: **2.969 isole separate**, cioè card esterne e interne dei gruppi (HAIR_5) più i ritocchi v28/v29.
  - Ogni card ha da 4 a 142 vertici (mediana 21).
  - La **radice** è il vertice con v minimo nelle UV (vale per il 98 %): ogni card ha un punto di attacco ben definito.
- **Skin**: soltanto 3 ossa (`head`, `neck2`, `spine4`).
- **Riga** (misurata dalla direzione radice→punta delle card della sommità):
  - è a **x ≈ +0,5 cm**, quasi centrale;
  - per x ≥ +1 cm, 89 card su 92 cadono verso la sinistra di Lyra;
  - per x ≤ −1 cm, 117 su 122 cadono verso destra.
  - Separazione netta, quindi **la riga è identificabile automaticamente**.
- **Ciocche anteriori** (radice davanti e punta davanti alle spalle): **603 card**, di cui 234 a sinistra e 369 a destra, per circa 23.600 vertici.
  - Si possono selezionare automaticamente per lato, e a mano con un clic.

Conclusione: **le card si possono identificare e raggruppare senza modificare il GLB.**

## 2. Valutazione delle tre strade
| | Shape keys (morph) | Ossa / gruppi di vertici | **Editing diretto nel viewer (cottura in CPU)** |
|---|---|---|---|
| Lavoro della GPU durante la recitazione | ❌ Ogni morph attivo pesa sul vertex shader. Sui capelli (110k vertici) sarebbe sempre attivo. Diagnosi del 04/12: sorrisi +6 ms | ⚠️ Poco (ossa in più nello skin), ma servono rig e GLB nuovi | ✅ **Zero**: stessa mesh, stessi vertici, stesso skin. Il risultato è statico |
| GLB / Blender nuovi | Sì | Sì | **No**, almeno finché l'acconciatura non è approvata |
| Regolabile in tempo reale | Solo fra forme preparate | Sì | **Sì**, con cursori |
| Rischio sul lavoro precedente | Medio | Alto (rig) | **Basso**: si parte sempre dalle posizioni originali in memoria; "v34" ripristina tutto |

**Raccomandazione 💡: editing diretto nel viewer.**
- Quando muovi un cursore, la CPU ricalcola posizioni e normali delle sole card interessate, poi carica il buffer una volta sola (circa 1 MB).
- Durante la recitazione il costo è identico alla v34.
- Si salvano **parametri** (riga, angoli), non vertici. Così ogni acconciatura si riapplica in modo identico, anche più avanti in Blender con uno script.
- Solo dopo la tua approvazione: copia v83 + GLB v35.

## 3. HE-1 — cosa farei (solo riga + ciocche anteriori)
**Pannello "💇 Hair Editor"** (pulsante sul PC e `?hair_ed=1`), strutturato come l'Expression Editor.

**A. Riga laterale** (cursore −2,5 … +2,5 cm)
- Le card della sommità **ruotano attorno all'asse avanti–dietro che passa per il centro della testa**. Su una testa quasi sferica le radici **scivolano sullo scalpo** senza entrarvi né staccarsi.
- **Peso per card** (dalla posizione della radice): 1 vicino alla riga, che scende a 0 verso tempie e orecchie. La nuca e i lati non si muovono.
- **Peso lungo la ciocca**: pieno alla radice, che svanisce a metà lunghezza. Le punte lunghe restano dove sono, quindi niente compenetrazioni con spalle e abito.
- **Copertura** 💡: dal lato verso cui la riga si sposta le card si addensano; dal lato opposto si allargano. Le card interne (colonne 6–7) coprono lo scalpo, ma oltre 2–2,5 cm può comparire la pelle. Per questo il cursore ha un limite e c'è un indicatore "vuoti" (zone dello scalpo senza radici vicine).
- Lo spostamento della riga **non ribalta le ciocche** (pettinarle dall'altro lato). Il ribaltamento è un passo successivo, eventuale.

**B. Ciocche anteriori** (sinistra e destra separate, oppure simmetriche)
- **Avanti / indietro**: le ciocche cadono più sul petto o dietro la spalla.
- **Verso il viso / verso l'esterno**: incorniciano di più o di meno il volto.
- **Volume**: distacco dalla testa nella zona alta.
- La rotazione ha il perno **alla radice di ogni card**: l'**attaccatura resta ferma**, si muovono il corpo e la punta, con una curva morbida e senza pieghe.
- Un semplice controllo tiene i punti fuori da una sfera della testa e da un'ellissoide di collo e petto, così non entrano nel viso.

**C. Selezione**
- Automatica: "anteriori S", "anteriori D", "sommità".
- **Clic su una ciocca**: si seleziona la card (raycast) con le vicine, nel raggio scelto. L'evidenziazione è temporanea, solo nell'editor.
- I cursori agiscono sulla selezione.

**D. Comandi come nell'Expression Editor**
- Undo/Redo, A/B con l'originale, ripristino del singolo controllo e di tutto, vista ravvicinata della testa (fronte, lato, sopra).
- **Preset JSON**: `reports/lyra2/hair_presets/` tramite il server di sviluppo (stesso meccanismo di `/__preset`, con storico), più una bozza automatica.
- Il preset si applica anche sul Quest (`?hair_style=<nome>`).

**Cosa non tocca**: materiali V5/V5.1, UV, rig e pesi, il GLB, l'Expression Editor e il tuo sorriso.
- Le normali vengono **ruotate insieme alle card che si muovono**: è necessario perché la luce resti corretta. Quelle delle card ferme restano identiche.

## 4. Prestazioni e rischi
- **GPU**: nessun costo aggiunto durante la recitazione (✅ per costruzione; da confermare con la diagnosi FPS esistente).
- **CPU** 💡: circa 10–40 ms per ricalcolo, solo mentre muovi un cursore o quando carichi un preset. Mai durante la recitazione.
- **Precisione**: le posizioni sono Int16. Si possono riscrivere direttamente oppure convertire in Float32 (circa +1,3 MB di memoria, nessun costo per frame). Va verificato in HE-1.
- **Rischi**:
  - riga oltre ~2 cm con lo scalpo visibile, mitigato dal limite e dall'indicatore;
  - rotazioni forti delle ciocche anteriori con lieve allungamento della card, mitigato da limiti di ±25°;
  - ciocche che toccano l'abito sul petto, controllo a vista.

## 5. Fasi
- **HE-1**: riga + ciocche anteriori + selezione automatica e a clic + preset. Verifica sul PC, poi stop per il tuo giudizio.
- HE-2 (eventuale): altre zone, ribaltamento della riga, pettinatura per singola card.
- HE-3 (dopo l'approvazione): lo script Blender applica il preset a una copia v83, poi GLB v35 e validazione.

## 6. HE-2 — richiesta del 04/12 (proposta, in attesa di approvazione)
Richiesta dell'utente: spostare le ciocche **dalla base**, **togliere e aggiungere** ciocche, ognuna modificabile separatamente. Zona indicata nello screenshot: sommità e riga.
- **Selezione della singola card**: un clic seleziona una card (contorno evidenziato); Maiusc+clic la aggiunge alla selezione. Opzione "includi la card interna gemella", cioè la card interna più vicina: così, spostando quella esterna, lo scalpo non resta scoperto.
- **Sposta dalla base**:
  - la radice scivola sullo scalpo con due controlli, laterale e avanti/indietro, in cm;
  - "orientamento", cioè la rotazione attorno alla radice, cambia la direzione in cui la ciocca parte;
  - "sollevamento" (mm).
  - La card segue rigidamente vicino alla testa e sfuma verso le punte lunghe. 💡 In seguito si può aggiungere il trascinamento diretto col mouse.
- **Togli**: la card viene "chiusa" sulla propria radice (triangoli degeneri, invisibili). Il buffer non cambia ed è reversibile.
- **Aggiungi**: si duplica una card esistente, che ne eredita texture/colonna dell'atlante e skin, e la si posiziona con gli stessi controlli.
  - La geometria si ricostruisce con i vertici in più: circa 20–40 vertici per card, stessa draw call, costo trascurabile.
  - "Originale" rimette la geometria di partenza.
- **Preset**: modifiche per card (id dell'isola + posizione della radice come controllo), copie e card tolte. Sempre ricalcolati dall'originale.
- **Rischi**:
  - gli id delle card valgono per questo GLB; ❓ la corrispondenza fra v33 e v34 non è ancora verificata;
  - le card duplicate aumentano un poco il riempimento sovrapposto (overdraw);
  - in un'eventuale cottura in Blender le card tolte vanno cancellate e le copie aggiunte.

## 7. Rifinitura di `v1_ok`: texture e ciocche uniformi (proposta del 04/12, in attesa di approvazione)
Richiesta dell'utente: "v1_ok va rivista la texture, rifinire le ciocche in modo uniforme perché siano belle". Niente è stato modificato; il preset `v1_ok` resta intatto.

**Misure (✅, vista frontale della sommità, 225 raggi con la stessa soglia alpha del rendering)**

| | v1_ok | Originale |
|---|---|---|
| Punti visibili su **card interne** (colonne 6–7) | 50 % | 53 % |
| Punti visibili sul **retro** delle card | 47 % | 52 % |
| Punti nella zona radice della texture (primo terzo) | 95 % | 96 % |
| Punti sulle **11 copie** della card 2155 | 14 % | — |

- **Atlante V5.1**: le colonne esterne 0–5 hanno lo stesso colore. Le interne 6–7 sono circa il **20 % più scure**, e le radici più scure delle punte (luminanza 0,59 contro 0,76).
- **Lettura**: le macchie chiaro/scuro c'erano già nell'originale e non nascono dalle tue modifiche.
  - Card interne scure accanto a card esterne chiare, entrambe nella zona radice scurita.
  - Metà delle card si vede dal retro, dove la luce arriva da un'altra direzione (normali capovolte).
- **In v1_ok** si aggiunge la fila regolare di 11 copie identiche, che si vede a gradini. Restano 14 celle scoperte e un allungamento massimo del 30 %.

**Proposta 💡** (solo pagina di prova; nessun GLB, file Blender, UV o rig; V5, V5.1 e `v1_ok` intatti)
- **A. Texture V5.2**: nuovi file, stesso script con `V5_VAR=52`.
  - Interno quasi come l'esterno: `inDark` da 0,82 a 0,95.
  - Ombra delle radici più leggera: `rootAO` da 0,32 a 0,18.
  - Meno variazione fra ciocche: `clumpVar` da 0,10 a 0,04.
  - Riflesso a nastro più morbido: `tilt` da 0,30 a 0,20.
  - Selettore V5.2 accanto a V5/V5.1.
- **B. "Luce uniforme" dei capelli** (opzione, spenta per impostazione predefinita):
  - le normali delle card si avvicinano a quelle della forma della testa (cotte in CPU, nessun costo GPU durante la recitazione);
  - fronte e retro della card ricevono la stessa luce.
  - Salvata solo in un nuovo preset `v1_ok_rifinito`.
- **C. Copie più naturali** (facoltativo): nel nuovo preset, al posto della fila regolare di 11 copie, sorgenti vicine diverse con piccole variazioni di orientamento; poi chiusura delle celle scoperte.

**Rischi**
- B cambia le normali solo se attivata, quindi le normali originali restano disponibili.
- ❓ Su Quest: resa e FPS da verificare; il costo GPU non dovrebbe cambiare.
