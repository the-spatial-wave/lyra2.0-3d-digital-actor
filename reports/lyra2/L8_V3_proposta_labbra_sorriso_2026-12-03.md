# L8-V3 — Proposta "labbra e sorriso" (Fable, 2026-12-03)

> Base: `blender/realtime/lyra2_REALTIME_v78_sguardo_x128.blend` = V2 approvata (iride ×1,28 ritoccata V ×0,80 / S +0,05, sopracciglia −2 mm, texture V2, 18 chiavi ciglia). Ricetta base dei confronti: `LYRA_V1_C` 1 + `LYRA_V2_sopracciglia_2mm` 1 (chiavi salvate a 0).
> **Questa è una proposta: nessuna chiave labbra salvata, nessuna texture nuova, nessun GLB, nessuna modifica a JS/visemi/lip-sync.** Un'unica prova in memoria (annullata con `revert`): `reports/lyra2/L8_V3_proposta_labbra_prova_2026-12-03.png`. ✅ verificato · 💡 proposto · ❓ non verificato.

## 1. Cosa c'è oggi ✅ (misure sulla mesh, mm; script `docs/scripts/VOLTO_V3_prova_*.py`)
| | valore | nota |
|---|---|---|
| Rima (contatto fra i labbri) al centro | z 1 525,9 | bordo incisale superiore a 1 525,9 → **denti non esposti a riposo** |
| Angoli della bocca (vertici con massimo `mouthSmile`) | x ±20,7 · **−3,1 mm** sotto il centro della rima | larghezza 41,4; V0 misurava −2,6 con un altro criterio |
| Profilo della rima | piatto entro ±0,3 mm fino a ±14 mm, poi scende agli angoli | nessun arco di Cupido "letto" nella rima |
| **Vermiglio** (bordo letto dalla **tonalità** della texture lungo la colonna centrale: pelle hue 18–22°, labbra hue 1–7°) ✅ | superiore **≈ 7,6 mm** (z 1 533 → rima 1 525,6), inferiore **≈ 10,4 mm** (→ 1 515), ±1 mm (passo dei vertici) | = **0,18 / 0,25** della larghezza 41,4: **l'estensione del vermiglio è già quella del riferimento** (face transfer, a occhio: 0,18–0,22 / 0,25–0,30 💡). La classificazione automatica in pixel su render e riferimento **non è affidabile** (soglie di colore) e non è usata |
| Perché le labbra sembrano sottili 💡 | contrasto cromatico basso: vermiglio sat 0,32–0,43 / val 0,70–0,77 contro pelle abbronzata sat 0,35–0,49 / val 0,72–0,75 (stesso valore, hue diversa di ~18°); nessun lucido; labbro superiore quasi piatto (sporgenza max a 1 532, 1 mm sotto il bordo, poi rientra di 6 mm fino alla rima) | → la leva principale è **texture + lucido**, la geometria serve per l'eversione e gli angoli, non per allargare il vermiglio |
| Roughness delle labbra nella texture `head_r` | 0,60 (pelle vicina 0,59) | labbra opache come la pelle |
| Denti (texture `mouth_d`) | sRGB medio (0,76 · 0,67 · 0,61) | beige-grigi; roughness 0,5 |
| Sorriso D / E (ricette P01-1, con C) | denti superiori esposti ≈ **7 / 9 mm** 💡 (proxy: bordo del labbro meno bordo incisale, al netto del valore a riposo; coerente con il render D), inferiori no; angoli +9,3 / +9,7 mm; larghezza 51–52 mm | esposizione già "solo superiori" (§7 P01-1) |
| **Distanza minima labbra–denti** ✅ | riposo 1,95 mm; **D 0,90 · E 0,58 mm**, al vertice 16312 (superficie **interna** del labbro inferiore, x −7,6, dietro la rima) contro gli incisivi inferiori | è il **vincolo limitante** di V3: la superficie interna del labbro non va mossa |
| Visemi `PP` / `FF` | apertura al centro 0,8 / 9,4 mm | riferimento per la verifica della chiusura |

Nota di metodo: la misura "R − (G+B)/2" non separa il vermiglio dalla pelle abbronzata; la **tonalità** sì (salto da ~20° a ~1° fra i vertici 2793 e 2792 in alto, fra 2789 e 2788 in basso). Il file `L8_V3_proposta_labbra_misure_2026-12-03.json` riporta le misure con le note su ciò che è proxy.

