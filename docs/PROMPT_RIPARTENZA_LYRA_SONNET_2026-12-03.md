# Prompt di ripartenza — Lyra 2.0 con Sonnet (dal 2026-12-03, sera)

**Prima di incollare il prompt**, nella nuova conversazione:
1. Apri la conversazione con la cartella **`C:\Users\utente\LYRA_3D_WORKSPACE`** e scegli **Sonnet** come modello.
2. **Una sola conversazione alla volta** modifica il workspace: chiudi o lascia ferme le altre (questa sessione Fable è chiusa).
3. Blender deve avere aperto **`blender/realtime/lyra2_REALTIME_v80_pelle.blend`** (ultima copia sperimentale). L'add-on MCP risponde su 127.0.0.1:9876; non c'è un server MCP Blender configurato nell'app: si usa lo script `docs/scripts/bmcp.py` (`python -I bmcp.py script.py`), se presente, altrimenti l'add-on via socket come nei report.
4. Stato in Notion: https://app.notion.com/p/42bd9cb0aa008107bc4dc3e24195fc84 (sezione "Raffinamento artistico del volto").
5. Servizi voce/ascolto spenti: non servono per V4.1.

---

```
LYRA 2.0 — RIPARTENZA 03/12/2026 (sera) | V4.1 LIGHTING & TONE MAPPING

Claude, riprendiamo Lyra 2.0. Agisci come Lighting/Look-dev artist e 3D
Technical Director. Italiano, risposte brevi, attenzione ai crediti.
Distingui ✅ verificato · 💡 proposto · ❓ non verificato.

1. LEGGI SOLTANTO, IN QUEST'ORDINE (non rileggere altro, non ripetere audit)
- CLAUDE.md (§2, §6, §10)
- docs/HANDOFF_LYRA_NUOVA_SESSIONE.md (solo il blocco "Raffinamento
  artistico del volto — stato consolidato")
- reports/lyra2/L8_V4_pelle_labbra_confronto_2026-12-03.md (§2 diagnosi,
  §5, §7) e il mosaico L8_V4_pelle_labbra_confronto_2026-12-03.png
Se serve il dettaglio di una chiave: report L8_V1C / L8_V2_sguardo_confronto /
L8_V3_labbra_sorriso (stessa cartella). Hash ufficiali: handoff §2.

2. DECISIONI GIÀ PRESE (non riaprirle)
- V1 variante C "soft heart" approvata (chiave LYRA_V1_C a 1).
- V2 approvata: iride x1,28 ritoccata (V x0,80 / S +0,05), sopracciglia
  -2 mm (LYRA_V2_sopracciglia_2mm a 1), 18 chiavi follower delle ciglia,
  palpebre NON toccate.
- V3 geometria labbra approvata: LYRA_V3_labbra a 1 (scelta iniziale);
  LYRA_V3_sorriso_angoli a 0,65 solo nelle ricette D/E (da validare).
- V4 approvata come base sperimentale, texture labbra comprese
  (provvisorie): mappe in exports/glb/textures_v14_V4/, normal strength
  1,15. NON aumentare oltre la saturazione della pelle.
- Ultima versione sperimentale: blender/realtime/lyra2_REALTIME_v80_pelle.blend
  (v79 ha le roughness v3 taggate sRGB: usa v80).
- Nessun GLB v34 esportato. Nessuna promozione al MASTER v11, al REALTIME
  v75 o al viewer ufficiale. C2 e P01-2 sospesi. V5 capelli NON autorizzato.
  Lyra Intelligence Studio NON si integra.

3. RICETTA PER I CONFRONTI
C 1 · sopracciglia -2 mm 1 · LYRA_V3_labbra 1 · riposo = eyeBlink 0,12,
mouthSmile 0,15, cheekSquint 0,10 · sorriso D = mouthSmile 1, cheekSquint 0,75,
eyeSquint 0,5, eyeBlink 0,15, noseSneer 0,15, mouthUpperUp 0,5, mouthDimple 0,2,
jawOpen 0,05 + LYRA_V3_sorriso_angoli 0,65. Camere V1_cam_front e V1_cam_34,
700x900, Cycles 24 campioni, output nella cartella temporanea.
Luce attuale: Lyra_Key (area 70 W, calda) · Lyra_Fill (25 W) · Lyra_Rim (35 W),
world HDRI bianco a 1,0, esposizione -0,6, AgX. Misurato: la pelle resa esce
S 0,10-0,18 contro S 0,34-0,46 del riferimento, con metà del contrasto locale,
mentre la texture è già vicina al riferimento (S 0,41 mediana).

4. V4.1 — COSA FARE
Obiettivo: capire quanto della distanza estetica dalla Lyra AI
(references/moodboard/lyra2_face_transfer_source_v01.png, video 1) dipende
da illuminazione e tone mapping, SENZA modificare mesh, morph, texture,
materiali, capelli o viewer.
a) In sola lettura: confronta le impostazioni di luce/tone mapping del
   viewer v33 (web/lyra-slice/test-v33.html e i suoi moduli: esposizione,
   tone mapping Three.js, luci, environment) con quelle della scena Blender.
   Solo lettura: nessuna modifica ai file del viewer.
b) Proposta breve (vantaggi, rischi, cosa cambia solo nel confronto e cosa
   varrebbe anche nel viewer), poi il mio via.
c) UNA sola prova artistica in una copia v81 (es. key piu' laterale e
   meno frontale, ambiente piu' scuro/neutro, esposizione e look), con le
   luci nuove in una collection separata e quelle vecchie conservate.
d) UN solo mosaico: riferimento AI · v80 con luce attuale · v80 con luce
   V4.1; frontale e tre quarti; riposo e sorriso D. Stesso materiale in
   entrambe le colonne 3D, cambia solo la luce.
e) Fermati dopo il confronto. Aggiorna report (L8_V4.1), handoff, memoria.

5. VINCOLI
Niente installazioni, download, API a pagamento, commit o push. Versioni
numerate (v81), mai sovrascrivere v75/v80/MASTER. Nessun GLB. Non toccare
Intelligence Studio, Immersive Web, XR Reset, configurazione MCP. Crediti:
niente render dedicati oltre gli 8 del mosaico; niente nuove analisi.
```
