# L8 SCENA 02 — «Lyra si presenta» · ripresa 2 (PC) — 12/12/2026

> Stato: **fatta sul PC, in attesa di giudizio artistico.** Quest non provato.
> Configurazione: GLB **v35** · luce V4.1 · capelli V5.2 + `v1_ok_rifinito` · voce Sara · bocca Mista · vita Sobria · camera 9:16 (solo PC).
> ✅ verificato · 💡 proposto · ❓ non verificato

## Cosa cambia rispetto al provino 1
- **Sorriso finale**: preset dell'utente `sorriso__denti_` (Expression Editor, 04/12) al posto del sorriso accennato asimmetrico (ricetta P01 sx ×0,75).
  - Parte a 12,55 s, a voce finita (la voce finisce a 12,50 s). Dura 0,7 s ed è completo a 13,25.
  - Segue circa 1 s di contatto visivo; la scena finisce a **14,3 s** (provino 1: 13,9 s).
- Tutto il resto è identico al provino 1: voce, camera, testa, sguardo, posa R22, nessun gesto.
- Sulla v35 il correttivo `LYRA_V3_sorriso_angoli` contenuto nel preset non esiste e viene ignorato: gli angoli della bocca salgono un po' meno che sulla v34.
- **`mano_al_petto` non fatto.** Il gesto non esiste ancora in `gesti.json` e va costruito: pose nuove, verifica delle collisioni mano/petto/vestito. È un passo a parte, da approvare.

## File
- `web/lyra-slice/public/scene/scena02_r2.json`: nuovo file; `scena02.json` non è stato toccato.
- `web/lyra-slice/src/test-v33.jsx` (backup `backup/test-v33_pre_scena02r2_2026-12-12.jsx`):
  - pulsante PC "🎬 Scena 02 · ripresa 2";
  - voci VR "🎬 Scena 02 · R2 ▶/⏸" e "⏮ Scena 02 · R2".

  Questi pulsanti usano il modello dichiarato nella scena (v35).
- Confronto: `reports/lyra2/L8_SCENA02_r2_sorriso_confronto_2026-12-12.jpg`. Primo piano a 13,8 s; da sinistra:
  1. v35 · ripresa 1 (accennato);
  2. **v35 · ripresa 2** (sorriso con denti);
  3. v34 · ripresa 2 (con correttivo, solo come riferimento).

## Verifiche sul PC ✅ (http 5174)
- Scena caricata: 14,3 s, preset `sorriso__denti_` letto, nessun errore in console.
- Riproduzione completa avviata con ⏮:
  - visemi attivi durante il parlato, tra 3,6 e 11,3 s;
  - nessun sorriso durante la voce (`mouthSmileLeft` resta a 0,15, il valore di riposo);
  - il sorriso sale da 12,75 s e arriva a 0,80 / `jawOpen` 0,09 a 13,47 s;
  - la scena si ferma a 14,3 s.
- ❓ L'audio non l'ho ascoltato io; FPS non misurati (pannello ridotto).

## Link
- PC: `https://localhost:5173/test-v33.html?glb=v35&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena02_r2`
- Quest: stesso indirizzo su `192.168.1.19`, + `&vr=1`.

---

## Raffinamento del sorriso (richiesta dell'utente, 12/12)
Richiesta: guance più gonfie e sollevate, angoli della bocca come nel video 5, rughe di espressione (sorriso di Duchenne).

