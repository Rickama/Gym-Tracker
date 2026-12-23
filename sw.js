// Service worker: mette in cache solo i file dell'app.
// A ogni pubblicazione va cambiata VERSIONE, altrimenti gli iPhone già installati non si aggiornano.
const VERSIONE = '2026.12.4';
const CACHE = 'gym-tracker-app-' + VERSIONE;
const FILE = [
  './', 'index.html', 'manifest.webmanifest', 'app/css/app.css',
  'app/js/alimenti.js', 'app/js/app.js', 'app/js/backup.js', 'app/js/cardio.js', 'app/js/condividi.js', 'app/js/db.js', 'app/js/effetti.js', 'app/js/muscoli.js', 'app/js/grafici.js', 'app/js/icone.js',
  'app/js/importa.js', 'app/js/nutrizione.js', 'app/js/off.js', 'app/js/pdf.js', 'app/js/piano.js', 'app/js/progressione.js', 'app/js/scheda.js', 'app/js/stato.js', 'app/js/ui.js', 'app/js/util.js',
  'app/js/viste/allenamento.js', 'app/js/viste/cardio.js', 'app/js/viste/cibo.js', 'app/js/viste/impostazioni.js', 'app/js/viste/oggi.js', 'app/js/viste/progressi.js',
  'app/librerie/jspdf.umd.min.js', 'app/librerie/zxing.min.js',
  'app/grafica/dela.woff2', 'app/grafica/sfondo.webp', 'app/grafica/texture.webp',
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
