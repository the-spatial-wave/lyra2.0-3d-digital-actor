# L8 HE-1 — Hair Editor nella pagina di prova (2026-12-04)

Stato: **fatto e verificato sul PC, in attesa del lavoro dell'utente nell'editor.** Proposta: `docs/L8_HAIR_EDITOR_proposta_2026-12-04.md`, approvata con editing diretto della geometria in CPU.

Non sono stati creati né modificati: GLB, file Blender, UV, skin/pesi, materiali V5/V5.1, morph. L'Expression Editor e il preset `sorriso__denti_` sono intatti (verificato: `/__preset` lo elenca ancora).

## File
| File | Ruolo |
|---|---|
| `web/lyra-slice/src/l8-hair-editor.js` (nuovo) | Analisi delle card, deformazione in CPU, pannello, preset |
| `src/test-v33.jsx` (solo pagina di prova; copia di sicurezza `backup/test-v33_pre_HE1_2026-12-04.jsx`) | Pulsante "💇 Hair Editor", viste della testa, `?hair_ed=1`, `?hair_style=<nome>` |
| `diag-save.js` (copia di sicurezza `backup/diag-save_pre_HE1_2026-12-04.js`) | Rotta `/__hairpreset` → `reports/lyra2/hair_presets/` con `_storico`; `/__preset` invariata |

## Come funziona
- **Spazio di lavoro**: le posizioni del GLB sono quantizzate (Int16), quindi il bind space è scalato.
  - Fattore misurato S = 0,3254 (bind → metri). Si lavora in metri e si torna indietro.
  - Sfera della testa stimata dalle radici delle card: centro C, raggio 10,2 cm.
- **Card**: 2.969 isole. La radice è il vertice con v minimo. Riga rilevata a +0,2 cm dal centro della testa. Ciocche anteriori automatiche: 206 a sinistra e 357 a destra (peso > 0,5).
- **Riga**: le card della sommità ruotano attorno all'asse avanti–dietro che passa per C, quindi le radici scivolano sulla sfera.
  - Peso per card: pieno entro 1,5 cm dalla riga, nullo oltre 9 cm, sfumato verso la nuca.
  - Peso per vertice: pieno sulla testa, nullo 16 cm sotto il centro, così le punte lunghe restano.
- **Ciocche anteriori e gruppi manuali**: ogni card si piega con perno alla quota "piega".
  - Il punto di attacco resta fermo.
  - Rotazioni avanti/indietro e verso il viso/fuori, con rampa morbida di 7 cm.
  - Volume: spinta orizzontale verso l'esterno che parte da zero alla radice.
- **Gruppo manuale**: clic su una ciocca. Il centro del gruppo è la radice della card colpita; la selezione si estende alle card vicine entro il raggio, con influenza morbida.
- **Normali**: ruotate insieme ai vertici che si muovono. Quelle dei vertici fermi restano i byte originali.
- **Indicatori**:
  - celle dello scalpo scoperte rispetto all'originale (celle di 8°, segnate in rosso);
  - allungamento dei lati dei triangoli (99° percentile e massimo);
  - tempo di calcolo.

## Verifiche sul PC (✅)
- **Non cumulativo**: si applica lo stile A, poi B, B, poi di nuovo A. Posizioni e normali risultano identiche byte per byte alla prima applicazione di A.
- **Ripristino esatto**: con "↺ Originale", Undo/Redo e stile vuoto i buffer coincidono byte per byte con quelli originali (`hairIsOriginal()` = true).
- **Preset**:
  - salvataggio su file `hair_presets/<nome>.json`;
  - il caricamento ridà la stessa geometria byte per byte;
  - `?hair_style=<nome>` applica il preset all'avvio (vale anche per il Quest);
  - la bozza automatica si ripresenta alla riapertura.
  - Il preset di prova è stato cancellato dopo la verifica.
- **Selezione col mouse**: il clic su una ciocca crea il gruppo 1 (card 530, lato destro); con avanti 25° vengono modificate 34 card.
- **Tempi CPU**: 13–110 ms per ricalcolo, solo mentre muovi un cursore. **GPU durante la recitazione: invariata per costruzione** (stessa mesh, stesso skin, nessun morph).
- **Misure indicative**:

