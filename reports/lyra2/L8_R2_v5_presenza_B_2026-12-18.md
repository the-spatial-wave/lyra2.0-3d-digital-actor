# L8 — R2 «Mi presento» v5 su Presenza B (18/12/2026)

> Punto aperto 2 di `docs/PROMPT_RIPARTENZA_LYRA_GESTURE_2026-12-17.md`. Verificato sul PC (http 5174). Quest ❓ (da provare).

## 1. Cosa cambia

`public/scene/scena02_r2_sig_presento_v5.json` è una **copia della R2 v4 approvata**. Cambiano solo le tracce del corpo; v4, v3 e catalogo B restano intatti.

| Traccia corpo | v4 | v5 |
|---|---|---|
| Postura (0 s) | R22 `P01_B1_R22` | **Presenza B** `G36b_presenza` |
| Salita (2,33 s, 0,59 s) | `v36_presento2` | `v36b_presento` |
| Rilascio (3,30 s, 0,60 s) | `v36_presento2_rilascio` → R22 | `v36b_presento_rilascio` → Presenza B |

Restano identici alla v4: volto (sguardo caldo, Signature Smile 70% finale), testa (cenno su «Ly» a 2,70), occhi, voce di Sara, camera e durata (14,3 s). Nessuna nuova posa e nessun nuovo gesto: la v5 usa gesti della regia B già approvati.

## 2. Verifiche (✅ PC)

- **Collisioni:** il percorso è quello del catalogo regia B, già controllato e approvato il 17/12. Abito e busto: 0. Capelli: come la v3. La v5 cambia solo i tempi, non il percorso.
- **Tempi della mano destra:** posa calcolata dal lettore ogni 1/120 s di scena. Dal 17/12 il tempo della scena è agganciato alla voce di Sara, con la stessa traccia di parlato.

| | partenza (>0,5 cm) | entro 1 cm dalla tenuta | riparte | di nuovo in postura | corsa |
|---|---|---|---|---|---|
| v4 (R22) | 2,39 | 2,77 | 3,42 | 3,82 | 33,4 cm |
| **v5 (Presenza B)** | 2,40 | **2,77** | **3,42** | 3,80 | 26,2 cm |

  La mano è ferma al petto prima dell'attacco di «Ly» (2,83 s) e riparte dopo la fine di «Lyra» (3,38 s), come nella v4. Partendo da Presenza B la corsa è di 7 cm più corta, quindi nello stesso tempo il gesto risulta un po' più calmo.
- **Postura di arrivo:** a fine scena la mano torna esattamente in Presenza B (scarto 0,0 cm).
- **Vista frontale a 3,05 s:** la mano è al petto davanti alle ciocche, come nella v4.

## 3. Pagina di prova

Nuova voce **«🎬 R2 · v5 Presenza B»** nella riga Scene del PC e nella scheda 🎬 Scene del pannello VR. I pulsanti di v4 e catalogo B non cambiano.
PC: `http://localhost:5174/test-v33.html?scene=scena02_r2_sig_presento_v5` · Quest: `https://192.168.0.23:5173/test-v33.html`, poi la voce nel pannello VR.

## 4. Da decidere

1. Giudizio sul Quest, in A/B con la v4.
2. Se approvata, la v5 diventa la R2 «Mi presento» di riferimento e prende il posto della v4 nel pulsante 🎬 «R2 · Mi presento».

## 5. Esito (18/12/2026)

✅ **Approvata dall'utente sul Quest.** La v5 prende il posto della v4 come R2 «Mi presento» di riferimento:
- il pulsante 🎬 «R2 · Mi presento» del PC apre la v5;
- nella riga Scene e nel pannello VR la voce «🎬 R2 · Mi presento» apre la v5 (la voce v4 è stata tolta).

v4 e v3 restano intatte e raggiungibili con `?scene=scena02_r2_sig_presento_v4` / `_v3`. FPS del Quest non riferiti ❓.
