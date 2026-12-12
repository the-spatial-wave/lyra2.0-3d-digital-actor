# Organizzazione dei workspace — Lyra 2.0

> Ricognizione **in sola lettura** del 2026-11-27 (nessun file spostato, rinominato o cancellato). ✅ verificato · ❓ non verificabile da qui · 💡 proposta.

## 1. Struttura reale attuale

### Cartelle sul disco (✅)
| Progetto | Percorso | Git | Stato |
|---|---|---|---|
| **Lyra 2.0 (principale)** | `C:\Users\utente\LYRA_3D_WORKSPACE` | ❌ non è un repo | contiene DAZ/Blender/GLB/web/docs; in uso |
| **mcp-for-blender** | `C:\Users\utente\mcp-for-blender` | ✅ `main`, origin `ahujasid/mcp-for-blender` (upstream pubblico), 0 modifiche, ultimo commit 2026-11-18 | clone pulito: **nessun file di Lyra** (cercati `*lyra*`, `.blend`, `.glb`, `.duf`, `CLAUDE.md`) |
| **Lyra Intelligence Studio** | `C:\Users\utente\Dev\lyra-intelligence-studio` | ✅ branch `codex/milestone-4c-montaggio`, origin `the-spatial-wave/lyra-intelligence-studio`, **24 modifiche non committate** | lavoro di Codex: non toccare |
| Studio — worktree di Codex | `C:\Users\utente\.codex\worktrees\lyra-montaggio-4d\lyra-intelligence-studio` | ✅ branch `codex/milestone-4d-montaggio`, 1 modifica | worktree gestito da Codex (normale) |
| Studio — copia di backup | `C:\Users\utente\Documents\BACKUP_ASUS\Dev\lyra-intelligence-studio` | ❌ non è un repo | copia statica |
| **XR Reset landing** | `C:\Users\utente\Dev\XR_RESET_BUNDLE\landing-page` | ✅ `main`, origin `the-spatial-wave/xr-reset-landing`, 0 modifiche, ultimo commit 2026-07-16 | dentro `XR_RESET_BUNDLE` (non repo) con i contenuti del corso |
| Lyra Immersive Web | `C:\Users\utente\Dev\XR_IMMERSIVE_WEB` | ✅ `main`, origin `the-spatial-wave/-xr-immersive-web-v1`, 0 modifiche | separato |

### Conversazioni Claude Code (✅ dall'app: titolo → cartella di lavoro)
Nella barra laterale le sezioni sono **le cartelle di lavoro delle sessioni**, non cartelle create a parte. Non esistono gruppi personalizzati.
| Sezione nel pannello | Conversazione | Cartella di lavoro reale | Stato |
|---|---|---|---|
| LYRA_3D_WORKSPACE | Lyra 2.0 voce e sviluppo (questa) | `LYRA_3D_WORKSPACE` | ✅ corretta |
| LYRA_3D_WORKSPACE | Dove siamo rimasti | `LYRA_3D_WORKSPACE` | ✅ corretta (ultima attività 24/11) |
| LYRA_3D_WORKSPACE | Lyra 2.0 — capelli realtime v08 | `LYRA_3D_WORKSPACE` | ✅ corretta (avviata da "Dove siamo rimasti") |
| mcp-for-blender | **LYRA 2.0 — progetto principale** | `C:\Users\utente\mcp-for-blender` | ⚠️ lavoro Lyra in una cartella sbagliata (ultima attività 22/11) |
| Nessuna cartella | Ambiente per mcp-for-blender | cartella temporanea dell'app (`AppData\Local\Claude-Data\…\scratch-2026-11-22-8297ed`, contiene solo `mfb`) | ⚠️ nessun progetto |
| Nessuna cartella | **Lyra L7.5: espressioni E0–E7 e vita nel parlato** | stessa cartella temporanea; avviata da "Ambiente per mcp-for-blender" | 🔴 **in esecuzione** e scrive in `LYRA_3D_WORKSPACE` |
| lyra-intelligence-studio ☁ | ❓ | ❓ | le icone a nuvola indicano sessioni/ambienti cloud: non visibili dagli strumenti di questa sessione |
| xr-reset-landing ☁ | ❓ | ❓ | idem |

