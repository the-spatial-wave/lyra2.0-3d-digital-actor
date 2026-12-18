# L8 — Scheda di produzione di una scena (proposta, 18/12/2026)

> 💡 Proposta, **non implementata**. In attesa della scelta dell'utente (P1 scheda + Compila, oppure prima P3 riordino dell'archivio).

## Idea

Una **scheda di regia legata alle parole**: l'utente scrive le battute e sceglie per ciascuna gesto (con la parola d'aggancio), espressione e pausa; i secondi li calcola il sistema dalla voce di Sara (tempi parola per parola già prodotti dal server Kokoro locale). La scheda viene compilata nella scena a tracce che il lettore già usa (`parlato`, `corpo`, `espressioni`, `testa`, `occhi`, `camera`).

## Esempio (testo inventato)

| # | Battuta | Gesto → parola | Espressione | Pausa dopo |
|---|---|---|---|---|
| 1 | «Ciao, sono Lyra.» | Mi presento → «Lyra» | Sguardo caldo | 0,6 s |
| 2 | «Oggi ti propongo un piccolo viaggio nella realtà virtuale.» | Ti propongo → «propongo» | Accenno di sorriso | 0,5 s |
| 3 | «Puoi scegliere tra due strade: guardare, oppure provare.» | Due possibilità → «due» | Sopracciglio | 0,5 s |
| 4 | «C'è solo un dettaglio da ricordare: respira con calma.» | Un dettaglio → «dettaglio» | Neutra | 0,7 s |
| 5 | «Ci pensi un attimo… e poi partiamo insieme.» | Ci penso → «pensi» | Ci penso → Smile 70% alla fine | — |

Posa di partenza Presenza B; sguardo in camera con le saccadi approvate.

## Compila

1. Sara genera la voce delle battute + i tempi di ogni parola.
2. Ogni gesto è agganciato alla sua parola e anticipato secondo le regole approvate (mano che arriva sull'attacco della parola, rilascio a parola finita, come la R2 v6).
3. Espressioni insieme al gesto, testa e occhi secondo la regia B → file di scena nel formato attuale.

## Regolazioni in produzione (P2)

Sezione **🎬 Produzione** nel pannello: tabella della scheda con tendine (gesto, espressione), parola d'aggancio cliccabile, **±0,1 s** su gesti e pause, ricompilazione immediata (la voce si rigenera solo se cambia il testo), **Salva** come versione numerata senza sovrascrivere.

Limite: voce e salvataggi solo sul PC (server locale); sito e Quest riproducono le scene già prodotte.

## Riordino del pannello (P3)

Tre sezioni: **Riprese** (scene, espressioni, pose, gesti) · **Produzione** (scheda, Expression/Hair Editor, esporta video) · **Archivio** spostato in una pagina a parte (nulla cancellato).

## Ordine consigliato

P1 scheda + Compila con l'esempio → P2 regolazioni nel pannello → P3 archivio a parte (veloce, si può anticipare).
