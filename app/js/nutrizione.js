// Calcoli nutrizionali. Sono stime.
import { giorno, giorniTra, piuGiorni, media, somma, arrotonda } from './util.js';

export const LIVELLI = [
  { v: 1.2, nome: 'Sedentario', det: 'quasi sempre seduto' },
  { v: 1.35, nome: 'Leggero', det: 'in piedi o in movimento a tratti' },
  { v: 1.5, nome: 'Attivo', det: 'in piedi e in movimento per gran parte del giorno' },
  { v: 1.65, nome: 'Molto attivo', det: 'lavoro fisico' },
];
export const DEFICIT = 0.12, DEFICIT_MAX = 400;

export const imc = (kg, cm) => kg / (cm / 100) ** 2;
export const pesoPerImc = (i, cm) => i * (cm / 100) ** 2;
/** L'età inserita cresce da sola con gli anni trascorsi. */
export function etaOggi(p, oggi = giorno()) {
  if (!p.etaAl) return p.eta;
  const a = Number(oggi.slice(0, 4)) - Number(p.etaAl.slice(0, 4)) - (oggi.slice(5) < p.etaAl.slice(5) ? 1 : 0);
  return p.eta + Math.max(0, a);
}
/** Mifflin-St Jeor. */
export const basale = (p) => 10 * p.peso + 6.25 * p.altezza - 5 * p.eta + (p.sesso === 'M' ? 5 : -161);
/**
 * Quota media giornaliera per 3 sedute a settimana: 60' di pesi (3,5 MET) e 15' di cardio (5,5 MET),
 * al netto di 1 MET di riposo già compreso nel basale.
 */
export const quotaAllenamenti = (kg, sedute = 3) => Math.round((sedute * kg * (1 * 2.5 + 0.25 * 4.5)) / 7);
export function errorePesoObiettivo(kg, cm) {
  return kg !== null && kg !== undefined && imc(kg, cm) < 18.5
    ? `Il peso obiettivo corrisponde a un indice di massa corporea sotto 18,5. Il minimo per la tua altezza è ${String(Math.ceil(pesoPerImc(18.5, cm) * 10) / 10).replace('.', ',')} kg.` : null;
}
export const minimoKcal = (p) => Math.max(basale(p), p.sesso === 'M' ? 1500 : 1200);

/**
 * p: { sesso, eta, altezza, peso, pesoObiettivo, attivita }
 * o: { quota, adeguamento, kcalManuali, proteineManuali }
 */
export function calcola(p, o = {}) {
  const bmr = basale(p), base = bmr * p.attivita;
  const quota = o.quota ?? quotaAllenamenti(p.peso);
  const fabbisogno = base + quota, i = imc(p.peso, p.altezza);
  let motivo = null;
  if (p.eta < 18) motivo = 'Sotto i 18 anni non viene calcolato un deficit.';
  else if (i < 18.5) motivo = 'Con un indice di massa corporea sotto 18,5 non viene calcolato un deficit.';
  else if (p.pesoObiettivo && p.pesoObiettivo >= p.peso) motivo = 'Hai raggiunto il peso obiettivo: nessun deficit.';
  const deficit = motivo ? 0 : Math.min(fabbisogno * DEFICIT, DEFICIT_MAX);
  // Per i minorenni il minimo è l'intero fabbisogno: nessuna strada porta a un deficit.
  const minimo = Math.ceil(p.eta < 18 ? Math.max(minimoKcal(p), fabbisogno) : minimoKcal(p));
  const grezzo = o.kcalManuali ?? fabbisogno - deficit + (o.adeguamento || 0);
  const kcal = Math.max(minimo, Math.round(grezzo));
  const pesoRif = i >= 30 ? pesoPerImc(25, p.altezza) : p.peso;
  const proteine = Math.round(o.proteineManuali ?? pesoRif * 1.8), grassi = Math.round(pesoRif * 0.8);
  return {
    bmr: Math.round(bmr), base: Math.round(base), quota, fabbisogno: Math.round(fabbisogno), imc: i, deficit: Math.round(deficit), motivo,
    minimo, limitato: grezzo < minimo, kcal, proteine, grassi,
    carboidrati: Math.max(0, Math.round((kcal - proteine * 4 - grassi * 9) / 4)), fibre: Math.round((kcal / 1000) * 14),
  };
}

/**
 * Misure da fare oggi, con le stesse cadenze indicate in Progressi: almeno 4 pesate ogni 7 giorni,
 * girovita ogni 7 giorni, circonferenze ogni 28. Una misura mai registrata è da fare.
 */
