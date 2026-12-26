# L8 · Bocca C e recitazione «Vieni nel mio palco» nella Sala (26/12/2026)

Scelta dell'utente: provino **«dopo 2»**. Poi confermata come **recitazione ufficiale della v36**. Il file GLB v36 non è stato modificato.

## Cosa cambia
- **Bocca C** (`web/lyra-slice/src/l8-bocca.js`), attiva per tutto il parlato della Sala:
  1. il fonema `ɪ` di Sara muove la bocca come una «i» (prima restava senza visema);
  2. la discesa degli angoli dovuta ai visemi è attenuata con `LYRA_Signature_Smile_Corrective`, nulla su P/B/M e F/V e fuori dalla voce.
- **Labiale di prima**: `test-v33.html?bocca=A`.
- **Ripresa** `public/scene/vieni_palco_v1.json` («Vieni nel mio palco» nel Repertorio), voce Sara `l7a/scene/vieni_palco`, espressioni `LYRA_palco_morbida` e `LYRA_palco_mezzo_sorriso`.
- **Sguardo più fermo**: campo facoltativo `saccadi` (0–1) nella scena, letto da `alive.js`; le scene senza campo restano come prima.

La recitazione (sopracciglio, mezzo sorriso, testa) sta solo in questa ripresa; la bocca C vale per tutte.

## Verifiche sul PC
- ✅ Pesi del volto uguali al provino «dopo 2»: differenza 0 su 17 fotogrammi e 10 pesi.
- ✅ Riproduzione normale con voce, nessun errore in console; «Mi presento» v6 calcolata per intero.
- ✅ Export GLB `lyra2_v36_Vieni_nel_mio_palco_anim_v01.glb`: correttivo e sopracciglio nelle tracce, validator 0 errori.
- ✅ Test: scheda, volto, proposta gesti, copione da registrazione, sincronia, privacy.
- ❓ Quest, export MP4, ascolto della voce: non provati.

## Tornare indietro
Copie dei file precedenti sul PC, fuori dal sito.

## Espressioni riusabili (26/12, seconda parte)
- **Repertorio → Espressioni**: Voce morbida, Sopracciglio complice, Mezzo sorriso complice (con l'inclinazione della testa). Fuori dal pannello VR finché non sono provate sul Quest.
- **Produzione**: le stesse tre nel menu dell'espressione di ogni battuta con un gesto (senza movimento di testa: lì la testa è del gesto).
- **Volto**: pulsanti «★ Sopracciglio complice» e «★ Mezzo sorriso complice»: aggiungono al tempo del cursore una chiave con pesi, tempi e testa, in qualsiasi ripresa. Le chiavi si sommano a ciò che c'è: sopra un sorriso già presente l'effetto è più forte, si regola con Intensità.
- Provate sul PC nel Repertorio e dentro «Mi presento» v6; test del volto 51/51.

Nel sito pubblico: bocca C, scena «Vieni nel mio palco» e le tre espressioni nel Repertorio. Produzione e Volto restano strumenti del PC.
