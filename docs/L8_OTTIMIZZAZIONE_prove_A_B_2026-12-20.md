# L8 — Ottimizzazione: prove A e B (20/12/2026)

> Approvate dall'utente come prove **separate**; la **v36 resta il riferimento**. Tutto in locale fino all'approvazione.
> Proposta di partenza: `docs/L8_OTTIMIZZAZIONE_REALTIME_proposta_2026-12-20.md`.
>
> **Decisione dell'utente (21/12): resta la v36.** La v37 KTX2 non viene adottata: nessun guadagno di FPS sul Quest, R2 più lenta, caricamento più lento. Resta in archivio in locale (`exports/glb/quest3/lyra2_quest3_v37_L8_ktx2.glb`, fuori da Git), utile se un giorno la memoria video diventasse un limite. Frequenza della Sala in VR: 72 Hz, decisa il 21/12. Passo C (scarpe) messo da parte dall'utente il 21/12: le scarpe restano come nella v36.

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
| 120 | Mi presento | 64,1 / 63,4 | 20,9 / 21,5 ms | 25,2 / 26,9 ms | 795 / 775 (93 % / 91 % dei fotogrammi) | 120 / 66–65 Hz | ❓ |
| 120 | Gesti v36c | 71,0 / 70,9 | 18,4 / 18,5 ms | 22,7 / 22,2 ms | 1956 / 1959 (80 % / 80 %) | 120 / 72 Hz | ❓ |
| 72 | Mi presento | 65,8 / 65,1 | 22,5 / 22,6 ms | 27,3 / 26,7 ms | 62 / 70 (7,0 % / 8,0 %) | 72 / 69–68 Hz | ❓ |
| 72 | Gesti v36c | 68,3 / 68,2 | 21,3 / 21,1 ms | 25,4 / 25,1 ms | 132 / 123 (5,6 % / 5,2 %) | 72 / 71 Hz | ❓ |

**Esito (✅ misurato sul Quest il 21/12, file `reports/lyra2/diag/L8_diag_fps_2026-12-21T06-07-43.json`, modello v36, luce V4.1, capelli V5.2, `v1_ok_rifinito`, Lyra lontana)**
- ✅ La frequenza chiesta viene **applicata** in tutti e quattro i giri (`session.frameRate` = 120, 72, 120, 72), senza errori.
- ✅ A 120 Hz la scena **non regge i 120**: si osservano 65–72 Hz, con un fotogramma mediano di 13,8–15,4 ms contro gli 8,3 ms necessari. Quasi tutti i fotogrammi (80–93 %) superano la soglia di scatto della frequenza (12,5 ms).
- ✅ A 72 Hz gli FPS sono **praticamente gli stessi** (R2 circa 65 contro 64; gesti circa 68 contro 71) e i fotogrammi fuori soglia (20,8 ms) scendono al 5–8 %.
- I due giri della stessa frequenza danno valori molto vicini, quindi il riscaldamento del visore non ha falsato il confronto.
- Gli scatti sono definiti rispetto alla frequenza chiesta, quindi le percentuali delle due frequenze non si confrontano alla pari. A 120 Hz conta che la cadenza effettiva è circa la metà di quella chiesta.
- 💡 Conclusione proposta: **72 Hz come frequenza della Sala in VR**. Alzare la frequenza non porta fotogrammi in più, e il budget da rispettare resta 13,9 ms, che oggi si supera nel 5–8 % dei fotogrammi (p95 circa 21–23 ms).
- ❓ Scatti visibili: da annotare con le tue impressioni.
- **Decisione dell'utente (21/12): 72 Hz, «visione più fluida».** La Sala entra in VR a 72 Hz (`createXRStore({ frameRate })`), la scelta è ricordata sul visore (`localStorage lyra_vr_hz`) e in 🛠 Debug il pulsante «Frequenza: 72 Hz» passa a 120 e ritorno. Anche il «▶ Test Hz» alla fine torna alla frequenza scelta. ✅ PC: pagina senza errori, build ok. ❓ Quest: da provare a vista (regolarità del movimento, eventuale sfarfallio periferico).

