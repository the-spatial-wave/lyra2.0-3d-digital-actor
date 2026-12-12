# L8 · LYRA Signature Smile — diagnosi e preset (12/12/2026)

> Solo diagnosi e preset. Nessuna modifica a geometria, Blender, GLB, v35 o scene approvate.
> ✅ verificato · 💡 proposto · ❓ non verificato

## 1. Interferenza dei layer nella cattura ✅
- Le catture della scena sono state lette dopo la composizione dei layer, quattro campioni per le varianti A e D. I pesi dei 66 morph del volto coincidono **esattamente** con il preset: nessun contributo di blink, Human Realism o idle facciale a quel fotogramma.
- Gli occhi quasi chiusi della D nel **primo** mosaico ABCD erano un **battito di ciglia automatico** caduto durante la cattura. Il mosaico ABCD corretto è già stato rifatto senza blink.
- Confronto finale «puro»: tutte le varianti sono rese nello **stesso fotogramma congelato**, quindi con stessa posa della testa, sguardo, camera, distanza e luce V4.1. I morph di volto, ciglia, sopracciglia e bocca sono impostati direttamente ai valori del preset, tutti gli altri a 0, per cui ogni layer automatico è neutralizzato.

## 2. Preset E ✅
`reports/lyra2/expr_presets/LYRA_Signature_Smile_E.json` (modello v35). I pesi sono quelli indicati dall'utente; quelli a zero sono elencati a parte. `sorriso__denti_` è intatto.

## 3. Come si deformano i morph (GLB v35, peso 1) ✅ misurato · regioni 💡 approssimate
Spostamento medio in mm, scritto come [verso l'esterno, verso l'alto, in avanti]. Un valore «avanti» negativo significa che la zona rientra.

| Morph | Zigomo (malare) | Accanto al naso (nasolabiale) | Angolo bocca | Lettura |
|---|---|---|---|---|
| cheekSquint | 0,1 / **2,0** / 0,4 | 0,3 / 0,8 / −0,2 | 0,2 / 0,6 / −0,1 | solleva lo zigomo di 2 mm ma **non porta volume in avanti** |
| cheekPuff | 0 / 0,2 / 0,2 | −0,2 / 0,3 / 1,9 | −1,3 / 0 / **7,3** | gonfia la guancia **bassa**, vicino alla bocca, a palloncino: zona sbagliata |
| mouthSmile | 0,2 / 0,9 / 0,2 | 1,1 / 1,2 / **−1,8** | 4,5 / 5,4 / **−6,1** | tira l'angolo in alto e indietro; la zona del solco **rientra** invece di gonfiarsi sopra la piega |
| mouthDimple | 0 / 0,1 / 0,1 | 0,5 / 0,2 / −0,5 | 2,9 / 2,1 / −5,6 | spinge l'angolo indietro (fossetta) |
| mouthUpperUp | 0 / 0,2 / 0 | 0,5 / 1,7 / −0,3 | 0,4 / 3,6 / −0,7 | solleva il labbro superiore (denti superiori) |

Dati completi: `L8_signature_smile_deformazione_morph_v35_2026-12-12.json`.

**Diagnosi**:
- Nessun morph della v35 spinge il **volume malare in avanti e in alto**: è quello che crea la guancia «a mela» e, per contrasto, il solco nasolabiale.
- Aumentare cheekSquint alza lo zigomo, ma lo lascia piatto e comprime la palpebra.
- cheekPuff agisce troppo in basso.

Il limite è nei **morph esportati**, non nella luce.
- ❓ La densità della mesh base nel solco non è stata misurata.
- ❓ Le normal map non sono state analizzate.

## 4. Morph Genesis 9 già disponibili ✅ (nomi letti in sola lettura)
- **REALTIME v83**: nessun morph FACS in più rispetto al GLB (67 shape key, solo ARKit, visemi e LYRA). Il correttivo `LYRA_V3_sorriso_angoli` esiste solo in v79–v82.
- **MASTER v11** (275 shape key, stesso numero di vertici, 25.182):

