# L8 — Flusso di produzione completo: copione → recitazione → gesto e volto → ripresa → MP4 (19/12/2026, sera)

> Branch `codex/lyra-p1-prova`, dopo `a2d690b` e `4797906`. Solo PC, server di sviluppo. **Commit locale, niente push.** Riferimento approvato: «Mi presento» v7.

## 1. Le microespressioni restano quando si sposta un gesto
**Come**: le chiavi della traccia Volto ora stanno **dentro la scheda** (`scheda.volto = { chiavi, firma }`). Il compilatore (`compila`, invariato) fa la scena; `conVolto` (src/l8-scheda.js) riaggancia le chiavi **identiche** (istante di scena, intensità, pesi, salita/tenuta/rientro). La **firma** è l'impronta della voce su cui le chiavi sono state posate: clip, inizio del parlato, ogni parola con il suo istante. Se cambia (testo o tempi della voce, inizio del parlato) le chiavi restano e compare l'avviso «la voce è cambiata… rivedi la posizione» (nel pannello Produzione e sopra i cursori del Volto).
- Ricompilando dalla Produzione (±0,1) si mandano le chiavi **della scena aperta**, anche non ancora salvate.
- **Numerazione unica**: una ripresa di scheda salvata dal Volto o dalla Produzione è sempre `<id>_scheda_vN` (primo numero libero, mai sovrascritto). Il nome `_volto_vN` del 19/12 non si usa più. Le scene scritte a mano (es. `scena02_r2_sig_presento_v7`) continuano come prima.
- Dopo un salvataggio dal Volto la Produzione prende la nuova ripresa come punto di partenza; cambiare ripresa con chiavi non salvate chiede conferma.
- ✅ Avviso provato dal server con la v3 aperta: stessa voce e gesto spostato → nessun avviso; inizio del parlato 1,4 → 1,6 → avviso; **testo nuovo** (scheda di partenza senza volto, altra voce) → avviso, chiave conservata allo stesso istante. L'avviso compare anche sopra i cursori del Volto, dove «💾 Salva come nuova ripresa» resta attivo per confermare le chiavi riviste sulla voce nuova.
- Le prove non salvate (`_scheda_prova`) non compaiono nel Repertorio.

