# L8-V4 — Skin, lips & realism: proposta e prova unica (Fable, 2026-12-03)

> Richiesta: incarnato caldo e dorato, pelle con variazioni naturali, microtexture delicata, zigomi valorizzati dai materiali, continuità viso–collo–corpo, labbra secondo i criteri V3 §7, riflessi differenziati per zona. Solo mappe diffuse/normal/roughness, copie in `textures_v14_V4`, niente ombre o riflessi cotti, materiali glTF. Nessuna modifica a geometria, rig, morph, visemi, capelli, viewer; nessun GLB. ✅ verificato · 💡 proposto · ❓ non verificato.

## 1. File ✅
- **`blender/realtime/lyra2_REALTIME_v80_pelle.blend`** (hash `89bc49c4086a0f42`), copia di v79 con: materiali `Head`, `Body`, `Arms`, `Legs`, `Fingernails`, `Toenails` che puntano alle nuove mappe in **`exports/glb/textures_v14_V4/`** (`head_d_v4`, `head_r_v4`, `body_d/r_v4`, `arms_d/r_v4`, `legs_d/r_v4`, `fingernails_d_v4`: stesse risoluzioni e stesso numero di texture di prima); normal map della testa **invariata nei pixel**, Strength 1,00 → **1,15** (esportato in glTF come `normalTexture.scale`); tutte le chiavi a 0. Mouth Cavity, Teeth/Mouth (v3), occhi, ciglia, sopracciglia, capelli: non toccati.
- **Correzione ereditata da v79**: nel file v79 su disco `head_r_v3.jpg` e `mouth_r_v3.jpg` erano ancora taggate sRGB (il tag Non-Color era stato impostato dopo il salvataggio). In v80 le mappe di roughness sono tutte **Non-Color**, verificato dopo `revert`. v79 non è stato riaperto in scrittura (approvato); il report V3 è stato corretto.
- Mosaico unico: **`reports/lyra2/L8_V4_pelle_labbra_confronto_2026-12-03.png`** (riferimento AI · stato v79 · proposta V4; frontale e tre quarti; riposo e sorriso D + correttivo 0,65). Camera (`V1_cam_front`, `V1_cam_34`), luci (`Lyra_Key/Fill/Rim`), esposizione −0,6, AgX, 24 campioni: **identici** fra le due colonne 3D, renderizzate nella stessa sessione cambiando solo le immagini. Ricetta: C 1 · sopracciglia −2 mm · iride V2 · `LYRA_V3_labbra` 1 · correttivo 0,65 in D.
- Misure: `L8_V4_pelle_labbra_misure_2026-12-03.json`. Script: `docs/scripts/VOLTO_V4_*.py`.
- `Lyra_Decollete` è l'oggetto delle **scarpe** (z −0,09…0,07): escluso. La pelle di collo e scollatura sta già nelle mappe Head (z 1,39–1,69) e Body.

## 2. Diagnosi (dati già disponibili + un solo campionamento) ✅
- I materiali REALTIME sono Principled puri: immagine → Base Color, Roughness, Normal (Strength 1); niente SSS, coat, sheen, nodi di tinta (il moltiplicatore `LYRA_Pelle_Tono` del MASTER è già cotto nelle mappe v11).
- **La texture non è pallida**: mediana della diffuse testa H 21° · S 0,35 · V 0,70–0,78 (sRGB), vicina ai mezzitoni del riferimento (guance H 19–20° · S 0,44–0,46 · V 0,63–0,77). È il **render** che la legge pallida: nei render V1–V3 la pelle esce H 18–19° · **S 0,10–0,13** · V 0,84–0,86, deviazione locale 0,04–0,05, contro S 0,34–0,46 e deviazione 0,14 del riferimento. Luce frontale morbida + ambiente HDRI bianco + esposizione −0,6 + AgX desaturano e appiattiscono. 💡 Il grosso della distanza è **illuminazione e tone mapping**, non albedo: spingere la texture fino a pareggiare il riferimento sotto questa luce la renderebbe sovra-abbronzata in Three.js e sul Quest. Per questo la prova V4 è **moderata e limitata**; la luce è un passo separato (tuo).
- Roughness testa: mediana 0,72 (pelle quasi opaca ovunque, nessuna differenza fra zone): da qui l'effetto "porcellana/plastica" uniforme.

