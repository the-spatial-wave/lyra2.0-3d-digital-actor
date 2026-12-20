# Lyra 2.0 — Prompt di ripartenza: Sala di ripresa e copione da registrazione (20/12/2026)

> Supera `docs/PROMPT_RIPARTENZA_LYRA_P1_2026-12-18.md`. Prompt **leggero**: si leggono solo i file elencati qui.

## Prompt da incollare

```
Riprendiamo Lyra 2.0 (workspace C:\Users\utente\LYRA_3D_WORKSPACE, lavoro in italiano, ✅/💡/❓, report sintetici).
CONTESTO LEGGERO: leggi SOLO docs/PROMPT_RIPARTENZA_LYRA_SALA_2026-12-20.md e, se serve il dettaglio,
reports/lyra2/L8_copione_da_registrazione_2026-12-20.md.
Non aprire handoff, report vecchi, CLAUDE.md storico o Notion se non te lo chiedo. Non caricare strumenti/connettori
che non servono (servono solo: file, terminale, browser interno, e Notion solo quando chiedo di salvare).
Non ripetere verifiche già fatte. Il repository è PUBBLICO: niente push senza il mio via dopo anteprima locale e schermata.
Dimmi in 5 righe dove siamo e aspetta la mia scelta.
```

## Dove siamo (20/12, sera)

- Lavoro del 18–20/12 nel branch **`codex/lyra-p1-prova`** (27 commit sopra `main` 1e0c0d0, compreso quello di questo file). **Pubblicazione** = merge fast-forward in `main` + push → Vercel `lyra2-3d-digital-actor.vercel.app`. Si fa solo con il via dell'utente: se `git log origin/main -1` mostra il commit di questo file, è online.
- Sul sito pubblico restano nascosti (`SITE_ONLY`) scheda, copione, Volto, salvataggi ed export: funzionano solo con il server del PC.
- **Sala di ripresa** (`web/lyra-slice/test-v33.html`, server `lyra-slice-http` → http://localhost:5174/test-v33.html): monitor + schede Produzione / Volto / Repertorio + timeline. Formati 16:9 · 1:1 · 9:16, camera dell'operatore, export MP4 720×1280, «📦 Esporta GLB» animato e parlato (`docs/L8_GLB_ANIMATO_uso.md`).
- **Copione da una registrazione** («+ Nuovo copione» → 📂 Carica audio → Trascrivi e rileva pause → Apri in Produzione): fino a 10 minuti, pezzi da ≤ 28 s tagliati nelle pause, «Trascrivi questo tratto» per la voce senza parole. ✅ Provato dall'utente con il suo MP3 di 145 s (281 parole, 46 battute). Registrazioni e testi dell'utente **fuori da Git** (`public/l7a/importati/`, `public/scene/audio_*`, `public/scene/schede/audio_*`).
- **Timeline → Produzione**: clic su una parola sotto la timeline = battuta evidenziata e in vista (nel Volto si resta nel Volto per mettere la chiave). Sul telefono schede alte metà schermo e parole in un riquadro che scorre.
- Come si lavora: gesto per battuta (menu) + clic sulla parola d'aggancio → ▶ Compila e apri → 💾 Salva ripresa; poi Volto: parola → cursori → ＋ Aggiungi chiave → 💾 Salva come nuova ripresa. Un gesto per battuta: per averne di più abbassare la «pausa minima» del copione.
- ❓ Chiavi del Volto su una registrazione importata: non ancora provate. ❓ GLB animato in scena XR / Quest. ❓ Telefono vero.

## Prossime scelte (decide l'utente)

1. Lavorare sulla ripresa «setti 6 deploy» (gesti, volto) e salvarla; export MP4 / GLB.
2. 💡 Gesti proposti automaticamente dal copione (da una registrazione alla scheda con gesti già agganciati).
3. GLB animato in una scena XR e sul Quest.
4. C2 (conversazione AI): resta sospesa.

## Comandi utili

- Servizi voce (Sara 5180 + ascolto 5181): `powershell -ExecutionPolicy Bypass -File docs\scripts\L8_avvia_servizi_voce.ps1`
- Test (in `web/lyra-slice`): `node scripts/test-copione-audio.mjs` (50/50), `node scripts/test-scheda.mjs`, `node scripts/test-volto.mjs`.
- Anteprima della versione pubblica: build da una copia pulita (`git archive HEAD web/lyra-slice reports/lyra2/expr_presets reports/lyra2/hair_presets`) e `npx vite preview --config vite.http.config.js`. In anteprima compare «⚠ preset mancante» perché `vite preview` non applica le riscritture di `vercel.json` (`/__preset`): su Vercel il preset arriva (verificato 20/12).
- Report del 19–20/12: `reports/lyra2/L8_*_2026-12-19.md`, `L8_*_2026-12-20.md`. Notion: report consolidato, sezione 3nonies.
