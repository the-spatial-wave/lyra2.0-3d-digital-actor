# L8 — FPS sul Quest durante le scene approvate (18/12/2026)

> Ultimo punto aperto di `docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-17.md`. Strumento: «▶ Test scene (~60 s)» nella scheda 🛠 Debug del pannello VR (anche sul PC). Il test riproduce per intero, una dopo l'altra, la R2 v6 «Mi presento» (con la voce di Sara) e il catalogo regia B con saccadi, e misura per tutta la loro durata. Restano esclusi il caricamento e il primo secondo.
> File: `reports/lyra2/diag/L8_diag_fps_Quest3_VR_test_scene_2026-12-18.json` (cartella esclusa da Git).

## Risultati (✅ Quest 3, VR, misura dell'utente)

Configurazione di ripresa: GLB v36 · luce V4.1 · capelli V5.2 · `v1_ok_rifinito` · interpolazione v2. Sessione XR richiesta a 120 Hz.

| Scena | FPS medi | FPS min | frame time p95 / p99 / max | fotogrammi > 20 ms | CPU JS | draw call · triangoli |
|---|---|---|---|---|---|---|
| R2 v6 (Sara parla, 13,4 s) | **66,5** | 30 | 18,0 / 21,3 / 32,8 ms | 14 su 889 (1,6 %) | 4,9 ms | 90 · 472k |
| Catalogo B saccadi (muto, 38 s) | **74,1** | 31 | 16,3 / 19,0 / 32,2 ms | 10 su 2816 (0,4 %) | 4,7 ms | 82 · 472k |

Draw call e triangoli sono quelli del rendering in VR, che disegna due occhi: per un solo occhio sono 236k triangoli, 24 draw call sul PC.

## Lettura

- ✅ Le scene si comportano **come le misure precedenti** (v34 a riposo 67 FPS il 04/12; provino 1 63–70 FPS il 05/12). La regia B, le saccadi e la nuova interpolazione **non costano FPS**: il lettore pesa poco (CPU JS 4,7–4,9 ms, come i 5,2 ms del 04/12).
- La R2 va 7–8 FPS sotto il catalogo perché la bocca segue il parlato: durante le battute sono attivi i morph della voce e delle espressioni. È l'effetto già misurato il 04/12, circa 0,55 ms per ogni morph attivo (lavoro della GPU).
- Gli scatti sono pochi (0,4–1,6 % dei fotogrammi sopra 20 ms). Il caso peggiore, ~33 ms, è un solo fotogramma.
- ❓ Nessuna delle due scene arriva ai 72 FPS **costanti** (p95 sopra i 13,9 ms del budget a 72 Hz): era già così dal 04/12 (report L8_V34 §8). Sul Quest la sessione chiede 120 Hz, e da sola la richiesta non garantisce nulla.

## 💡 Possibili passi successivi (non fatti, da decidere)

1. Chiedere alla sessione 72 Hz invece di 120. È una prova facile da confrontare, ma non basta: con p95 a 16–18 ms servono anche dei risparmi sulla GPU.
2. Ridurre il costo sulla GPU nelle riprese: per esempio tenere attivi solo i morph che servono, oppure alleggerire la luce V4.1 (+2,3 ms misurati il 04/12). Ogni intervento va fatto con confronto A/B, senza toccare l'aspetto approvato.
3. Se va bene così (le scene sono state approvate a vista sul Quest), il punto si chiude come «misurato, nessun peggioramento».
