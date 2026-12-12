# Test end-to-end ("vertical slice") — report

> 2026-11-23 · Piano: `docs/piano_vertical_slice_2026-11-23.md` (approvato dall'utente) · Legenda: ✅ verificato · 💡 proposta · ❓ non verificato
> Blender MCP non era disponibile: tutto il lavoro in Blender è stato fatto con script Python in background (`docs/scripts/SLICE_*.py`), quindi è ripetibile.

## Stato delle fasi

| Fase | Esito | File |
|---|---|---|
| A — Copia + misure | ✅ | `blender/realtime/lyra2_REALTIME_v00_slice.blend` · misure in `slice_A_misure_prima.json` · **v02 invariata** (SHA `fad88627a4cb650b` prima e dopo) |
| B — 12 forme cotte | ✅ (2° tentativo) | `lyra2_REALTIME_v00c_slice_forme.blend` · `slice_B_cottura.json` · render `screens/SLICE_B_*.png` |
| C — Materiali glTF | ✅ (occhi corretti al 2° tentativo) | `lyra2_REALTIME_v00d_slice_materiali.blend` → `v00e_slice_occhi.blend` · texture in `exports/glb/textures_slice/` |
| D — GLB + validazione | ✅ | `exports/glb/desktop/lyra2_desktop_v00b_slice.glb` · glTF Validator **0 errori** · reimport OK |
| E — Viewer R3F + WebXR | ✅ sul PC | `web/lyra-slice/` |
| F — Quest 3 | ✅ | video dell'utente `Desktop\com.oculus.browser-20261123-064545-0.mp4` (43,9 s); risultati sotto |

File scartati e lasciati come sono (non cancellati): `v00b_slice_forme.blend` (le shape keys erano attive al 100%) e `lyra2_desktop_v00_slice.glb` (occhi sbagliati).

## Metriche ✅

| Voce | MASTER v02 | Slice GLB | Budget Quest 3 💡 |
|---|---|---|---|
| Triangoli | 111.906 (+ Subdivision) | **111.466** | 30–60k |
| Vertici | — | 66.717 | — |
| Draw call | — | **18** (19 con il pannello statistiche) | ≤ 6–8 |
| Ossa | 181 (132 deform) | 132 | — |
| Influenze per vertice | > 4 | 4 (normalizzate) | ≤ 4 |
| Shape keys | 302 + 94 driver | 12 per mesh, nessun driver | ARKit-52 + 15 |
| Texture | 47 immagini, fino a 8K | 25 immagini (3 × 2K, 19 × 1K, 3 × 512) | — |
| VRAM texture (stima, RGBA8 + mipmap) | — | **≈ 177 MB** | < ~60 MB |
| Dimensione file | 15,5 MB (.blend) | **18,6 MB** | 💡 < 10 MB |
| Caricamento (PC, localhost) | — | 505 ms | — |
| FPS (PC, finestra piccola, GTX 1650) | — | 62 | 72/90 sul visore |

## Cosa abbiamo imparato

1. ✅ **Le espressioni di G9 si possono cuocere.** Le ossa facciali (mascella, palpebre) e le shape keys diventano un'unica shape key per mesh. Neutro identico all'originale (scarto ≤ 0,001 mm). In Three.js `jawOpen` e `eyeBlinkLeft` muovono insieme corpo, bocca/denti, ciglia e sopracciglia.
2. ⚠️ **Le shape keys nuove nascono attive** in Blender 5.3 (valore 1): bisogna azzerarle in modo esplicito, altrimenti il neutro si deforma (fino a 58 mm).
3. ⚠️ **Le sopracciglia Card non hanno morph propri**: per le forme fatte solo di shape keys (es. `browInnerUp`) restano ferme. Risolto copiando il movimento della pelle sottostante (4 vertici più vicini). Da rifare per ARKit-52 in L3.
4. ⚠️ **UDIM**: la pelle usa 5 tile UV (1001–1005) e glTF non le supporta. Le UV di 19.354 poligoni sono state riportate nel riquadro 0–1, tile per tile.
5. ⚠️ **Occhi**: in DAZ sclera e iride sono due texture con proporzioni diverse (l'iride 2:1 occupa la metà alta delle UV). Composte in un'unica texture.
6. ⚠️ **Costo**: 18 draw call (il corpo da solo ne fa 7, una per materiale) e circa 177 MB di texture. Sono i due problemi principali per L4: un atlante unico per la pelle e KTX2.
7. Escluso dalla slice: il velo lacrimale (Tear). Persi: SSS della pelle, mappe di dettaglio 8K e JCM (i correttivi delle articolazioni, che servono solo quando il corpo si piega).
8. ⚠️ **Il sorriso incorporato nel neutro** si vede bene anche in Three.js: va corretto prima di L3 (già in lista).

## Fase F — Prova sul Quest 3 ✅ (2026-11-23, 06:45)

Fonte: video registrato dall'utente nel browser del Quest + screenshot dal PC. Valori letti dal pannello delle statistiche in VR.

| Voce | Valore |
|---|---|
| FPS in XR | **116–120** (il visore va a 120 Hz: frame rate pieno) |
| Draw call in XR | 54–68 (due occhi + controller e raggi; circa 18 per occhio per Lyra) |
| Triangoli disegnati in XR | 231–241k (circa 2 × 111k) |
| Tempo di caricamento sul Quest (Wi-Fi) | **3,1 s** |
| Scala | Corretta: Lyra sta in piedi sul pavimento, all'altezza giusta |
| Animazioni | Blink e ciclo dei visemi funzionano in VR |
| Crash | Nessuno |
| PC (Firefox via rete locale) | 87 FPS, 19 draw call, caricamento 570 ms |

Osservazioni dell'utente: *"è molto bello"*. In VR **mancava un modo per uscire** e Lyra si muoveva da sola: i comandi erano solo nel pannello HTML, che nel visore non si vede.
→ **Corretto** (2026-11-23): pannello 3D a destra di Lyra con pulsanti **Visemi**, **Blink**, **Neutro / Sorriso / Sorpresa / Occhiolino** ed **Esci dalla VR**, cliccabili con il raggio del controller. Verificato sul PC (clic con il mouse) e **sul visore ✅**: secondo video dell'utente, `Desktop\2om.oculus.browser-20261123-065341-0.mp4` (52 s, ore 06:53). I pulsanti rispondono al raggio del controller e il pulsante attivo diventa ciano; Blink acceso e spento; Sorriso e Occhiolino applicati; **Esci dalla VR** riporta alla pagina del browser. In questa sessione: 119–120 FPS, caricamento in 2,4 s. Nei primi secondi del video compare il menu di sistema del Quest (tasto Meta): non è un problema dell'app.

⚠️ Il frame rate è pieno, ma la scena contiene solo Lyra, senza capelli e su un fondo vuoto. Il budget serve a lasciare spazio alla scena di Lyra Hub, ai capelli (hair cards) e alla memoria (circa 177 MB di texture): **le ottimizzazioni di L4 restano necessarie**.

## Prossimi passi proposti 💡 (dopo la prova sul Quest)
1. Correzione del sorriso nel neutro (MASTER, prima di L3).
2. L3: estendere la cottura a ARKit-52 + 15 visemi (lo script `SLICE_B` è la base).
3. L4: atlante della pelle (7 → 1 draw call), unione dei materiali dell'abito, KTX2 + meshopt (`gltf-transform`), riduzione di corpo e abito sotto il vestito, mai del volto.

## Aggiornamento: GLB dal MASTER v10 (nuovo aspetto)

| Voce | Valore |
|---|---|
| Script | `docs/scripts/RT_v10_slice.py` → `blender/realtime/lyra2_REALTIME_v01_slice_v10.blend`; export `SLICE_D_export_glb.py` (SLICE_IN/SLICE_GLB) |
| GLB | `exports/glb/desktop/lyra2_desktop_v01_lyra_v10.glb` — 18,4 MB · glTF Validator **0 errori** · 18 draw call · 111.466 triangoli |
| Neutro | da v10 valutata (senza sorriso, fronte −16 mm, ciglia lunghe): scarto ≤ 0,001 mm |
| Texture cotte | `exports/glb/textures_v10/`: viso pulito + trucco (0,80/1,00/0,35) × tono 0,88/0,74/0,58 · corpo × tono · iride 13 · sopracciglia castane |
| Capelli | esclusi (servono hair cards, L4) |
| PC | 144 FPS, caricamento 385 ms (localhost) ✅ |
| Quest 3 | ❓ da provare (ricaricare `https://192.168.1.19:5173`) |

Nota: in Three.js la pelle risulta un po' più arancio che in Cycles (manca il SSS; il tono è moltiplicato pieno). 💡 Eventuale tono più leggero solo per il realtime.

## Aggiornamento 2026-11-24: pelle più chiara (MASTER v11)

Esito Quest del GLB v10: pelle troppo abbronzata. Prove `PELLE_2_prove_chiare.py` → `screens/PELLE2_mosaico.png`; scelta dell'utente: **dorata chiara** (`LYRA_Pelle_Tono` 0,97/0,92/0,84).
- MASTER `blender/master/lyra2_MASTER_v11_pelle.blend` (SHA `b4568383a79db97c`), da v10 invariata (`3ee14de79291bf0c`).
- Realtime `blender/realtime/lyra2_REALTIME_v02_slice_v11.blend` (`RT_v10_slice.py` con RT_IN/RT_OUT/RT_TEX), texture `exports/glb/textures_v11/`.
- GLB `exports/glb/desktop/lyra2_desktop_v02_lyra_v11.glb` — 18,5 MB, glTF Validator **0 errori**, nel viewer. ❓ Quest da riprovare.
- Quest GLB v11: **ancora troppo dorata** → GLB realtime con pelle originale (tono neutro, `RT_TONE=1,1,1`): `exports/glb/desktop/lyra2_desktop_v03_pelle_originale.glb` (0 errori), da `blender/realtime/lyra2_REALTIME_v03_slice_v11_pelleoriginale.blend`. Il MASTER v11 resta dorato chiaro per i render. ❓ Quest da riprovare.
- Quest GLB v03: **pelle ok**, **trucco eccessivo** → GLB `exports/glb/desktop/lyra2_desktop_v04_trucco_leggero.glb` con trucco a metà intensità (`RT_TRUCCO=0.5`: ombretto 0,40, eyeliner 0,50, rima 0,175) e pelle originale (`RT_TONE=1,1,1`). Ricetta realtime attuale: `RT_TRUCCO=0.5 RT_TONE=1,1,1` su `RT_v10_slice.py` dalla v11. ❓ Quest da riprovare.
- Quest GLB v04: trucco ok, pelle ok, **ciglia e sopracciglia invisibili** (alpha clip a soglia 0,5 + mipmap: i peli sottili spariscono). Correzione realtime: trasparenza **BLEND** per ciglia e sopracciglia (`RT_PELI=blend`), niente assottigliamento (`RT_BROW_POW=1.0`), sopracciglia più scure (`RT_BROW_COL=0.08,0.045,0.025`) → `exports/glb/desktop/lyra2_desktop_v06_sopracciglia.glb` (0 errori). **Ricetta realtime attuale:** `RT_BROW_COL=0.08,0.045,0.025 RT_PELI=blend RT_BROW_POW=1.0 RT_TRUCCO=0.5 RT_TONE=1,1,1` su `RT_v10_slice.py` dalla v11. ❓ Quest da riprovare.