## 2. Leve disponibili ✅ (morph DAZ `Head Asymmetry`, solo delta di vertici, a peso 1, L+R)
| morph | effetto misurato | utile per |
|---|---|---|
| `LipUpperThickness` | labbro sup. +0,34 mm di altezza, +0,73 mm in avanti; max 1,65 mm; **muove anche la rima (1,0 mm)** | volume superiore (con la rima mascherata) |
| `LipLowerThickness` | labbro inf. +0,71 mm; max 1,37; rima ferma | volume inferiore |
| `MouthAngle` | alza **tutta** la bocca di 1,1 mm (rima compresa), angoli relativi invariati | ❌ non serve |
| `MouthMidCurve` | arco di Cupido +0,30 mm di profondità, rima +0,19 al centro | arco, a peso basso |

Lezione della prova C2 (DAZ 0,7 / 0,5 / 0,3 + angoli +1,5 mm, rima mascherata): spostamento max 2,3 mm ma bordi del vermiglio **+0,26 / +0,31 mm** (proxy) e arco +0,11: nel mosaico si legge appena. **I morph DAZ da soli non bastano** per il volume; e, visto §1, il volume non è nemmeno la leva principale. La prova ha verificato la pipeline, con questi numeri ✅: delta ai **vertici di contatto** della rima (2870/2871/2791/2790/11848/11839) **≤ 0,014 mm**; distanza fra i due labbri al centro con `PP` (−2,28 mm, compressione), `FF` (6,18), `sil` (0,08), `mouthClose`: **identica** base/C2 (±0,001 mm). Due cose invece sono cambiate e vanno dette: (1) la distanza labbra–denti in D è scesa da **0,90 a 0,77 mm** (E 0,58 → 0,56), perché `LipLowerThickness` muove anche la superficie interna del labbro inferiore (vertice 16312) che la maschera della rima non copriva; (2) il sollevamento degli angoli era centrato sulle estremità della rima rilevata (±19 mm), non sulle commessure vere (4387 / 16252 a ±20,7 mm). Entrambe le cose sono corrette nella proposta.

## 3. Proposta in tre strati 💡

### 3a. Chiave di identità `LYRA_V3_labbra` (sempre attiva, come C)
Costruita sul Basis, additiva, **rima e vertici interni fermi** (maschera 0 entro 2 mm dal contatto, dissolvenza a 4 mm; così `PP`, `FF`, `sil`, `mouthClose`, `mouthPress` restano identici per costruzione), nessun vertice del naso/mento.

