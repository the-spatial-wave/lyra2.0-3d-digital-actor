# M3.0 — Verifica della catena scheletrica e preparazione del GLB v33

> 2026-11-25 · **Solo verifica**: nessun file Blender, GLB, script o configurazione modificato; nessun export eseguito.
> Legenda: ✅ verificato · 💡 proposta/stima · ❓ da verificare con l'export di prova.
> Metodo: Blender 5.3 in background in **sola lettura** (nessun salvataggio) su MASTER v11 e REALTIME v75; lettura del JSON del GLB v32 con Node.

---

## 1. Ossa realmente presenti nel MASTER ✅

- **MASTER v11** (`blender/master/lyra2_MASTER_v11_pelle.blend`) e **REALTIME v75** hanno **lo stesso rig "Genesis 9"**: 181 ossa, stessi nomi, genitori e flag di deformazione (0 differenze).
- Ossa con deformazione: **132**. Ossa senza deformazione: **49**, tutte con **peso 0** su tutte le mesh legate al rig.

Catena sinistra (la destra è speculare); `[non-deform]` = non pesa sui vertici:

```
hip [non-deform]                      ← radice (in v75 porta il rialzo di +8 cm per i tacchi)
├─ pelvis
│  ├─ l_thigh [non-deform]
│  │  ├─ l_shin → l_foot → l_toes, l_metatarsal (+ l_metatarsal(drv) [non-deform])
│  │  ├─ l_thightwist1, l_thightwist2          (deform, COPY_TRANSFORMS dai rispettivi (drv))
│  │  └─ l_thightwist1(drv), l_thightwist2(drv) [non-deform]
└─ spine1 → spine2 → spine3 → spine4 → neck1 → neck2 → head
                           └─ l_shoulder
                              └─ l_upperarm [non-deform]
                                 ├─ l_upperarmtwist1, l_upperarmtwist2 (deform, COPY_TRANSFORMS dai (drv))
                                 ├─ l_upperarmtwist1(drv), l_upperarmtwist2(drv) [non-deform]
                                 └─ l_forearm [non-deform]
                                    ├─ l_forearmtwist1, l_forearmtwist2 (deform) + i loro (drv) [non-deform]
                                    └─ l_hand → l_hand_anchor [non-deform]
                                              → l_thumb1-3, l_index/mid/ring/pinky metacarpal + 1-3
```

- **Mano e dita**: 27 ossa per mano, tutte con deformazione, catena completa ✅.
- Le ossa principali (`l_shoulder`, `l_upperarm`, `l_forearm`, `l_hand`, dita, `l_thigh`, `l_shin`, `l_foot`) hanno vincoli `LIMIT_ROTATION`, che **non esistono in glTF**.

## 2. Confronto con il GLB v32 ✅

| Voce | MASTER / v75 | GLB v32 |
|---|---|---|
| Ossa / giunti | 181 | **132** (solo le ossa con deformazione) |
| Ossa assenti | — | **49**: `hip`, `l/r_thigh`, `l/r_upperarm`, `l/r_forearm`, `l/r_hand_anchor`, `upperfacerig`, `lowerfacerig` e 38 ossa ausiliarie `(drv)` (torsioni, palpebre, labbra, lingua, occhi, pettorali, mandibola) |
| Ossa con genitore cambiato | — | **46**, ad esempio: |
| — braccio | `l_upperarmtwist1/2` → `l_upperarm`; `l_forearmtwist1/2` e `l_hand` → `l_forearm` | **tutti figli diretti di `l_shoulder`** |
| — gamba | `l_shin`, `l_thightwist1/2` → `l_thigh` | **figli diretti di `pelvis`** |
| — radice | `pelvis`, `spine1` → `hip` | figli dell'oggetto `Genesis 9` |
| — viso | ossa del viso → `upperfacerig` / `lowerfacerig` | → `head` / `lowerjaw` |
| Skin | — | 8 skin (abito, sopracciglia, ciglia, occhi, corpo, bocca, capelli, scarpe), **132 giunti ciascuna** |

