// Avvio dell'app e aggiornamenti.
import { avvia, S, suErrore } from './stato.js';
import { html } from './util.js';
import { applica } from './temi.js';
import { icona } from './icone.js';
import { collegaPalco } from './3d/palco.js';
import { azioni, collegaEventi, disegna, vai, rotta, messaggio, impostaGuardia } from './ui.js';
import './viste/allenamento.js';
import './viste/oggi.js';
import './viste/cibo.js';
import './viste/progressi.js';
import './viste/cardio.js';
import './viste/impostazioni.js';

document.querySelector('#barra').innerHTML = html`${[['oggi', 'Oggi', 'oggi'], ['allenamento', 'Allenamento', 'pesi'], ['cibo', 'Cibo', 'cibo'], ['progressi', 'Progressi', 'grafico']].map(([v, t, i]) => html`<button data-az="vai" data-a="${v}">${icona(i)}<span>${t}</span></button>`)}`;
suErrore(() => messaggio("Salvataggio non riuscito. Controlla lo spazio libero sull'iPhone.", { errore: true }));

// ---------- Aggiornamenti: mai un ricaricamento durante un allenamento ----------
let nuova = null, ricarico = false;
function mostraAggiornamento() {
  document.querySelector('#aggiornamento').innerHTML = nuova ? html`<div class="avviso">${icona('info')}<div><b>Aggiornamento disponibile</b><br>${S.kv.bozza ? "Potrai installarlo al termine dell'allenamento." : html`<button class="testo-btn" data-az="installa">Aggiorna ora</button>`}</div></div>` : '';
}
azioni.installa = () => { if (S.kv.bozza) return mostraAggiornamento(); ricarico = true; nuova.postMessage('attiva'); };
async function serviceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const pronta = (w) => { if (w && navigator.serviceWorker.controller) { nuova = w; mostraAggiornamento(); } };
  pronta(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') pronta(w); }); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (ricarico) location.reload(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
}

try {
  await avvia();
  // Vale anche dopo l'importazione di un backup.
  let grafica; const vesti = () => { if (S.kv.grafica !== grafica) S.kv.grafica = grafica = applica(S.kv.grafica); };
  vesti(); document.addEventListener('disegnato', vesti); collegaPalco();
  collegaEventi();
  document.addEventListener('disegnato', mostraAggiornamento);
  impostaGuardia(() => (S.kv.profilo ? null : 'avvio'));
  if (!S.kv.profilo) vai('avvio', true);
  // Un allenamento lasciato a metà si riapre dove era.
  else if (S.kv.bozza && (!location.hash || rotta().vista === 'oggi')) vai('seduta', true);
  else disegna(true);
  // Cambio di giorno con l'app rimasta aperta in secondo piano.
  let g = new Date().toDateString();
  document.addEventListener('visibilitychange', () => { const o = new Date().toDateString(); if (!document.hidden && o !== g) { g = o; if (!document.querySelector('dialog[open]')) disegna(); } });
  serviceWorker().catch(() => {});
} catch (e) {
  document.querySelector('#vista').innerHTML = html`<div class="vuoto">${icona('avviso')}<h3>L'app non si è avviata</h3><p>I dati non sono stati toccati. Chiudi e riapri l'app. Se usi la navigazione privata, aprila in una finestra normale.</p></div>`;
  console.error(e);
}