## Prova B — v37 sperimentale con texture KTX2

### Mappa «duplicata»: verifica (✅ PC)

L'interno della bocca (Mouth Cavity, 672 triangoli, 3,7 % della mappa 2048) usa ancora le mappe vecchie della testa, mentre la testa usa le v35:

| Mappa usata dalla bocca | Mappa della testa | Nella zona della bocca |
|---|---|---|
| `head_d_cuoio` (colore) | `head_d_v35` | **diversa in tutti i 154.511 pixel**: media 16/255, massimo 24/255 (la v35 ha la correzione della pelle V4) |
| `head_r` (ruvidità) | `head_r_v35` | diversa in 54.720 pixel su 154.511: massimo 6/255 (≈ 0,024 di ruvidità), media 0,4/255 |

**Non sono equivalenti**: unire le mappe del colore cambierebbe la tinta dell'interno della bocca. Quindi la v37 **le tiene tutte e due**, e il confronto v36/v37 misura solo la compressione. 💡 L'unione resta una scelta separata, da fare a vista: per la ruvidità la differenza è minima, per il colore no.

### Strumento di compressione (✅ installato il 20/12)

**KTX-Software 4.4.2** (Khronos), installato con il via dell'utente:
- installatore `KTX-Software-4.4.2-Windows-x64.exe` dalla release ufficiale GitHub;
- SHA-256 `1f323b0f…2957fe`, uguale a quello pubblicato;
- firma Authenticode valida («The Khronos Group Inc»);
- comandi in `C:\Program Files\KTX-Software\bin`.

### La v37 (✅ PC)

Il file `exports/glb/quest3/lyra2_quest3_v37_L8_ktx2.glb` (27.518.620 byte, copia locale in `public/`, fuori da Git) si ricrea con lo script `web/lyra-slice/scripts/crea-v37-ktx2.mjs`:
- **29 texture KTX2**, con le mappe di testa e bocca separate come nella v36:
  - **22 in UASTC**: colore e normal della testa, bocca e interno della bocca, occhi, sopracciglia, ciglia, colore e normal della pelle del corpo, normal dell'abito, atlante dei capelli;
  - **7 in ETC1S**: colore e ruvidità dell'abito, scarpe, ruvidità di braccia, gambe, corpo e unghie.
- Mappe del colore in sRGB, le altre lineari.
- **Geometria identica alla v36**: 735 accessor su 735 uguali valore per valore (posizioni, normali, UV, pesi, indici, morph). Ossa, nomi dei morph e 15 materiali sono uguali.
- **glTF Validator**: 0 errori, 79 avvisi, 31 informazioni (`reports/lyra2/V37_validator_quest3.json`). Avvisi e informazioni riguardano il formato KTX2, che il validatore non legge (`UNSUPPORTED_EXTENSION`, `IMAGE_UNRECOGNIZED_FORMAT`, `VALUE_NOT_IN_LIST`, `UNUSED_OBJECT`), più le due informazioni che c'erano già (tangenti generate, mesh con skin non alla radice).
- **Capelli V5.2**: nella configurazione di ripresa le mappe dei capelli non vengono dal GLB. Sono tre WebP caricati a parte (`public/v5/capelli_v52_d|n|orm.webp`, 2048/2048/1024). Per la v37 ne esiste anche una copia **KTX2 UASTC** (`public/v5/*.ktx2`, 6,3 MB, fuori da Git), usata solo con `?glb=v37`. Con la v36 non cambia nulla.

### Viewer (✅ PC)

- La Sala carica le texture KTX2 con il `KTX2Loader` di three.js. Il transcoder Basis è copiato da three in `public/basis/`, circa 0,6 MB.
- Il modello `v37` è nel selettore della pagina e si apre con `?glb=v37`. Sul sito pubblico non compare.
- I GLB in WebP (v32–v36) si caricano come prima.
- Sul PC la v37 si apre senza errori in console. Il transcoder converte in **BC7** (GPU NVIDIA); i capelli arrivano compressi (formato 36492 = BPTC).
- Sul Quest il transcoder sceglierà **ASTC** se il visore lo dichiara: lo registra il «▶ Test scene» nel file, alla voce `ktx2`.

