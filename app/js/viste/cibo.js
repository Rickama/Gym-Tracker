// Diario alimentare, archivio, ricerca online e codice a barre.
import { S, salva, salvaKv, elimina } from '../stato.js';
import { html, num, perCampo, numeroTra, giorno, piuGiorni, dataRelativa, nuovoId, normalizza, arrotonda, copia } from '../util.js';
import { ALIMENTI } from '../alimenti.js';
import { perGrammi, totali } from '../nutrizione.js';
import { azioni, campi, viste, disegna, apriFoglio, chiudiFoglio, ridisegnaFoglio, conferma, messaggio, vuoto, riga, segmenti, campoTesto } from '../ui.js';
import { icona } from '../icone.js';
import { piano, vociDi } from '../piano.js';
import { resta } from './oggi.js';
import { in3d, palco } from '../3d/palco.js';
import * as OFF from '../off.js';

export const PASTI = { colazione: 'Colazione', spuntino1: 'Spuntino mattina', pranzo: 'Pranzo', spuntino2: 'Spuntino pomeriggio', cena: 'Cena' };
const OLIO = 'olio-oliva', CONDIMENTI = [['0', 'Nessuno'], ['5', '1 cucchiaino'], ['10', '1 cucchiaio'], ['20', '2 cucchiai']];
const MISURE = [['cucchiaio', 'cucchiai', 15], ['cucchiaino', 'cucchiaini', 5], ['bicchiere', 'bicchieri', 200]];
let g = giorno(), pasto = 'colazione', scheda = 'cerca', testo = '', online = null, cercando = false, q = null;

const trova = (id) => ALIMENTI.find((a) => a.id === id) || S.alimenti.find((a) => a.id === id);
const nomeCompleto = (a) => `${a.nome}${a.stato ? ` · ${a.stato}` : ''}`;
const kcal = (n) => (n === null || n === undefined ? 'kcal non indicate' : `${num(n, 0)} kcal`);

