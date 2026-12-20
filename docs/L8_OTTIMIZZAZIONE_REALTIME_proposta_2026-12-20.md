# L8 — Ottimizzazione del realtime: proposta (20/12/2026)

> Solo proposta: nulla è stato modificato. Base: GLB finale v36 (`docs/LYRA2_GLB_FINALE_v36.md`).
> Regole: volto mai ridotto; capelli approvati (v66 con ritocchi a mano, da non rigenerare); ogni passo con confronto A/B e prova sul Quest.

## 1. Dove sta il costo (✅ letto dal file v36 Quest)

| Parte | Triangoli | Quota | Note |
|---|---|---|---|
| **Capelli (card)** | 90.512 | **40,7 %** | alfa in *blend*: molti strati sovrapposti = lavoro di riempimento per la GPU |
| Abito (gonna) | 37.314 | 16,8 % | alfa *mask* |
| **Scarpe** | 20.332 | **9,1 %** | piccole sullo schermo |
| Corpo (braccia, gambe, busto, unghie) | 38.700 | 17,4 % | 67 morph; parte del busto e delle cosce sta sotto l'abito |
| Testa e bocca | 21.604 | 9,7 % | **intoccabile** |
| Occhi, sopracciglia, ciglia, accessori | ~13.800 | 6,2 % | |
| **Totale** | **222.310** | | 30–60k indicativi in CLAUDE.md §5E |

**Texture**: 29, circa **238 MB in VRAM** non compresse (il budget indicativo è < 60 MB). `head_r` compare due volte: la bocca usa ancora la vecchia mappa (nota del 04/12).

**Cosa sappiamo già del Quest** (misure 04/12 e 18–20/12):
- il limite è la **GPU**; la CPU è 4,5 ms nella Sala e 2,5 ms nella scena separata;
- luce V4.1 +2,3 ms; ogni morph attivo +0,55 ms (sorrisi e parlato);
- sessione a **120 Hz**: le scene stanno a 64–80 FPS, con p95 17–20 ms, quindi nessuna frequenza è tenuta in modo costante;
- foveazione già al massimo (predefinita di three.js).

## 2. Proposte, in ordine (guadagno / rischio)

| # | Intervento | Guadagno atteso 💡 | Rischio per l'aspetto | Lavoro |
|---|---|---|---|---|
| **A** | **Frequenza della sessione 72 o 90 Hz invece di 120** (scelta in pagina, confronto con «▶ Test scene») | movimento regolare senza cali: oggi la GPU non arriva a 120, il visore alterna fotogrammi | **nessuno** | piccolo, solo pagina |
| **B** | **Texture compresse KTX2** (UASTC su volto, normal e capelli; ETC1S su corpo, abito e scarpe) + una sola `head_r` | VRAM ~238 → ~50–60 MB; meno banda per fotogramma; caricamento più leggero | basso–medio: artefatti possibili su pelle e bordi dei capelli → confronto A/B ravvicinato | medio: nuovo export v37, validazione |
| **C** | **Scarpe ridotte** 20k → ~5k triangoli | −15k triangoli (−7 %) | basso: sagoma da controllare da vicino | piccolo in Blender |
| **D** | **Geometria nascosta sotto l'abito** (busto e alto coscia mai visibili) | −5–8k triangoli, meno sovrapposizioni | medio: buchi visibili in qualche posa o gesto → controllo su tutte le pose, i gesti e la gonna in movimento | medio |
| **E** | **Gonna** 37k → ~22k, sagoma e orlo protetti | −15k triangoli | medio: silhouette e orlo | medio |
| **F** | **Capelli**: strati interni da *blend* a *mask* (con alpha-to-coverage) e/o −25–30 % di card interne | il guadagno più grande sulla GPU (riempimento) | **alto**: sono i capelli approvati | grande, solo con il tuo via esplicito |

Con **C + D + E** si scende a circa **185k** triangoli senza toccare né volto né capelli. Con anche **F** si arriva a circa **150k**.

## 3. Raccomandazione

1. **Subito A**: è una prova di pochi minuti sul Quest e non cambia nulla dell'aspetto. Si misura con lo stesso «▶ Test scene» a 72, 90 e 120 Hz.
2. **Poi B**: è il passo più utile per il Quest (la VRAM è 4 volte il budget) e non tocca la geometria. Diventa il GLB v37, da confrontare con il v36 da vicino.
3. **C**, se dopo A e B serve ancora margine. D ed E solo con prove sulle pose, F solo se tutto il resto non basta.

**Il budget di 30–60k triangoli non si raggiunge senza sacrificare i capelli approvati.** Propongo di sostituirlo con un criterio misurato sul visore: per esempio **72 FPS tenuti (p95 ≤ 13,9 ms) nelle scene di ripresa, texture < 60 MB in VRAM**. Il criterio va deciso da te.
