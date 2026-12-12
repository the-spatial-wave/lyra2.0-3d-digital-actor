# L7 Conversazione — C0: Sara dal vivo (testo libero → voce + bocca) — 2026-12-03

> Piano: `docs/L7_conversazione_piano_2026-12-03.md` §5. Solo pagina di prova `test-v33.html`.
> Legenda: ✅ verificato · 💡 proposta · ❓ non verificato. **Stato: 🧪 in attesa di valutazione. Quest NON ancora provato.**
> Nessun microfono, nessuna AI, nessun cloud, nessuna dipendenza nuova.

## 1. Cosa fa

Si scrive una frase italiana qualsiasi (max 300 caratteri) nel pannello della pagina di prova, si preme **"▶ Fai parlare Lyra"**:
1. la pagina invia il testo al **servizio locale Sara** (`docs/scripts/L7C0_sara_server.py`, venv `tools/venv_tts` esistente, Kokoro `if_sara` fp16 con durate);
2. il servizio genera audio + timeline dei fonemi **nello stesso schema dei file `sara_ts` approvati**;
3. la pagina li carica con `loadClip('live:<id>')` di `lipsync-it.js` (**non modificato**) e li riproduce con lo **stesso percorso** delle frasi 1/2: bocca Mista, vocali V2 ×1,3, vita nel parlato, livelli Human, espressione selezionata.

## 2. Architettura

```
Browser PC / Quest ──HTTPS──► Vite :5173 (stesso server della pagina)
                                 ├─ /tts/*        ─┐ proxy
                                 └─ /l7a/live/*   ─┴──► servizio Sara 127.0.0.1:5180 (solo questo PC)
```
- **HTTPS / mixed content** ✅: la pagina chiama solo percorsi della propria origine; nessuna richiesta HTTP dal Quest.
  Verificato `https://192.168.1.19:5173/tts/health` → 200.
- **Non esposto** ✅: il servizio ascolta solo su `127.0.0.1` (`netstat`); `http://192.168.1.19:5180` → connessione rifiutata.
- **Modello in memoria** ✅: caricato una volta all'avvio + una sintesi di riscaldamento (la prima sintesi è ~5 volte più lenta).
- **Nessun file temporaneo** ✅: gli ultimi 6 risultati restano in RAM e poi vengono scartati; `public/l7a/` invariata.
- **Limiti e richieste sovrapposte** ✅:
  - testo vuoto, solo punteggiatura o > 300 caratteri → errore 400 con messaggio in italiano;
  - una sola sintesi alla volta: le richieste concorrenti ricevono 409 "busy" (prova con 3 richieste simultanee: 1 servita, 2 rifiutate);
  - la pagina riprova per ~10 s e scarta i risultati superati.
- **Interruzione** ✅: "■ Ferma" annulla la generazione in corso (il risultato in arrivo viene ignorato, nessun audio parte) e ferma il parlato.

## 3. Tempi dei fonemi: da dove vengono

Ogni frase riporta nel JSON (`timing`) e nel pannello:

| Livello | Contenuto |
|---|---|
| **motore** | durate dell'uscita `durations` del modello Kokoro timestamped |
| **ricostruiti** | accenti fusi nel fonema successivo, ː nel precedente, spazi e punteggiatura = pausa (stessa `norm_events` di L7-A) |
| **corretti con misure su QUESTO audio** | (1) fonema prima di una pausa troncato alla fine reale della voce; (2) spostamento globale che massimizza le vocali dentro la voce. Si riporta l'intero intervallo degli spostamenti equivalenti: se è più largo di 20 ms la stima è dichiarata **"poco determinata"** |

**Nessuna costante copiata da it01/it02.** Il −60 ms di L7-A non è applicato a priori: lo spostamento si misura frase per frase.

✅ **Prova di ancoraggio**: i testi di it01 e it02 generati dal vivo producono timeline **identiche** a quelle approvate:
- stessi fonemi (109 e 86);
- scarto dei tempi 0,0 ms;
- durate 6,508 s e 5,255 s;
- spostamento misurato −60 ms in entrambe.

## 4. Test — 5 frasi nuove (PC, MSI, Blender aperto in background)