### Confronto da vicino v36 / v37 (✅ PC, stessa luce)

**Come sono fatti gli scatti**
- Stessa pagina, luce V4.1, capelli V5.2 e acconciatura `v1_ok_rifinito`.
- Stessa posa di riposo del GLB, morph a zero (bocca aperta 0,8 nello scatto della bocca), stessa camera, 1024×1024.
- **Controllo del rumore**: due catture della v36 sono identiche pixel per pixel, quindi ogni differenza qui sotto viene dalla compressione.

**Esito**

| Scatto | PSNR v36↔v37 | differenza media (0–255) | pixel con differenza > 8 |
|---|---|---|---|
| Volto intero | 31,7 dB | 1,8 | 5,9 % (quasi tutti sui fili dei capelli) |
| Pelle della guancia | 39,2 dB | 0,75 | 1,6 % |
| Occhio | 45,3 dB | 0,55 | 0,8 % |
| Interno della bocca | 39,3 dB | 0,59 | 1,1 % |
| Bordo delle ciocche sullo sfondo | 33,6 dB | 1,3 | 4,5 % |
| Punte delle ciocche sull'abito | 26,5 dB | 3,7 | 11,1 % |
| Pelle del braccio | 33,7 dB | 0,83 | 2,2 % |

- **Pelle, occhi e interno della bocca**: a vista uguali. La differenza amplificata ×8 mostra solo un velo sul bordo delle sopracciglia e delle ciglia.
- **Ciocche**: la forma dei fili e il colore restano. Cambiano singoli pixel lungo i bordi sottili: il canale alfa compresso sposta di poco dove il filo diventa trasparente. Ritagli 1:1 in `reports/lyra2/diag/v37_confronto/ciocche_ritagli_1a1.png`.
- Mosaico: `reports/lyra2/diag/v37_confronto/v36_v37_mosaico.jpg`. Scatti in `reports/lyra2/video/v37cmp_*.png`. Tutto fuori da Git.
- ❓ Sul Quest, con lo schermo del visore e il formato ASTC, va guardato a occhio.

### Memoria video: misurato e stimato

**Misurato ✅**

| | v36 | v37 |
|---|---|---|
| File GLB | 8,9 MB | **27,5 MB** (UASTC pesa più del WebP da scaricare) |
| Capelli V5.2 (3 file) | 1,4 MB WebP | 6,3 MB KTX2 |
| Texture compresse sulla GPU | nessuna (WebP → RGBA8) | 29 + 3, formato scelto dal dispositivo |
| Caricamento sul PC | — | si apre (tempo non significativo nel pannello del PC) |

**Stimato 💡** (calcolo: pixel × byte per pixel × 4/3 per le mipmap; il browser non espone la memoria della GPU, né sul PC né sul Quest):
- **v36**: texture del GLB in RGBA8 ≈ 239 MB, più capelli V5.2 ≈ 48 MB, in totale **≈ 265–287 MB**. Il minimo vale se l'atlante dei capelli del GLB (21 MB) non arriva mai alla GPU, perché viene sostituito prima del primo disegno: non verificato.
- **v37 sul Quest**: UASTC → ASTC 4×4 (1 B/pixel), ETC1S → ETC2 (0,5–1 B/pixel), cioè ≈ 57 MB di texture del GLB più 12 MB di capelli V5.2, in totale **≈ 64–69 MB**. **Riduzione di circa 4 volte.**
- **Obiettivo 50–60 MB: non ancora raggiunto**, mancano circa 5–10 MB. 💡 Strade possibili, nessuna fatta:
  1. le ruvidità di testa e bocca in ETC1S, circa −6 MB;
  2. togliere l'atlante dei capelli dal GLB, che nella configurazione di ripresa non si usa: −5 MB;
  3. unire le mappe di ruvidità di testa e bocca, che differiscono al massimo di 6/255: −2,7 MB.

  Ognuna va confrontata a vista come sopra.
