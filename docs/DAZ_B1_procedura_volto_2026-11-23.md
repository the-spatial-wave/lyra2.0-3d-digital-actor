# DAZ B1 — Forma del volto verso i video (procedura guidata)

> Piano: `docs/piano_aspetto_video_2026-11-23.md` (approvato) · Riferimento principale: `references/moodboard/video/frames/video1_08.5s_E2_frontale_sorriso_sicuro.png`
> Legenda: ✅ verificato · 💡 proposta · ❓ da verificare a vista

## Cosa cambiamo e perché ✅
Nel fotogramma frontale del video, Lyra ha:
- **zigomi alti e larghi** e **mento affusolato** (volto a cuore), viso più corto;
- **arcata sopracciliare** più alta e marcata, sopracciglia con arco "a tenda" nel terzo esterno;
- **occhi a mandorla** con l'angolo esterno leggermente sollevato;
- **labbra piene** con l'arco di Cupido definito.

In L1 abbiamo fatto il contrario (viso stretto e lungo). Ora torniamo indietro **a metà strada**, non oltre: si va per gradi.

## Preparazione (2 min)
1. Chiudi Blender se non ti serve (il PC ha 8 GB di RAM).
2. In DAZ Studio apri **`daz/scenes/lyra2_character_v05.duf`**.
3. **Non salvare** finché non te lo dico: alla fine useremo *Save As* → `lyra2_character_v06.duf`, così la v05 resta intatta.
4. Facoltativo, solo per il confronto: carica AK Curly Long Hair (15 Brandy Rose) **senza salvarlo** nella scena.
5. Seleziona **Genesis 9** → pannello **Shape** (Shaping) → cerca nel campo di ricerca il nome di ogni cursore.

## Passo B1.1 — Forma del viso (zigomi e mento)
Tutti i cursori sono doppi (Left / Right): metti **lo stesso valore su entrambi**.

| Cursore (Head Asymmetry) | Valore attuale | **Nuovo valore** 💡 | Effetto atteso |
|---|---|---|---|
| Face Heart L / R | −60 | **0** | Zigomi più larghi, mento più affusolato |
| Face Round L / R | −70 | **−40** | Viso meno stretto e allungato |
| Cheek Size L / R | −40 | **−15** | Guance/zigomi più pieni |
| Face Square L / R | −15 | −15 (invariato) | — |

📸 **Mandami**: screenshot del viewport **frontale** e di **3/4** (Iray preview o Filament), inquadrando la testa.

## Passo B1.2 — Arcata, occhi e labbra (dopo il mio OK su B1.1)

| Cursore | Valore attuale | **Nuovo valore** 💡 | Effetto atteso |
|---|---|---|---|
| Brow Height L / R | +20 | **+30** | Arcata più alta (prepara il nuovo arco delle sopracciglia) |
| Brow Size L / R | +5 | **+10** | Arcata più definita |
| Eyes Angle L / R | +10 | **+15** | Angolo esterno più sollevato (mandorla) |
| Mouth Mid Curve L / R | 0 ❓ | **+15** | Arco di Cupido più marcato |
| Lip Upper / Lower Thickness | +30 / +15 | invariati | — |
| Eyelids Upper / Lower Relax | −40 / +40 | invariati | Occhi già aperti |
| Mouth Angle | −10 | invariato | Il sorriso nel neutro lo corregge Blender (variante C) |

📸 **Mandami**: frontale, 3/4 e **profilo sinistro**.

## Passo B1.3 — Render Iray di controllo
- Render 600 × 800 px, inquadratura frontale della testa, luce morbida.
- Io lo affianco al fotogramma del video e ti propongo eventuali ritocchi di ±10.

## Regole
- Valori **identici L = R**, salvo tua scelta diversa.
- Se un valore ti sembra troppo, dimmelo: scendiamo di 10 alla volta.
- **Niente espressioni** attive quando salviamo.
- Alla fine: *File → Save As* → `C:\Users\utente\LYRA_3D_WORKSPACE\daz\scenes\lyra2_character_v06.duf`, solo dopo la tua approvazione del volto. Poi passiamo a B2 (sopracciglia), B3 (trucco) e B4 (pelle).
