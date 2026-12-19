# L8 — Traccia Volto modificabile: microespressioni nella Sala di ripresa (19/12/2026)

> Branch `codex/lyra-p1-prova`, sopra il checkpoint `9f2face` (Sala di ripresa). **Locale, non committato, niente push.** Solo PC con il server di sviluppo (5173/5174): nel sito pubblico l'editor non compare; le chiavi salvate in una scena invece si riproducono ovunque (anche in VR).

## Come funziona
- **Chiavi di microespressione** (`tracce.volto_chiavi` nel file della scena): ognuna ha tempo d'inizio, salita, tenuta, rientro, intensità e pesi. Si sommano **sopra** la recitazione di base (preset, vita nel parlato, blink, sorriso finale) e fuori dal loro intervallo non cambiano nulla: il volto torna da solo alla recitazione di base. Calcolo puro in `src/l8-volto-chiavi.js` (25 test in `scripts/test-volto.mjs`).
- **Priorità del lip-sync**: durante la voce di Sara (fonemi della timeline, pause di regia escluse) gli scarti della bocca si azzerano con rampe di 0,1 s; nelle pause il sorriso della chiave è intero. Sopracciglia e palpebre valgono sempre.
- **Stesso volto in anteprima e nel video**: tutto dipende solo dal tempo della scena. I cursori non fissati (bozza) si vedono solo a scena ferma e mai nell'export.
- **Interfaccia** (sotto la timeline): parole della voce cliccabili; cursori Sopracciglia / Palpebre / Sorriso (intensità come frazione della ricetta Signature Smile 70), simmetrico o sx/dx; «Altri morph» con i gruppi dell'Expression Editor; ＋ Aggiungi chiave, ↩ Volto di base, «solo base» per il confronto; chiave selezionata: tempo ±0,05 / al cursore, salita, tenuta, rientro, intensità, 🗑 Cancella; sulla riga Volto i rombi si cliccano e si trascinano.
- **Salvataggio**: 💾 Salva come nuova ripresa → `/__ripresa` (`ripresa-save.js`) copia la scena di partenza **letta dal disco** e cambia solo `volto_chiavi` (+ nome, riferimento, `ripresa_volto`); numero successivo libero, mai sovrascritto. La ripresa si riapre da sola e compare nel repertorio (Scene → «Riprese con il volto ritoccato»). Nomi: `…_v6` → `…_v7`; le riprese delle schede diventano `<id>_scheda_vN_volto_v1` (fuori dalla numerazione delle schede: provato con `prova_propongo_scheda_v2`, file di prova poi cancellato).
- **Protezioni**: ⏺ Esporta video rifiuta se ci sono chiavi non salvate (il video prenderebbe il nome della scena di partenza); «solo base» non vale mai nell'export e si spegne al cambio di scena; cambiare scena con chiavi non salvate chiede conferma.
- ⚠ **Limite**: ricompilare una scheda in Produzione (±0,1 di P2a) riparte dalla scheda e **non porta con sé** le chiavi del volto. Le chiavi appartengono alla ripresa salvata. 💡 Prossimo passo: chiavi dentro la scheda.

