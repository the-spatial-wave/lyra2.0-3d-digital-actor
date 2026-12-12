# L8 · Signature Expressions — Smile 70% e Smirk · 12/12/2026

> Decisione artistica dell'utente del 12/12: si prosegue con il **GLB v36**. Nella libreria delle espressioni entrano due sorrisi distintivi. Le due immagini dell'utente sono ricostruzioni AI e vanno usate solo come guida espressiva; le verifiche sono fatte sul modello 3D. **Lavoro fermo alle anteprime, in attesa del giudizio artistico.**
> Vincoli rispettati:
> - nessun nuovo GLB;
> - nessuna modifica in Blender o alla geometria;
> - nessuna modifica al lip-sync o ai capelli;
> - SCENA 01 e provino 1 intatti;
> - Smirk non inserito nelle scene;
> - nessun commit.

## 1. LYRA_Signature_Smile_70

| | |
|---|---|
| Duplicati | Prima di questo lavoro il preset al 70% non esisteva: c'erano solo `LYRA_Signature_Smile_E` e `LYRA_Signature_Smile`, cioè quello al 100% ✅ |
| Preset creato | `expr_presets/LYRA_Signature_Smile_70.json`: tutti i pesi di E invariati (nessuna riduzione proporzionale) + `LYRA_Signature_Smile_Corrective` 0,70 ✅ |
| Preset al 100% | `LYRA_Signature_Smile.json` conservato ✅ |
| Scena | `scena02_r2_sig.json` (SCENA 02 — Ripresa 2 Signature) ora finisce con `LYRA_Signature_Smile_70`. La versione precedente, al 100%, è in `web/lyra-slice/backup/scena02_r2_sig_pre_smile70_2026-12-12.json` ✅ |

## 2. LYRA_Signature_Smirk

**Recupero del provino 1** ✅. Il finale di `scena02.json` (modello v35, completo a 13,15 s e visto a 13,90 s) usa la ricetta `asimmetrico: sx, k: 0,75`, cioè `asymSmile('l', 0.75)` in `src/l8-p01-face.js`. Riportata sulla v36, dà questi pesi (preset `LYRA_Signature_Smirk_provino1`):

| Morph | Peso |
|---|---|
| mouthSmileLeft | 0,5625 |
| mouthSmileRight | 0,1875 |
| cheekSquintLeft | 0,30 |
| cheekSquintRight | 0,09 |
| mouthDimpleLeft | 0,1875 |

**Verifica del lato** ✅. `mouthSmileLeft` da solo solleva l'angolo alla **destra dell'osservatore**, cioè l'angolo sinistro di Lyra, come chiede la direzione artistica. `mouthLeft` invece sposta tutta la bocca verso un lato, filtro compreso. L'ho **escluso** perché deforma la zona sotto il naso.

**Proposta D → `LYRA_Signature_Smirk`**. Correttivo Signature a 0; usa solo morph ARKit già presenti:

| Morph | Peso | Scopo |
|---|---|---|
| mouthSmileLeft | 0,85 | Angolo sinistro di Lyra più alto |
| mouthSmileRight | 0,05 | Angolo opposto quasi neutro |
| mouthDimpleLeft | 0,45 | Fossetta naturale sul lato del sorriso |
| mouthStretchLeft | 0,18 | Tira l'angolo verso l'esterno |
| cheekSquintLeft | 0,35 | Guancia del sorriso appena sollevata |
| cheekSquintRight | 0,04 | |
| eyeSquintLeft | 0,08 | Sguardo complice, occhi ben aperti |
| eyeSquintRight | 0,03 | |
| LYRA_Signature_Smile_Corrective | 0 | |

Non ho usato jawOpen, mouthUpperUp, mouthPress, sopracciglia né guance gonfie: la bocca resta chiusa, senza denti visibili e senza labbra serrate.

Ho scartato due tentativi intermedi, D1 e D2, perché la differenza dal provino 1 era quasi invisibile.

## 3. Anteprime

