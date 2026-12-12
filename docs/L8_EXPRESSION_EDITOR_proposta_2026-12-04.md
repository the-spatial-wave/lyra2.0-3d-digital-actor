# L8 — Expression Editor: proposta (2026-12-04)

Stato: **proposta, in attesa di approvazione.** Non è stato scritto codice.

**Decisione dell'utente (04/12)**:
- I sorrisi D/E sono tecnicamente validi ma **non approvati esteticamente**: occhi troppo a mandorla, sorriso troppo orizzontale, troppi denti e gengive, espressione poco naturale.
- Priorità: un editor manuale delle espressioni sulla v34, dentro la pagina di prova.
- **V5 capelli sospesa.** Morph compositi rinviati a dopo la definizione delle espressioni.

## 1. Principi
- **Nessuna nuova applicazione**: un pannello "Expression Editor" in `test-v33.html`, attivabile con `?editor=1` o con un pulsante. Codice in un modulo nuovo `src/l8-expr-editor.js` più l'interfaccia in `test-v33.jsx`.
- **Nessun sistema duplicato**: l'editor produce solo un insieme di pesi ARKit. Per tutto il resto usa ciò che esiste:
  - la scrittura dei morph del fotogramma (`test-v33.jsx` ~r. 802);
  - le transizioni e l'attenuazione della bocca durante il parlato (`createExpressions` + `writeFace` di `speech-life.js`);
  - blink (`human-face.js` / baseline), visemi e Sara (`speak`), occhiolino (`P01 winkCmd`);
  - la vista "Volto" (`faceCam`) e il contatore FPS/morph (`PerfMeter`).
- **Le ricette esistenti non si toccano**: E0–E7 (`App.jsx`, viewer ufficiale) e `SMILES` (`l8-p01-face.js`) vengono **lette e copiate** nell'editor. Le modifiche vivono solo nei preset dell'editor.
- **GLB v34, geometria, materiali, luci: invariati.**

## 2. Architettura
```
ricetta sorgente (E0–E7 · SMILES riposo/D/E · preset JSON)
      │ copia
      ▼
ED.base  ──► controlli artistici (macro) ──► ED.weights (pesi ARKit finali, 0–1)
              + modifiche avanzate morph per morph
      ▼
fotogramma: … strati automatici …  ──►  punto di innesto dell'editor  ──►  scrittura dei morph
```
- **Punto di innesto**: l'editor è uno strato in più nel ciclo `useFrame` di `Lyra`, prima di `pf.write`. Ha due modalità:
  - **Isolata** (predefinita): `w` contiene solo `ED.weights`. Gli strati automatici sono spenti solo nel fotogramma (vita, HEMO, Video 1, bocca emotiva, sguardo/micro-movimenti a scelta). Le impostazioni dell'utente non cambiano e si ritrovano all'uscita.
  - **In contesto**: `ED.weights` sostituisce l'espressione corrente (al posto di `EXP`), mentre Human, blink e parlato continuano a girare normalmente. È la prova reale del preset.
- **Interruttori di prova**, anche in modalità isolata: blink sì/no, visemi a ciclo, frase 1/2 con Sara (bocca Mista), occhiolino. Durante il parlato la bocca del preset cede ai visemi con le stesse regole di E0–E7 (`writeFace`).
- **Simmetria**: ogni coppia Left/Right ha un valore unico in modalità simmetrica; in modalità indipendente L/R sono separati, con il pulsante "copia L→R / R→L".
- **Correttivo**: `LYRA_V3_sorriso_angoli` ha un cursore proprio, con il valore della ricetta (0,65 in D/E sulla v34) come partenza. Esiste solo sulla v34: con la v33 il cursore è disattivato.
- **Contatore**: morph attivi per mesh (corpo, sopracciglia, ciglia, bocca), FPS e frame time, aggiornati ogni 0,5 s. Il costo misurato è ≈ 0,55 ms per morph attivo sul Quest (report L8_V34 §8.1).