## Prova: sopracciglio su «prova» in «Facciamo una prova?»
Ripresa **`scena02_r2_sig_presento_v7`** (da v6, intatta): una chiave a 11,93 s (attacco di «prova»), sopracciglio **destro di Lyra** alza la coda 0,30 + centro 0,10, salita 0,2 s, tenuta 0,4 s, rientro 0,5 s (finito a 13,03 s, prima del sorriso pieno).
- ✅ Volto fermo: clic su «prova» → cursori → morph sul modello subito (browOuterUpRight 0 → 0,30, sinistro 0).
- ✅ Con il mouse: rombo trascinato da 11,93 a 10,96 s (il rilascio non sposta il cursore), cursore «Altri morph» browDownLeft trascinato a 0,57 (modello 0,57 subito), ⇤ al cursore, ↺ Annulla modifiche (chiave di nuovo a 11,93 s, file intatto).
- ✅ Chiave: aggiunta, tempo +0,05 e ritorno, intensità 50 % (0,15) e 100 %, seconda chiave di sorriso nella pausa 10,7 s (sorriso 0,55 in pausa, 0,15 = base durante «Facciamo»), cancellata.
- ✅ In riproduzione, «solo base» contro chiave: differenza sul sopracciglio destro = +0,30 a 12,13 s, +0,28 a 12,6 s, +0,13 a 12,8 s, 0 a 13,0 s; il sinistro identico. Dopo il salvataggio e la riapertura (↺ dall'inizio) gli stessi valori.
- ✅ `v7` = `v6` tranne la traccia delle chiavi (controllato nei test). Salva-e-riapri provato anche con una ripresa di prova (v8), poi cancellata.
- ✅ Export `reports/lyra2/video/lyra2_scena02_r2_sig_presento_v7_2026-12-19-07-15-48.mp4`: **1080×1920** (9:16 esatto, prima 1080×1916), 14,66 s, audio 48 kHz. Confronto **a occhio** dei fotogrammi v6/v7 sulle sopracciglia 11,8–13,0 s (la misura certa è quella dei morph sul modello, sopra): nella v7 il sopracciglio a sinistra dello schermo sale da ~12,0 s, è più alto a 12,3–12,7 s e torna come nella v6 a 13,0 s → `reports/lyra2/screens/L8_volto_sopracciglio_prova_v6_v7_2026-12-19.png` (sopra v6, sotto v7). Nella v6 a 12,43 s c'è un blink automatico, non legato alla chiave.
- ⚠ Il primo export della v7 è uscito rovinato (25 s, pacchetti illeggibili, 5 pause del disegno): cancellato e rifatto. **Come riconoscerlo**: durata molto sopra 14,7 s o più di 2–3 «pause del disegno» nel messaggio → rifare l'export (1 su 3 oggi). Il secondo ha 2 pause e la voce +20/+80 ms rispetto alla scena. Sincronia e pause dell'esportazione: difetto già presente, da correggere a parte.
- ✅ 25/25 test volto, test scheda invariati, build = 0, nessun `__scheda`/`__ripresa` in `dist/`. Telefono 375 px: monitor → repertorio → timeline → volto, nessuno scorrimento orizzontale.
- 🔎 L'errore «Unexpected token '<' … not valid JSON»: **riprodotto oggi** al primo salvataggio — un file appena creato in `public/` per un attimo non viene servito e al suo posto arriva la pagina HTML. Il salvataggio delle riprese ora aspetta il file prima di riaprirlo. 💡 Probabilmente è la stessa causa degli errori visti il 18/12 con i salvataggi `_scheda_vN` del pannello Produzione (non corretti lì).
- ⚠ `public/scene/scena02_r2_sig_presento_v7.json` finisce nel sito pubblico all'unione in `main` (come le altre scene).
- ❓ Audio udito, Quest (le chiavi passano dallo stesso lettore, non provato in VR).
- 💡 Nota: a scena ferma la «vita nel parlato» non agisce (le sopracciglia della domanda si alzano da sole solo in riproduzione), quindi la bozza mostra la chiave sopra il volto di base senza quell'alzata.

## Per rifarla da sola
1. Repertorio → **Scene** → **Mi presento** (la v6).
2. Sotto la timeline, clic sulla parola **prova**.
3. In «Volto · microespressioni» togli **simmetrico**, porta **Alza la coda · dx** a 0,3 (e se vuoi **Alza al centro** a 0,1).
4. **＋ Aggiungi chiave a 11,93 s**; regola **Tenuta** e **Rientro** se lo vuoi più breve o più lento.
5. ▶ Riproduci (o ↺) per vederla; **solo base** per il confronto.
6. **💾 Salva come nuova ripresa** → si apre la ripresa successiva libera (la v7 esiste già: sarà la v8).
7. 🎬 Produzione → **⏺ Esporta video** (file in `reports/lyra2/video/`).
