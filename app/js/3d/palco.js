// Il palco: un solo canvas WebGL per tutta l'app. Le viste ne scrivono il segnaposto, qui lo si ricollega dopo ogni ridisegno.
// Three.js, i modelli e corpo.json si caricano la prima volta che servono; se qualcosa manca si torna alla versione senza 3D.
import { S } from '../stato.js';
import { html } from '../util.js';
import { disegna } from '../ui.js';

/** Interruttori delle Impostazioni: accesi in partenza, anche nei backup che non ne parlano. */
export const PARTI = [['attrezzi', 'Attrezzi', 'Oggi, scelta dell\'allenamento e bilanciere della seduta'], ['corpo', 'Corpo', 'Muscoli allenati, in Progressi'], ['shaker', 'Shaker', 'Proteine di oggi, in Cibo']];
export const accese = () => Object.fromEntries(PARTI.map(([k]) => [k, S.kv.grafica3d?.[k] !== false]));

const ATTESA_RECUPERO = 4000;
let tela = null, gl = null, motore = null, avvio = null, guasto = false, corpoGuasto = false, richiesta = null;
function contesto() {
  if (tela) return gl;
  tela = document.createElement('canvas'); tela.setAttribute('aria-hidden', 'true');
  try { gl = tela.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true }); } catch { gl = null; }
  if (!gl) { guasto = true; return null; }
  // Contesto perso: se non torna entro pochi secondi, con l'app in vista, si passa alla versione senza 3D.
  let timer;
  const aspetta = () => { clearTimeout(timer); if (!document.hidden && gl.isContextLost() && !guasto) timer = setTimeout(() => { if (gl.isContextLost() && !document.hidden) rinuncia('contesto WebGL perso'); }, ATTESA_RECUPERO); };
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aspetta(); }); document.addEventListener('visibilitychange', aspetta);
  tela.addEventListener('webglcontextrestored', () => { clearTimeout(timer); if (guasto) { guasto = false; if (S.kv.profilo) disegna(); } });
  return gl;
}
function rinuncia(motivo) { console.warn('Grafica 3D non disponibile:', motivo); guasto = true; motore?.stacca(); tela.remove(); disegna(); }
/** Vero se questa parte si mostra in 3D: interruttore acceso e WebGL funzionante. */
export const in3d = (parte) => accese()[parte] && !guasto && !(parte === 'corpo' && corpoGuasto) && !!contesto();
/** Vero se si è già provato e il dispositivo non ce la fa. */
export const nonRiesce = () => guasto;

/** Segnaposto da inserire nella vista. ascolto: funzioni chiamate dai gesti. */
export function palco(nome, dati, ascolto = {}, sopra = '') {
  richiesta = { nome, dati, ascolto };
  return html`<div class="palco palco-${nome} ${dati.sfoglia ? 'sfoglia' : ''}" data-palco><p class="det">Preparo il 3D…</p>${sopra}</div>`;
}
export const aggiornaPalco = (dati) => { Object.assign(richiesta?.dati || {}, dati); motore?.cambia(dati); };
export const voltaPalco = () => motore?.volta();

async function carica() {
  // Il carattere serve prima di disegnare le lettere sulle texture, altrimenti ne comparirebbe un altro.
  const [m] = await Promise.all([import('./motore.js'), document.fonts.load('40px Dela', 'ABC 0123456789 KG g')]);
  if (!document.fonts.check('40px Dela', 'ABC')) throw new Error('carattere non caricato');
  motore = m.crea(tela, gl, { corpoAssente: (e) => { corpoGuasto = true; console.warn('Corpo 3D non caricato:', e?.message); disegna(); } });
}
function monta() {
  const posto = document.querySelector('#vista [data-palco]');
  if (!posto || guasto) { motore?.stacca(); return; }
  posto.prepend(tela);
  if (!motore) { avvio ??= carica().then(monta).catch((e) => { avvio = null; rinuncia(e?.message); }); return; }
  try { motore.mostra(richiesta.nome, richiesta.dati, richiesta.ascolto); } catch (e) { rinuncia(e?.message); }
}
/** Va chiamata dopo che la grafica scelta è stata applicata. */
export const collegaPalco = () => document.addEventListener('disegnato', monta);
