# L8-V2 — Proposta "sguardo": somiglianza con la Lyra AI (Fable, 2026-12-03)

> Base: variante **C** approvata come base anatomica sperimentale (non definitiva), chiave `LYRA_V1_C` in `blender/realtime/lyra2_REALTIME_v76_volto_wip.blend`. A e B conservate, Basis intatto.
> Questa è una **proposta**: nulla è stato salvato. Le prove sotto sono state fatte **in memoria** nel file v76 e annullate con `revert` (file su disco invariato, ultima scrittura = salvataggio di C). Nessun GLB, nessuna modifica a MASTER v11 / REALTIME v75 / v32 / v33 / viewer / `textures_v11_L3b` / `textures_capelli`.
> ✅ verificato · 💡 proposto · ❓ non verificato.

## 1. Cosa c'è oggi (letto dal file v76) ✅
- **Occhi**: 1 mesh (2.120 vertici, raggio del bulbo 12,6 mm), materiale `Eye Left` = Principled + **una sola texture cotta** `eyes_d.jpg` 1024² (iride + sclera + limbo insieme, un occhio per metà), più il guscio `EyeMoisture` (bianco, roughness 0). Nessun nodo di colore: **il colore e la dimensione dell'iride stanno nella texture**. Iride nella texture: raggio 89 px (limbo compreso), colore medio sRGB (0,36 · 0,39 · 0,46) = azzurro chiaro.
- **Apertura palpebrale** (dal mesh, occhio sinistro): altezza al centro **9,4 mm**, larghezza **27,0 mm**.
- **Sopracciglia**: card (9.000 vertici), `eyebrows_d.png` 1024² con alpha, 42 shape key già presenti (seguono browDown/Up, blink, squint…).
- **Ciglia**: card (2.028 vertici), `eyelashes_d.png`, **solo 9 chiavi** (blink, lookUp/Down, wide): mancano quelle che muovono la pelle alle radici.
- **Contorno occhi**: l'eyeliner con la "virgola" esterna e l'ombra sulla palpebra sono **dipinti nella texture del volto** `head_d_cuoio.jpg` (2048²), non nelle ciglia.
- Riferimenti: face transfer (iride campionata: HSV **41–45° · S 0,10–0,13 · V 0,33–0,37** = grigio caldo, chiaro-medio); turnaround sheet close-up (grigio-verde); video 3 (molto più scuro per la gradazione del video: H 43–69°, V 0,19–0,25 — da **non** usare come valore assoluto).
- Iris DAZ `Iris_09` (scelta precedente, grigio-verde): ❓ nessun file "iris" trovato nelle texture G9 di base; le iridi G9 sono mappe complete dell'occhio generate da DAZ. Alternativa alla ritintura: ri-esportare da DAZ la mappa occhi con `Iris_09` (passo manuale tuo) e rifare la bake 1024.

