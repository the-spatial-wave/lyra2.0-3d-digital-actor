# L8 — Prova sul Quest per la chiusura (20/12/2026)

> Una sola sessione con il visore per chiudere i ❓ rimasti: gesti v36c, FPS delle scene, GLB animato fuori dalla Sala, Sala sul telefono.
> Tutto gira dal **server di sviluppo del PC** (HTTPS, porta 5173). Niente è sul sito pubblico, niente push.

## Prima di iniziare (PC)

1. Server acceso: `npm --prefix web/lyra-slice run dev` (se `https://localhost:5173` già risponde, è acceso). I servizi voce **non servono**: «Mi presento» usa la voce di Sara già registrata.
2. Quest e telefono sulla stessa rete Wi-Fi del PC.
3. Sul Quest apri **`https://192.168.0.23:5173/quest.html`**. L'indirizzo è quello del PC oggi: se cambia, si legge con `ipconfig` (Indirizzo IPv4). Al primo accesso il browser avvisa del certificato: «Avanzate» → «Procedi».

La pagina `quest.html` ha quattro riquadri, da fare in ordine.

## 1 · Gesti v36c — catalogo v2 (a vista)

Link: `test-v33.html?scene=gesti_v36c_catalogo_v2` → Entra in VR → 🎬 Scene → ▶ Play (35 s: le tre B di fronte, poi di tre quarti, poi le A per confronto).

| Da guardare | Risposta |
|---|---|
| «Tre fasi»: le tre dita si leggono da lontano? e con ↔ Lyra vicina? | |
| «Apri il passaggio» B: il braccio passa sotto i capelli senza scatti o buchi visibili? | |
| «Custodisci lo spazio» B: mani sulla cintura, nessuna mano dentro l'abito? | |
| Le A (in fondo) restano solo come confronto? | |

## 2 · FPS delle scene (~100 s, misura automatica)

Link: `test-v33.html` → Entra in VR → 🛠 Debug → ▶ Test scene. Non toccare nulla fino alla fine: il tabellone mostra tre righe di FPS (R2 v6, Gesti B, v36c) più draw call e triangoli; il file si salva da solo in `reports/lyra2/diag/`.

Le prime due scene sono le stesse del 18/12 (R2 v6 66,5 FPS, Gesti B 74,1): misurarle di nuovo nella stessa sessione dice se il visore oggi va come allora, e la terza riga si confronta con loro.

## 3 · GLB animato e parlato in una scena separata

Link: `glb-anim-xr.html` → Entra in VR → **grilletto** per partire (di nuovo grilletto = stop). Per uscire: punta il raggio su «✕ Esci dalla VR» sotto il tabellone e premi il grilletto, oppure premi il tasto laterale (grip). È il file `exports/glb/anim/lyra2_v36_visita_studio_scheda_v4_anim_v02.glb` + WAV, caricato con three.js puro come nella guida `docs/L8_GLB_ANIMATO_uso.md`: nessun codice della Sala. Alla fine il tabellone mostra FPS medi, minimi e p95 e salva il file in `reports/lyra2/diag/`. La riga «audio» dice se l'audio è sbloccato (`running`) o fermo (`suspended`).

| Da guardare | Risposta |
|---|---|
| Si carica e parte con la voce? | |
| Bocca a tempo con la voce? | |
| Gesti e capelli come nella Sala? | |
| FPS (dal tabellone) | |

Luce semplice, non V4.1: l'aspetto qui non si giudica. Gli FPS non sono confrontabili alla pari con la Sala: luce diversa, nessun lettore di scene, stessa frequenza richiesta (la più alta disponibile).

## 4 · Sala sul telefono

Sul telefono apri lo stesso indirizzo (`https://192.168.0.23:5173/quest.html`) → riquadro 4. Prova le schede Produzione / Volto / Repertorio, la timeline che scorre e il clic su una parola.

## Verificato prima della prova (PC)

