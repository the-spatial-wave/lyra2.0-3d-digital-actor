# L8 — «Sala di ripresa» nel viewer v36 (19/12/2026)

> Branch `codex/lyra-p1-prova`, dopo P2a (`c44fe3d`). **Anteprima locale, non committata, niente push.** Pagina: `test-v33.html` (nel sito diventa la home all'unione in `main`).
> Riferimento: JPG dell'utente. ❓ L'HTML del prototipo (link privato ChatGPT) non è nel workspace: palette e misure ricostruite dal JPG, in variabili CSS.

## Cosa cambia
- Fondo blu notte, intestazione «Lyra · Digital Actor» con **🗄 Archivio** e **🥽 VR**; titolo «Sala di ripresa».
- **Monitor** con Lyra al centro (canvas dentro il monitor; con una scena aperta e 9:16 il canvas è una colonna verticale centrata), scritte MONITOR / 9:16 · LYRA V36 / tempo / titolo della scena.
- **Un solo gruppo di comandi** sotto il monitor (Riproduci/Pausa, ricomincia, cursore sul tempo effettivo `SCENE.t`/`SCENE.dur`, chiudi), collegato allo Scene Player; la vecchia barra `#scene-bar` è nascosta.
- **Timeline della scena** (sola lettura, clic = vai): voce di Sara con le parole, corpo (gesti), volto (preset), cursore.
- **Repertorio** a destra (sotto il monitor sul telefono): schede Scene, Espressioni, Pose, Gesti con le stesse funzioni di prima; **Configurazione di ripresa** (9:16, rileggi il file, A/B); **🎬 Produzione** invariata (strumenti, Esporta video, editor, scheda P2a).
- **Archivio**: tutto lo storico dietro un solo comando, nella stessa pagina. Modalità Quest e pannello VR invariati.
- File: `src/l8-studio.jsx` (nuovo), `src/test-v33.jsx` (impaginazione, `frameCanvas`), `test-v33.html` (stili).

## Verifiche (PC, server http 5174)
- ✅ «Mi presento» v6 dal nuovo Riproduci fino a 14,3 s: `scena02.wav` caricato, a fine scena `LYRA_Signature_Smile_Corrective` 0,7 + `mouthSmile` ≈ 1 (sorriso finale). Schermata: `reports/lyra2/screens/L8_sala_di_ripresa_mi_presento_fine_2026-12-19.jpg`.
- ✅ `#scene-bar` non visibile. Cursore trascinato a mano → pausa e salto a 12,05 s; clic sulla timeline → pausa e salto a 7,13 s; dopo ✕ il canvas torna a tutta larghezza. Nome del file della scena aperta e gli errori dello Scene Player (prima solo nella vecchia barra) sotto i comandi / nella timeline.
- ✅ Produzione: ripresa v2 riaperta, mano −0,1 → prova ricompilata, comandi e timeline seguono la scena riaperta; Esporta video ed editor presenti.
- ✅ Repertorio: Smile 70% (scheda Espressioni) e «Ti propongo» (scheda Gesti) funzionano; Archivio si apre e si chiude.
- ✅ Telefono (375×812): monitor → comandi → repertorio → timeline, nessuno scorrimento orizzontale.
- ✅ `node scripts/test-scheda.mjs` 21/21; `npm run build` = 0; `__scheda` assente da `dist/`.
- ✅ Expression Editor: si apre a destra, il repertorio si nasconde e Lyra resta visibile; ✕ lo richiude e il repertorio torna.
- ❓ Audio udito, Esporta video (non lanciato: scarica un file), Hair Editor, Quest.
- ❓ In console un errore «Unexpected token '<' … not valid JSON», visto una volta durante le prove P2a e poi solo come residuo di caricamenti precedenti; non riprodotto. Vite risponde 200 con `index.html` ai file mancanti, quindi va ancora cercato.
- ⚠ Le misure sul PC (FPS, catture) da ora usano il canvas dentro il monitor, non la finestra intera: non sono confrontabili con i report precedenti.
- 💡 ▶ Riproduci senza scena scelta avvia l'ultima scelta (all'apertura: R2 Signature, condivisa con il pannello VR); la timeline vuota lo scrive.
- 💡 Miniature: per ora iniziali colorate; si possono generare dal viewer (non dal prototipo, per non pubblicare immagini non approvate).

## Punto di partenza prima del volto modificabile (19/12, export di prova)
Export dal pulsante ⏺ Esporta video della Sala di ripresa: `reports/lyra2/video/lyra2_scena02_r2_sig_presento_v6_2026-12-19-06-59-52.mp4` (5,6 MB). Misure con `docs/scripts/L8_verifica_video.py` (PyAV, sola lettura):
- ✅ 1080×1916 (0,5637 contro 0,5625 del 9:16 esatto: 4 px in meno in altezza; uguale agli export del 18/12). Durata 14,65 s = scena 14,3 s + 0,4 s di coda.
- ✅ Audio presente (48 kHz, picco 1,03), cinque tratti di voce come le cinque battute.
- ⚠ Sincronia: la voce nel file arriva **+110 ms** dopo l'istante previsto dalla scena (stesso scarto su tutte e cinque le battute, quindi nessuna deriva). Negli export precedenti, misurati con lo stesso metodo: +140 ms (14/12), +40/+50 ms (18/12). ❓ Bocca contro voce nel file: non misurabile in modo affidabile (apertura della bocca contro inviluppo dell'audio: correlazione ≤ 0,40, ritardo stimato da +40 a +280 ms a seconda del riquadro, a ~15 fotogrammi al secondo); la prima stima sul riquadro sbagliato (occhi) è scartata. Lo scarto della voce è un difetto **già presente** dell'esportazione, non della Sala di ripresa: 💡 da correggere a parte.
- ⚠ Cadenza: ~15,6 fotogrammi al secondo in media (218 fotogrammi in 14 s), come negli export del 18/12: il PC disegna a quella velocità a 1080×1916 nel pannello dell'app. Lo sfondo del video è nero (canvas trasparente), come prima.
- ❓ Audio udito: non verificabile da qui.
