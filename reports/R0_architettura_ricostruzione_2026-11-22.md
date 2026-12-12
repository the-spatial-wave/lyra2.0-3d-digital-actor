# Lyra — Architettura di ricostruzione Genesis 9 e piano Milestone R0

> Data: 2026-11-22 · Stato: **proposta da approvare**
> In questa fase **nessuna modifica**, nessun export, nessuna nuova scena. Tutte le verifiche sono state fatte in sola lettura.
> Legenda: ✅ verificato · 💡 proposta / ipotesi · ❓ non verificato

---

## 1. Conservazione del modello attuale come riferimento

- Il file `C:\Users\utente\Desktop\rig 1.blen--kkkk.blend` **resta intatto**. Non è stato salvato né modificato ✅.
- ⚠️ In Blender il file risulta con **modifiche non salvate** ✅. Consiglio: **chiudilo senza salvare**, oppure fammi fare una copia con "Salva una copia", per non alterare l'originale per errore.
- 💡 Proposta per R0.1: copia d'archivio in `references/lyra_v1_reference.blend`, con impronta SHA-256 per dimostrare che l'originale non cambia, più render di riferimento (fronte, lato, 3/4, primo piano del volto).

## 2. Cosa possiamo riutilizzare del modello attuale

| Elemento | Stato verificato | Riutilizzabile? | Come |
|---|---|---|---|
| **Texture pelle Lyra** (`lyra12_ft_g9f_*_D`: testa, corpo, braccia, gambe, unghie) | ✅ Impacchettate nel .blend, 4096² (unghie 1024²). Generate con **Face Transfer** su Genesis 9. Il file sorgente su disco **non esiste più**. | 🟢 **Sì: è il bene più prezioso** | Le texture sono nello spazio UV standard Genesis 9, quindi si possono riapplicare 1:1 al nuovo G9 💡. Vanno estratte da una **copia** del file. |
| **Proporzioni corpo** | ✅ Altezza ≈ 1,64 m alla sommità della testa (≈ 1,67 m con i capelli); occhi ≈ 1,52 m. Base: personaggio **"Kat for Genesis 9"** (nomi dei materiali). | 🟢 Sì, come riferimento | "Kat for Genesis 9" è **installato** nella libreria ✅. Ripartire da Kat e confrontare le misure. |
| **Forma del volto** | ✅ La mesh della testa è **decimata** (3.116 vertici, 609 n-gon), quindi la topologia non è più quella Genesis 9. | 🟡 **Solo come riferimento visivo** | La forma **non si può trasferire** come morph su G9, perché la topologia è diversa 💡. Va ricreata con Face Transfer 2 (servono le foto sorgente) o con un modellato manuale guidato dai render. |
| **Capelli** (`Real_time_Women_Hairstyles…Hair13`) | ✅ Hair cards, 4.681 triangoli. **Non è un asset DAZ** (non è nella libreria). Gradiente biondo→rosa procedurale; texture delle ciocche presenti ma inutilizzate. | 🟢 **Sì, soprattutto per REALTIME** | Si può riadattare e ripesare in Blender sul nuovo scheletro. ❓ Licenza e provenienza da verificare con te. |
| **Vestito** (`Dress_18979`, "AF Genesis 9 / Dancing Queen") | ✅ Asset **non più installato** nella libreria DAZ: la cartella `AF Genesis 9` contiene solo "Worker Uniform". La mesh nel .blend è molto semplificata (149 facce). | 🟡 Parziale | Opzione A: reinstallare l'asset DAZ (se lo possiedi) e conformarlo in DAZ. Opzione B: adattare la mesh attuale in Blender, che va bene solo per REALTIME. |
| **Materiali** | ✅ Convertiti da Iray (gruppi `IrayUberSkin` ecc.) | 🔴 No | Da ricreare puliti: Principled per MASTER, PBR semplice per REALTIME. |
| **Rig, pesi, animazioni** | ✅ Due rig separati, pesi oltre il limite, zero shape keys, 1 solo frame Mixamo | 🔴 No | Sostituiti dallo scheletro nativo Genesis 9. |

