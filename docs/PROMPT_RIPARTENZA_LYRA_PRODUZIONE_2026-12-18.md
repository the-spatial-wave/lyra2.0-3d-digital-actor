# Lyra 2.0 — Prompt di ripartenza: scheda di produzione (18/12/2026)

> Supera `docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-17.md` (tutti i suoi punti aperti sono chiusi, tranne le spalle non comandabili). Contesto: `CLAUDE.md` §10 → report `reports/lyra2/L8_sito_pubblico_pannello_2026-12-18.md` → proposta `docs/L8_SCHEDA_PRODUZIONE_proposta_2026-12-18.md`.

## Prompt da incollare

```
Riprendiamo Lyra 2.0 (workspace C:\Users\utente\LYRA_3D_WORKSPACE, istruzioni CLAUDE.md v2, lavoro in italiano).
Leggi docs/PROMPT_RIPARTENZA_LYRA_PRODUZIONE_2026-12-18.md e docs/L8_SCHEDA_PRODUZIONE_proposta_2026-12-18.md.
Non ripetere verifiche già concluse. Risparmia crediti, report sintetico, ✅/💡/❓.
Ricorda: il repository è PUBBLICO e ogni push va online su Vercel.
Dimmi in poche righe dove siamo e aspetta la mia scelta fra P1 (scheda + Compila), P2 (regolazioni) e P3 (archivio a parte).
```

## Stato al 18/12 (non ripetere)

| Elemento | Stato |
|---|---|
| GLB v36 + V4.1 + V5.2 + `v1_ok_rifinito` | configurazione di ripresa, invariata |
| Regia B, R2 v6 «Mi presento», saccadi 0,08 s | ✅ approvate sul Quest (17–18/12) |
| FPS Quest | R2 v6 66,5 · catalogo B 74,1 (report `L8_FPS_Quest_scene_2026-12-18.md`) |
| Repository pubblico + sito Vercel | ✅ `github.com/the-spatial-wave/lyra2.0-3d-digital-actor` · `https://lyra2-3d-digital-actor.vercel.app` (home = v36) |
| Camera senza inquadrature dal basso | ✅ PC e online |
| Pannello responsive, editor sul cellulare | ✅ PC, cellulare emulato, online |
| Espressioni / Pose / Gesti a tendina (regia B) | ✅ PC e online; VR: gesti nella scheda Pose ❓ Quest |

## In attesa di decisione

1. **P1** scheda di produzione + «Compila» con il testo di esempio (gesti agganciati alle parole, tempi dalla voce di Sara).
2. **P2** regolazioni nel pannello (tendine, ±0,1 s, versioni numerate).
3. **P3** archivio spostato in una pagina a parte (l'utente trova confusa la parte dall'Archivio in giù).
4. Spalle non comandabili (rig senza clavicole nelle pose): aperto.

## Note tecniche

- Server: `lyra-slice` (https 5173, Quest `https://192.168.0.23:5173`) e `lyra-slice-http` (http 5174, PC). Voce Sara: server locale `docs/scripts/L7C0_sara_server.py` (porta 5180, proxy `/tts`, `/l7a/live`).
- Scena parlata di riferimento: `public/scene/scena02_r2_sig_presento_v6.json` (traccia `parlato` con `clip: scene:scena02`, audio + timeline in `public/l7a/scene/`).
- Build: `static-presets.js` (GLB del sito, preset, home v36); `vercel.json` (riscritture dei preset). In build `import.meta.env.PROD` nasconde l'archivio non pubblicato.
- Git: remote `origin` pubblico, push = deploy (`docs/GIT_E_BACKUP.md`).
