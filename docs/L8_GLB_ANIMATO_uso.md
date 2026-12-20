# Lyra 2.0 — GLB animato e parlato: come si esporta e come si usa in una scena XR

> 20/12/2026 · Sala di ripresa (`web/lyra-slice/test-v33.html`, solo server di sviluppo del PC) · report `reports/lyra2/L8_glb_animato_2026-12-20.md`

## Esportare

1. Apri la ripresa nella Sala: una qualsiasi, anche quelle salvate in futuro.
2. Se hai ritoccato il volto, prima salvala con «💾 Salva come nuova ripresa».
3. Vai in **Produzione** → **📦 Esporta GLB**.
4. La ripresa si riproduce una volta dall'inizio alla fine, in tempo reale e con la voce. Il pannello deve restare visibile.
5. Se il disegno si ferma per più di 0,1 s, la registrazione riparte da sola, fino a 3 tentativi.

I file vanno in `exports/glb/anim/`, sono numerati e non vengono mai sovrascritti:

| File | Contenuto |
|---|---|
| `lyra2_<modello>_<ripresa>_anim_vNN.glb` | Lyra + 1 animazione (corpo, testa, sguardo, volto, labiale, chiavi del volto) a 30 fps |
| `…_anim_vNN.wav` | voce della ripresa, lunga quanto l'animazione: le battute sono già al loro istante |
| `…_anim_vNN.json` | durata, fps, battute, tracce animate, cose non comprese |

Il GLB è una **copia del GLB v36** con mesh, ossa, morph e texture invariate, compressione meshopt e texture WebP comprese. I capelli sono come nella Sala: acconciatura `v1_ok_rifinito` e mappe V5.2, con il taglio dell'alfa a 0,1.

**Sguardo:** Lyra guarda uno spettatore fermo in piedi davanti a lei, con gli occhi a 1,6 m dal pavimento e a 1,8 m di distanza. Mettila nella scena in modo che chi guarda stia più o meno lì.

**Non compresi**, perché non possono stare in un GLB, si ricreano nella scena:
- luci e ombre della Sala (luce V4.1);
- tone mapping AgX;
- riflesso degli occhi ×4;
- alpha-to-coverage dei capelli.

## Usare il GLB in una scena three.js / WebXR

La voce è un file a parte: il glTF non ha un audio che i browser dei visori leggano. Per tenerli a tempo, l'animazione segue l'orologio dell'audio.

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';   // OBBLIGATORIO: il GLB è compresso meshopt

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const gltf = await loader.loadAsync('lyra2_v36_visita_studio_scheda_v4_anim_v02.glb');
const lyra = gltf.scene;
lyra.position.set(0, 0, -1.8);                  // Lyra guarda verso +Z: lo spettatore sta davanti, a ~1,8 m
lyra.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });   // le braccia escono dal volume di riposo
scene.add(lyra);

const clip = gltf.animations[0];
const mixer = new THREE.AnimationMixer(lyra);
const action = mixer.clipAction(clip);
action.play();                                   // lasciare il loop predefinito: il tempo lo decide l'audio (vedi sotto)

const voce = new Audio('lyra2_v36_visita_studio_scheda_v4_anim_v02.wav');
// l'audio parte solo dopo un gesto dell'utente (clic, grilletto del controller): avvio da un pulsante
startButton.onclick = () => { voce.currentTime = 0; voce.play(); };

renderer.setAnimationLoop(() => {
  action.time = Math.min(voce.currentTime, clip.duration - 0.001);   // un solo orologio: labiale sempre a tempo con la voce
  mixer.update(0);
  renderer.render(scene, camera);
});
// NON usare LoopOnce + clampWhenFinished con mixer.setTime(): a fine clip l'azione va in pausa e al secondo ascolto Lyra resta ferma.
```

Con React Three Fiber, `useGLTF(url)` di drei decodifica già il meshopt. Con `useAnimations(animations, ref)` prendi l'azione, poi in `useFrame` fai come sopra: `action.time = …` seguito da `mixer.update(0)`.

Altri motori come Babylon.js, A-Frame, Unity (glTFast) e Blender caricano il GLB se supportano `EXT_meshopt_compression`, `KHR_mesh_quantization` ed `EXT_texture_webp`. ❓ Finora l'ho provato solo con three.js.

## Verificato (20/12, ripresa `visita_studio_scheda_v4`)

- ✅ glTF Validator: 0 errori. I 22 avvisi sono quelli del v36, più la tangente generata per la normal map dei capelli.
- ✅ Reimportato in una scena three.js pulita, senza la Sala:
  - ossa uguali ai campioni entro 0,04°;
  - morph uguali entro 0,00001;
  - labiale attivo dopo la battuta a 1,4 s, bocca chiusa prima;
  - gesti visibili a 2,3 s e 4,9 s.
- ✅ WAV: 48 kHz mono, 10,07 s, la voce parte a 1,43 s (battuta a 1,4 s).
- ✅ Labiale sulla mesh della testa (`Genesis9`): bocca chiusa a 0,5 s; a 5,2 s `viseme_aa` 0,53, bocca aperta con i denti visibili (`reports/lyra2/screens/L8_glb_animato_bocca_v4_2026-12-20.jpg`).
- ✅ Esempio di codice provato nella pagina:
  - l'audio WAV muto e l'animazione avanzano insieme (0,36 → 1,57 s, scarto 0);
  - al secondo ascolto il braccio torna nella stessa posa (con `LoopOnce`/`setTime` invece restava fermo).
- ✅ Seconda prova su una ripresa senza voce e lunga, «Catalogo regia B» (39 s): validator 0 errori, reimport OK, nessun WAV.
- Tieni la Sala in primo piano durante l'export: con la finestra coperta il disegno rallenta e la registrazione si ripete.
- ❓ Sul Quest e in un'altra app XR non è ancora provato.