## 2. Prove fatte in memoria ✅ → `reports/lyra2/L8_V2_proposta_sguardo_prove_materiali_2026-12-03.png`
Righe: riferimento · stato attuale (C) · prova materiali · prova materiali + eyeBlink 0,12. Camera 100 mm a 0,42 m, luce e esposizione dei confronti V1.
- Iride ×1,25 nella texture (rimappatura radiale attorno a ciascun centro, sclera compressa fra 111 e 150 px), virata H 118° · S 0,14–0,32 · V ×0,42, anello interno caldo, limbo scuro 14 px, sclera leggermente calda.
- Contorno: linea ciglia superiore, ombra morbida sulla palpebra mobile, margine inferiore, dipinti in UV sulla copia della texture del volto usando come guide i loop palpebrali del mesh.
- Sopracciglia e ciglia: moltiplicatore di colore (0,20 · 0,14 · 0,11) e guadagno alpha ×1,6–2,0 (nodi di prova).
- Controlli: iride ingrandita **non esce dalla cornea** nel tre quarti né con `eyeLookOut`/`eyeLookIn` ✅; l'occhio a sinistra nell'immagine è più chiaro in **tutti** i render (anche nello stato attuale) → è la luce chiave laterale + riflesso del guscio umido, non la texture 💡; i nodi delle sopracciglia hanno effetto (verificato: Base Color da MIX, Alpha da MATH) e la **densità** (alpha) cambia più del colore ✅; la misura pixel di iride/fessura dai render non è affidabile (soglie prendono ciglia e trucco) → i rapporti "iride/apertura" restano 💡.
- Limiti della prova: il contorno è un segnaposto (tratteggio dove i loop sono fitti; il margine superiore sta in **due isole UV** del volto: 63 vertici nell'isola centrale, 18 in una strisciolina in alto a UV ≈ (0,70 · 0,89), da trattare separatamente); i nodi Mix/Math sono trucchi da viewport, la loro esportazione glTF è ❓ → il lavoro vero è su **copie delle texture**.

## 3. Proposta, intervento per intervento

| # | Intervento | Parametri proposti 💡 | Vantaggi | Rischi / impatto |
|---|---|---|---|---|
| 1 | **Iride più grande** (texture) | rimappatura radiale **×1,22** (variante A) o **×1,28** (B) attorno ai centri (255,253) e (768,254); limbo 12–14 px; pupilla invariata (raggio 24 px) | zero geometria, zero costo runtime, identica in Blender e GLB; riduce da sola la sclera visibile | ×1,3+ rende lo sguardo "da bambola"; sclera compressa fra iride e bordo (veins più fitte): invisibile a distanza normale |
| 2 | **Colore verde-grigio** (texture) | H **75–110°**, S **0,12–0,20**, V **0,36–0,42** (chiaro, come il face transfer; non il video 3); anello interno caldo (0,46 · 0,36 · 0,20) nei primi 25 px attorno alla pupilla al 45 %; sclera (0,97 · 0,94 · 0,92) | coerente col riferimento principale; ridà profondità all'occhio | inverte la scelta `Iris_13` del 23/11 in CLAUDE.md §2: da aggiornare solo dopo la tua approvazione (non lo tocco ora); alternativa: mappa DAZ `Iris_09` ri-esportata da te |
| 3 | **Meno "spalancato"** | (a) solo materiali: 1 + 2 + contorno (5) riducono la lettura; (b) **ricetta**: neutro di scena = eyeBlink **0,10–0,12** (già nella ricetta riposo); (c) **geometria, se (a)+(b) non bastano**: chiave correttiva `LYRA_V2_palpebre` = palpebra superiore **−1,0…−1,5 mm** sul margine, inferiore **+0,4 mm**, dissolvenza 6 mm, **ciglia e lacrima** con chiavi omonime | (a)+(b) senza toccare la mesh; (c) è l'unica che cambia davvero la fessura (9,4 → ~8 mm) | (c) si **somma** a `eyeBlink` = 1 e alla sovrapposizione dei margini già misurata in V0 (3,4–4,2 mm con sorriso D + blink): da verificare blink/wink/D prima di approvarla; decisione tua: materiali prima, geometria solo su richiesta |
| 4 | **Sopracciglia più basse, definite, scure** | chiave `LYRA_V2_sopracciglia` sulle card: **−2,0 mm** lungo la superficie (interno −1,5, esterno −2,0); copia `eyebrows_d_v2.png`: alpha **×1,8** (clamp) + colore ×(0,55 · 0,45 · 0,40) cotti nella texture | la densità è la leva vera (verificato); nessun nodo extra nel GLB | la chiave è una **follower key**: va cotta nella geometria all'export (il viewer azzera le influenze sconosciute); le 42 chiavi esistenti restano |
| 5 | **Contorno più naturale e intenso** (texture volto) | copia `head_d_v2.jpg`: (i) **ammorbidire** la virgola esterna dell'eyeliner attuale (−40 % di opacità, bordo sfumato 6 px); (ii) linea ciglia superiore continua lungo il loop del margine (larghezza 1,0–1,2 mm, 65 %); (iii) ombra sulla palpebra mobile (sigma ~3 mm, 15 %, bruno (0,20 · 0,13 · 0,11)); (iv) margine inferiore (0,6 mm, 25 %) | è dove sta la maggior parte dell'intensità del riferimento; nessun costo runtime | va dipinto per isola UV (due isole per occhio) con linee lungo gli spigoli dei loop, non punti; da controllare con blink/D/jawOpen e a distanza Quest |
| 6 | **Ciglia inferiori** | aggiungere alle ciglia le chiavi assenti che muovono la pelle alle radici > 0,5 mm (misurato su tutte le 66): **eyeSquint L/R (3,6 mm), cheekSquint L/R (2,5), noseSneer L/R (1,8), eyeLookOut/In L/R (1,0–1,5), browInnerUp (1,0), browOuterUp L/R (1,4 sup.), mouthSmile L/R (0,6–1,0), browDown L/R (0,6)** = 16 chiavi, trasferite dal vertice di pelle più vicino (come le chiavi dei capelli) | le ciglia inferiori smettono di restare ferme nel sorriso D e nello squint; il viewer le applica da solo per nome | chiavi in più nel GLB (16 × 2.028 vertici, trascurabile); da cuocere/esportare come morph delle ciglia; nessun impatto su blink/wink |
| 7 | Ciglia più scure/dense (texture) | copia `eyelashes_d_v2.png`: alpha ×1,5, colore ×0,8 | sguardo più definito a costo zero | ciglia troppo nere in VR da vicino: tenere il guadagno moderato |

Ordine: **1-2-7-4(texture)-5** (solo texture) → confronto → poi **6** (chiavi follower, nessuna geometria del volto) → **4 (chiave sopracciglia)** → infine **3c** solo se lo decidi.

## 4. Implementazione proposta (quando approvi)
- Nuovo file `blender/realtime/lyra2_REALTIME_v77_sguardo_wip.blend` (copia di v76, C a 1 per i confronti, salvata a 0).
- Nuova cartella `exports/glb/textures_v12_V2/` con **copie** modificate: `eyes_d.jpg`, `head_d.jpg`, `eyebrows_d.png`, `eyelashes_d.png`; i materiali di v77 puntano lì. Le cartelle v11 restano intatte.
- Due varianti dell'iride (×1,22 / ×1,28) e due del colore (H 85° / H 105°) in un mosaico a 4 celle + riferimento, con e senza eyeBlink 0,12, frontale e tre quarti; poi blink 1, wink, sorriso D, jawOpen 0,7 per controllare contorno e ciglia.
- Verifiche: nessuna modifica a mesh, rig, 66 morph, visemi; chiavi aggiunte solo su ciglia e sopracciglia (follower); hash dei file ufficiali.
- Script: `docs/scripts/VOLTO_V2_prova_*.py` (ispezione, misure, prove in memoria, mosaico).

## 5. Decisioni che servono da te
1. Via di colore: ritintura della texture (proposta) **oppure** ri-export DAZ con `Iris_09`.
2. Ampiezza iride: partire da ×1,22 e ×1,28 (proposta) o altro.
3. "Spalancato": materiali + ricetta (proposta) oppure anche la chiave `LYRA_V2_palpebre` subito.
4. Sopracciglia: −2 mm (proposta) oppure solo scurire/infoltire senza spostarle.
