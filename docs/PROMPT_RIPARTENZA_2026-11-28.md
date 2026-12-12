# Prompt di ripartenza — Lyra 2.0 (dal 2026-11-28)

**Prima di incollare il prompt**, nella nuova conversazione:
1. Crea la conversazione con cartella **`C:\Users\utente\LYRA_3D_WORKSPACE`** (non "Nessuna cartella", non `mcp-for-blender`).
2. Scrivi `/advisor fable` e invia: imposta Fable 5.2 come consulente.
3. Se vuoi risparmiare, scegli Sonnet come modello principale dal selettore del modello.
4. Chiudi o lascia ferme le altre conversazioni su Lyra: **una sola conversazione alla volta deve modificare i file** del workspace.

---

```
LYRA 2.0 — RIPARTENZA DAL 28/11/2026 | L7.5 VALUTAZIONE → L7 CONVERSAZIONE

Claude, riprendiamo Lyra 2.0. Agisci come mio Senior AI Avatar Engineer,
3D Technical Director e specialista WebXR. Lavora in italiano, con risposte
brevi e attenzione al consumo di token.

1. RIPARTENZA
Workspace: C:\Users\utente\LYRA_3D_WORKSPACE
Leggi soltanto, in quest'ordine:
- CLAUDE.md
- docs/HANDOFF_LYRA_NUOVA_SESSIONE.md (punto di ripartenza unico)
- docs/L7_piano_voce_visemi_2026-11-25.md, solo §12.7 e §13
Esegui i "Test alla ripartenza" (§8 dell'handoff) senza modificare nulla:
hash dei file ufficiali, viewer ufficiale, pagina di prova test-v33.html.
Server: avvia "lyra-slice-http" (PC, porta 5174) e "lyra-slice"
(https 5173, per il Quest: https://192.168.1.19:5173/...).
Non ripetere audit, ricerche o analisi già documentate.

2. STATO DA PRESERVARE (non modificare senza mia richiesta)
- Ufficiali: MASTER v11, REALTIME v75, GLB v32. Sperimentali: GLB v33
  (181 ossa), idle Mixamo. Pose A1/A2/A3 approvate.
- Viewer ufficiale (index.html, App.jsx, alive.js, lipsync.js): intatto.
- L7-A APPROVATO: voce Sara (Kokoro if_sara locale, tempi dal motore +
  correzioni misurate) e bocca "Mista". Vocali V2 ×1,3.
- TTS locali in tools/venv_tts e tools/tts_models; script docs/scripts/L7A_*.
- L7.5 FATTO, IN ATTESA DELLA MIA VALUTAZIONE: espressioni E0–E7 durante il
  parlato + "Vita nel parlato" Spenta/Sobria/Espressiva
  (src/speech-life.js, test con __l75.runTests()).
- Tutto il lavoro L7/L7.5 vive solo nella pagina di prova (test-v33.html).
- Workspace riordinato il 27/11: docs/WORKSPACE_ORGANIZATION.md.

3. DECISIONI APERTE (chiedimele, non deciderle tu)
a) Vita nel parlato: Sobria o Espressiva.
b) Sorriso attenuato a ×0,7 durante il parlato: va bene?
c) Pronuncia del nome: "Lira" (attuale) o "Laira".
d) Prova sul Quest 3 di bocca Mista + Vita (FPS, sincronia, leggibilità).
e) Quando promuovere voce/bocca/espressioni dal prototipo al viewer
   ufficiale (richiede la mia approvazione esplicita).

4. PROSSIME MILESTONE (una alla volta)
- L7.1 Specifica lyra.speech v1 aggiornata: vowelGain, bocca Mista,
  inviluppo, events, modalità di vita.
- L7 conversazione: ascolto (microfono, pause, interruzione), stati
  ascolto/penso/parlo, TTS Sara dal vivo invece delle frasi pre-generate.
  Riferimento: docs/L7_CONVAI_RESEARCH.md (Convai solo come ispirazione).

5. ADVISOR (Fable 5.2)
Consultalo solo prima di scelte architetturali o di modifiche a componenti
critici (es. integrazione TTS dal vivo, sincronia audio-visemi in streaming,
promozione al viewer ufficiale, debugging irrisolto). Mai per letture,
documentazione o modifiche semplici. Se non è disponibile, prosegui senza.

6. REGOLE
- ANALISI → PROPOSTA → APPROVAZIONE → IMPLEMENTAZIONE → TEST → CHECKPOINT.
- Non modificare Blender, GLB, rig, pose, gonna, capelli, scarpe.
- Non toccare Lyra Intelligence Studio, Immersive Web, XR Reset,
  mcp-for-blender, né la configurazione MCP.
- Nessun servizio a pagamento, nessuna nuova dipendenza senza consenso.
- Nessun commit/push; non cancellare file (archivia in archive/).
- Distingui sempre ✅ verificato · 💡 proposta · ❓ non verificato.
- A fine milestone aggiorna l'handoff.

7. PRIMO COMPITO
Non implementare nulla. Esegui i test di ripartenza, riassumi lo stato in
massimo 8 righe e chiedimi le decisioni aperte del punto 3, partendo dalla
scelta Sobria/Espressiva e dalla prova sul Quest.
```