📌 Il file originale, a giudicare dai percorsi delle texture (`Bridges\Daz To Blender\Exports`), era stato esportato con il **Daz to Blender Bridge ufficiale**, non con il DAZ Importer, e poi decimato e riagganciato a uno scheletro Mixamo + Rigify ✅.

## 3. Verifica del DAZ Importer installato

| Controllo | Risultato |
|---|---|
| Add-on | **DAZ Importer (Diffeomorphic)** di Thomas Larsson, estensione `import_daz` ✅ |
| Versione | **5.3.0**; versione minima di Blender richiesta: 4.2.0 ✅ |
| Blender | 5.3.0, Python 3.13.13 ✅ |
| Stato | **Abilitato**, si registra senza errori: **174 operatori** `bpy.ops.daz.*` disponibili ✅ |
| Funzioni chiave presenti | `easy_import_daz`, `import_facs`, `import_facs_details`, `import_facs_expressions`, `import_visemes`, `import_expressions`, `import_jcms`, `import_flexions`, `convert_to_rigify`, `convert_to_mhx`, `merge_rigs`, `merge_geografts`, `transfer_shapekeys`, `save_local_textures` ✅ |
| Script lato DAZ | `Scripts/Diffeomorphic/export_to_blender.dsa` **installato** ✅ |
| Percorsi contenuti | Configurati: `My DAZ 3D Library`, `My Library` e la libreria Daz Connect ✅ |
| DAZ Studio | **DAZ Studio 6** installato, con Face Transfer 1 e 2 ✅ |
| Contenuti Genesis 9 | Base G9, personaggio Kat e **morph FACS installati** ✅ (vedi sotto) |
| **Import reale di un Genesis 9 in Blender 5.3** | ❓ **Non testato.** Richiede una nuova scena, prevista in R0.4. |

**Morph Genesis 9 presenti nella libreria** ✅

| Pacchetto | File |
|---|---:|
| FACS | 755 |
| FACS Plus | 107 |
| FACS Details | 55 |
| Base Correctives (JCM) | 116 |
| Base Flexions | 55 |
| Head Asymmetry | 114 |
| Base Proportion | 72 |
| Base Pose | 290 |

🔎 **Visemi**: non ho trovato file di visemi dedicati. 💡 In Genesis 9 i visemi si ottengono **combinando unità FACS**. Il DAZ Importer ha l'operatore `import_visemes`, ma ❓ non è verificato cosa produca su G9: va testato in R0.4.

**Impostazioni attuali del DAZ Importer da rivedere** (✅ lette da `Documents\DAZ Importer\import_daz_settings.json`; **non le ho modificate**)

| Impostazione | Valore attuale | Motivo |
|---|---|---|
| `skinMethod` | `IRAY` | Genera di nuovo i complessi gruppi di nodi Iray: va bene per MASTER, non per REALTIME 💡 |
| `useHighDef` | `false` | Corretto per REALTIME; per MASTER si può valutare l'HD |
| `ignoreG9TwistBones` | `false` | Le twist bones migliorano spalle e avambracci: tenerle 💡 |
| `scale` | `0.01` | Centimetri DAZ → metri ✅, scala corretta per glTF |

## 4. Pipeline di ricostruzione proposta

```
DAZ Studio 6
  Genesis 9 + Kat (base) → volto Lyra (Face Transfer 2 / modellato) → texture lyra12 riapplicate
  → capelli e vestito: placeholder in DAZ o nessuno
  → export con export_to_blender.dsa (Diffeomorphic)
        │
        ▼
Blender 5.3 + DAZ Importer 5.3.0          ◄── lyra_G9_MASTER.blend
  Easy Import: G9 mesh + scheletro nativo + FACS + visemi + JCM come shape keys
  Rig di controllo: Rigify o MHX (per animare in Blender)
  Materiali di qualità, subdivision, capelli e vestito definitivi
        │  (versione derivata, non distruttiva)
        ▼
                                           ◄── lyra_G9_REALTIME.blend
  Solo scheletro deform G9, nessun vincolo né driver
  Shape keys "cotte": ARKit-52 + 15 visemi Oculus, senza driver
  Testa con morph separata dal corpo; corpo nascosto sotto i vestiti rimosso
  ≤ 4 influenze per vertice, atlante texture, PBR semplice
        │
        ▼
lyra_realtime_desktop.glb  /  lyra_realtime_quest3.glb (KTX2, meshopt)
        │
        ▼
Three.js / React Three Fiber → WebXR Quest 3 → controllo AI (visemi, espressioni, sguardo, idle)
```

