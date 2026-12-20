# L8 — Ottimizzazione: prove A e B (20/12/2026)

> Approvate dall'utente come prove **separate**; la **v36 resta il riferimento**. Tutto in locale fino all'approvazione.
> Proposta di partenza: `docs/L8_OTTIMIZZAZIONE_REALTIME_proposta_2026-12-20.md`.

## Prova A — 120 contro 72 Hz sul Quest

**Strumento** (pagina delle riprese, pannello VR → 🛠 Debug → **▶ Test Hz**, circa 4 minuti):
- tutto in **una sola sessione VR**, quindi stessa posizione e stessa inquadratura, se resti fermo con Lyra lontana;
- ordine **120 → 72 → 120 → 72 Hz**, così il riscaldamento del visore non si confonde con la frequenza;
- a ogni giro: `updateTargetFrameRate(Hz)` e lettura della **frequenza applicata** (`session.frameRate`), più la **frequenza osservata** (1000 / intervallo mediano fra i fotogrammi);
- scene riprodotte per intero: **«Mi presento» v6** (parlata, con Signature Smile 70%) e **catalogo gesti v36c** (v2);
- per ogni giro e scena: FPS medi, tempo per fotogramma al 50°, 95° e 99° percentile e massimo, **scatti** = fotogrammi oltre 1,5 volte l'intervallo della frequenza chiesta (oltre 12,5 ms a 120 Hz, oltre 20,8 ms a 72 Hz), CPU JS, draw call e triangoli;
- risultati: tabellone VR (FPS, p95 e scatti dei due giri per frequenza e scena) + file JSON in `reports/lyra2/diag/`;
- alla fine la sessione torna alla frequenza più alta, come all'ingresso.

Gli **scatti visibili** li annoti tu durante il test: il tabellone mostra in ogni momento a quale frequenza si è.

| Frequenza | Scena | FPS medi (giro 1 / 2) | p95 | p99 | scatti | applicati / osservati | visibili? |
|---|---|---|---|---|---|---|---|
| 120 | Mi presento | | | | | | |
| 120 | Gesti v36c | | | | | | |
| 72 | Mi presento | | | | | | |
| 72 | Gesti v36c | | | | | | |

## Prova B — v37 sperimentale con texture KTX2

### Mappa «duplicata»: verifica (✅ PC)

L'interno della bocca (Mouth Cavity, 672 triangoli, 3,7 % della mappa 2048) usa ancora le mappe vecchie della testa, mentre la testa usa le v35:

| Mappa usata dalla bocca | Mappa della testa | Nella zona della bocca |
|---|---|---|
| `head_d_cuoio` (colore) | `head_d_v35` | **diversa in tutti i 154.511 pixel**: media 16/255, massimo 24/255 (la v35 ha la correzione della pelle V4) |
| `head_r` (ruvidità) | `head_r_v35` | diversa in 54.720 pixel su 154.511: massimo 6/255 (≈ 0,024 di ruvidità), media 0,4/255 |

**Non sono equivalenti**: unire le mappe del colore cambierebbe la tinta dell'interno della bocca. Quindi la v37 **le tiene tutte e due**, e il confronto v36/v37 misura solo la compressione. 💡 L'unione resta una scelta separata, da fare a vista: per la ruvidità la differenza è minima, per il colore no.

### Strumento di compressione

❓ Sul PC manca il codificatore. `gltf-transform` 4.5.1 (già nel progetto) richiede il comando `ktx` di **KTX-Software ≥ 4.4.0**, lo strumento ufficiale di Khronos: `KTX-Software-4.4.2-Windows-x64.exe`, 6,1 MB, da github.com/KhronosGroup/KTX-Software. **In attesa del via dell'utente per l'installazione.**

### Piano (dopo l'installazione)

1. `lyra2_quest3_v37_L8_ktx2.glb` = copia del v36 con le 29 texture in KTX2:
   - **UASTC** (qualità alta) per colore e normal della testa, occhi, sopracciglia, ciglia e atlas dei capelli (bordi delle ciocche);
   - **ETC1S** per corpo, braccia, gambe, unghie, abito e scarpe;
   - le mappe di ruvidità con lo spazio colore lineare.

   Geometria, ossa e morph invariati: lo si verifica confrontando il file con la v36.
2. Validator, reimport e caricamento nella Sala con `?glb=v37`, che richiede il KTX2Loader di three.js.
3. Confronto **v36 / v37 alla stessa frequenza**:
   - da vicino: pelle, occhi, bordi delle ciocche (mosaico sul PC, poi Quest);
   - FPS con lo stesso «▶ Test scene».
4. **Memoria video**:
   - **misurato**: dimensioni del GLB, numero, dimensioni e formato delle texture dopo la decodifica sul Quest (quale formato compresso il visore riceve davvero), tempo di caricamento;
   - **stimato**: la memoria video, calcolata da dimensioni, formato e mipmap. Il browser non espone la memoria della GPU.

   L'obiettivo dei 50–60 MB è da verificare.