- ❓ Da misurare sul Quest:
  - tempo di download del GLB (Resource Timing nel file del test);
  - formato effettivamente scelto (`ktx2.astcSupported`);
  - FPS v36/v37.

### Prova sul Quest (da fare)

1. `quest.html` → **B1** (v36): Entra in VR → 🛠 Debug → ▶ Test scene.
2. **B2** (v37), alla stessa frequenza: lo stesso test, poi guardare da vicino pelle, occhi, bocca e ciocche.
3. Leggerò i due file in `reports/lyra2/diag/`: FPS, p95/p99, formato ASTC, tempi di download.

**Correzione del 21/12 (prima prova non valida).**
- I collegamenti B1 e B2 non mostravano il pulsante VR: aggiunto `&vr=1`.
- Le scene di prova dichiarano nel loro file `"modello": "v36"`. All'avvio di una scena la Sala ricaricava quindi la v36 anche dalla pagina della v37, ed è quello che l'utente ha visto in VR.
- Corretto con `&scene_glb=v37` (e `&scene_glb=v36` in B1), un'opzione che la Sala aveva già: il file delle scene resta invariato.
- ✅ Verificato sul PC: con «Mi presento» in riproduzione il monitor mostra LYRA V37 e la v36 non viene scaricata.
- Nessun file della prova B è stato salvato il 21/12, quindi la prova B va ripetuta.

- Seconda correzione: anche senza l'opzione `scene_glb` le scene della v36 restano sulla v37 quando è caricata la v37. Il pulsante e il tabellone del Debug mostrano il modello caricato invece di «v36» fisso (commit `72518a1`).

**Risultati del 21/12, seconda sessione: solo v37** (✅ misurato; file `L8_diag_fps_2026-12-21T06-18-49.json` test scene, `…06-22-26.json` test Hz, `…06-23-06.json` test modello)

| | FPS R2 / Gesti B / v36c | p95 | p99 | scatti visibili | download GLB |
|---|---|---|---|---|---|
| v36 (stessa sessione) | ❓ B1 non eseguita | | | | |
| v36 (riferimenti precedenti, 120 Hz) | 64,4 / 72,3 / 72,6 (20/12) · 66,5 / 74,1 / – (18/12) | – | – | – | 8,9 MB |
| v37 (120 Hz) | **57,8 / 74,2 / 72,7** | 23,1 / 18,0 / 18,4 ms | 27,2 / 22,3 / 22,6 ms | ❓ | 27,5 MB in **9,2 s**; capelli KTX2 6,3 MB in circa 2 s (in parallelo) |

Test Hz ripetuto sulla v37, nella stessa forma della prova A sulla v36 (FPS dei giri 1/3 a 120 Hz e 2/4 a 72 Hz):

| | R2 a 120 Hz | Gesti a 120 Hz | R2 a 72 Hz | Gesti a 72 Hz |
|---|---|---|---|---|
| v36 (06:07) | 64,1 / 63,4 | 71,0 / 70,9 | 65,8 / 65,1 | 68,3 / 68,2 |
| v37 (06:22) | 59,7 / 55,6 | 73,6 / 61,7 | 66,2 / 60,1 | 63,5 / 67,4 |

- La v37 risulta **più variabile e in media un po' più lenta**: la R2 perde circa 2–6 FPS. Le due misure però vengono da sessioni diverse, a circa 15 minuti di distanza, con il visore più caldo nella seconda, quindi il confronto non è alla pari.
- ⚠️ **Formato delle texture sul Quest: niente ASTC.** Il file registra `astcSupported: false` ma `astcHDRSupported: true`. Quindi l'estensione ASTC c'è, ed è stata spenta dal caricatore.
  - Motivo, verificato nel codice di three.js (`KTX2Loader.detectSupport`): il browser del Quest si presenta come «Linux, non Android» ed espone insieme ASTC, ETC2, BC7 e S3TC. three.js scambia questa combinazione per un driver Mesa di un PC Linux, che emula i formati mobili, e disattiva ASTC ed ETC.
  - Di conseguenza le texture UASTC della v37 sul Quest vengono trascodificate in **BC7** invece che in ASTC 4×4.
  - ❓ Non verificato se il Quest gestisca BC7 direttamente oppure lo decomprima nel driver. Nel secondo caso la memoria video non scenderebbe affatto e il caricamento sarebbe più pesante.
