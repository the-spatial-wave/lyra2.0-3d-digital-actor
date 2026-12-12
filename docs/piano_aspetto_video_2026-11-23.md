# Lyra 2.0 — Piano: aspetto allineato ai video + espressioni

> Data: 2026-11-23 · Stato: **proposto, in attesa di approvazione** · Legenda: ✅ verificato · 💡 proposta · ❓ non verificato
> Decisione dell'utente (2026-11-23): i video in `references/moodboard/video/` valgono **anche per l'aspetto**, non solo per le espressioni (CLAUDE.md §2 aggiornato).

## 1. Differenze tra la Lyra attuale (MASTER v05) e i video ✅

Confronto fatto su un fotogramma frontale del video 1 (5 s e 8,5 s) e sul render della v05.

| Zona | Video | Lyra v05 | Distanza |
|---|---|---|---|
| **Forma del volto** | Zigomi larghi e alti, mento affusolato (volto "a cuore"), più corto | Ovale lungo e stretto (in L1: Face Round −70, Face Heart −60) | **Grande**: in L1 si è andati nella direzione opposta |
| **Sopracciglia** | Castano scuro, spesse, arco alto e marcato, coda lunga | Card Style 12, più sottili e basse; alone dipinto nella texture | Grande |
| **Occhi** | Sembrano più grandi, con eyeliner, ciglia scure e ombretto caldo | Più piccoli, senza trucco | Media (soprattutto trucco) |
| **Labbra** | Piene, arco di Cupido definito, nude-rosa lucido | Piene, opache | Piccola |
| **Pelle** | Dorata/abbronzata, luminosa, lentiggini leggere | Più chiara e rosata | Media |
| **Naso** | Sottile, punta definita | Simile | Piccola |
| **Capelli** | Pesca/corallo con punte chiare | Asset RosaPerla (rosa, punte perla) | Piccola: già nel brief |

⚠️ Il cambiamento della forma del volto tocca l'**identità** del personaggio. Si fa per gradi, sempre con confronto affiancato.

## 2. Strumenti disponibili

| Bisogno | Strumento | Stato |
|---|---|---|
| Forma del volto | Cursori di Head Asymmetry (Face Heart / Round / Square, Cheek Size, Brow Height/Size, Eyes Position, Lip Thickness, Mouth Mid Curve, Nose…) | ✅ installati (già usati in L1) |
| Trucco occhi e labbra | **Makeup System G9**: Amelia 9 (5 look: eyeshadow, eyeliner, labbra, blush) e Snow Queen 9 (9 look, 2 eyeliner) | ✅ installati |
| Tono della pelle | **Basic Foundations**: 38 tonalità (es. 15 Soft Tan, 21 Sun Beige, 22 Golden, 23 Natural Tan) | ✅ installato |
| Sopracciglia | G9 Eyebrows Card (12 stili) + colore del materiale | ✅ installati |
| Portare in Blender solo la nuova forma | Operatore `daz.import_custom_morphs` del DAZ Importer | ✅ esiste · ❓ non ancora provato |
| Trucco in Blender | Il trucco DAZ è un'immagine a livelli (LIE). ❓ Va verificato come arriva in Blender; in alternativa si salva l'immagine composta da DAZ e la si collega a mano | ❓ |

## 3. Strategia consigliata 💡

**Aspetto in DAZ, poi si rifà la L2 con gli script già pronti.**

Perché in DAZ:
- i cursori di forma e il Makeup System sono strumenti "nativi" di Genesis 9, puliti e reversibili;
- la L2 ormai è quasi tutta automatizzata (FACS, capelli, correzione del neutro). Rifarla costa circa 1 ora, non una giornata.

Alternativa scartata: modificare il volto in Blender con la scultura. È meno precisa, non si può ripetere e rischia di rompere le FACS.

## 4. Fasi

### A. Tavola di riferimento (io, ~30 min)
Estraggo dai video 6–8 fotogrammi di riferimento (frontale, 3/4, profilo se c'è, occhio, sorriso, parlato) in `references/moodboard/video/frames/`, usando il sequencer di Blender in background. Sono le immagini con cui confrontare ogni passo.

### B. DAZ Studio — procedura guidata (tu, ~1,5–2 h)
Partendo da `lyra2_character_v05.duf`, salvando alla fine `lyra2_character_v06.duf`. Io preparo i valori di partenza, tu applichi e mi mandi uno screenshot (o un render Iray) a ogni passo.

1. **Forma del volto** (passo per passo, frontale + 3/4 + profilo): Face Heart verso il positivo (zigomi più larghi, mento affusolato), Face Round meno negativo, Cheek Size verso 0, più eventuali ritocchi a labbra e arco di Cupido (Mouth Mid Curve).
2. **Sopracciglia**: provare gli stili Card più spessi e arcuati, alzare l'arco (Brow Height) e scurire il colore (castano scuro).
3. **Trucco**: eyeliner Snow Queen 02 o 07, poi un ombretto caldo e scuro (Amelia o Snow Queen) e labbra nude lucide; eventuale blush leggero.
4. **Pelle**: Basic Foundation su tonalità dorate (prove: 15 Soft Tan, 22 Golden, 23 Natural Tan).
5. Render Iray di confronto affiancato ai fotogrammi; **tua approvazione** dell'aspetto.

### C. Rifare la L2 → MASTER v06 (io + tu per l'import, ~1 h)
1. Export `.dbz` (tu, da DAZ).
2. Easy Import in Blender. È l'unico passo con le finestre di Blender: lo fai tu con la checklist, oppure lo faccio io se Blender MCP è attivo.
3. Script: FACS (`L2_import_facs.py`), capelli (`L2_fit_capelli_rosaperla.py`, ricalcola l'adattamento alla nuova testa), neutro (`NEUTRO_2`, da ricontrollare con il nuovo volto).
4. Verifica del trucco nei materiali (punto ❓ sopra), render di controllo → `lyra2_MASTER_v06.blend`.

### D. L3 — espressioni dei video (io, ~3–4 h)
1. Cottura di **ARKit-52 + 15 visemi** dal MASTER v06.
2. I **7 preset** E1–E7 del catalogo, nel viewer e in VR, affiancati ai fotogrammi dei video.
3. Tu approvi ogni preset; si tarano i valori.
4. GLB aggiornato e prova sul Quest.

## 5. Rischi

| Rischio | Mitigazione |
|---|---|
| Lyra perde riconoscibilità o somiglia "a un'altra" | Confronto a ogni passo, valori salvati, possibilità di tornare alla v05 |
| Il trucco (LIE) non arriva in Blender | Prova subito dopo il primo export; alternativa: immagine composta salvata da DAZ |
| L'adattamento dei capelli cambia con la nuova testa | Lo script lo ricalcola: verifica delle radici sullo scalpo, come in L2 |
| Il trucco nel realtime "sporca" la texture compressa | Il volto resta in atlante 2K; controllo sul Quest |
| PC fragile durante gli Iray | Render a bassa risoluzione, capelli DAZ nascosti |

## 6. Approvazioni che ti chiedo
1. ✋ Approccio: **aspetto in DAZ (v06) + L2 rifatta con gli script**.
2. ✋ Estrazione dei fotogrammi dai video in `references/moodboard/video/frames/`.
3. ✋ Quando sei davanti a DAZ, partiamo dal punto B1, la forma del volto.