| Prova | Card | Scalpo | Allungamento p99 |
|---|---|---|---|
| Riga +1 cm | 1.888 | 18 celle segnalate | 8 % |
| Riga +2,5 cm | 1.888 | 26 celle segnalate | 21 % |
| Ciocche avanti 15° | 619 | come l'originale | 10 % |
| Ciocche verso il viso 15° | 619 | come l'originale | 7 % |
| Volume 1 cm | 619 | come l'originale | 11 % |

- **Lettura visiva** 💡: con la riga a +2,5 cm la riga si sposta in modo leggibile. Le macchie scure alla riga e alla tempia sinistra **c'erano già nell'originale** (retro delle card).
  - Le "celle scoperte" della riga vanno controllate a occhio con la vista "Sopra": l'indicatore conta anche i bordi della calotta.

## Limiti noti
- Testa approssimata come sfera: con riga oltre circa 2 cm alcune radici possono staccarsi o affondare di qualche mm.
- Il ribaltamento delle ciocche resta una possibilità successiva (HE-2).
- L'evidenziazione del gruppo segue l'osso della testa. Sulle punte lunghe, legate al collo e al busto, può risultare un po' spostata.
- ❓ Non verificati: resa e FPS sul Quest con un'acconciatura applicata. La GPU dovrebbe essere invariata, ma la misura non è stata fatta.

## HE-2 — ciocche singole (✅ fatto e verificato sul PC, 04/12)
Richiesta: spostare le ciocche dalla base, toglierle e aggiungerle, modificandole separatamente. Proposta: §6 di `docs/L8_HAIR_EDITOR_proposta_2026-12-04.md`. Copia del modulo HE-1: `backup/l8-hair-editor_HE1_2026-12-04.js`.

**Nel pannello**
- **🖱 Clic sui capelli**: modalità "ciocca singola" (clic = seleziona; Maiusc+clic = aggiungi o togli dalla selezione) oppure "centro gruppo" (comportamento di HE-1).
  - Il clic sceglie la **prima ciocca visibile**: le parti trasparenti della texture vengono scartate, con la stessa soglia alpha del rendering.
- **Ciocche singole**: le ciocche selezionate si vedono in ciano, la gemella interna in azzurro. Controlli:
  - base laterale e avanti/indietro (±5 cm);
  - orientamento attorno alla radice (±90°);
  - sollevamento (−3…10 mm);
  - piega avanti e piega verso il viso.
