// Service worker: mette in cache solo i file dell'app.
// A ogni pubblicazione va cambiata VERSIONE, altrimenti gli iPhone già installati non si aggiornano.
const VERSIONE = '2026.12.10';
const CACHE = 'gym-tracker-app-' + VERSIONE;
const FILE = [
  './', 'index.html', 'manifest.webmanifest', 'app/css/app.css', 'app/css/temi.css',
  'app/js/alimenti.js', 'app/js/app.js', 'app/js/avvio.js', 'app/js/backup.js', 'app/js/cardio.js', 'app/js/condividi.js', 'app/js/db.js', 'app/js/disegni.js', 'app/js/effetti.js', 'app/js/muscoli.js', 'app/js/grafici.js', 'app/js/icone.js',
  'app/js/importa.js', 'app/js/nutrizione.js', 'app/js/off.js', 'app/js/pdf.js', 'app/js/piano.js', 'app/js/progressione.js', 'app/js/scheda.js', 'app/js/stato.js', 'app/js/temi.js', 'app/js/ui.js', 'app/js/util.js',
  'app/js/viste/allenamento.js', 'app/js/viste/cardio.js', 'app/js/viste/cibo.js', 'app/js/viste/esercizio.js', 'app/js/viste/impostazioni.js', 'app/js/viste/oggi.js', 'app/js/viste/progressi.js',
  'app/librerie/jspdf.umd.min.js', 'app/librerie/zxing.min.js',
  'app/grafica/dela.woff2', 'app/grafica/sfondo.webp', 'app/grafica/texture.webp',
  'app/grafica/grana.webp', 'app/grafica/laguna.webp', 'app/grafica/tramonto.webp', 'app/grafica/fiamma.webp', 'app/grafica/porcellana.webp', 'app/grafica/magma.webp',
  'app/esercizi/abdominal-machine.webp', 'app/esercizi/affondi.webp', 'app/esercizi/alzate-frontali.webp', 'app/esercizi/alzate-laterali.webp',
  'app/esercizi/calf-machine.webp', 'app/esercizi/chest-press.webp', 'app/esercizi/croci-inverse.webp', 'app/esercizi/croci-manubri.webp',
  'app/esercizi/crunch-plank.webp', 'app/esercizi/curl-ez.webp', 'app/esercizi/curl-inclinata.webp', 'app/esercizi/curl-inverso-ez.webp',
  'app/esercizi/curl-polsi.webp', 'app/esercizi/dumbbell-squat.webp', 'app/esercizi/estensioni-cavo.webp', 'app/esercizi/hammer.webp',
  'app/esercizi/lat-inversa.webp', 'app/esercizi/leg-curl.webp', 'app/esercizi/leg-extension.webp', 'app/esercizi/panca-inclinata.webp',
  'app/esercizi/peck-deck.webp', 'app/esercizi/pulley-basso.webp', 'app/esercizi/push-down.webp', 'app/esercizi/rematore-appoggio.webp',
  'app/esercizi/russian-twist.webp', 'app/esercizi/shoulder-press.webp', 'app/esercizi/sit-up-torsione.webp', 'app/esercizi/tricipiti-panca.webp',
  'app/3d/three.core.min.js', 'app/3d/three.module.min.js', 'app/3d/corpo.json', 'app/js/3d/palco.js', 'app/js/3d/motore.js', 'app/js/3d/modelli.js',
  'app/icone/icona-180.png', 'app/icone/icona-192.png', 'app/icone/icona-512.png', 'app/icone/icona-512-maschera.png',
];
const INDIRIZZI = new Set(FILE.map((f) => new URL(f, self.registration.scope).href));

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('gym-tracker-app-') && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));
// La nuova versione si attiva solo quando lo chiede l'utente (oppure a app chiusa).
self.addEventListener('message', (e) => { if (e.data === 'attiva') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); u.search = ''; u.hash = '';
  // Tutto ciò che non è nell'elenco (widget/, gym-tracker-v6.html, Open Food Facts) segue la strada normale.
  if (e.request.method !== 'GET' || !INDIRIZZI.has(u.href)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(u.href)).then((r) => r || fetch(e.request)));
});
