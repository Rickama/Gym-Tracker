import { fidato } from './util.js';
const P = {
  oggi: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  pesi: '<path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10"/>',
  cibo: '<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21v-7h-2V7c0-2.5 1-4 3-4v18"/>',
  grafico: '<path d="M4 4v16h16M8 15l3.5-4 3 2.5L20 7"/>',
  impostazioni: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  righello: '<rect x="2.5" y="8" width="19" height="8.5" rx="2"/><path d="M6.5 8v3.5M10.2 8v5M13.9 8v3.5M17.6 8v5"/>',
  spunta: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', piu: '<path d="M12 5v14M5 12h14"/>', meno: '<path d="M5 12h14"/>', chiudi: '<path d="M6 6l12 12M18 6L6 18"/>',
  menu: '<circle cx="5.5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18.5" cy="12" r="1"/>',
  destra: '<path d="M9 5l7 7-7 7"/>', sinistra: '<path d="M15 5l-7 7 7 7"/>', su: '<path d="M6 14l6-6 6 6"/>', giu: '<path d="M6 10l6 6 6-6"/>',
  annulla: '<path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>', cestino: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
  avviso: '<path d="M12 4L2.5 20h19L12 4zM12 10v4.5M12 17.2v.1"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
  stella: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  codice: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.5 9v6M16 9v6"/>', cerca: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  corsa: '<circle cx="15" cy="4.8" r="1.8"/><path d="M6 10l4-2.5 4 1.5-2.5 5 3.5 3v4.5M11.5 14L9 18.5H5M14 9l2 3h3"/>', condividi: '<path d="M12 15V3.5M8 7l4-4 4 4M7 11H5v9.5h14V11h-2"/>',
  modifica: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6v.1M4.5 12v.1M4.5 18v.1"/>', storico: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  importa: '<path d="M12 4v11M8 11.5l4 4 4-4M4.5 19.5h15"/>', scambia: '<path d="M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5"/>', copia: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-4h-11v11h4"/>',
};
export const icona = (n, pieno = false) => fidato(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"${pieno ? ' style="fill:currentColor"' : ''}>${P[n]}</svg>`);
