// Collega i dati salvati ai calcoli nutrizionali.
import { S, ultimaMisura } from './stato.js';
import { calcola, adeguamento, etaOggi, totali } from './nutrizione.js';
import { storiaEsercizio, inCalo } from './progressione.js';
import { giorno, piuGiorni } from './util.js';

/** Obiettivi del giorno, null se manca il profilo. Il peso usato è quello del profilo: cambia solo su richiesta. */
export const piano = () => (S.kv.profilo ? calcola({ ...S.kv.profilo, eta: etaOggi(S.kv.profilo) }, S.kv.obiettivi) : null);
export const vociDi = (g) => S.diario.filter((v) => v.giorno === g);
export const totaliDi = (g) => totali(vociDi(g));
export function eserciziInCalo() {
  const da = piuGiorni(giorno(), -21);
  return [...new Set(S.sedute.flatMap((s) => s.esercizi.map((v) => v.id)))].map((id) => storiaEsercizio(S.sedute, id)).filter((st) => st[0]?.giorno >= da && inCalo(st)).length;
}
export const valutaAdeguamento = () => adeguamento({ misure: S.misure, giorniCompleti: S.kv.completi, dal: S.kv.obiettivi.dal, eserciziInCalo: eserciziInCalo(), piano: piano() });
export const pesoAttuale = () => ultimaMisura('peso')?.peso ?? S.kv.profilo?.peso ?? null;
