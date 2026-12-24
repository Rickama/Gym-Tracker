// Immagine di riferimento di un esercizio: miniatura, foglio con l'immagine grande e foto personale.
import { foto, salvaFoto, eliminaFoto } from '../stato.js';
import { html } from '../util.js';
import { disegno, LARGO, ALTO } from '../disegni.js';
import { azioni, aggiorna, apriFoglio, attr, messaggio } from '../ui.js';
import { icona } from '../icone.js';
import { scegliFile } from './impostazioni.js';

const LATO = 54, MASSIMO = 1000;
/** Miniatura toccabile: la foto personale se c'è, altrimenti la posizione finale dell'immagine, altrimenti un'icona. */
export function miniatura(id, nome, dati) {
  const f = foto.get(id), d = disegno(id);
  let dentro = icona('pesi');
  if (f) dentro = html`<img class="mia" src="${f.url}" alt="Foto tua: ${nome}" decoding="sync">`;
  else if (d) {
    const [x0, y0, x1, y1] = d.zona, k = LATO / Math.max(x1 - x0, y1 - y0), px = (n) => (n * k).toFixed(1);
    dentro = html`<span style="width:${px(x1 - x0)}px;height:${px(y1 - y0)}px"><img src="${d.file}" alt="${d.alt}" decoding="sync" style="width:${px(LARGO)}px;height:${px(ALTO)}px;left:-${px(x0)}px;top:-${px(y0)}px"></span>`;
  }
  return html`<button class="mini ${f || d ? '' : 'senza'}" data-az="immagine" ${attr(dati)} aria-label="Mostra come si esegue: ${nome}">${dentro}</button>`;
}
/** Foglio dell'esercizio. e: { id, nome, volume, nota }. indietro, se c'è, torna al foglio precedente. */
export function apriEsercizio(e, indietro) {
  apriFoglio(e.nome, () => {
    const f = foto.get(e.id), d = disegno(e.id);
    return html`${f ? html`<div class="figura"><img class="mia" src="${f.url}" alt="Foto tua: ${e.nome}"></div>` : d ? html`<div class="figura"><img src="${d.file}" alt="${d.alt}"></div>` : html`<div class="figura senza">${icona('pesi')}<p>Nessuna immagine per questo esercizio</p></div>`}
      <div><small>Serie e ripetizioni</small><p class="medio">${e.volume}</p></div>
      ${e.nota ? html`<div><small>Nota tecnica</small><p>${e.nota}</p></div>` : ''}
      ${f ? html`<div class="scelte"><button class="btn" data-az="fotoScegli" data-id="${e.id}">Sostituisci foto</button><button class="btn" data-az="fotoElimina" data-id="${e.id}">Elimina foto</button></div>${d ? html`<small>Se elimini la foto torna l'immagine dell'app.</small>` : ''}`
    : html`<button class="btn" data-az="fotoScegli" data-id="${e.id}">${icona('piu')}Aggiungi una tua foto</button>`}`;
  }, { indietro });
}
/** Riduce la foto a 1000 px sul lato lungo. Il nuovo file non contiene posizione né altri dati dello scatto. */
async function riduci(file) {
  const u = URL.createObjectURL(file);
  try {
    const i = new Image(); i.src = u; await i.decode();
    const k = Math.min(1, MASSIMO / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    if (!b) throw new Error('Foto non leggibile');
    return b;
  } finally { URL.revokeObjectURL(u); }
}
azioni.fotoScegli = async (b, d) => {
  const [file] = await scegliFile('image/*'); if (!file) return;
  let ridotta;
  try { ridotta = await riduci(file); } catch { return messaggio('Questa immagine non si può leggere. Provane un\'altra.', { errore: true }); }
  if (await salvaFoto(d.id, ridotta)) { aggiorna(); messaggio('Foto salvata'); }
};
azioni.fotoElimina = async (b, d) => {
  const vecchia = foto.get(d.id)?.blob;
  if (!vecchia || !(await eliminaFoto(d.id))) return;
  aggiorna(); messaggio('Foto eliminata', { annulla: async () => { if (await salvaFoto(d.id, vecchia)) aggiorna(); } });
};
