# Lyra 2.0 — Caso studio della sessione del 23/11/2026

> Dal MASTER Blender al Meta Quest 3, e un nuovo aspetto guidato dai video di riferimento.
> Per un agente che riprende il lavoro: leggi prima `docs/RIPARTENZA_AGENTE.md` (stato, regole, prossimi passi).
> Legenda: ✅ verificato · 💡 proposta · ❓ non verificato. Immagini in `reports/lyra2/screens/`.

## In sintesi

| Fase | Risultato |
|---|---|
| 1. Test end-to-end ("vertical slice") | ✅ Lyra (senza capelli) → GLB → React Three Fiber → **Quest 3 a 116–120 FPS**, caricamento 2,4–3,1 s |
| 2. Neutro senza sorriso | ✅ shape key correttiva, variante C (MASTER v05) |
| 3. Analisi di 5 video di riferimento | ✅ 7 espressioni (E1–E7) + nuovo riferimento per l'aspetto |
| 4. Aspetto verso i video | ✅ occhi, sopracciglia, trucco, pelle, fronte, colore dei capelli (MASTER v06 → v10) |
| Da fare | GLB dalla v10 + prova sul Quest → L3 espressioni → lunghezza capelli, gonna, scarpe |

Strumenti: Blender 5.3 in background con script Python (Blender MCP non disponibile in questa sessione), Cycles GPU (GTX 1650), Node/Vite/React Three Fiber/@react-three/xr, Khronos glTF Validator, browser integrato per leggere i video.

---

## 1. Test end-to-end (vertical slice)

**Obiettivo:** scoprire subito i limiti della pipeline realtime prima di rifinire il MASTER.

**Come:** copia della v02 (senza capelli) → 12 forme "cotte" in shape keys (6 ARKit + 6 visemi) → materiali glTF semplici, texture a 2K/1K → GLB → viewer R3F con WebXR → Quest 3 via Wi-Fi (HTTPS locale).

![Forme cotte](screens/SLICE_B_jawOpen.png)

| Metrica | Valore |
|---|---|
| Triangoli | 111.466 (budget 30–60k) |
| Draw call | 18 (budget ≤ 6–8) |
| Texture in VRAM (stima) | ~177 MB (budget < 60 MB) |
| GLB | 18,6 MB · glTF Validator **0 errori** |
| **Quest 3** | **116–120 FPS** in XR · caricamento 2,4–3,1 s · nessun crash |

**Problemi trovati e risolti:**
- in Blender 5.3 le shape keys nuove nascono attive → neutro deformato fino a 58 mm; ora vengono azzerate in modo esplicito;
- le sopracciglia Card non hanno morph propri → il movimento viene trasferito dalla pelle sotto;
- UV in UDIM (5 riquadri) → riportate nel riquadro 0–1;
- occhi bianchi: l'iride (immagine 2:1) occupa solo la metà alta delle UV;
- in VR mancava il modo di uscire → pannello 3D con Esci, Visemi, Blink ed espressioni, verificato sul visore.

Report: `SLICE_test_2026-11-23.md`.

## 2. Neutro senza sorriso

Il Face Transfer aveva "stampato" un leggero sorriso nella forma del volto. Correzione: shape key `LYRA_NeutralFix` = −k × FACS MouthSmile, con 4 varianti a confronto; scelta dell'utente: **C (−0,50)**.

![Varianti del neutro](screens/NEUTRO_mosaico_neutro.png)
![Espressioni di controllo](screens/NEUTRO_mosaico_espressioni.png)

## 3. I video di riferimento

5 video dell'utente (presentazione, tunnel, sguardo/XR Reset, portale, turnaround), letti estraendo i fotogrammi con il sequencer di Blender. Catalogo delle espressioni **E1–E7** con le ricette ARKit: `L3_analisi_video_espressioni_2026-11-23.md`. Decisione dell'utente: i video valgono **anche per l'aspetto** (`CLAUDE.md` §2).

## 4. Aspetto verso i video (MASTER v06 → v10)

### 4.1 Forma del viso: cursori DAZ applicati in Blender
I `.dsf` di Head Asymmetry si possono applicare in Blender senza DAZ (errore 0,0001 mm), ma spostano al massimo 2,5 mm → effetto troppo piccolo.

![Varianti forma del viso](screens/B1_mosaico_volto.png)

### 4.2 Occhi e sopracciglia (v06)
Scoperta chiave: l'"alone scuro" veniva dalla **luce** (un solo punto luce dall'alto) e da occhi e sopracciglia **fotografati nella texture** del Face Transfer.
- texture del viso pulita (riempimento a più scale + grana della pelle);
- luci da ritratto (key, fill, rim);
- sopracciglia castano medio, più sottili; ciglia più lunghe con i morph DAZ;
- iride **13** (azzurro-grigia), scelta dell'utente.

![Prove occhi](screens/OCCHI3_mosaico.png)
![v06 primo piano](screens/V06_primo_piano.png)

### 4.3 Trucco (v07)
10 trucchi del Makeup System DAZ provati sulla pelle (il trucco sta nel canale alfa della texture colore). Scelta: **look 1 più intenso** = ombretto Amelia 02 (0,80) + eyeliner Snow Queen 02 (1,00) + rima Amelia 04 (0,35), come livelli regolabili nello shader.

![Catalogo trucchi](screens/TRUCCO_anteprime.png)
![v07 vs video](screens/V07_confronto_video.png)

### 4.4 Pelle e capelli (v08)
Tono della pelle "abbronzato" su tutti i materiali; capelli da rosa freddo a corallo (copia del materiale: l'asset originale non si tocca).

![Pelle e capelli](screens/PC_mosaico.png)

### 4.5 Fronte più bassa (v09)
Abbassare solo i capelli non bastava (−5 / −13 mm). Causa: proporzioni (fronte ≈ 2/3 della parte bassa del viso, nel video ≈ 1/2). Soluzione: shape key `LYRA_FronteBassa` (calotta −16 mm) e capelli riadattati in automatico.

![Fronte](screens/FRONTE_mosaico.png)

### 4.6 Colore dei capelli (v10)
Corallo-pesca su quasi tutta la lunghezza, schiarimento caldo solo sulle punte (video 4–5).

![Prove colore](screens/V09COL_mosaico.png)
![v10 vs video 5](screens/V10_confronto_video.png)

---

## Lezioni per il prossimo agente
1. **Prima di giudicare l'aspetto, usa una luce da ritratto**: la luce della scena DAZ faceva sembrare infossati gli occhi.
2. **Workbench inganna sui colori** (sopracciglia "bianche"): confronta sempre in Cycles.
3. **Le scelte estetiche sono dell'utente**: prepara 3–4 varianti in mosaico accanto al fotogramma del video e lascia scegliere.
4. **Ogni modifica è reversibile**: shape key, nodo con un nome `LYRA_*` o proprietà con il valore originale; ogni passo è una nuova versione numerata.
5. Con 8 GB di RAM: un Blender alla volta in background, capelli nascosti quando non servono, render 480–600 px.
6. Prima di confrontare due versioni, verifica sempre l'hash: la versione precedente deve restare intatta.

## Prossimi passi (decisi dall'utente)
1. GLB dalla v10 (trucco, tono e pulizia cotti nelle texture, capelli esclusi) → prova sul Quest.
2. **L3 — espressioni dei video**: ARKit-52 + 15 visemi, poi i preset E1–E7 con confronto ai fotogrammi.
3. Aperti: lunghezza e ricci dei capelli, gonna, scarpe, arco delle sopracciglia, licenze Daz Interactive.