### Memoria di Claude per progetto (✅ `~\.claude\projects\`)
| Cartella di lavoro | Conversazioni | Memorie |
|---|---|---|
| `LYRA_3D_WORKSPACE` | 3 | 4 (stato Lyra, metodo, ecosistema) |
| `mcp-for-blender` | 1 | **3 memorie su Lyra** (progetto Lyra 2.0, capelli RosaPerla…) |
| cartella temporanea | 2 | 0 |
La memoria è legata alla cartella: le sessioni avviate fuori da `LYRA_3D_WORKSPACE` **non vedono** lo stato di Lyra.

## 2. Struttura consigliata 💡
| Progetto | Cartella (invariata) | Cosa contiene | Sessioni Claude |
|---|---|---|---|
| **Lyra 2.0** | `C:\Users\utente\LYRA_3D_WORKSPACE` | modello, DAZ/Blender, MASTER/REALTIME/GLB, capelli, rig, abito, viewer WebXR, animazioni, L7 voce, L7.5 espressioni, docs | tutte le sessioni Lyra si aprono **qui** |
| **mcp-for-blender** | `C:\Users\utente\mcp-for-blender` | solo installazione/configurazione MCP e test tecnici | solo sessioni sull'MCP |
| **Intelligence Studio** | `C:\Users\utente\Dev\lyra-intelligence-studio` | app di produzione video (Codex) | separate, nessun trasferimento di codice |
| **XR Reset landing** | `C:\Users\utente\Dev\XR_RESET_BUNDLE\landing-page` | landing indipendente | separate |
Nessuno spostamento fisico è necessario: le cartelle sono già al posto giusto. Il disordine riguarda **le conversazioni**, non i file.

## 3. Duplicati verificati
| Elemento | Copie | Valutazione |
|---|---|---|
| lyra-intelligence-studio | `Dev\…` (repo attivo) · `.codex\worktrees\…` (worktree Codex) · `Documents\BACKUP_ASUS\Dev\…` (copia senza Git) | il worktree è normale; il backup è una copia: non cancellare senza confronto (❓ dimensione e data non misurate per non fare scansioni pesanti) |
| `mcp-for-blender\integrations\claude\mcp-for-blender` | sottocartella con lo stesso nome | parte del repo upstream (plugin Claude), non un duplicato |
| Memorie Lyra | in `LYRA_3D_WORKSPACE` e in `mcp-for-blender` | contenuti sovrapposti; quelle di `mcp-for-blender` sono del 22/11 (più vecchie) |
Nessuna cartella Lyra duplicata sul disco.

## 4. Problemi rilevati
1. 🔴 **Due sessioni lavorano sugli stessi file di Lyra**: "Lyra L7.5" (in esecuzione, cartella temporanea) ha creato/modificato tra le 09:26 e le 09:31 `web/lyra-slice/src/speech-life.js`, `speech-life-tests.js`, `test-v33.jsx`, `docs/HANDOFF_LYRA_NUOVA_SESSIONE.md`, `docs/L7_piano_voce_visemi_2026-11-25.md`, `docs/RIPARTENZA_AGENTE.md` e 3 immagini in `reports/lyra2/`. Se anche questa sessione scrivesse lì, una sovrascriverebbe l'altra. Il workspace non è sotto Git: non c'è modo automatico di recuperare una sovrascrittura.
2. ⚠️ "LYRA 2.0 — progetto principale" ha come cartella `mcp-for-blender`: il suo contesto e le sue memorie Lyra stanno nel progetto sbagliato.
3. ⚠️ "Ambiente per mcp-for-blender" e "Lyra L7.5" sono senza cartella: non vedono `CLAUDE.md` né la memoria di Lyra.
4. ⚠️ `LYRA_3D_WORKSPACE` non ha controllo di versione (CLAUDE.md §4 lo segnala già come valutazione aperta).
5. ℹ️ Studio: 24 modifiche non committate sul branch di Codex (normale per lavoro in corso, da non toccare).

## 5. Operazioni sicure (nessun rischio per i file)
- Lasciare finire la sessione L7.5 e **non** lavorare sugli stessi file da altre sessioni nel frattempo.
- Aprire d'ora in poi le nuove sessioni Lyra con cartella `C:\Users\utente\LYRA_3D_WORKSPACE`.
- Creare gruppi nella barra laterale (es. "Lyra 2.0", "MCP Blender", "Archivio") e archiviare le conversazioni concluse: cambiano solo la vista, non i file.
- Leggere e confrontare (senza scrivere) le 3 memorie Lyra di `mcp-for-blender` con quelle del workspace.

