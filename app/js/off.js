// Open Food Facts: solo lettura, solo su richiesta. Limiti documentati: 15 prodotti e 10 ricerche al minuto.
const BASE = 'https://world.openfoodfacts.org';
const CAMPI = 'code,product_name,product_name_it,brands,nutriments,serving_quantity,serving_quantity_unit';
const LIMITI = { prodotto: 15, ricerca: 10 }, fatte = { prodotto: [], ricerca: [] };

export class ErroreRete extends Error {}
function controllaLimite(tipo) {
  const ora = Date.now();
  fatte[tipo] = fatte[tipo].filter((t) => ora - t < 60e3);
  if (fatte[tipo].length >= LIMITI[tipo]) throw new ErroreRete('Troppe richieste in un minuto. Attendi qualche secondo e riprova.');
  fatte[tipo].push(ora);
}
async function chiedi(url, tipo) {
  controllaLimite(tipo);
  let r;
  try { r = await fetch(url, { signal: AbortSignal.timeout(12000), credentials: 'omit', referrerPolicy: 'no-referrer' }); }
  catch { throw new ErroreRete('Open Food Facts non è raggiungibile. Controlla la connessione.'); }
  if (r.status === 404 && tipo === 'prodotto') return null;
  if (!r.ok) throw new ErroreRete(r.status === 429 || r.status === 503 ? 'Open Food Facts è sovraccarico. Riprova tra poco.' : 'Open Food Facts ha risposto con un errore.');
  try { return await r.json(); } catch { throw new ErroreRete('Risposta di Open Food Facts non leggibile.'); }
}
const n = (v) => { const x = v === '' || v === null || v === undefined ? NaN : Number(v); return Number.isFinite(x) && x >= 0 ? Math.round(x * 10) / 10 : null; };
/** Converte un prodotto nel formato dell'archivio. "mancanti" elenca i valori assenti. */
export function converti(p) {
  if (!p) return null;
  const v = p.nutriments || {}, kj = n(v['energy-kj_100g'] ?? v.energy_100g);
  const a = {
    id: 'off-' + p.code, codice: String(p.code || ''), nome: String(p.product_name_it || p.product_name || '').trim() || 'Prodotto senza nome',
    marca: String(Array.isArray(p.brands) ? p.brands.join(', ') : p.brands || '').trim(), fonte: 'Open Food Facts',
    kcal: n(v['energy-kcal_100g']) ?? (kj === null ? null : Math.round(kj / 4.184)), p: n(v.proteins_100g), c: n(v.carbohydrates_100g), g: n(v.fat_100g), f: n(v.fiber_100g),
    porzione: ['g', 'ml', undefined, null, ''].includes(p.serving_quantity_unit) ? n(p.serving_quantity) || null : null,
  };
  a.mancanti = [['kcal', 'calorie'], ['p', 'proteine'], ['c', 'carboidrati'], ['g', 'grassi']].filter(([k]) => a[k] === null).map(([, t]) => t);
  return a;
}
export const codiceValido = (c) => /^\d{8}$|^\d{12,14}$/.test(c);
export async function perCodice(codice) {
  const r = await chiedi(`${BASE}/api/v3.4/product/${encodeURIComponent(codice)}.json?fields=${CAMPI}`, 'prodotto');
  return r?.product ? converti({ code: codice, ...r.product }) : null;
}
/** Pesce e frutti di mare non vengono suggeriti. */
const PESCE = /\b(pesc[ei]|tonn[oi]|salmon[ei]|merluzz\w*|sgombr\w*|acciug\w*|alic[ei]|sardin\w*|gamber\w*|vongol\w*|cozz[ae]|calamar\w*|polp[oi]|sepp[ia]\w*|surimi|baccal\w*|stoccafisso|orat[ae]|branzin\w*|trot[ae]|platess\w*|surgelati di mare|frutti di mare|fish|tuna|salmon|shrimp\w*|prawn\w*|seafood)\b/i;
export const ePesce = (nome) => PESCE.test(nome);
export async function cerca(testo) {
  const q = new URLSearchParams({ search_terms: testo, search_simple: '1', action: 'process', json: '1', page_size: '24', lc: 'it', cc: 'it', fields: CAMPI });
  const r = await chiedi(`${BASE}/cgi/search.pl?${q}`, 'ricerca');
  return (r.products || []).map(converti).filter((a) => a.codice && !ePesce(a.nome));
}
