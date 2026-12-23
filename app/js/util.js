// Funzioni di base: numeri e date in formato italiano, HTML sicuro.

/** Legge un numero scritto all'italiana ("72,5", "1.250,5") o con il punto ("72.5"). Restituisce null se vuoto o non valido. */
export function leggiNumero(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v ?? '').replace(/[\s\u00a0']/g, '');
  if (!s) return null;
  if (/^[-+]?[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(s)) s = s.replaceAll('.', '');
  s = s.replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
/** Numeri scritti da un programma (TCX, GPX, CSV): il punto è sempre decimale. */
export function numeroFile(v) {
  const s = String(v ?? '').trim().replace(',', '.');
  return s && Number.isFinite(Number(s)) ? Number(s) : null;
}
/** Come leggiNumero, ma accetta solo valori compresi tra min e max. */
export function numeroTra(v, min, max) {
  const n = leggiNumero(v);
  return n !== null && n >= min && n <= max ? n : null;
}
const formati = {};
export function num(n, dec = 1, fissi = false) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '–';
  const k = dec + (fissi ? 'f' : '');
  formati[k] ??= new Intl.NumberFormat('it-IT', { maximumFractionDigits: dec, minimumFractionDigits: fissi ? dec : 0, useGrouping: 'always' });
  return formati[k].format(Number(n) === 0 ? 0 : n);
}
/** Numero per il valore di un campo: virgola, senza punti delle migliaia. */
export const perCampo = (n) => (n === null || n === undefined || n === '' ? '' : String(n).replace('.', ','));
export const arrotonda = (n, dec = 0) => Math.round((n + Number.EPSILON) * 10 ** dec) / 10 ** dec;
export const somma = (a, f = (x) => x) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
export const media = (a) => (a.length ? somma(a) / a.length : null);

const due = (n) => String(n).padStart(2, '0');
/** Giorno locale AAAA-MM-GG. */
export function giorno(d = new Date()) {
  d = d instanceof Date ? d : new Date(d);
  return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;
}
/** Data e ora locali per un campo datetime-local. */
export const perDataOra = (d) => { d = new Date(d); return `${giorno(d)}T${due(d.getHours())}:${due(d.getMinutes())}`; };
export const daGiorno = (g) => { const [a, m, d] = g.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export function piuGiorni(g, n) { const d = daGiorno(g); d.setDate(d.getDate() + n); return giorno(d); }
/** Giorni di calendario da a (compreso) a b. Mezzogiorno + arrotondamento: insensibile all'ora legale. */
export const giorniTra = (a, b) => Math.round((daGiorno(b) - daGiorno(a)) / 864e5);
export function lunedi(g) { const d = daGiorno(g); return piuGiorni(g, -((d.getDay() + 6) % 7)); }
export const dataBreve = (g) => daGiorno(g).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
export const dataLunga = (g) => daGiorno(g).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
export const dataPiena = (g) => daGiorno(g).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
export function dataRelativa(g, oggi = giorno()) {
  const n = giorniTra(g, oggi);
  return n === 0 ? 'Oggi' : n === 1 ? 'Ieri' : n === -1 ? 'Domani' : dataLunga(g);
}
/** Secondi in "45 min", "1 h 05". */
export function durata(sec) {
  if (sec === null || sec === undefined) return '–';
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${due(m % 60)}`;
}
/** Passo al chilometro "5'30\"". */
export function passo(sec, metri) {
  if (!sec || !metri) return null;
  const s = Math.round(sec / (metri / 1000));
  return `${Math.floor(s / 60)}'${due(s % 60)}"`;
}
/** Legge "45", "45,5" (minuti), "45:30" o "1:05:30". Restituisce secondi. */
export function leggiDurata(v) {
  const s = String(v ?? '').trim();
  if (/^\d+(:[0-5]?\d){1,2}$/.test(s)) return s.split(':').map(Number).reduce((t, x) => t * 60 + x, 0);
  const n = leggiNumero(s);
  return n !== null && n >= 0 ? Math.round(n * 60) : null;
}
export function perDurata(sec) {
  if (!sec) return '';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.round(sec % 60);
  return h ? `${h}:${due(m)}:${due(s)}` : s ? `${m}:${due(s)}` : String(m);
}
let contatore = 0;
export const nuovoId = () => Date.now().toString(36) + (contatore++ % 1296).toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 7);
export const copia = (o) => (o === undefined ? undefined : structuredClone(o));
export const normalizza = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// --- HTML: ogni valore inserito in html`` viene protetto, salvo quelli già prodotti da html`` ---
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const PROT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
export const proteggi = (v) => String(v).replace(/[&<>"'`]/g, (c) => PROT[c]);
const inHtml = (v) => (v === null || v === undefined || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(inHtml).join('') : proteggi(v));
export const html = (p, ...v) => new Html(p.reduce((t, s, i) => t + s + (i < v.length ? inHtml(v[i]) : ''), ''));
/** Solo per contenuti scritti nel codice (icone), mai per testo dell'utente o di internet. */
export const fidato = (s) => new Html(s);