### Due versioni

| | **MASTER** (alta qualità) | **REALTIME** (WebXR) |
|---|---|---|
| Scopo | Fonte di verità, render e video, base da cui derivare | Lyra Hub, XR Reset, Quest 3 |
| Mesh | G9 base + subdivision (eventuale HD) | G9 base senza subdivision. 💡 Il G9 base è già intorno ai 25k vertici: valutare la riduzione **solo** su corpo e mani, mai sul volto |
| Scheletro | G9 completo + Rigify/MHX di controllo | Solo ossa deform G9 (twist incluse), **un unico scheletro** |
| Volto | Tutte le FACS + JCM con driver | ~52 shape keys ARKit + 15 visemi, senza driver. Occhi su ossa (sguardo), mascella su osso + morph |
| Materiali | Principled/SSS, texture 4K | PBR glTF, atlante 2K (volto) / 1K (corpo), KTX2 |
| Capelli | Hair cards di qualità (o curve per il render) | Hair cards con alpha clip, gradiente cotto |
| Budget indicativo 💡 | Nessun limite rigido | ≈ 30–60k triangoli · ≤ 6–8 draw call · ≤ 4 influenze per vertice · texture < ~60 MB in VRAM |

💡 **Perché ARKit-52 + visemi Oculus**: le FACS di Genesis 9 sono costruite sulle stesse unità d'azione. ARKit-52 è lo standard di fatto per l'animazione facciale guidata da AI, mentre i 15 visemi Oculus sono lo standard per il lip-sync da audio. Così i due canali (emozione e parlato) restano indipendenti e pilotabili dall'app. Il nome delle shape keys diventa un'**interfaccia stabile** per la Milestone 5.

## 5. Confronto: ricostruire o riparare

| Criterio | **Riparare il modello attuale** | **Ricostruire da Genesis 9** |
|---|---|---|
| Espressioni e visemi | 🔴 Da creare **a mano** (≈ 67 shape keys modellate o generate dal rig facciale Rigify), su topologia decimata | 🟢 **Nativi**: 755 FACS già installate ✅, da selezionare e cuocere |
| Topologia | 🔴 Decimata, n-gon, testa staccata dal corpo, bordi non-manifold | 🟢 Mesh G9 originale a quad, pensata per deformare |
| Scheletro | 🔴 Due rig da unire, pesi da rifare (> 4 influenze), occhi senza osso | 🟢 Scheletro unico nativo, occhi e mascella con ossa proprie |
| Somiglianza a Lyra | 🟢 **Già garantita** | 🔴 **Rischio principale**: volto da ricreare. Le texture lyra12 aiutano molto, ma la forma va rifatta |
| Vestito | 🟢 Presente (semplificato) | 🟡 Asset DAZ non installato: va reinstallato o adattato |
| Capelli | 🟡 Da sistemare (bake) | 🟡 Stesso lavoro, più il ripesaggio sul nuovo scheletro |
| Prevedibilità dell'export | 🟡 Media: molte correzioni manuali | 🟢 Alta: pipeline ripetibile, documentabile e automatizzabile |
| Evoluzione futura (nuovi abiti, pose, morph) | 🔴 Ogni aggiunta è artigianale | 🟢 Ecosistema DAZ compatibile |
| Effort stimato 💡 | Medio-alto, con un tetto di qualità basso (lip-sync e espressioni restano limitati) | Medio-alto all'inizio, basso nelle iterazioni successive |
| Rischio tecnico | Medio | Medio: l'import G9 su Blender 5.3 non è ancora testato |
| Rischio d'identità | Basso | **Alto, finché R0.3 non viene approvato** |

