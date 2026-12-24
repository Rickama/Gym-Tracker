// Stato in memoria, sempre allineato a IndexedDB: ogni modifica viene scritta subito.
import { apri, ARCHIVI, FOTO } from './db.js';
import { schedaIniziale } from './scheda.js';
import { giorno, copia } from './util.js';
import { kmhIniziale } from './cardio.js';

export const S = { sedute: [], cardio: [], diario: [], misure: [], alimenti: [], pasti: [], kv: {} };
let db, segnalaErrore = () => {};
export const suErrore = (f) => { segnalaErrore = f; };

const iniziali = () => ({
  profilo: null, obiettivi: { quota: null, adeguamento: 0, kcalManuali: null, proteineManuali: null, dal: null },
  scheda: schedaIniziale(), bozza: null, preferiti: [], completi: [], prossimi: {}, cicloInizio: null, leggera: null,
  cardioStato: { cyclette: { fase: 0, dal: null }, corsa: { fase: 0, dal: null }, kmh: kmhIniziale }, ultimoBackup: null, promemoria: null, grafica: 'elettrica', grafica3d: { attrezzi: true, corpo: true, shaker: true },
});
function carica(dati) {
  for (const n of Object.keys(ARCHIVI)) if (n !== 'kv') S[n] = dati[n];
  S.kv = { ...iniziali(), ...Object.fromEntries(dati.kv.map((x) => [x.k, x.v])) };
}
export async function avvia() { db = await apri(); carica(await db.tutto()); await caricaFoto(); }

/** Foto personali: id dell'esercizio → { blob, url }. */
export const foto = new Map();
function mostraFoto(id, blob) { const v = foto.get(id); if (v) URL.revokeObjectURL(v.url); if (blob) foto.set(id, { blob, url: URL.createObjectURL(blob) }); else foto.delete(id); }
async function caricaFoto() { try { for (const f of await db.leggiFoto()) mostraFoto(f.id, new Blob([f.dati], { type: f.tipo })); } catch (e) { console.warn('Foto non lette', e?.name); } }
export async function salvaFoto(id, blob) { const ok = await scrivi([['put', FOTO, { id, tipo: blob.type, dati: await blob.arrayBuffer() }]]); if (ok) mostraFoto(id, blob); return ok; }
export async function eliminaFoto(id) { const ok = await scrivi([['delete', FOTO, id]]); if (ok) mostraFoto(id, null); return ok; }

async function scrivi(op) {
  try { await db.scrivi(op); return true; } catch (e) { console.warn('Salvataggio non riuscito', e?.name); segnalaErrore(); return false; }
}
/** Salva una o più voci di kv già modificate in S.kv, oppure con un nuovo valore. */
export function salvaKv(k, v) { if (v !== undefined) S.kv[k] = v; return scrivi([['put', 'kv', { k, v: S.kv[k] }]]); }
const chiave = (n, x) => x[ARCHIVI[n]];
export function salva(n, ...voci) {
  for (const x of voci) { const i = S[n].findIndex((y) => chiave(n, y) === chiave(n, x)); if (i < 0) S[n].push(x); else S[n][i] = x; }
  return scrivi(voci.map((x) => ['put', n, x]));
}
/** Elimina e restituisce una funzione che ripristina. */
export function elimina(n, ...ids) {
  const tolte = S[n].filter((x) => ids.includes(chiave(n, x)));
  S[n] = S[n].filter((x) => !ids.includes(chiave(n, x)));
  scrivi(ids.map((id) => ['delete', n, id]));
  return () => salva(n, ...tolte);
}
/** Chiusura della seduta: storico, cardio e bozza in un'unica scrittura. */
export function concludiSeduta(seduta, cardio, kv) {
  S.sedute.push(seduta); if (cardio) S.cardio.push(cardio); Object.assign(S.kv, kv, { bozza: null });
  return scrivi([['put', 'sedute', seduta], ...(cardio ? [['put', 'cardio', cardio]] : []), ...Object.keys({ ...kv, bozza: 1 }).map((k) => ['put', 'kv', { k, v: S.kv[k] }])]);
}
export const esporta = () => db.tutto();
export const esportaFoto = () => db.leggiFoto();
export async function sostituisci(dati, nuove = []) { await db.sostituisciTutto(dati, nuove); carica(copia(dati)); if (nuove.length) await caricaFoto(); }

export const misuraDi = (g) => S.misure.find((m) => m.giorno === g);
export function salvaMisura(g, valori) {
  const m = { ...(misuraDi(g) || { giorno: g }), ...valori };
  for (const k of Object.keys(m)) if (m[k] === null) delete m[k];
  if (Object.keys(m).length === 1) { elimina('misure', g); return; }
  return salva('misure', m);
}
export const ultimaMisura = (k, fino = giorno()) => S.misure.filter((m) => m[k] && m.giorno <= fino).sort((a, b) => (a.giorno < b.giorno ? 1 : -1))[0] || null;
