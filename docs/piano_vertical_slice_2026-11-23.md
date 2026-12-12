# Lyra 2.0 — Piano del test end-to-end ("vertical slice")

> Data: 2026-11-23 · Stato: **proposto, in attesa di approvazione** · Legenda: ✅ verificato · 💡 proposta · ❓ non verificato

## Obiettivo

Portare una Lyra semplificata dal MASTER fino al Meta Quest 3 **in un giorno**, per scoprire subito dove si rompe la pipeline realtime. Non serve un risultato bello, serve un risultato **misurato**.

Domande a cui il test deve rispondere:

1. Le espressioni di Genesis 9 sopravvivono al passaggio a GLB? Le FACS di G9 muovono **anche ossa** (mascella, palpebre), e glTF non sa collegare ossa e shape keys.
2. Quanto pesa Lyra "così com'è": MB del file, triangoli, draw call, memoria delle texture e dei morph target?
3. Materiali DAZ (Extended Principled) → PBR glTF: cosa si perde?
4. Scala, orientamento e scheletro arrivano corretti in Three.js e in WebXR?
5. Quanti FPS fa il Quest 3, e quanto tempo serve per caricare il modello?

**Fuori dal test**: capelli, ottimizzazione della mesh, compressione (KTX2 / meshopt), ritocchi di pelle, sopracciglia e gonna. Arrivano dopo, sulla base delle misure.

## Punto di partenza ✅

| Elemento | Stato |
|---|---|
| Sorgente | `blender/master/lyra2_MASTER_v02.blend` (SHA `fad88627a4cb650b`, verificato oggi): import + FACS, **senza capelli**. Più leggero della v04 (15 MB contro 73 MB), quindi non serve cancellare i capelli |
| Blender | 5.3, eseguibile in `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` |
| Node / npm | v24.22.3 / 11.19.1 |
| Cartella `web/` | vuota |
| Rete locale | PC su `192.168.1.19` |
| Blender MCP | ❓ **non connesso in questa sessione**: i suoi strumenti non sono disponibili. Alternative: lo riattivi tu, oppure lancio Blender in background con uno script Python (vedi §Rischi) |
| `adb` (USB verso il Quest) | non installato: si usa la rete Wi-Fi |

## Fasi

### Fase A — Copia di lavoro in Blender (circa 1 ora)
1. Aprire la v02 e salvarla subito come **`blender/realtime/lyra2_REALTIME_v00_slice.blend`** (`copy=True`). La v02 non viene toccata; verifico l'hash prima e dopo.
2. Nella copia: **disattivare** (non applicare) il modificatore Subdivision su tutte le mesh.
3. Tenere: corpo, abito (+ zip), occhi, ciglia, bocca, lacrime, sopracciglia Card. Nessuna riduzione della mesh.
4. Misure "prima": triangoli, vertici, materiali, texture (numero e risoluzione), ossa, shape keys.

### Fase B — Cuocere un piccolo set di espressioni (2–3 ore, la parte critica)
Si parte con **12 forme**, non con tutte le 52 + 15:
- ARKit (6): `jawOpen`, `eyeBlinkLeft`, `eyeBlinkRight`, `mouthSmileLeft`, `mouthSmileRight`, `browInnerUp`
- Visemi Oculus (6): `viseme_sil`, `viseme_aa`, `viseme_E`, `viseme_I`, `viseme_O`, `viseme_U`

Metodo 💡: per ogni forma si imposta il controllo FACS sul rig (posa ossa + shape keys), si "fotografa" la deformazione risultante come **nuova shape key** su **ogni mesh del volto** (corpo, ciglia, sopracciglia, bocca/denti, lacrime), con **lo stesso nome** su tutte. Poi si azzera la posa.
- In Three.js tutte le mesh si muovono insieme cercando la forma per nome.
- Le shape keys originali (FACS, FACS Details, JCM) e i loro driver vengono **eliminati solo nella copia**, perché glTF non esporta i driver e altrimenti il file si gonfia.
- Controllo: confronto visivo di ogni forma cotta con la stessa posa fatta dai controlli FACS originali.

❓ Da verificare durante il test: se le ossa della mascella e delle palpebre si cuociono bene in shape keys. Se no, alternativa: tenere l'osso `lowerjaw` animato in Three.js e cuocere solo il resto.

