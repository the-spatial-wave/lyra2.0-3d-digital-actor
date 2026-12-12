# L8 · S2 — Signature Smile su GLB v36 (sperimentale) · 12/12/2026

> Autorizzazione dell'utente "LYRA SIGNATURE SMILE — AUTORIZZAZIONE S2" (12/12). **Lavoro fermo alla validazione tecnica e alle anteprime.** La v36 **non** è promossa a base di produzione: serve prima il giudizio artistico dell'utente.
> Diagnosi e S1: `L8_signature_smile_diagnosi_2026-12-12.md`.

## 1. Cosa è stato fatto

| Passo | Risultato | Stato |
|---|---|---|
| Diagnosi della sporgenza sulla guancia lontana (vista 3/4) | Causa: la **maschera lineare** della guancia alta. Ai bordi della fascia la superficie cambia pendenza di colpo, ed è questo a produrre lo spigolo. Non c'entrano la geometria né le normali (la mesh non ha normali personalizzate). Correzione locale: maschera **smoothstep a banda larga** (0 a −40 mm, 1 a −4 mm dalla punta del naso). Nessuno smoothing globale. Mosaico `L8_S2_diagnosi_guancia_3q_2026-12-12.jpg` | ✅ |
| 1. Copia REALTIME v84 da v83 | `blender/realtime/lyra2_REALTIME_v84_signature_smile.blend` (script `docs/scripts/S2_B_build_v84.py`). L'md5 di v83 è invariato | ✅ |
| 2. Morph additivo unico `LYRA_Signature_Smile_Corrective` | Contiene solo i delta aggiuntivi trasferiti dal MASTER v11, che ha lo stesso ordine dei vertici: **MouthCornerMoveUp 0,85 + NasalCreaseFlex 0,85 + CheekInflate 0,70** limitato alla guancia alta dalla maschera smoothstep. Lo spostamento massimo è 7,55 mm, con 849 vertici sopra 0,5 mm. I delta di E non sono inclusi. Valore 0, intervallo 0–1. Report `S2_B_build_v84.json` | ✅ |
| 3. Export GLB v36 | desktop `exports/glb/desktop/lyra2_desktop_v36_L8_signature.glb` (42,1 MB) · Quest `exports/glb/quest3/lyra2_quest3_v36_L8_signature.glb` (8,89 MB, contro 8,88 MB della v35; copiato in `public/`) | ✅ |
| 4. Correttivo regolabile 0–1 | Expression Editor: compare da solo nel gruppo "Correttivi Lyra", perché l'editor legge i morph dal dizionario della mesh. Scene: si usa con il nome, dentro un preset | ✅ |
| 5. Preset `LYRA_Signature_Smile` | `reports/lyra2/expr_presets/LYRA_Signature_Smile.json` = pesi di `LYRA_Signature_Smile_E` + `LYRA_Signature_Smile_Corrective: 1` (modello v36) | ✅ |
| 6. Variante SCENA 02 ripresa 2 | `public/scene/scena02_r2_sig.json`: identica a `scena02_r2` (voce Sara, camera, tempi, 14,3 s) tranne `modello: v36` e il preset finale `LYRA_Signature_Smile`. Pulsanti: PC "🎬 Scena 02 · R2 Signature", VR "🎬 R2 Signature ▶/⏸" e "⏮ R2 Signature". Modello v36 aggiunto all'elenco dei modelli | ✅ |
| 7. Il correttivo entra con il sorriso e torna a 0 a riposo | Il correttivo vive nel preset finale, quindi segue la stessa curva di E (vedi §2) | ✅ |

Le altre scene approvate non sono state modificate: `scena02.json`, `scena02_r2.json` e SCENA 01 sono intatte. Restano intatti anche i preset precedenti (`sorriso__denti_`, `LYRA_Signature_Smile_E`), il MASTER, la v83, la v35 e il viewer ufficiale. Della pagina di prova c'è un backup: `backup/test-v33_pre_v36_2026-12-12.jsx`.

## 2. Validazione tecnica

| Controllo | Esito |
|---|---|
| glTF Validator (desktop e Quest) | ✅ 0 errori, 21 avvisi (gli stessi della v35) |
| Reimport | ✅ 181 ossa, 222.390 triangoli, 158 morph; il correttivo è su Genesis 9 Mesh (7 primitive) |
| Confronto v35/v36 (GLB desktop, `V36_C_confronto_glb_v35_v36.json`) | ✅ Cambiano solo Genesis9#0–#6, che passano da 66 a 67 target per l'aggiunta del correttivo. Spostamento della base 0, delta comuni 0, pesi 0. **A riposo la v36 è identica alla v35** |
| Rig, materiali, texture e visemi (GLB Quest) | ✅ nodi 193/193, joint 181/181, 15 materiali identici, 29 immagini identiche (hash), visemi invariati |
| Curva del correttivo nella scena (campionata a ogni frame sul PC) | ✅ **0 durante tutto il parlato** (massimo 0,000 tra 3 e 12,5 s), quindi nessuna interferenza con il lip-sync. Sale insieme al sorriso: 0,003 a 12,57 s, 0,32 a 12,81 s, 0,72 a 13,01 s, **1,0 a 13,25 s** (mouthSmile 0,42 → 0,76 → 1,0, curva "morbida"), poi resta a 1 fino a 14,3 s. Nel finale i visemi sono a 0 |
| Errori nella console | ✅ nessuno |
| Prestazioni sul PC (canvas 442×787, scena in pausa, 6 s per misura) | v35 riposo 69,4 FPS · v35 sorriso E 47,5 FPS · **v36 riposo 67,8 FPS · v36 Signature 51,2 FPS**. Le differenze rientrano nel rumore di misura del PC. Draw call 24 in tutti e due i casi. ❓ Una misura fatta con la scheda in secondo piano (15,8 FPS) è stata scartata: non è valida |