**Prova su una copia di `prova_propongo_scheda_v2`** (v2 intatta):
- ✅ Chiave su «prova» (sopracciglio dx 0,30 + centro 0,10) → salvata come `prova_propongo_scheda_v3`, riaperta.
- ✅ Produzione: mano +0,1 → la prova ricompilata ha la mano 2,79 → 2,89 s (entrata 2,19 → 2,29) e la **chiave identica** (stesso JSON, 2,71 s); rombo allo stesso istante.
- ✅ 💾 Salva ripresa → `v4`; pagina ricaricata con `?scene=prova_propongo_scheda_v4`: chiave a 2,71 s, gesto +0,1.
- ✅ In riproduzione v2 contro v4: mano destra più tardi (a 2,4 s: 1,215 contro 1,194 m), sopracciglio dx +0,30 sulla chiave, sinistro uguale.
- ✅ Voce e labbra: la prova è che gli **ingressi sono identici** (traccia `parlato`, clip, modalità bocca, WAV e timeline non toccati). Il confronto in riproduzione non distingue: visemi v2/v4 max 0,17, ma due riproduzioni della stessa v2 differiscono fino a 0,48.
- Le copie di prova v3/v4 sono state cancellate (sarebbero finite nel sito all'unione).
- ✅ Test automatici: 46/46 volto (chiave identica dopo ±0,1, avviso con una parola spostata di 0,05 s o con l'inizio del parlato cambiato, ogni ripresa salvata si ricompila identica chiavi comprese), test scheda invariati.

## 2. Scena nuova da copione: «Visita allo studio»
Scheda `public/scene/schede/visita_studio.scheda.json`, voce di Sara generata una volta (`docs/scripts/L8_SP_sara_scheda.py`, 10 s): `public/l7a/scene/visita_studio.wav` + timeline, 3 battute, pause 0,35 s, 16 parole tutte nella battuta giusta («C’è» compreso). Fonema `ɪ` non mappato nella battuta 1, come nelle voci già approvate.
1. «Oggi ti propongo una visita al mio studio.» — Ti propongo su «propongo».
2. «C’è un dettaglio da osservare.» — Un dettaglio su «dettaglio».
3. «Facciamo una prova?» — sopracciglio su «prova» dalla timeline, poi Signature Smile 70%.

Passi (in momenti diversi, ognuno salvato e riaperto):
- `visita_studio_scheda_v1`: compilata dalla Produzione (10,07 s, nessun gesto sovrapposto).
- `v2`: chiave Volto su «prova» (7,71 s; dx coda 0,30 + centro 0,10; salita 0,2 / tenuta 0,4 / rientro 0,5 s).
- **`v3`** (finale): Produzione, «Ti propongo» rilascio +0,3 s (la mano restava in posa solo 0,3 s: ora 2,05 → 2,57 s); chiave ancora a 7,71 s.

✅ Riproduzione di v3 dopo il ricaricamento (link `http://localhost:5174/test-v33.html?scene=visita_studio_scheda_v3`): 1080 fotogrammi in 10 s, nessun fermo > 60 ms; labbra attive nelle tre battute (PP chiuso su «propongo» e «prova»); mano dx in posa 2,05–2,6 s e su «dettaglio» 4,92–5,3 s; sopracciglio dx 0,45 contro sx 0,15 a 7,91 s, rientrato a 8,7 s; nel parlato il sorriso resta al lip-sync, a voce finita Signature 1,0/0,95.

## 3. Export MP4 e correzione
**Primo export (esportatore com'era)**: `lyra2_visita_studio_scheda_v3_2026-12-19-07-39-52.mp4` — **non utilizzabile**: 1080×1920 a 14 fps, 35 buchi oltre 0,1 s sparsi su tutta la scena, voce +420/+480 ms rispetto ai tempi della scena. Cause misurate: il viewer a 1080×1920 disegna ~20 fps su questo PC (mediana 49 ms, 23 fotogrammi oltre 100 ms); l'orologio della scena avanza al massimo 0,1 s per fotogramma, quindi l'apertura prima della voce andava al rallentatore e la voce partiva tardi.

**Correzione circoscritta** (src/l8-video-export.js, src/l8-scene-player.js):
- durante l'export l'orologio della scena segue il tempo reale (`SCENE.tempoReale`), solo durante la registrazione;
- risoluzione predefinita **720×1280** (9:16; il viewer ci disegna ~41 fps). Per 1080 su una macchina più potente: `width: 1080`.

**Secondo export**: **`reports/lyra2/video/lyra2_visita_studio_scheda_v3_2026-12-19-07-41-58.mp4`**
- ✅ 720×1280 (9:16 esatto), 10,39 s, 24,5 fps, audio 48 kHz.
- ✅ Voce −120 ms costante rispetto ai tempi della scena (−120/−120/−120 sulle tre battute, nessuna deriva): l'apertura prima della prima parola dura 0,12 s in meno (una pausa del disegno a 0,13 s, prima della voce).
- ✅ Labbra–voce su «prova»: labbra chiuse 7,61–7,67 s, «p» nella voce 7,59–7,64 s → entro un fotogramma (~+30 ms). Su «propongo» la chiusura è meno netta. Fotogrammi: `reports/lyra2/screens/L8_visita_studio_v3_labbra_prova_2026-12-19.png`.
- ✅ Sopracciglio nel video: il destro di Lyra (a sinistra nello schermo) sale fra 7,73 e 8,31 s e rientra a 8,52 s (a 8,70 un blink automatico) → `L8_visita_studio_v3_sopracciglio_prova_2026-12-19.png`. Sorriso finale visibile.
- ⚠ **Gesti poco visibili**: con la camera della R2 (mezzo busto, dist 1,25) «Ti propongo» e «Un dettaglio» restano in basso e al bordo sinistro dell'inquadratura, in parte tagliati (`L8_visita_studio_v3_fotogrammi_2026-12-19.png`). Nella R2 il gesto «Mi presento» è centrale; questi due sono laterali. 💡 Variante possibile: camera più larga nella scheda (dist maggiore) come v4 — da decidere.
- ⚠ Scatti residui: un buco di 0,3 s a 0,13 s (prima della voce) e 11 fotogrammi da 70–90 ms, soprattutto fra 3,4 e 4,8 s. ❓ Audio ascoltato.
- **Terzo export** (ripetibilità) `lyra2_visita_studio_scheda_v3_2026-12-19-07-47-53.mp4`: 720×1280, 22,4 fps, 10,44 s, voce +30 ms costante rispetto alla scena, nessun buco oltre 90 ms (23 fotogrammi da 70–90 ms). Labbra–voce su «prova»: labbra chiuse 7,64–7,69 s, «p» 7,74–7,79 s → voce ~80 ms dopo le labbra (stimato a fotogrammi da ~40 ms). Lo scarto labbra–voce varia quindi di qualche decina di ms fra un export e l'altro (la voce del file è una copia che parte con un piccolo ritardo variabile): entro una tolleranza da video, ❓ da giudicare a orecchio.
- Lo scarto della voce misurato negli export precedenti (+20…+110 ms, 19/12) aveva la stessa causa dell'orologio: non rimisurato sulle scene vecchie.

## Altro
- Corretta la causa dell'errore «Unexpected token '<'»: il lettore e il pannello Produzione riprovano finché il file appena salvato non arriva come JSON (prima la v4 salvata dalla Produzione non si apriva).
- ✅ Build = 0, nessun `__scheda`/`__ripresa` in `dist/`.
- ⚠ All'unione in `main` vanno nel sito anche `visita_studio_scheda_v1–v3`, la scheda e la voce (come le altre scene).
- Fuori da questa fase: P2b, P3, Quest.