## 6. Operazioni che richiedono la tua approvazione
| # | Operazione | Effetto | Rischio |
|---|---|---|---|
| A | Archiviare "LYRA 2.0 — progetto principale", "Ambiente per mcp-for-blender" e, quando ha finito, "Lyra L7.5" | spariscono dalla lista attiva, restano recuperabili | nessuno sui file |
| B | Creare i gruppi della barra laterale e spostarvi le sessioni | solo organizzazione visiva | nessuno |
| C | Copiare nella memoria del workspace le informazioni utili delle memorie Lyra di `mcp-for-blender` (senza cancellare le originali) | le nuove sessioni Lyra le vedono | basso |
| D | Inizializzare Git (+ LFS o esclusione di `.blend`/`.glb`/`node_modules`/`tools/`) in `LYRA_3D_WORKSPACE`, solo per docs e codice | storico e recupero delle sovrascritture | medio: va definito cosa escludere; nessun push |
| E | Decidere del backup `Documents\BACKUP_ASUS\Dev\lyra-intelligence-studio` (tenere / archiviare) | spazio | da confrontare prima con il repo |
Non serve spostare né rinominare cartelle.

## 7. Come associare le chat ai progetti
- In Claude Code la cartella di una conversazione **si sceglie quando la si crea e non si può cambiare dopo**: per "spostare" una chat si apre una nuova sessione nella cartella giusta, partendo dall'handoff (`docs/HANDOFF_LYRA_NUOVA_SESSIONE.md`), e si archivia la vecchia.
- Nuova sessione Lyra: nella schermata di nuova sessione scegli la cartella `C:\Users\utente\LYRA_3D_WORKSPACE` (non "Nessuna cartella", non `mcp-for-blender`).
- Sessioni avviate da un'altra sessione ereditano la sua cartella: per questo L7.5 è finita in una cartella temporanea.
- Le sezioni ☁ `lyra-intelligence-studio` e `xr-reset-landing` sono sessioni o ambienti cloud collegati ai repository GitHub: ❓ non visibili da qui; controllale tu dal pannello (sezione e menu "…").

## 8. Interventi eseguiti
- 2026-11-27, su richiesta dell'utente: "LYRA 2.0 — progetto principale" e "Lyra L7.5: espressioni E0–E7 e vita nel parlato" spostate (dalle sessioni stesse) nella cartella `C:\Users\utente\LYRA_3D_WORKSPACE`; L7.5 staccata da "Ambiente per mcp-for-blender". ✅ Verificato dall'app (cwd = LYRA_3D_WORKSPACE). Nessun file spostato, modificato o cancellato.
- Le loro memorie restano nei progetti di origine (`C--Users-utente-mcp-for-blender`, cartella temporanea): intervento C ancora da approvare.

## 9. Analisi interna di `LYRA_3D_WORKSPACE` (2026-11-27, sola lettura)
**Integrità ✅**: hash di MASTER v11, REALTIME v75, GLB v32 e v33 invariati. Nessun file `.blend1`/temporaneo. Struttura conforme a CLAUDE.md §8 (archive, references, daz, blender, exports, web, docs, reports) più `tools/` (TTS L7, 776 MB).

| Cartella | Dimensione | Stato |
|---|---|---|
| blender/ (master 14 · realtime 88 · checkpoints 3 · textures 1) | 2,0 GB | ordinata, nomi conformi; 8 file `.npz` di dati intermedi (capelli, neutro) mescolati ai `.blend` |
| exports/glb (desktop 43 · quest3 33 · anim 1 · 9 cartelle `textures_*`) | 1,5 GB | storico delle versioni; le cartelle `textures_*` (~100 MB) sono usate dagli script capelli: tenere |
| references/ | 787 MB | lyra1 744 MB (sola lettura), moodboard, animation, posture, scarpe |
| reports/ | 387 MB | 719 file (574 png, 8 mp4) |
| tools/ | 776 MB | venv TTS 222 MB + modelli 555 MB |
| web/lyra-slice | public 179 MB · dist 177 MB (+ node_modules) | vedi problemi 2–3 |
| docs/ | 608 KB | 15 documenti + 47 script |