| Frase | Car. | Audio | Sintesi | **Clic → primo suono** | Spostamento misurato | Vocali nella voce (motore → corretto) | Chiusure P/B/M F/V (min al centro) |
|---|---|---|---|---|---|---|---|
| breve «Ciao, eccomi!» | 13 | 1,39 s | 0,96 s | **1,10 s** | −110 ms, **poco determinato** (−150…−80) | 80 % → 100 % | 1 × PP: 1,00 |
| media | 76 | 4,62 s | 2,34 s | **2,49 s** | −50 ms (−70…−50) | 90 % → 100 % | 7: 0,90 |
| lunga | 195 | 10,98 s | 5,19 s | **5,37 s** | −70 ms (−90…−60) | 77 % → 98,6 % | 11: 0,90 |
| domanda | 51 | 3,20 s | 1,73 s | **1,89 s** | −50 ms (−80…−20) | 90 % → 100 % | 6: 0,90 |
| P/B/M F/V «Mamma, papà e Fabio…» | 93 | 5,53 s | 2,78 s | **2,93 s** | −50 ms (−70…−30) | 85 % → 100 % | 18 (10 PP + 8 FF): 0,90 |
| ripartenza dopo "Ferma" «Riparto subito.» | 15 | — | 0,88 s | **1,05 s** | — | — | — |

- **Clic → primo suono** = generazione + download + decodifica + 50 ms di avvio programmato + latenza d'uscita dichiarata dal browser. In pratica ≈ **tempo di sintesi + ~0,15 s**.
- **Sincronia audio–visemi** ✅: è lo stesso player approvato, con i visemi calcolati dall'orologio dell'audio (Web Audio).
  - Fotogrammi con visemi > 0 durante tutto il parlato; durata riprodotta = durata dell'audio (+0,06–0,10 s di avvio).
  - Scarto tra orologio audio e orologio della pagina ≤ 25 ms: è il rumore di campionamento del test a 50 ms.
- **Chiusure** ✅: minimo 0,90 su 43 consonanti P/B/M e F/V; il riferimento L7-A è ≥ 0,84. Labiali vicine alla voce: 100 % in tutte.
- **Ritorno a riposo** ✅: dopo la fine i visemi tornano a 0 e lo stato torna "Pronta".
  - Con E0 la bocca coincide al 100 % con lo stato prima della frase **dopo ~4 s**.
  - Nei primi 3,5 s c'è il sorriso dopo il parlato di **Video 1 — Distanza**: è il comportamento approvato, non un residuo.
- **Interruzione** ✅:
  - "Ferma" durante la generazione: stato "Pronta", nessun audio parte nei 4 s seguenti;
  - "Ferma" a metà del parlato: audio fermo, visemi 0;
  - frase successiva: parte regolarmente.
- **Testi particolari** ✅: vuoto, solo punteggiatura e troppo lungo restituiscono un messaggio chiaro. Le parole sono state riconosciute in tutte e 5 le frasi.

### Regressioni (stessa pagina, dopo le modifiche) — ✅ tutte superate
L7.5: 9 controlli ok (T2 Mista 0,90 / Precisa 0,824) · passo 1 blink: 7 · passo 2 volto: 5 · Video 1: 10 · Distanza: 10 · bocca emotiva 3b: 9 (prima P «Buongiorno» E3 −1,99 mm).

## 5. Risorse sul MSI (misurate)

- **RAM del PC**: 7,9 GB, di cui **liberi 146–511 MB** durante le prove (Blender aperto in background, ~16 MB attivi, il resto paginato).
- **Servizio Sara**:
  - caricamento 2,2 s + riscaldamento 1,9 s;
  - RAM 520–546 MB (picco 568 MB);
  - CPU ≈ 50 % del totale (circa 6 dei 12 thread) solo durante la sintesi, 0 % a riposo.
- **Velocità**: con poca RAM libera la sintesi va a **RTF 0,45–0,7**, cioè 0,45–0,7 s per ogni secondo di audio. Stamattina, con più memoria libera, era 0,3.
  - Un caso estremo: la frase media ha richiesto 5,8 s con la RAM quasi esaurita.
  - 💡 Per la conversazione conviene chiudere Blender o lasciare ≥ 1 GB libero.
- **Browser**: ogni frase dal vivo resta in memoria, circa **1,05 MB** (10 frasi = 10,5 MB). Si libera solo ricaricando la pagina, perché la cache di `loadClip` in `lipsync-it.js` (protetto) non scarta nulla. Il pannello mostra il conteggio.

## 6. Limiti

- ❓ **Quest non provato**: latenza in rete, FPS e audio nel visore vanno misurati con una registrazione reale.
- ⚠️ **Fonema `ɪ` non mappato** (1 per frase, es. «Lyra»): l'adattatore `IPA` di `lipsync-it.js` non lo conosce, quindi quella vocale prende la forma dalle vocali vicine e l'apertura dal volume (bocca Mista).
  - È **già così nelle frasi approvate it01/it02**.
  - 💡 La correzione è una riga (`'ɪ': 'I'`) nel file protetto: serve la tua autorizzazione.
- ⚠️ **Memoria del browser**: vedi §5. 💡 La correzione è una piccola funzione `forgetClip(id)` esportata da `lipsync-it.js` (file protetto): serve la tua autorizzazione.
- **Frasi brevi**: lo spostamento dei tempi può essere poco determinato (dichiarato nel pannello). Le chiusure restano comunque 1,00.
- **Latenza delle frasi lunghe**: ~0,5 s per secondo di audio. 💡 Per frasi lunghe servirà la generazione frase per frase (pipeline), da decidere in C2/C3.
  - Non fatta in C0: concatenare più clip con il player attuale farebbe scattare i comportamenti di fine parlato tra una frase e l'altra.
