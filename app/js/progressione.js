// Regole di progressione. Producono solo suggerimenti: nessuna modifica automatica.
import { somma, giorno, giorniTra, piuGiorni, arrotonda } from './util.js';

const valide = (v) => v.serie.filter((s) => s.fatta && s.rip !== null);

/** Tutte le serie previste al massimo delle ripetizioni e allo stesso carico. */
export function alMassimo(v) {
  if (v.saltato || v.leggera || v.dolore) return false;
  const s = v.serie.slice(0, v.previste);
  return s.length >= v.previste && v.previste > 0 && s.every((x) => x.fatta && x.rip !== null && x.rip >= v.max && (!v.carico || (x.kg !== null && x.kg === s[0].kg)));
}
/** Carico unico della seduta, null se le serie hanno carichi diversi. */
function caricoUnico(v) {
  const s = valide(v);
  if (!s.length) return null;
  if (!v.carico) return 0;
  return s.every((x) => x.kg === s[0].kg) ? s[0].kg : null;
}
/** Le ripetizioni totali calano di almeno il 10% in ciascuna delle ultime due sedute, a parità di carico e di serie svolte. */
export function inCalo(storia) {
  const [a, b, c] = storia.filter((v) => !v.leggera && !v.saltato);
  if (!a || !b || !c) return false;
  const k = [a, b, c].map(caricoUnico);
  if (k[0] === null || k[0] !== k[1] || k[1] !== k[2]) return false;
  const n = [a, b, c].map((v) => valide(v).length);
  if (n[0] !== n[1] || n[1] !== n[2]) return false;
  const t = [a, b, c].map((v) => somma(valide(v), (s) => s.rip));
  return t[1] <= t[2] * 0.9 + 1e-9 && t[0] <= t[1] * 0.9 + 1e-9;
}
/**
 * storia: voci dell'esercizio dalla più recente alla più vecchia.
 * Esito: { tipo: 'aumenta', kg, da } | { tipo: 'piu', rip | sec } | { tipo: 'recupero' } | { tipo: 'dolore' } | null
 */
export function suggerimento(es, storia) {
  const s = storia.filter((v) => !v.leggera && !v.saltato);
  const u = s[0];
  if (!u) return null;
  if (u.dolore) return { tipo: 'dolore' };
  if (alMassimo(u) && u.riserva !== null && u.riserva !== undefined) {
    const kg = u.serie[0].kg;
    const pronta = u.riserva >= 2 || (s[1] && alMassimo(s[1]) && (!u.carico || s[1].serie[0].kg === kg));
    if (pronta) {
      if (es.carico) return { tipo: 'aumenta', da: kg, kg: arrotonda(kg + es.scatto, 3), rip: es.min };
      const sec = Math.min(...u.serie.slice(0, u.previste).map((x) => x.sec ?? 0));
      if (es.secondi && sec < es.secondi) return { tipo: 'piu', sec: Math.min(es.secondi, sec + 5) };
      return { tipo: 'piu', rip: Math.min(...u.serie.slice(0, u.previste).map((x) => x.rip)) + 1 };
    }
  }
  return inCalo(s) ? { tipo: 'recupero' } : null;
}
export const MSG_RECUPERO = 'Controlla recupero, sonno e calorie';
export const MSG_DOLORE = 'Hai segnalato dolore: ferma questo esercizio e senti un professionista prima di riprenderlo.';

// --- Settimana leggera ---
export const SETTIMANE_CICLO = 8;
export const serieLeggere = (n) => Math.max(1, Math.round(n * 0.6));
/** Va proposta quando sono passate 8 settimane dall'inizio del ciclo. */
export function proponiLeggera(cicloInizio, leggera, oggi = giorno()) {
  if (!cicloInizio || leggeraAttiva(leggera, oggi)) return false;
  return giorniTra(cicloInizio, oggi) >= SETTIMANE_CICLO * 7;
}
export const leggeraAttiva = (l, oggi = giorno()) => !!l && oggi >= l.dal && oggi <= l.al;

// --- Storico ---
/** Voci di un esercizio in tutte le sedute concluse, dalla più recente. */
export function storiaEsercizio(sedute, id) {
  return sedute.filter((s) => s.fine).sort((a, b) => b.inizio - a.inizio)
    .flatMap((s) => s.esercizi.filter((v) => v.id === id && !v.saltato && v.serie.some((x) => x.fatta))
      .map((v) => ({ ...v, leggera: !!s.leggera, giorno: s.giorno, sedutaId: s.id })));
}
export const serieFatte = (s) => somma(s.esercizi.filter((v) => !v.saltato), (v) => v.serie.filter((x) => x.fatta).length);
export const volume = (s) => somma(s.esercizi.filter((v) => !v.saltato && v.carico), (v) => somma(v.serie.filter((x) => x.fatta), (x) => (x.kg || 0) * (x.rip || 0) * (v.perGamba ? 2 : 1)));
/** Miglior serie: carico più alto, poi più ripetizioni. */
export function migliorSerie(storia) {
  let m = null;
  for (const v of storia) for (const x of valide(v)) {
    if (!m || (x.kg ?? 0) > (m.kg ?? 0) || ((x.kg ?? 0) === (m.kg ?? 0) && x.rip > m.rip)) m = { kg: x.kg, rip: x.rip, giorno: v.giorno };
  }
  return m;
}
export function serieGruppoTra(sedute, dal, al) {
  const o = {};
  for (const s of sedute) if (s.fine && s.giorno >= dal && s.giorno <= al)
    for (const v of s.esercizi) if (!v.saltato) o[v.gruppo] = (o[v.gruppo] || 0) + v.serie.filter((x) => x.fatta).length;
  return o;
}
/** Per ogni gruppo: serie degli ultimi 7 giorni, oggi compreso, serie previste dalla scheda in una settimana ed esercizi (quelli della scheda, poi gli altri svolti). */
export function settimanaMuscoli(sedute, scheda, gruppi, oggi = giorno()) {
  const dal = piuGiorni(oggi, -6), fatte = serieGruppoTra(sedute, dal, oggi), svolti = sedute.filter((s) => s.fine && s.giorno >= dal && s.giorno <= oggi).flatMap((s) => s.esercizi.filter((v) => !v.saltato && v.serie.some((x) => x.fatta)));
  return Object.fromEntries(gruppi.map((g) => {
    const della = scheda.flatMap((s) => s.esercizi).filter((e) => e.gruppo === g), n = fatte[g] || 0, previste = somma(della, (e) => e.serie), voci = new Map();
    for (const e of [...della, ...svolti.filter((v) => v.gruppo === g)]) if (!voci.has(e.id)) voci.set(e.id, e);
    return [g, { fatte: n, previste, livello: previste ? Math.min(1, n / previste) : n ? 1 : 0, esercizi: [...voci.values()] }];
  }));
}
/** Esercizi completati su quelli da fare oggi: i saltati non contano. */
export const esercizioFatto = (v) => !v.saltato && v.serie.length > 0 && v.serie.every((x) => x.fatta);
export const avanzamento = (s) => ({ fatti: s.esercizi.filter(esercizioFatto).length, totale: s.esercizi.filter((v) => !v.saltato).length });
