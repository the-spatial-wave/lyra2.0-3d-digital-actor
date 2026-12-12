# Prompt di ripartenza — Lyra 2.0 (dal 2026-12-03)

**Prima di incollare il prompt**, nella nuova conversazione:
1. Apri la conversazione con la cartella **`C:\Users\utente\LYRA_3D_WORKSPACE`**.
2. **Prossima sessione (decisa il 03/12): Fable come modello principale** (selettore del modello nell'app), per il raffinamento artistico del volto in Blender.
3. **Una sola conversazione alla volta** deve modificare il workspace: chiudi o lascia ferme le altre.
4. Stato in Notion: https://app.notion.com/p/42bd9cb0aa008107bc4dc3e24195fc84
5. Se servono voce o ascolto, apri due terminali e avvia i servizi (vedi §I.3 del report consolidato). Altrimenti tienili spenti per lasciare RAM libera.

---

```
LYRA 2.0 — RIPARTENZA DAL 03/12/2026 | COMPLETAMENTO DELL'ATTRICE DIGITALE

Claude, riprendiamo Lyra 2.0. Agisci come Senior AI Avatar Engineer,
3D Technical Director e specialista WebXR. Italiano, risposte brevi,
attenzione ai token. Distingui ✅ verificato · 💡 proposto · ❓ non verificato.

1. LEGGI SOLTANTO, IN QUEST'ORDINE
- CLAUDE.md
- docs/HANDOFF_LYRA_NUOVA_SESSIONE.md
- reports/lyra2/LYRA_2.0_REPORT_CONSOLIDATO_2026-12-03.md
  (sezioni 0, G, H, I.6; il resto solo se serve)
Non rileggere i report storici, non ripetere audit, benchmark o ricerche già
documentati. Controlla solo gli hash dei file ufficiali (handoff §2).

2. DIREZIONE DEL PROGETTO (decisa il 03/12)
- C2 "cervello conversazionale" è SOSPESA (non eliminata). Non riattivarla.
- Obiettivo: finire Lyra come ATTRICE DIGITALE che interpreta script con
  voce, lip-sync, emozioni, sguardo, testa, gesti, corpo, tutto sincronizzato.
- Lyra Intelligence Studio = REGISTA (script, scene, timeline, regia,
  inquadrature, video). Lyra 2.0 = ATTRICE. Collegamento futuro via
  contratto strutturato, solo ad avatar completato.
  Non aprire né modificare il workspace dello Studio. Non costruire qui un
  Video Studio o uno Scene Planner.

3. STATO DA PRESERVARE (non modificare senza mia richiesta)
- Ufficiali: MASTER v11, REALTIME v75, GLB v32. Sperimentale: GLB v33
  (181 ossa, base per i gesti). Pose A1/A2/A3 + idle approvate.
- Viewer ufficiale (index.html, App.jsx, alive.js, lipsync.js): intatto.
  Nessuna promozione senza mia approvazione.
- Approvati nella pagina di prova (test-v33.html): voce Sara, bocca Mista,
  vocali V2 ×1,3; Human blink (passo 1); volto (passo 2, provvisorio);
  Video 1 — Distanza (3a, preferita); bocca emotiva (3b, provvisorio);
  C1 ascolto per l'uso immersivo.
- In valutazione: C0 (Sara da testo libero, Quest non provato).
- File protetti: lipsync-it.js, speech-life.js, human-face.js, alive.js,
  App.jsx, lipsync*.js. Nessuna modifica senza autorizzazione.

4. APERTI DA NON DIMENTICARE (non correggerli senza mia richiesta)
- Bug C1: trascrizione distorta dopo l'uscita dalla VR (ascolto da non toccare).
- ɪ non mappato e clip dal vivo mai liberate (lipsync-it.js, protetto).
- Kokoro fp16 con NaN gestiti da ripiego; fp32 timestamped non scaricato.
- Sobria/Espressiva da scegliere; 3b e C0 da provare sul Quest.

4b. L8 PERFORMANCE 01 (video 5, GLB v33, solo pagina di prova) — stato al 03/12
- P01-0 pose statiche: FATTO. Scelte: apertura P01_B1_R22, pensosa P01_B3_a.
- P01-1 volto su comando: FATTO, approvato tecnicamente. Occhiolino e
  sorriso asimmetrico convincenti. Raffinamento del sorriso (report P01-1
  §7–8): l'artificialità veniva dalle ricette (mouthStretch, mouthLowerDown
  e jawOpen sono antagonisti), non dal modello. Scelta provvisoria:
  B2 = d_denti, B9 = d_denti2 (+ e_occhi con occhi più aperti), riposo.
  Collegati al pannello; i precedenti restano. E0 ufficiale invariato.
  Blink e transizioni verificati sulla geometria delle palpebre.
- Limiti aperti: lo strato P01-1 usa Math.max (non riduce i morph degli strati
  precedenti → ricette valide solo con E0 e voce ferma); curvatura degli
  angoli della bocca circa 60 % del video (unico possibile limite di forma);
  ciglia senza eyeSquint; pensierosa (B4) ancora troppo simile al neutro.
- P01-2 (transizioni B1_R22 ↔ B3_a): SOSPESO, non avviarlo.

5. PROSSIMO ESPERIMENTO (deciso dall'utente il 03/12)
Raffinamento ARTISTICO del volto in una COPIA Blender separata (mai sul
MASTER v11 né sul REALTIME v75), per aumentare la somiglianza con la Lyra AI
dei video di riferimento, senza compromettere rig, morph ARKit, visemi e
blink. Prima: analisi e proposta con vantaggi, rischi e impatto; poi il mio
via. Nessun nuovo GLB senza approvazione.

5b. ROADMAP SUCCESSIVA (Priorità 1 della roadmap, report §H)
Completamento della performance dell'avatar: consolidamento voce e volto →
sguardo → testa → gesti di mani e braccia (catena v33, limite della gonna) →
corpo → sincronizzazione gesto/emozione/parlato.
Poi Priorità 2: esecuzione di uno script breve (contratto testo +
espressioni + intenzioni + azioni, turno multi-frase).
La roadmap NON è un'autorizzazione: proponimi il primo passo con vantaggi,
rischi e impatto, e aspetta il mio via.

6. VINCOLI
Niente installazioni, download, API a pagamento, commit o push senza mio
consenso. Versioni numerate e backup in archive/ prima di ogni modifica.
Non toccare Intelligence Studio, Immersive Web, XR Reset, configurazione MCP.
```
