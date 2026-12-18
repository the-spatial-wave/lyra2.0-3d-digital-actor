# Lyra 2.0 — Prompt di ripartenza: scheda di produzione P1 (18/12/2026, mattina)

> Supera `docs/PROMPT_RIPARTENZA_LYRA_PRODUZIONE_2026-12-18.md`. Prompt **leggero**: si leggono solo i file elencati qui.

## Prompt da incollare

```
Riprendiamo Lyra 2.0 (workspace C:\Users\utente\LYRA_3D_WORKSPACE, lavoro in italiano, ✅/💡/❓, report sintetici).
CONTESTO LEGGERO: leggi SOLO docs/PROMPT_RIPARTENZA_LYRA_P1_2026-12-18.md e reports/lyra2/L8_scheda_P1_2026-12-18.md.
Non aprire handoff, report vecchi, CLAUDE.md storico o Notion se non te lo chiedo. Non caricare strumenti/connettori
che non servono (servono solo: file, terminale, browser interno, e Notion solo quando chiedo di salvare).
Non ripetere verifiche già fatte. Non fare push (il repository è pubblico).
Dimmi in 5 righe dove siamo e aspetta la mia scelta.
```

## Dove siamo (18/12)

- Branch **`codex/lyra-p1-prova`** (da `main` 1e0c0d0 + commit Codex `cfc7878` «scheda di produzione minima»). Niente push.
- **P1 provata sul PC ✅**: voce di Sara per «Oggi ti propongo una prova» (2,12 s); gesto «Ti propongo» agganciato a «propongo» → ripresa `prova_propongo_scheda_v1`, poi a «prova» (stessa voce) → `prova_propongo_scheda_v2`; dopo il riavvio del server la v2 si riapre da «riprese salvate». Voce, camera e occhi identici fra v1 e v2; cambiano corpo, volto, testa.
- **Video**: `reports/lyra2/video/lyra2_prova_propongo_scheda_v2_2026-12-18-08-14-04.mp4` (5,29 s audio = video). Il primo export (`…08-12-30.mp4`) è incompleto (3,7 s di immagine): si può cancellare. Regola: **riprodurre la scena una volta prima di esportare**.
- File non tracciati (non committati): `public/l7a/scene/prova_propongo.wav` + `.timeline.json`, `public/scene/prova_propongo_scheda_{prova,v1,v2}.json`.
- ❓ Non visti: il video a occhio, il Quest.

## Prossime scelte (decide l'utente)

1. Giudizio della v1/v2 e del video → se ok, commit locale sul branch e poi unione in `main` (= pubblicazione).
2. **P2**: tabella completa nel pannello (più battute, ±0,1 s, espressioni per battuta).
3. **P3**: archivio in una pagina a parte.

## Comandi utili

- Voce di una scheda: `tools\venv_tts\Scripts\python.exe -I docs\scripts\L8_SP_sara_scheda.py web\lyra-slice\public\scene\schede\<id>.scheda.json`
- Server PC: `lyra-slice-http` (http 5174) → `http://localhost:5174/test-v33.html` → 🛠 Strumenti di produzione → 📝 Scheda.
- Controlli automatici: `node scripts/test-scheda.mjs` (in `web/lyra-slice`).
