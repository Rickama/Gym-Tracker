// Navigazione, eventi delegati, fogli, conferme e messaggi.
import { html, leggiNumero, fidato, proteggi } from './util.js';
import { icona } from './icone.js';
import { fotografa, riempi } from './effetti.js';

export const azioni = {}, campi = {}, viste = {};
const $ = (s, r = document) => r.querySelector(s);
let foglio = null;

// --- Navigazione: #vista/parametro ---
let guardia = () => null;
/** f restituisce il nome di una vista obbligata (primo avvio) oppure null. */
export const impostaGuardia = (f) => { guardia = f; };
export const rotta = () => {
  let [v, ...par] = location.hash.slice(1).split('/');
  try { par = par.map(decodeURIComponent); } catch { par = []; }
  const g = guardia();
  if (g) return { vista: g, par: [] };
  return { vista: Object.hasOwn(viste, v) && v !== 'avvio' ? v : 'oggi', par };
};
export function vai(dove, sostituisci = false) {
  if (location.hash.slice(1) === dove) return disegna(true);
  if (sostituisci) { history.replaceState(null, '', '#' + dove); disegna(true); } else location.hash = dove;
}
const TAB = { oggi: 'oggi', allenamento: 'allenamento', seduta: 'allenamento', storico: 'allenamento', scheda: 'allenamento', archivio: 'allenamento', cardio: 'allenamento', cibo: 'cibo', progressi: 'progressi' };
export function disegna(inizio = false) {
  const { vista, par } = rotta(), y = scrollY, prima = inizio ? null : fotografa(), v = viste[vista](...par);
  if (!v) return;
  document.body.classList.toggle('senza-barra', !!v.senzaBarra);
  $('#testata').innerHTML = html`${v.indietro ? html`<button class="tondo" data-az="vai" data-a="${v.indietro}" aria-label="Indietro">${icona('sinistra')}</button>` : ''}<h1 class="${v.stretto ? 'stretto' : ''}">${v.titolo}</h1>${v.destra || ''}${v.senzaBarra || vista === 'impostazioni' ? '' : html`<button class="tondo" data-az="vai" data-a="impostazioni" aria-label="Impostazioni">${icona('impostazioni')}</button>`}`;
  document.body.dataset.vista = vista; document.body.dataset.tipo = v.tipo || '';
  $('#vista').classList.toggle('entra', inizio); $('#vista').innerHTML = v.corpo;
  for (const b of document.querySelectorAll('#barra button')) { const si = TAB[vista] === b.dataset.a; b.classList.toggle('attivo', si); if (si) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  scrollTo(0, inizio ? 0 : y); riempi(prima);
  // La lettera della seduta riprende il movimento dello sfondo dal punto in cui si trova.
  const [sf, le] = ['.fondo i', '.lettera i'].map((s) => $(s)?.getAnimations()[0]); if (sf && le) le.currentTime = sf.currentTime;
  document.dispatchEvent(new Event('disegnato'));
}
/** Ridisegna sia la vista sia il foglio aperto. */
export function aggiorna() { disegna(); if (foglio) disegnaFoglio(); }

// --- Fogli ---
function disegnaFoglio() {
  const d = $('#foglio'), c = $('.foglio-corpo', d), y = c?.scrollTop || 0, r = foglio.contenuto();
  d.innerHTML = html`<header>${foglio.indietro ? html`<button class="tondo" data-az="foglioIndietro" aria-label="Indietro">${icona('sinistra')}</button>` : ''}<h2>${foglio.titolo}</h2><button class="tondo" data-az="chiudi" aria-label="Chiudi">${icona('chiudi')}</button></header><div class="foglio-corpo">${r}</div>`;
  $('.foglio-corpo', d).scrollTop = y;
}
export function apriFoglio(titolo, contenuto, { chiusura, indietro } = {}) {
  foglio?.chiusura?.();
  foglio = { titolo, contenuto, chiusura, indietro };
  const d = $('#foglio');
  d.innerHTML = ''; disegnaFoglio();
  if (!d.open) d.showModal();
  d.focus();
}
export const ridisegnaFoglio = () => foglio && disegnaFoglio();
export function chiudiFoglio() { const d = $('#foglio'); if (d.open) d.close(); }
export function conferma(titolo, testo, etichetta, pericolo = false) {
  const d = $('#conferma');
  d.innerHTML = html`<h2>${titolo}</h2><p>${testo}</p><div class="scelte"><button value="no" class="btn">Annulla</button><button value="si" class="btn ${pericolo ? 'pericolo' : 'primario'}">${pericolo ? icona('cestino') : ''}${etichetta}</button></div>`;
  d.showModal();
  return new Promise((ok) => {
    d.onclick = (e) => { const b = e.target.closest('button'); if (b) d.close(b.value); };
    d.onclose = () => { ok(d.returnValue === 'si'); d.returnValue = ''; };
  });
}

// --- Messaggi ---
let timer;
export function messaggio(testo, { annulla, errore } = {}) {
  $('.messaggio')?.remove(); clearTimeout(timer);
  const m = document.createElement('div');
  m.className = 'messaggio' + (errore ? ' errore' : ''); m.setAttribute('role', errore ? 'alert' : 'status');
  m.innerHTML = html`${errore ? icona('avviso') : ''}<span>${testo}</span>${annulla ? html`<button>Annulla</button>` : ''}`;
  if (annulla) $('button', m).onclick = () => { m.remove(); annulla(); };
  // Un foglio aperto sta sopra a tutto: il messaggio va al suo interno.
  ($('#foglio').open ? $('#foglio') : document.body).append(m);
  timer = setTimeout(() => m.remove(), annulla ? 7000 : 3500);
}

// --- Eventi ---
export function collegaEventi() {
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-az]'); if (b && !b.disabled && !b.closest('#conferma')) azioni[b.dataset.az]?.(b, b.dataset, e); });
  const campo = (e) => {
    const c = e.target.closest?.('[data-campo]');
    if (!c) return;
    if (c.inputMode === 'decimal' || c.inputMode === 'numeric') c.setAttribute('aria-invalid', String(c.value.trim() !== '' && leggiNumero(c.value) === null && !/^\d+(:\d*)*$/.test(c.value.trim())));
    campi[c.dataset.campo]?.(c, c.dataset, e.type);
  };
  document.addEventListener('input', campo); document.addEventListener('change', campo);
  document.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.dataset.invio; if (f) azioni[f](e.target, e.target.dataset, e); });
  // Alla selezione di un numero basta scriverne un altro per sostituirlo.
  // I contenuti si dissolvono sotto la testata, in proporzione a quanto si è scorso: a pagina ferma nulla è velato.
  let velo = 0;
  const sfuma = () => { const v = Math.round(Math.min(48, Math.max(0, scrollY))); if (v !== velo) document.documentElement.style.setProperty('--sfuma', `${velo = v}px`); };
  addEventListener('scroll', sfuma, { passive: true }); document.addEventListener('disegnato', sfuma);
  document.addEventListener('focusin', (e) => { if (e.target.matches('input[inputmode]')) setTimeout(() => { if (document.activeElement !== e.target) return; try { e.target.select(); } catch { /* campo non selezionabile */ } }); });
  const d = $('#foglio');
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { const f = foglio; foglio = null; d.innerHTML = ''; f?.chiusura?.(); });
  addEventListener('hashchange', () => { chiudiFoglio(); disegna(true); });
  // Tastiera aperta: la parte visibile si riduce e la barra in basso sparisce.
  const vv = window.visualViewport;
  const misura = () => {
    const coperto = Math.max(0, innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--visibile', `${vv.height}px`); document.documentElement.style.setProperty('--tastiera', `${coperto}px`);
    document.body.classList.toggle('tastiera', coperto > 120);
  };
  if (vv) { vv.addEventListener('resize', misura); vv.addEventListener('scroll', misura); misura(); }
}
azioni.vai = (b, d) => { chiudiFoglio(); vai(d.a); };
azioni.chiudi = () => chiudiFoglio();
azioni.foglioIndietro = () => foglio?.indietro?.();