| intervento | parametri proposti | bersaglio misurabile |
|---|---|---|
| Eversione superiore (non allargamento) | DAZ `LipUpperThickness` ×0,8 + campo procedurale sul solo vermiglio superiore **esterno** (hue < 8°, y davanti alla rima): spinta in avanti lungo la normale **1,0 mm** (moderata) / **1,5 mm** (marcata), massimo a metà altezza, 0 alla rima e al bordo; bordo del vermiglio alzato di **0,5 / 0,8 mm** soltanto (l'estensione è già giusta) | sporgenza del labbro sup. +1,0 / +1,5 mm; vermiglio sup. 0,18 → 0,19–0,20 |
| Volume inferiore | DAZ `LipLowerThickness` ×0,8 **senza la componente interna** (maschera: solo vertici davanti alla rima) + spinta in avanti **0,8 / 1,2 mm** al centro | distanza labbra–denti **invariata per costruzione** (la superficie interna, incluso 16312, non si muove) |
| Arco di Cupido | `MouthMidCurve` ×0,5 + due picchi procedurali **+0,6 mm** a |x| 4–8 mm sul bordo superiore (gaussiana σ 2,5 mm) | profondità dell'arco 0,4 → **≈ 1,0 mm** |
| Angoli a riposo | sollevamento gaussiano r 6 mm centrato sulle **commessure vere** (vertici 4387 / 16252): **+1,5 mm** (gli angoli passano da −3,1 a ≈ −1,6; la ricetta `riposo` aggiunge già +1,1 → ≈ −0,5, cioè orizzontali) | evita il sorrisetto permanente: non superare +2 mm in geometria |
| Morbidezza | nessun bordo netto: tutti i campi con smoothstep; controllo del delta fra vertici adiacenti < 1 mm | |

Due intensità da confrontare (moderata / marcata), come in V1.

### 3b. Correttivo del sorriso `LYRA_V3_sorriso_angoli` (opzionale, solo nelle ricette)
P01-1 §7.4 ha misurato la curvatura degli angoli al ~60 % del video anche con `mouthSmile` 1. Chiave aggiuntiva: angoli **+2,0 mm** in alto (gaussiana r 8 mm sulle commessure 4387 / 16252), labbro superiore laterale che segue al 50 %; componente "indietro" **0–0,5 mm**, da fissare solo dopo aver misurato la distanza dai canini con D (vincolo: ≥ 1,0 mm agli angoli, e il minimo centrale 0,58 mm di E non deve scendere). Usata **solo** dentro D/E con peso 0,6–1,0. ✅ Pagina di prova: i morph sono scritti **per nome** dal dizionario del GLB (`test-v33.jsx` r. 642) e le ricette passano i nomi senza suffisso Left/Right tramite il secondo argomento di `sym()` (come `jawOpen`); viewer ufficiale `App.jsx` r. 127: stessa scrittura per nome → una chiave non nominata resta a 0 in entrambi. Nessun file JS va toccato per la prova in Blender.

### 3c. Ricette D/E ritoccate sopra la chiave (solo pesi, nessun file JS modificato ora)
- Con il labbro superiore più alto l'esposizione dei denti scende: tenere **7 mm in D e 9 mm in E** regolando `mouthUpperUp` (**D 0,55 · E 0,70**, da misurare con la chiave attiva), `jawOpen` invariato (0,05 / 0,08).
- `mouthDimple` 0,25, `mouthPress` 0 in D (lo 0,1 di E resta), `cheekSquint` 0,75, `eyeBlink` 0,15, `noseSneer` 0,15 invariati (approvati il 03/12).
- "Più luminoso": `riposo` invariato (eyeBlink 0,12 · smile 0,15 · cheekSquint 0,10).

### 3d. Materiali (copie, nessuna geometria) — la parte "luminosa" e, per §1, la leva principale
- `head_d_v3.jpg` (copia da `head_d_v2.jpg`, che a sua volta deriva dall'originale cuoio): **vermiglio più saturo e un filo più scuro** nella zona hue < 8° attorno alla bocca (S +0,10, V ×0,92, rosa-corallo verso (0,78·0,45·0,45) al 30 %), bordo sfumato 3 px lungo il confine di tonalità (non lungo i vertici: nessuna griglia); contorno della rima leggermente più scuro (+10 %) per leggere la "U". Reversibile, compatibile con tutti i visemi.
- `head_r_v3.jpg` (copia da `textures_v11_L3b/head_r.jpg`, **non** da file già ricodificati): roughness del vermiglio **0,60 → 0,32** con bordo sfumato 4 px (lucido naturale, non gloss da trucco); facoltativo: leggera schiaritura del centro del labbro inferiore nella diffuse (+6 %).
- `mouth_d_v3.jpg`: denti **+12 % di luminosità, −35 % di saturazione** (da (0,76·0,67·0,61) a ≈ (0,85·0,80·0,77)); gengive e lingua invariate. Roughness dei denti 0,5 → 0,35 (`mouth_r_v3.jpg`).
- Materiali con la stessa struttura di oggi (Principled + immagini) → glTF come prima.

## 4. Verifiche previste nell'implementazione (una sola passata, mosaico unico ~12 render)
- Rima: delta 0 ai vertici di contatto; `PP`, `FF`, `sil`, `mouthClose`: apertura al centro invariata (± 0,1 mm); `aa`/`O`/`U` e `jawOpen 0,7`: distanza minima labbra–denti ≥ oggi; nessuna compenetrazione con i denti.
- Mosaico: riposo · ricetta riposo · D · E · jawOpen 0,7 · `PP` · `O`, base vs moderata vs marcata, bocca da 0,42 m e volto intero; riferimento face transfer accanto.
- **Soglia labbra–denti**: minimo in E ≥ **0,58 mm** (= oggi) e in D ≥ 0,90 per entrambe le intensità; superficie interna del labbro a 0 mm per costruzione; agli angoli ≥ 1,0 mm con il correttivo.
- Mesh degli occhi/ciglia/sopracciglia: 0 mm; capelli: 0 mm (come per C).
- Hash ricontrollati dopo il salvataggio di v78 ✅: v75 `0dff87e8ca564bff`, MASTER v11 `b4568383a79db97c`, v76 `f5e57d83d9b27e6b`, v77 `b38b74218db8e282` (tutti invariati). v78 non si riscrive: la chiave va in **v79**.

## 5. Decisioni che servono da te
1. Intensità dell'eversione: **moderata** (+1,0 mm in avanti, bordo +0,5) o **marcata** (+1,5 / +0,8), oppure entrambe nel mosaico. Visto §1, la differenza maggiore la farà il punto 4 (texture): ti propongo di includerlo comunque nel mosaico, con e senza.
2. Angoli a riposo: geometria **+1,5 mm** (proposta) o solo ricetta `riposo`.
3. Correttivo del sorriso `LYRA_V3_sorriso_angoli`: sì (nel mosaico con D/E) o no.
4. Materiali: lucido labbra e denti più chiari sì/no (copie, reversibili).

Nota: CLAUDE.md §2 descrive ancora gli occhi "azzurro-grigi (`Iris_13`)": con V2 approvata andrebbe aggiornato a "verde-grigi chiari (texture V2)"; non l'ho toccato.