**Problemi trovati**
1. 🔴 **`mfb/` nella radice** (2,9 MB, creata oggi 09:37): copia di `mcp-for-blender` senza Git (`addon.py` identico all'originale). Arriva dalla cartella temporanea della sessione L7.5 al momento dello spostamento. Non appartiene a Lyra.
2. ⚠️ **26 GLB vecchi (v07–v31) in `web/lyra-slice/public`** (162 MB): copie identiche di `exports/glb/quest3`, **non usate** dal codice (il viewer usa solo v32, v33 e l'idle). Rallentano build e copia sul Quest.
3. ⚠️ **`web/lyra-slice/dist`** (177 MB): build vecchia, si rigenera con `npm run build`; contiene le stesse copie.
4. ⚠️ **CLAUDE.md non aggiornato**: §10 "Stato attuale" dice "L0 completata, prossimo L1" (il progetto è a L7); §8 non elenca `tools/`, `exports/glb/anim`, `blender/textures`. Le nuove sessioni leggono prima questo file.
5. ⚠️ **Più punti di ingresso**: `HANDOFF_LYRA_NUOVA_SESSIONE.md` (attuale, 27/11), `RIPARTENZA_AGENTE.md` (27/11), `HANDOFF_L7_NUOVA_SESSIONE.md` e `HANDOFF_CODEX_INTEGRATION.md` (25/11, superati o per Codex).
6. ℹ️ MASTER v12/v13 (`render_capelli_v29`, `render_fili_v29`) esistono ma l'ufficiale resta v11: da indicare nell'handoff come file di render.
7. ℹ️ Workspace senza Git (vedi §6 D).

**Interventi proposti (tutti da approvare)**
| # | Intervento | Spazio | Rischio |
|---|---|---|---|
| 1 | Spostare `mfb/` in `archive/mfb_copia_2026-11-27/` (o eliminarla: l'originale è in `C:\Users\utente\mcp-for-blender`) | 3 MB | nessuno |
| 2 | Spostare i 26 GLB v07–v31 da `web/lyra-slice/public` in `archive/` (restano anche in `exports/glb/quest3`) | 162 MB | nessuno: verificati identici e non usati |
| 3 | Eliminare `web/lyra-slice/dist` (rigenerabile) | 177 MB | basso |
| 4 | Aggiornare CLAUDE.md §8 e §10 (stato L7, cartelle nuove, puntatore all'handoff) | — | basso (file di istruzioni) |
| 5 | Spostare i due handoff del 25/11 in `archive/handoff_2026-11-25/` e lasciare un solo punto di ingresso | — | nessuno |
| 6 | Raccogliere i `.npz` in `blender/data/` | — | **medio**: gli script li cercano nel percorso attuale → solo dopo aver aggiornato gli script |

## 10. Pulizia eseguita (2026-11-27, interventi 1–5 approvati dall'utente)
1. ✅ `mfb/` → `archive/mfb_copia_2026-11-27/` (93 file).
2. ✅ **24** GLB v07–v31 (non 26: v32 e v33 restano) → `archive/web_public_glb_v07-v31_2026-11-27/` (162 MB), dopo verifica byte per byte con `exports/glb/quest3` (dove restano 33 GLB). In `public/` rimangono solo v32, v33 e l'idle.
3. ✅ `web/lyra-slice/dist` eliminata (177 MB; si rigenera con `npm run build`).
4. ✅ CLAUDE.md §8 (struttura con `tools/`, `exports/glb/anim`, `textures_*`, `public/`) e §10 (stato attuale + punto di ripartenza unico) aggiornati.
5. ✅ `HANDOFF_L7_NUOVA_SESSIONE.md` e `HANDOFF_CODEX_INTEGRATION.md` → `archive/handoff_2026-11-25/`; riferimenti aggiornati in `LYRA_ECOSYSTEM_ARCHITECTURE.md` e `RIPARTENZA_AGENTE.md`.
Verifiche dopo la pulizia: hash di MASTER v11, REALTIME v75, GLB v32 (anche in `public/`) e v33 invariati; viewer ufficiale e pagina di prova v33 si caricano senza errori in console.
