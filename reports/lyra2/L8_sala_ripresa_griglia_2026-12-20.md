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
