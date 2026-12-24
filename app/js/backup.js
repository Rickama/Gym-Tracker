// Backup: un unico file JSON. L'importazione controlla tutto prima di toccare i dati.
import { ARCHIVI, VERSIONE_SCHEMA } from './db.js';

const inBase64 = (b) => { const a = new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
const daBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
/** foto: elenco delle foto personali da includere; senza, il backup non ne parla. */
export const crea = (dati, quando = new Date(), foto = []) => ({ app: 'gym-tracker', schema: VERSIONE_SCHEMA, creato: quando.toISOString(), dati, ...(foto.length ? { foto: foto.map((f) => ({ ...f, dati: inBase64(f.dati) })) } : {}) });

const num = (v) => typeof v === 'number' && Number.isFinite(v), testo = (v) => typeof v === 'string';
const giornoOk = (v) => testo(v) && /^\d{4}-\d{2}-\d{2}$/.test(v), numONull = (v) => v === null || v === undefined || num(v);
const lista = Array.isArray, oggetto = (v) => !!v && typeof v === 'object' && !lista(v);
const esercizioOk = (e) => oggetto(e) && testo(e.id) && testo(e.nome) && testo(e.gruppo);
const sedutaOk = (s) => oggetto(s) && num(s.inizio) && giornoOk(s.giorno) && testo(s.tipo) && lista(s.esercizi)
  && s.esercizi.every((v) => esercizioOk(v) && lista(v.serie) && v.serie.every((x) => oggetto(x) && numONull(x.kg) && numONull(x.rip) && numONull(x.sec)));
const KV = {
  profilo: (v) => oggetto(v) && ['M', 'F'].includes(v.sesso) && num(v.eta) && num(v.altezza) && num(v.peso) && num(v.attivita),
  obiettivi: oggetto, bozza: (v) => v === null || sedutaOk(v), grafica: testo, grafica3d: (v) => oggetto(v) && Object.values(v).every((x) => typeof x === 'boolean'), promemoria: (v) => v === null || giornoOk(v), preferiti: lista, completi: lista, prossimi: oggetto,
  scheda: (v) => lista(v) && v.length > 0 && v.every((s) => oggetto(s) && testo(s.id) && testo(s.nome) && lista(s.esercizi) && s.esercizi.every((e) => esercizioOk(e) && num(e.serie) && num(e.min) && num(e.max))),
  cardioStato: (v) => oggetto(v) && oggetto(v.cyclette) && oggetto(v.corsa) && num(v.cyclette.fase) && v.cyclette.fase >= 0 && v.cyclette.fase <= 2 && num(v.corsa.fase) && v.corsa.fase >= 0 && v.corsa.fase <= 3 && num(v.kmh),
};
const CONTROLLI = {
  kv: (x) => testo(x.k) && 'v' in x && (!Object.hasOwn(KV, x.k) || KV[x.k](x.v)),
  sedute: sedutaOk,
  cardio: (x) => num(x.inizio) && giornoOk(x.giorno) && testo(x.tipo) && num(x.durata) && ['distanza', 'fcMedia', 'fcMax', 'kcal', 'sforzo', 'kmh'].every((k) => numONull(x[k])),
  diario: (x) => giornoOk(x.giorno) && testo(x.pasto) && testo(x.nome) && ['kcal', 'p', 'c', 'g', 'f', 'grammi'].every((k) => numONull(x[k])),
  misure: (x) => giornoOk(x.giorno) && ['peso', 'girovita', 'braccio', 'avambraccio', 'torace'].every((k) => numONull(x[k])),
  alimenti: (x) => testo(x.nome) && ['kcal', 'p', 'c', 'g', 'f'].every((k) => numONull(x[k])),
  pasti: (x) => testo(x.nome) && lista(x.voci) && x.voci.every((v) => oggetto(v) && testo(v.nome)),
};
export class ErroreBackup extends Error {}
function leggiFoto(a) {
  if (a === undefined) return [];
  const visti = new Set();
  if (!lista(a)) throw new ErroreBackup('Le foto del backup non sono leggibili.');
  return a.map((f, i) => {
    const no = () => new ErroreBackup(`Il backup contiene una foto non valida (voce ${i + 1}).`);
    if (!oggetto(f) || !testo(f.id) || !f.id || visti.has(f.id) || !/^image\/(jpeg|png|webp)$/.test(f.tipo) || !testo(f.dati) || !f.dati) throw no();
    visti.add(f.id);
    try { return { id: f.id, tipo: f.tipo, dati: daBase64(f.dati) }; } catch { throw no(); }
  });
}
/** Restituisce { dati, foto, anteprima } oppure lancia ErroreBackup. Non scrive nulla. */
export function leggi(contenuto) {
  let b;
  try { b = JSON.parse(contenuto); } catch { throw new ErroreBackup('Il file non è un backup leggibile.'); }
  if (!oggetto(b) || b.app !== 'gym-tracker' || !oggetto(b.dati)) throw new ErroreBackup('Il file non è un backup di Gym Tracker.');
  if (!Number.isInteger(b.schema) || b.schema < 1) throw new ErroreBackup('Il backup non indica una versione valida.');
  if (b.schema > VERSIONE_SCHEMA) throw new ErroreBackup("Il backup viene da una versione più recente dell'app. Aggiorna l'app e riprova.");
  const dati = {};
  for (const [n, chiave] of Object.entries(ARCHIVI)) {
    const a = b.dati[n];
    if (!lista(a)) throw new ErroreBackup(`Il backup è incompleto: manca "${n}".`);
    const chiavi = new Set();
    a.forEach((x, i) => {
      if (!oggetto(x) || !testo(x[chiave]) || chiavi.has(x[chiave]) || !CONTROLLI[n](x)) throw new ErroreBackup(`Il backup contiene un dato non valido (${n}, voce ${i + 1}).`);
      chiavi.add(x[chiave]);
    });
    dati[n] = a;
  }
  const foto = leggiFoto(b.foto);
  const giorni = [...dati.sedute, ...dati.cardio, ...dati.diario, ...dati.misure].map((x) => x.giorno).sort();
  return { dati, foto, anteprima: { creato: b.creato, dal: giorni[0] || null, al: giorni.at(-1) || null, sedute: dati.sedute.length, cardio: dati.cardio.length, diario: dati.diario.length, misure: dati.misure.length, alimenti: dati.alimenti.length, pasti: dati.pasti.length, foto: foto.length } };
}
