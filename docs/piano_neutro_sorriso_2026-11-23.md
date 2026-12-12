# Lyra 2.0 — Piano: correzione del sorriso nel neutro

> Data: 2026-11-23 · Stato: **proposto, in attesa di approvazione** · Legenda: ✅ verificato · 💡 proposta · ❓ non verificato

## Il problema ✅

L'immagine sorgente del Face Transfer aveva un leggero sorriso, e quel sorriso è finito **dentro la forma del volto** (morph `lyra v1`), non in un'espressione. Conseguenze:
- in posa neutra Lyra sorride sempre: si vede nel MASTER, nel GLB e nel visore;
- tutte le espressioni partono da un sorriso: "triste", "arrabbiata" o "seria" saranno meno credibili;
- per L3 (ARKit-52 + visemi) serve un neutro davvero neutro, perché ogni forma è misurata **rispetto al neutro**.

In L1 abbiamo già ammorbidito il sorriso con *Mouth Angle −10*, ma non basta.

## Strategia consigliata 💡

**Correggere in Blender con una shape key correttiva**, ricavata dalle FACS di Lyra stessa, invece di tornare in DAZ.

| | Blender (consigliata) | DAZ (alternativa) |
|---|---|---|
| Come | Shape key `LYRA_NeutralFix` = −k × sorriso FACS (più eventuali piccoli correttivi), sempre attiva nel MASTER | Nuovi cursori di forma su v05, poi rifare export, import, FACS e capelli (L2 da capo) |
| Tempo | ~2–3 ore | ~1 giornata |
| Reversibile | Sì: è una shape key, si spegne o si regola | Solo tornando alla v05 |
| Ripetibile | Script Python (come la slice) | Procedura manuale |
| Limite | La correzione vive solo in Blender: un futuro re-export da DAZ va ricorretto (lo script si rilancia in pochi secondi) | Nessuno strumento DAZ installato "sottrae" un'espressione dalla forma: si lavora solo con i cursori di Shaping (❓ risultato meno preciso) |

Perché funziona: la FACS `MouthSmile` di Genesis 9 descrive esattamente come si muovono angoli della bocca, guance e palpebre in un sorriso. Applicandola **in negativo e in piccola dose** si toglie il sorriso incorporato senza cambiare il resto del volto.

## Fasi

### 1. Diagnosi (sola lettura, ~20 min)
- Render di controllo della v04 (MASTER corrente) in neutro: frontale, 3/4 e profilo, stessa inquadratura del riferimento `lyra2_turnaround_sheet_v01.webp`.
- Misura della differenza in altezza tra gli angoli della bocca e il centro delle labbra, per avere un numero da confrontare prima e dopo.
- Controllo di quali FACS sono coinvolte: probabilmente `MouthSmile` e, in misura minore, `CheekSquint` ed `EyeSquint` (occhi un po' socchiusi, già segnalati in L1).

### 2. Varianti di prova (su una copia, ~1 ora)
Copia: `blender/checkpoints/lyra2_MASTER_v04_test_neutro.blend` (la v04 non viene toccata).

Si calcola la deformazione reale (come per la slice: ossa facciali + shape keys) e se ne preparano **4 varianti**:

| Variante | Correzione |
|---|---|
| A | −0,20 × MouthSmile |
| B | −0,35 × MouthSmile |
| C | −0,50 × MouthSmile |
| D | −0,35 × MouthSmile − 0,15 × CheekSquint |

Per ogni variante: render frontale e 3/4 in un mosaico accanto al riferimento, più tre espressioni di prova (Smile, JawOpen, viseme_O) per controllare che non nascano deformazioni.
**Decidi tu** quale variante tenere, o se regolarla. È una scelta sull'identità del personaggio, quindi non la faccio io.

### 3. Applicazione al MASTER (~30 min)
- Nuova versione **`blender/master/lyra2_MASTER_v05_neutro.blend`**, partendo dalla v04 (capelli e Cycles compresi).
- Shape key `LYRA_NeutralFix` con il valore scelto, **senza driver e bloccata**. Le FACS e i JCM restano tutti intatti.
- Verifica: hash della v04 invariato; neutro, Smile, Scream e i visemi senza compenetrazioni (denti, labbra); capelli invariati.

### 4. Propagazione alla pipeline realtime (~30 min)
- Lo script `SLICE_B_cottura_forme.py` usa come base il **neutro valutato**, che include la correzione, invece della mesh grezza.
- Nuovo GLB `lyra2_desktop_v00c_slice.glb`, ricontrollato nel viewer. La prova sul Quest è facoltativa: bastano 2 minuti.
- Aggiornamento di `RIPARTENZA_AGENTE.md` e del registro L2.

## Rischi

| Rischio | Mitigazione |
|---|---|
| Lyra cambia faccia (identità) | Dosi piccole, confronto con il riferimento, scelta tua tra 4 varianti |
| Bocca "triste" (angoli troppo in giù) | La variante A è prudente; si può anche usare un valore intermedio |
| Il sorriso pieno (Smile) diventa un po' meno ampio | Atteso e probabilmente più naturale; se serve si compensa in L3 sulla forma ARKit |
| Interazione con i correttivi della bocca | Test di Smile, JawOpen e visemi in ogni variante |
| PC con poca RAM (Blender con la v04 + capelli) | Render Workbench o Cycles a pochi campioni, in background; DAZ chiuso |

## Approvazioni che ti chiedo
1. ✋ Creare la copia di prova in `blender/checkpoints/` e i render delle 4 varianti.
2. ✋ Dopo la tua scelta: salvare `lyra2_MASTER_v05_neutro.blend` con la shape key correttiva.
3. ✋ Rigenerare il GLB della slice con il neutro corretto.
