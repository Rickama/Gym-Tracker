// Fasi, guide e suggerimenti per cyclette, tapis roulant e corsa.
import { giorno, giorniTra, arrotonda, somma } from './util.js';

export const TIPI = { corsa: 'Corsa', cyclette: 'Cyclette', tapis: 'Tapis roulant', altro: 'Altro cardio' };
export const FASI = {
  cyclette: [
    { quando: 'settimane 1-3', settimane: 3, testo: '6 × (45" forte + 45" piano)', giri: 6, forte: 45, piano: 45 },
    { quando: 'settimane 4-6', settimane: 3, testo: '6 × (60" forte + 30" piano)', giri: 6, forte: 60, piano: 30 },
    { quando: 'dalla settimana 7', settimane: Infinity, testo: '9 × (40" forte + 20" piano)', giri: 9, forte: 40, piano: 20 },
  ],
  corsa: [
    { quando: 'settimane 1-2', settimane: 2, testo: "8 × (1' corsa + 2' cammino)" },
    { quando: 'settimane 3-4', settimane: 2, testo: "8 × (1'30\" corsa + 1'30\" cammino)" },
    { quando: 'settimane 5-6', settimane: 2, testo: "6 × (3' corsa + 1'30\" cammino)" },
    { quando: 'settimane 7-8', settimane: Infinity, testo: "4 × (6' corsa + 1' cammino)" },
  ],
};
export const CARDIO_SEDUTA = {
  A: { tipo: 'cyclette', titolo: 'Cyclette a intervalli', minuti: 15, fasi: true },
  B: { tipo: 'tapis', titolo: 'Tapis roulant in salita', minuti: 15 },
  C: { tipo: 'cyclette', titolo: 'Cyclette facile e continua', minuti: 15 },
};
export const kmhIniziale = 4;
export function testoCardio(seduta, stato) {
  if (seduta === 'A') return `3' facili + 9' di lavoro + 3' facili. Lavoro: ${FASI.cyclette[stato.cyclette.fase].testo}. "Forte" è sforzo 8 su 10, "facile" 3-4 su 10.`;
  if (seduta === 'B') return `15' con pendenza 12% a 4-4,5 km/h, senza reggersi ai corrimano. Velocità attuale: ${String(stato.kmh).replace('.', ',')} km/h.`;
  return "15' facile e continua, riuscendo a parlare. Sforzo 3-4 su 10.";
}
export const AVVISO_MEDICO = 'Se compaiono dolore al petto, capogiri o mancanza di respiro anomala: fermati e chiedi assistenza medica. Prima di iniziare è consigliata l\'idoneità medica.';

/** La fase successiva si propone solo quando la durata di quella attuale è trascorsa. */
export function proponiFase(quale, st, oggi = giorno()) {
  if (!st.dal) return null;
  const f = FASI[quale][st.fase];
  return st.fase < FASI[quale].length - 1 && giorniTra(st.dal, oggi) >= f.settimane * 7 ? st.fase + 1 : null;
}
/** +0,2 km/h (massimo 5) dopo due sedute consecutive con sforzo sotto 6 alla velocità attuale. */
export function proponiVelocita(cardio, kmh) {
  const u = cardio.filter((c) => c.tipo === 'tapis' && c.sforzo).sort((a, b) => b.inizio - a.inizio).slice(0, 2);
  if (u.length < 2 || kmh >= 5 || !u.every((c) => c.sforzo < 6 && (c.kmh ?? kmh) === kmh)) return null;
  return Math.min(5, arrotonda(kmh + 0.2, 1));
}
export const minutiTra = (cardio, dal, al) => Math.round(somma(cardio.filter((c) => c.giorno >= dal && c.giorno <= al), (c) => c.durata) / 60);

export const FONTI = { polar: 'Polar Flow', adidas: 'adidas Running', gpx: 'GPX', manuale: 'Manuale', seduta: 'Seduta' };
/** Attività già presente con inizio a meno di 5 minuti. */
export const trovaDoppione = (nuovo, esistenti) => esistenti.find((c) => Math.abs(c.inizio - nuovo.inizio) < 5 * 60e3) || null;
/** Scelta proposta in caso di doppione: vince Polar. */
export const sceltaDoppione = (nuovo, vecchio) => (nuovo.fonte === 'polar' && vecchio.fonte !== 'polar' ? 'sostituisci' : 'salta');