- **Gemella interna**: casella "sposta anche la card interna gemella". La card interna con la radice più vicina segue gli spostamenti, così lo scalpo resta coperto. "Togli" invece toglie solo la card scelta.
- **🚫 Togli** (anche tasto Canc): la card viene chiusa sulla propria radice. Elenco "Tolte" con ↩ per rimetterle. Una copia, se tolta, viene eliminata.
- **＋ Duplica**: crea una copia della ciocca (stessa texture/colonna dell'atlante, skin e UV), spostata di 0,8 cm, regolabile come le altre. Elenco "Copie" con ✕.
- **↺ Ripristina ciocca**, **Deseleziona**. Undo/Redo, A/B, preset e bozza valgono anche per HE-2.
  - Nel preset: `card` = id dell'isola con la radice come controllo, `copie` = duplicati; `versione_he: 2`.

**Come funziona**
- **Spostamento a catena**: la radice scivola sulla sfera della testa; ogni segmento della ciocca ruota di una quota piena vicino alla radice, che si annulla dopo circa 12 cm di ciocca.
  - Le lunghezze dei segmenti si conservano e la parte bassa trasla rigidamente, senza interruzioni.
  - La prima versione (rotazione sfumata per altezza) stirava le ciocche lunghe fino al 64 % e l'ho sostituita.
- **Copie**: partono dalla sorgente dopo riga, anteriori e gruppi, poi applicano le proprie modifiche.
  - La geometria viene estesa: stessi attributi e tipi, ricostruita solo quando cambia l'elenco delle copie. Gli attributi "interleaved" del GLB sono gestiti.
  - Senza copie la mesh usa di nuovo **la geometria originale del GLB**.

**Verifiche sul PC (✅)**
- **Non cumulativo**: si applica lo stile A (ciocca spostata, ruotata e sollevata, una card tolta, una copia), poi altri stili, poi di nuovo A. Il risultato è identico byte per byte.
- **Ripristino esatto**: la geometria originale torna in uso, con buffer identici byte per byte.
- **Allungamento p99**:

| Prova | Allungamento p99 |
|---|---|
| Base laterale 3 cm | 2,0 % |
| Avanti −2 cm | 3,7 % |
| Laterale −2,5 cm + orientamento 25° + sollevamento 2 mm | 7,7 % |
| 6 ciocche della sommità: laterale 2 cm + orientamento 30° | 2,9 % |

- **Copertura dello scalpo**: invariata in tutte le prove.
- **Tempo di calcolo**: 11–36 ms per modifica.
- **Costo di una copia**: +40/+114 vertici, nessuna draw call in più.
- **Selezione col mouse**: verificata con clic simulati; seleziona card visibili (esterne, con la loro gemella).
- I preset dell'utente `piega_1`, `piega_2`, `piega_3` sono intatti. La bozza di prova è stata cancellata.

**Limiti**
- Gli id delle card valgono per il GLB v34. ❓ La corrispondenza con la v33 non è verificata.
- Lo spostamento della riga di HE-1 usa ancora il metodo sfumato (p99 8–21 %). 💡 Si può portare al metodo a catena, se serve.
- ❓ Non verificati: rendimento sul Quest con molte copie; trascinamento diretto col mouse, non realizzato.

## Partenza calva (✅ aggiunta il 04/12, solo questa funzione)
Copia del modulo prima della modifica: `backup/l8-hair-editor_HE2_2026-12-04.js`.
- **Parti da calva**: tutte le card originali vengono chiuse sulla radice. Le card dell'elenco `visibili` restano visibili.
  - **Capelli completi** torna alla chioma intera, conservando l'elenco.
- **Modalità di clic "aggiungi (calva)"**: il clic sulla testa interseca la sfera dello scalpo.
  - Si rimettono le card con la radice entro il **pennello** (0,2–4 cm; se il pennello non ne contiene, quella più vicina entro 4 cm). Facoltativamente si aggiunge anche la gemella interna.
  - Maiusc+clic le ritoglie. **Svuota** azzera l'elenco.
  - Le radici ancora disponibili si vedono come punti grigi, coperti dalla testa (non trasparono attraverso il viso).
- Le card rimesse si modificano con tutti i controlli esistenti. Copie, Undo/Redo, preset (`calva`, `visibili`) e bozza funzionano come prima.
- **Verifica sul PC**: partenza calva (0/2969 visibili), poi 3 clic → 72 card visibili.
  - Annullando tutto con Undo si ritorna alla geometria originale byte per byte.
  - Nessun errore in console.
  - La bozza dell'utente (vuota) è rimasta invariata.

## Rifinitura v1_ok: V5.2 + luce uniforme (✅ fatta e verificata sul PC il 04/12, in attesa di giudizio estetico)
Proposta: §7 di `docs/L8_HAIR_EDITOR_proposta_2026-12-04.md`, approvata dall'utente (A + B). Il preset `v1_ok` è intatto. V5 e V5.1 sono intatte (stessi file, stesse date).

**A. Texture V5.2**
- Stesso script con `V5_VAR=52`. Parametri come la V5.1, con queste differenze: `inDark` 0,95, `rootAO` 0,18, `clumpVar` 0,04, `tilt` 0,20.
- File: `capelli_v52_{d,n,orm}`, WebP in `public/v5/` (1,26 / 0,12 / 0,05 MB).
- Copertura alpha 0,494 → 0,497. Colore medio sRGB 0,898 / 0,577 / 0,475, più vicino all'originale rispetto alla V5.1.
- Selettore V5.2 nella pagina di prova (`?hair=v52`; in VR ciclo v34 → V5 → V5.1 → V5.2). Copia di sicurezza: `backup/test-v33_pre_V52_2026-12-04.jsx`.

**B. Luce uniforme** (cursore 0–1 nell'Hair Editor, campo `luce` dello stile; 0 = spenta, valore predefinito)
- Le normali vengono avvicinate alla forma della testa: sfera sopra il centro, asse verticale sotto.
- Il segno segue la normale originale, quindi il lato della card visto da fuori (fronte o retro) riceve la stessa luce.
- Il calcolo è fatto in CPU e cotto nel buffer, come il resto dell'editor: **nessun costo GPU durante la recitazione**.
- Copia di sicurezza: `backup/l8-hair-editor_pre_luce_2026-12-04.js`.
- L'indicatore di allungamento ora conta solo i vertici spostati, perché la luce cambia solo le normali.

**Preset `v1_ok_rifinito`**: copia di `v1_ok` (stessa geometria) con `luce` 0,6. Va usato con `?hair=v52&hair_style=v1_ok_rifinito`.

**Verifiche (✅ PC)**
- Con la luce le posizioni restano identiche byte per byte e cambiano solo le normali.
- Rimettendo `luce` 0 si torna alle normali di `v1_ok` byte per byte.
- Il preset si carica dall'indirizzo e usa la texture V5.2.
- Nessun errore in console. Ricalcolo: circa 150 ms.

**Lettura visiva** 💡
- Con luce 0,6 spariscono le strisce lucide a nastro sul lato destro e il tono è più omogeneo, ma la chioma risulta un po' più "piatta".
- Restano alcune macchie scure alla riga (card interne e retro esposti dalla riga spostata) e la fila delle 11 copie: punto C della proposta, non fatto.

❓ Non verificati: resa e FPS sul Quest.

## Prova sul Quest: diagnosi capelli (05/12, pronta; risultati del Quest ❓ da fare)
- **Pagina di prova**: pulsante "▶ Diagnosi capelli (3 config, ~45 s)" sul PC e "▶ DIAGNOSI CAPELLI" in VR. Copia di sicurezza: `backup/test-v33_pre_diagcap_2026-12-05.jsx`.
- **Condizioni**: modello v34, luce V4.1, riposo (idle, vita e parlato spenti).
- **Confronto** fra tre configurazioni:
  1. capelli del GLB, senza acconciatura;
  2. V5.2, senza acconciatura;
  3. V5.2 + `v1_ok_rifinito`.
- **Misura**: 5 s di stabilizzazione e 8 s di misura per ciascuna. Si registrano FPS, frame time medio e p95, CPU, draw call e triangoli.
- Alla fine si ripristinano capelli, acconciatura e luce di partenza.
- **Risultati**: tabellone VR, pannello PC e file `reports/lyra2/diag/L8_diag_fps_*.json` (`"tipo": "diagnosi capelli"`).
- **Verifica sul PC (✅ funzionamento)**: ciclo completo, file salvato, stato di partenza ripristinato (V5.1, geometria originale byte per byte), nessun errore.
  - Le configurazioni hanno 24 draw call. I triangoli passano da 230.422 a 231.126 con le copie (+704).
  - Gli FPS del PC (25–30, scheda in secondo piano) non sono indicativi.
- Link per il Quest: `https://192.168.1.19:5173/test-v33.html?glb=v34&light=v41&hair=v52&hair_style=v1_ok_rifinito&vr=1`.

### Risultati sul Quest 3 (✅ 05/12, VR 120 Hz)
File: `reports/lyra2/diag/L8_diag_fps_2026-12-05T15-01-30.json`. Condizioni: v34, luce V4.1, riposo.

| Capelli | FPS | Frame medio | p95 | CPU |
|---|---|---|---|---|
| GLB (v08d, senza acconciatura) | 94,3 | 10,61 ms | 12,6 ms | 5,15 ms |
| V5.2 | 86,3 | 11,59 ms (+0,98) | 13,4 ms | 5,47 ms |
| V5.2 + `v1_ok_rifinito` | 84,6 | 11,82 ms (+0,23) | 13,7 ms | 5,42 ms |

- **Texture V5.2**: circa +1 ms di GPU, dovuto alla normal map e all'ORM (due texture in più nello shader dei capelli).
- **Acconciatura** (11 copie, luce uniforme): circa +0,2 ms, al limite del rumore della misura. La CPU non cambia: l'acconciatura viene calcolata una volta sola.
- **Stessa sessione, diagnosi FPS** (`…15-00-15.json`): v34 · V4.1 · riposo 79,7 FPS, sorriso D 58,3, sorriso E 55,6.
  - Dal video risulta che girava **con i capelli del GLB** ("cap v34" sul tabellone).
  - Il suo "riposo" applica il sorriso di riposo a 0,8, cioè con morph attivi, mentre la diagnosi capelli non lo applica. I due "riposo" quindi non sono confrontabili (79,7 contro 94,3).
  - I costi principali restano la luce V4.1 (+1,6 ms) e i morph dei sorrisi (+4,6/+5,4 ms), non i capelli.
- 💡 A 72 Hz (13,9 ms per fotogramma) V5.2 + acconciatura sta nel margine. A 90/120 Hz il margine dipende soprattutto da luce e sorrisi.

### Analisi del video della prova (05/12)
Video dell'utente: `Desktop\VARIEEE\28-com.oculus.vrshell-20261205-155626-0.mp4` (6 min 42 s, 1920×1080, 30 fps, HEVC), registrato dal Quest.
- **Metodo**: fotogrammi estratti con PyAV (già presente in `tools/venv_stt`, niente installato) usando `L8_estrai_fotogrammi.py` e `L8_ritagli_video.py`.
  - Panoramica ogni 6 s, poi ritagli di tabellone e testa.
  - Le immagini di lavoro sono temporanee e non salvate nel workspace.

**Sequenza (✅ letta dal tabellone)**

| Tempo | Cosa succede |
|---|---|
| 0–15 s | Home del Quest e browser |
| ~15–60 s | Ingresso in VR, menu |
| ~60–240 s | **Diagnosi FPS** con capelli del GLB ("cap v34"): v33/v34 × luce Originale/V4.1 × riposo/D/E; tabellone dei risultati a ~240 s |
| ~258–305 s | **Diagnosi capelli**: GLB (~260–270 s) → V5.2 (~275–285 s) → V5.2 + `v1_ok_rifinito` (~290–300 s) |
| ~305–360 s | Risultati sul tabellone (94 / 86 / 84 FPS, gli stessi del file) |
| ~360–400 s | Menu e controller vicino a Lyra |

- La misura risulta **regolare**: nessun blocco visibile, e il frame peggiore nelle tre fasi dei capelli resta fra 20 e 26 ms.

**Lettura visiva** 💡 (Lyra a circa 2 m, ripresa compressa: vale come impressione, non come giudizio di dettaglio)
- **GLB**: chioma liscia e uniforme, rosa-corallo, ma un po' "piatta"; le onde si leggono poco.
- **V5.2**: si vedono di più fili e ciocche, le onde sono più leggibili e le punte più chiare. Il tono generale resta lo stesso, senza chiazze evidenti.
- **V5.2 + `v1_ok_rifinito`**: la sommità è più piena, la riga spostata e le ciocche davanti incorniciano il viso. A questa distanza le macchie viste sul PC da vicino (riga, card interne) e la fila delle copie **non si distinguono**.
- ❓ **Non giudicabili dal video**: dettaglio della riga e della fronte da vicino, retro della testa, resa in movimento (parlato, idle). Il video non ha riprese a meno di 1 m dalla testa.
- 💡 Per giudicare il dettaglio serve una ripresa ravvicinata del viso e della riga (circa 50 cm), di fronte e di tre quarti, con i capelli in V5.2 + `v1_ok_rifinito`.
- ❓ I draw call nella diagnosi capelli (152 / 136 / 150) variano per motivi non chiariti. I triangoli seguono le copie (+1.436 per i due occhi). Non influisce sulla lettura degli FPS.
