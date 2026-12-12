# L8-V0 — Analisi artistica del volto di Lyra 2.0 (Fable, 2026-12-03)

> Scopo: recuperare il contesto, verificare gli strumenti, confrontare il volto 3D con la Lyra AI dei riferimenti e proporre il **primo intervento artistico**. **Nessuna mesh modificata.** Legenda: ✅ verificato · 💡 proposto/ipotesi · ❓ non verificato.

## 0. Strumenti e file

| Voce | Esito |
|---|---|
| Blender MCP | ⚠️ In questa sessione **non è collegato alcun server MCP di Blender** (nessun `mcpServers` in `~/.claude.json`, nessun `.mcp.json`; configurazione **non toccata**). L'add-on dentro Blender 5.3.0 (PID 8512) è attivo su `127.0.0.1:9876` ✅: l'ho usato direttamente con un piccolo client Python (`execute_code`, protocollo dell'add-on). |
| File sorgente del GLB v33 | ✅ `blender/realtime/lyra2_REALTIME_v75_L4_scarpe_glb_asse.blend` (comando documentato in `L8_M3-0_catena_scheletrica_v33` §9: `SLICE_POSE=1 SLICE_ALL_BONES=1 SLICE_IN=…v75…`; geometria identica alla v32, scarto 0,0007 mm). |
| Hash ufficiali | ✅ MASTER v11 `b4568383a79db97c` · REALTIME v75 `0dff87e8ca564bff` · GLB v32 `8df2d50e48442cd4` · v33 quest3 `c131d2b51b3be784` / desktop `5d600c0840f2c383`: tutti invariati, ricontrollati anche a fine lavoro (v75: data 25/11 08:28). |
| Copia di analisi | ⚠️ Creata **senza attendere il via**: `blender/checkpoints/lyra2_REALTIME_v75_copia_analisi_volto_2026-12-03.blend` (15,4 MB). Ho aperto la v75 nel Blender in esecuzione (scena iniziale vuota, non salvata) e l'ho subito salvata con questo nome, così la finestra di Blender **non punta più al file ufficiale**. Dopo il salvataggio ho solo letto, reso e cambiato temporaneamente valori di shape key/camere (non salvati). Da tenere o cancellare a tua scelta. |
| Render | Cycles GPU (CUDA, impostazione già presente, non modificata), 64 campioni + denoise, luci della scena. Primo gruppo (neutro fronte/¾/profilo) **con** SubSurf; primi piani degli occhi e frontale per la sovrapposizione **senza** SubSurf (= superficie del GLB). |
| RAM | ⚠️ ~550 MB liberi su 8 GB con Blender, Chrome e l'app aperti: niente seconda istanza di Blender. |

Script usati (scratch, non nel workspace): client socket, misure (`numpy` dentro Blender), test di compenetrazione (BVH), render, sovrapposizione. Nessun add-on installato.

## 1. Riferimenti usati

- **Primari** (CLAUDE.md §2): `lyra2_face_transfer_source_v01.png` (frontale, usato per la sovrapposizione) e `lyra2_turnaround_sheet_v01.webp` (profili e ¾).
- **Secondari**: fotogrammi dei video 1, 2, 3, 5 (`references/moodboard/video/frames/`). I video **non sono coerenti tra loro** (colore degli occhi verde/azzurro, trucco più o meno marcato, obiettivo corto nei primi piani): li ho usati solo per confermare ciò che vale in almeno due riferimenti.
- Per il confronto geometrico ho usato rapporti interni **normalizzati sulla distanza interpupillare (IPD)**: i capelli coprono il contorno di guance e mandibola in quasi tutti i riferimenti.

## 2. Misure sulla mesh (REALTIME v75, coordinate di riposo = geometria del GLB) ✅

| Misura | Valore | Nota |
|---|---|---|
| IPD (centri degli occhi) | 63,9 mm | bulbo ⌀ 24,9 mm |
| Fessura palpebrale (angolo interno → esterno) | 38,6 / 38,2 mm (sx/dx) | 0,60 IPD |
| Inclinazione cantale | **+7,7° / +8,2°** | angolo esterno 2 mm sopra il centro dell'occhio, interno 3 mm sotto: già "a mandorla" |
| Apertura a riposo | 13,65 / 13,69 mm (vertici scelti come nel modello JS di `human-face.js`) · 10,0 mm sui margini delle palpebre | il report L7.5 passo 1 dava 13,43 mm: stessa grandezza, ma il suo −0,12 mm per E0 + blink **non l'ho riprodotto** (qui +1,9/+2,1 mm): i vertici o le costanti del modello JS non sono gli stessi ❓ |
| Larghezza della bocca | 46,1 mm | 0,72 IPD |
| Angoli della bocca rispetto alla linea delle labbra | **−2,6 mm** | angoli leggermente **in giù** nel neutro |
| Larghezza del volto a livello degli zigomi (z = occhi − 15 mm) | ~153 mm | davanti alle orecchie |
| Larghezza a livello della bocca | ~138 mm | **rapporto 0,90** |
| Larghezza 15 mm sotto la bocca | ~129 mm | |
| Nasion → mento | ~116 mm | 1,8 IPD |
| Subnasale → mento (terzo inferiore) | ~62 mm | |
| Linea delle labbra → mento | ~46 mm | |
| Naso: lunghezza nasion → subnasale | ~52 mm | |
| Naso: larghezza delle ali | 25–31 mm ❓ | dipende dalla soglia di profondità usata (10–15 mm dalla punta): da leggere sul render, non sul numero |
| Naso: sporgenza della punta dal subnasale | ~13 mm ❓ | stima sul profilo mediano; nessun riferimento di profilo confrontato alla stessa scala |

Misure del riferimento (manuali sulla sovrapposizione, ±10 %, 💡): larghezza della mandibola a livello della bocca ≈ **0,75–0,80** della larghezza agli zigomi, ma è la **silhouette visibile fra i capelli** di un volto che sorride, non l'estensione della mesh: non è confrontabile alla pari con lo 0,90 misurato sulla mesh; terzo inferiore più corto di ≈ 0,1 IPD, entro l'errore di allineamento e di inclinazione della testa ❓; bocca ≈ 0,7–0,75 IPD (uguale); fessura palpebrale ≈ 0,6 IPD (uguale); iride ≈ 0,40–0,50 della fessura contro **0,32** nel modello.

## 3. Confronto allineato sulle pupille

Mosaico: `reports/lyra2/L8_V0_volto_confronto_riferimento_2026-12-03.png` (riferimento con griglia a passo ¼ IPD · Lyra 3D con la stessa griglia · metà/metà · fusione 50 %). Render di base: `L8_V0_lyra_neutro_front_34_profilo_2026-12-03.png`.

| Area | Che cosa si vede (a parità di IPD) | Natura | Giudizio |
|---|---|---|---|
| **Mandibola e guance** | Il contorno di Lyra 3D scende quasi verticale dagli zigomi al mento; nel riferimento si stringe subito sotto lo zigomo e arriva a un mento più affusolato (volto a "V" morbida). Mento 3D forse un po' più lungo e più largo. | **Geometria 💡**: si vede nel riferimento ufficiale, nel turnaround e nei ¾ dei video 1 e 5, ma il confronto non è alla pari (riferimento che sorride e capelli sul contorno; render neutro). Lo 0,90 della mesh e lo 0,78 della silhouette non sono la stessa misura. | **Prima differenza di identità** (da confermare con le varianti nello stesso overlay) |
| **Zigomi** | Nel riferimento lo zigomo è alto e crea un'ombra sotto; in 3D la guancia è piena e piatta. | 💡 Metà geometria (volume sotto lo zigomo), metà **luce/materiale** (la luce frontale piatta del viewer e del render cancella il modellato); il sorriso del riferimento alza le guance | Seconda per impatto |
| **Occhi** | Forma e inclinazione già simili (cantale +8°). Nel riferimento l'occhio sembra più grande perché **l'iride è più grande** (0,4–0,5 della fessura contro 0,32), la rima delle ciglia è scura e spessa, la palpebra superiore copre un po' di più l'iride. In 3D si vede sclera sotto l'iride ("spalancati"). | Soprattutto **texture/materiale** (dimensione dell'iride, eyeliner, ciglia); piccola parte geometrica (palpebra inferiore 1–2 mm più alta) | Terza; non toccare i margini delle palpebre in questo passo |
| **Sopracciglia** | Nel riferimento sono **più basse** (≈ 0,2 IPD sopra l'occhio contro ≈ 0,25), più spesse, più scure, con picco al terzo esterno. | Posizione = geometria (card + pelle), aspetto = **materiale** della card | Da fare con gli occhi |
| **Labbra** | Riferimento: labbro superiore pieno con arco di Cupido netto, labbro inferiore pieno, angoli a riposo **in su**. 3D: labbra più sottili, angoli −2,6 mm, superficie opaca. | Geometria (volume, angoli) + materiale (lucido) | Quarta |
| **Naso** | Altezza della base e lunghezza coincidono (frontale); la punta 3D è un po' più tonda e il dorso meno luminoso. Profilo ❓ non confrontato alla stessa scala. | Per lo più **luce/materiale**; geometria minima | Non prioritario |
| **Pelle** | Render più chiaro e rosato del riferimento (abbronzato, dorato, con riflessi su naso, zigomi e arco di Cupido). | **Materiale ed esposizione** (nessuna geometria) | Separato (texture) |
| **Prospettiva** | I primi piani dei video (3 e 5) usano un obiettivo corto che allarga occhi e fronte e stringe la bocca: non vanno usati per le proporzioni. La sovrapposizione è fatta con 100 mm a 1 m. | Prospettiva | — |

Conclusione: **le differenze geometriche che reggono su più riferimenti sono tre** (tutte 💡, da confermare con un overlay a parità di espressione): terzo inferiore del volto (mandibola/mento), volume degli zigomi, volume delle labbra con angoli a riposo. Occhi, sopracciglia, naso e pelle sono prima di tutto materiali, texture e luce.

**B1 (23/11)**: la procedura DAZ B1 e le varianti Blender `VOLTO_B1_varianti.py` (A/B/C, mosaico `screens/B1_mosaico_volto.png`) esploravano gli stessi cursori (FaceHeart, FaceRound, CheekSize) verso un volto "a cuore". ✅ **Non furono adottate**: `OCCHI_4_master_v06.py` parte da `lyra2_MASTER_v05_neutro.blend`, non dal checkpoint di prova, e non esiste `lyra2_character_v06.duf`. La proposta V1 riprende quindi la direzione di B1 (mai scelta), questa volta sulla REALTIME e con confronto allineato.

## 4. Palpebre: sovrapposizione o compenetrazione? ✅

Test sulle posizioni lineari dei morph (come nel GLB), senza SubSurf. Tre misure, in ordine di severità:
1. **Distanza verticale fra i margini** (è la misura dei 3,4–4,2 mm del report P01-1 §8.3): con D + blink pieno il margine superiore scende **4,4–5,0 mm** sotto il margine inferiore sollevato (stessa grandezza del report, vertici un po' diversi). Da sola non dice se le superfici si attraversano.
2. **Intersezione reale fra le facce** (`BVHTree.overlap` fra le facce della palpebra superiore mobile, 87–88, e quelle della pelle inferiore, 82–86). Controllo: a occhio aperto (E0, D) **0 intersezioni** ✅.

| Stato | Coppie di facce che si attraversano (sx / dx) | Facce superiori coinvolte | Profondità massima |
|---|---|---|---|
| E0 + blink | 17 / 17 | 8 / 8 | 0,8 / 1,1 mm |
| **D + blink** | 9 / 12 | 6 / 7 | **1,6 / 1,2 mm** |
| E-occhi + blink | 9 / 11 | 6 / 7 | 0,9 / 1,1 mm |
| eyeSquint 1 + blink | 12 / 12 | 8 / 6 | 1,6 / 1,1 mm |

3. Render ravvicinato (`L8_V0_occhio_palpebre_E0blink_Dblink_D_2026-12-03.png`, 120 mm a 30 cm, dal basso-lato): occhio chiuso pulito, nessuna sclera, nessun bordo che spunta.

Lettura: i 4–5 mm sono una **sovrapposizione** (la palpebra superiore chiusa scorre davanti/dietro quella inferiore sollevata), non una compenetrazione visibile: la fascia in cui le superfici si attraversano è di **1–1,6 mm**, come nel blink neutro (0,8–1,1 mm, il normale contatto di un occhio chiuso), e il render è pulito. ❓ In VR a meno di 30 cm non verificato. Entrambi i margini stanno ~1 mm dentro il bulbo (0,5 mm nel neutro): normale per il G9.
Causa: `eyeBlink` chiude fino al margine inferiore **del neutro**; con `eyeSquint`/`cheekSquint` il margine inferiore sale (~2,4 mm con D) e la somma lineare non lo sa. È un limite di tutti i blendshape additivi.
💡 Se in VR dovesse vedersi: un morph correttivo "blink×squint" guidato nel viewer dal prodotto dei due pesi (strato Human), oppure ridurre `eyeSquint` quando `eyeBlink` > 0,7. Non si risolve scolpendo il neutro.

## 5. Ciglia inferiori ed `eyeSquint` ✅

- `Genesis 9 Eyelashes Mesh` ha 9 target: `eyeBlink`, `eyeLookDown`, `eyeLookUp`, `eyeWide` (L/R) + `viseme_sil`. **Nessun `eyeSquint`, nessun `cheekSquint`.**
- Le ciglia inferiori (92 vertici, 6,5 mm sotto il centro dell'occhio) con D restano ferme mentre la pelle della palpebra inferiore sale di ~2,4 mm: la radice delle ciglia finisce sotto il bordo. Nel render si vede appena (ciglia che "partono" un po' sotto il bordo).
- Le card delle sopracciglia invece hanno `eyeSquint` e `cheekSquint` (41 target): seguono.
- 💡 Rimedio: aggiungere alla mesh delle ciglia i 4 target `eyeSquintLeft/Right`, `cheekSquintLeft/Right` trasferendo lo spostamento della pelle (vertici più vicini, come già fa `FRONTE_1_prove.py`). Il viewer applica i morph **per nome su ogni mesh** (`test-v33.jsx` 513/642, `App.jsx` 64/124): nessuna riga di codice da cambiare. Serve però un nuovo GLB → solo con approvazione.

## 6. Proposta: primo intervento artistico **V1 — Terzo inferiore del volto** 💡

**Obiettivo**: mandibola più stretta sotto lo zigomo, mento leggermente più affusolato, zigomo appena più marcato. Niente altro. Le intensità (A moderata, B marcata) si fissano **a vista sull'overlay allineato** contro il riferimento, con la ricetta `riposo` o un sorriso leggero per confrontare espressioni simili; il rapporto larghezza bocca/zigomi della mesh (oggi 0,90) si riporta prima/dopo come misura di controllo, non come bersaglio.

**Dove**: nella copia di analisi (o in una `lyra2_REALTIME_v76_volto_wip.blend` derivata da v75), **mai** su MASTER v11 né su REALTIME v75.

**Come**
1. Deformazione come **nuova shape key** `LYRA_V1_Mandibola` (A e B come due chiavi), **non cotta nel Basis**: reversibile, confrontabile, azzerabile. In Blender una modifica del Basis non si propaga alle altre 66 chiavi; la chiave aggiuntiva invece si somma a tutte.
2. Sorgente della forma: in primo luogo i morph DAZ di forma già usati nel progetto (`Head Asymmetry`: FaceHeart, FaceRound, FaceSquare, CheekSize; file `.dsf`, delta di vertici senza formule sulle ossa; ordine dei vertici verificabile come in `VOLTO_B1_varianti.py` con `cheekPuff`), più una passata di scultura leggera (Grab/Smooth) sotto lo zigomo dove i morph non arrivano.
3. Zona esclusa dal V1: margini delle palpebre, rima delle labbra, cavità orale, denti, orecchie, attaccatura dei capelli. Il mento si muove, la bocca no.
4. Mesh che seguono: ciglia, sopracciglia, lacrima, occhi (rigidi, non devono muoversi: controllo = 0 mm), bocca/denti (solo se il mento si sposta più di 2 mm; altrimenti ferma), card dei capelli (nessun vertice sul cranio coinvolto → ferme). Codice di "inseguimento" già esistente in `FRONTE_1_prove.py`.
5. Confronto: mosaico frontale/¾/profilo delle varianti **allineato sulle pupille** accanto al riferimento ufficiale, stessa camera e luce di questo report. **Scegli tu** A, B o nulla.
6. Solo dopo la scelta: controllo di regressione su blink (apertura 13,65 mm invariata), chiusura PP/FF, sorriso D (angoli +9,5 mm), compenetrazione palpebre (§4: non deve peggiorare). Export di un GLB di prova (`v34`) **solo con il tuo via**, con la chiave cotta nella geometria in una copia da export (il viewer azzera ogni fotogramma i morph che non conosce, quindi una chiave "sempre a 1" nel GLB non funzionerebbe).

**Vantaggi**: è la differenza di identità più grande e più stabile tra i riferimenti; costo a runtime zero (stessa topologia, stesse ossa, stessi morph); reversibile; non tocca rig, visemi, blink, pesi.
**Rischi**: la mandibola porta i pesi di `lowerjaw`/collo: un restringimento di 5–8 mm non cambia i pesi ma va controllato `jawOpen` (pivot invariato, la mesh si muove di pochi mm); i morph DAZ "Face*" spostano anche fronte e tempie (vanno mascherati sotto la linea degli occhi); un'intensità eccessiva rende il volto "da bambola" (per questo due varianti). Divergenza dal MASTER: la stessa chiave andrà poi **portata sul MASTER** (stesso ordine di vertici: lo script è riutilizzabile) prima di qualsiasi nuovo export dalla pipeline completa.
**Impatto su qualità/prestazioni**: nessun triangolo, draw call o texture in più; GLB di prova più pesante di 0 B (chiave cotta).

Passi successivi, ciascuno con la stessa procedura (proposta → varianti → scelta → verifica): **V2** occhi e sopracciglia (sopracciglia più basse di ~3 mm + card più scure e spesse; iride più grande via texture; target `eyeSquint`/`cheekSquint` sulle ciglia); **V3** labbra (volume e angoli a riposo +2 mm, senza toccare la rima); **V4** materiali e trucco (eyeliner, pelle dorata, lucido labbra: texture dell'atlante del volto, nessuna geometria).

## 7. Cosa ti chiedo
1. Se tenere la copia di analisi in `blender/checkpoints/` (o cancellarla).
2. Il via a **V1** come descritto (varianti A e B, nuova shape key, nessun GLB), oppure una priorità diversa.
