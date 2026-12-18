# Lyra 2.0 — Git e backup (12/12/2026)

## Repository
- **Repository Git locale** creato il 12/12/2026 nella radice di `C:\Users\utente\LYRA_3D_WORKSPACE` (branch `main`). Prima di questa data il workspace non era versionato e non esisteva un repository Lyra in nessun'altra cartella (Studio, XR Reset e Immersive Web sono progetti separati: non usarli per Lyra).
- **Remote pubblico (18/12/2026)**: `origin` = https://github.com/the-spatial-wave/lyra2.0-3d-digital-actor (account the-spatial-wave, creato dall'utente). **Tutto ciò che si committa e si pusha è pubblico**: niente segreti, chiavi o dati personali nei file versionati.
- **Sito online (Vercel, 18/12/2026)**: progetto `lyra2-3d-digital-actor` del team The Spatial Wave, collegato al repository, cartella `web/lyra-slice`, deploy automatico a ogni push su `main`.
  - Indirizzo pubblico: https://lyra2-3d-digital-actor.vercel.app = pagina delle riprese **v36** (anche `/test-v33.html`); il vecchio viewer v32 è su `/viewer-v32.html`. Lo scambio avviene solo nella build (`static-presets.js`): in sviluppo `index.html` resta il viewer v32. Gli indirizzi generati per singolo deploy restano protetti dal login Vercel (impostazione predefinita del team, non modificata).
  - Build: `static-presets.js` copia i preset (`reports/lyra2/expr_presets`, `hair_presets`) in `dist/presets/` e toglie dalla build i GLB storici; `vercel.json` riscrive `/__preset?name=…` e `/__hairpreset?name=…` sui file statici. Online sono **in sola lettura**: salvataggio dei preset, diagnosi FPS, Esporta video, Sara dal vivo (C0) e ascolto (C1) funzionano solo con il server del PC.
  - Licenze: l'utente ha dichiarato il 18/12 di avere la licenza Interactive per gli asset DAZ (Kat G9, capelli dForce) che compongono i GLB pubblicati.
- GLB versionati (dal 18/12, solo quelli del sito): `public/lyra2_quest3_v36_L8_signature.glb`, `public/lyra2_quest3_v32_L4_scarpe_asse.glb`, `public/lyra2_anim_idle_mixamo_v01.glb`, più le texture `public/v5/`. Gli altri GLB restano esclusi. Con LFS si potranno aggiungere in seguito altri GLB e i `.blend`.
- Identità locale del repository: `utente (Lyra 2.0) <utente@lyra-pc.local>` (solo in `.git/config`; da cambiare con `git config user.name/user.email` se si vuole).
- Versionati (~108 MB): codice e scene del viewer (`web/lyra-slice/src`, `public/scene`, `public/l7a`, backup dei sorgenti), preset (`reports/lyra2/expr_presets`, `hair_presets`), report `.md` e mosaici, Making of (`reports/lyra2/making_of`), documenti e script (`docs/`), `CLAUDE.md`.
- Esclusi dal `.gitignore` (restano **solo sul PC**): `blender/`, `daz/`, `exports/`, `references/`, `archive/`, `tools/`, ogni `*.glb` / `*.blend` / video, `reports/lyra2/video/`, `reports/lyra2/diag/`, `reports/lyra2/screens/` (343 MB di schermate di lavoro), `node_modules`, `dist`.

## Asset che esistono solo sul PC (nessuna copia di backup trovata)
`Documents\BACKUP_ASUS` contiene solo lo Studio; `Documents\Lyra_Assets` contiene solo i capelli MASTER. Nessuna destinazione di backup per Lyra 2.0.

| Asset | Percorso | Dimensione |
|---|---|---|
| GLB v36 (base di lavoro) | `exports/glb/quest3/lyra2_quest3_v36_L8_signature.glb` (+ copia in `web/lyra-slice/public/`) | 8,9 MB |
| GLB v33–v35b | `exports/glb/quest3/` (+ copie in `public/`) | 7,5–8,9 MB ciascuno |
| REALTIME v84 Signature (sorgente della v36) | `blender/realtime/lyra2_REALTIME_v84_signature_smile.blend` | 17,5 MB |
| REALTIME v83 (sorgente della v35) | `blender/realtime/lyra2_REALTIME_v83_v35_da_v78.blend` | 17,5 MB |
| MASTER v11 | `blender/master/lyra2_MASTER_v11_pelle.blend` | 73 MB |
| Capelli MASTER | `Documents\Lyra_Assets\Lyra_Capelli_RosaPerla.blend` | — |
| Video esportati e del Quest | `reports/lyra2/video/`, `Desktop\VARIEEE\*.mp4` | 71 MB + |
| Texture e riferimenti | `exports/glb/textures_*`, `references/` | ~2,6 GB |

💡 Consiglio: copiare almeno GLB v36, REALTIME v84, MASTER v11 e `Lyra_Capelli_RosaPerla.blend` su un disco esterno o su un cloud a scelta dell'utente.
