# L8 — Sala di ripresa a griglia (2026-12-20)

Branch `codex/lyra-p1-prova`, commit locali, **niente push**. Pagina: `http://localhost:5174/test-v33.html?scene=visita_studio_scheda_v4` (server del PC).

## Disposizione (desktop, ≥ 761 px)
- **Sinistra — monitor**: Lyra in tempo reale, colonna più larga (1,55 : 1). Sotto: riproduzione, Formato 16:9 / 1:1 / 9:16, Zoom, Orbita, Altezza, ⟲. Il monitor si reinquadra da solo quando la griglia cambia misura.
- **Destra — tre schede** con linguette fisse; scorre solo il contenuto:
  - **Produzione**: scheda della scena (battute, parole d'aggancio, gesti, ±0,1 s), Compila / Salva ripresa / Annulla, poi riprese, Esporta video, test, editor e Configurazione di ripresa.
  - **Volto**: cursori delle microespressioni e comandi della chiave selezionata.
  - **Repertorio**: Scene, Espressioni, Pose, Gesti (categorie esistenti).
  - Le tre schede restano caricate (quella chiusa è solo nascosta) e ognuna ricorda dove l'avevi fatta scorrere.
- **In basso — timeline** a tutta larghezza: Voce, Corpo, Volto e parole; sempre visibile, scorre in orizzontale al suo interno se la finestra è stretta.
- Barra in alto: logo, «Sala di ripresa», Archivio, VR. Il titolo grande è stato tolto per dare spazio al monitor.
- Telefono (< 761 px): una colonna (monitor, schede, timeline), come prima.

## Collegamenti timeline → schede
- **Clic su un rombo del Volto**: Lyra va all'istante della chiave (chiave + salita), si apre **Volto** con i comandi di quella chiave in vista.
- **Clic su un gesto della traccia Corpo**: Lyra va al momento in cui la mano è in posa, si apre **Produzione** con la battuta del gesto evidenziata (bordo magenta) e in vista; se la scheda della scena non era caricata, si carica da sola. Scene non da scheda: avviso che i gesti si regolano solo nelle scene di produzione.
- **Regolazioni del gesto** (±0,1 s): la prova si ricompila e si riapre **allo stesso punto della timeline** (prima ripartiva da 0 s); le chiavi del volto non salvate restano.

## Prova su «Visita allo studio» v4 (1440×900, browser del PC)
- ✅ Clic sul rombo del sopracciglio su «prova» (7,71 s) → scheda Volto, «Modifichi la chiave delle 7,71 s», Lyra a 7,91 s.
- ✅ Intensità 100% → 142%: sul modello (mesh `G9EyebrowCards`) `browOuterUpRight` 0,30 → 0,426 e `browInnerUp` 0,10 → 0,142, subito, a scena ferma.
- ✅ Scorrendo la colonna destra e passando Volto → Repertorio → Volto: monitor (y 62, alto 638), canvas, linguette (y 63) e timeline (y 712, alta 176) non si muovono di un pixel; la pagina non scorre (altezza documento = finestra); stessa chiave selezionata, 142%, Lyra a 7,91 s con gli stessi valori del sopracciglio.
- ✅ Clic su «Un dettaglio» → Produzione, battuta 2 evidenziata e visibile, Lyra a 4,92 s (mano in posa).
- ✅ «mano +0,1» → prova ricompilata, mano in posa a 5,02 s, Lyra resta a 4,92 s, intensità 142% della chiave conservata; «−0,1» riporta i tempi della v4.
- Le regolazioni della prova non sono state salvate: il file v4 è invariato; la prova `_scheda_prova` è quella che si riscrive ogni volta.
- Schermata: `screens/L8_sala_ripresa_griglia_2026-12-20.jpg` (Lyra, tre linguette, comandi della chiave, timeline a tutta larghezza). Per la foto la camera è stata messa a quella della scena e poi riportata alla regolazione trovata sul PC (zoom 0,30×, orbita 8°).
- Corretti durante la prova: pulsanti ± dei tempi che uscivano bianchi fuori dai riquadri a tendina; bordo chiaro rimasto su una battuta deselezionata.
- Test: test-volto 48/48, test-scheda senza ❌, build 0, nessun endpoint del PC nel sito.
- ❓ Non provato sul Quest (la Sala è uno strumento del PC); non provato a finestre più basse di 900 px (il monitor si accorcia, la timeline resta).

## Rifinitura approvata (20/12): titolo discreto e prova a 1366×768
- Disposizione e comportamento della Sala approvati dall'utente il 20/12.
- Il titolo della ripresa non è più in grande dentro il monitor: sta su una riga accanto a «MONITOR» (es. «MONITOR · Visita allo studio · ripresa 4 · volto ritoccato · scheda»), tagliato con «…» se non ci sta. Il titolo era solo sovrapposto in HTML: l'export non cambia.
- ✅ Prova a **1366×768** (rombo del sopracciglio selezionato, scheda Volto aperta): la pagina non scorre (altezza = 768); canvas di Lyra 66–466 px (alto 400 px), linguette 63–117, timeline 580–756 con tutte e tre le tracce e la riga delle parole (724–745), senza scorrimento interno (né orizzontale né verticale). Scorrendo i controlli del Volto da cima a fondo (0–254 px) canvas, linguette e timeline restano fermi; i comandi della chiave (Tempo, Salita, Tenuta, Rientro, Intensità) restano raggiungibili nella colonna.
- Schermata: `screens/L8_sala_ripresa_1366x768_2026-12-20.jpg` (camera della scena per la foto, poi riportata alla regolazione trovata sul PC).

## Zoom minimo: Lyra intera in ogni formato (20/12)
- Problema (✅ misurato): a 0,3× nel primo piano finale (da ~6 s) la camera andava a soli 3 m e restava puntata sul viso: i piedi uscivano dal quadro (fondo della figura a −1,45 in coordinate dello schermo, bordo = −1) in tutti e tre i formati. Nel campo largo invece Lyra restava piccola in alto.
- Nuova carrellata sotto 1×: va in modo uniforme dal quadro della scena (1×) fino a **0,2×** = Lyra intera con aria attorno (figura ~55% dell'altezza del quadro), e intanto il centro del quadro scende verso il centro della figura (a metà tra testa e piedi). La distanza della figura intera si calcola dall'altezza di Lyra nel momento e dalle proporzioni del formato (più lontana in 9:16, dove la gonna e le braccia devono entrare in larghezza). Sopra 1× (avvicinamento e limite su pelle, vestito e capelli) non cambia nulla.
- ✅ 60 prove (16:9, 1:1, 9:16 × zoom 0,2 e 0,5 × fronte, lato 90°, dietro dall'alto 30°, tre quarti dal basso −20° × 0,5 / 2,3 / 5,0 / 8,5 s): nessun vertice di pelle, vestito, decolleté o capelli fuori dal quadro. A 0,2× la figura occupa da −0,55 a +0,55 (16:9, 1:1) e da −0,53 a +0,52 in altezza, ±0,46 in larghezza (9:16).
- ✅ A occhio: 16:9, 1:1 e 9:16 a 0,2× nel primo piano finale, Lyra intera dai capelli alle scarpe. Schermata `screens/L8_zoom_minimo_9x16_primo_piano_2026-12-20.jpg`.
- Il valore 0,3× che avevi salvato per la v4 in 9:16 resta, ma ora inquadra di più (tra il quadro della scena e la figura intera).
- Riga in alto del monitor: su monitor stretti (sotto 760 px) formato e camera scendono sulla riga sotto, così non si sovrappongono al titolo della ripresa.
- Test: test-volto 48/48, test-scheda senza ❌, build 0.

## Pedana sotto Lyra → pavimento sfumato, sfondo dentro la scena (20/12)
- Problema (segnalato dall'utente): la pedana (disco grigio a bordo netto, raggio 1,5 m) a zoom 0,2× usciva dal quadro in 9:16 con il bordo tagliato.
- Ora è un **pavimento sfumato**: stesso grigio sotto i piedi e la gonna (fino a ~0,7 m), poi si dissolve nel fondo senza contorno, in qualsiasi formato e distanza.
- Scoperto nella prova: il blu del monitor era solo uno sfondo della pagina dietro un canvas trasparente. Nell'MP4 l'alfa si perde: lo sfondo usciva **nero** (in tutti gli export finora) e il pavimento sfumato tornava grigio pieno con il bordo (1° export di prova), poi con un anello a frange (2° export, colore scurito insieme all'alfa).
- Soluzione: lo stesso gradiente blu del monitor è ora **lo sfondo della scena 3D** (in VR nessuno sfondo, come prima). ✅ Export `video/lyra2_visita_studio_scheda_v4_9x16_zoom20_2026-12-20-01-42-50.mp4`: 720×1280, 30 fps, voce +17 ms, sfondo blu come nel monitor, pavimento senza bordi (`screens/L8_pavimento_sfumato_9x16_zoom20_2026-12-20.png`). I due export di prova precedenti (`…01-40-48`, `…01-41-52`) sono da scartare.
- ⚠ Cambio di aspetto degli MP4: da questa versione lo sfondo è blu come nel monitor, non più nero.
- Sul monitor si vede ora il riquadro del formato (lo sfondo del canvas è un po' più chiaro di quello della pagina ai lati): fa da mirino.
- ⚠ `index.html` (home del sito) usa lo stesso file: con l'unione in `main` anche il sito avrà pavimento sfumato e sfondo nel canvas (non pubblicato: niente push).
- Test: test-volto 48/48, test-scheda senza ❌, build 0.
