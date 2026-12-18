# Lyra 2.0 — Prompt di ripartenza: Gesture dopo la regia B (17/12/2026)

> Supera `docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-12.md`. Contesto: `CLAUDE.md` §10 → report `reports/lyra2/L8_GESTURE_v36b_regia_2026-12-17.md` e `L8_GESTURE_v36_sei_pose_2026-12-14.md` (§6) → Notion "Making of Lyra 2.0".

## Prompt da incollare

```
Riprendiamo Lyra 2.0 (workspace C:\Users\utente\LYRA_3D_WORKSPACE, istruzioni CLAUDE.md v2, lavoro in italiano).
Leggi docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-17.md e il report reports/lyra2/L8_GESTURE_v36b_regia_2026-12-17.md.
Non ripetere verifiche già concluse. Risparmia crediti, report sintetico, ✅/💡/❓.
Stato: regia B (Presenza B + cinque gesti v36b con sguardo, testa e volto) e R2 «Mi presento» v4 con Sara APPROVATE il 17/12 dopo la prova sul Quest.
Dimmi in poche righe dove siamo e proponimi il passo successivo fra i punti aperti, poi aspetta la mia scelta.
```

## Stato al 17/12 (non ripetere)

| Elemento | Stato |
|---|---|
| GLB v36 + luce V4.1 + capelli V5.2 + `v1_ok_rifinito`, tutù rigido | configurazione di ripresa, invariata |
| `public/scene/gesti.json` | pose `G36_*`/`G36b_*`, gesti `v36_*`/`v36b_*` (backup `backup/gesti_pre_v36b_regia_2026-12-17.json`) |
| Catalogo **regia B** `gesti_v36b_regia_catalogo.json` (39 s) | ✅ approvato (PC + Quest). Presenza B = partenza e rientro |
| R2 di prova **v4** `scena02_r2_sig_presento_v4.json` | ✅ approvata: sguardo caldo su «Mi presento», cenno su «Ly», rilascio dopo «Lyra», Signature Smile 70% finale. Postura R22 |
| Preset `LYRA_v36b_sguardo_caldo`, `_sopracciglio`, `_pensa` (senza bocca), `_accenno_sorriso` (con bocca, solo scene mute) | ✅ |
| Catalogo v3, R2 v3, SCENA 01, R2 Signature, provino 1 | intatti |
| Pulsanti 🎬 della pagina di prova | puntano ancora a catalogo v3 / R2 v3 |
| Tavola e clip | `reports/lyra2/L8_GESTURE_v36b_regia_tavola_2026-12-17.jpg`, `reports/lyra2/video/L8_GESTURE_v36b_regia_catalogo_2026-12-17.mp4` (1080×1920) |

## Punti aperti (decide l'utente)

1. ~~Puntare i pulsanti 🎬 su catalogo B / R2 v4~~ ✅ fatto il 17/12 sera (anche nella scheda Scene del pannello VR), approvato sul Quest il 18/12. Report `reports/lyra2/L8_lettore_interp_pulsanti_2026-12-17.md`.
2. ~~R2 su **Presenza B**~~ ✅ 18/12: R2 v5 `scena02_r2_sig_presento_v5.json` (stessi tempi della v4) APPROVATA sul Quest; sostituisce la v4 nei pulsanti 🎬 del PC e del pannello VR (v4 con `?scene=`). Report `L8_R2_v5_presenza_B_2026-12-18.md`. Prima: R2 su Presenza B invece di R22 (richiede nuova traiettoria di salita da Presenza B e nuova misura con Sara).
3. ~~**Difetto del lettore**~~ ✅ 17/12 sera: correzione APPROVATA dopo la prova A/B sul Quest e resa predefinita (riprovata e approvata sul Quest il 18/12) (v1 solo con `?interp=1`). Report `L8_lettore_interp_pulsanti_2026-12-17.md`. Durata degli spostamenti di sguardo: ✅ 18/12 saccadi di 0,08 s APPROVATE sul Quest: R2 di riferimento = v6 `scena02_r2_sig_presento_v6.json`, catalogo = `gesti_v36b_regia_catalogo_saccadi.json` (pulsanti PC e VR). Report `L8_sguardo_saccadi_2026-12-18.md`. Prima: `src/l8-scene-player.js` (`headAt`/`eyesAt`): una chiave assente nell'azione precedente salta subito al nuovo valore (scatto di un fotogramma; es. cenno della R2 v3 a 2,80). Correggerlo ammorbidisce anche le scene approvate: decisione separata, con backup e confronto A/B.
4. ~~FPS sul Quest della regia B non misurati~~ ✅ 18/12 «▶ Test scene» (Debug VR): R2 v6 66,5 FPS (min 30, p95 18 ms), catalogo B saccadi 74,1 (min 31, p95 16,3), come le misure precedenti; 72 FPS costanti non raggiunti (già dal 04/12). Report `L8_FPS_Quest_scene_2026-12-18.md`.
5. Le spalle non sono comandabili (rig senza clavicole nelle pose).

## Note tecniche utili

- Server: `lyra-slice` (https 5173, Quest `https://192.168.0.23:5173`) e `lyra-slice-http` (http 5174, PC). Scena: `test-v33.html?scene=<nome>`.
- Cattura deterministica senza fotogrammi persi: seek del lettore + orologio della pagina (`performance.now`) che avanza di 1/30 s per fotogramma, render 1080×1920, POST a `/__video`; montaggio con `tools/venv_stt` (PyAV). Tenere la scheda del pannello in primo piano (in secondo piano si ferma).
- Dal 18/12, nelle scene nuove ogni spostamento di sguardo (traccia occhi, `tipo: sguardo`) = saccade `dur` 0,08, `ease` «uscita»; la testa resta più lenta (0,2–0,6 s).
- Dal 17/12 sera il lettore interpreta da solo una chiave assente come 0 (niente più scatti); le chiavi a 0 scritte nelle scene restano valide.
- Git: solo commit locali, nessun remote.
