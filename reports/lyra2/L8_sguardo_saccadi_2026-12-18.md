# L8 — Sguardo più rapido: saccadi (PROVA A/B, 18/12/2026)

> Punto aperto «durata degli spostamenti di sguardo» (report `L8_lettore_interp_pulsanti_2026-12-17.md` §2). Verificato sul PC (http 5174). Quest ❓ (da provare).

## 1. Cosa cambia

Due copie di prova; gli originali approvati non sono stati toccati.

| File di prova | Copia di | Spostamenti di sguardo |
|---|---|---|
| `public/scene/scena02_r2_sig_presento_v6.json` | R2 v5 (approvata 18/12) | 3 |
| `public/scene/gesti_v36b_regia_catalogo_saccadi.json` | catalogo regia B (approvato 17/12) | 12 |

**Regola:** ogni spostamento di sguardo diventa una **saccade di 0,08 s** con andamento `uscita` (parte veloce e frena). Prima era una transizione `morbida` di 0,20–0,35 s. La saccade è **centrata sul punto medio** della vecchia transizione, così il momento in cui si percepisce lo spostamento resta quello della regia approvata. Corpo, testa, volto, voce e camera non cambiano: la testa continua a seguire con calma, come succede nella realtà.

R2 v6: 0,60/0,35 s → 0,735/0,08 s · «le scene» 6,75/0,30 s → 6,86/0,08 s · ritorno 7,85/0,28 s → 7,95/0,08 s (in camera a 8,03, prima di «sguardo» 8,13).

## 2. Misure (✅ PC)

Rotazione dell'occhio nel mondo, calcolata dal lettore ogni 1/240 s; solo il contributo della scena, senza micro-movimenti.

| | ampiezza | dal 10 al 90 % |
|---|---|---|
| R2 v5, «le scene» | 9,5° | 179 ms (6,81 → 6,99) |
| **R2 v6, «le scene»** | 9,5° | **50 ms** (6,87 → 6,92) |
| Catalogo B, Ci penso (14,85) | 14,0° (occhi + testa) | 246 ms |
| **Catalogo B saccadi, Ci penso** | 14,0° | occhio a metà in 25 ms; la coda (fino a 15,16) è la rotazione della testa, invariata |

50 ms corrisponde a circa 3–4 fotogrammi sul Quest: una saccade reale di 10° dura circa 40–50 ms.

## 3. Pagina di prova

Nuove voci nella riga Scene del PC e nella scheda 🎬 Scene del pannello VR: **«🎬 R2 · v6 saccadi»** e **«🎬 Gesti B · saccadi»**. Le voci approvate («🎬 R2 · Mi presento» = v5, «🎬 Gesti · regia B») non cambiano.

## 4. Da decidere

1. Giudizio A/B sul Quest: v6 contro v5, catalogo saccadi contro catalogo B.
2. Se approvate, le saccadi diventano la regola per i nuovi spostamenti di sguardo (0,08 s, `uscita`). Le copie v6 e catalogo saccadi prendono il posto degli originali nei pulsanti.
3. 💡 Variante da valutare in seguito, non fatta: un blink accompagna gli spostamenti di sguardo più ampi (oltre ~15°), come fanno spesso le persone.

## 5. Esito (18/12/2026)

✅ **Saccadi approvate dall'utente sul Quest.**
- **Regola per le scene nuove:** uno spostamento di sguardo è una saccade di `dur` 0,08 s con `ease` «uscita»; la testa resta più lenta e segue lo sguardo.
- **Pulsanti (PC e pannello VR):** «🎬 R2 · Mi presento» apre la **R2 v6**; «🎬 Gesti · regia B» e «🎬 Gesti v36» aprono il **catalogo con saccadi**. Le voci separate di prova sono state tolte.
- **Restano raggiungibili con `?scene=`:** R2 v5 e catalogo B senza saccadi, intatti. FPS del Quest non riferiti ❓.
