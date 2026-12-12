# Proposta tecnica — GLB v34 sperimentale + luce V4.1 nel viewer (2026-12-04)

Stato: **proposta, in attesa di approvazione.** Niente export, nessuna modifica al viewer, nessuna promozione di v75, MASTER v11 o GLB v32/v33.

## 1. Obiettivo
`lyra2_quest3_v34_L8_volto.glb` = **v33 + scelte artistiche V1–V4**, da usare **solo nella pagina di prova** (`test-v33.html`). Deve mantenere:
- le 181 ossa e la posa con il tacco;
- tutte le chiavi ARKit-52 e i 15 visemi;
- i nomi dei morph;
- materiali e capelli a card;
- le funzioni L7/L7.5/L8 già provate (voce, bocca Mista, blink, volto su comando, pose R22/B3_a, idle).

## 2. Sorgente e procedura (💡)
1. Sorgente: `lyra2_REALTIME_v81_luce.blend` (✅ verificato identico a v80 tranne la luce). Le luci non finiscono nel GLB, perché l'export seleziona solo rig e mesh.
2. Si lavora su una **copia di export** `lyra2_REALTIME_v82_export_v34.blend`. v81 resta intatto.
3. **Cottura delle chiavi d'identità nella Basis**, necessaria perché il viewer azzera ogni fotogramma i morph che non conosce:
   - `LYRA_V1_C` a 1, `LYRA_V2_sopracciglia_2mm` a 1, `LYRA_V3_labbra` a 1, con le relative follower su ciglia, sopracciglia e card dei capelli;
   - il delta va sommato alla Basis **e a tutte le altre chiavi**: in Blender le chiavi sono coordinate assolute, quindi se si somma solo alla Basis i delta ARKit e dei visemi resterebbero sbagliati;
   - controllo: per ogni chiave ARKit/visema, delta(v34) = delta(v33) entro 1e-5.
4. Le chiavi superate (`LYRA_V1_A/B`, `LYRA_V2_sopracciglia_1mm`) vengono **escluse solo dalla copia di export**; in v81 restano.
5. `LYRA_V3_sorriso_angoli` resta un **morph separato con lo stesso nome**: le ricette D/E lo potranno pilotare a 0,65 quando la pagina di prova sarà aggiornata (passo viewer separato). Finché non c'è l'aggiornamento, resta a 0: si vede il sorriso D/E senza correttivo, senza nessun danno.
6. Export con `docs/scripts/SLICE_D_export_glb.py`: `SLICE_IN=v82`, `SLICE_POSE=1`, `SLICE_ALL_BONES=1`, ≤ 4 influenze, stesse opzioni di v33 (non compresso). Lacrima esclusa come in v33.
7. Materiali da verificare all'export:
   - texture V2 (occhi ×1,28 ritoccati, sopracciglia, ciglia) e V4 (`textures_v14_V4/`);
   - roughness in **Non-Color**;
   - normal strength 1,15, da verificare come `normalTexture.scale` nel GLB.

## 3. Validazione (criteri di uscita)
- glTF Validator: 0 errori.
- Reimport in Blender: 181 ossa; lista dei morph = quella di v33 più `LYRA_V3_sorriso_angoli`; nessun morph `LYRA_V1/V2/V3_labbra` residuo.
- Nella pagina di prova, A/B v33↔v34: blink, visemi con Sara, sorrisi D/E, pose, idle. Controllo della compenetrazione labbra/denti nei visemi `aa`, `O`, `U` (V3 è stata misurata solo in pose statiche).
- Sul Quest 3: FPS, memoria e tempo di caricamento rispetto a v33.

## 4. Peso e prestazioni (💡)
- v33 pesa 7,5 MB. Le mappe V4 aggiungono soprattutto `head_r_v4.jpg` (2,6 MB: è il punto da controllare).
  - Stima per v34: circa **9–10 MB**.
  - VRAM: aumento modesto se le risoluzioni restano quelle di v33.
- Nessun triangolo, osso o draw call in più. Le chiavi cotte riducono di 3 il numero dei morph rispetto a v81.
- Opzionale, da non fare ora: ridurre `head_r` a 1K (la roughness tollera la risoluzione bassa). KTX2/meshopt restano da fare in L5.

## 5. Luce V4.1 nel viewer (proposta, solo pagina di prova, con un interruttore A/B)
Three r0.187 ha `AgXToneMapping` (✅ in `package.json`), ma non ha il look *Medium High Contrast*: la resa va tarata a vista.

| Elemento | v33 oggi | Proposta "V4.1" |
|---|---|---|
| Tone mapping | ACES (predefinito R3F), esposizione 1 | AgX + leggera curva di contrasto, **oppure** ACES con esposizione ~0,8 (le due a confronto) |
| Key | direzionale 2,2, quasi frontale dall'alto | direzionale calda (#ffeedd), **~45° laterale, elevazione ~30°**, ~2,0 |
| Fill | 0,8 fredda | ~0,65 neutra dal lato opposto e bassa (rapporto ~3:1) |
| Rim | nessuna | direzionale 0,5–0,8 da dietro, per staccare i capelli |
| Ambiente | ambient 0,5 piatto | ambient ~0,15 + **environment map** tenue (`RoomEnvironment` via PMREM, oppure `forest.exr` ridotto a 256 px) con `environmentIntensity` ~0,3 |
| Ombre | nessuna | nessuna (prestazioni) |

**Leggibilità degli occhi** (il punto debole emerso in V4.1):
- una **luce "eye" frontale molto debole** (direzionale ~0,3 dalla camera) **oppure** `envMapIntensity` più alto solo sul materiale degli occhi (riflesso dell'environment). La seconda non costa luci in più;
- un catchlight fisso a basso costo, per esempio un piccolo riflesso nell'environment map. Da provare in un secondo tempo, solo se serve.

**Costo sul Quest 3**:
- 3–4 luci direzionali senza ombre e un environment PMREM calcolato una volta sono economici;
- un tone mapping diverso non costa nulla;
- da evitare: ombre dinamiche, SSS/transmission (non esportabile), luci puntiformi.
- Da misurare sul visore: FPS con A/B luce.

**In VR** la luce è legata alla scena, non alla testa dell'utente: con la key laterale, Lyra vista di fianco cambia aspetto. 💡 Una soluzione è far ruotare il gruppo di luci con Lyra (`key` legata al suo orientamento), così la resa resta coerente da ogni punto di vista.

## 6. Ordine proposto e approvazioni
1. **v34**: copia v82 → cottura → export → validazione (punti 2–3). Il viewer non si tocca.
2. **Pagina di prova**: interruttore v33/v34 + interruttore luce v33/V4.1 + `LYRA_V3_sorriso_angoli` 0,65 nelle ricette D/E. Passo separato, da approvare.
3. **Quest 3**: misure e giudizio a occhio. Solo dopo si valuta la promozione.

Rischi principali:
- (a) Cottura delle chiavi fatta male → espressioni deformate. Mitigazione: controllo numerico dei delta.
- (b) La resa AgX di Three.js non uguale a Blender → taratura a vista.
- (c) Peso del GLB → eventuale riduzione di `head_r`.