| Obiettivo | Morph candidato |
|---|---|
| volume malare | `facs_bs_CheekInflate` L/R, `FACSDetails_facs_bs_CheekSquint…_HD2` L/R |
| piega nasolabiale | `facs_bs_NasalCreaseFlex` L/R, `facs_bs_MouthCornerTightnessUpper` L/R |
| angoli della bocca in alto | `facs_bs_MouthCornerMoveUp-Down` L/R, `facs_bs_MouthSmileWiden` L/R |
| compressione della guancia | `facs_bs_CheekSquint` + `FACSDetails…HD2` |
| denti superiori | `mouthUpperUp`, già nel GLB |

❓ L'effetto visivo reale di questi morph su Lyra non è ancora stato visto.

## 5. Confronto finale ✅
`L8_SCENA02_r2_sorriso_A_D_E_2026-12-12.jpg`: riferimento · A · D (blink neutralizzato) · E.

## 6. Proposta `LYRA_Signature_Smile_Corrective` 💡 (da approvare)
Un solo morph correttivo, a 0 a riposo, che sale insieme al sorriso: per esempio guidato da `mouthSmile` nel lettore, senza driver nel GLB.
- **S1**, senza salvare nulla: anteprime in Blender dei morph del MASTER (§4), da soli e combinati, con una luce simile alla V4.1. Verifica dell'ordine dei vertici tra MASTER e v83.
- **S2**: copia nuova v84 con il solo correttivo, poi GLB v36 sperimentale (validator e confronto con la v35).
  - Compatibile con lip-sync e realtime: è un morph additivo; i visemi non lo toccano.
  - Costo sul Quest: circa 0,55 ms GPU quando è attivo, 0 a riposo.
- Riapre il punto «morph compositi», sospeso il 04/12.

---

## 7. S1 — anteprime in Blender (12/12, approvato dall'utente) ✅
- Script: `docs/scripts/S1_A_delta_master.py`, che legge il MASTER v11 in sola lettura, e `docs/scripts/S1_B_anteprime_v83.py`.
  - S1_B apre la v83 e aggiunge i morph **solo in memoria**. Base dei render: preset E, Cycles GPU, capelli nascosti, luce di prova (non la V4.1).
  - **Nessun file salvato.** L'hash della v83 è identico prima e dopo (`85a27ef9…`).
- ✅ Ordine dei vertici MASTER = v83: distanza mediana 0,0002 mm. Le differenze massime (16 mm) sono le modifiche d'identità, cioè fronte e volto v78; i delta sono trasferibili.
- Mosaici:
  - `L8_S1_signature_smile_anteprime_2026-12-12.jpg`: ogni morph da solo e i tre insieme, frontale e 3/4;
  - `L8_S1_signature_smile_guancia_alta_2026-12-12.jpg`: CheekInflate limitato alla guancia alta.

| Morph (MASTER) | Effetto visto |
|---|---|
| `MouthCornerMoveUp-Down` (+1 = su) | **il più utile**: angoli chiaramente più alti, sorriso più aperto |
| `NasalCreaseFlex` | leggero: piega accanto alla narice, inizio del solco |
| `CheekInflate` intero | gonfia la guancia **bassa**: di 3/4 al 100% fa il «palloncino» vicino alla bocca e allarga la mandibola ❌ |
| `CheekInflate` limitato alla guancia alta 💡 | maschera morbida: 0 sotto 30 mm dalla punta del naso, 1 sopra 10 mm. Rotondità sotto lo zigomo **senza** gonfiare la mandibola ✅ |

**Candidato per il correttivo** 💡: `MouthCornerUp` + `NasalCreaseFlex` + `CheekInflate` limitato alla guancia alta.
- 100%: carattere più marcato.
- 85% / 70%: più sobrio.
- Il solco nasolabiale resta morbido: alla densità della mesh base una piega netta richiede una wrinkle map o una rifinitura scolpita a mano.
- Nella vista 3/4, l'iride chiara dell'occhio lontano e la calotta rosata sono artefatti del render di prova (shader dell'occhio in Blender, scalpo senza capelli). Non riguardano il GLB.

**Prossimo passo S2** (da approvare): copia v84 da v83 con un solo morph `LYRA_Signature_Smile_Corrective` (la combinazione scelta), poi GLB v36 sperimentale con validator, confronto con la v35, prova nella scena e sul Quest. La v35 e i preset restano intatti.

**Capelli frammentati** (osservazione dell'utente del 12/12): annotata, da trattare a parte. Riguarda i bordi alpha delle hair card, non il sorriso.
