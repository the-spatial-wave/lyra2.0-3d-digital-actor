# L8-V5 — Natural Hair: proposta (2026-12-04)

Stato: **proposta, in attesa di approvazione.** Niente è stato modificato.

Decisione dell'utente (04/12):
- EE-1 approvato; il preset `sorriso__denti_` va conservato.
- EE-2, EE-3 e morph compositi sospesi.
- **Si riprende V5: realismo dei capelli tramite texture, alpha, normali, roughness, variazioni di colore e riflessi.**
- Geometria, volume, lunghezza, colore caratteristico e ritocchi manuali (card v28/v29) restano intatti.

## 1. Stato attuale dei capelli v34 (letto dal GLB, ✅)
- **Mesh**: 1 mesh `Lyra_Capelli_Cards`, 110.754 vertici, 90.512 triangoli, skin, nessun morph.
- **Materiale**: uno solo. Ha **soltanto** `baseColorTexture` = `capelli_atlas_v08d_lisci_d` (2048², RGBA, WebP 1,16 MB) e `roughnessFactor` 0,45 costante.
  - Mancano mappa di normali, mappa di roughness/occlusione, anisotropia.
  - Nel GLB è in modalità BLEND; la pagina lo forza ad alpha clip 0,1 + alpha-to-coverage + DoubleSide.
- **Atlante**: cotto dai fili veri del MASTER (Hair Curves RosaPerla) con `HAIR_4_atlante.py`: 8 colonne, di cui 2 di strato interno; colore riportato sulla rampa approvata `EE8C70 → F3D0AE`.

## 2. Confronto con la Lyra AI (`lyra2_capelli_rif_v01.png`, frame del video 1) 💡
| Aspetto | Riferimento AI | v34 in Three.js (luce V4.1) |
|---|---|---|
| Lettura dei fili | Ciocche fatte di molti fili, con luci e ombre fra un filo e l'altro | Nastri piatti: ogni card ha colore quasi uniforme |
| Riflessi | Lucentezza allungata lungo le onde, punte più chiare e luminose | Nessun riflesso: roughness costante, nessuna normale per filo |
| Profondità | Radici e strati interni più scuri, ciocche esterne più chiare | Strato interno solo un po' più scuro; poco volume percepito |
| Bordi e punte | Punte sfrangiate e sottili, contorno morbido | Bordi delle card netti, punte "tagliate", contorno a zig-zag visibile sulle onde |
| Colore | Corallo-pesca saturo, schiarimento caldo sulle punte | Stessa rampa, ma letta come rosa pastello piatto: manca il contrasto |

La geometria delle card (onde a gradini) contribuisce allo zig-zag, ma **non si tocca**. Lo si attenua solo con bordi alpha più morbidi e con l'ombreggiatura del singolo filo.

## 3. Proposta: stesse UV e stessa geometria, nuove mappe
Tutto si basa sull'**atlante attuale con layout identico**, così le UV e i ritocchi manuali restano validi.

| # | Mappa | Contenuto | Formato |
|---|---|---|---|
| 1 | **Base color v09** | Variazione per filo (±valore, ±tonalità leggera); radici e strato interno più scuri; **media di ogni riga uguale alla rampa approvata** (colore caratteristico invariato, verificato numericamente) | 2048², sRGB |
| 2 | **Alpha v09** (nel canale A della base) | Bordi laterali delle ciocche sfumati, punte assottigliate, piccoli vuoti fra i fili; copertura alle radici invariata (il volume non cala) | come sopra |
| 3 | **Normal map** (tangente) | Cilindro di ogni filo, per avere luce e ombra fra i fili | 2048² (o 1024² se il Quest lo richiede) |
| 4 | **ORM** (R occlusione, G roughness) | Occlusione: radici e interno. Roughness 0,35–0,6 variabile per filo, più lucida sulle ciocche esterne | 1024² |
| 5 | Riflessi | **A (predefinito)**: solo normali + roughness variabile su MeshStandardMaterial. **B (opzionale)**: anisotropia `KHR_materials_anisotropy` (MeshPhysicalMaterial di Three r0.187) con direzione lungo il filo. Si adotta solo se il Quest lo regge | — |

**Come si producono le mappe** (💡, da verificare in V5-1):
- **Metodo 1, preferito**: si rilancia la cottura di `HAIR_4_atlante.py` sul MASTER v11 (sola lettura) con gli stessi parametri della v08d, aggiungendo i passaggi Normal, AO e roughness dei fili.
  - Prima di usarle si controlla che il colore rifatto coincida con la v08d pixel per pixel.
  - Se non coincide (selezione dei fili non ripetibile), si passa al metodo 2.
- **Metodo 2**: mappe derivate dall'atlante v08d attuale (distanza dal bordo del filo per alpha e normali, luminanza per roughness e AO). Meno fedele, ma layout garantito.

**Three.js / Quest 3**:
- Three gestisce le normal map **senza attributo tangente** (derivate in screen-space), quindi il GLB non cambia geometria.
- `aoMap` sul canale UV 0 (`aoMap.channel = 0`).
- **Costo**: +2 texture campionate per pixel dei capelli, che coprono molto schermo e si sovrappongono molto.
- **VRAM**: circa +27 MB (normali 2048 + ORM 1024, non compresse); il passaggio a KTX2 è già previsto in L5.
- L'opzione B (MeshPhysical) costa sensibilmente di più: va misurata con la diagnosi FPS esistente, da estendere con "capelli v34 / V5".

## 4. Fasi
- **V5-1**: generazione delle mappe in `exports/glb/textures_v15_V5/`, con controllo di layout e colore medio contro la v08d e anteprima dell'atlante. Nessun file Blender o GLB modificato.
- **V5-2**: prova **in tempo reale nella pagina di prova**: selettore "Capelli v34 / V5-A / V5-B" che applica le mappe al materiale caricato, senza un GLB nuovo.
  - Mosaico sul PC: frontale, tre quarti, retro; luce Originale e V4.1.
  - Diagnosi FPS sul Quest.
- **V5-3**, solo dopo l'approvazione estetica: copia `lyra2_REALTIME_v83_capelli.blend` da v81 con le mappe nel materiale; GLB **v35** sperimentale; validazione come la v34.

## 5. Rischi
- Alpha più sfrangiato → capelli più radi o trasparenti. Mitigazione: copertura delle radici invariata; si confronta la silhouette nel mosaico.
- Normali per filo + DoubleSide: sul retro delle card la luce può invertirsi. Three corregge con `gl_FrontFacing`; da verificare nel mosaico del retro.
- Riflessi troppo forti con AgX/V4.1 → capelli "plastica". La roughness si calibra nella V5-2.
- Prestazioni: oggi il visore sta già sotto i 72 FPS. V5-A deve restare entro circa 1 ms (misura con la diagnosi FPS), altrimenti normali a 1024 o niente ORM.