## 3. Interfaccia (PC; il Quest usa i preset)
Pannello laterale a destra, con la vista "Volto" attiva all'apertura:
1. **Sorgente**: menu E0–E7 · riposo · D · E · preset salvati → "Carica". "Ripristina" torna ai valori originali della sorgente.
2. **Modalità**: Isolata / In contesto · Simmetrica / L-R · blink · visemi · Frase 1/2 · occhiolino · Vista volto / figura intera.
3. **Controlli artistici**, cursori 0–1, ciascuno guida più morph con pesi fissi e dichiarati:

| Gruppo | Controlli (morph guidati) |
|---|---|
| Occhi | Apertura (eyeWide ↔ eyeBlink) · Socchiusura dal basso (eyeSquint) |
| Sopracciglia | Alza interno (browInnerUp) · Alza esterno (browOuterUp) · Abbassa (browDown) |
| Guance | Sollevamento (cheekSquint) · Volume (noseSneer leggero) · Gonfia (cheekPuff) |
| Labbra | Su labbro sup. (mouthUpperUp) · Giù labbro inf. (mouthLowerDown) · Premi (mouthPress) · Arrotonda (mouthPucker/Funnel) |
| Mandibola | Apertura (jawOpen) · Laterale (jawLeft/Right) · Avanti (jawForward) |
| Sorriso | Intensità (mouthSmile) · **Larghezza** (mouthStretch, + = più orizzontale) · **Altezza angoli** (mouthSmile contro mouthDimple) · Fossette (mouthDimple) · Correttivo angoli (LYRA_V3_sorriso_angoli) |

   - I quattro problemi segnalati hanno ciascuno un cursore diretto: occhi a mandorla → Socchiusura + Apertura; sorriso orizzontale → Larghezza/Altezza angoli; denti e gengive → Su labbro sup. + Mandibola; naturalezza → l'insieme.
   - I controlli artistici agiscono come **offset sopra la sorgente**: la ricetta caricata resta visibile.
4. **Avanzato**: tutti i 52 ARKit + `LYRA_V3_sorriso_angoli`, a gruppi richiudibili. Accanto a ogni cursore c'è il valore finale. Filtro "solo attivi".
5. **Preset**:
   - Nome, Salva, Carica, Duplica, Elimina, Esporta/Importa JSON.
   - Salvataggio in `localStorage` e su file tramite il server di sviluppo, come la diagnosi: `POST /__preset` → `reports/lyra2/expr_presets/<nome>.json`, letti con `GET`.
   - Il JSON contiene sorgente, modello (v34), pesi finali, valori dei controlli artistici e note.
6. **Stato**: morph attivi (totale e per mesh) · FPS · frame time.

**Quest (VR)**: i cursori in VR sono scomodi e costano molto da costruire. In VR si prevede solo una voce "Preset ◀ ▶" per scorrere i preset salvati sul PC (applicati in modalità "In contesto") e il tabellone con nome del preset e morph attivi. Si regola sul PC, si giudica nel visore.

## 4. Fasi proposte (ognuna da verificare sul PC prima della successiva)
- **EE-1**: modulo, innesto nel ciclo, modalità isolata, caricamento delle sorgenti, Avanzato con simmetria/L-R, ripristino, contatore morph/FPS.
- **EE-2**: controlli artistici, correttivo, prove con blink, visemi e Sara, modalità in contesto.
- **EE-3**: preset JSON (localStorage + file), voce preset in VR.

Stima: un solo file JS nuovo (~300 righe) più ~60 righe nella pagina di prova e ~25 righe di estensione del modulo `diag-save.js` per i preset (diventa "salvataggio sviluppo": diagnosi + preset).

## 5. Rischi e limiti
- ❓ Se in modalità "In contesto" Human (HEMO) e la bocca emotiva aggiungono sorriso sopra il preset, la resa sul Quest sarà diversa da quella in modalità isolata. È voluto: si vede l'effetto reale. Il tabellone indica la modalità.
- I controlli artistici sono combinazioni lineari dei 52 ARKit: non creano forme nuove. Se una forma non si può ottenere (per esempio meno gengiva con sorriso pieno), andrà annotata per la fase successiva dei morph compositi o correttivi, non risolta ora.
- Più morph attivi = meno FPS (≈ 0,55 ms l'uno sul Quest). Il contatore lo rende visibile, ma non si ottimizza ora.
- I preset non sostituiscono D/E: la sostituzione delle ricette sarà una decisione separata.
