# L8 Performance 01 · P01-0: verifica delle pose statiche (03/12/2026)

> Riferimenti: `docs/L8_PERFORMANCE_01_VIDEO_5_ANALISI_E_PIANO.md`, video `references/moodboard/video/lyra2_ref_video5_turnaround.mp4` (fotogrammi 1,0 s per B1 e 6,5 s per B3).
> Solo GLB v33 nella pagina sperimentale `test-v33.html?glb=v33`. Nessuna animazione, transizione, occhiolino o timeline.
> **Stato: SCELTA DELL'UTENTE (03/12): apertura = B1_R22 (mani appoggiate sulla gonna), posa pensosa = B3_a (nocche sotto il mento).** Le altre varianti restano solo come confronto nel menu di prova.

## 1. Mosaici

| File | Contenuto |
|---|---|
| `reports/lyra2/L8_P01_B1_mosaico.png` | Video 1,0 s + A1, B1_8, B1_12, B1_15, B1_R22, B1_R28. Riga 1 fronte, riga 2 lato destro di Lyra, misure sotto ogni colonna |
| `reports/lyra2/L8_P01_B3_mosaico.png` | Video 6,5 s + B3_a, B3_b, B3_c. Riga 1 fronte, riga 2 tre quarti, riga 3 dettaglio mano–mento |

✅ Stessa camera per tutte le varianti (fov 40°, distanza 3 m, centro a 0,93 m). L'altezza della figura nel riquadro è simile al video (circa 85 %). Lo sfondo è grigio neutro; il pavimento scuro è quello della pagina.

## 2. Come si misura (✅ strumenti nuovi, controllati)

Modulo `web/lyra-slice/src/l8-p01-poses.js`, caricato solo dalla console (non dal pannello).

- **Gonna**: profilo radiale della gonna attorno all'asse del bacino (96 settori, fasce di 5 mm). Conta i vertici reali di braccio e mano dentro il volume e la profondità per segmento.
- **Compenetrazione con il corpo**: vertici reali del braccio dietro la superficie di abito, busto, gambe o testa, misurati con la normale del vertice più vicino.
  - Fino a 2 mm è appoggio; oltre è compenetrazione.
  - L'ascella (entro 10 cm dalla spalla) è esclusa, come in `collisions()`.
  - Prova di controllo: A1 approvata dà 0 compenetrazioni.
- **Mano–mento**: distanza minima tra la pelle della mano e la pelle della testa (`Genesis9_5`, 1985 vertici entro 9 cm dal mento). Sono escluse cavità orale, denti, occhi e capelli.
  - Prova di controllo: mano spinta nel mento = 417 vertici dentro, 17 mm di profondità; mano staccata = 0.
- **Capelli**: punti delle hair cards dentro le capsule del braccio (strumento esistente `collisions()`). Vale solo come indicatore: le ciocche sono rigide.
- **Angoli**: misurati sulle ossa dopo la posa completa. "Dal fianco" è l'angolo dell'omero dalla verticale. "Gomito" è la flessione reale (≈ parametro `elbow` + 14° del riposo).

## 3. B1: posa d'apertura (braccia lungo i fianchi)

| Variante | Dal fianco | Gomito | Gonna | Corpo | Capelli | Esito |
|---|---|---|---|---|---|---|
| A1 (riferimento) | 17,3° | 89° | 0 | 0 | 0 | mani davanti, approvata il 27/11 |
| **B1_8** | 7,8° | 20° | mani e avambracci dentro (~26 cm nel volume) | 15 mm (busto, lato) | 1 | ⚠ mani nascoste nella gonna |
| **B1_12** | 11,8° | 20° | mani dentro (~20 cm) | 8 mm | 0 | ⚠ mani nascoste nella gonna |
| **B1_15** | 14,8° | 20° | mani dentro (~16 cm) | ≤ 3 mm | 0 | ⚠ mani nascoste nella gonna |
| B1_R22 (alternativa) | 21,8° | 52° | 0 (margine 11–12 mm) | 0 | 0 | ✓ mani appoggiate sopra la gonna, gomiti morbidi |
| B1_R28 (alternativa) | 27,8° | 20° | 0 (margine 14–15 mm) | 0 | 0 | ✓ braccia distese, mani accanto alla gonna |

