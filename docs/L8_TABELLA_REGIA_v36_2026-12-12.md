# Lyra 2.0 · Production Studio — Tabella di regia v36

> Direzione artistica: Edyta Labedzka, 12/12/2026 (scheda 02–02). Fonte: testo incollato dall'utente nella conversazione del 12/12.
> Modello: GLB v36. Uso: scegliere l'intenzione prima di regolare i tempi sul parlato di Sara.
> Legende:
> - Inquadrature: **PP** = primo piano · **MB** = mezzo busto.
> - **Ritmo** = salita / tenuta in secondi.
> - Colonna **Fonte**: ✅ = esiste già.

## 1. Tabella

| # | Espressione | Battuta di esempio | Inquadratura · momento | Bocca in pausa | Occhi e testa | Ritmo (s) | Fonte |
|---|---|---|---|---|---|---|---|
| 01 | **Signature Smile** (foto 1, 70% in R2) | «Facciamo una prova?» | PP · dopo l'invito | Gli angoli salgono insieme. Si vedono i denti superiori. Guance alte | Resta in camera. Mantieni la lieve inclinazione del capo | 0,70 / 1,05 | ✅ preset `LYRA_Signature_Smile_70` |
| 02 | **Signature Smirk** (foto 2, da provare) | «Ah, lo sapevi?» | PP · pausa complice | Labbra unite. Sale appena l'angolo sinistro di Lyra. L'altro resta morbido | Guarda chi hai davanti. Sopracciglia rilassate | 0,40 / 0,60 | ✅ preset `LYRA_Signature_Smirk` (= provino 1 v35), solo in `scena02_smirk_prova` |
| 03 | **Presenza** | «Sono qui.» | MB · prima del saluto | Rilascia la mandibola. Le labbra si sfiorano, senza pressione | Parti appena fuori asse. Guarda in camera prima di parlare | 0,35 / 0,40 | ✅ E0 Neutro |
| 04 | **Benvenuto** | «Eccoti.» | MB · inizio lezione | Solleva appena entrambi gli angoli a labbra chiuse. Guance rilassate | Incrocia lo sguardo e saluta con un lieve cenno del capo | 0,35 / 0,50 | ✅ E1 Sorriso |
| 05 | **Sicurezza** | «Scelgo questa.» | MB · una decisione | Bocca distesa. Mento libero, senza stringere i denti | Sguardo fermo. Un solo piccolo cenno sulla parola decisiva | 0,30 / 0,70 | ✅ E2 Sicura |
| 06 | **Entusiasmo** | «Ci siamo riuscite!» | MB · una conquista | Dopo la battuta le guance salgono e il sorriso si apre per un istante | Alza appena le sopracciglia, poi avvicina il viso | 0,25 / 0,55 | ✅ E3 Entusiasta |
| 07 | **Ascolto** | «Ti seguo.» | PP · controcampo | Labbra unite, angoli fermi. Mandibola morbida | Fissa l'interlocutore. Aspetta che finisca prima di annuire | 0,30 / 0,90 | ✅ E4 Attenta |
| 08 | **Curiosità** | «E se cambiassimo?» | PP · domanda aperta | Labbra rilassate. Trattieni il sorriso mentre aspetti la risposta | Un sopracciglio sale appena. Inclina il capo verso chi parla | 0,30 / 0,55 | ✅ E5 Curiosa |
| 09 | **Premura** | «Tutto bene?» | PP · un'esitazione | Angoli neutri e labbra morbide. Evita il broncio | Solleva le sopracciglia vicino al naso. Abbassa appena il mento | 0,45 / 0,85 | ✅ E6 Preoccupata |
| 10 | **Stupore** | «Davvero?» | PP · una rivelazione | In silenzio le labbra si separano appena. Evita la bocca a O | Gli occhi si aprono un istante. Le sopracciglia tornano giù subito | 0,18 / 0,32 | ✅ E7 Sorpresa |
| 11 | **Riflessione** | «Fammi pensare.» | PP · prima di spiegare | Angoli a riposo. Trattieni la risposta per un istante | Abbassa gli occhi di lato. Torna in camera prima di parlare | 0,40 / 0,70 | ✅ ricetta `pensierosa` |
| 12 | **Occhiolino** | «Tra noi.» | PP · una battuta ironica | Labbra chiuse e ferme. Il gesto resta agli occhi | Chiudi e riapri l'occhio sinistro di Lyra. L'altro resta in camera | 0,10 / 0,08 | ✅ traccia `occhi`, `tipo: occhiolino`, `lato: sx` |

Regole di regia:
- **Ritmo**: il primo valore è la salita, il secondo la tenuta. La riga 01 segue i tempi della ripresa 2; tutti gli altri tempi sono proposte da adattare alla pausa disponibile.
- **Parlato**: durante la voce il lip-sync di Sara guida labbra e mandibola. Si dirigono lo sguardo, le sopracciglia e la testa.
- Sciogliere il gesto prima della battuta successiva.

