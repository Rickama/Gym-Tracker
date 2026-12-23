import { S, salvaMisura, misuraDi, ultimaMisura } from '../stato.js';
import { html, num, giorno, dataLunga, lunedi, numeroTra, perCampo, dataBreve } from '../util.js';
import { prossimaSeduta, seriePerSeduta } from '../scheda.js';
import { serieFatte } from '../progressione.js';
import { minutiTra } from '../cardio.js';
import { azioni, viste, apriFoglio, disegna, messaggio, campoTesto } from '../ui.js';
import { icona } from '../icone.js';
import { muscoli } from '../muscoli.js';
import { piano, totaliDi } from '../piano.js';
import { pillola, avvisoLeggera, consigli } from './allenamento.js';

let scelta = null;
/** Quanto resta, in tono neutro anche oltre l'obiettivo. */
export const resta = (obiettivo, fatto, unita, titolo, classe = '') => { const r = Math.round(obiettivo - fatto); return html`<div><span class="grande">${num(Math.abs(r), 0)}</span><small>${unita} ${r >= 0 ? 'rimaste' : "oltre l'obiettivo"}</small><div class="traccia ${classe}" style="margin:8px 0 4px"><i style="width:${Math.min(100, (fatto / obiettivo) * 100)}%"></i></div><small>${num(fatto, 0)} di ${num(obiettivo, 0)} ${titolo}</small></div>`; };
viste.oggi = () => {
  const g = giorno(), b = S.kv.bozza, pros = prossimaSeduta(S.sedute, S.kv.scheda), t = b?.tipo || scelta || pros, s = S.kv.scheda.find((x) => x.id === t), p = piano(), tot = totaliDi(g), m = misuraDi(g), u = ultimaMisura('peso'), min = minutiTra(S.cardio, lunedi(g), g), con = b ? '' : consigli(t);
  return { titolo: 'Oggi', tipo: t, corpo: html`<small class="data">${dataLunga(g)}</small>
    <section class="scheda eroe blocco tono"><div class="capo"><div><small>${b ? 'Seduta in corso' : t === pros ? 'Prossima seduta' : 'Seduta scelta da te'}</small>${muscoli(s)}<small>${b ? `${serieFatte(b)} serie fatte` : `${s.esercizi.length} esercizi, ${seriePerSeduta(s)} serie`}</small></div>${pillola(t)}</div>
      ${con ? html`<div class="avviso">${icona('info')}<div>${con}</div></div>` : ''}
      <button class="btn primario" data-az="inizia" data-tipo="${t}">${b ? 'Riprendi' : 'Inizia'}</button>${b ? '' : html`<button class="btn" data-az="scegliSeduta">Scegli un'altra seduta</button>`}</section>
    ${avvisoLeggera()}
    <section class="scheda nutri blocco ${t === 'B' ? 'lime' : ''}"><div class="valori">${resta(p.kcal, tot.kcal, 'kcal', 'kcal')}${resta(p.proteine, tot.p, 'g di proteine', 'g', 't2')}</div><button class="btn pieno" data-az="vai" data-a="cibo">Apri il diario</button></section>
    <section class="scheda minore peso"><form data-invio="pesoRapido"><div class="capo" style="align-items:end;gap:10px"><div>${campoTesto('peso', m?.peso ? 'Peso di oggi' : 'Quanto pesi oggi?', perCampo(m?.peso), { unita: 'kg', segnaposto: u ? num(u.peso) : '' })}</div><button class="btn" style="width:auto">${m?.peso ? 'Aggiorna' : 'Salva'}</button></div></form>${u && !m?.peso ? html`<small>Ultima pesata: ${num(u.peso)} kg, ${dataBreve(u.giorno)}</small>` : ''}</section>
    <section class="scheda minore minuti"><div class="capo"><div><span class="medio">${num(min, 0)} min</span><small style="display:block">di cardio e corsa questa settimana</small></div><button class="btn" style="width:auto" data-az="cardioNuovo">Registra</button></div></section>` };
};
azioni.scegliSeduta = () => apriFoglio('Scegli la seduta', () => html`<div class="scheda lista">${S.kv.scheda.map((s) => html`<button class="riga" data-az="scelta" data-tipo="${s.id}">${pillola(s.id)}<span class="cresci"><b>${s.nome}</b><small>${seriePerSeduta(s)} serie</small></span>${icona('destra')}</button>`)}</div>`);
azioni.scelta = (b, d) => { scelta = d.tipo; azioni.chiudi(); disegna(); };
// La scelta manuale vale finché si inizia una seduta o si chiude l'app.
azioni.pesoRapido = (f) => {
  const n = numeroTra(f.peso.value, 25, 350);
  if (n === null) { f.peso.setAttribute('aria-invalid', 'true'); return messaggio('Inserisci un peso valido, per esempio 70,5', { errore: true }); }
  document.activeElement?.blur(); salvaMisura(giorno(), { peso: n }); disegna(); messaggio('Peso salvato');
};