## 3. Prova V4 (una sola, reversibile) ✅
**Trasformazione globale identica su tutte le mappe pelle** (testa, corpo, braccia, gambe, unghie): S +0,06 pesato sulla luminanza (trucco, narici e zone scure non cambiano), V ×0,95; tonalità invariata (già 20–22°). Mediane dopo: testa S 0,41 V 0,71 · corpo S 0,43 V 0,70 · braccia S 0,42 · gambe S 0,41.
**Zone sul volto (solo croma e roughness, simmetriche in |x|, nessun valore scurito, zero sotto z 1,47):**
- zigomi: gaussiana 3D centrata a |x| 40 mm · z 1,556 (σ 16 mm): S +0,05, tonalità −3° (più rosa); roughness ×0,91 → 0,55 medio;
- T-zone (fronte centrale, dorso del naso): roughness ×0,81 → 0,52 medio (sheen naturale); resto della testa ×0,93 → mediana 0,65; corpo/braccia/gambe ×0,93 per continuità.
**Labbra (criteri V3 §7):** maschera **rasterizzata dai 170 poligoni del vermiglio** della mesh (201 vertici, 20.616 px a > 0,5), bordo sfumato ≈ 6–8 px; tonalità +7° (3–5° → 10–11°, rosa-corallo caldo), S +0,14, V ×0,88, 30 % verso corallo (0,80 · 0,43 · 0,38); labbro superiore e inferiore equalizzati al 50 % (V 0,51 / 0,59 prima); roughness **0,28** → 0,29 medio nella maschera (idratate, non bagnate).
**Normal:** pixel invariati (nessuna sorgente di pori per questa mappa; aggiungere rumore senza render dedicati non è verificabile), Strength 1,15 per leggere di più la microtexture esistente.
**Continuità ✅:** differenza di colore testa−corpo alla cucitura (z 1,39–1,43; 277 / 149 vertici) prima (0,008 · 0,021 · 0,035) → dopo (0,008 · 0,019 · 0,033): invariata; peso delle zone alla cucitura 0,000.

## 4. Risultato misurato nei render (frontale, riposo; H · S · V) ✅
| zona | riferimento AI | v79 | **V4** |
|---|---|---|---|
| fronte | 20° · 0.35 · 0.90 | 18° · 0.10 · 0.86 | 18° · 0.13 · 0.85 |
| guancia_sx | 19° · 0.46 · 0.63 | 19° · 0.13 · 0.86 | 17° · 0.17 · 0.85 |
| guancia_dx | 20° · 0.44 · 0.77 | 19° · 0.13 · 0.83 | 17° · 0.18 · 0.83 |
| zigomo | 18° · 0.34 · 0.94 | 19° · 0.10 · 0.85 | 17° · 0.15 · 0.84 |
| mento | 20° · 0.41 · 0.67 | 20° · 0.11 · 0.85 | 19° · 0.14 · 0.85 |
| collo | 22° · 0.42 · 0.72 | 21° · 0.20 · 0.76 | 21° · 0.26 · 0.75 |
| labbro_inf | 15° · 0.50 · 0.58 | 4° · 0.19 · 0.84 | 10° · 0.28 · 0.82 |
| labbro_sup | — | 5° · 0.40 · 0.71 | 11° · 0.50 · 0.72 |

Lettura: V4 alza la saturazione resa del 30–45 % (guance 0,13 → 0,17–0,18, zigomo 0,10 → 0,15) con valore quasi invariato e più variazione locale (deviazione 0,05 → 0,065–0,07); labbra da 4° a 10–11° con S +0,08/+0,10. Resta però a metà strada dal riferimento (S 0,34–0,46), per la ragione del §2.

## 5. Lettura artistica 💡
- Nel mosaico V4 è più calda, meno "porcellana", con zigomi e T-zone che prendono luce in modo diverso dal resto; labbra più vive e omogenee fra superiore e inferiore. La differenza è **sottile per scelta**: i materiali ora sono coerenti con il riferimento in albedo; il salto visivo grande lo fa la luce.
- Se vuoi che la prova si legga di più restando nei materiali, le leve sicure sono: S +0,10 invece di +0,06 (ancora sotto il riferimento), V ×0,92, roughness T-zone 0,48. Oltre, si falsa il Quest.
- Ciò che non si può ottenere dalle texture: il contrasto chiaroscurale del riferimento (key laterale, ambiente scuro) e il sottopelle (SSS non esportabile in glTF).

## 6. Limiti
- Un'unica prova, 8 render a 24 campioni; nessun render di dettaglio.
- JPEG q95 come le mappe originali; nessuna nuova texture, nessun cambio di risoluzione.
- Hash a fine lavoro: v75 `0dff87e8ca564bff`, MASTER v11 `b4568383a79db97c` (invariati), v79 `a884568f1a8e6921` (invariato da V3).

## 7. Decisioni che servono da te
1. V4 così com'è (base sperimentale) · più spinta (S +0,10, V ×0,92) · scartata.
2. Passo luce/tone mapping separato per i confronti (💡 key più laterale e ambiente più scuro) sì/no: non cambia i materiali, serve solo a giudicarli.
3. Labbra V4: approvate oppure correzioni (tonalità, lucido 0,25).