💡 **Costo previsto sul Quest**: un morph attivo in più nel sorriso costa circa +0,55 ms GPU, secondo la diagnosi del 04/12. Va **misurato sul visore**: il PC non vale per il Quest 3.

## 3. Anteprime artistiche

Mosaico: **`L8_S2_signature_smile_v35_v36_2026-12-12.jpg`**.

| Riquadro | Contenuto |
|---|---|
| 1 | Riferimento (video 5, 9,5 s) |
| 2 | v35, preset E |
| 3 | v36 Signature, correttivo al 70% |
| 4 | v36 Signature, correttivo al 100% |
| 5–6 | v36 in vista 3/4, E contro Signature 100%, con i capelli |
| 7–8 | v36 in vista 3/4 dall'altro lato, E contro Signature 100%, a capelli nascosti per vedere la guancia |

Tutti i riquadri usano la stessa camera della scena (9:16) e la luce V4.1. I riquadri 1–6 hanno capelli V5.2 con `v1_ok_rifinito` e tutti i materiali. Ogni riquadro è un fotogramma congelato, con i soli pesi del preset: blink, Human e idle sono neutralizzati.

Osservazioni tecniche (il giudizio artistico spetta all'utente):
- 💡 Il correttivo alza visibilmente gli angoli della bocca e dà più pienezza alla guancia alta, sotto lo zigomo. La differenza tra 70% e 100% è graduale.
- 💡 In vista 3/4, a capelli nascosti, il profilo della guancia resta morbido: la sporgenza spigolosa diagnosticata non si vede.
- 💡 Nella vista 3/4 con i capelli, l'acconciatura `v1_ok_rifinito` copre quasi tutta la guancia dal lato inquadrato. Per questo ho aggiunto il lato opposto a capelli nascosti.
- 💡 Rispetto al riferimento, la v36 mostra ancora meno denti e gli occhi socchiusi partecipano meno (eyeSquint 0,05). Sono leve del preset, non del correttivo: si possono regolare nell'Expression Editor senza un nuovo GLB.
- Le ciocche dei capelli con i bordi frammentati, segnalate dall'utente, restano un tema separato e non sono state toccate.

## 4. Prova sul Quest (pronta, non eseguita)

- Scena: `https://192.168.1.19:5173/test-v33.html?glb=v36&light=v41&hair=v52&hair_style=v1_ok_rifinito&scene=scena02_r2_sig` (aggiungere `&vr=1` per l'immersivo; in VR usare la voce "🎬 R2 Signature ▶/⏸").
- Confronto A/B: la stessa URL con `glb=v35&scene=scena02_r2`.
- Da misurare: FPS a riposo e durante il sorriso finale, ed eventuali artefatti sulla guancia sotto la luce del visore.

## 5. File

- Blender: `blender/realtime/lyra2_REALTIME_v84_signature_smile.blend`
- GLB:
  - `exports/glb/desktop/lyra2_desktop_v36_L8_signature.glb`
  - `exports/glb/quest3/lyra2_quest3_v36_L8_signature.glb`
  - copia in `web/lyra-slice/public/`
- Script:
  - `docs/scripts/S1_A_delta_master.py`
  - `docs/scripts/S1_B_anteprime_v83.py`
  - `docs/scripts/S2_A_diag_guancia.py`
  - `docs/scripts/S2_B_build_v84.py`
- Validazione:
  - `V36_validator_desktop.json`
  - `V36_validator_quest3.json`
  - `V36_C_confronto_glb_v35_v36.json`
  - `slice_D_reimport_*v36*.json`
  - `S2_B_build_v84.json`
- Preset: `expr_presets/LYRA_Signature_Smile.json`
- Scena: `web/lyra-slice/public/scene/scena02_r2_sig.json`
- Making of (fotogrammi autentici):
  - `L8_S2_diagnosi_guancia_3q_2026-12-12.jpg`
  - `L8_S2_signature_smile_v35_v36_2026-12-12.jpg`

## 6. In attesa dell'utente

1. Giudizio artistico su v36 Signature, al 70% o al 100%.
2. La prova sul Quest.
3. L'eventuale promozione della v36 a nuova base di produzione.

Fino ad allora la base di lavoro resta la **v35**, e CLAUDE.md non è aggiornato.