viste.cibo = () => {
  const p = piano(), voci = vociDi(g), t = totali(voci), completo = S.kv.completi.includes(g), ieri = vociDi(piuGiorni(g, -1)), incompleti = voci.filter((v) => v.kcal === null).length;
  const semi = S.diario.some((v) => v.giorno > piuGiorni(g, -7) && v.giorno <= g && /\b(noci|lino|chia)\b/i.test(v.nome));
  return { titolo: 'Cibo', corpo: html`
    <div class="capo" style="margin:-4px -8px 0"><button class="tondo" style="flex:none" data-az="ciboGiorno" data-v="-1" aria-label="Giorno precedente">${icona('sinistra')}</button><h2 style="text-align:center;flex:1">${dataRelativa(g)}</h2><button class="tondo" data-az="ciboGiorno" data-v="1" aria-label="Giorno successivo">${icona('destra')}</button></div>
    ${g === giorno() && in3d('shaker') ? html`${palco('shaker', { grammi: t.p, obiettivo: p.proteine })}<p class="nascosto">Shaker: ${num(t.p, 0)} g di proteine su ${num(p.proteine, 0)}</p>` : ''}
    <section class="scheda nutri blocco"><div class="valori">${resta(p.kcal, t.kcal, 'kcal', 'kcal')}${resta(p.proteine, t.p, 'g di proteine', 'g', 't2')}</div>
      ${incompleti ? html`<small>${incompleti === 1 ? '1 voce non ha' : `${incompleti} voci non hanno`} le calorie: il totale è incompleto.</small>` : ''}
      <details><summary>${icona('giu')}Carboidrati, grassi e fibre</summary><table>${[['Carboidrati', t.c, p.carboidrati], ['Grassi', t.g, p.grassi], ['Fibre', t.f, p.fibre]].map(([n, a, b]) => html`<tr><td>${n}</td><td>${num(a, 0)} di ${num(b, 0)} g</td></tr>`)}</table>${semi ? '' : html`<p class="det" style="margin-top:8px">Non mangiando pesce, noci e semi di lino o di chia sono una fonte vegetale di omega 3.</p>`}</details></section>
    ${voci.length ? '' : html`<section class="scheda"><p class="det">Nessun alimento registrato. Tocca il più accanto a un pasto, oppure riparti da quello che hai mangiato il giorno prima.</p>${ieri.length ? html`<button class="btn" data-az="copiaIeri">${icona('copia')}Copia da ieri</button>` : ''}</section>`}
    ${Object.entries(PASTI).map(([k, n]) => { const v = voci.filter((x) => x.pasto === k); return html`<section class="scheda pasto" style="gap:4px;padding-block:8px"><div class="capo"><h3>${n}</h3>${v.length ? html`<small>${num(totali(v).kcal, 0)} kcal</small><button class="tondo" data-az="menuPasto" data-pasto="${k}" aria-label="Opzioni ${n}">${icona('menu')}</button>` : ''}<button class="tondo" style="color:var(--accento)" data-az="aggiungi" data-pasto="${k}" aria-label="Aggiungi a ${n}">${icona('piu')}</button></div>
      ${v.map((x) => html`<div class="voce"><button data-az="modificaVoce" data-id="${x.id}"><b style="font-weight:500;display:block">${x.nome}</b><small>${x.grammi === null ? 'inserimento rapido' : `${x.quanto ? `${x.quanto} · ` : ''}${num(x.grammi, 0)} g · ${x.pesato ? 'pesato' : 'stimato'}`}</small></button><span class="k">${x.kcal === null ? '–' : num(x.kcal, 0)}<small style="display:block">${x.p === null ? '–' : num(x.p, 0)} g pro.</small></span><button class="tondo" data-az="togliVoce" data-id="${x.id}" aria-label="Elimina ${x.nome}">${icona('chiudi')}</button></div>`)}</section>`; })}
    ${voci.length ? html`<label class="scheda opzione" style="flex-direction:row;padding-block:8px"><input type="checkbox" data-campo="completo" ${completo ? html`checked` : ''}><span class="cresci"><b>Diario del giorno completo</b><small>Serve per le medie e per valutare l'andamento</small></span></label>${ieri.length ? html`<button class="btn" data-az="copiaIeri">${icona('copia')}Copia da ieri</button>` : ''}` : ''}` };
};
azioni.ciboGiorno = (b, d) => { g = piuGiorni(g, Number(d.v)); disegna(); };
campi.completo = (c, d, t) => { if (t === 'change') salvaKv('completi', c.checked ? [...new Set([...S.kv.completi, g])] : S.kv.completi.filter((x) => x !== g)); };
document.addEventListener('visibilitychange', () => { if (document.hidden) uscita = giorno(); else if (uscita !== giorno() && g === uscita) { g = giorno(); } });
let uscita = giorno();

azioni.togliVoce = (b, d) => { const r = elimina('diario', d.id); chiudiFoglio(); disegna(); messaggio('Voce eliminata', { annulla: () => { r(); disegna(); } }); };
function aggiungiVoci(voci, testoMsg) {
  const nuove = voci.map((v) => ({ ...copia(v), id: nuovoId() }));
  salva('diario', ...nuove); chiudiFoglio(); disegna();
  messaggio(testoMsg, { annulla: () => { elimina('diario', ...nuove.map((v) => v.id)); disegna(); } });
}
const daCopiare = (p) => vociDi(piuGiorni(g, -1)).filter((v) => !p || v.pasto === p).map((v) => ({ ...v, giorno: g }));
azioni.copiaIeri = async (b, d) => {
  const v = daCopiare(d.pasto); if (!v.length) return messaggio('Ieri non hai registrato nulla qui');
  if (!d.pasto && vociDi(g).length && !(await conferma('Copiare tutto da ieri?', `${v.length} voci si aggiungono a quelle già presenti.`, 'Copia'))) return;
  aggiungiVoci(v, v.length === 1 ? '1 voce copiata' : `${v.length} voci copiate`);
};
azioni.menuPasto = (b, d) => apriFoglio(PASTI[d.pasto], () => html`<form data-invio="salvaPasto" data-pasto="${d.pasto}">${campoTesto('nome', 'Salva questo pasto per riusarlo', '', { modo: 'text', segnaposto: 'per esempio Colazione solita' })}<p class="errore-testo" id="errore"></p><button class="btn primario">Salva pasto</button></form>${daCopiare(d.pasto).length ? html`<button class="btn" data-az="copiaIeri" data-pasto="${d.pasto}">${icona('copia')}Copia da ieri</button>` : ''}`);
azioni.salvaPasto = (f, d) => {
  const nome = f.nome.value.trim().slice(0, 60); if (!nome) { document.querySelector('#errore').innerHTML = html`${icona('avviso')}Scrivi un nome.`; return; }
  salva('pasti', { id: nuovoId(), nome, voci: vociDi(g).filter((v) => v.pasto === d.pasto).map(({ id, giorno: _g, pasto: _p, ...v }) => v) }); chiudiFoglio(); messaggio('Pasto salvato');
};

// ---------- Aggiunta ----------
azioni.aggiungi = (b, d) => { pasto = d.pasto; testo = ''; online = null; scheda = 'cerca'; apriFoglio(PASTI[pasto], foglioAggiungi); };
function foglioAggiungi() {
  return html`${segmenti('ciboTab', [['cerca', 'Cerca'], ['recenti', 'Recenti'], ['preferiti', 'Preferiti'], ['pasti', 'Pasti']], scheda, 'Elenco')}
    ${scheda === 'cerca' ? html`<form data-invio="cercaOnline"><label class="dentro" style="padding-left:12px">${icona('cerca')}<input type="search" name="q" enterkeyhint="search" autocomplete="off" data-campo="cercaCibo" value="${testo}" placeholder="Pasta, mela, yogurt…" aria-label="Cerca un alimento"></label></form>
      <div class="tre"><button class="btn" data-az="scansiona" aria-label="Leggi codice a barre">${icona('codice')}</button><button class="btn" data-az="rapido" style="font-size:15px;padding-inline:6px">Solo kcal</button><button class="btn" data-az="nuovoCibo" style="font-size:15px;padding-inline:6px">Crea</button></div>` : ''}
    <div id="risultati">${risultati()}</div>`;
}
azioni.ciboTab = (b, d) => { scheda = d.v; ridisegnaFoglio(); };
const rigaCibo = (a) => html`<div class="voce"><button data-az="scegliCibo" data-id="${a.id}"><b style="font-weight:500;display:block">${nomeCompleto(a)}</b><small>${a.marca ? `${a.marca} · ` : ''}${kcal(a.kcal)}, ${a.p === null ? 'proteine non indicate' : `${num(a.p)} g proteine`} per 100 g${a.mancanti?.length ? html`<br>Valori mancanti: ${a.mancanti.join(', ')}` : ''}</small></button>${stella(a.id)}</div>`;
const stella = (id) => { const si = S.kv.preferiti.includes(id); return html`<button class="tondo" ${si ? html`style="color:var(--accento)"` : ''} data-az="preferito" data-id="${id}" aria-pressed="${String(si)}" aria-label="Preferito">${icona('stella', si)}</button>`; };
export function cercaLocale(t) {
  const parole = normalizza(t).split(/\s+/).filter(Boolean), tutti = [...S.alimenti, ...ALIMENTI];
  if (!parole.length) return [];
  const punti = (a) => { const n = normalizza(nomeCompleto(a)); return n.startsWith(parole[0]) ? 0 : n.includes(' ' + parole[0]) ? 1 : 2; };
  return tutti.filter((a) => { const n = normalizza(`${nomeCompleto(a)} ${a.marca || ''} ${a.alias || ''}`); return parole.every((p) => n.includes(p)); }).sort((a, b) => punti(a) - punti(b)).slice(0, 40);
}
export function recenti() {
  const visti = new Set(), r = [];
  for (const v of [...S.diario].sort((a, b) => (b.creato || 0) - (a.creato || 0))) { if (!v.a || v.condimento || visti.has(v.a.id)) continue; visti.add(v.a.id); r.push(trova(v.a.id) || v.a); if (r.length === 30) break; }
  return r;
}
function risultati() {
  if (scheda === 'recenti') { const r = recenti(); return r.length ? r.map(rigaCibo) : vuoto('storico', 'Nessun alimento recente', 'Gli alimenti che registri compaiono qui.'); }
  if (scheda === 'preferiti') { const r = S.kv.preferiti.map(trova).filter(Boolean); return r.length ? r.map(rigaCibo) : vuoto('stella', 'Nessun preferito', 'Tocca la stella accanto a un alimento per ritrovarlo qui.'); }
  if (scheda === 'pasti') return S.pasti.length ? S.pasti.map((p) => html`<div class="voce"><button data-az="usaPasto" data-id="${p.id}"><b style="font-weight:500;display:block">${p.nome}</b><small>${p.voci.length} ${p.voci.length === 1 ? 'voce' : 'voci'}, ${num(totali(p.voci).kcal, 0)} kcal</small></button><button class="tondo" data-az="eliminaPasto" data-id="${p.id}" aria-label="Elimina ${p.nome}">${icona('cestino')}</button></div>`) : vuoto('cibo', 'Nessun pasto salvato', 'Dal menu di un pasto nel diario puoi salvarlo e riusarlo.');
  if (!testo.trim()) return html`<p class="det">Scrivi un nome per cercare tra gli alimenti comuni. Per i prodotti confezionati usa il codice a barre o la ricerca online.</p>`;
  const l = cercaLocale(testo);
  return html`${l.length ? l.map(rigaCibo) : html`<p class="det">Nessun alimento comune con questo nome.</p>`}
    <button class="btn" style="margin:12px 0" data-az="cercaOnline" ${cercando ? html`disabled` : ''}>${icona('cerca')}${cercando ? 'Ricerca in corso…' : `Cerca "${testo.trim()}" online`}</button>
    ${online?.errore ? html`<div class="avviso">${icona('avviso')}<div>${online.errore}<br><button class="testo-btn" data-az="nuovoCibo">Inserisci a mano</button></div></div>` : ''}
    ${online?.lista ? (online.lista.length ? html`<h3>Open Food Facts</h3>${online.lista.map(rigaCibo)}` : html`<div class="avviso">${icona('info')}<div>Nessun prodotto trovato online.<br><button class="testo-btn" data-az="nuovoCibo">Inserisci a mano</button></div></div>`) : ''}`;
}
const aggiornaRisultati = () => { const e = document.querySelector('#risultati'); if (e) e.innerHTML = [risultati()].flat().join(''); };
campi.cercaCibo = (c, d, t) => { if (t === 'input') { testo = c.value; online = null; aggiornaRisultati(); } };
azioni.cercaOnline = async () => {
  const t = testo.trim(); if (t.length < 2 || cercando) return;
  document.activeElement?.blur(); cercando = true; online = null; aggiornaRisultati();
  let r; try { r = { lista: await OFF.cerca(t) }; } catch (e) { r = { errore: e.message }; }
  cercando = false; if (testo.trim() === t) online = r; aggiornaRisultati();
};
const cercaOvunque = (id) => trova(id) || online?.lista?.find((a) => a.id === id) || S.diario.find((v) => v.a?.id === id)?.a;
azioni.preferito = (b, d) => {
  const a = cercaOvunque(d.id); if (!a) return;
  if (!trova(d.id)) salva('alimenti', copia(a));
  const p = S.kv.preferiti; salvaKv('preferiti', p.includes(d.id) ? p.filter((x) => x !== d.id) : [d.id, ...p]);
  const si = S.kv.preferiti.includes(d.id); b.outerHTML = String(stella(d.id)); messaggio(si ? 'Aggiunto ai preferiti' : 'Tolto dai preferiti');
};
azioni.usaPasto = (b, d) => { const p = S.pasti.find((x) => x.id === d.id), ora = Date.now(); aggiungiVoci(p.voci.map((v) => ({ ...v, giorno: g, pasto, creato: ora })), `${p.nome} aggiunto`); };
azioni.eliminaPasto = (b, d) => { const r = elimina('pasti', d.id); ridisegnaFoglio(); messaggio('Pasto salvato eliminato', { annulla: () => { r(); ridisegnaFoglio(); } }); };

// ---------- Quantità ----------
const porzioni = (a) => a.porz || (a.porzione ? [arrotonda(a.porzione / 2), a.porzione, arrotonda(a.porzione * 1.5)] : [50, 100, 150]);
const unita = (a) => a.unita || [...(a.pezzo ? [['pezzo', 'pezzi', a.pezzo]] : []), ...MISURE];
azioni.scegliCibo = (b, d) => { const a = cercaOvunque(d.id); if (a) apriQuantita(a); };
function apriQuantita(a, voce = null) {
  q = { a, voce, modo: voce?.modo || 'porzione', taglia: voce?.taglia ?? 1, un: voce?.un ?? 0, quante: voce?.quante ?? 1, grammi: voce?.modo === 'grammi' ? voce.grammi : null, olio: null };
  apriFoglio(nomeCompleto(a), foglioQuantita);
}
function grammiScelti() { return q.modo === 'porzione' ? porzioni(q.a)[q.taglia] : q.modo === 'unita' ? (q.quante === null ? null : arrotonda(q.quante * unita(q.a)[q.un][2], 1)) : q.grammi; }
function stima() {
  const gr = grammiScelti(); if (!gr) return html`<span class="medio">–</span><small>Indica la quantità</small>`;
  const v = perGrammi(q.a, gr); return html`<span class="medio">${v.kcal === null ? 'kcal non indicate' : `${num(v.kcal, 0)} kcal`}${v.p === null ? '' : ` · ${num(v.p)} g proteine`}</span><small style="display:block">${num(gr, 0)} g, ${q.modo === 'grammi' ? 'pesato' : 'stimato'}</small>`;
}
const chiediOlio = () => q.a.cucina && !q.voce;
function foglioQuantita() {
  const { a } = q, p = porzioni(a), u = unita(a);
  return html`<small>${kcal(a.kcal)}, ${a.p === null ? 'proteine non indicate' : `${num(a.p)} g di proteine`} per 100 g${a.stato ? html`. Peso da <b style="color:var(--testo)">${a.stato}</b>` : ''}</small>
    ${a.mancanti?.length ? html`<div class="avviso">${icona('avviso')}<div>Questo prodotto non indica: ${a.mancanti.join(', ')}. I totali saranno incompleti.<br><button class="testo-btn" data-az="completaCibo">Completa a mano</button></div></div>` : ''}
    ${segmenti('modoQta', [['porzione', 'Porzione'], ['unita', 'Unità'], ['grammi', 'Grammi']], q.modo, 'Come indicare la quantità')}
    ${q.modo === 'porzione' ? segmenti('taglia', p.map((x, i) => [i, html`${['Piccola', 'Media', 'Grande'][i]}<br><small style="color:inherit">${num(x, 0)} g</small>`]), q.taglia, 'Porzione')
      : q.modo === 'unita' ? html`<div class="a-capo">${u.map((x, i) => html`<button class="chip" data-az="qualeUnita" data-v="${i}" aria-pressed="${String(i === q.un)}">${x[1]}</button>`)}</div><div class="due" style="grid-template-columns:52px 1fr 52px"><button class="btn" data-az="quante" data-v="-1" aria-label="Meno">${icona('meno')}</button><input inputmode="decimal" style="text-align:center" data-campo="quante" value="${perCampo(q.quante)}" aria-label="Quanti ${u[q.un][1]}"><button class="btn" data-az="quante" data-v="1" aria-label="Più">${icona('piu')}</button></div>`
      : campoTesto('grammi', 'Peso', perCampo(q.grammi), { unita: 'g', campo: 'grammi' })}
    ${chiediOlio() ? html`<div class="campo a-coppie"><span style="color:var(--testo);font-weight:600">Olio o condimenti?</span>${segmenti('olio', CONDIMENTI, q.olio ?? '', 'Olio o condimenti')}</div>` : ''}
    <div id="stima" aria-live="polite">${stima()}</div><p class="errore-testo" id="errore" role="alert"></p>
    <button class="btn primario" data-az="salvaQta">${q.voce ? 'Salva' : `Aggiungi a ${PASTI[pasto].toLowerCase()}`}</button>
    ${a.personale ? html`<button class="btn" data-az="modificaCibo">${icona('modifica')}Modifica alimento</button>` : ''}`;
}
azioni.modoQta = (b, d) => { q.modo = d.v; ridisegnaFoglio(); if (d.v === 'grammi') document.querySelector('[data-campo=grammi]')?.focus(); };
azioni.taglia = (b, d) => { q.taglia = Number(d.v); ridisegnaFoglio(); };
azioni.qualeUnita = (b, d) => { q.un = Number(d.v); ridisegnaFoglio(); };
azioni.quante = (b, d) => { q.quante = Math.max(0.5, d.v > 0 ? Math.floor((q.quante || 0) + 1) : (q.quante || 0) <= 1 ? 0.5 : Math.ceil(q.quante - 1)); ridisegnaFoglio(); };
azioni.olio = (b, d) => { q.olio = d.v; ridisegnaFoglio(); };
campi.quante = (c, d, t) => { if (t === 'input') { q.quante = numeroTra(c.value, 0.01, 200); document.querySelector('#stima').innerHTML = stima(); } };
campi.grammi = (c, d, t) => { if (t === 'input') { q.grammi = numeroTra(c.value, 0.1, 5000); document.querySelector('#stima').innerHTML = stima(); } };
azioni.salvaQta = () => {
  const gr = grammiScelti(), err = (t) => { document.querySelector('#errore').innerHTML = html`${icona('avviso')}${t}`; };
  if (!gr) return err('Indica una quantità valida.');
  if (chiediOlio() && q.olio === null) return err('Indica se hai usato olio o condimenti.');
  const { a } = q, u = unita(a)[q.un], ora = Date.now();
  if (!trova(a.id)) salva('alimenti', copia(a));
  const v = { id: q.voce?.id || nuovoId(), giorno: q.voce?.giorno || g, pasto: q.voce?.pasto || pasto, creato: q.voce?.creato || ora, nome: nomeCompleto(a), grammi: gr, modo: q.modo, pesato: q.modo === 'grammi', taglia: q.taglia, un: q.un, quante: q.quante, a: copia(a), ...perGrammi(a, gr),
    quanto: q.modo === 'porzione' ? `porzione ${['piccola', 'media', 'grande'][q.taglia]}` : q.modo === 'unita' ? `${num(q.quante, 2)} ${q.quante === 1 ? u[0] : u[1]}` : '' };
  if (q.voce) { salva('diario', v); chiudiFoglio(); disegna(); return messaggio('Voce aggiornata'); }
  const voci = [v], olio = trova(OLIO), og = Number(q.olio);
  if (og && olio) voci.push({ ...v, id: nuovoId(), nome: `${olio.nome} (condimento)`, grammi: og, modo: 'grammi', pesato: false, quanto: CONDIMENTI.find((c) => c[0] === q.olio)[1], a: copia(olio), condimento: true, ...perGrammi(olio, og) });
  aggiungiVoci(voci, `${v.nome} aggiunto`);
};
azioni.modificaVoce = (b, d) => { const v = S.diario.find((x) => x.id === d.id); if (!v) return; pasto = v.pasto; if (v.a) apriQuantita(v.a, v); else rapido(v); };

// ---------- Inserimento rapido ----------
const MAX = 99999; // Nessun limite pratico: ferma solo le cifre scritte per sbaglio.
function rapido(v = null) {
  apriFoglio(v ? 'Modifica voce' : 'Solo calorie e proteine', () => html`<form data-invio="salvaRapido" data-id="${v?.id || ''}">${campoTesto('nome', 'Descrizione', v?.nome || '', { modo: 'text', segnaposto: 'facoltativa' })}<div class="due">${campoTesto('kcal', 'Calorie', perCampo(v?.kcal), { unita: 'kcal' })}${campoTesto('p', 'Proteine', perCampo(v?.p), { unita: 'g' })}</div><p class="errore-testo" id="errore" role="alert"></p><button class="btn primario">${v ? 'Salva' : `Aggiungi a ${PASTI[pasto].toLowerCase()}`}</button></form>`);
}
azioni.rapido = () => rapido();
azioni.salvaRapido = (f, d) => {
  const k = numeroTra(f.kcal.value, 0, MAX), p = numeroTra(f.p.value, 0, MAX);
  if (k === null || (f.p.value.trim() && p === null)) { document.querySelector('#errore').innerHTML = html`${icona('avviso')}Inserisci le calorie; le proteine sono facoltative.`; return; }
  const v = S.diario.find((x) => x.id === d.id), n = { giorno: g, pasto, creato: Date.now(), modo: 'rapido', grammi: null, ...v, nome: f.nome.value.trim().slice(0, 80) || 'Inserimento rapido', kcal: k, p, c: null, g: null, f: null };
  if (v) { salva('diario', n); chiudiFoglio(); disegna(); } else aggiungiVoci([n], 'Voce aggiunta');
};

// ---------- Alimento inserito a mano ----------
/** I valori sono salvati per 100 g; `rif` è il peso a cui si riferiscono quelli scritti nel modulo (per esempio un piatto intero). */
function formCibo(a = {}) {
  const rif = a.rif || 100, v = (k) => perCampo(a[k] === null || a[k] === undefined ? null : rif === 100 ? a[k] : arrotonda((a[k] * rif) / 100, 1));
  apriFoglio(a.id ? 'Modifica alimento' : 'Nuovo alimento', () => html`<form data-invio="salvaCibo" data-id="${a.id || ''}">${campoTesto('nome', 'Nome', a.nome || '', { modo: 'text' })}${campoTesto('rif', 'Valori riferiti a', perCampo(rif), { unita: 'g' })}<small>Dall'etichetta: lascia 100 g. Per un piatto intero scrivi quanto pesa, anche a occhio, e i valori totali. Lascia vuoto ciò che non conosci.</small>
    <div class="due">${campoTesto('kcal', 'Calorie', v('kcal'), { unita: 'kcal' })}${campoTesto('p', 'Proteine', v('p'), { unita: 'g' })}${campoTesto('c', 'Carboidrati', v('c'), { unita: 'g' })}${campoTesto('g', 'Grassi', v('g'), { unita: 'g' })}${campoTesto('f', 'Fibre', v('f'), { unita: 'g' })}${campoTesto('pezzo', 'Peso di un pezzo', perCampo(a.pezzo), { unita: 'g', segnaposto: 'facoltativo' })}</div>
    <label class="opzione"><input type="checkbox" name="cucina" ${a.cucina ? html`checked` : ''}><span>Piatto cucinato: chiedi i condimenti</span></label><p class="errore-testo" id="errore" role="alert"></p><button class="btn primario">Salva e indica la quantità</button></form>`);
}
let codiceNuovo = null;
azioni.nuovoCibo = () => { formCibo({ nome: codiceNuovo ? '' : testo.trim() }); };
azioni.completaCibo = () => formCibo(q.a);
azioni.modificaCibo = () => formCibo(q.a);
azioni.salvaCibo = (f, d) => {
  const e = (t) => { document.querySelector('#errore').innerHTML = html`${icona('avviso')}${t}`; }, nome = f.nome.value.trim().slice(0, 80); if (!nome) return e('Scrivi il nome.');
  const rif = f.rif.value.trim() ? numeroTra(f.rif.value, 1, MAX) : 100; if (!rif) return e('Controlla il peso a cui si riferiscono i valori.');
  const v = {}; for (const [k, n] of [['kcal', 'calorie'], ['p', 'proteine'], ['c', 'carboidrati'], ['g', 'grassi'], ['f', 'fibre'], ['pezzo', 'peso di un pezzo']]) { v[k] = numeroTra(f[k].value, 0, MAX); if (f[k].value.trim() && v[k] === null) return e(`Controlla il valore: ${n}.`); if (k !== 'pezzo' && v[k] !== null && rif !== 100) v[k] = arrotonda((v[k] * 100) / rif, 4); }
  if (v.kcal === null) return e('Inserisci almeno le calorie.');
  const base = d.id ? cercaOvunque(d.id) || q?.a : {}, codice = base.codice || codiceNuovo;
  const a = { ...base, id: d.id || nuovoId(), nome, ...v, pezzo: v.pezzo || null, cucina: f.cucina.checked, personale: true, ...(codice ? { codice } : {}) };
  a.mancanti = [['p', 'proteine'], ['c', 'carboidrati'], ['g', 'grassi']].filter(([k]) => a[k] === null).map(([, t]) => t);
  // Con un peso diverso da 100 g la porzione media è il piatto intero.
  if (rif !== 100) Object.assign(a, { rif, porzione: rif, porz: null }); else if (base.rif) { delete a.rif; delete a.porzione; }
  codiceNuovo = null; const voce = d.id ? q?.voce : null;
  salva('alimenti', a); apriQuantita(a, voce);
};

// ---------- Codice a barre ----------
let lettore = null;
const spegni = () => { try { lettore?.reset(); } catch { /* già spento */ } lettore = null; codiceNuovo = null; };
azioni.scansiona = async () => {
  let stato = 'Avvio della fotocamera…'; const sessione = {};
  apriFoglio('Codice a barre', () => html`<div class="video"><video id="video" playsinline muted></video></div><p class="det" id="statoCodice" aria-live="polite">${stato}</p><form data-invio="codiceManuale">${campoTesto('codice', 'Oppure scrivi le cifre sotto il codice', '', { modo: 'numeric' })}<p class="errore-testo" id="errore" role="alert"></p><button class="btn">Cerca il codice</button></form>`, { chiusura: spegni });
  const di = (t) => { stato = t; const e = document.querySelector('#statoCodice'); if (e) e.textContent = t; };
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('assente');
    if (!window.ZXing) await (await import('../pdf.js')).script('app/librerie/zxing.min.js');
    const video = document.querySelector('#video'); if (!video) return;
    const Z = window.ZXing, suggerimenti = new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]], [Z.DecodeHintType.TRY_HARDER, true]]);
    lettore = new Z.BrowserMultiFormatReader(suggerimenti, 200); sessione.l = lettore;
    await lettore.decodeFromConstraints({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }, video, (r) => { if (r && lettore === sessione.l) { navigator.vibrate?.(30); cercaCodice(r.getText()); } });
    // Foglio chiuso mentre la fotocamera si avviava.
    if (lettore !== sessione.l) sessione.l.reset(); else di('Inquadra il codice nel riquadro');
  } catch (e) { di(e?.name === 'NotAllowedError' ? 'Permesso alla fotocamera negato. Puoi scrivere il codice qui sotto.' : 'Fotocamera non disponibile. Puoi scrivere il codice qui sotto.'); }
};
azioni.codiceManuale = (f) => { const c = f.codice.value.replace(/\D/g, ''); if (!OFF.codiceValido(c)) { document.querySelector('#errore').innerHTML = html`${icona('avviso')}Il codice ha 8, 12 o 13 cifre.`; return; } cercaCodice(c); };
async function cercaCodice(codice) {
  const senza = (c) => String(c || '').replace(/^0+/, ''), mio = S.alimenti.find((a) => senza(a.codice) === senza(codice));
  spegni(); if (mio) return apriQuantita(mio);
  let attivo = true; apriFoglio('Codice a barre', () => html`<p class="det">Ricerca del codice ${codice}…</p>`, { chiusura: () => { attivo = false; } });
  let a, err; try { a = await OFF.perCodice(codice); } catch (e) { err = e.message; }
  if (!attivo) return;
  if (a) return apriQuantita(a);
  apriFoglio('Prodotto non trovato', () => html`<div class="avviso">${icona(err ? 'avviso' : 'info')}<div>${err || `Open Food Facts non ha un prodotto con il codice ${codice}.`}</div></div><button class="btn primario" data-az="nuovoCibo">Inserisci a mano</button><button class="btn" data-az="scansiona">Prova un altro codice</button>`);
  codiceNuovo = codice;
}
