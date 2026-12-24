// Piccolo server per le prove: pubblica il repository sotto /Gym-Tracker/, come GitHub Pages.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
export async function avviaServer(porta = 0) {
  const stato = { richieste: [], sostituzioni: {} }, radice = new URL('../../', import.meta.url);
  const s = http.createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); stato.richieste.push(p);
    if (!p.startsWith('/Gym-Tracker/') || p.includes('..')) { r.writeHead(404).end(); return; }
    p = p.slice(13) || 'index.html';
    try { const c = stato.sostituzioni[p] ?? (await readFile(new URL(p, radice))); r.writeHead(200, { 'content-type': TIPI[extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(c); } catch { r.writeHead(404).end(); }
  });
  await new Promise((ok) => s.listen(porta, '127.0.0.1', ok));
  return { ...stato, stato, url: `http://127.0.0.1:${s.address().port}/Gym-Tracker/`, chiudi: () => { s.closeAllConnections(); s.close(); } };
}
if (process.argv[1]?.endsWith('server.mjs')) console.log((await avviaServer(Number(process.env.PORTA) || 8080)).url);
