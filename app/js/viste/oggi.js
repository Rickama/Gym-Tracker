import { S, salvaKv } from '../stato.js';
import { html, num, giorno, dataLunga } from '../util.js';
import { prossimaSeduta, seriePerSeduta } from '../scheda.js';
import { serieFatte } from '../progressione.js';
import { misureDovute } from '../nutrizione.js';
import { azioni, viste, apriFoglio, disegna } from '../ui.js';
import { icona } from '../icone.js';
import { muscoli } from '../muscoli.js';
import { piano, totaliDi } from '../piano.js';
import { pillola, consigli } from './allenamento.js';

let scelta = null;
/** Quanto resta, in tono neutro anche oltre l'obiettivo. */
export const resta = (obiettivo, fatto, unita, titolo, classe = '') => { const r = Math.round(obiettivo - fatto); return html`<div><span class="grande">${num(Math.abs(r), 0)}</span><small>${unita} ${r >= 0 ? 'rimaste' : "oltre l'obiettivo"}</small><div class="traccia ${classe}" style="margin:8px 0 4px"><i style="width:${Math.min(100, (fatto / obiettivo) * 100)}%"></i></div><small>${num(fatto, 0)} di ${num(obiettivo, 0)} ${titolo}</small></div>`; };
const unisci = (v) => v.join(', ').replace(/, ([^,]*)$/, ' e $1');
/** Solo nei giorni in cui manca una misura; la X lo nasconde fino a domani. */
function promemoria(g) {
  const v = S.kv.promemoria === g ? [] : misureDovute(S.misure, g), t = unisci(v);
  return v.length ? html`<section class="scheda promemoria"><button class="cresci" data-az="misure">${icona('righello')}<span><b>Da misurare oggi</b><small>${t[0].toUpperCase() + t.slice(1)}</small></span></button><button class="tondo" data-az="promemoriaVia" aria-label="Nascondi il promemoria per oggi">${icona('chiudi')}</button></section>` : '';
}
azioni.promemoriaVia = () => { salvaKv('promemoria', giorno()); disegna(); };
viste.oggi = () => {
  const g = giorno(), b = S.kv.bozza, pros = prossimaSeduta(S.sedute, S.kv.scheda), t = b?.tipo || scelta || pros, s = S.kv.scheda.find((x) => x.id === t), p = piano(), tot = totaliDi(g), con = b ? '' : consigli(t);
  return { titolo: 'Oggi', tipo: t, corpo: html`<small class="data">${dataLunga(g)}</small>
    ${promemoria(g)}
    <section class="scheda eroe blocco tono"><div class="capo"><div><small>${b ? 'Seduta in corso' : t === pros ? 'Prossima seduta' : 'Seduta scelta da te'}</small>${muscoli(s)}<small>${b ? `${serieFatte(b)} serie fatte` : `${s.esercizi.length} esercizi, ${seriePerSeduta(s)} serie`}</small></div><span class="lettera l-${t}" aria-hidden="true"><i></i></span></div>
      ${con ? html`<div class="avviso">${icona('info')}<div>${con}</div></div>` : ''}
      <button class="btn primario" data-az="inizia" data-tipo="${t}">${b ? 'Riprendi' : 'Inizia'}</button>${b ? '' : html`<button class="btn" data-az="scegliSeduta">Scegli un'altra seduta</button>`}</section>
    <section class="scheda nutri blocco ${t === 'B' ? 'lime' : ''}"><div class="valori">${resta(p.kcal, tot.kcal, 'kcal', 'kcal')}${resta(p.proteine, tot.p, 'g di proteine', 'g', 't2')}</div></section>` };
};
azioni.scegliSeduta = () => apriFoglio('Scegli la seduta', () => html`<div class="scheda lista">${S.kv.scheda.map((s) => html`<button class="riga" data-az="scelta" data-tipo="${s.id}">${pillola(s.id)}<span class="cresci"><b>${s.nome}</b><small>${seriePerSeduta(s)} serie</small></span>${icona('destra')}</button>`)}</div>`);
// La scelta manuale vale finché si inizia una seduta o si chiude l'app.
azioni.scelta = (b, d) => { scelta = d.tipo; azioni.chiudi(); disegna(); };
