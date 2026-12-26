# Lyra 2.0 — GLB finale: v36 «Signature»

> Promosso a GLB finale dall'utente il **20/12/2026**, dopo la prova sul Quest di chiusura (`docs/L8_PROVA_QUEST_2026-12-20.md`).
> Sostituisce il v32 (24/11), che resta come archivio (`/viewer-v32.html`). Nessun nuovo export: è lo stesso file usato dal 12/12.

## File

| Cosa | Percorso | Byte | SHA-256 (inizio) |
|---|---|---|---|
| **GLB Quest / web** | `exports/glb/quest3/lyra2_quest3_v36_L8_signature.glb` (copia identica in `web/lyra-slice/public/`) | 8.885.044 (8,9 MB) | `b937e56bc2d41fb0` |
| GLB desktop | `exports/glb/desktop/lyra2_desktop_v36_L8_signature.glb` | 42.081.532 (42 MB) | `2fef4e9e36c5b587` |
| **Blender di origine** | `blender/realtime/lyra2_REALTIME_v84_signature_smile.blend` | 17.519.902 | `0fa66628b583867c` |

**Linea di origine**: REALTIME v75 (L4) → v76 volto C «soft heart» → v77/v78 occhi verde-grigi e sopracciglia (V2) → v79 labbra (V3) → v80 pelle (V4) → v82/v83 export → **v84** correttivo del Signature Smile.

⚠️ Il **MASTER** (`lyra2_MASTER_v11_pelle.blend`) **non** contiene le modifiche al volto dal 03/12 in poi. La fonte del GLB finale è il REALTIME v84; il MASTER resta il riferimento per i render. Riportare il volto nel MASTER è un lavoro a parte, da fare solo se servono render di qualità.

## Contenuto (✅ letto dal file Quest)

| Voce | Valore |
|---|---|
| Mesh · primitive · materiali · texture | 10 · 20 · 15 · 29 |
| Triangoli | 222.310 nel file; ~231k a schermo con l'acconciatura della Sala (circa 462–479k in VR, due occhi) |
| Draw call | 24–25 sul PC; 82–96 in VR con le scene |
| Ossa · skin | 181 (catena completa v33, gesti e dita) · 8 |
| Morph | 68 = 52 ARKit + 15 visemi Oculus (`viseme_sil` … `viseme_U`) + `LYRA_Signature_Smile_Corrective` |
| Estensioni | `EXT_meshopt_compression`, `KHR_mesh_quantization`, `EXT_texture_webp` (serve il decoder meshopt; con R3F `useGLTF` lo fa da solo) |
| Animazioni nel file | nessuna (idle a parte: `lyra2_anim_idle_mixamo_v01.glb`; riprese animate: `exports/glb/anim/`) |

## Validazione

- ✅ glTF Validator, desktop e Quest: **0 errori**. Avvisi innocui: 13 tangenti generate al caricamento, 8 mesh con skin non alla radice, 1 estensione che il validator non conosce (`reports/lyra2/V36_validator_*.json`).
- ✅ Reimport in Blender (`reports/lyra2/slice_D_reimport_lyra2_desktop_v36_L8_signature.json`). Rispetto al v35 cambia solo il correttivo del sorriso, con spostamenti e pesi a 0 (`V36_C_confronto_glb_v35_v36.json`).
- ✅ Three.js / R3F: Sala di ripresa e sito pubblico, ogni giorno dal 12/12.
- ✅ Quest 3 (VR, 120 Hz richiesti): R2 «Mi presento» 64,4 FPS · regia B 72,3 · gesti v36c 72,6 · GLB animato in scena separata 70–80 (20/12).

## Configurazione di ripresa (strati in pagina, non dentro il GLB)

Il GLB è la base. L'aspetto approvato delle riprese aggiunge in pagina:
- luce **V4.1**;
- mappe dei capelli **V5.2** (`public/v5/`);
- acconciatura **`v1_ok_rifinito`** (`reports/lyra2/hair_presets/`).

Il «📦 Esporta GLB» della Sala cuoce i capelli come a schermo dentro i GLB animati.

## Aperto

- 💡 Budget del realtime: 222k triangoli contro i 30–60k indicativi di CLAUDE.md §5E, soprattutto per i capelli. Sul Quest regge a 64–80 FPS: da decidere se accettarlo o ottimizzare.

## Recitazione ufficiale della v36 (scelta dell'utente, 26/12/2026)
La v36 recita con la **bocca C**: gli angoli della bocca non cadono più mentre parla. Il file GLB è lo stesso (impronte invariate): cambia solo il codice del labiale nella pagina delle riprese (`web/lyra-slice/src/l8-bocca.js`). Labiale precedente: `?bocca=A`.

Espressioni nate con la bocca C, riusabili nelle altre scene:

| Espressione | Preset | Uso |
|---|---|---|
| Voce morbida | `LYRA_palco_morbida` | mentre parla |
| Sopracciglio complice | `LYRA_palco_sopracciglio` | prima di una domanda, con la testa appena indietro |
| Mezzo sorriso complice | `LYRA_palco_mezzo_sorriso` | dopo la frase, a labbra chiuse, testa inclinata di 8,5° |

Esempio completo: scena «Vieni nel mio palco» (`vieni_palco_v1`). Non ancora provate sul Quest.
