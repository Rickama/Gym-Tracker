// IndexedDB: schema con versione, migrazioni e scritture atomiche.
export const VERSIONE_SCHEMA = 2;
export const ARCHIVI = { kv: 'k', sedute: 'id', cardio: 'id', diario: 'id', misure: 'giorno', alimenti: 'id', pasti: 'id' };
/** Foto personali degli esercizi: { id, tipo, dati }. Archivio a parte, fuori dal backup se non richiesto. */
export const FOTO = 'foto';

/** MIGRAZIONI[n] porta il database dalla versione n alla n+1. Aggiungere in coda, senza toccare le precedenti. */
export const MIGRAZIONI = [
  (db) => { for (const [nome, chiave] of Object.entries(ARCHIVI)) db.createObjectStore(nome, { keyPath: chiave }); },
  (db) => { db.createObjectStore(FOTO, { keyPath: 'id' }); },
];
const attesa = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const conclusa = (t) => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error('Scrittura annullata')); });

export async function apri(nome = 'gymtracker', migrazioni = MIGRAZIONI) {
  const r = indexedDB.open(nome, migrazioni.length);
  r.onupgradeneeded = (e) => { for (let v = e.oldVersion; v < migrazioni.length; v++) migrazioni[v](r.result, r.transaction); };
  const db = await attesa(r);
  db.onversionchange = () => db.close();
  return {
    db,
    async tutto() {
      const nomi = Object.keys(ARCHIVI), t = db.transaction(nomi);
      return Object.fromEntries(await Promise.all(nomi.map(async (n) => [n, await attesa(t.objectStore(n).getAll())])));
    },
    leggiFoto() { return attesa(db.transaction(FOTO).objectStore(FOTO).getAll()); },
    /** operazioni: [['put', archivio, oggetto] | ['delete', archivio, chiave]], tutte o nessuna. */
    async scrivi(operazioni) {
      if (!operazioni.length) return;
      const t = db.transaction([...new Set(operazioni.map((o) => o[1]))], 'readwrite'), fine = conclusa(t);
      try { for (const [op, n, x] of operazioni) t.objectStore(n)[op](x); } catch (err) { t.abort(); await fine.catch(() => {}); throw err; }
      return fine;
    },
    /** Sostituisce i dati. Le foto indicate si aggiungono o prendono il posto di quelle dello stesso esercizio; le altre restano. */
    async sostituisciTutto(dati, foto = []) {
      const nomi = Object.keys(ARCHIVI), t = db.transaction([...nomi, FOTO], 'readwrite'), fine = conclusa(t);
      try { for (const n of nomi) { const s = t.objectStore(n); s.clear(); for (const x of dati[n]) s.put(x); } for (const f of foto) t.objectStore(FOTO).put(f); } catch (err) { t.abort(); await fine.catch(() => {}); throw err; }
      return fine;
    },
  };
}