### Varianti sul GLB v35 (solo in memoria, nessun preset salvato) ✅
Mosaico: `L8_SCENA02_r2_sorriso_varianti_ABCD_2026-12-12.jpg`. Contiene il riferimento (video 5, 9,5 s), il sorriso attuale e le varianti A, B, C e D (la D è quella proposta dall'utente). Pesi in `L8_SCENA02_r2_sorriso_varianti_2026-12-12.json`.

Lettura:
- B e C sono le più vicine come ampiezza e quantità di denti.
- D è la più naturale per gli occhi.
- **Nessuna** variante produce i solchi nasolabiali, le guance «a mela» o le pieghe agli angoli della bocca. Le varianti cambiano solo l'ampiezza.

### Perché: limite dei morph esportati ✅
Il GLB v35 contiene solo i 52 morph ARKit + 15 visemi del volto. Le guance sono rappresentate da tre soli morph:
- `cheekSquint`, che viene da `facs_bs_CheekSquint`: socchiude, ma non gonfia;
- `cheekPuff`, che gonfia «a palloncino» (soffiare), non solleva lo zigomo;
- `mouthDimple`.

Il MASTER v11 (275 shape key sul volto, letto in sola lettura) contiene morph FACS utili che **non sono stati esportati**:

| Morph MASTER | Effetto atteso 💡 |
|---|---|
| `facs_bs_CheekInflateLeft/Right` | volume della guancia (più «mela» di cheekPuff) |
| `FACSDetails_facs_bs_CheekSquintLeft/Right_HD2` | dettaglio del sollevamento malare e della palpebra inferiore (FACS Details) |
| `facs_bs_MouthSmileWidenLeft/Right` | angoli larghi e tirati |
| `facs_bs_MouthCornerMoveUp-DownLeft/Right` | angoli più in alto |
| `facs_bs_MouthCornerTightnessUpper/Lower…` | piega all'angolo della bocca |
| `facs_bs_NasalCreaseFlexLeft/Right` | piega accanto al naso, inizio del solco nasolabiale |
| `facs_bs_EyeCornerTightnessOuter…` | «zampe di gallina» leggere |

- ❓ Non ho ancora visto l'effetto reale di questi morph su Lyra.
- ✅ Trasferibilità: in v83 il volto `Genesis 9 Mesh` ha 25.182 vertici e 67 shape key, nessuna `facs_bs_*`; il MASTER v11 ha lo stesso numero di vertici. ❓ Ordine dei vertici identico (atteso, stessa topologia G9) da verificare nel passo S1 prima di copiare i delta.
- ❓ Normal map e luce: il riferimento è illuminato molto di lato e parte della piega del solco è ombreggiatura. Le anteprime S1 vanno fatte con una luce simile alla V4.1.
- ❓ Le rughe sottili (pieghe nette) con la mesh G9 base, senza suddivisione, verranno morbide. Le rughe vere in tempo reale si fanno di solito con una **wrinkle map**: una normal map che si accende con il sorriso. Va valutata a parte.

### Proposta `LYRA_Signature_Smile` (💡, da approvare)
1. **S1 · anteprima in Blender**, senza salvare nulla (ingredienti candidati: i morph della tabella + il correttivo esistente `LYRA_V3_sorriso_angoli` di v79–v82, che sulla v34 alza già gli angoli): render di confronto del volto di v83 o del MASTER con i morph della tabella, uno alla volta e combinati, accanto al riferimento.
   - Nessun file toccato.
   - Serve a scegliere gli ingredienti.
2. **S2 · correttivo cotto**: nuova copia `lyra2_REALTIME_v84_…` (da v83), con **una** shape key nuova `LYRA_Signature_Smile`.
   - Contiene la somma pesata degli ingredienti scelti.
   - Si attiva insieme al sorriso e vale 0 a riposo.
   - Poi GLB **v36** sperimentale, con validator e confronto v35.
   - v35 e tutti i preset restano intatti.
3. **S3 (facoltativo) · wrinkle map**: rughe di espressione nello shader della pagina di prova, guidate dal peso del sorriso.

**Prestazioni sul Quest**:
- Un morph attivo in più costa circa 0,55 ms GPU (diagnosi del 04/12).
- Se il correttivo sostituisce parte dei morph ARKit oggi usati per il sorriso, il costo può restare uguale o scendere.
- La wrinkle map aggiunge una texture e un po' di shader: impatto stimato basso. ❓ Da misurare.

Note:
- La variante D (e le altre) esiste solo in memoria. Se una viene scelta come soluzione provvisoria, si salva come **nuovo preset** dell'Expression Editor; `sorriso__denti_` resta intatto.
- Il correttivo riapre il punto «morph compositi», sospeso il 04/12.
- Mosaico rifatto in un solo passaggio, nelle stesse condizioni, senza battiti di ciglia. Il controllo di ogni cattura è nel JSON.