## 2. Corrispondenza con il lettore di scene (verifica tecnica del 12/12)

Nella traccia `espressioni` di una scena (`src/l8-scene-player.js`, funzione `faceW`) oggi si possono usare tre tipi di chiave:

| Chiave | Contenuto | Righe della tabella |
|---|---|---|
| `preset` | Un file di `reports/lyra2/expr_presets/` | 01, 02 |
| `ricetta` | Una ricetta di `SMILES` in `src/l8-p01-face.js` (`riposo`, `pensierosa`, `d_denti`, …) | 11 |
| `asimmetrico` | `sx` / `dx` con `k` | Lo Smirk del provino 1 |

L'occhiolino della riga 12 è nella traccia `occhi`. Il cenno del capo delle righe 04, 05 e 07 è nella traccia `testa`, campo `annuisce`.

Il **ritmo** si traduce nelle chiavi esistenti:
- la **salita** è la `dur` della chiave;
- la **tenuta** si ottiene con la chiave successiva, ad esempio riposo o E0, a `t + salita + tenuta`.

✅ **E0–E7 nelle scene (12/12, approvato dall'utente).**

- **Nuova chiave** nella traccia `espressioni`: `"espressione": "E1 Sorriso"`. Va bene anche la forma breve `"E1"`. Funziona con `dur` (salita), `ease` e `k` come le altre chiavi.
- **Dove sta il codice:** una riga in `src/l8-scene-player.js` (`faceW`) e l'aggancio `expr` in `src/test-v33.jsx`, che legge `EXPRESSIONS` da `App.jsx` in sola lettura.
- **Cosa non è cambiato:** `App.jsx`, il lip-sync e le scene esistenti.
- **Backup:**
  - `web/lyra-slice/backup/l8-scene-player_pre_espressione_2026-12-12.js`
  - `web/lyra-slice/backup/test-v33_pre_espressione_2026-12-12.jsx`

**Scena di prova `public/scene/regia_catalogo_v36.json`** (28,1 s, v36, primo piano fisso, senza parlato).
- Contiene le 12 righe in sequenza, ognuna con la sua salita e tenuta, poi rilascio a riposo in 0,4 s e pausa di 0,9 s.
- Gli istanti di ogni riga sono nel campo `segni`.
- Pulsanti: PC **🎬 Catalogo regia**; VR scheda 🎬 Scene **Catalogo regia ▶/⏸**.

**Verifica sul PC:** ✅ a metà tenuta ogni riga applica esattamente i pesi della sua fonte, senza errori nella console.
- 01: Smile 70% con correttivo 0,70.
- 02: Smirk della v35.
- 03: E0 senza pesi.
- 04–10: E1–E7.
- 11: `pensierosa` con gli occhi in basso di lato.
- 12: occhiolino sinistro.

💡 **Nota sulla riga 08 (E5 Curiosa):** usa anche i morph `eyeLookOutLeft` / `eyeLookInRight`, che si sommano allo sguardo della scena. Da valutare a vista.

❓ **Non ancora verificato:** la resa estetica di ogni riga e la prova sul Quest.

## 3. Prima verifica visiva (12/12, mosaico `reports/lyra2/L8_regia_catalogo_v36_12_espressioni_2026-12-12.jpg`)

Il mosaico mostra le 12 righe a metà tenuta; l'occhiolino è catturato a occhio chiuso.

**Coerenti con la tabella** ✅: 01 Signature Smile, 02 Smirk, 03 Presenza, 04 Benvenuto, 05 Sicurezza, 06 Entusiasmo, 10 Stupore, 11 Riflessione e 12 Occhiolino. L'occhiolino chiude l'occhio sinistro di Lyra.

**Scarti tra la tabella e le ricette E0–E7 attuali** (💡 proposte, da decidere con l'utente):

| Riga | Tabella | Ricetta attuale | Proposta |
|---|---|---|---|
| 07 Ascolto | «Labbra unite, angoli fermi» | E4 ha jawOpen 0,08 e mouthShrugUpper 0,10: labbra appena socchiuse, si intravedono i denti | Variante senza jawOpen |
| 08 Curiosità | «Un sopracciglio sale appena. Inclina il capo» | E5 abbassa il sopracciglio sinistro (browDownLeft 0,20) e sposta gli occhi con i morph eyeLook | browOuterUp su un lato, senza eyeLook, + inclinazione della testa nella traccia `testa` |
| 09 Premura | «Evita il broncio» | E6 ha mouthFrown 0,15 e mouthPress 0,20: nel fotogramma il broncio non si vede | Da controllare in movimento |
| 04 / 05 / 07 | Cenno del capo | Il catalogo non lo include ancora | Aggiungere i cenni nella traccia `testa` |

Le ricette E0–E7 sono in `App.jsx`, il viewer ufficiale. Le correzioni andrebbero fatte come **nuovi preset** dell'Expression Editor, ad esempio `LYRA_Ascolto`, senza modificare `App.jsx`.
