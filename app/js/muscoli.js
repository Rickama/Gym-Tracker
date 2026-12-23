// Icone dei gruppi muscolari: parte del corpo in trasparenza, muscolo pieno. Disegni originali.
import { GRUPPI } from './scheda.js';
import { fidato, html } from './util.js';

const specchio = (d) => `<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 48 0)"/>`;
const BUSTO = '<path d="M20 3h8v5c0 3 4 4 8 5 5 1 7 5 7 10v13a3 3 0 0 1-6 0V26l-2 7 1 12H12l1-12-2-7v10a3 3 0 0 1-6 0V23c0-5 2-9 7-10 4-1 8-2 8-5z"/>';
const BRACCIO = '<path d="M9 9a5 5 0 0 1 10 0c0 2-1 3-1 5l1 13c3-5 13-6 17-1 3-2 5-3 8-3v20c-5 0-7-1-10-2-8 3-17 3-22 0-5-2-6-6-5-12l3-15c0-2-1-3-1-5z"/>';
const GAMBA = '<path d="M13 3h21c2 8 1 14-1 20 1 5 0 9-2 14l-1 4 7 2c1 0 1 3 0 3H21l1-8c-4-5-4-10-2-15-5-6-8-12-7-20z"/>';
const F = {
  petto: [BUSTO, specchio('M23 15.5v10c-3 3-9 2-10-2-1-4 1-7 4-8.5z')],
  spalle: [BUSTO, specchio('M15 12.5c-6 1-10 4-10 11.5 5 0 8-2 9-6 0-2 0-4 1-5.5z')],
  addome: [BUSTO, [25, 31.5, 38].map((y) => `<rect x="17" y="${y}" width="6" height="5" rx="1.8"/><rect x="25" y="${y}" width="6" height="5" rx="1.8"/>`).join('')],
  schiena: [BUSTO, specchio('M23 21v20c-6-3-9-9-11-19 4 1 8 0 11-1z') + '<path d="M24 7l8 7-8 5-8-5z"/>'],
  bicipiti: [BRACCIO, '<path d="M19 30c0-9 13-12 18-3-3 6-12 8-18 3z"/>'],
  tricipiti: [BRACCIO, '<path d="M14 37c7 0 15 0 21-3 3 6-3 9-10 9.5-6 0-11-2-11-6.5z"/>'],
  avambracci: [BRACCIO, '<path d="M10.5 15h6l1.5 13c-1 5-9 6-10.5 1z"/>'],
  quadricipiti: [GAMBA, '<path d="M25 4h8c2 8 1 13-2 18-4 1-6-1-6-5z"/>'],
  femorali: [GAMBA, '<path d="M14 4h8c1 7 2 12 0 18-6-5-9-11-8-18z"/>'],
  polpacci: [GAMBA, '<path d="M21 24c5 1 6 6 3 14h-1.5c-4-5-4-9-1.5-14z"/>'],
};
/** Gruppi allenati, nell'ordine in cui compaiono nella seduta. */
export const gruppiDi = (s) => [...new Set(s.esercizi.map((e) => e.gruppo))].filter((g) => F[g]);
export const muscoli = (s) => {
  const g = gruppiDi(s);
  return html`<h2 class="nascosto">${s.nome}: ${g.map((x) => GRUPPI[x]).join(', ')}</h2><div class="muscoli" style="--n:${Math.min(5, Math.max(4, g.length))}" aria-hidden="true">${g.map((x) => fidato(`<span data-gruppo="${x}"><svg viewBox="0 0 48 48"><g opacity=".3">${F[x][0]}</g>${F[x][1]}</svg></span>`))}</div>`;
};
