# L8 — GLB animato e parlato dalla Sala di ripresa (20/12/2026)

Branch `codex/lyra-p1-prova`, commit locale, **niente push**. Come si usa: `docs/L8_GLB_ANIMATO_uso.md`.

## Richiesta e scelte dell'utente
- Richiesta: «mi manca solo l'esportazione del glb animato e parlato per inserimento in scene xr».
- Scelte:
  - **GLB completo**: Lyra più l'animazione, con la voce accanto;
  - **capelli come nella Sala**;
  - un **pulsante che esporta la ripresa aperta**, una alla volta, anche per le registrazioni future;
  - prova sulla «Visita allo studio» v4.

## Come funziona
- **Registrazione**: «📦 Esporta GLB» (Produzione) riproduce la ripresa dall'inizio alla fine in tempo reale, come l'export video.
  - Dopo ogni disegno legge rotazione, posizione e scala di tutti i 193 nodi del GLB in uso e i pesi di tutti i morph.
  - È il risultato finale di tutti gli strati: scena, gesti, vita, respiro, sguardo, labiale, chiavi del volto.
  - Il campionamento è riportato a 30 fps: slerp per le rotazioni, lineare per il resto.
  - Nodi e oggetti si collegano con le associazioni del GLTFLoader, non con i nomi.
- **Sguardo**: durante la registrazione occhi e testa seguono uno **spettatore fermo** (occhi a 1,6 m dal pavimento, 1,8 m davanti a Lyra), non la camera del monitor che si muove. Unica modifica alla pagina: `alive()` riceve `window.__glbCam` quando è impostato.
- **Pause del disegno**: se due campioni distano più di 0,1 s, la registrazione si ripete da sola, fino a 3 tentativi, e si tiene quella con la pausa più breve. Prima di partire attende 10 fotogrammi regolari.
- **Scrittura** (`glb-save.js`, `/__glb`, solo server di sviluppo): con glTF-Transform 4.5.1 legge una **copia** del GLB in uso (v36) e aggiunge:
  - 1 animazione: solo i canali che si muovono o differiscono dal riposo;
  - i capelli della Sala: geometria con l'acconciatura `v1_ok_rifinito` (+11 copie di card, 111.549 vertici) e mappe V5.2 (colore, normal, ORM), alfa MASK 0,1, metallicFactor 0;
  - extras `lyra`.

  Poi riscrive il file con meshopt, senza toccare mesh, ossa e texture originali.
- **Voce**: WAV lungo quanto la ripresa, con ogni battuta al suo istante, accanto al GLB.
- **Manifesto**: un JSON con battute, tracce, registrazione e cose non comprese.
- **Nomi**: `exports/glb/anim/lyra2_<modello>_<ripresa>_anim_vNN.*`, numerati e mai sovrascritti (flag `wx`). `exports/` è fuori da Git.
- Sul sito pubblico il pulsante non c'è, perché manca il server. Nel pacchetto compilato resta solo il controllo `window.__glbCam`, che lì vale sempre null.

## Prova sulla v4 (`visita_studio_scheda_v4`, 10,07 s)

| | Risultato |
|---|---|
| File | `lyra2_v36_visita_studio_scheda_v4_anim_v02.glb` 9,58 MB + `.wav` 0,97 MB + `.json` |
| Registrazione | 2° tentativo: 1075 campioni (~107 al secondo), **0 pause**. Il 1° tentativo aveva una pausa ed è stato ripetuto da solo |
| Animazione | 304 fotogrammi (30 fps), 47 rotazioni (braccia e dita, spalle, collo, testa, occhi, spine2–4) + 8 mesh con pesi dei morph; 0 posizioni e scale |
| glTF Validator | ✅ **0 errori**, 22 avvisi: i 21 del v36 + 1 tangente generata per la normal map dei capelli |
| Reimportazione | ✅ GLTFLoader + MeshoptDecoder in una scena three.js pulita, senza Sala: ossa uguali ai campioni entro **0,04°** (i nodi lasciati a riposo hanno uno scarto < 0,05°), morph entro **0,00001** su 44 istanti |
| Labiale | ✅ mesh della testa `Genesis9`: chiusa a 0,5 s; massima apertura a 5,2 s (`viseme_aa` 0,53, denti visibili): `screens/L8_glb_animato_bocca_v4_2026-12-20.jpg`. Sulle carte delle sopracciglia (stessi visemi): ferma prima di 1,4 s, aperta in 193 fotogrammi su 259 dopo |
| Esempio d'uso | ✅ WAV + animazione avanzano insieme (scarto 0); secondo ascolto corretto. Il primo esempio (`LoopOnce` + `mixer.setTime`) restava fermo al secondo ascolto: corretto nella guida |
| Voce | ✅ WAV 48 kHz mono, 10,070 s, voce da **1,43 s** (battuta a 1,4 s) |
| A occhio | ✅ `screens/L8_glb_animato_reimport_v4_2026-12-20.jpg`: gesti a 2,3 s e 4,9 s, capelli V5.2 con acconciatura, volto a 3,2 s e 7,9 s |
| Build e test | build 0 · test-volto 48/48 · test-scheda senza ❌ |

## Seconda prova: ripresa senza voce e lunga («Catalogo regia B», `gesti_v36b_regia_catalogo_saccadi`, 39 s)
- ✅ `lyra2_v36_gesti_v36b_regia_catalogo_saccadi_anim_v01.glb`, 10,2 MB: 1171 fotogrammi, 50 canali, nessun WAV perché la ripresa non ha voce.
- ✅ glTF Validator: 0 errori.
- ✅ Reimportata: ossa uguali ai campioni entro 0,044°.
- ⚠ Registrata con il pannello del browser nascosto, che rallenta il disegno: 3 tentativi, tenuto il migliore, con 2 pause di 0,11 s al massimo. Con la Sala in primo piano le pause non ci sono (v4, 2° tentativo).

- `…_anim_v01` (primo export, prima dei tentativi automatici) ha una pausa del disegno di **0,32 s a 5,8 s**: lì labiale e gesto sono interpolati. **Da scartare**: vale la v02.
- ❓ Non provato sul Quest né dentro un'altra app XR.
- ❓ Altri motori (Babylon, Unity glTFast): servono `EXT_meshopt_compression`, `KHR_mesh_quantization` ed `EXT_texture_webp`.

## Non compreso nel GLB
Va ricreato nella scena che lo ospita:
- luci della Sala (V4.1) e tone mapping AgX 1,1;
- riflesso degli occhi ×4;
- alpha-to-coverage dei capelli (nel GLB: taglio dell'alfa 0,1);
- la voce, che sta nel WAV accanto: avviarla insieme all'animazione e far seguire all'animazione l'orologio dell'audio, vedi `docs/L8_GLB_ANIMATO_uso.md`.

## Limiti
- Lo sguardo è cotto verso uno spettatore fermo: se chi guarda si sposta, Lyra non lo segue. 💡 Uno sguardo dal vivo nella scena XR richiederebbe di lasciare occhi e testa al codice di quella scena.
- La registrazione è in tempo reale: la parte casuale degli strati di vita (sbattere le palpebre, micro-saccadi) cambia a ogni export.