### Raccomandazione 💡
**Ricostruzione ibrida.** Nuovo Genesis 9 come base (scheletro, topologia, FACS), con riuso delle **texture pelle lyra12** e dei **capelli** del modello attuale. Il modello attuale resta come **riferimento visivo** vincolante.
La riparazione conviene solo se la somiglianza del volto non si riesce a ricreare: per questo R0 mette **la somiglianza come primo cancello**, prima di investire nella pipeline.

## 6. Milestone R0 — Piano di lavoro

**Obiettivo**: dimostrare, prima di qualsiasi investimento, che (a) Lyra è ricreabile in G9 in modo riconoscibile e (b) la pipeline DAZ → Blender 5.3 → GLB → Three.js conserva scheletro, FACS e visemi.

| Passo | Attività | Dove | Criterio di verifica | Chi approva |
|---|---|---|---|---|
| **R0.1** | Archivio del riferimento: copia del .blend in `references/` + impronta SHA-256; render fronte, lato, 3/4 e primo piano del volto | Blender (solo lettura + "Salva una copia") | L'hash dell'originale non cambia; 4+ render in `references/` | — |
| **R0.2** | Estrazione degli asset riutilizzabili da una **copia**: texture lyra12 (5 mappe diffuse + roughness/normal G9), mesh dei capelli, mesh del vestito | Blender, copia | Texture salvate come file PNG/JPG con le dimensioni originali; capelli e vestito in `references/assets.blend` | — |
| **R0.3** | **Cancello di somiglianza**: in DAZ, G9 + Kat + volto Lyra (Face Transfer 2 con foto sorgente, oppure modellato a mano sui render R0.1) + texture lyra12 | DAZ Studio (manuale, tuo o guidato da me) | Render affiancati vecchio/nuovo, stesse inquadrature: **approvazione esplicita tua** | **Tu** |
| **R0.4** | **Smoke test della pipeline**: export con `export_to_blender.dsa` → Easy Import in un **nuovo** .blend con FACS e visemi | DAZ + Blender, nuovo file | Nessun errore bloccante in `daz_importer_errors.txt`; scheletro unico con ossa occhi e mascella; shape keys FACS e visemi presenti e funzionanti (test di posa) | — |
| **R0.5** | **Prototipo REALTIME minimo**: solo la testa (o tutto il G9 senza vestiti), 10 shape keys di prova (5 visemi, blink, sorriso…), export GLB | Blender, nuovo file | Il GLB passa il **glTF Validator** senza errori; reimportato contiene skin e morph; in un viewer Three.js ogni morph si anima | — |
| **R0.6** | Prova su **Meta Quest 3** del prototipo R0.5 | Browser del Quest | FPS misurati, caricamento, resa del volto. ❓ Serve un ambiente di prova (es. scena R3F esistente di Lyra Hub) | Tu |
| **R0.7** | **Documento di decisione**: misure, problemi, stima M1–M5 aggiornata, scelta finale tra ricostruzione e riparazione | `reports/` | Decisione scritta e approvata | **Tu** |

**Ordine e cancelli**: R0.1 → R0.2 → **R0.3 (cancello)** → R0.4 → R0.5 → R0.6 → R0.7.
R0.4 può essere anticipato in parallelo a R0.3 usando un G9 base non personalizzato, perché verifica solo la tecnica.

### Cosa mi serve da te per R0
1. **Approvazione** di questa architettura (MASTER + REALTIME, ricostruzione ibrida).
2. Hai ancora le **foto sorgente usate per il Face Transfer** di Lyra (lyra12)? Sono il modo più rapido per riavere il volto.
3. Possiedi ancora l'asset del vestito **"Dancing Queen" (AF, Genesis 9)** da reinstallare?
4. **Provenienza e licenza dei capelli** "Real-time Women Hairstyles collection", per l'uso commerciale nel progetto.
5. Il file attualmente aperto in Blender ha modifiche non salvate: vuoi chiuderlo **senza salvare**?

### Cosa NON faccio finché non approvi
Nessuna modifica al .blend originale, nessun export, nessuna nuova scena, nessuna modifica alle impostazioni del DAZ Importer o dell'MCP.