### Fase C — Materiali (circa 1 ora)
1. Per ogni materiale: Principled BSDF collegato direttamente alle texture Base Color, Normal e Roughness (il formato che l'esportatore glTF capisce). Il SSS si perde: è atteso.
2. Texture ridotte a **2K** (volto) e **1K** (resto), come **copie** in `exports/glb/textures_slice/`. Gli originali non vengono toccati.
3. Occhi, ciglia e sopracciglia: modalità alpha (clip o blend) da controllare.

### Fase D — Export GLB e validazione (circa 1 ora)
1. Export `exports/glb/desktop/lyra2_desktop_v00_slice.glb`: skin + shape keys, massimo 4 influenze per vertice, nessuna compressione.
2. **glTF Validator**: 0 errori.
3. Reimport in Blender in un file vuoto: scheletro, mesh e 12 shape keys presenti.
4. Misure "dopo": MB, triangoli, draw call stimate, morph target per mesh.

### Fase E — Viewer React Three Fiber (2–3 ore)
Progetto `web/lyra-slice/` (Vite + React + `@react-three/fiber` + `@react-three/drei` + `@react-three/xr`).
- Lyra a scala 1:1 su un pavimento, luce semplice.
- Pannello con un cursore per ognuna delle 12 forme.
- Test automatici: **blink** ogni 3–5 s e un **ciclo di visemi** (sequenza finta, senza audio).
- Contatore a schermo, visibile anche in VR: FPS, draw call, triangoli, tempo di caricamento.
- Server HTTPS sulla rete locale (certificato autofirmato), necessario per WebXR sul Quest.

### Fase F — Prova sul Quest 3 (circa 1 ora, con te)
1. Dal browser del Quest: `https://192.168.1.19:5173`, accetti l'avviso del certificato, poi entri in VR.
2. Misure: FPS fermi e con il ciclo dei visemi, tempo di caricamento, eventuali crash, scala percepita (Lyra deve sembrare alta circa 1,70 m).
3. Report: `reports/lyra2/L_slice_test_2026-11-23.md`, con le metriche prima/dopo e la lista dei problemi trovati, ordinati per gravità.

## Criteri di riuscita

| Verifica | Deve risultare |
|---|---|
| v02 MASTER | Hash invariato a fine test |
| GLB | glTF Validator senza errori; reimport OK |
| Espressioni | Le 12 forme visibili in Three.js, su tutte le mesh del volto insieme |
| Quest 3 | Il modello si carica e si vede in VR; FPS e tempo di caricamento misurati |
| Report | Metriche + problemi → lista di lavoro per L3–L5 |

Non è necessario che il budget (30–60k triangoli, ≤ 6–8 draw call) sia rispettato: ci aspettiamo **~112k triangoli e ~15+ draw call**. Il test serve a vedere quanto costa sul visore.

## Rischi e impatto

| Rischio | Impatto | Mitigazione |
|---|---|---|
| Le ossa facciali non si cuociono bene | Espressioni sbagliate | Si capisce in fase B, prima di proseguire; alternativa osso mascella in Three.js |
| PC con 8 GB di RAM | Crash di Blender | Si parte dalla v02 (senza capelli); DAZ chiuso; vista Solid |
| Blender MCP non disponibile | Non vedo il viewport in tempo reale | Script Python in background + render di controllo PNG; oppure riattivi l'MCP |
| 112k triangoli sul Quest | FPS bassi | È proprio quello che vogliamo misurare |
| Certificato HTTPS sul Quest | Il browser blocca la pagina | Avviso da accettare a mano; alternativa: tunnel locale o `adb reverse` (richiede installazione) |
| Licenze Daz | Distribuire il GLB non è permesso | Il GLB resta **solo locale**: niente deploy, niente repository pubblici |

## Approvazioni che ti chiedo

1. ✋ Creare la copia `lyra2_REALTIME_v00_slice.blend` e, **solo in quella**: disattivare il Subdivision ed eliminare le shape keys FACS/JCM e i driver originali dopo la cottura (regole 6 e 7).
2. ✋ Installare i pacchetti npm del viewer in `web/lyra-slice/`: `vite`, `react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/xr`, `@vitejs/plugin-basic-ssl`, più `gltf-validator` per la validazione (regola 8).
3. ✋ Come lavorare in Blender: **riattivi Blender MCP** (consigliato: vedo il viewport) oppure **script in background** lanciati da qui.
