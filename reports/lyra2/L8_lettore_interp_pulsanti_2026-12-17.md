# L8 — Pulsanti 🎬 su regia B / R2 v4 · correzione dell'interpolazione testa/occhi (PROVA A/B) — 17/12/2026 sera

> Punti aperti 1 e 3 di `docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-17.md`. Verificato sul PC (http 5174, pannello Browser di Claude). Quest ❓.

## 1. Pulsanti 🎬 (✅ PC)

| Dove | Prima | Ora |
|---|---|---|
| Strumenti (PC) «🎬 Gesti v36» | `gesti_v36_catalogo_v3` | `gesti_v36b_regia_catalogo` |
| Strumenti (PC) «🎬 R2 · Mi presento» | `scena02_r2_sig_presento_v3` | `scena02_r2_sig_presento_v4` |
| Riga «Scene» del PC **e scheda 🎬 Scene del pannello VR** (`RIP_SCENES`) | solo ★ R2 Signature | + «🎬 Gesti · regia B», «🎬 R2 · Mi presento v4» |

Catalogo v3 e R2 v3 restano raggiungibili con `?scene=`. ✅ Sul PC i quattro pulsanti aprono la scena giusta. Nel pannello VR le due voci nuove riempiono la prima riga (stesso elenco del PC). ❓ Non ancora provate nel visore.

## 2. Difetto del lettore (`src/l8-scene-player.js`, `headAt`/`eyesAt`)

**Causa:** il valore di partenza era `p[n] ?? a[n] ?? 0`. Se nell'azione precedente una chiave mancava (cioè valeva 0), la nuova azione partiva già dal proprio valore di arrivo, quindi la sua `dur` veniva ignorata.
**Correzione:** il valore di partenza diventa `p[n] ?? 0`, come dice la regola del lettore «chiave assente = 0».

**Attivabile, non predefinita:** senza parametri la pagina funziona come prima. Con `?interp=2` (oppure `SCENE.interpFix = true` dalla console) entra in funzione la correzione, e la barra della scena mostra «interp v2». Backup del lettore: `web/lyra-slice/backup/l8-scene-player_pre_interp_2026-12-17.js`.

**Scene che cambiano con la correzione** (analisi statica di tutti i file in `public/scene`): tutte le azioni coinvolte avevano già una durata scritta (0,22–0,6 s) che il difetto annullava.

| Momento | Scene |
|---|---|
| Testa: cenno su «Lyra» 2,80 · inclinazione su «Facciamo una prova?» 11,15 · Occhi: 6,75 | `scena02`, `scena02_r2`, `scena02_r2_sig`, `_presento`, `_presento_v2`, `_presento_v3`, `scena02_smirk_prova`, `scena02_r2_presento_v3_clip` |
| Occhi 6,75 (la testa era già corretta) | `scena02_r2_sig_presento_v4` |
| Occhi 14,20 e 32,70 (Ci penso) | `gesti_v36_catalogo`, `_v2`, `_v3` |
| Occhi 24,00 | `regia_catalogo_v36` |
| Nessun cambiamento | SCENA 01, catalogo regia B, prove Wink |

**Misure A/B (✅ PC)**: angolo dell'osso nel mondo rispetto al primo campione, un campione ogni 1/30 s. Il rumore dovuto ai micro-movimenti è di circa ±0,5°.

| | v1 (com'è oggi) | v2 (`?interp=2`) |
|---|---|---|
| Testa, R2 v3 a 2,80 | 0,5° → **4,3° in un fotogramma** | 0,2 → 1,0 → 2,1 → 3,5 → 4,9 → 5,5° (2,80–3,00 s) |
| Testa, R2 v3 a 11,15 | **4,5° in un fotogramma** | morbida (dur 0,5 s) |
| Occhio sx, R2 v4 a 6,75 | 0,1° → **9,6° in un fotogramma** | 0,3 → 1,0 → 2,2 → 3,6 → 5,2 → 6,6 → 7,9 → 8,7 → 9,0° (6,75–7,05 s) |

💡 **Nota sugli occhi:** nella realtà gli spostamenti di sguardo sono saccadi rapide (circa 30–60 ms). Con la v2 i 9° di «le scene» scorrono in 0,3 s, quindi lo sguardo risulta più lento e «pensoso». Il ritorno a 7,85 era già così anche nella v1. Se piace lo sguardo più vivo, si può accorciare la `dur` di quelle azioni (0,08–0,12 s) nelle scene nuove: è una scelta artistica, non un difetto del lettore.

## 3. Da decidere

1. Giudizio A/B sul Quest: `https://192.168.0.23:5173/test-v33.html?interp=2` (poi 🎬 R2 · Mi presento v4 / Gesti · regia B), da confrontare con lo stesso indirizzo senza `?interp=2`.
2. Se approvata: la v2 diventa predefinita (una riga) e la v1 resta disponibile con `?interp=1`.
3. Durata degli spostamenti di sguardo: lenta come scritta oppure saccade breve.

## 4. Esito (17/12/2026 sera)

✅ **Correzione approvata dall'utente dopo la prova A/B sul Quest e resa predefinita.** Senza parametri il lettore usa la v2; la v1 resta disponibile solo per confronto con `?interp=1`, e in quel caso la barra mostra «interp v1» in arancione. Verifica sul PC: senza parametro il cenno a 2,80 sale in modo morbido (0,2 → 4,4° fra 2,80 e 3,03 s); con `?interp=1` torna il comportamento di prima.
Da questo momento le scene elencate al §2 recitano con transizioni morbide, comprese quelle già approvate. La durata degli spostamenti di sguardo (§2, nota) resta una scelta artistica aperta. FPS del Quest non riferiti ❓.

## 5. Prova sul Quest (18/12/2026)

✅ **Approvato dall'utente sul Quest**: le voci 🎬 nel pannello VR (Gesti · regia B, R2 · Mi presento v4) e l'interpolazione v2 predefinita, così come sono. FPS non riferiti ❓.