- «Lyra» è pronunciata «Lira» (decisione aperta da L7-A).

## 7. Interfaccia

- **PC**, sezione "1 · Lyra parla", riquadro **"Testo libero · Sara dal vivo (C0)"**:
  - campo di testo (max 300, Ctrl+Invio = parla), **▶ Fai parlare Lyra**, **■ Ferma**;
  - 5 frasi di prova;
  - casella **preset approvato**, attiva: Mista · Vita Sobria · Human palpebre e volto · Video 1 — Distanza · Bocca emotiva. Si applica solo al clic e non cambia i valori predefiniti della pagina;
  - stato **Pronta / Generazione / Parlato / Errore**, tempi, provenienza dei tempi, memoria;
  - l'espressione si sceglie nella sezione 2 (E0–E7).
- **VR**: il testo si scrive nella pagina 2D prima di "Entra in VR". Pulsanti nuovi:
  - **▶ Testo scritto**;
  - **Prova C0 ▶**, che pronuncia a turno le 5 frasi di prova;
  - **Preset C0**.
  - Il tabellone mostra `C0 <stato> · generazione/primo suono ms`.
- Frasi 1/2, confronti, cicli Verifica 3a/3b e tutte le varianti restano invariati.

## 8. File

| File | Azione | SHA-256 (16) |
|---|---|---|
| `docs/scripts/L7C0_sara_server.py` | **nuovo**: servizio locale | `d02e7e7c8dfefb27` |
| `web/lyra-slice/src/test-v33.jsx` | `speakClip` (stesso percorso per frasi fisse e dal vivo), blocco C0, pannello `LivePanel`, pulsanti VR, tabellone | `82149854c531d62c` |
| `web/lyra-slice/vite.config.js` | **solo aggiunta** di `server.proxy` (`/tts`, `/l7a/live` → 127.0.0.1:5180) | `a9c7ec5c6442d109` → `8a296d9b338e1949` |
| `web/lyra-slice/vite.http.config.js` | stessa aggiunta per l'anteprima HTTP sul PC | `fa91e0dcd9214fed` → `52dd8c7b770d26d2` |
| `reports/lyra2/L7_C0_pannello_2026-12-03.jpg` | screenshot del pannello (E1, frase P/B/M F/V) | — |
| `archive/L7.5_human_backup/` | `test-v33_prima_C0_2026-12-03.jsx`, `vite.http.config_prima_C0_2026-12-03.js` | — |

**Non toccati** (hash uguali):
- `App.jsx` `b79e6d1f556d310d` · `alive.js` `6033f411fc595c55` · `speech-life.js` `3f8a33d8b462bd60`;
- `lipsync.js` `75c1baa43e76f563` · `lipsync-it.js` `d0a9767b6cfa7562` · `human-face.js` `542ff626d8714085`;
- test dei passi precedenti · `index.html` · `test-v33.html`;
- GLB v32 `8df2d50e48442cd4` · GLB v33 `c131d2b51b3be784` · MASTER v11 `b4568383a79db97c` · REALTIME v75 `0dff87e8ca564bff`.

## 9. Avvio e arresto

Dalla cartella `C:\Users\utente\LYRA_3D_WORKSPACE`, in due finestre PowerShell:
1. Servizio Sara: `tools\venv_tts\Scripts\python.exe -I docs\scripts\L7C0_sara_server.py` (pronto dopo ~4 s, scrive "in ascolto").
2. Server della pagina: `npm --prefix web/lyra-slice run dev`.

- **Fermare**: Ctrl+C in ciascuna finestra. In alternativa, per il servizio: `Stop-Process -Id (Get-NetTCPConnection -LocalPort 5180 -State Listen).OwningProcess`.
- **Link**:
  - PC: `https://localhost:5173/test-v33.html?glb=v33`
  - Quest: `https://192.168.1.19:5173/test-v33.html?glb=v33&vr=1`

## 10. Prova sul Quest (da fare)

1. Apri il link Quest. Nella pagina 2D scrivi una frase nel riquadro C0 (o lascia quella proposta) e premi **▶ Fai parlare Lyra** una volta: verifica audio e bocca senza visore.
2. Premi **"Entra in VR"**, avvia la registrazione.
3. Premi **Prova C0 ▶** cinque volte (una frase per volta), poi **▶ Testo scritto**.
4. Da osservare: tempo di attesa (tabellone `gen/suono`), sincronia labbra–voce, P/B/M chiuse, ritorno a riposo, FPS.