- 💡 Correzione proposta, non applicata: dopo il rilevamento, se il browser è quello del Quest (`OculusBrowser` / `Quest` nello user agent), rimettere ASTC (ed ETC2) come formati attivi. Poi ripetere B1 e B2 **nella stessa sessione**, una dopo l'altra.
- Quindi la stima della memoria della v37 sul Quest (circa 64–69 MB, calcolata per ASTC) **non è ancora confermata** sul visore.

**Correzione ASTC (approvata dall'utente il 21/12, applicata)**
- In `ktx2For()`, solo con `OculusBrowser`/`Quest` nello user agent, ASTC ed ETC2 vengono riattivati, ma solo se l'estensione WebGL c'è davvero. Il file della prova lo annota con `ktx2.lyraQuestAstc: true`.
- Il test scene ora registra anche `formatiTexture`, cioè il formato GPU effettivo delle texture nei materiali: 37808 = ASTC 4×4, 36492 = BC7.
- ✅ Sul PC non cambia nulla: niente ASTC, tutte le 55 texture usate nei materiali sono BC7, nessun errore.
- ✅ Sul Quest funziona: vedi la terza sessione.

**Risultati del 21/12, terza sessione: B1 e B2 di seguito, a 2 minuti di distanza, 120 Hz** (✅ misurato; `L8_diag_fps_2026-12-21T06-34-02.json` v36, `…06-36-15.json` v37)

| | FPS R2 / Gesti B / v36c | p95 | p99 | fotogrammi oltre 20 ms | download GLB | download capelli |
|---|---|---|---|---|---|---|
| v36 | 62,4 / 66,1 / 70,0 | 21,7 / 20,3 / 18,8 ms | 27,2 / 23,4 / 23,5 ms | 73 / 144 / 77 | 8,9 MB in 3,2 s | WebP 1,4 MB, circa 0,8 s |
| v37 | **55,3** / 69,8 / 67,0 | 23,6 / 19,3 / 20,3 ms | 27,8 / 24,2 / 25,4 ms | 151 / 98 / 128 | 27,5 MB in **5,8 s** | KTX2 6,3 MB, circa 1,2 s |

- ✅ **Formato sul Quest ora corretto**: 38 usi in **ASTC 4×4** (37808), 15 in ETC2 RGB (37492) e 2 in ETC2 RGBA (37496), cioè le mappe ETC1S. Sulla v36 tutte le 55 sono non compresse, cioè RGBA8.
- **FPS: nessun guadagno.** I gesti vanno pari, con differenze nei due sensi entro la variabilità.
- La **R2 «Mi presento» è più lenta sulla v37 in tutte e tre le sessioni**: 57,8 (BC7), 59,7 e 55,6 (test Hz), 55,3 (ASTC), contro 62,4–66,5 della v36.
- ❓ Causa non trovata. Geometria, ossa e morph sono identici, verificati accessorio per accessorio. Le texture compresse costano meno banda, non di più. La R2 dura solo 13 s, ma il calo si ripete ogni volta.
- **Caricamento**: v37 più lenta di circa 2,6 s sul Wi-Fi (27,5 contro 8,9 MB). In una pubblicazione online il peso del file conta il triplo.
- **Memoria video**: ancora una **stima**, perché il browser non espone la memoria della GPU. Con i formati ora confermati sul visore, la v37 si colloca intorno a **60–69 MB contro i 265–287 MB della v36**. Le mappe ETC1S in ETC2 RGB costano metà di quanto avevo stimato per loro. L'obiettivo di 50–60 MB resta da verificare.
- ❓ Impressioni a vista (pelle, occhi, bocca, ciocche, scatti): da annotare dall'utente.
