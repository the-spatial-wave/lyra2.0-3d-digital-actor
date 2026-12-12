# Capelli Lyra RosaPerla — verifica del lavoro del 19–20/11/2026

> Data verifica: 2026-11-22 · Metodo: lettura delle pagine Notion + analisi dei .blend con **Blender 5.3 in background** (`--factory-startup -b`), processo separato dalla sessione aperta.
> **Nessun file modificato**: SHA-256 di tutti i .blend in `Lyra_Assets` identici prima e dopo l'analisi.
> Legenda: ✅ verificato · 💡 proposta / ipotesi · ❓ non verificato

## Fonti
- Guida: *Lyra — Guida illustrata: capelli DAZ → asset Blender RosaPerla* (Notion, ultima modifica 2026-11-20) ✅ letta per intero
- Appendice: *Appendice — Script Blender per Lyra RosaPerla* (Notion, script A–F) ✅ letta per intero

## File trovati in `C:\Users\utente\Documents\Lyra_Assets\`

| File | Data | Contenuto verificato | Ruolo |
|---|---|---|---|
| `Lyra_Capelli_RosaPerla.blend` (57 MB) | 20/11 09:15 | **1 solo oggetto**: `Lyra_Capelli_RosaPerla` (Hair Curves), marcato come asset, senza parent né Surface ✅ | **Asset finale: candidato MASTER** |
| `Lyra_Capelli_RosaPerla_Scena.blend` | 21/11 05:25 | Lo stesso asset + Camera + 4 luci; capelli spostati (loc −0,426 / 0,071 / −1,15), Cycles ✅ | Scena di verifica (non documentata in Notion) |
| `Lyra_Capelli_BrandyRose_Test.blend` (67 MB) | 20/11 09:17 | Kat for Genesis 9 + armatura, Corpo_Prova_Hair, G9 Base Bra/Panty, Eyebrows Card Style 12, luci di prova; `Lyra_Capelli_Base` (scala 1,066, parent Corpo_Prova_Hair) ✅ | Progetto di lavorazione |
| `Lyra_Capelli_Base.blend` (+ .blend1) | 19/11 | Non analizzato (base intermedia, come da guida). Ne esiste una seconda copia in `Documents\` | Intermedio |
| `prova.lyra,inportata.blend` (181 MB) | 22/11 10:49 | `Dress_18979.Shape`, `Genesis9.Shape.001`, capelli `Real_time_Women_Hairstyles…`, 2 Icosphere ✅ | ⚠️ **Contiene asset di Lyra 1**: non usare per Lyra 2.0 |

## Asset `Lyra_Capelli_RosaPerla` — dati verificati

| Voce | Valore ✅ |
|---|---|
| Tipo | Blender **Hair Curves** (non mesh, non hair cards) |
| Fili (curves) | **39.899** (la guida riporta 39.900) |
| Punti | **5.191.796**, circa 130 per filo |
| Trasformazione | loc 0/0/0, rot 0, scala **0,9999**. È la trasformazione "mondo" dell'export: la scala 1,066 della base era compensata dal parent |
| Ingombro (mondo) | X −0,192 → 0,198 · Y −0,140 → 0,259 · **Z 1,150 → 1,706 m**, cioè posizionato sulla testa di **Kat**, non su Lyra 2.0 |
| Surface / parent | Nessuno: indipendente ✅ |
| Modificatore | `Set Hair Curve Profile` (Geometry Nodes) |
| Materiale | `Lyra_Rosa_PunteBionde`: due Hair BSDF (Transmission e Reflection) pilotate da due rampe identiche |
| Rampe colore | 0,75 → **CE8492** (alpha 1) · 1,00 → **F2D8B9** (alpha 0): le punte sfumano in trasparenza |
| Reflection RoughnessU | **0,27** ✅ (Transmission 1,0) |
| Materiali nel file | `Lyra_Rosa_PunteBionde` (assegnato) + `Hair` (originale di Make Hair) |

Tutto coincide con la guida Notion, a parte la differenza di 1 sul numero di fili.

## Confronto con Lyra 2.0

| Aspetto | Lavoro 19–20/11 | Lyra 2.0 oggi | Conseguenza |
|---|---|---|---|
| Figura | Kat for Genesis 9 (manichino) | Genesis 9 + Base Feminine + `lyra v1` (Face Transfer) | **La testa è diversa**: i capelli vanno riadattati (posizione, scala, attaccatura). 1,066 **non** è riutilizzabile alla cieca |
| Capello DAZ | dForce AK Curly Long Hair, preset **15 Brandy Rose**, GSM 30, Line Tessellation Sides 2 | Lo stesso prodotto è installato (Daz Connect) | Non serve riconvertire |
| Formato | Hair Curves, 39.899 fili | — | OK per **MASTER** (render Cycles) |
| Real-time | Non trattato | Obiettivo Quest 3 / GLB | Servono **hair cards** derivate (L4). Le Hair Curves **non** sono esportabili in GLB |
| Colore | Rosa CE8492 → punte biondo-perla F2D8B9 (approvato) | Foglio turnaround: corallo/pesca | Sostanzialmente coerente; il colore **approvato** è quello dell'asset |
| Rig | Nessuno | Scheletro G9 | Da collegare all'osso `head` (o Surface + Deform Curves on Surface) in L2 |

## Valutazione 💡

1. **Tenere `Lyra_Capelli_RosaPerla.blend` come asset capelli MASTER**, senza modificarlo. Si inserisce con **Append** (già impostato) nel file MASTER di Lyra 2.0.
2. **Non ripetere** l'import DAZ dei capelli né Make Hair. In DAZ il capello può restare solo come **riferimento visivo** per L1 (preset 15 Brandy Rose). All'export verso Blender (L2) va **nascosto o escluso**, per evitare il reimport pesante (rischio crash con 8 GB di RAM).
3. **In L2**: adattare l'asset alla testa di Lyra 2.0 (posizione, scala, eventuali correzioni dell'attaccatura) e collegarlo all'osso della testa; poi test di pose.
4. **In L4 (REALTIME)**: generare **hair cards** dalle curve (raggruppando le ciocche in qualche centinaio di card), con texture colore e alpha cotte dal look RosaPerla. Budget e metodo da definire. ❓ Non ancora sperimentato.
5. Ambiente: valgono le lezioni della guida (OpenGL; Cycles GPU CUDA con 64 campioni e denoising; niente Material Preview/EEVEE su questi capelli; GTX 1650 Max-Q, 8 GB di RAM).

## Da decidere con l'utente
- Conferma: asset `Lyra_Capelli_RosaPerla` = capelli MASTER ufficiali di Lyra 2.0.
- In DAZ (L1): caricare AK Curly con preset **15 Brandy Rose** solo come riferimento visivo, oppure lavorare sul volto senza capelli.
- Cosa fare di `prova.lyra,inportata.blend` (asset Lyra 1): lasciarlo così, archiviarlo o ignorarlo. Nessuna azione senza conferma.