**Conseguenza** ✅: nel GLB v32 ruotare la spalla muove tutto il braccio, ma un "braccio" o un "avambraccio" come unità non esiste. Per piegare il gomito bisognerebbe muovere in modo coerente 3 ossa sorelle (2 torsioni dell'avambraccio + mano) attorno a un perno che nel file non c'è.

## 3. Perché mancano ✅

1. L'export usa `export_def_bones=True` ("solo ossa di deformazione"): `docs/scripts/SLICE_D_export_glb.py`, riga 31.
2. In Genesis 9 (importato con Diffeomorphic) `hip`, `thigh`, `upperarm`, `forearm` e le ossa `(drv)` sono **ossa di controllo senza deformazione**. La pelle la deformano le ossa di torsione (`…twist1/2`), che con `COPY_TRANSFORMS` copiano le ausiliarie `(drv)`.
3. Con quell'opzione l'exporter glTF **scarta le ossa senza deformazione e appiattisce la gerarchia**: ogni osso rimasto viene attaccato al primo antenato esportato, con la trasformazione ricalcolata perché la posa resti identica.

La geometria esportata è corretta (la v32 è approvata); manca solo la **struttura di controllo**.

## 4. Modifica minima proposta (per la v33) 💡

### Opzione B — raccomandata: un solo flag dell'exporter
- Nell'export della v33 si usa **`export_def_bones=False`**, tramite una nuova variabile d'ambiente (es. `SLICE_ALL_BONES=1`). Il default dello script resta com'è, così la v32 è riproducibile identica.
- Effetto atteso: tutte le 181 ossa esportate, **gerarchia identica al MASTER**.
- Non cambia nulla nei dati: modello, pesi, morph target e materiali restano invariati. Le 49 ossa aggiunte hanno peso 0, quindi non deformano niente.
- Invariati anche il resto dello script e del processo: `SLICE_POSE=1`, poi `gltf-transform optimize` con gli stessi parametri, poi `validate.mjs`.
- Sorgente: **`lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` senza modifiche** (nessuna v76 necessaria).

### Opzione C — alternativa se servisse il minimo numero di giunti
- Al momento dell'export, solo in memoria e senza salvare il .blend, si marcano come "deform" **solo 7 ossa**: `hip`, `l/r_thigh`, `l/r_upperarm`, `l/r_forearm`. Risultato: 139 giunti.
- Braccia e gambe tornano in gerarchia; il viso e le `(drv)` restano appiattiti.
- È più invasiva concettualmente (si tocca un flag delle ossa, anche se solo temporaneamente), quindi la tengo come ripiego.

## 5. Impatto stimato

| Voce | v32 ✅ misurato | v33 opzione B 💡 stima | Nota |
|---|---|---|---|
| Nodi | 144 | ~193 (+49) | |
| Giunti per skin | 132 | 181 | 8 skin |
| Matrici di bind | 66 KB | ~90 KB (+25 KB) | prima della compressione |
| File Quest | 7,51 MB | ~7,55 MB (**+0,5 %**) | ❓ da misurare |
| Skinning sulla GPU | 4 influenze per vertice | invariato | i pesi non cambiano |
| CPU per fotogramma | 8 × 132 matrici d'osso | 8 × 181 (+~400 moltiplicazioni 4×4) | 💡 ordine di 0,05 ms sul Quest; da misurare |
| FPS Quest | v32 ❓ (v29: 86–87) | atteso invariato entro il rumore (±2) | il limite attuale è la GPU (capelli) |
| Animazioni esistenti | `alive.js` usa `spine3/4`, `l/r_shoulder`, `neck1/2`, `head`, `l/r_eye`, tutte presenti con lo stesso nome; applica rotazioni in spazio mondo | **nessun cambiamento atteso** | da verificare (T3) |
| Posa dei piedi e rialzo | appiattita su `pelvis`/`spine1` | il rialzo torna su `hip`, la posa dei piedi su `l/r_foot` | identica a vista (T1) |
| Limiti articolari | `LIMIT_ROTATION` non esportato (come oggi) | da implementare nel nostro codice (M3/M4) | |
| Torsione dell'avambraccio | — | ruotando `l_forearm` le torsioni seguono rigide; **la ripartizione della torsione assiale** (oggi fatta dai `(drv)` + vincoli) va ricreata in codice | rischio "candy wrapper" al polso (T5) |

## 6. Piano di test della v33

| # | Test | Come | Superato se |
|---|---|---|---|
| T0 | Validità | `validate.mjs` | 0 errori; avvisi come la v32 |
| T1 | **Identità geometrica** | import di v32 e v33 in Blender (sola lettura), confronto delle posizioni dei vertici valutate (posa esportata) per tutte le mesh | differenza massima < 0,1 mm; stessi morph (66/19/41/9/…), materiali e texture |
| T2 | Gerarchia | script: mappa genitori v33 = mappa MASTER per le 181 ossa | 0 differenze |
| T3 | Regressione viewer (PC) | v33 caricata **come file separato**, senza sostituire la v32 | sguardo, testa, respiro, E0–E7, blink, visemi, lip-sync, capelli e scarpe identici; 0 errori in console |
| T4 | **Catena del braccio** | pagina di prova: rotazioni di `l/r_upperarm` (braccio giù di 40–50°), `l/r_forearm` (gomito 90°), `l/r_hand` (polso ±30°), dita (pugno morbido) | avambraccio, mano e dita seguono; nessuno strappo a spalla, gomito e polso; render di controllo in 4 pose |
| T5 | Torsione | rotazione assiale dell'avambraccio di 60°, con e senza ripartizione sulle torsioni (es. 1/3 e 2/3) | polso senza "caramella"; si decide la ripartizione per M4 |
| T6 | Gambe | `l_thigh` ±10° | stinco e piede seguono; tacchi ancora a terra a riposo |
| T7 | Compenetrazioni | braccia rilassate: conteggio mani/avambracci ↔ gonna e capelli ↔ spalle (metodo usato per i capelli) | dato per decidere M3 (la gonna non si tocca senza tua richiesta) |
| T8 | Quest | stessa scena, v32 e v33 a confronto | FPS ≥ 72 e differenza entro ±2; tempo di caricamento simile |
| T9 | Ritorno indietro | la v32 resta nel viewer finché non approvi la v33 | un cambio di riga riporta la v32 |

## 7. Conservazione della v32 ✅

La v32 resta la **versione stabile**: nessun file viene sovrascritto o spostato. La v33 avrà nomi nuovi (`lyra2_desktop_v33_…`, `lyra2_quest3_v33_…`). Il viewer passa alla v33 solo dopo la tua approvazione.

| File (stato al 2026-11-25) | SHA-256 (primi 16) | Byte |
|---|---|---|
| `exports/glb/quest3/lyra2_quest3_v32_L4_scarpe_asse.glb` | `8df2d50e48442cd4` | 7.510.388 |
| `exports/glb/desktop/lyra2_desktop_v32_L4_scarpe_asse.glb` | `5018e4eb1c280bb5` | 35.997.072 |
| `web/lyra-slice/public/lyra2_quest3_v32_L4_scarpe_asse.glb` | `8df2d50e48442cd4` (uguale) | 7.510.388 |
| `blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` (sorgente) | `0dff87e8ca564bff` | 15.383.333 |

## 8. Cosa serve per procedere (dopo l'approvazione)
1. Aggiunta allo script di export di una variabile **opzionale** (`SLICE_ALL_BONES=1` → `export_def_bones=False`). Senza la variabile il comportamento resta identico a oggi.
2. Export v33 da v75 (`SLICE_POSE=1 SLICE_ALL_BONES=1`), compressione, validazione.
3. Test T0–T7 sul PC, poi T8 sul Quest con te.

---

## 9. Risultati dell'export sperimentale v33 (2026-11-25) — NON approvata, NON ufficiale

**File creati**:
- `exports/glb/desktop/lyra2_desktop_v33_L8_ossa_complete.glb` (36.012.908 B);
- `exports/glb/quest3/lyra2_quest3_v33_L8_ossa_complete.glb` (7.508.664 B), con copia in `web/lyra-slice/public/`;
- pagina di prova separata `web/lyra-slice/test-v33.html` + `src/test-v33.jsx`;
- `reports/lyra2/slice_D_reimport_lyra2_desktop_v33_L8_ossa_complete.json`.

**File modificato**: `docs/scripts/SLICE_D_export_glb.py`, nuova variabile opzionale `SLICE_ALL_BONES=1` (senza la variabile il comportamento resta quello di prima).

**Intatti** (hash verificati prima e dopo l'export): MASTER v11, REALTIME v75 (`0dff87e8…`), v32 Quest (`8df2d50e…`) e desktop (`5018e4eb…`). Il viewer ufficiale (`App.jsx`) carica ancora la v32.

Comando: `SLICE_POSE=1 SLICE_ALL_BONES=1 SLICE_IN=lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend SLICE_GLB=lyra2_desktop_v33_L8_ossa_complete.glb`, poi `gltf-transform optimize` con i parametri di sempre.

| Test | Esito |
|---|---|
| T0 validità | ✅ 0 errori, 21 avvisi e 1 info come la v32 |
| T1 identità geometrica (Blender, posa esportata) | ✅ differenza massima 0,0007 mm su tutte le mesh; teste delle 132 ossa comuni identiche; scarpe a terra (z min 0) → posa e rialzo conservati |
| T2 gerarchia | ✅ 181/181 ossa del MASTER, 0 genitori diversi |
| T3 regressione (pagina di prova, PC) | ✅ caricamento senza errori; sguardo, respiro, E0/E1/E3, blink, visemi funzionanti; draw call 24 = v32, triangoli 230.422 = v32. ❓ Il viewer ufficiale non è stato provato con la v33, per scelta |
| T4 catena del braccio | ✅ braccio giù 45°: la mano segue (382 mm), lunghezze invariate; gomito +90°: mano e dita seguono; polso e dita: la punta del medio si muove di 72 mm, la mano resta ferma. Nella v32 le stesse prove danno "MANCA l_upperarm / l_forearm / l_thigh" |
| T5 torsione 60° | ✅ raggio dell'avambraccio, torsione rigida: −2,5 % vicino al gomito, 0 % a metà e al polso; ripartita (1/3, 2/3, 1): −0,2 %, −1,1 %, −0,2 %. Nessuno strozzamento evidente; la ripartizione resta consigliata per M4 |
| T6 coscia 10° | ✅ stinco e piede seguono, lunghezza invariata, ritorno esatto a riposo |
| T7 compenetrazioni | ⚠️ con il braccio giù di 45°, **5 punti su 5 di avambraccio e mano sono dentro il volume della gonna**: la gonna svasata impedisce le braccia lungo i fianchi. Decisione tua (la gonna non è stata toccata) |
| T8 Quest | ⏳ da fare con te |
| T9 ritorno indietro | ✅ v32 intatta e ancora nel viewer ufficiale |

**Differenze v32 → v33**:
- ossa 132 → 181;
- nodi (nella pagina di prova) 160 → 209;
- matrici di bind 66 → 90,5 KB;
- file Quest −1,7 KB;
- geometria, morph, materiali, texture, draw call e triangoli identici.

**Cosa non è conservato nel GLB e va gestito dal runtime** (non implementato):
- vincoli `LIMIT_ROTATION` di spalle, braccia, avambracci, mani, dita, cosce, stinchi, piedi;
- `COPY_TRANSFORMS` delle torsioni dalle ossa `(drv)`, quindi la ripartizione della torsione assiale;
- eventuali driver delle ossa `(drv)` del viso (palpebre, labbra, lingua), che nel GLB restano ferme. Il viso oggi è guidato dai morph, quindi l'impatto è nullo.

**Prova sul Quest (istruzioni)**:
1. Avvia il server HTTPS di sviluppo (configurazione `lyra-slice`, porta 5173).
2. Sul Quest apri `https://192.168.1.19:5173/test-v33.html?glb=v33&vr=1` e accetta il certificato.
3. Premi "Entra in VR" e leggi FPS e comportamento.
4. Ripeti con `?glb=v32&vr=1` per il confronto.

Nota: la pagina di prova in VR non ha un pannello FPS proprio; per gli FPS di riferimento usa il viewer ufficiale.

### T8 — Quest 3 (video utente `Desktop\14-com_oculus_vrshell-20261126-092500-0.mp4`, 2026-11-26)
- Pagina di prova in VR, pannello 3D. **v32**: 85–91 FPS (draw call 92–94, ~469k triangoli disegnati, 132 ossa). **v33**: **97–116 FPS** (draw call 84–94, ~468–470k triangoli, 181 ossa, 209 nodi).
- ⚠️ Confronto non perfettamente omogeneo: la sessione v32 mostrava la stanza sullo sfondo (passthrough) e quella v33 sfondo nero, con una frequenza del visore probabilmente diversa (oltre 90 FPS solo nella seconda). Conclusione prudente: **nessun calo dovuto alle 49 ossa in più; entrambe ampiamente ≥ 72 FPS** ✅.
- Visivo: in v33 il braccio si abbassa e il gomito si piega correttamente nel visore; la mano tocca la gonna (problema noto, T7).

## 10. M3 — Postura naturale, esperimento A (2026-11-26) — varianti da scegliere, nessuna definitiva
Solo pagina di prova (`web/lyra-slice/src/test-v33.jsx`). Nessun GLB, Blender, gonna o viewer ufficiale modificati.
- **Metodo**: ricerca automatica degli angoli (abbassamento, avanzamento, flessione del gomito, rotazione interna del braccio) verso un bersaglio della mano. Vincoli: **zero collisioni** e limiti del rig (`LIMIT_ROTATION` v75: gomito ≤ 135°, torsione avambraccio −90…80°, polso ±28°, braccio Y −95…80°). La torsione è scelta per orientare il palmo. Collisioni: capsule del braccio (raggi 40/34/24 mm) contro i punti di abito (esclusi gli scalfi), busto/bacino e capelli.
- **Scoperta**: le braccia lungo i fianchi non entrano (oltre 25° il braccio entra nel corpetto). Per unire le mani serve la **rotazione interna del braccio** (40°), oltre alla flessione del gomito.
- **Risultati** (0 collisioni in tutte; gomiti 83–104°):

  | Variante | Sinistra (abbass./avanz./gomito/rot./torsione) | Destra | Distanza mani |
  |---|---|---|---|
  | A1 elegante | 25/10/80/40/−20 | 25/10/80/40/20 | 3 cm |
  | A2 naturale | 15/0/80/30/−20 | 20/0/70/30/10 | 23 cm |
  | A3 presentatrice | 25/10/80/40/−20 | 15/20/90/10/80 | 22 cm |

- Angoli fissati nel codice (preparazione 2 ms; la ricerca, ~8 s, si rilancia con `window.__t33.computePostures()`). Transizione morbida di ~1,2 s; "Ripristina" torna alla posa tecnica senza collisioni. Volto, visemi, sguardo e respiro non toccati (agiscono su altre ossa e morph).
- ❓ Sul Quest: FPS e giudizio visivo da fare. Limite del controllo: le capsule approssimano gli arti, quindi contatti di pochi millimetri restano possibili.

## 11. Idle Mixamo sopra A1 (2026-11-26) — sperimentale, non ufficiale
- **Sorgente**: `references/animation/Idle.fbx` (SHA-256 `b0432960…`, Mixamo, 65 ossa, T-pose, 229 fotogrammi a 30 fps = 7,63 s).
- **Retargeting**: `docs/scripts/ANIM_1_mixamo_retarget.py` (nuovo). v75 aperta senza salvare (hash invariato `0dff87e8…`). Si trasferisce la rotazione in spazio mondo relativa al 1° fotogramma su 13 ossa (spine1-3, neck1, head, spalle, braccia, avambracci, mani); anche, gambe, piedi e dita esclusi. Nessuna modifica al rig.
- **Asset**: `exports/glb/anim/lyra2_anim_idle_mixamo_v01.glb` (218.692 B, solo animazione, 0 mesh, 181 nodi, clip `Genesis 9Action`), copiato in `web/lyra-slice/public/`.
- **Viewer di prova**: livello additivo (variazione rispetto al 1° fotogramma, sommata alla posa corrente), applicato dopo postura e `alive.js`. Pesi: colonna 1,0; spalle 0,8; braccia/mani 0,5 × `armScale` 0,5. Testa e collo restano ad `alive.js`; visemi ed espressioni non toccati. Pulsanti "A1 statica" / "A1 + idle" nel pannello PC e VR.
- **Test**:

  | Test | Esito |
  |---|---|
  | Binding | ✅ 11 ossa collegate per nome, 0 mancanti |
  | Tacchi e rialzo | ✅ spostamento del piede 0 mm su tutta la clip |
  | Collisioni | ricalcolando l'abito a ogni istante: con braccia ×1,0 l'avambraccio sinistro sfiora l'abito (29 istanti su 77, max 20 punti); **con ×0,6 o meno: 0 contatti in tutti i 77 istanti** → scelto 0,5 |
  | Escursione della mano | ~37 mm a peso pieno |
  | Costo | 0,005 ms per fotogramma; PC 119 FPS |
  | Quest | ❓ da fare |

- Nota di metodo: il controllo delle collisioni deve ricalcolare l'abito quando la colonna si muove (con l'abito fermo i contatti risultavano 45: falso positivo).
- **Ritocco 2026-11-26** (feedback utente: "rimane piegata a sinistra"; "macchia color pelle sotto il braccio destro"):
  - riferimento dell'idle = **rotazione media della clip** (prima era il 1° fotogramma, già inclinato): spostamento laterale medio della testa 0,4 mm, oscillazione −10…+24 mm;
  - la macchia era il **bordo delle mani di A1 che premeva sul davanti dell'abito** (le capsule da 24 mm non vedevano la larghezza del palmo). Nuovo controllo sui vertici reali di mani e avambracci contro l'abito;
  - A1 e A3 (mano sinistra): braccio in avanti 10° → **20°**; colonna dell'idle 1,0 → **0,6**;
  - risultati: posa ferma A1/A2/A3 **0 contatti** (vertici e capsule). A1 + idle: 0 contatti delle capsule; **residuo 1–2 vertici della mano, profondità 2–5,5 mm, in 12 istanti su 31** (sfioramento).
- **Riferimento `references/posture/person_1.glb` (2026-11-26)**: mesh in posa (generatore three.js, tipo MakeHuman/MPFB) + 173 marcatori a capsula; nessuno scheletro. Ricavate le direzioni da spalla, gomito e polso: braccio quasi verticale, gomito ~90°, avambraccio avanti e verso l'interno, polsi al basso ventre (60 % dell'altezza), 19 cm tra i polsi, dita morbide e piegate.
  - Trasferita **identica** su Lyra: mani dentro la gonna svasata (fino a 26 cm). Il ventre è coperto dalla gonna. Senza contatti si ottengono solo mani separate (31–40 cm), alzando gli avambracci di 30–40°.
  - **Applicato lo stile di mani e dita** a A1/A2/A3: dita piegate 35° (prima 15–18°, tese), polso rilassato 12–15°; A3 destra 20°. Risultato statico: **0 contatti** (vertici reali + capsule) in tutte e tre.