- ✅ I quattro link rispondono in HTTPS sull'indirizzo di rete del PC; GLB (9,58 MB), WAV e descrizione arrivano interi da `/__glb/file`; il salvataggio dei risultati (`/__diag`) risponde.
- ✅ La pagina del GLB separato sul PC: caricamento, voce, animazione e misura fino alla fine (25 draw call, 231k triangoli, come la Sala). Gli FPS del PC non contano.
- ✅ Build del sito pulita: `quest.html` e `glb-anim-xr.html` **non** entrano nel sito pubblico.
- ❓ L'ingresso in VR e l'audio sul Quest si vedono solo con il visore.

## Cosa cambia nel codice

- `src/test-v33.jsx`: «▶ Test scene» misura anche il catalogo v36c (terza scena, le prime due invariate). Backup `backup/test-v33_pre_prova_quest_2026-12-20.jsx`.
- Nuovi: `quest.html` (pagina d'ingresso), `glb-anim-xr.html` + `src/glb-anim-xr.js` (scena XR separata).

## Risultati sul Quest (20/12, misure automatiche, VR a 120 Hz richiesti)

| Prova | FPS medi | FPS min | frame time p95 / max | fotogrammi > 20 ms | CPU JS | draw call · triangoli |
|---|---|---|---|---|---|---|
| R2 v6 (Sara parla) | 64,4 | 31 | 20,2 / 32,2 ms | 45 | 4,45 ms | 96 · 479k |
| Gesti B | 72,3 | 24 | 18,0 / 42,1 ms | 67 | 4,51 ms | 92 · 478k |
| **Gesti v36c** (catalogo v2) | **72,6** | 35 | 17,7 / 28,5 ms | 62 | 4,61 ms | 82 · 472k |
| **GLB animato, scena separata** (3 ascolti) | **69,8 · 71,2 · 79,5** | 60–63 | 17,2–18,2 / 25–27 ms | 5–11 | 2,5 ms | 50 · 462k |

- ✅ I gesti v36c costano come la regia B (72,6 contro 72,3 nella stessa sessione). R2 v6 e Gesti B sono vicini al 18/12 (66,5 / 74,1): il visore oggi va come allora.
- ✅ Il GLB animato funziona fuori dalla Sala e regge 70–80 FPS con minimi sopra 60: meno lavoro della CPU (2,5 ms, nessun lettore di scene) e meno draw call. La luce non è V4.1, quindi il confronto con la Sala non è alla pari.
- Problema trovato dall'utente: nella scena del GLB **mancava l'uscita dalla VR** → aggiunti il pulsante «✕ Esci dalla VR» e il tasto laterale (grip). ❓ Da riprovare sul visore.
- ✅ **Risposte a vista dell'utente (20/12): tutto ok** — tre dita di «Tre fasi» leggibili, braccio di «Apri il passaggio» B tra i capelli, mani fuori dall'abito, voce e bocca a tempo nel GLB separato, Sala sul telefono.

## Chiavi del Volto su una registrazione importata (✅ PC, 20/12)

Ripresa di prova `audio_prova_tre_battute_v1_scheda_v1`: la registrazione di prova del 20/12, non quella dell'utente.

- ✅ Le pause della registrazione sono riconosciute: voce a 1,84–3,95 · 4,85–6,81 · 8,28–10,33 s.
- ✅ Chiave nella pausa (4,2 s: sopracciglia 0,6 + sorriso 0,6) → sul viso sorriso 0,75 (0,15 di base + 0,6), sopracciglia 0,6. Quando la voce riparte, a 4,8 s, la bocca torna al labiale in ~0,1 s e le sopracciglia rientrano morbide.
- ✅ Chiave durante le parole (2,6 s) → sopracciglia e guance sì, bocca no: comanda il labiale, come per Sara.
- ✅ Dopo la fine della chiave il viso torna alla recitazione di base (differenza 0).
- ✅ «💾 Salva come nuova ripresa» → `audio_prova_tre_battute_v1_scheda_v2` (2 chiavi, stessa voce importata). Ricaricata da zero: chiavi e labiale come prima della ricarica. La scheda di partenza non ha cambiato nulla. File esclusi da Git.
