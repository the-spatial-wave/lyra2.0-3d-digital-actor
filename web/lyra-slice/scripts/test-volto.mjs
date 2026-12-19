// L8 (19/12): test del modulo puro delle chiavi di microespressione (src/l8-volto-chiavi.js). Uso: node scripts/test-volto.mjs
import fs from 'node:fs';
import { prossimoNome, pulisci } from '../ripresa-save.js';
import { inviluppo, fine, intervalliVoce, voce, scartiAt, applica, pesiDaControlli, descrivi } from '../src/l8-volto-chiavi.js';

let ok = 0, ko = 0;
const t = (nome, cond, info = '') => { if (cond) ok++; else { ko++; console.log('✗', nome, info); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

// inviluppo: 0 prima, salita morbida, tenuta, rientro morbido, 0 dopo
const c = { t: 10, entrata: 0.2, tenuta: 0.4, uscita: 0.5, k: 1, pesi: { browOuterUpRight: 0.3 } };
t('prima della chiave = 0', inviluppo(c, 9.99) === 0);
t('a metà salita = 0,5', near(inviluppo(c, 10.1), 0.5));
t('tenuta = 1', inviluppo(c, 10.2) === 1 && inviluppo(c, 10.6) === 1);
t('a metà rientro = 0,5', near(inviluppo(c, 10.85), 0.5));
t('dopo la fine = 0', inviluppo(c, fine(c) + 1e-6) === 0 && near(fine(c), 11.1));
t('salita senza scatti (monotona)', [...Array(20)].every((_, i) => inviluppo(c, 10 + i * 0.01) <= inviluppo(c, 10 + (i + 1) * 0.01) + 1e-12));

// voce reale della scena 02 (Mi presento): fonemi in tempo della scena con il parlato a 1,40 s
const tl = JSON.parse(fs.readFileSync(new URL('../public/l7a/scene/scena02.timeline.json', import.meta.url), 'utf8'));
const iv = intervalliVoce(tl, 1.4);
t('intervalli di voce ordinati e separati', iv.every((x, i) => x[1] > x[0] && (!i || x[0] > iv[i - 1][1])));
t('«prova» (11,93 s) è dentro la voce', voce(iv, 12.1) === 1, String(voce(iv, 12.1)));
t('pausa prima di «Facciamo» (11,0 s) = 0', voce(iv, 11.0) === 0);
t('dopo l’ultima parola (12,8 s) = 0', voce(iv, 12.8) === 0, JSON.stringify(iv[iv.length - 1]));

// scarti: sopracciglio pieno anche durante la voce; bocca azzerata durante la voce, intera nelle pause
const sorr = { t: 10.9, entrata: 0.05, tenuta: 2, uscita: 0.1, pesi: { mouthSmileLeft: 0.4, browInnerUp: 0.1 } };
const nParola = scartiAt([sorr], 12.1, iv), nPausa = scartiAt([sorr], 11.0, iv);
t('durante la voce: bocca 0 (comanda il lip-sync)', !nParola.mouthSmileLeft, JSON.stringify(nParola));
t('durante la voce: sopracciglio intero', near(nParola.browInnerUp, 0.1));
t('nella pausa: bocca intera', near(nPausa.mouthSmileLeft, 0.4));
t('chiavi sovrapposte si sommano', near(scartiAt([c, { ...c, pesi: { browOuterUpRight: 0.2 } }], 10.4, iv).browOuterUpRight, 0.5));
t('intensità k', near(scartiAt([{ ...c, k: 0.5 }], 10.4, iv).browOuterUpRight, 0.15));
t('bozza piena a scena ferma', near(scartiAt([], 5, iv, { browInnerUp: 0.2 }).browInnerUp, 0.2));

// applica: limiti 0–1; senza chiavi i pesi restano identici (scene senza la traccia)
const w0 = { browOuterUpRight: 0.9, eyeBlinkLeft: 0.1, mouthSmileLeft: 0.15 };
t('nessuna chiave = pesi identici', JSON.stringify(applica({ ...w0 }, scartiAt(undefined, 12, iv))) === JSON.stringify(w0));
t('limite a 1', applica({ ...w0 }, { browOuterUpRight: 0.3 }).browOuterUpRight === 1);
t('scarto negativo limitato a 0', applica({ ...w0 }, { eyeBlinkLeft: -0.3 }).eyeBlinkLeft === 0);

// controlli → pesi
const sig = { mouthSmileLeft: 1, mouthSmileRight: 0.95, LYRA_Signature_Smile_Corrective: 0.7 };
const p = pesiDaControlli({ browInnerUp: 0.1, browOuterUp: { l: 0, r: 0.3 }, eyeBlink: 0.2, sorriso: 0.5 }, sig);
t('un sopracciglio solo (lato destro di Lyra)', p.browOuterUpRight === 0.3 && !('browOuterUpLeft' in p));
t('simmetrico su entrambi i lati', p.eyeBlinkLeft === 0.2 && p.eyeBlinkRight === 0.2);
t('sorriso = frazione della ricetta', near(p.mouthSmileRight, 0.475) && near(p.LYRA_Signature_Smile_Corrective, 0.35));
t('descrizione leggibile', descrivi({ controlli: { browOuterUp: { l: 0, r: 0.3 } } }) === 'alza la coda dx 30%', descrivi({ controlli: { browOuterUp: { l: 0, r: 0.3 } } }));

// nomi delle nuove riprese: mai sovrascritte, mai dentro la numerazione delle schede
const ci = (...n) => (x) => n.includes(x);
t('v6 → v7', prossimoNome('scena02_r2_sig_presento_v6', ci()) === 'scena02_r2_sig_presento_v7');
t('v7 occupata → v8', prossimoNome('scena02_r2_sig_presento_v6', ci('scena02_r2_sig_presento_v7')) === 'scena02_r2_sig_presento_v8');
t('ripresa di scheda → _volto_v1', prossimoNome('prova_propongo_scheda_v2', ci()) === 'prova_propongo_scheda_v2_volto_v1');
t('_volto_v1 → _volto_v2', prossimoNome('prova_propongo_scheda_v2_volto_v1', ci()) === 'prova_propongo_scheda_v2_volto_v2');
t('scheda di prova → _volto_v1', prossimoNome('prova_propongo_scheda_prova', ci()) === 'prova_propongo_scheda_prova_volto_v1');
t('scena senza numero → _v2', prossimoNome('scena02_r2_sig', ci()) === 'scena02_r2_sig_v2');
t('pulisci: morph non validi rifiutati', (() => { try { pulisci([{ t: 1, pesi: { 'a b': 1 } }]); return false; } catch { return true; } })());
t('pulisci: valori limitati', pulisci([{ t: 1, k: 9, pesi: { browInnerUp: 5 } }])[0].pesi.browInnerUp === 1);

// riprese salvate dalla Sala di ripresa: identiche alla scena di partenza tranne volto_chiavi (e nome, riferimento, ripresa_volto)
const DIR = new URL('../public/scene/', import.meta.url);
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.json')) continue;
  const j = JSON.parse(fs.readFileSync(new URL(f, DIR), 'utf8')); if (!j.ripresa_volto) continue;
  const b = JSON.parse(fs.readFileSync(new URL(j.ripresa_volto.base + '.json', DIR), 'utf8'));
  const via = (o) => { const c = JSON.parse(JSON.stringify(o)); for (const k of ['nome', 'riferimento', 'ripresa_volto']) delete c[k]; delete c.tracce.volto_chiavi; return JSON.stringify(c); };
  t(`${f}: uguale a ${j.ripresa_volto.base} tranne le chiavi del volto`, via(j) === via(b));
  t(`${f}: chiavi valide`, (j.tracce.volto_chiavi || []).every((c) => Number.isFinite(c.t) && c.pesi && typeof c.pesi === 'object'));
}

console.log(`${ok}/${ok + ko} test volto superati`);
process.exit(ko ? 1 : 0);