// --- Pezzi ricorrenti ---
export const vuoto = (ico, titolo, testo, extra = '') => html`<div class="vuoto">${icona(ico)}<h3>${titolo}</h3><p>${testo}</p>${extra}</div>`;
export const riga = (az, dati, titolo, sotto, ico = 'destra', prima = '') => html`<button class="riga" data-az="${az}" ${attr(dati)}>${prima}<span class="cresci"><b>${titolo}</b>${sotto ? html`<small>${sotto}</small>` : ''}</span>${icona(ico)}</button>`;
export const attr = (o) => fidato(Object.entries(o || {}).map(([k, v]) => `data-${k}="${proteggi(v)}"`).join(' '));
/** Scelta esclusiva fra poche opzioni. */
export const segmenti = (az, voci, attuale, nome, dati = {}) => html`<div class="segmenti" role="group" aria-label="${nome}">${voci.map(([v, t]) => html`<button type="button" data-az="${az}" data-v="${v}" ${attr(dati)} aria-pressed="${String(String(v) === String(attuale))}">${t}</button>`)}</div>`;
export const campoTesto = (nome, etichetta, valore = '', { modo = 'decimal', unita = '', segnaposto = '', campo = '', dati = {}, tipo = 'text' } = {}) =>
  html`<label class="campo"><span>${etichetta}</span><span class="dentro"><input name="${nome}" type="${tipo}" ${tipo === 'text' ? html`inputmode="${modo}"` : ''} autocomplete="off" value="${valore}" placeholder="${segnaposto}" ${campo ? html`data-campo="${campo}"` : ''} ${attr(dati)}>${unita ? html`<i>${unita}</i>` : ''}</span></label>`;