- 8°, 12° e 15° sono simmetriche (stessi parametri a destra e a sinistra, `inward` 0): solo abduzione, nessuna spinta in avanti.
- Palmo verso la coscia con prodotto scalare ≥ 0,97 (R22 0,96; R28 0,89).
- Dita morbide a cascata (SOFT, curl 18), pollice 10°, polso 4°.

**✅ Verificato: con la gonna attuale, sotto i 20° circa le mani entrano sempre nella gonna.**
- Il motivo è la forma della gonna, non l'angolo scelto: la gonna è svasata e rigida.
  - Alla vita (y 1,22) il raggio è di 26 cm; a metà coscia arriva a 33–37 cm sul fianco e fino a 55 cm davanti.
  - Nel video la gonna è più stretta e cede sotto la mano.
- La ricerca a griglia sull'intero spazio delle pose trova la prima posa pulita a circa 18–20° con il gomito piegato, o a 26–28° con il braccio disteso. È la stessa conclusione del report del 27/11 (R1), ora misurata sui vertici.

## 4. B3: posa pensosa (mano al mento)

| Variante | Mano destra | Mano–mento | Corpo e abito | Gomito destro sulla mano sinistra | Capelli |
|---|---|---|---|---|---|
| **B3_a** | pugno morbido, nocche sotto il mento | **7,4 mm**, 0 dentro | ≤ 2,4 mm (appoggio) | 11 cm di distacco | 666 punti |
| **B3_b** | pugno più verticale, più staccato | **13,6 mm**, 0 dentro | ≤ 2,8 mm | 11 cm | 258 punti |
| **B3_c** | B3_a con la testa inclinata di 4° verso destra e 3° in basso | **4,1 mm**, 0 dentro | ≤ 2,4 mm | 11 cm | 666 punti |

Angoli misurati:
- Gomito destro 142° (B3_b 137°), braccio destro a 42° dal fianco.
- Gomito sinistro 101°: l'avambraccio sinistro è orizzontale davanti alla vita (y ≈ 1,30, sopra la cintura) e la mano è al centro, palmo verso il basso.
- Polsi e dita: destra con pugno morbido (curl 65, cascata 1–1,15, pollice 20°), sinistra con SOFT (curl 30).

**Limite ✅ verificato: il gomito destro non può poggiare sulla mano sinistra senza compenetrazione.**
- Per portare il gomito al centro, come nel video (x ≈ −0,11), l'omero entra nel busto per 35 mm e la mano entra nel viso.
- Il sistema di postura ruota solo omero, avambraccio e mano. La spalla e la clavicola, che in una persona reale si portano in avanti, non sono nella catena `ARMS`.
- Ho quindi scelto un gomito più esterno (x ≈ −0,21), senza compenetrazione, e lasciato 11 cm tra il gomito e la mano sinistra.
- 💡 Un appoggio reale richiederebbe di aggiungere la clavicola (`r_shoulder`) alla catena delle pose. È una modifica del sistema di postura e va prima approvata.

Altri punti critici:
- **Capelli**: le ciocche davanti alla spalla destra passano sul braccio alzato (666 punti in B3_a). Nel mosaico si vedono come ciocche davanti al braccio, non come buchi. ❓ Il risultato in movimento sul Quest non è ancora verificato.
- **Vita attiva (respiro e oscillazione)**: nella pagina, con lo strato "vita" acceso, B3_a arriva a 5–6 mm tra braccio e busto (lato del seno, coperto dal braccio). A1 resta a 0. Nel fermo immagine sono 2,4 mm.
- **Testa inclinata (B3_c)**: è applicata solo per il mosaico. `FIXED` salva solo le ossa delle braccia, quindi nella pagina B3_c non esiste.

## 5. Raccomandazione 💡