## 12. Correzione dita e polso (2026-11-26)

- Problema (utente): in A1/A2/A3 le dita si piegavano verso l'esterno (dorso).
- Causa: la flessione usava un asse mondo con segno errato; anche il polso flette sul dorso.
- Correzione (`src/test-v33.jsx`): dita = rotazione **locale +X** (falangi 1/0,9/0,7 × curl); polso = **locale Z**, segno sx −, dx +. ✅ Verificato con la posizione delle unghie: flessione verso il palmo su entrambe le mani.
- Nuovi valori FIXED (A1 ricercata ex novo; A2/A3 ritoccate). ✅ Contatti a riposo: A1 0, A2 0, A3 0 (vertici reali dentro l'abito + capsule).
- A1 + idle: con i pesi precedenti 5/31 campioni con contatto (max 25 vertici). Pesi ridotti: tronco 0,6→**0,4**, braccia 0,5→**0,3**. ✅ 0/31 campioni con contatto.
- ✅ Controllo visivo (vista dall'alto e frontale): dita verso il palmo in A1, A2, A3. ❓ Da confermare sul Quest dall'utente.
- **A1 v2 (richiesta utente: niente dita incrociate, solo un leggero tocco)**: mani separate, si sfiorano solo le punte degli indici. Valori simmetrici: swing 5, inward 16,5, gomito 85, roll 40, twist 0, curl 15, polso 0. ✅ Distanza minima tra le due mani 1,6 mm (indice/indice), nessun'altra parte delle dita entro 3 mm; 0 contatti con l'abito (vertici + capsule). Con inward 17 le punte si compenetrano di ~1 mm: per questo 16,5.
- **Idle per A1 v2**: spalle 0,8→0 e braccia 0,3→0; resta solo il tronco a 0,4. Le mani seguono il busto come un blocco unico: ✅ la distanza tra le punte resta 1,6 mm su tutta la clip e 0/31 campioni con contatto con l'abito. 💡 Le braccia nell'idle si muovono solo con il tronco.

## 13. A1 v3 — gomiti vicini, mani separate, dita morbide (2026-11-27)

- Richiesta utente (con foto di riferimento): dita più morbide (scelta V2 dal mosaico `L8_A1_dita_morbide_mosaico_2026-11-27.png`), gomiti vicini al corpo, mani che **non** si toccano. Scelta: **B3** (`L8_A1_gomiti_vicini_mosaico_2026-11-27.png`).
- Valori A1 (simmetrici): swing 25, inward 15, gomito 75, roll 30, twist 0, polso −20, curl 25 con cascata `SOFT` (indice 0,7 · medio 1,1 · anulare 1,35 · mignolo 1,6), pollice (thumb2) 15°. `pose()` accetta ora `casc` e `thumb`.
- ✅ Distanza minima tra le mani 20,9 mm; gomiti a 10,4 cm dal busto (prima 17); 0 vertici delle braccia dentro l'abito; 0 collisioni busto/capelli/avambraccio/mano.
- ✅ A1 + idle (solo tronco 0,4): 0/31 campioni con contatto; distanza tra le mani costante.
- ⚠️ Limite: sotto ~10 cm il gomito entra di oltre 6 mm nella parte svasata della gonna (inizia all'altezza del gomito). Avvicinarlo ancora richiede di modificare la gonna (serve l'approvazione dell'utente).
