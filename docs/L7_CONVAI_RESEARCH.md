# L7 — Convai come riferimento (ricerca mirata)

> Data: 2026-11-27 · Fonti lette: i 4 repository Conv-AI indicati + blog Convai del 13/08/2026. Nulla installato, nessun account.
> Legenda: ✅ letto nella fonte · 💡 deduzione · ❓ non dichiarato dalla fonte

## 1. Stato dei repository
| Repository | Stato | Note |
|---|---|---|
| `Conv-AI/ThreeJs-World-Tutorial` | ✅ **archiviato** (26/08/2024) | Demo R3F + Vite |
| `Conv-AI/Reallusion-web` | ✅ **archiviato** (23/04/2025) | Lip-sync Convai su personaggi Reallusion in R3F |
| `Conv-AI/Convai-Web-SDK-Old` | Non archiviato, ma "Old" | pacchetto `convai-web-sdk`, `ConvaiClient`, push-to-talk (`startAudioChunk/endAudioChunk`) |
| `Conv-AI/Convai-Documentation` | ✅ attivo | Solo documentazione |
| **SDK attuale** | ✅ `@convai/web-sdk` (blog) | Trasporto **WebRTC** verso il backend Convai |

## 2. Architettura (cosa fa Convai)
- **Cervello, STT, TTS e lip-sync girano sul server Convai** (cloud, a consumo). Il client invia microfono/testo e riceve audio + frame facciali.
- **Lip-sync**: formati MetaHuman (251 canali), ARKit (61), Reallusion CC4 (170), **OVR 15 visemi** ✅. Frame a blocchi di 10 in una coda letta a 60 fps, buffer ~100 ms; fine turno ≈ 300 ms senza frame.
- Trascrizione utente in streaming (`isFinal`), testo e audio della risposta in streaming ✅.
- VAD automatico, barge-in, eventi ascolto/pensa/parla, mappatura emozioni → volto: ❓ non dichiarati.
- Italiano (STT/TTS), prezzi, WebXR: ❓ non dichiarati.
- GLB personalizzati: ✅ possibili, con funzione di mappatura dei nomi dei morph.

## 3. Confronto con Lyra
| Tema | Convai | Lyra oggi / piano L7 |
|---|---|---|
| Visemi | OVR 15 dal server | ✅ stessi 15 visemi nel GLB v32 → compatibili senza modifiche |
| Sincronia | coda di frame a tempo di render, buffer 100 ms | 💡 contratto `lyra.speech` con orologio Web Audio: più deterministico |
| Espressioni | "emotion signals" ❓ formato | ✅ E0–E7 + `alive.js` (sguardo, respiro, blink) |
| Costi / privacy | cloud a consumo, testi e voce sul server Convai | locale/gratuito possibile |
| Dipendenza | backend e personaggio Convai | indipendente, nessun vendor lock-in |

## 4. Componenti utili da riprendere (solo come idee)
1. **Coda dei frame + buffer regolabile** (latenza ↔ precisione) per la futura modalità streaming.
2. **Fine turno per assenza di dati (~300 ms)** come segnale di "ho finito di parlare" → ritorno a sguardo d'ascolto.
3. **Trascrizione con `isFinal`** come modello per lo stato "ascolto" (L7 conversazione).
4. **Mappatura dei nomi dei morph** come strato separato: noi l'abbiamo già (nomi stabili).

## 5. Conclusione 💡
Convai **non offre un vantaggio concreto per la fase attuale** (voce italiana + lip-sync): richiede cloud a pagamento, l'italiano non è documentato e lo stack sostituirebbe ciò che Lyra già fa. Resta un'**opzione futura per la conversazione completa** (STT + LLM + TTS + visemi in un solo servizio), da valutare solo con prova dell'italiano e prezzi verificati. Si mantiene il sistema indipendente, ispirandosi ai punti del §4.