export function misureDovute(misure, oggi = giorno()) {
  const da = (...k) => { const g = misure.filter((m) => m.giorno <= oggi && k.some((x) => m[x])).map((m) => m.giorno).sort().at(-1); return g ? giorniTra(g, oggi) : Infinity; };
  const pesate = misure.filter((m) => m.peso && m.giorno <= oggi && m.giorno >= piuGiorni(oggi, -6)).length;
  return [da('peso') > 0 && pesate < 4 && 'peso', da('girovita') >= 7 && 'girovita', da('braccio', 'avambraccio', 'torace') >= 28 && 'circonferenze'].filter(Boolean);
}

/**
 * Adeguamento dopo almeno 14 giorni: confronta la media delle pesate degli ultimi 7 giorni con quella dei 7 precedenti.
 * misure: [{ giorno, peso, girovita }]; giorniCompleti: giorni di diario segnati come completi;
 * dal: inizio del piano o ultima modifica; eserciziInCalo: quanti esercizi hanno i carichi in calo.
 */
export function adeguamento({ misure, giorniCompleti, dal, eserciziInCalo = 0, piano, oggi = giorno() }) {
  if (!piano.deficit) return { tipo: 'nessuno', testo: piano.motivo };
  const inizio = piuGiorni(oggi, -13), meta = piuGiorni(oggi, -6), manca = [];
  const passati = dal ? giorniTra(dal, oggi) : 0;
  if (passati < 14) manca.push(`${14 - passati} ${14 - passati === 1 ? 'giorno' : 'giorni'} per completare le 2 settimane`);
  const pesi = misure.filter((m) => m.peso && m.giorno >= inizio && m.giorno <= oggi);
  const s1 = pesi.filter((m) => m.giorno < meta), s2 = pesi.filter((m) => m.giorno >= meta);
  if (s1.length < 4 || s2.length < 4) manca.push('almeno 4 pesate in ciascuna delle ultime 2 settimane');
  const completi = giorniCompleti.filter((g) => g >= inizio && g <= oggi).length;
  if (completi < 10) manca.push(`${10 - completi} ${10 - completi === 1 ? 'giorno' : 'giorni'} di diario completo`);
  if (manca.length) return { tipo: 'insufficiente', manca, testo: `Dati insufficienti. Servono ancora: ${manca.join('; ')}.` };
  const m1 = media(s1.map((m) => m.peso)), m2 = media(s2.map((m) => m.peso));
  const calo = arrotonda(((m1 - m2) / m1) * 100, 4);
  if (calo > 0.75 || eserciziInCalo >= 2)
    return { tipo: 'proposta', delta: 150, calo, testo: calo > 0.75 ? 'Il peso scende più in fretta del previsto.' : 'I carichi calano su più esercizi.' };
  const vita = misure.filter((m) => m.girovita && m.giorno <= oggi && m.giorno >= piuGiorni(oggi, -34)).sort((a, b) => (a.giorno < b.giorno ? -1 : 1));
  const vitaNota = vita.length >= 2 && vita.at(-1).giorno >= inizio;
  const vitaScende = vitaNota && vita.at(-1).girovita < vita.at(-2).girovita;
  if (calo < 0.25 && !vitaScende) {
    const delta = Math.max(-100, piano.minimo - piano.kcal);
    if (delta >= 0) return { tipo: 'continua', calo, testo: 'Continua così. Le calorie sono già al minimo previsto.' };
    return { tipo: 'proposta', delta, calo, testo: vitaNota ? 'Il peso è quasi stabile e il girovita non scende.' : 'Il peso è quasi stabile. Senza misure recenti del girovita la valutazione usa solo il peso.' };
  }
  return { tipo: 'continua', calo, testo: 'Continua così' };
}

export const totali = (voci) => Object.fromEntries(['kcal', 'p', 'c', 'g', 'f'].map((k) => [k, somma(voci, (v) => v[k])]));
/** Valori di una quantità a partire da quelli per 100 g; un valore assente resta assente. */
export function perGrammi(a, grammi) {
  return Object.fromEntries(['kcal', 'p', 'c', 'g', 'f'].map((k) => [k, a[k] === null || a[k] === undefined ? null : arrotonda((a[k] * grammi) / 100, 1)]));
}
/** Media mobile: per ogni pesata, media delle pesate nei 7 giorni che finiscono in quel giorno. */
export function mediaMobile(misure, giorni = 7) {
  const p = misure.filter((m) => m.peso).sort((a, b) => (a.giorno < b.giorno ? -1 : 1));
  return p.map((m) => { const da = piuGiorni(m.giorno, 1 - giorni); return { giorno: m.giorno, y: media(p.filter((x) => x.giorno >= da && x.giorno <= m.giorno).map((x) => x.peso)) }; });
}
/** Riempimento dello shaker, da 0 a 1: oltre l'obiettivo resta pieno. */
export const livelloShaker = (grammi, obiettivo) => (obiettivo > 0 ? Math.min(1, Math.max(0, grammi / obiettivo)) : 0);