Mosaico **`L8_signature_expressions_smile70_smirk_2026-12-12.jpg`** (copia in `making_of/`).

| Riquadri | Contenuto |
|---|---|
| Riga 1 | A neutra · B Signature Smile 70% · C Smirk del provino 1 · D Smirk più asimmetrico |
| Riga 2 | D di 3/4 dal lato del sorriso · dettagli ingranditi ×2 della bocca: neutra, C e D |

Condizioni uguali per tutte le catture:
- GLB v36;
- camera della scena 9:16 a 13,9 s, quindi stessa posa della testa e stesso sguardo;
- luce V4.1;
- capelli V5.2 con `v1_ok_rifinito`.

Ogni riquadro è un fotogramma congelato con i soli pesi del preset: blink, Human e idle sono neutralizzati solo durante le catture.

Osservazioni tecniche (il giudizio è dell'utente):
- 💡 D alza in modo leggibile l'angolo sinistro di Lyra, mentre l'altro lato resta quasi neutro. La bocca resta chiusa, il naso non si deforma e la guancia non è gonfia.
- 💡 C è più simmetrico e più tenue: con mouthSmileRight a 0,19 sembra più un sorriso accennato che uno smirk.
- 💡 Rispetto alla foto 2, in D l'asimmetria è un po' più marcata. Se risulta eccessiva, la leva principale è mouthSmileLeft (0,85 → 0,7); la fossetta si regola con mouthDimpleLeft.
- ❓ Nella vista 3/4 il volto è un po' decentrato a sinistra e i capelli coprono la parte destra del riquadro; l'angolo del sorriso resta visibile.
- ❓ Lo Smirk non è stato provato in movimento, né in scena né sul Quest. Come da richiesta, non è ancora inserito nelle scene.

## 4. File

- Preset (in `reports/lyra2/expr_presets/`):
  - `LYRA_Signature_Smile_70.json`
  - `LYRA_Signature_Smirk_provino1.json`
  - `LYRA_Signature_Smirk.json`

  Il nome definitivo `LYRA_Signature_Smirk` va a D; resta da confermare.
- Preset invariati: `LYRA_Signature_Smile.json` (100%), `LYRA_Signature_Smile_E.json` e `sorriso__denti_.json`.
- Scena modificata: `web/lyra-slice/public/scene/scena02_r2_sig.json`, che ora usa il preset al 70%.
- Making of: `making_of/2026-12-12_pc_signature_expressions_smile70_smirk.jpg`, con la riga corrispondente in `making_of/INDICE.md`.

## 5. Scelta dell'utente (12/12): lo Smirk della v35, esattamente quello

- **`LYRA_Signature_Smirk`** (versione 2) ha ora **gli stessi pesi del finale del provino 1** (ricetta `asimmetrico: sx`, `k: 0,75`):

  | Morph | Peso |
  |---|---|
  | mouthSmileLeft | 0,5625 |
  | mouthSmileRight | 0,1875 |
  | cheekSquintLeft | 0,30 |
  | cheekSquintRight | 0,09 |
  | mouthDimpleLeft | 0,1875 |
  | LYRA_Signature_Smile_Corrective | 0 |

- ✅ Sulla v36 la forma è **identica alla v35**. Il confronto dei GLB (`V36_C_confronto_glb_v35_v36.json`) dà spostamento della base 0 e delta 0 su tutti i morph comuni; l'unica differenza è il correttivo, che qui vale 0.
- ✅ Nella scena il lettore applica la ricetta direttamente, tramite `faceW` → `asymSmile('l', 0,75)`. Blink, Human e sguardo restano automatismi separati e si aggiungono sopra quando lo Smirk sarà usato in scena.
- La proposta D, più asimmetrica, non è stata scelta ed è conservata come `LYRA_Signature_Smirk_D.json`.
- ❓ Il confronto visivo v35/v36 dal vivo non è stato rifatto: il pannello del browser era chiuso e la scena non avanzava. L'identità tra v35 e v36 è dimostrata dai dati dei GLB.
- Lo Smirk non è ancora inserito in nessuna scena.
