# L8 — Proposta automatica dei gesti dal copione (20/12/2026)

> Scelta 2 della ripartenza: dalla registrazione alla scheda con i gesti già agganciati. Prima i 3 gesti v36c (approvati dall'utente sul PC il 20/12 insieme alla carrellata della ripresa v2: vedi `L8_GESTURE_v36c_tre_gesti_2026-12-20.md`), poi il pulsante «💡 Proponi gesti».

## 1. Cosa fa

In Produzione, con una scheda aperta, **«💡 Proponi gesti»** riempie le battute **senza gesto** con un gesto agganciato a una parola del copione. Le proposte sono **modifiche non salvate** (la prova si ricompila subito): ogni battuta proposta porta il segno «💡 proposto», si cambia o si toglie come le altre, e nulla resta finché non premi 💾 Salva ripresa. ↺ Annulla modifiche torna alla scheda di partenza.

- I gesti già messi **non cambiano mai** e occupano il loro tempo.
- Solo gesti: niente accenti, niente camera, niente chiavi del volto. L'espressione è «del gesto».
- Sotto il pulsante resta il riepilogo: battute proposte e scartate, con il motivo (ad es. «troppo vicino alla proposta della battuta 27»).

## 2. Regole (`web/lyra-slice/public/scene/proponi_gesti_regole.json`, modificabili senza toccare il codice)

| Regola | Valore | Significato |
|---|---|---|
| Lessico | 15 voci, 8 gesti | parole normalizzate (minuscole, senza accenti, `*` = qualsiasi finale) → gesto, con un peso: 3 = la parola chiama il gesto da sola (controllo → Custodisci, pubblico → Apri, tre → Tre fasi, due, propongo, dettaglio, presento…), 2 = indizio, 1 = indizio debole |
| `min_parole` | 3 | nelle battute più corte si propone solo con peso 3 |
| `respiro_s` | 1,0 s | quiete minima in Presenza B fra la fine di un gesto e l'entrata del successivo |
| `ripeti_dopo_s` | 8 s | lo stesso gesto non torna prima |
| `tenuta_max_s` | 2,0 s | per i gesti che contano (Tre fasi, Due possibilità: `tenuta: "frase"`) la mano resta alzata fino all'ultima parola della battuta entro 2 s dall'attacco |

Scelta: prima i pesi più alti, poi le battute più vicine all'inizio. I tempi (entrata, rilascio, fine) si calcolano con **le stesse formule di `compila()`**, quindi la proposta sa già se due gesti si toccherebbero.

## 3. File

| File | Cosa |
|---|---|
| `src/l8-proponi-gesti.js` | **nuovo**, funzione pura `proponiGesti(scheda, parole, moduli, regole)` → `{ proposte, scartate }`; `applicaProposte()`; `intervalloGesto()` |
| `public/scene/proponi_gesti_regole.json` | **nuovo**, lessico e regole |
| `src/l8-scheda-panel.jsx` | pulsante «💡 Proponi gesti», segno «💡 proposto», riepilogo; togliere un gesto toglie anche la sua parola di rilascio, cambiare la parola d'aggancio riporta il rilascio sulla parola stessa. Backup `backup/l8-scheda-panel_pre_proponi_2026-12-20.jsx` |
| `scripts/test-proponi-gesti.mjs` | **nuovo**, 15 controlli su copioni **sintetici** scritti nel test + controllo dei tempi sulla scheda pubblica `visita_studio` |
| `src/test-v33.jsx` | Repertorio → Gesti: i 3 gesti v36c ora «approvato sul PC (Quest da provare)» |

## 4. Verifiche (✅ PC)

- `test-proponi-gesti` 15/15: parole d'aggancio con maiuscole e punteggiatura; «treno» non è «tre»; scheda di partenza non modificata; gesti già messi intatti; nessuna sovrapposizione (compilazione senza ⚠); entrata e fine previste = quelle di `compila()`; peso più alto vince; battuta corta; stesso gesto ripetuto.
- Test esistenti invariati: `test-scheda` ✅ · `test-volto` 46/46 · `test-copione-audio` 50/50 · build di produzione pulita.
- Nella Sala:
  - **«Visita allo studio»** (2 gesti a mano): restano com'erano, una proposta scartata perché troppo vicina («nessun gesto da proporre»).
  - **Registrazione dell'utente** (28 battute, nessun gesto): 8 gesti proposti, 1 scartato, nessun ⚠. Le tre battute agganciate a mano dall'utente (Custodisci, Apri, Tre fasi) escono **identiche** alla ripresa v2: stessa parola, stessi tempi (Tre fasi rientra a 52,37 s, prima della battuta successiva). La prova non è stata salvata.

## 5. Da decidere / verificare

- 💡 Il lessico è un punto di partenza: le parole e i pesi si ritoccano nel JSON dopo qualche copione vero.
- 💡 Sulla registrazione dell'utente 8 gesti in 145 s sono tanti per alcuni tratti: si possono togliere a mano, oppure alzare `respiro_s` / `ripeti_dopo_s`.
- ❓ Quest: gesti v36c e catalogo v2 non ancora provati sul visore.