**Posa d'apertura: B1_R22 (mani appoggiate sopra la gonna)**
- È la più naturale tra quelle pulite: spalle basse, gomiti morbidi, palmi verso la gonna e mani che "riposano" sul tessuto. Nel video le mani toccano la gonna allo stesso modo.
- Compromesso: il braccio è a 22° dal fianco invece di 8–15°, e il gomito è più piegato (52°) che nel video. Dal fronte la silhouette è un po' più larga.
- **B1_R28** è più vicina al video come braccio disteso, ma sembra più "a A" e meno rilassata.
- **8°, 12° e 15°** sono sconsigliate con questa gonna: le mani spariscono nel tessuto.

**Posa pensosa: B3_a**
- È la più vicina al video: nocche sotto il mento, 7 mm di distanza senza contatto visibile, polso e dita rilassati.
- Se in movimento la mano sembrasse troppo vicina al viso, B3_b offre più margine (14 mm).
- L'inclinazione della testa (B3_c) migliora l'espressione "pensosa" e porta la mano a 4 mm. Si consiglia di aggiungerla in P01-1, come movimento della testa e non come posa delle braccia.
- Compromesso dichiarato: il gomito destro resta a 11 cm dalla mano sinistra (vedi §4).

La priorità è la naturalezza: non si forza la riproduzione esatta del video quando produce compenetrazioni.

## 6. Dove vedere le pose

- Pagina `test-v33.html?glb=v33`, sezione **3 · Postura** → menu a tendina **"L8 P01-0 · pose statiche (prova)"**, chiuso per impostazione predefinita.
- Contiene A1, B1_8/12/15/R22/R28 e B3_a/b. La selezione spegne l'idle e usa la transizione esistente di circa 1,2 s.
- ✅ Verificato nel browser: il menu imposta la postura, la pagina appena ricaricata non ha errori in console, e A1/A2/A3 restano a 0 compenetrazioni.
- ❓ Non provato sul Quest 3 e non aggiunto al pannello VR, per non appesantirlo.

## 7. Decisioni registrate (da implementare più avanti, NON ora)

| Tema | Decisione dell'utente (03/12) |
|---|---|
| Posa d'apertura | Si sceglie dopo il confronto visivo di questi mosaici |
| Occhiolino | In futuro ciascun occhio sarà controllabile da solo. Nella performance, all'inizio, un solo occhiolino naturale |
| Rotazione 360° | Orbita della camera solo su PC |
| VR | Lyra resta ferma al suo posto. Nessuna rotazione imposta alla camera dell'utente |
| Finale | Mantiene il sorriso, come nel video |

## 8. File toccati e vincoli

- **Nuovo**: `web/lyra-slice/src/l8-p01-poses.js` (misure, ricerca, render dei mosaici; solo per la pagina di prova).
- **Modificato**: `web/lyra-slice/src/test-v33.jsx`.
  - Aggiunti `FIST`, `P01B1`, `P01B3L`, sette voci `P01_*` in `FIXED`, l'elenco `P01_POSES` e il menu a tendina.
  - Backup: `archive/L8_backup/test-v33_prima_P01-0_2026-12-03.jsx`.
- **Nuovi report**: `reports/lyra2/L8_P01_B1_mosaico.png`, `reports/lyra2/L8_P01_B3_mosaico.png`.
- ✅ Invariati: GLB v33 `c131d2b51b3be784`, v32 `8df2d50e48442cd4`; App.jsx, alive.js, speech-life.js, lipsync.js, lipsync-it.js, human-face.js (date di modifica precedenti al 03/12).
- Nessuna modifica a Blender, rig, abito, capelli, scarpe o viewer ufficiale.
- Nessuna installazione e nessuna integrazione con Studio. C2 resta sospesa; Sara e Whisper restano fermi. Nessun commit.
- Il ricevitore locale temporaneo (127.0.0.1:5199), usato per i fotogrammi e il salvataggio dei mosaici, è stato fermato a fine lavoro.

## 9. Prossimo passo (dopo la scelta dell'utente)

Secondo il piano L8:
- **P01-1**: volto su comando (occhiolino, sorriso, inclinazione della testa); qui va anche l'inclinazione di B3_c.
- **P01-2**: transizioni a stadi B3 ↔ B1 con le pose scelte.

Nessuno dei due è avviato.
