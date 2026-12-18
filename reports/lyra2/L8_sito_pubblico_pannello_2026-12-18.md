# L8 — Sito pubblico, camera, pannello responsive e menu a tendina (18/12/2026)

> Sessione del 18/12 (seconda parte), dopo le saccadi e la misura FPS sul Quest. Nessun asset 3D toccato: solo viewer `web/lyra-slice`, build e documenti.

## 1. Repository e sito pubblici ✅

| Cosa | Dettaglio |
|---|---|
| Repository | `github.com/the-spatial-wave/lyra2.0-3d-digital-actor`, **pubblico**, branch `main` (creato dall'utente il 18/12) |
| Sito | **https://lyra2-3d-digital-actor.vercel.app** (Vercel, team The Spatial Wave, progetto `lyra2-3d-digital-actor`, root `web/lyra-slice`); deploy automatico a ogni push |
| Home | pagina delle riprese **v36** (`test-v33.html` copiata su `index.html` nella build); il vecchio viewer v32 è `/viewer-v32.html` |
| GLB pubblicati | solo v36, v32 e idle Mixamo (`static-presets.js`); licenza DAZ **Interactive** dichiarata dall'utente |
| Preset | copiati nella build (`/presets/expr|hair/`), `vercel.json` riscrive `/__preset` e `/__hairpreset` |
| Avvertenza | **ogni push è pubblico**; salvataggi, test, esportazione video e voce dal vivo funzionano solo con il server del PC |

Dettagli: `docs/GIT_E_BACKUP.md`.

## 2. Camera (pagina v36 e viewer v32) ✅

Richiesta dell'utente: niente inquadrature dal basso sotto il vestito.
- Rotazione verticale massima all'orizzontale (`maxPolarAngle = π/2`), distanza minima 0,3 m.
- Il punto inquadrato non scende sotto i fianchi (y ≥ 0,98).
- Sotto 1,3 m la camera resta ad almeno 0,65 m dall'asse di Lyra (cilindro attorno alla gonna).
- Verificato sul PC e online, davanti, di lato e dietro con zoom massimo. In VR non vale: la camera è la testa di chi guarda.

## 3. Pannello responsive ✅

- **Desktop**: pannello come barra laterale (310 px), Lyra nello spazio libero; vista 9:16 centrata nello spazio rimasto.
- **Cellulare** (≤ 760 px): Lyra sopra, pannello sotto (max 46 % dell'altezza), barra della scena in basso.
- Pannello richiudibile (☰ Comandi / ✕), stato ricordato.
- **Expression Editor / Hair Editor**: sul cellulare nella metà inferiore (Lyra visibile sopra); su desktop accanto a Lyra, volto centrato; sotto 1100 px il pannello principale si nasconde mentre l'editor è aperto.
- Strumenti di produzione in una sezione richiudibile; link dell'archivio leggibili.

## 4. Archivio sul sito ✅

Online l'archivio mostra solo ciò che si carica lì (v32, v36, Prova Smirk/Wink, R2 Signature); su PC è completo (`import.meta.env.PROD`).

## 5. Espressioni, Pose e Gesti a tendina ✅ (PC, cellulare, online)

| Menu | Voci |
|---|---|
| Espressioni | Neutra · Signature Smile 70% · Smirk · Wink · **Sguardo caldo · Accenno di sorriso · Sopracciglio · Ci penso** (preset `LYRA_v36b_*`) |
| Pose | **Presenza B** (posa `G36b_presenza` della libreria) · R22 · B3 a · A2 · A3 · Riposo |
| Gesti · regia B (nuovo) | Mi presento · Ti propongo · Due possibilità · Un dettaglio · Ci penso + ↻ rifai |

Un gesto riproduce il suo tratto frontale del catalogo `gesti_v36b_regia_catalogo_saccadi` (da 1 s prima dell'entrata a 0,5 s dopo il rientro in Presenza B), con volto, sguardo e testa della regia; poi pausa. Nel pannello VR i cinque gesti sono pulsanti nella scheda Pose (❓ non provato sul Quest).

## 6. Commit

`9f8100e` build Vercel · `8c56d16` documenti · `42509c1` home v36 · `61cbd65` / `2922110` camera · `3e877b0` pannello · `0d61823` editor sul cellulare · `4da27ca` archivio online · `eb51310` menu a tendina.

## 7. Non verificato ❓

Telefono vero, Quest (pannello VR con i gesti), sito sul browser del Quest.

## 8. In attesa di decisione dell'utente

Proposta **scheda di produzione** (copione → battute, gesti agganciati alle parole, espressioni, pause → «Compila» → scena) e **riordino del pannello** (archivio in una pagina a parte): `docs/L8_SCHEDA_PRODUZIONE_proposta_2026-12-18.md`.
