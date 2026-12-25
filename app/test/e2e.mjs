// Prove nel browser. Uso: node app/test/e2e.mjs [webkit|chromium] [cartella per le immagini]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avviaServer } from './server.mjs';
import { TCX, GPX, CSV } from './campioni.mjs';
const carica = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : '/opt/node22/lib/node_modules/');
const motore = process.argv[2] || 'webkit', cart = process.argv[3] || mkdtempSync(join(tmpdir(), 'gym-')); mkdirSync(cart, { recursive: true });
const pw = carica('playwright'), browser = await pw[motore].launch();
const prove = [], prova = (nome, f) => prove.push([nome, f]);
const OFF = 'https://world.openfoodfacts.org/**';

async function ambiente(vp = { width: 390, height: 844 }, opz = {}) {
  const srv = await avviaServer(), ctx = await browser.newContext({ viewport: vp, locale: 'it-IT', timezoneId: 'Europe/Rome', hasTouch: true, isMobile: true, acceptDownloads: true, ...opz }), errori = [];
  ctx.setDefaultTimeout(8000);
  await ctx.addInitScript(() => { navigator.canShare = () => false; });
  await ctx.route(OFF, (r) => r.abort());
  const apri = async (h = '') => { const p = await ctx.newPage(); p.on('console', (m) => { if (m.type() === 'error' && !/openfoodfacts|ERR_FAILED|Failed to load resource/.test(m.text())) errori.push(m.text()); }); p.on('pageerror', (e) => errori.push(String(e))); await p.goto(srv.url + h); await p.waitForSelector('#testata h1'); return p; };
  return { srv, ctx, errori, apri, fine: async () => { await ctx.close(); srv.chiudi(); assert.deepEqual(errori, [], 'errori in console'); } };
}
/** Persona inventata, solo per le prove. */
async function primoAvvio(p, tre = false) {
  // Le prove delle schermate senza 3D spengono gli interruttori prima di iniziare.
  if (!tre) await p.evaluate(async () => (await import('./app/js/stato.js')).salvaKv('grafica3d', { attrezzi: false, corpo: false, shaker: false }));
  await p.getByRole('button', { name: 'Uomo' }).click(); await p.fill('[name=eta]', '35'); await p.fill('[name=altezza]', '175,5'); await p.fill('[name=peso]', '75,5');
  await p.fill('[name=girovita]', '88,5'); await p.selectOption('[name=attivita]', '1.35'); await p.getByRole('button', { name: /Inizia a usare/ }).click(); await p.waitForSelector('#vista [data-az=inizia]');
}
const leggiDb = (p) => p.evaluate(async () => { const { apri } = await import('./app/js/db.js'); const d = await apri(), t = await d.tutto(); d.db.close(); return t; });
const kv = (d, k) => d.kv.find((x) => x.k === k)?.v;
const vai = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(60); };
async function svolgi(p, kg, rip, riserva = '2', da = 0, fino = 0) {
  const n = fino || await p.evaluate(async () => (await import('./app/js/stato.js')).S.kv.bozza.esercizi.length);
  for (let i = da; i < n; i++) {
    const v = await p.evaluate(async (j) => (await import('./app/js/stato.js')).S.kv.bozza.esercizi[j], i), r = p.locator(`#es-${v.uid}`);
    if ((await r.locator('.es-capo [data-az=apri]').first().getAttribute('aria-expanded')) !== 'true') await r.locator('.es-capo [data-az=apri]').first().click();
    if (v.carico && kg) await r.locator('[data-k=kg]').first().fill(kg);
    if (v.carico && kg) await r.locator('[data-k=kg]').first().blur();
    for (let s = 0; s < v.serie.length; s++) { if (rip) await r.locator('[data-k=rip]').nth(s).fill(String(rip === 'max' ? v.max : rip)); if (v.secondi) await r.locator('[data-k=sec]').nth(s).fill('40'); await r.locator('.spunta').nth(s).click(); }
    await r.locator(`[data-az=riserva][data-v="${riserva}"]`).click();
  }
}
const termina = async (p) => { await p.getByRole('button', { name: 'Termina allenamento' }).click(); await p.waitForSelector('text=Seduta salvata'); };

/** Porta alla fine le animazioni brevi e attende i numeri. */
const fermaEffetti = async (p) => {
  await p.waitForTimeout(60);
  await p.evaluate(() => { for (const a of document.getAnimations()) if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); });
  await p.waitForFunction(() => !document.querySelector('[data-fine],.scoppio'));
};
/** Contrasto minimo 4,5:1, misurato sui pixel davvero presenti dietro a ogni testo, scorrendo tutta la pagina. */
async function contrasti(p, nome) {
  const r = new Set(), y0 = await p.evaluate(() => scrollY);
  for (let passo = 0; passo < 6; passo++) {
    const altro = await p.evaluate((k) => { const f = document.querySelector('#foglio[open] .foglio-corpo, #conferma[open]'), e = f || document.scrollingElement; e.scrollTop = k * innerHeight * 0.7; return k === 0 || e.scrollTop > (k - 1) * innerHeight * 0.7 + 2; }, passo);
    if (!altro) break;
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const testi = await p.evaluate(() => {
      const zona = document.querySelector('#conferma[open]') || document.querySelector('#foglio[open]') || document.body, l = [];
      // I testi che si stanno dissolvendo sotto la testata, a pagina scorsa, non si misurano: spariscono di proposito.
      const sf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sfuma')) || 0, fine = document.querySelector('#testata').getBoundingClientRect().bottom + sf;
      const metti = (e, t, q, c) => { if (q.width < 2 || q.top < 0 || (sf && q.top < fine) || q.bottom > innerHeight || q.left < 0) return; const f = e.closest('.foglio-corpo')?.getBoundingClientRect(); if (f && (q.top < f.top || q.bottom > f.bottom)) return; for (const fy of [0.02, 0.5, 0.98]) { const s = document.elementFromPoint(q.left + q.width / 2, q.top + q.height * fy); if (!s || !(s === e || s.contains(e) || e.contains(s)) || s === document.body || s === document.documentElement) return; } for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).opacity < 1) return; const m = c.match(/[\d.]+/g).map(Number); if (m.length < 4 || m[3]) l.push({ t: t.trim().slice(0, 30), c: m.slice(0, 3), q: [q.left, q.top, q.right, q.bottom] }); };
      const w = document.createTreeWalker(zona, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode()); ) { const e = n.parentElement; if (!n.data.trim() || !e.checkVisibility() || e.closest('.nascosto,.lettera,style,script,noscript,option')) continue; const z = document.createRange(), s = getComputedStyle(e); z.selectNodeContents(n); for (const q of z.getClientRects()) metti(e, n.data, q, e instanceof SVGElement ? s.fill : s.color); }
      for (const e of zona.querySelectorAll('input:not([type=checkbox]),textarea,select')) { const q = e.getBoundingClientRect(), v = e.value || e.placeholder; if (v) metti(e, v, new DOMRect(q.left + 14, q.top + 14, (q.width - 28) * 0.6, q.height - 28), getComputedStyle(e, e.value ? null : '::placeholder').color); }
      const st = document.createElement('style'); st.id = 'senza-testo'; st.textContent = '*,::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}svg text{fill:transparent!important}'; document.head.append(st); return l;
    });
    const png = (await p.screenshot()).toString('base64');
    for (const x of await p.evaluate(async ([png, testi]) => {
      document.querySelector('#senza-testo').remove();
      const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const k = document.createElement('canvas'), s = im.width / innerWidth; k.width = im.width; k.height = im.height; const g = k.getContext('2d'); g.drawImage(im, 0, 0);
      const lum = (c) => { const [a, b, d] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * a + 0.7152 * b + 0.0722 * d; }, male = [];
      for (const { t, c, q } of testi) {
        const w = Math.max(1, Math.round((q[2] - q[0]) * s)), h = Math.max(1, Math.round((q[3] - q[1]) * s)), d = g.getImageData(Math.round(q[0] * s), Math.round(q[1] * s), w, h).data, lt = lum(c), v = [];
        // Media di 2 × 2 pixel: è la grana a decidere, non il singolo punto.
        for (let y = 0; y + 1 < h; y += 2) for (let x = 0; x + 1 < w; x += 2) { const m = [0, 1, 2].map((j) => { const i = (y * w + x) * 4 + j; return (d[i] + d[i + 4] + d[i + w * 4] + d[i + w * 4 + 4]) / 4; }), lf = lum(m); v.push((Math.max(lt, lf) + 0.05) / (Math.min(lt, lf) + 0.05)); }
        v.sort((a, b) => a - b); const peggio = v[Math.floor(v.length * 0.01)]; if (peggio < 4.5) male.push(`"${t}" contrasto ${peggio.toFixed(2)}`);
      } return male; }, [png, testi])) r.add(`${nome}: ${x}`);
  }
  await p.evaluate((y) => { const f = document.querySelector('#foglio[open] .foglio-corpo'); if (f) f.scrollTop = 0; else scrollTo(0, y); }, y0);
  return [...r];
}
/** Testi coperti da campi o pulsanti, e riquadri visibili sovrapposti o attaccati (meno di 4 px). */
const accostamenti = (p, nome) => p.evaluate((nome) => {
  const zona = document.querySelector('#foglio[open]') || document.querySelector('#vista'), r = [];
  // La grande lettera della scheda principale è un decoro dietro ai testi.
  const visto = (e) => e.checkVisibility() && !e.closest('.nascosto,.lettera'), chi = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''} "${(e.textContent || e.placeholder || '').trim().slice(0, 24)}"`;
  // Riquadro visibile: ha uno sfondo o un bordo. I segmenti e le righe di un elenco sono attaccati per scelta.
  const pieno = (e) => { const s = getComputedStyle(e); return s.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) > 1; };
  const box = [...zona.querySelectorAll('input,select,textarea,button,.dentro,.avviso,.scheda,.segmenti,.stato,.pillola,.traccia,.vuoto')].filter((e) => visto(e) && !e.parentElement.closest('.segmenti,.dentro') && pieno(e)).map((e) => ({ e, q: e.getBoundingClientRect() }));
  const cam = document.createTreeWalker(zona, NodeFilter.SHOW_TEXT);
  for (let n; (n = cam.nextNode()); ) {
    const g = n.parentElement; if (!n.data.trim() || !visto(g)) continue;
    const z = document.createRange(); z.selectNodeContents(n);
    for (const t of z.getClientRects()) for (const { e, q } of box) if (!e.contains(g) && Math.min(t.right, q.right) - Math.max(t.left, q.left) > 1 && Math.min(t.bottom, q.bottom) - Math.max(t.top, q.top) > 1) r.push(`${nome}: testo "${n.data.trim().slice(0, 24)}" coperto da ${chi(e)}`);
  }
  box.forEach((a, i) => { for (const b of box.slice(i + 1)) {
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const x = Math.max(a.q.left, b.q.left) - Math.min(a.q.right, b.q.right), y = Math.max(a.q.top, b.q.top) - Math.min(a.q.bottom, b.q.bottom);
    if (Math.max(x, y) < 3.5) r.push(`${nome}: ${chi(a.e)} e ${chi(b.e)} a ${Math.max(x, y).toFixed(1)} px`);
  } });
  return [...new Set(r)];
}, nome);

prova('seduta chiusa a metà, ripresa, conclusa e carichi precedenti la volta dopo', async () => {
  const a = await ambiente(); let p = await a.apri(); await primoAvvio(p);
  await p.getByRole('button', { name: 'Inizia', exact: true }).click(); await p.waitForSelector('text=Termina allenamento');
  const e1 = p.locator('section.es').first();
  assert.equal(await e1.locator('[data-k=kg]').first().inputValue(), '', 'prima volta senza kg');
  await e1.locator('.spunta').first().click(); assert.equal(await e1.locator('.spunta').first().getAttribute('aria-checked'), 'false', 'senza kg non si spunta');
  await e1.locator('[data-k=kg]').first().fill('22,5'); await e1.locator('[data-k=rip]').first().fill('12'); await e1.locator('.spunta').first().click();
  assert.equal(await e1.locator('[data-k=kg]').nth(3).inputValue(), '22,5', 'carico riportato sulle serie vuote');
  await e1.locator('[data-k=rip]').nth(1).fill('11');
  await p.close({ runBeforeUnload: false }); p = await a.apri();
  assert.equal(await p.locator('h1').textContent(), 'Allenamento A'); const e2 = p.locator('section.es').first();
  assert.equal(await e2.locator('.spunta').first().getAttribute('aria-checked'), 'true'); assert.equal(await e2.locator('[data-k=kg]').first().inputValue(), '22,5'); assert.equal(await e2.locator('[data-k=rip]').nth(1).inputValue(), '11');
  // annulla
  await e2.locator('.spunta').nth(1).click(); await p.locator('[data-az=annullaPasso]').click(); assert.equal(await e2.locator('.spunta').nth(1).getAttribute('aria-checked'), 'false');
  await e2.locator('.spunta').first().click();
  await svolgi(p, '22,5', 'max');
  await p.getByRole('button', { name: 'Registra cardio' }).click(); await p.fill('[name=sforzo]', '8'); await p.getByRole('button', { name: 'Salva cardio' }).click(); await p.waitForSelector('text=sforzo 8 su 10');
  await termina(p); assert.match(await p.locator('#foglio').innerText(), /21\s*serie/); assert.match(await p.locator('#foglio').innerText(), /prova 25 kg \(ora 22,5\), ripartendo da 8/);
  await p.locator('#foglio [data-az=sugSi]').first().click(); await p.locator('#foglio [data-az=sugNo]').first().click();
  let d = await leggiDb(p); assert.equal(d.sedute.length, 1); assert.equal(kv(d, 'bozza'), null); assert.equal(d.cardio.length, 1); assert.equal(d.cardio[0].durata, 900);
  await p.locator('#foglio [data-az=chiudi]').first().click(); await vai(p, 'oggi'); assert.equal(await p.locator('.lettera.l-B').count(), 1); assert.doesNotMatch(await p.locator('body').innerText(), /Schiena, bicipiti|Petto e spalle/);
  await p.getByRole('button', { name: "Scegli un'altra seduta" }).click(); await p.locator('#foglio [data-tipo=A]').click(); await p.getByRole('button', { name: 'Inizia', exact: true }).click();
  const v = await p.locator('section.es').first().innerText(); assert.match(v, /Volta scorsa .*22,5 kg × 12, 12, 12, 12 · riserva 2/);
  assert.equal(await p.locator('section.es').first().locator('[data-k=kg]').first().inputValue(), '25', 'suggerimento accettato'); assert.equal(await p.locator('section.es').first().locator('[data-k=rip]').first().getAttribute('placeholder'), '8');
  await p.locator('section.es').nth(1).locator('.es-capo [data-az=apri]').first().click(); assert.equal(await p.locator('section.es').nth(1).locator('[data-k=kg]').first().inputValue(), '22,5', 'suggerimento ignorato');
  // aggiungi, togli, salta, sostituisci: nessuna modifica alla scheda
  const e3 = p.locator('section.es').first(); await e3.locator('[data-az=piuSerie]').click(); assert.equal(await e3.locator('.spunta').count(), 5); await e3.locator('[data-az=menoSerie]').click();
  await e3.locator('[data-az=menuEs]').click(); await p.locator('#foglio [data-az=sostituisci]').click(); assert.doesNotMatch(await p.locator('#foglio').innerText(), /stacc/i); await p.locator('#foglio [data-id=chest-press]').click(); assert.match(await e3.innerText(), /Chest press/);
  await p.locator('section.es').nth(1).locator('[data-az=menuEs]').click(); await p.locator('#foglio [data-az=saltaEs]').click(); assert.match(await p.locator('section.es').nth(1).innerText(), /Saltato oggi/);
  await p.locator('section.es').nth(2).locator('[data-az=menuEs]').click(); await p.locator('#foglio [data-az=dolore]').click(); assert.match(await p.locator('section.es').nth(2).innerText(), /senti un professionista/);
  d = await leggiDb(p); assert.equal(kv(d, 'scheda'), undefined, 'scheda mai riscritta');
  await a.fine();
});

prova('superserie con carichi separati ed editor che non altera lo storico', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p);
  await p.evaluate(async () => (await import('./app/js/viste/allenamento.js')).iniziaSeduta('B')); await svolgi(p, '20', 10); await termina(p);
  let d = await leggiDb(p); const s = d.sedute[0]; assert.equal(s.esercizi.length, 9); assert.equal(s.esercizi.reduce((t, v) => t + v.serie.length, 0), 27); assert.ok(s.esercizi.at(-1).serie.length === 3 && s.esercizi.at(-2).serie.length === 3);
  await p.locator('#foglio [data-az=chiudi]').first().click(); await vai(p, 'scheda'); await p.locator('[data-az=schedaTab][data-v=B]').click(); await p.locator('[data-az=editEs][data-id=lat-inversa]').click();
  await p.fill('[name=nome]', 'Lat <b>nuova</b>'); await p.fill('[name=scatto]', '1,25'); await p.locator('#foglio .primario').click(); assert.match(await p.locator('#vista').innerText(), /Lat <b>nuova<\/b>/);
  await p.locator('[data-az=sposta][data-v="1"]').first().click(); await p.locator('[data-az=editEs][data-id=pulley-basso]').click(); await p.locator('[data-az=eliminaEs]').click(); await p.locator('.messaggio button').click();
  d = await leggiDb(p); const b = kv(d, 'scheda')[1].esercizi; assert.equal(b[0].id, 'pulley-basso'); assert.equal(b[1].scatto, 1.25); assert.equal(b.length, 9); assert.deepEqual(d.sedute[0], s, 'storico invariato');
  await vai(p, 'storico/' + s.id); const sc = p.waitForEvent('download'); await p.locator('[data-az=pdfSeduta]').click(); const f = await sc; assert.match(f.suggestedFilename(), /^seduta-B-.*\.pdf$/); await f.saveAs(join(cart, 'seduta.pdf')); assert.equal(readFileSync(join(cart, 'seduta.pdf')).subarray(0, 5).toString(), '%PDF-');
  await vai(p, 'scheda'); const sc2 = p.waitForEvent('download'); await p.locator('[data-az=pdfScheda]').click(); await (await sc2).saveAs(join(cart, 'scheda.pdf'));
  // correzione dallo storico
  await vai(p, 'storico/' + s.id); await p.locator('section.es .es-capo [data-az=apri]').first().click(); await p.locator('[data-k=rip]').first().fill('9'); await p.locator('[data-az=dataSeduta]').click(); await p.fill('[name=durata]', '61'); await p.locator('#foglio .primario').click();
  d = await leggiDb(p); assert.equal(d.sedute[0].esercizi[0].serie[0].rip, 9); assert.equal(d.sedute[0].fine - d.sedute[0].inizio, 61 * 60e3);
  await a.fine();
});

for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) prova(`sedute A, B, C tutte aperte ${vp.width} × ${vp.height}: nessun testo coperto, nessun elemento attaccato`, async () => {
  const a = await ambiente(vp), p = await a.apri(), male = []; await primoAvvio(p);
  for (const tipo of ['A', 'B', 'C']) {
    await p.evaluate(async (t) => { const { S, salvaKv } = await import('./app/js/stato.js'); salvaKv('bozza', null); await (await import('./app/js/viste/allenamento.js')).iniziaSeduta(t); S.kv.bozza.esercizi.forEach((v, i) => { v.nota = i % 2 ? 'Nota di prova' : ''; v.dolore = i === 1; }); }, tipo);
    await p.waitForSelector(`h1:text("Allenamento ${tipo}")`);
    for (let b; await (b = p.locator('.es-capo button[aria-expanded=false]').first()).count(); ) await b.click();
    male.push(...(await accostamenti(p, `seduta ${tipo}`)));
    // Tutte le serie spuntate: compare anche la domanda sulla riserva.
    await svolgi(p, '20', '10'); male.push(...(await accostamenti(p, `seduta ${tipo} svolta`)));
  }
  assert.deepEqual(male, []); await a.fine();
});

prova('sfondo in movimento: contrasto in ogni posizione, fermo in allenamento', async () => {
  const a = await ambiente(), p = await a.apri(), male = []; await primoAvvio(p);
  for (const v of ['oggi', 'allenamento', 'cardio', 'progressi', 'impostazioni']) { await vai(p, v); await fermaEffetti(p);
    for (const k of [0, 0.25, 0.5, 0.75, 0.999]) { await p.evaluate((k) => { for (const x of document.getAnimations()) if (x.animationName === 'deriva') { x.pause(); x.currentTime = 70000 * k; } }, k); male.push(...(await contrasti(p, `${v} ${k}`))); } }
  assert.deepEqual(male, []);
  await p.evaluate(async () => (await import('./app/js/viste/allenamento.js')).iniziaSeduta('B')); await p.waitForSelector('h1:text("Allenamento B")');
  assert.equal(await p.evaluate(() => document.getAnimations().filter((x) => x.animationName === 'deriva').length), 0, 'sfondo fermo'); await a.fine();
});
for (const g of ['laguna', 'tramonto', 'fiamma', 'porcellana', 'magma']) prova(`grafica ${g}: contrasto in tutte le schermate, scelta conservata`, async () => {
  const a = await ambiente(), p = await a.apri(), male = []; await primoAvvio(p); await riempi(p); await p.reload(); await p.waitForSelector('h1');
  await vai(p, 'impostazioni'); const chiara = ['tramonto', 'porcellana'].includes(g); await p.locator(`[data-az=grafica][data-v=${g}]`).click(); await p.waitForTimeout(100); assert.equal(await p.locator(`[data-v=${g}]`).getAttribute('aria-pressed'), 'true'); assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).colorScheme), chiara ? 'light' : 'dark');
  // Al riavvio i colori ci sono già prima che l'app disegni.
  await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { window.subito = document.documentElement.dataset.grafica; })); await p.reload(); await p.waitForSelector('h1'); assert.equal(await p.evaluate(() => window.subito), g); assert.equal(kv(await leggiDb(p), 'grafica'), g);
  assert.equal(await p.evaluate(() => document.querySelector('meta[name=theme-color]').content), await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sfondo').trim()));
  for (const v of ['oggi', 'allenamento', 'cibo', 'progressi', 'cardio', 'storico', 'impostazioni']) { await vai(p, v); await fermaEffetti(p); for (const k of ['oggi', 'cibo'].includes(v) ? [0, 0.5, 0.999] : [0]) { await p.evaluate((k) => { for (const x of document.getAnimations()) if (x.animationName === 'deriva') { x.pause(); x.currentTime = 70000 * k; } }, k); male.push(...(await contrasti(p, `${v} ${k}`))); } }
  for (const v of ['oggi', 'cibo']) { await vai(p, v); await fermaEffetti(p); await p.evaluate(() => { document.querySelector('#aggiornamento').innerHTML = '<div class="avviso"><div><b>Aggiornamento disponibile</b><br><button class="testo-btn">Aggiorna ora</button></div></div>'; }); for (const k of [0, 0.5, 0.999]) { await p.evaluate((k) => { for (const x of document.getAnimations()) if (x.animationName === 'deriva') { x.pause(); x.currentTime = 70000 * k; } }, k); male.push(...(await contrasti(p, `${v} con avviso ${k}`))); } }
  await vai(p, 'progressi'); for (const s of ['cibo', 'forza', 'cardio']) { await p.locator(`[data-az=sezione][data-v=${s}]`).click(); await fermaEffetti(p); male.push(...(await contrasti(p, s))); }
  for (const t of ['A', 'B', 'C']) { await inizia(p, t); await p.locator('.spunta').first().click(); await fermaEffetti(p); male.push(...(await contrasti(p, 'seduta ' + t))); }
  await p.locator('.mini').first().click(); await fermaEffetti(p); male.push(...(await contrasti(p, 'foglio'))); await p.keyboard.press('Escape'); await p.locator('[data-az=menuSeduta]').click(); await p.locator('[data-az=scartaSeduta]').click(); await fermaEffetti(p); male.push(...(await contrasti(p, 'conferma')));
  assert.deepEqual([...new Set(male)], []); await a.fine();
});
prova('lettera della seduta: lo sfondo resta fermo con quello dell\'app mentre la scheda scorre', async () => {
  const a = await ambiente(), p = await a.apri(); await p.setViewportSize({ width: 375, height: 667 }); await primoAvvio(p); await p.waitForTimeout(700);
  const mis = () => p.evaluate(() => { const an = (s) => document.querySelector(s).getAnimations()[0]; for (const s of ['.fondo i', '.lettera i']) an(s).pause(); const q = (s) => document.querySelector(s).getBoundingClientRect().top; return { y: scrollY, lettera: q('.lettera'), dentro: q('.lettera i'), sfasamento: Math.abs(an('.fondo i').currentTime - an('.lettera i').currentTime) }; });
  const prima = await mis(); await p.evaluate(() => scrollTo(0, 120)); await p.waitForTimeout(200); const dopo = await mis();
  assert.ok(Math.abs(prima.lettera - dopo.lettera - dopo.y) < 1 && dopo.y > 50, `la lettera scorre: ${JSON.stringify([prima, dopo])}`); assert.ok(Math.abs(prima.dentro - dopo.dentro) < 1, 'il suo sfondo no'); assert.ok(prima.sfasamento < 500, `a tempo con lo sfondo: ${prima.sfasamento}`);
  // Una grafica tolta (Onda) torna all'originale senza errori.
  await p.evaluate(async () => { localStorage.setItem('gymtracker_grafica', 'onda'); await (await import('./app/js/stato.js')).salvaKv('grafica', 'onda'); }); await p.reload(); await p.waitForSelector('h1');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.grafica || 'elettrica'), 'elettrica'); await vai(p, 'impostazioni'); assert.equal(await p.locator('[data-v=elettrica]').getAttribute('aria-pressed'), 'true'); await a.fine();
});
prova('animazioni: solo al cambio di schermata, non bloccano i tocchi, ferme con Riduci movimento', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p);
  await p.evaluate(async () => (await import('./app/js/viste/allenamento.js')).iniziaSeduta('A')); await p.waitForSelector('text=Termina allenamento');
  const entra = () => p.evaluate(() => document.getAnimations().filter((x) => x.animationName === 'entra').length); assert.ok(await entra() > 0, 'ingresso al cambio schermata');
  const e = p.locator('section.es').first(); await e.locator('[data-k=kg]').first().fill('20'); await e.locator('[data-k=kg]').first().blur();
  for (let i = 0; i < 4; i++) await e.locator('.spunta').nth(i).click();
  assert.equal(await entra(), 0, 'nessun ingresso sui ridisegni'); assert.equal(await p.locator('.scoppio').count(), 1, 'scoppio a fine esercizio');
  const lontano = await p.evaluate(() => { const c = (x) => { const q = x.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [a, b] = [c(document.querySelector('.scoppio .onda')), c(document.querySelectorAll('section.es .spunta')[3])]; return Math.hypot(a[0] - b[0], a[1] - b[1]); });
  assert.ok(lontano < 12, `lo scoppio parte dal pulsante (distanza ${lontano})`);
  await e.locator('[data-az=riserva][data-v="2"]').click({ timeout: 1000 }); await p.waitForSelector('.scoppio', { state: 'detached' });
  await p.emulateMedia({ reducedMotion: 'reduce' }); await vai(p, 'oggi'); assert.equal(await p.locator('[data-fine]').count(), 0); await vai(p, 'seduta');
  await svolgi(p, '20', '10', '2', 1); await p.getByRole('button', { name: 'Termina allenamento' }).click(); await p.waitForSelector('text=Seduta salvata');
  assert.equal(await p.locator('.scoppio').count(), 0); assert.equal(await p.evaluate(() => document.getAnimations().length), 0, 'tutto fermo'); await a.fine();
});
prova('Oggi: icone dei gruppi della seduta, allineate, e dissolvenza solo a pagina scorsa', async () => {
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const a = await ambiente(vp), p = await a.apri(); await primoAvvio(p);
    const attesi = { A: 'petto,spalle,addome', B: 'schiena,spalle,bicipiti,avambracci', C: 'quadricipiti,femorali,polpacci,petto,tricipiti' };
    // Il riquadro della lettera ha circa 23 px vuoti sopra il disegno: a -15 restano almeno 8 px visibili.
    for (const t of 'ABC') {
      await p.locator('[data-az=scegliSeduta]').click(); await p.locator(`[data-az=scelta][data-tipo=${t}]`).click(); await fermaEffetti(p);
      const r = await p.evaluate(() => { const q = (e) => e.getBoundingClientRect(), i = [...document.querySelectorAll('.muscoli span')], b = q(document.querySelector('.eroe .primario')), l = q(document.querySelector('.lettera')); return { gruppi: i.map((e) => e.dataset.gruppo).join(), sopra: new Set(i.map((e) => Math.round(q(e).top))).size, lati: new Set(i.map((e) => Math.round(q(e).width))).size, quadre: i.every((e) => Math.abs(q(e).width - q(e).height) < 1), sinistra: Math.abs(q(i[0]).left - b.left), destra: b.right - q(i.at(-1)).right, lettera: l.top - q(i[0]).bottom, testo: document.querySelector('.eroe').innerText }; });
      assert.equal(r.gruppi, attesi[t]); assert.deepEqual([r.sopra, r.lati, r.quadre], [1, 1, true], 'icone in fila e uguali'); assert.ok(r.sinistra < 1 && r.destra > -1, 'allineate al pulsante'); assert.ok(r.lettera >= -15, `${t}: lettera sotto le icone (${r.lettera})`); assert.doesNotMatch(r.testo, /correre/);
    }
    const sfuma = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sfuma').trim());
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(100); assert.equal(await sfuma(), '0px'); await vai(p, 'progressi'); await p.evaluate(() => scrollTo(0, 200)); await p.waitForTimeout(100); assert.equal(await sfuma(), '48px'); await vai(p, 'cibo'); await p.waitForTimeout(100); assert.equal(await sfuma(), '0px', 'nulla di velato in cima'); await a.fine();
  }
});
prova('Oggi: promemoria delle misure solo quando servono, la X lo nasconde per oggi', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); const r = p.locator('.promemoria');
  assert.match(await r.innerText(), /Da misurare oggi\s+Circonferenze$/, 'peso e girovita già inseriti al primo avvio');
  await r.locator('[data-az=promemoriaVia]').click(); assert.equal(await r.count(), 0); await p.reload(); await p.waitForSelector('text=Prossima seduta'); assert.equal(await r.count(), 0, 'resta nascosto per oggi');
  await p.evaluate(async () => { const { S, salvaKv } = await import('./app/js/stato.js'), U = await import('./app/js/util.js'); await salvaKv('promemoria', U.piuGiorni(U.giorno(), -1)); (await import('./app/js/ui.js')).disegna(); });
  await r.locator('[data-az=misure]').click(); await p.fill('[name=torace]', '100'); await p.locator('#foglio .primario').click(); assert.equal(await r.count(), 0, 'sparisce dopo la misura');
  await a.fine();
});
prova('testata: nessuna linea tra titolo e contenuti', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p);
  for (const v of ['oggi', 'allenamento', 'cibo', 'progressi', 'impostazioni']) { await vai(p, v); await fermaEffetti(p);
    // Luminosità media di ogni riga ai lati delle schede: il salto tra righe vicine non deve vedersi.
    await p.evaluate(() => { document.querySelector('#vista').style.visibility = 'hidden'; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }); const png = (await p.screenshot()).toString('base64'); await p.evaluate(() => { document.querySelector('#vista').style.visibility = ''; });
    const salto = await p.evaluate(async (png) => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const g = k.getContext('2d'); g.drawImage(im, 0, 0); const righe = []; for (let y = 56; y < 110; y++) { const d = g.getImageData(0, y, im.width, 1).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; righe.push(s / (d.length / 4) / 3); }
      let m = 0; for (let i = 3; i + 3 <= righe.length; i++) { const q = (a) => (righe[a] + righe[a + 1] + righe[a + 2]) / 3; m = Math.max(m, Math.abs(q(i) - q(i - 3))); } return m; }, png);
    assert.ok(salto < 4, `${v}: salto di luminosità ${salto.toFixed(1)}`); }
  await a.fine();
});
prova('due campi attivati nello stesso istante: il cursore resta sul secondo', async () => {
  const a = await ambiente(), p = await a.apri(); await p.waitForSelector('[name=eta]');
  const n = await p.evaluate(async () => { let n = 0; document.addEventListener('focusin', () => n++); document.querySelector('[name=eta]').focus(); document.querySelector('[name=altezza]').focus(); await new Promise((r) => setTimeout(r, 300)); return [n, document.activeElement.name]; });
  assert.deepEqual(n, [2, 'altezza']); await a.fine();
});
prova('backup: esporta, cancella, importa; un file errato non modifica nulla', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await riempi(p); await p.reload(); await p.waitForSelector('h1'); await vai(p, 'impostazioni');
  const sc = p.waitForEvent('download'); await p.locator('[data-az=esporta]').click(); const file = join(cart, 'backup.json'); await (await sc).saveAs(file); await p.waitForSelector('text=Ultimo backup');
  const prima = await leggiDb(p); assert.ok(prima.sedute.length > 5 && prima.diario.length > 5);
  const scegli = async (percorso) => { const fc = p.waitForEvent('filechooser'); await p.locator('[data-az=importa]').click(); await (await fc).setFiles(percorso); await p.waitForSelector('#foglio[open]'); };
  for (const [n, t] of [['rotto.json', '{"app":"gym-tracker"'], ['altro.json', '{"a":1}'], ['tronco.json', readFileSync(file, 'utf8').slice(0, -200)], ['dato.json', readFileSync(file, 'utf8').replace(/"inizio":\d+/, '"inizio":"ieri"')]]) { const f = join(cart, n); writeFileSync(f, t); await scegli(f); assert.match(await p.locator('#foglio').innerText(), /non sono stati modificati/); await p.locator('#foglio .primario').click(); assert.deepEqual(await leggiDb(p), prima, n); }
  // cancella tutto, come dopo aver rimosso l'app
  await p.evaluate(async () => { const { apri, ARCHIVI } = await import('./app/js/db.js'); const d = await apri(); await d.sostituisciTutto(Object.fromEntries(Object.keys(ARCHIVI).map((n) => [n, []]))); d.db.close(); });
  assert.equal((await leggiDb(p)).sedute.length, 0); await p.goto(a.srv.url); await p.reload(); await p.waitForSelector('text=Benvenuto');
  await scegli(file); assert.match(await p.locator('#foglio').innerText(), new RegExp(`Sedute\\s+${prima.sedute.length}`)); await p.locator('[data-az=importaOra]').click();
  const pulsanti = () => p.evaluate(() => [...document.querySelectorAll('#conferma button')].map((e) => { const z = document.createRange(); z.selectNodeContents(e.lastChild); return [z.getClientRects().length, e.getBoundingClientRect().right <= document.querySelector('#conferma').getBoundingClientRect().right - 20]; }));
  for (const w of [390, 375, 320]) { await p.setViewportSize({ width: w, height: 667 }); assert.deepEqual(await pulsanti(), [[1, true], [1, true]], `testo dei pulsanti su una riga a ${w}`); }
  await p.setViewportSize({ width: 390, height: 844 }); await fermaEffetti(p); await p.screenshot({ path: join(cart, 'sostituisci.png') }); await p.locator('#conferma button[value=no]').click(); assert.equal((await leggiDb(p)).sedute.length, 0, 'annullare non importa');
  await p.locator('[data-az=importaOra]').click(); await p.locator('#conferma button[value=si]').click(); await p.waitForSelector('text=Backup importato');
  assert.deepEqual(await leggiDb(p), prima); await p.reload(); await p.waitForSelector('h1'); assert.deepEqual(await leggiDb(p), prima);
  await a.fine();
});

prova('importazione TCX, CSV, GPX e doppione', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await vai(p, 'cardio');
  for (const [n, t] of [['p.tcx', TCX], ['a.gpx', GPX], ['p.csv', CSV], ['x.tcx', '<TrainingCenterDatabase><rotto'], ['y.txt', 'ciao']]) writeFileSync(join(cart, n), t);
  const importa = async (...n) => { const fc = p.waitForEvent('filechooser'); await p.locator('[data-az=cardioImporta]').click(); await (await fc).setFiles(n.map((x) => join(cart, x))); await p.waitForSelector('#foglio[open]'); return p.locator('#foglio').innerText(); };
  let t = await importa('a.gpx'); assert.match(t, /adidas Running/); assert.match(t, /28 min/); assert.match(t, /144 e 158 bpm/); assert.equal((await leggiDb(p)).cardio.length, 0, 'anteprima senza salvare'); await p.locator('[data-az=importaCardio]').click();
  let c = (await leggiDb(p)).cardio; assert.equal(c.length, 1); assert.ok(Math.abs(c[0].distanza - 4982) < 10, c[0].distanza); assert.equal(c[0].inizio, Date.UTC(2026, 4, 10, 6, 2));
  t = await importa('p.tcx'); assert.match(t, /Possibile doppione/); assert.equal(await p.locator('[data-az=scelta1][data-v=sostituisci]').getAttribute('aria-pressed'), 'true', 'Polar preferito'); await p.locator('[data-az=importaCardio]').click();
  c = (await leggiDb(p)).cardio; assert.equal(c.length, 1); assert.deepEqual([c[0].fonte, c[0].durata, c[0].distanza, c[0].fcMedia, c[0].fcMax, c[0].kcal], ['polar', 1800, 5101, 145, 168, 300]);
  await importa('a.gpx'); assert.equal(await p.locator('[data-az=scelta1][data-v=salta]').getAttribute('aria-pressed'), 'true', 'adidas non sostituisce Polar'); await p.locator('[data-az=importaCardio]').click(); assert.equal((await leggiDb(p)).cardio.length, 1);
  await importa('p.csv'); await p.locator('[data-az=importaCardio]').click(); c = (await leggiDb(p)).cardio.find((x) => x.durata === 1530); assert.deepEqual([c.giorno, c.distanza, c.fcMedia, c.fcMax, c.kcal, c.tipo], ['2026-05-12', 4125, 145, 171, 280, 'corsa']); assert.equal(new Date(c.inizio).toISOString(), '2026-05-12T16:30:00.000Z'); assert.ok(!JSON.stringify(c).includes('111'), 'peso e altezza ignorati');
  t = await importa('x.tcx', 'y.txt'); assert.match(t, /danneggiato/); assert.match(t, /Formato non riconosciuto/); await p.locator('#foglio .primario').click(); assert.equal((await leggiDb(p)).cardio.length, 2);
  await a.fine();
});

const leggiFoto = (p) => p.evaluate(async () => { const { apri } = await import('./app/js/db.js'); const d = await apri(), l = await d.leggiFoto(); d.db.close(); return Promise.all(l.map(async (f) => { const i = await createImageBitmap(new Blob([f.dati], { type: f.tipo })); return { id: f.id, tipo: f.tipo, w: i.width, h: i.height, peso: f.dati.byteLength }; })); });
/** Immagine inventata, creata nel browser. */
const immagine = async (p, nome, w, h, colore) => { const b = await p.evaluate(([w, h, c]) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w * 0.3, h * 0.3, w * 0.4, h * 0.4); return k.toDataURL('image/png').split(',')[1]; }, [w, h, colore]); const f = join(cart, nome); writeFileSync(f, Buffer.from(b, 'base64')); return f; };
const scegliFoto = async (p, f) => { const fc = p.waitForEvent('filechooser'); await p.locator('#foglio [data-az=fotoScegli]').click(); await (await fc).setFiles(f); };
const inizia = async (p, t) => { await p.evaluate(async (t) => { const { salvaKv } = await import('./app/js/stato.js'); await salvaKv('bozza', null); await (await import('./app/js/viste/allenamento.js')).iniziaSeduta(t); }, t); await p.waitForSelector(`h1:text("Allenamento ${t}")`); };
/** Miniature senza immagine caricata, troppo piccole o fuori dallo schermo. */
const miniatureErrate = (p) => p.evaluate(async () => { const l = []; for (const b of document.querySelectorAll('.mini')) { const q = b.getBoundingClientRect(), i = b.querySelector('img'); if (i) await i.decode().catch(() => {}); if (!i?.naturalWidth || !i.alt || q.width < 44 || q.height < 44 || q.left < 0 || q.right > innerWidth) l.push(b.getAttribute('aria-label')); } return l; });

prova('immagini: miniature in seduta e anteprima, foglio, posizione conservata alla chiusura', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); let tot = 0;
  for (const t of ['A', 'B', 'C']) { await inizia(p, t); assert.deepEqual(await miniatureErrate(p), []); tot += await p.locator('.mini img').count(); }
  assert.equal(tot, 25); assert.equal(await p.locator('svg:has(#m)').count(), 0, 'disegni non incorporati');
  // Il nome apre e chiude; la miniatura no.
  await p.setViewportSize({ width: 375, height: 667 }); const r = p.locator('section.es').nth(3), nome = r.locator('[data-az=apri]'), aperti = () => p.evaluate(() => [...document.querySelectorAll('[data-az=apri]')].map((b) => b.getAttribute('aria-expanded')).join());
  const prima = await nome.getAttribute('aria-expanded'); await nome.click(); assert.notEqual(await nome.getAttribute('aria-expanded'), prima); await r.locator('[data-k=kg]').first().fill('12,5');
  await r.locator('.mini').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, 137)); await p.evaluate(() => { const q = document.querySelectorAll('section.es')[3].getBoundingClientRect(); scrollBy(0, q.top - 200); });
  const y = await p.evaluate(() => scrollY), st = await aperti(); assert.ok(y > 100);
  for (const chiudi of [() => p.locator('#foglio header [data-az=chiudi]').click(), () => p.keyboard.press('Escape'), () => p.mouse.click(180, 8)]) {
    await r.locator('.mini').click(); await p.waitForSelector('#foglio[open]'); const testo = await p.locator('#foglio').innerText(); assert.match(testo, /Affondi frontali con manubri/); assert.match(testo, /2 × 10-12/); assert.match(testo, /Busto stabile/);
    assert.match(await p.locator('#foglio .figura img').getAttribute('alt'), /Affondi con manubri/); assert.ok(await p.locator('#foglio .figura img').evaluate(async (i) => { await i.decode(); return i.naturalWidth && i.getBoundingClientRect().width > 300; }));
    await chiudi(); await p.waitForFunction(() => !document.querySelector('#foglio').open); await p.waitForTimeout(80); assert.equal(await p.evaluate(() => scrollY), y); assert.equal(await aperti(), st);
  }
  assert.equal(await r.locator('[data-k=kg]').first().inputValue(), '12,5');
  // Sostituzioni: disegno condiviso ed esercizio senza disegno.
  const sost = async (f) => { await r.locator('[data-az=menuEs]').click(); await p.locator('[data-az=sostituisci]').click(); await f(); await p.waitForFunction(() => !document.querySelector('#foglio').open); };
  await sost(async () => { await p.locator('[data-az=sostituisciCon][data-id=leg-press]').click(); }); assert.equal(await r.locator('.mini.senza svg').count(), 1); await r.locator('.mini').click(); await p.waitForSelector('text=Nessuna immagine per questo esercizio'); await p.locator('#foglio header [data-az=chiudi]').click();
  assert.equal(await p.evaluate(async () => { const d = document.createElement('div'); d.innerHTML = (await import('./app/js/viste/esercizio.js')).miniatura('push-down-corda', 'Prova', {}); return d.querySelector('img').getAttribute('src'); }), 'app/esercizi/push-down.webp');
  // Anteprima: dal disegno si torna all'elenco, nello stesso punto.
  await vai(p, 'allenamento'); await p.locator('[data-az=anteprima]').nth(1).click(); assert.equal(await p.locator('#foglio .mini img').count(), 9); assert.deepEqual(await miniatureErrate(p), []);
  await p.locator('#foglio .mini').last().scrollIntoViewIfNeeded(); const yf = await p.evaluate(() => document.querySelector('.foglio-corpo').scrollTop); assert.ok(yf > 0); await p.locator('#foglio .mini').last().click(); await p.waitForSelector('#foglio h2:text("Curl dei polsi")'); await p.locator('[data-az=foglioIndietro]').click();
  await p.waitForSelector('#foglio h2:text("Allenamento B")'); assert.equal(await p.evaluate(() => document.querySelector('.foglio-corpo').scrollTop), yf); await a.fine();
});
prova('foto personale: aggiunta, ridotta, sostituita, eliminata, ripristinata', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await inizia(p, 'A'); const m = p.locator('.mini').nth(2), img = p.locator('#foglio .figura img');
  await m.click(); const y = await p.evaluate(() => scrollY);
  const no = join(cart, 'falsa.png'); writeFileSync(no, 'non è una foto'); await scegliFoto(p, no); await p.waitForSelector('text=non si può leggere'); assert.deepEqual(await leggiFoto(p), []);
  await scegliFoto(p, await immagine(p, 'grande.png', 3000, 1500, '#b33')); await p.waitForSelector('text=Foto salvata'); assert.equal(await p.evaluate(() => scrollY), y, 'posizione con la nuova foto'); let f = await leggiFoto(p); assert.deepEqual(f.map((x) => [x.id, x.tipo, x.w, x.h]), [['peck-deck', 'image/jpeg', 1000, 500]]); assert.match(await img.getAttribute('src'), /^blob:/); assert.match(await m.locator('img').getAttribute('src'), /^blob:/);
  await scegliFoto(p, await immagine(p, 'alta.png', 600, 1600, '#36b')); await p.waitForFunction(() => { const i = document.querySelector('#foglio .figura img'); return i.naturalHeight === 1000; }); f = await leggiFoto(p); assert.deepEqual([f.length, f[0].w, f[0].h], [1, 375, 1000]);
  assert.ok(!(await p.evaluate(() => JSON.stringify({ ...localStorage }))).includes('peck-deck')); await p.reload(); await p.waitForSelector('h1:text("Allenamento A")'); assert.match(await m.locator('img').getAttribute('src'), /^blob:/); assert.deepEqual(await miniatureErrate(p), []);
  await m.click(); const y2 = await p.evaluate(() => scrollY); await p.locator('[data-az=fotoElimina]').click(); await p.waitForSelector('text=Foto eliminata'); assert.deepEqual(await leggiFoto(p), []); assert.match(await img.getAttribute('src'), /peck-deck\.webp/);
  await p.locator('.messaggio button').click(); await p.waitForFunction(() => document.querySelector('#foglio .figura img').src.startsWith('blob:')); assert.equal((await leggiFoto(p)).length, 1); await p.locator('[data-az=fotoElimina]').click(); await p.waitForFunction(() => !document.querySelector('#foglio .figura img').src.startsWith('blob:'));
  await p.locator('#foglio header [data-az=chiudi]').click(); await p.waitForTimeout(80); assert.equal(await p.evaluate(() => scrollY), y2); assert.match(await m.locator('img').getAttribute('src'), /peck-deck\.webp/); await a.fine();
});
prova('migrazione: i dati della versione precedente restano tutti', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await riempi(p); await p.reload(); await p.waitForSelector('h1'); const dati = await leggiDb(p); assert.ok(dati.sedute.length > 5);
  // Stesso indirizzo, senza l'app: si ricrea il database com'era alla versione 1.
  await p.goto(a.srv.url + 'app/esercizi/hammer.webp'); const v = await p.evaluate(async (dati) => {
    await new Promise((ok, no) => { const r = indexedDB.deleteDatabase('gymtracker'); r.onsuccess = ok; r.onerror = no; });
    const { apri, MIGRAZIONI } = await import('/Gym-Tracker/app/js/db.js'), d = await apri('gymtracker', MIGRAZIONI.slice(0, 1)); await d.scrivi(Object.entries(dati).flatMap(([n, l]) => l.map((x) => ['put', n, x]))); const r = [d.db.version, d.db.objectStoreNames.contains('foto')]; d.db.close(); return r;
  }, dati); assert.deepEqual(v, [1, false]);
  await p.goto(a.srv.url); await p.waitForSelector('text=Prossima seduta'); assert.deepEqual(await leggiDb(p), dati); assert.deepEqual(await leggiFoto(p), []);
  assert.equal(await p.evaluate(async () => { const d = await (await import('./app/js/db.js')).apri(), v = d.db.version; d.db.close(); return v; }), 2); await a.fine();
});
prova('backup con e senza foto', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await riempi(p); await p.reload(); await p.waitForSelector('h1');
  const aggiungi = async (n, c) => { await vai(p, 'allenamento'); await p.locator('[data-az=anteprima]').first().click(); await p.locator('#foglio .mini').nth(n).click(); await scegliFoto(p, await immagine(p, `f${n}.png`, 1200, 900, c)); await p.waitForSelector('text=Foto salvata'); await p.locator('#foglio header [data-az=chiudi]').click(); };
  const esporta = async (nome, con) => { await vai(p, 'impostazioni'); assert.equal(await p.locator('#conFoto').isChecked(), false, 'escluse in partenza'); if (con) await p.locator('#conFoto').check(); const sc = p.waitForEvent('download'); await p.locator('[data-az=esporta]').click(); const f = join(cart, nome); await (await sc).saveAs(f); await p.waitForSelector('.messaggio:has-text("Backup creato")'); return f; };
  const importa = async (f) => { await vai(p, 'impostazioni'); const fc = p.waitForEvent('filechooser'); await p.locator('[data-az=importa]').click(); await (await fc).setFiles(f); await p.waitForSelector('[data-az=importaOra]'); const t = await p.locator('#foglio').innerText(); await p.locator('[data-az=importaOra]').click(); await p.locator('#conferma button[value=si]').click(); await p.waitForSelector('text=Backup importato'); return t; };
  await vai(p, 'impostazioni'); assert.equal(await p.locator('#conFoto').count(), 0); await aggiungi(0, '#b33'); const senza = await esporta('senza.json', false), con = await esporta('con.json', true);
  assert.ok(!('foto' in JSON.parse(readFileSync(senza, 'utf8')))); assert.deepEqual(JSON.parse(readFileSync(con, 'utf8')).foto.map((f) => f.id), ['panca-inclinata']); const una = await leggiFoto(p), dati = JSON.parse(readFileSync(con, 'utf8')).dati;
  await aggiungi(1, '#3b6'); assert.match(await importa(senza), /Le tue foto degli esercizi restano/); assert.equal((await leggiFoto(p)).length, 2, 'senza foto non cancella');
  await p.evaluate(async () => { const { foto, eliminaFoto } = await import('./app/js/stato.js'); for (const k of [...foto.keys()]) await eliminaFoto(k); }); await aggiungi(2, '#36b'); assert.match(await importa(con), /Foto degli esercizi\s+1/); const dopo = await leggiFoto(p); assert.deepEqual(dopo.map((f) => f.id).sort(), ['panca-inclinata', 'peck-deck']); assert.deepEqual(dopo.find((f) => f.id === 'panca-inclinata'), una[0]); assert.deepEqual(await leggiDb(p), dati);
  await vai(p, 'allenamento'); await p.locator('[data-az=anteprima]').first().click(); assert.match(await p.locator('#foglio .mini img').first().getAttribute('src'), /^blob:/); await a.fine();
});

prova('senza rete: si apre e registra una seduta; widget e vecchio tracker non intercettati', async () => {
  const a = await ambiente(); let p = await a.apri(); await primoAvvio(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller || caches.keys().then((k) => k.length));
  await p.reload(); await p.waitForSelector('text=Prossima seduta'); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  const chiavi = await p.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname)))).flat()); assert.ok(chiavi.length > 30 && chiavi.every((k) => !/widget|v6/.test(k)));
  a.srv.stato.richieste.length = 0; await p.evaluate(() => Promise.all(['gym-tracker-v6.html', 'widget/', 'app/js/app.js'].map((u) => fetch(u)))); const r = a.srv.stato.richieste; assert.ok(r.some((x) => x.endsWith('v6.html')) && r.some((x) => x.endsWith('widget/')) && !r.some((x) => x.endsWith('app.js')), String(r));
  await p.close(); a.srv.chiudi();
  // Il server è spento. WebKit di Playwright non apre pagine in modalità offline, quindi lì si attiva subito dopo l'apertura.
  if (motore !== 'webkit') await a.ctx.setOffline(true);
  p = await a.apri(); await p.waitForSelector('text=Prossima seduta'); await p.getByRole('button', { name: 'Inizia', exact: true }).click(); assert.deepEqual(await miniatureErrate(p), [], 'disegni senza rete'); assert.equal(await p.evaluate(async () => { const { conDisegno, disegno } = await import('./app/js/disegni.js'); let n = 0; for (const x of conDisegno) { const i = new Image(); i.src = disegno(x).file + '?'; await i.decode(); n += i.naturalWidth === 900; } return n; }), 28);
  // Il WebKit di prova, in modalità offline, blocca anche le immagini servite dal service worker: fin qui bastava il server spento.
  await a.ctx.setOffline(true);
  await svolgi(p, '30', 10); await termina(p); assert.equal((await leggiDb(p)).sedute.length, 1);
  await p.locator('#foglio [data-az=chiudi]').first().click(); await vai(p, 'cibo'); await p.locator('[data-az=aggiungi]').first().click(); await p.fill('[name=q]', 'biscotti xyz'); await p.locator('#risultati [data-az=cercaOnline]').click(); await p.waitForSelector('text=non è raggiungibile'); await p.waitForSelector('text=Inserisci a mano');
  await a.fine();
});

prova('aggiornamento: avviso, mai durante un allenamento', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.getByRole('button', { name: 'Inizia', exact: true }).click(); await p.waitForSelector('text=Termina allenamento');
  a.srv.stato.sostituzioni['sw.js'] = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8').replace(/VERSIONE = '[^']+'/, "VERSIONE = 'prova'"); await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await p.waitForSelector('text=Aggiornamento disponibile'); assert.match(await p.locator('#aggiornamento').innerText(), /al termine/); assert.equal(await p.locator('[data-az=installa]').count(), 0);
  await p.locator('[data-az=menuSeduta]').click(); await p.locator('[data-az=scartaSeduta]').click(); await p.locator('#conferma button[value=si]').click(); const n = p.waitForEvent('load'); await p.locator('[data-az=installa]').click(); await n; await p.waitForSelector('h1');
  assert.deepEqual(await p.evaluate(() => caches.keys()), ['gym-tracker-app-prova']); await a.fine();
});

prova('cibo: tre modi, condimenti, preferiti, pasti, copia, codice a barre e valori mancanti', async () => {
  // In WebKit le richieste che passano dal service worker non si possono simulare: qui resta spento.
  const a = await ambiente(undefined, { serviceWorkers: 'block' }), p = await a.apri(); await primoAvvio(p); await vai(p, 'cibo');
  const cerca = async (t, id) => { await p.locator('[data-az=aggiungi][data-pasto=pranzo]').click(); await p.fill('[name=q]', t); await p.locator(`#risultati [data-az=scegliCibo][data-id="${id}"]`).click(); };
  await p.locator('[data-az=aggiungi][data-pasto=pranzo]').click(); await p.fill('[name=q]', 'pasta'); const t = await p.locator('#risultati').innerText(); assert.match(t, /cotto/); assert.match(t, /crudo/); await p.fill('[name=q]', 'tonno'); assert.match(await p.locator('#risultati').innerText(), /Nessun alimento comune/); await p.locator('#foglio [data-az=chiudi]').first().click();
  await cerca('pasta', 'pasta-crudo'); await p.locator('[data-az=salvaQta]').click(); assert.match(await p.locator('#errore').innerText(), /olio o condimenti/); await p.locator('[data-az=olio][data-v="10"]').click(); await p.locator('[data-az=salvaQta]').click();
  await cerca('mela', 'mela'); await p.locator('[data-az=modoQta][data-v=unita]').click(); await p.locator('[data-campo=quante]').fill('1,5'); await p.locator('[data-az=salvaQta]').click();
  await cerca('mela', 'mela'); await p.locator('[data-az=modoQta][data-v=grammi]').click(); await p.locator('[data-campo=grammi]').fill('123,5'); await p.locator('[data-az=salvaQta]').click();
  await p.locator('[data-az=aggiungi][data-pasto=cena]').click(); await p.locator('[data-az=rapido]').click(); await p.fill('[name=kcal]', '350'); await p.fill('[name=p]', '20,5'); await p.locator('#foglio .primario').click();
  let d = (await leggiDb(p)).diario; assert.equal(d.length, 5); const olio = d.find((v) => v.condimento); assert.equal(olio.grammi, 10); assert.ok(d.some((v) => v.grammi === 123.5 && v.pesato)); assert.ok(d.some((v) => v.modo === 'unita' && !v.pesato && v.quante === 1.5)); assert.match(await p.locator('#vista').innerText(), /stimato/); assert.match(await p.locator('#vista').innerText(), /pesato/);
  await p.locator('[data-az=menuPasto][data-pasto=pranzo]').click(); await p.fill('[name=nome]', 'Solito <i>'); await p.locator('#foglio .primario').click(); await p.locator('[data-az=ciboGiorno][data-v="1"]').click(); await p.locator('[data-az=copiaIeri]').click(); assert.equal((await leggiDb(p)).diario.length, 10);
  await p.locator('[data-az=aggiungi][data-pasto=colazione]').click(); await p.locator('[data-az=ciboTab][data-v=pasti]').click(); await p.locator('[data-az=usaPasto]').click(); assert.equal((await leggiDb(p)).diario.length, 14); await p.locator('.messaggio button').click(); assert.equal((await leggiDb(p)).diario.length, 10);
  await p.locator('[data-az=aggiungi][data-pasto=colazione]').click(); await p.locator('[data-az=ciboTab][data-v=recenti]').click(); await p.locator('#risultati [data-az=preferito]').first().click(); assert.equal(kv(await leggiDb(p), 'preferiti').length, 1); await p.locator('#foglio [data-az=chiudi]').first().click();
  // Open Food Facts simulato
  const chiamate = []; await a.ctx.unroute(OFF); await a.ctx.route(OFF, (r) => { const u = r.request().url(); chiamate.push(u); const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
    if (u.includes('/product/8000000000001')) return json({ product: { code: '8000000000001', product_name: '<img src=x onerror=alert(1)>', brands: 'Prova', nutriments: { 'energy-kcal_100g': 250, proteins_100g: 8 } } }); if (u.includes('/product/')) return json({ status: 'failure' }, 404); return json({ products: [{ code: '8000000000002', product_name: 'Yogurt prova', nutriments: { 'energy-kcal_100g': 60, proteins_100g: 4, carbohydrates_100g: 5, fat_100g: 2 } }, { code: '8', product_name: 'Tonno in scatola', nutriments: {} }] }); });
  const codice = async (c) => { await p.locator('[data-az=aggiungi][data-pasto=cena]').click(); await p.locator('[data-az=scansiona]').click(); await p.fill('[name=codice]', c); await p.getByRole('button', { name: 'Cerca il codice' }).click(); };
  await codice('8000000000001'); await p.waitForSelector('text=non indica: carboidrati, grassi'); assert.equal(await p.locator('#foglio img').count(), 0); await p.locator('#foglio [data-az=chiudi]').first().click();
  await codice('8000000000009'); await p.waitForSelector('text=Prodotto non trovato'); await p.locator('[data-az=nuovoCibo]').click(); await p.fill('[name=nome]', 'Fatto a mano'); await p.fill('[name=kcal]', '99,5'); await p.locator('#foglio .primario').click(); await p.locator('[data-az=salvaQta]').click(); d = await leggiDb(p); assert.ok(d.alimenti.some((x) => x.codice === '8000000000009' && x.kcal === 99.5));
  const n = chiamate.length; await p.locator('[data-az=aggiungi][data-pasto=cena]').click(); await p.locator('[name=q]').pressSequentially('yogurt pro'); await p.waitForTimeout(300); assert.equal(chiamate.length, n, 'nessuna ricerca a ogni lettera'); await p.locator('#risultati [data-az=cercaOnline]').click(); await p.waitForSelector('text=Yogurt prova'); assert.equal(chiamate.length, n + 1); assert.doesNotMatch(await p.locator('#risultati').innerText(), /Tonno/);
  await a.fine();
});

/** Settimane di dati inventati, scritte direttamente nel database. */
async function riempi(p) {
  await p.evaluate(async () => {
    const [{ S, salva, salvaKv }, U, { ALIMENTI }, N] = await Promise.all(['stato', 'util', 'alimenti', 'nutrizione'].map((m) => import(`./app/js/${m}.js`))), g = U.giorno(), sed = [], car = [], dia = [], mis = [];
    for (let i = 14; i >= 1; i--) { const gg = U.piuGiorni(g, -i * 2 - 1), s = S.kv.scheda[(14 - i) % 3], t = U.daGiorno(gg).getTime() + 6 * 36e5; sed.push({ id: 's' + i, tipo: s.id, nome: s.nome, giorno: gg, inizio: t, fine: t + 68 * 6e4, leggera: false, note: '', riscaldamento: true, cardio: null, esercizi: s.esercizi.map((e, j) => ({ uid: `u${i}-${j}`, id: e.id, nome: e.nome, gruppo: e.gruppo, carico: e.carico, min: e.min, max: e.max, previste: e.serie, scatto: e.scatto, notaTecnica: e.nota, perGamba: !!e.perGamba, secondi: e.secondi || null, superserie: e.superserie || null, alternativa: null, obiettivo: null, riserva: 2, nota: '', saltato: false, dolore: false, serie: Array.from({ length: e.serie }, () => ({ kg: e.carico ? 20 + (14 - i) * 1.25 : null, rip: i < 4 ? e.max : e.min + 1, sec: e.secondi ? 40 : null, fatta: true })) })) }); }
    for (let i = 0; i < 8; i++) { const gg = U.piuGiorni(g, -i * 4), t = U.daGiorno(gg).getTime() - 4 * 36e5; car.push({ id: 'c' + i, tipo: i % 3 ? 'corsa' : 'tapis', inizio: t, giorno: gg, durata: 1800 + i * 40, distanza: i % 3 ? 4900 - i * 90 : null, fcMedia: 142 + i, fcMax: 170, kcal: 300, sforzo: 5, kmh: i % 3 ? null : 4, note: '', fonte: 'manuale' }); }
    for (let i = 0; i < 40; i++) mis.push({ giorno: U.piuGiorni(g, -i), peso: U.arrotonda(75 + i * 0.03 + Math.sin(i * 2) * 0.4, 1), ...(i % 7 ? {} : { girovita: 88 + i / 14 }), ...(i % 28 ? {} : { braccio: 34 - i / 56, torace: 100 }) });
    const cibi = ALIMENTI.length ? ALIMENTI : [{ id: 'x', nome: 'Alimento di prova', kcal: 200, p: 10, c: 20, g: 5, f: 2 }];
    for (let i = 0; i < 16; i++) ['colazione', 'pranzo', 'cena'].forEach((pasto, j) => { const a = cibi[(i * 7 + j * 31) % cibi.length]; dia.push({ id: `d${i}-${j}`, giorno: U.piuGiorni(g, -i), pasto, creato: Date.now() - i * 864e5, nome: a.nome, grammi: 150, modo: 'porzione', pesato: false, taglia: 1, un: 0, quante: 1, quanto: 'porzione media', a, ...N.perGrammi(a, 150) }); });
    await Promise.all([salva('sedute', ...sed), salva('cardio', ...car), salva('diario', ...dia), salva('misure', ...mis), salvaKv('completi', dia.map((v) => v.giorno)), salvaKv('obiettivi', { ...S.kv.obiettivi, dal: U.piuGiorni(g, -20) }), salvaKv('cicloInizio', U.piuGiorni(g, -57))]);
  });
}
prova('alimento a mano: piatto intero oltre 950 kcal, modifica e inserimento rapido senza limite', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await vai(p, 'cibo');
  const apri = async (t) => { await p.locator('[data-az=aggiungi]').nth(2).click(); await p.locator(`[data-az=${t}]`).click(); }, salvaF = () => p.locator('#foglio .primario').click();
  await apri('nuovoCibo'); assert.equal(await p.inputValue('[name=rif]'), '100'); await p.fill('[name=nome]', 'Piatto di prova'); await p.fill('[name=rif]', '350'); await p.fill('[name=kcal]', '1200'); await p.fill('[name=p]', '110'); await salvaF();
  await p.waitForSelector('#stima:has-text("1.200 kcal"):has-text("110 g proteine")'); await p.locator('[data-az=salvaQta]').click(); await p.waitForTimeout(300);
  let d = await leggiDb(p); assert.equal(d.diario[0].kcal, 1200); assert.equal(d.diario[0].p, 110); assert.equal(d.diario[0].grammi, 350);
  await p.locator('[data-az=modificaVoce]').first().click(); await p.locator('[data-az=modificaCibo]').click(); assert.equal(await p.inputValue('[name=kcal]'), '1200'); assert.equal(await p.inputValue('[name=rif]'), '350');
  await p.fill('[name=rif]', ''); await salvaF(); await p.waitForSelector('#stima:has-text("1.200 kcal"):has-text("100 g")'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await apri('rapido'); await p.fill('[name=kcal]', '7000'); await salvaF(); await p.waitForTimeout(300); d = await leggiDb(p); assert.ok(d.diario.some((x) => x.modo === 'rapido' && x.kcal === 7000)); await a.fine();
});
prova('fotocamera simulata: legge il codice a barre, si spegne, permesso negato', async () => {
  const a = await ambiente(undefined, { serviceWorkers: 'block' }), CODICE = '8000000000002';
  // Al posto della fotocamera un canvas con un EAN-13 disegnato secondo la norma, un po' inclinato e sfocato.
  await a.ctx.addInitScript((codice) => {
    const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], nega = (s) => s.replace(/./g, (c) => 1 - c), P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][codice[0]];
    const sx = [...codice.slice(1, 7)].map((c, i) => (P[i] === 'L' ? L[c] : [...nega(L[c])].reverse().join(''))).join(''), barre = `101${sx}01010${[...codice.slice(7)].map((c) => nega(L[c])).join('')}101`;
    const getUserMedia = async () => {
      if (window.negata) throw new DOMException('no', 'NotAllowedError');
      const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = 1280; k.height = 720;
      const disegna = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#665'; x.fillRect(0, 0, 1280, 720); x.translate(640, 360); x.rotate(0.12); x.fillStyle = '#eee'; x.fillRect(-340, -150, 680, 300); x.fillStyle = '#222'; [...barre].forEach((b, i) => { if (b === '1') x.fillRect(-285 + i * 6, -110, 6, 220); }); };
      disegna(); setInterval(disegna, 60); window.flusso = k.captureStream(20); return window.flusso;
    };
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia, enumerateDevices: async () => [] }, configurable: true });
  }, CODICE);
  let chiesto = ''; await a.ctx.unroute(OFF); await a.ctx.route(OFF, (r) => { chiesto = r.request().url(); return r.fulfill({ json: { product: { code: CODICE, product_name: 'Prodotto di prova', nutriments: { 'energy-kcal_100g': 100, proteins_100g: 5 } } }, headers: { 'access-control-allow-origin': '*' } }); });
  const p = await a.apri(); await primoAvvio(p); await vai(p, 'cibo');
  const scansiona = async () => { await p.locator('[data-az=aggiungi]').first().click(); await p.locator('[data-az=scansiona]').click(); };
  await scansiona(); await p.waitForSelector('#foglio >> text=Prodotto di prova'); assert.match(chiesto, new RegExp(CODICE));
  const spenta = () => p.evaluate(() => window.flusso.getTracks().every((t) => t.readyState === 'ended')); assert.equal(await spenta(), true, 'fotocamera spenta dopo la lettura');
  await p.keyboard.press('Escape'); await p.evaluate(() => { window.negata = true; }); await scansiona(); await p.waitForSelector('text=Permesso alla fotocamera negato'); await a.fine();
});

for (const tre of [false, true]) for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) prova(`schermate ${tre ? '3D ' : ''}${vp.width} × ${vp.height}: niente scorrimento orizzontale, testo tagliato o comandi piccoli`, async () => {
  const a = await ambiente(vp), p = await a.apri(), dim = `${vp.width}`; let n = 0; const problemi = [];
  const foto = async (nome) => {
    await fermaEffetti(p);
    problemi.push(...(await p.evaluate((nome) => {
      const r = [], d = document.documentElement, zona = document.querySelector('#foglio[open]') || document.body; if (d.scrollWidth > innerWidth) r.push(`${nome}: scorrimento orizzontale ${d.scrollWidth}`);
      const f = document.querySelector('#foglio[open] .foglio-corpo'); if (f && f.scrollWidth > f.clientWidth) r.push(`${nome}: foglio troppo largo`);
      for (const e of zona.querySelectorAll('button,h1,h2,h3,b,small,p,td,th,label,span,input,select')) {
        const q = e.getBoundingClientRect(), chi = `${nome}: ${e.tagName} "${(e.textContent || e.name || '').trim().slice(0, 40)}"`; if (!q.width || !e.checkVisibility() || e.closest('.nascosto')) continue;
        if (!e.closest('.nastro') && (q.right > innerWidth + 1 || q.left < -1)) r.push(`${chi} fuori dallo schermo`);
        for (const nodo of e.childNodes) if (nodo.nodeType === 3 && e.clientHeight) for (const m of nodo.data.matchAll(/\p{L}{3,}|\d[\d.,]+\d/gu)) { const z = document.createRange(); z.setStart(nodo, m.index); z.setEnd(nodo, m.index + m[0].length); if (new Set([...z.getClientRects()].map((x) => Math.round(x.top))).size > 1) r.push(`${chi} parola spezzata: ${m[0]}`); }
        if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline' && e.tagName !== 'INPUT' && !e.matches('.mini span')) r.push(`${chi} tagliato ${e.scrollWidth}>${e.clientWidth}`);
        if (e.tagName === 'BUTTON' && (q.height < 43.5 || q.width < 43.5)) r.push(`${chi} piccolo ${q.width.toFixed(0)}×${q.height.toFixed(0)}`);
        if (e.classList.contains('spunta') && (q.height < 48 || q.width < 48)) r.push(`${chi} spunta piccola`);
        if (/INPUT|SELECT|TEXTAREA/.test(e.tagName) && parseFloat(getComputedStyle(e).fontSize) < 16) r.push(`${chi} testo del campo sotto 16 px`);
      } return r; }, nome)));
    problemi.push(...(await accostamenti(p, nome)), ...(await contrasti(p, nome)));
    const [y, sf] = await p.evaluate(async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return [scrollY, parseFloat(document.documentElement.style.getPropertyValue('--sfuma')) || 0]; });
    if (sf !== Math.round(Math.min(48, y))) problemi.push(`${nome}: dissolvenza ${sf} con pagina a ${y}`);
    await p.screenshot({ path: join(cart, `${dim}-${String(++n).padStart(2, '0')}-${nome}.png`), fullPage: !(await p.locator('#foglio[open]').count()) });
  };
  const chiudi = () => p.locator('#foglio header [data-az=chiudi]').click();
  if (tre) {
    const foto3d = async (nome) => { await pronto(p); await foto('3d-' + nome); };
    await primoAvvio(p, true); await foto3d('oggi-vuoto'); await vai(p, 'progressi'); await foto3d('progressi-vuoto');
    await riempi(p); await p.reload(); await p.waitForSelector('h1'); for (const v of ['oggi', 'allenamento', 'allenamento/C', 'cibo', 'progressi']) { await vai(p, v); await foto3d(v.replace('/', '-')); }
    await vai(p, 'impostazioni'); await foto('3d-impostazioni'); await inizia(p, 'B'); await svolgi(p, '20', 10, '2', 0, 3); await p.evaluate(() => scrollTo(0, 0)); await foto3d('seduta');
    await vai(p, 'oggi'); await foto3d('oggi-in-corso'); await vai(p, 'allenamento'); await foto3d('allenamento-in-corso');
    assert.deepEqual([...new Set(problemi)], []); return a.fine();
  }
  await foto('avvio'); await p.locator('.primario').click(); await foto('avvio-errore'); await primoAvvio(p); await foto('oggi-vuoto');
  for (const v of ['allenamento', 'storico', 'cardio', 'cibo', 'progressi']) { await vai(p, v); await foto(v + '-vuoto'); }
  await riempi(p); await p.reload(); await p.waitForSelector('h1'); await vai(p, 'oggi'); await foto('oggi'); await vai(p, 'allenamento'); await foto('allenamento'); await p.locator('[data-az=anteprima]').nth(1).click(); await foto('anteprima'); await p.locator('#foglio .mini').nth(2).click(); await foto('disegno-anteprima'); await chiudi();
  for (const v of ['storico', 'storico/s1', 'scheda', 'archivio', 'cardio', 'impostazioni', 'cibo']) { await vai(p, v); if (v === 'cardio') for (const s of await p.locator('summary').all()) await s.click(); await foto(v.replace('/', '-')); }
  await p.locator('[data-az=aggiungi]').nth(2).click(); await foto('aggiungi'); await p.fill('[name=q]', 'pasta'); await foto('ricerca'); if (await p.locator('[data-id=pasta-crudo]').count()) { await p.locator('[data-az=scegliCibo]').first().click(); await foto('quantita'); await p.locator('[data-az=modoQta][data-v=unita]').click(); await foto('unita'); } await chiudi();
  await p.locator('[data-az=aggiungi]').first().click(); await p.locator('[data-az=nuovoCibo]').click(); await foto('nuovo-cibo'); await chiudi();
  await vai(p, 'progressi'); for (const s of ['corpo', 'cibo', 'forza', 'cardio']) { await p.locator(`[data-az=sezione][data-v=${s}]`).click(); if (await p.locator('.grafico svg rect').count()) await p.locator('.grafico svg').first().locator('rect').last().dispatchEvent('click'); await foto('progressi-' + s); }
  await p.locator('[data-az=sezione][data-v=corpo]').click(); await p.locator('[data-az=misure]').click(); await foto('misure'); await chiudi(); await vai(p, 'scheda'); await p.locator('[data-az=editEs]').first().click(); await foto('modifica-esercizio'); await chiudi();
  await vai(p, 'impostazioni'); await p.locator('[data-az=comeCalcolo]').click(); await foto('calcolo'); await chiudi(); await p.locator('[data-az=modificaObiettivi]').click(); await foto('obiettivi'); await chiudi();
  await vai(p, 'cardio'); await p.locator('[data-az=cardioApri]').nth(1).click(); await foto('attivita'); await chiudi();
  await p.evaluate(async () => (await import('./app/js/viste/allenamento.js')).iniziaSeduta('B')); await p.waitForSelector('text=Termina allenamento'); for (let i = 0; i < 4; i++) await p.locator('.spunta[aria-checked=false]').first().click(); await foto('seduta'); await p.locator('.mini').nth(1).click(); await foto('disegno'); await scegliFoto(p, await immagine(p, `mia-${dim}.png`, 1600, 1200, '#5b6b7b')); await p.waitForSelector('text=Foto salvata'); await p.waitForFunction(() => !document.querySelector('.messaggio'), null, { timeout: 12e3 }); await foto('foto-mia'); await chiudi(); await p.locator('[data-az=menuEs]').first().click(); await foto('opzioni'); await p.locator('[data-az=sostituisci]').click(); await foto('sostituisci'); await chiudi();
  await p.getByRole('button', { name: 'Termina allenamento' }).click(); await foto('conferma'); await p.locator('#conferma button[value=si]').click(); await p.waitForSelector('text=Seduta salvata'); await foto('fine-seduta');
  assert.deepEqual([...new Set(problemi)], []); await a.fine();
});

// ---------- Grafica 3D ----------
const pronto = (p) => p.waitForSelector('#vista .palco.pronto canvas', { timeout: 40e3 });
/** Conta contesti WebGL creati e disegni eseguiti; con senza=true il dispositivo non ha WebGL. */
const spia = (ctx, senza = false) => ctx.addInitScript((senza) => {
  window.contesti = 0; window.disegni = 0; const g = HTMLCanvasElement.prototype.getContext, visti = new WeakSet();
  HTMLCanvasElement.prototype.getContext = function (t, ...x) { if (!/webgl/.test(t)) return g.call(this, t, ...x); if (senza) return null; const c = g.call(this, t, ...x); if (c && !visti.has(c)) { visti.add(c); window.contesti++; window.gl = c; } return c; };
  const d = WebGL2RenderingContext.prototype.drawElements; WebGL2RenderingContext.prototype.drawElements = function (...x) { window.disegni++; return d.apply(this, x); };
}, senza);
const disegni = async (p, ms = 500) => { await p.waitForTimeout(400); const n = await p.evaluate(() => window.disegni); await p.waitForTimeout(ms); return (await p.evaluate(() => window.disegni)) - n; };
/** Trascinamento orizzontale sul modello. */
const trascina = async (p, dx) => { const q = await p.locator('.palco canvas').boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 6; i++) await p.mouse.move(x + (dx * i) / 6, y); await p.mouse.up(); };
const lettera = (p) => p.locator('.scelta3d h2').textContent();

prova('3D: un solo contesto WebGL, canvas conservato, fermo quando non si vede', async () => {
  const a = await ambiente(); await spia(a.ctx); const p = await a.apri(); await primoAvvio(p, true); await pronto(p);
  assert.ok(!a.srv.stato.richieste.some((x) => x.endsWith('corpo.json')) || (await p.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))) > 0, 'corpo.json non serve in Oggi');
  await p.evaluate(() => { window.tela = document.querySelector('.palco canvas'); });
  for (const v of ['allenamento', 'allenamento/B', 'cibo', 'progressi', 'oggi', 'cibo', 'oggi']) { await vai(p, v); await pronto(p); assert.ok(await p.evaluate(() => document.querySelector('.palco canvas') === window.tela), v); }
  await p.evaluate(async () => { const { disegna } = await import('./app/js/ui.js'); for (let i = 0; i < 20; i++) disegna(); }); assert.deepEqual(await p.evaluate(() => [window.contesti, document.querySelectorAll('canvas').length, document.querySelector('.palco canvas') === window.tela]), [1, 1, true]);
  // Fondo trasparente: negli angoli del canvas non c'è alcun colore.
  assert.deepEqual(await p.evaluate(async () => { await new Promise((r) => requestAnimationFrame(r)); const k = document.createElement('canvas'); k.width = window.tela.width; k.height = window.tela.height; const g = k.getContext('2d'); await new Promise((r) => requestAnimationFrame(r)); g.drawImage(window.tela, 0, 0); return [g.getImageData(3, 3, 1, 1).data[3], g.getImageData(k.width - 4, k.height - 4, 1, 1).data[3]]; }), [0, 0]);
  assert.ok(await disegni(p) > 0, 'in vista si muove'); await vai(p, 'impostazioni'); assert.equal(await disegni(p), 0, 'fermo senza modello');
  await vai(p, 'progressi'); await pronto(p); await p.evaluate(() => scrollTo(0, 5000)); assert.equal(await disegni(p), 0, 'fermo se scorre fuori'); await p.evaluate(() => scrollTo(0, 0)); assert.ok(await disegni(p) > 0, 'riparte');
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); assert.equal(await disegni(p), 0, 'fermo in secondo piano');
  await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); assert.ok(await disegni(p) > 0);
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForTimeout(900); assert.equal(await disegni(p), 0, 'Riduci movimento: scena ferma');
  await a.fine();
});
prova('3D: interruttori separati, salvati, nel backup; spenti non caricano nulla', async () => {
  const a = await ambiente(undefined, { serviceWorkers: 'block' }); await spia(a.ctx); const p = await a.apri(); await primoAvvio(p); for (const v of ['oggi', 'allenamento', 'cibo', 'progressi']) { await vai(p, v); assert.equal(await p.locator('.palco').count(), 0, v); }
  assert.equal(await p.evaluate(() => window.contesti), 0); assert.ok(!a.srv.stato.richieste.some((x) => /three|corpo\.json|motore/.test(x)), 'niente Three.js con tutto spento');
  const leva = (k) => p.locator(`[data-az=grafica3d][data-v=${k}]`), dove = { attrezzi: ['oggi', 'allenamento'], corpo: ['progressi'], shaker: ['cibo'] };
  for (const [k, viste] of Object.entries(dove)) {
    await vai(p, 'impostazioni'); assert.equal(await leva(k).getAttribute('aria-checked'), 'false'); await leva(k).click(); assert.equal(await leva(k).getAttribute('aria-checked'), 'true');
    for (const [k2, v2] of Object.entries(dove)) for (const v of v2) { await vai(p, v); assert.equal(await p.locator('.palco').count(), k2 === k ? 1 : 0, `${k} acceso, ${v}`); if (k2 === k) await pronto(p); }
    await p.reload(); await p.waitForSelector('h1'); assert.deepEqual(kv(await leggiDb(p), 'grafica3d'), { attrezzi: k === 'attrezzi', corpo: k === 'corpo', shaker: k === 'shaker' }); await vai(p, 'impostazioni'); await leva(k).click();
  }
  await leva('corpo').click(); const sc = p.waitForEvent('download'); await p.locator('[data-az=esporta]').click(); const f = join(cart, 'con3d.json'); await (await sc).saveAs(f); assert.deepEqual(kv(JSON.parse(readFileSync(f, 'utf8')).dati, 'grafica3d'), { attrezzi: false, corpo: true, shaker: false });
  await a.fine();
});
prova('3D: un backup vecchio si ripristina senza perdite, con il 3D acceso e i nomi nuovi', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await riempi(p); const b = JSON.parse(await p.evaluate(async () => { const { crea } = await import('./app/js/backup.js'), { esporta } = await import('./app/js/stato.js'); return JSON.stringify(crea(await esporta())); }));
  // Com'era prima di questa versione: nessuna voce sul 3D, nome di prima per lo squat, anche in una scheda modificata.
  b.schema = 1; b.dati.kv = b.dati.kv.filter((x) => x.k !== 'grafica3d'); for (const s of b.dati.sedute) for (const v of s.esercizi) if (v.id === 'dumbbell-squat') v.nome = 'Dumbbell squat';
  const scheda = await p.evaluate(async () => (await import('./app/js/scheda.js')).schedaIniziale()); scheda[2].esercizi[0].nome = 'Dumbbell squat'; b.dati.kv.push({ k: 'scheda', v: scheda }); const f = join(cart, 'vecchio.json'); writeFileSync(f, JSON.stringify(b));
  await vai(p, 'impostazioni'); const fc = p.waitForEvent('filechooser'); await p.locator('[data-az=importa]').click(); await (await fc).setFiles(f); await p.locator('[data-az=importaOra]').click(); await p.locator('#conferma button[value=si]').click(); await p.waitForSelector('text=Backup importato'); await pronto(p);
  const ordina = (d) => Object.fromEntries(Object.entries(d).map(([n, l]) => [n, [...l].sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1))])); assert.deepEqual(ordina(await leggiDb(p)), ordina(b.dati), 'dati identici');
  await vai(p, 'impostazioni'); assert.equal(await p.locator('[data-az=grafica3d][aria-checked=true]').count(), 3); await vai(p, 'allenamento/C'); assert.match(await p.locator('.nastro').innerText(), /Goblet squat con kettlebell/); assert.doesNotMatch(await p.locator('.nastro').innerText(), /Dumbbell/);
  const s = b.dati.sedute.find((x) => x.tipo === 'C'); await vai(p, 'storico/' + s.id); const t = await p.locator('body').innerText(); assert.match(t, /Goblet squat/); assert.match(t, /Allenamento C/); assert.doesNotMatch(t, /Dumbbell|Gambe, richiamo/); assert.deepEqual(ordina(await leggiDb(p)), ordina(b.dati), 'guardare non cambia nulla');
  await a.fine();
});
prova('3D: scelta con frecce, trascinamento e tocco; scorrimento verticale; bilanciere della seduta', async () => {
  const a = await ambiente({ width: 375, height: 667 }), p = await a.apri(); await primoAvvio(p, true); await pronto(p);
  assert.equal(await p.locator('.oggi3d [data-az=inizia]').getAttribute('aria-label'), 'Inizia allenamento A'); assert.doesNotMatch(await p.locator('.oggi3d').innerText(), /Allenamento|esercizi|serie/);
  await vai(p, 'allenamento'); await p.waitForSelector('.scelta3d'); await pronto(p); assert.equal(await lettera(p), 'Allenamento A'); assert.doesNotMatch(await p.locator('.scelta3d').innerText(), /\d|serie/);
  await p.locator('.succ').click(); assert.equal(await lettera(p), 'Allenamento B'); await p.locator('.prec').click(); await p.locator('.prec').click(); assert.equal(await lettera(p), 'Allenamento C');
  await p.waitForTimeout(700); await trascina(p, -120); assert.equal(await lettera(p), 'Allenamento A'); await p.waitForTimeout(700); await trascina(p, 120); assert.equal(await lettera(p), 'Allenamento C'); assert.equal(await p.evaluate(() => document.body.dataset.tipo), 'C');
  if (motore === 'chromium') { const cdp = await a.ctx.newCDPSession(p), q = await p.locator('.palco canvas').boundingBox(); const x = q.x + q.width / 2, y = q.y + q.height / 2, tocco = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }); await tocco('touchStart', { x, y }); for (let i = 1; i <= 10; i++) await tocco('touchMove', { x, y: y - i * 12 }); await tocco('touchEnd'); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => scrollY) > 60, 'si scorre partendo dal modello'); assert.equal(await lettera(p), 'Allenamento C', 'scorrere non cambia scelta'); await p.evaluate(() => scrollTo(0, 0)); }
  await vai(p, 'oggi'); await pronto(p); assert.equal(await p.locator('.oggi3d [data-az=inizia]').getAttribute('data-tipo'), 'A', 'guardare in Allenamento non cambia Oggi'); await vai(p, 'allenamento'); await pronto(p); await p.waitForTimeout(400);
  await p.locator('.palco canvas').click(); await p.waitForSelector('.nastro'); assert.equal(await p.locator('h1').textContent(), 'Allenamento C'); assert.equal(await p.locator('.nastro article').count(), 9); assert.ok(await p.locator('.nastro img').evaluateAll(async (l) => { for (const i of l) await i.decode(); return l.every((i) => i.naturalWidth === 900 && i.alt.length > 40); }));
  await p.locator('.nastro article button').first().click(); await p.waitForSelector('#foglio h2:text("Goblet squat con kettlebell")'); await p.keyboard.press('Escape');
  await p.locator('#vista>[data-az=inizia]').click(); await p.waitForSelector('text=Termina allenamento'); await pronto(p); const conta = () => p.locator('.avanza .medio').innerText(); assert.match(await conta(), /^0 di 9/);
  const e = p.locator('section.es').first(); await e.locator('[data-k=kg]').first().fill('16'); await e.locator('[data-k=kg]').first().blur(); for (let i = 0; i < 3; i++) await e.locator('.spunta').nth(i).click(); assert.match(await conta(), /^1 di 9/); await e.locator('.spunta').nth(1).click(); assert.match(await conta(), /^0 di 9/); await e.locator('.spunta').nth(1).click();
  await p.locator('section.es').nth(1).locator('[data-az=menuEs]').click(); await p.locator('#foglio [data-az=saltaEs]').click(); assert.match(await conta(), /^1 di 8/, 'un esercizio saltato non conta'); const b = kv(await leggiDb(p), 'bozza'); assert.deepEqual(b.esercizi[0].serie.map((x) => [x.kg, x.rip, x.fatta]), [[16, 8, true], [16, 8, true], [16, 8, true]]); assert.equal(b.nome, 'Gambe, richiamo petto, tricipiti', 'dato salvato invariato');
  await a.fine();
});
prova('3D: in Oggi si cambia allenamento scorrendo o con le frecce, non durante una seduta', async () => {
  const a = await ambiente({ width: 375, height: 667 }), p = await a.apri(); await primoAvvio(p, true); await pronto(p); const inizio = p.locator('.oggi3d [data-az=inizia]'), tipo = async () => { const t = await inizio.getAttribute('data-tipo'); assert.equal(await inizio.getAttribute('aria-label'), 'Inizia allenamento ' + t); assert.equal(await p.evaluate(() => document.body.dataset.tipo), t); return t; };
  assert.equal(await tipo(), 'A'); assert.equal(await p.locator('.oggi3d >> text=Cambia').count(), 0); await p.waitForTimeout(500);
  for (const [dx, t] of [[-130, 'B'], [-130, 'C'], [-130, 'A'], [130, 'C'], [130, 'B'], [-20, 'B']]) { await trascina(p, dx); assert.equal(await tipo(), t, `${dx} → ${t}`); await p.waitForTimeout(500); }
  assert.equal(await p.locator('.nutri.lime').count(), 1); await p.locator('.palco canvas').click(); assert.equal(await tipo(), 'B', 'il tocco fa solo girare');
  await p.locator('.oggi3d .succ').click(); assert.equal(await tipo(), 'C'); assert.equal(await p.evaluate(() => document.activeElement.classList.contains('succ')), true, 'il fuoco resta sulla freccia'); await p.locator('.oggi3d .prec').click(); await p.locator('.oggi3d .prec').click(); assert.equal(await tipo(), 'A'); await p.locator('.oggi3d .succ').click();
  if (motore === 'chromium') { const cdp = await a.ctx.newCDPSession(p), q = await p.locator('.palco canvas').boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2, tocco = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }); await tocco('touchStart', { x, y }); for (let i = 1; i <= 10; i++) await tocco('touchMove', { x: x - i, y: y - i * 12 }); await tocco('touchEnd'); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => scrollY) > 40, 'lo scorrimento verticale resta'); assert.equal(await tipo(), 'B'); await p.evaluate(() => scrollTo(0, 0)); }
  // La scelta vale anche in Allenamento e dopo un ridisegno; guardare un altro allenamento non la cambia.
  await vai(p, 'allenamento'); await pronto(p); assert.equal(await lettera(p), 'Allenamento B'); await p.locator('.succ').click(); await vai(p, 'oggi'); await pronto(p); assert.equal(await tipo(), 'B');
  await inizio.click(); await p.waitForSelector('h1:text("Allenamento B")'); await vai(p, 'oggi'); await pronto(p); assert.equal(await p.locator('.oggi3d .prec').count(), 0); await p.waitForTimeout(400); await trascina(p, -130); assert.equal(await inizio.getAttribute('aria-label'), 'Riprendi allenamento B'); assert.equal(kv(await leggiDb(p), 'bozza').tipo, 'B');
  await a.fine();
});
prova('3D: a riposo smette di disegnare e riparte al tocco', async () => {
  const a = await ambiente(); await spia(a.ctx); const p = await a.apri(); await primoAvvio(p, true);
  for (const v of ['oggi', 'cibo', 'progressi']) {
    await vai(p, v); await pronto(p); assert.ok(await disegni(p) > 0, v + ': in uso si muove'); let n = 1; for (let i = 0; i < 25 && n; i++) n = await disegni(p); assert.equal(n, 0, v + ': a riposo è fermo');
    await trascina(p, 30); assert.ok(await disegni(p) > 0, v + ': riparte');
  }
  await a.fine();
});
prova('3D: passaggio tra le schermate senza bloccare i tocchi né la registrazione delle serie', async () => {
  const a = await ambiente({ width: 375, height: 667 }), p = await a.apri(); await primoAvvio(p, true); await pronto(p); const stile = () => p.evaluate(() => document.querySelector('.palco canvas').style.transform), largo = () => p.evaluate(() => document.documentElement.scrollWidth);
  // Avanti e indietro senza aspettare: ogni passaggio parte da dove si trova l'altro e alla fine il canvas torna al suo posto.
  for (const v of ['allenamento', 'oggi', 'allenamento', 'oggi']) { await p.evaluate((v) => { location.hash = v; }, v); await p.waitForSelector('.palco-' + v); await p.waitForTimeout(60); assert.equal(await largo(), 375); }
  await p.waitForFunction(() => !document.querySelector('.palco canvas').style.transform);
  // Subito dopo l'inizio, con il bilanciere ancora in movimento, si scrivono i kg e si spunta la serie.
  const durante = await p.evaluate(async () => {
    document.querySelector('.oggi3d [data-az=inizia]').click(); while (!document.querySelector('.palco-seduta canvas')) await new Promise((r) => setTimeout(r, 5));
    const k = document.querySelector('.palco canvas'), q = document.querySelector('.avanza').getBoundingClientRect(), sotto = [0.1, 0.5, 0.9].map((x) => document.elementFromPoint(q.left + q.width * x, q.top + q.height / 2)); return { si: k.style.transform, coperto: sotto.includes(k), largo: document.documentElement.scrollWidth };
  });
  assert.match(durante.si, /translateY/); assert.equal(durante.coperto, false, 'il canvas non copre ciò che si tocca'); assert.equal(durante.largo, 375);
  const e = p.locator('section.es').first(); await e.locator('[data-k=kg]').first().fill('22.5'); await e.locator('[data-k=kg]').first().blur(); await e.locator('.spunta').first().click(); const b = kv(await leggiDb(p), 'bozza').esercizi[0].serie[0]; assert.deepEqual([b.kg, b.fatta], [22.5, true]);
  await p.waitForFunction(() => !document.querySelector('.palco canvas').style.transform); assert.equal(await stile(), '');
  // Con "Riduci movimento" si cambia schermata senza spostamenti.
  await p.emulateMedia({ reducedMotion: 'reduce' }); await vai(p, 'oggi'); assert.equal(await stile(), ''); await a.fine();
});
prova('3D: l\'attrezzo si riprende al volo mentre gira', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p, true); await vai(p, 'allenamento'); await pronto(p); await p.waitForTimeout(700);
  await trascina(p, -120); assert.equal(await lettera(p), 'Allenamento B'); await trascina(p, 120); assert.equal(await lettera(p), 'Allenamento A'); await trascina(p, -120); await trascina(p, -120); assert.equal(await lettera(p), 'Allenamento C');
  await a.fine();
});
prova('3D: definizione piena dello schermo, 2x se il telefono rallenta', async () => {
  const a = await ambiente(undefined, { deviceScaleFactor: 3, reducedMotion: 'reduce' }), p = await a.apri(); await primoAvvio(p, true); await pronto(p); const largo = () => p.evaluate(() => { const k = document.querySelector('.palco canvas'); return k.width / k.clientWidth; });
  assert.equal(await largo(), 3); await p.evaluate(() => { const f = window.requestAnimationFrame; window.requestAnimationFrame = (g) => f(() => setTimeout(() => g(performance.now()), 30)); }); await p.emulateMedia({ reducedMotion: 'no-preference' }); await p.waitForFunction(() => { const k = document.querySelector('.palco canvas'); return k.width === k.clientWidth * 2; }, null, { timeout: 60e3 }); await a.fine();
});
prova('3D: lo shaker segue le proteine di oggi quando si aggiunge, modifica o elimina', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p, true); await vai(p, 'cibo'); await pronto(p); const testo = () => p.locator('.palco-shaker+.nascosto').innerText();
  // Righe del canvas in cui, al centro, c'è il color crema del liquido.
  const pieno = async () => { await p.waitForTimeout(2600); const png = (await p.locator('.palco-shaker').screenshot()).toString('base64'); return p.evaluate(async (png) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0); let n = 0; for (let y = 0; y < i.height; y++) { const [r, v, b] = g.getImageData(Math.round(i.width * 0.46), y, 1, 1).data; if (r > 175 && v > 150 && r - b > 12 && r >= v) n++; } return n; }, png); };
  const rapido = async (g) => { await p.locator('[data-az=rapido],[data-az=aggiungi]').first().click(); await p.locator('[data-az=rapido]').click(); await p.fill('[name=kcal]', '200'); await p.fill('[name=p]', String(g)); await p.locator('#foglio .primario').click(); };
  const vuoto = await pieno(); assert.match(await testo(), /: 0 g/); await rapido(40); assert.match(await testo(), /: 40 g/); const uno = await pieno(); assert.ok(uno > vuoto + 15, `${vuoto} → ${uno}`);
  await p.locator('[data-az=modificaVoce]').first().click(); await p.fill('[name=p]', '90'); await p.locator('#foglio .primario').click(); assert.match(await testo(), /: 90 g/); const due = await pieno(); assert.ok(due > uno + 20, `${uno} → ${due}`);
  await rapido(400); assert.match(await testo(), /: 490 g/); const troppo = await pieno(); assert.ok(troppo > due && troppo < 260, `pieno e basta: ${troppo}`); assert.equal(await p.locator('#vista .avviso').count(), 0);
  await p.locator('[data-az=togliVoce]').last().click(); await p.locator('[data-az=togliVoce]').last().click(); assert.match(await testo(), /: 0 g/); assert.ok(await pieno() <= vuoto + 3, 'torna vuoto');
  await p.locator('[data-az=ciboGiorno][data-v="-1"]').click(); assert.equal(await p.locator('.palco').count(), 0, 'lo shaker è solo per oggi'); await a.fine();
});
prova('3D: corpo, tocco su un muscolo, dietro e davanti, dati reali', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p, true); await p.evaluate(async () => { const { S, salva } = await import('./app/js/stato.js'), U = await import('./app/js/util.js'), s = S.kv.scheda[1], fa = (id, n) => { const g = U.piuGiorni(U.giorno(), -n), t = U.daGiorno(g).getTime(); return { id, tipo: 'B', nome: s.nome, giorno: g, inizio: t, fine: t + 36e5, note: '', esercizi: s.esercizi.map((e, i) => ({ ...e, uid: id + i, previste: e.serie, riserva: null, nota: '', saltato: e.id === 'hammer', serie: Array.from({ length: e.serie }, () => ({ kg: 10, rip: 10, sec: null, fatta: true })) })) }; }; await salva('sedute', fa('x', 6), fa('y', 7)); });
  await vai(p, 'progressi'); await pronto(p); const carta = () => p.locator('.muscolo3d').innerText(); assert.match(await carta(), /Petto\s+0 di 12 serie/); assert.match(await p.locator('ul.nascosto').textContent(), /Schiena: 10 di 10 serie.*Bicipiti: 5 di 8 serie/);
  await p.waitForTimeout(500); const q = await p.locator('.palco canvas').boundingBox(), tocca = (x, y) => p.mouse.click(q.x + q.width * x, q.y + q.height * y);
  await tocca(0.5, 0.40); await p.waitForFunction(() => /Addome/.test(document.querySelector('.muscolo3d').textContent)); assert.match(await carta(), /0 di 6 serie[\s\S]*Abdominal machine, Crunch/);
  await p.locator('[data-az=corpoVolta]').click(); await p.waitForSelector('text=Vedi davanti'); await p.waitForTimeout(1600); await tocca(0.54, 0.3); await p.waitForFunction(() => /Schiena/.test(document.querySelector('.muscolo3d').textContent)); assert.match(await carta(), /10 di 10 serie[\s\S]*Lat machine presa inversa, Pulley basso, Rematore/);
  await trascina(p, -290); await p.waitForSelector('text=Vedi dietro'); assert.equal(await p.locator('text=Dopo A').count(), 0); await a.fine();
});
prova('3D: senza WebGL, senza Three.js o con il contesto perso si torna alla versione di prima', async () => {
  let a = await ambiente(); await spia(a.ctx, true); let p = await a.apri(); await primoAvvio(p, true); assert.equal(await p.locator('.eroe .muscoli').count(), 1); for (const v of ['allenamento', 'cibo', 'progressi']) { await vai(p, v); assert.equal(await p.locator('.palco').count(), 0); } await vai(p, 'allenamento'); assert.equal(await p.locator('.sedute .riga').count(), 3); await vai(p, 'impostazioni'); await p.waitForSelector('text=il 3D non è disponibile'); await a.fine();
  a = await ambiente(undefined, { serviceWorkers: 'block' }); await a.ctx.route('**/three.module.min.js', (r) => r.abort()); p = await a.apri(); await primoAvvio(p, true); await p.waitForSelector('.eroe .muscoli'); await a.fine();
  a = await ambiente(undefined, { serviceWorkers: 'block' }); await a.ctx.route('**/corpo.json', (r) => r.abort()); p = await a.apri(); await primoAvvio(p, true); await vai(p, 'progressi'); await p.waitForFunction(() => !document.querySelector('.palco')); await vai(p, 'oggi'); await pronto(p); await a.fine();
  a = await ambiente(); await spia(a.ctx); p = await a.apri(); await primoAvvio(p, true); await pronto(p);
  // Perso e recuperato: stesso canvas, il modello torna.
  await p.evaluate(() => { window.ext = window.gl.getExtension('WEBGL_lose_context'); window.ext.loseContext(); }); await p.waitForTimeout(400); await p.evaluate(() => window.ext.restoreContext()); await p.waitForTimeout(1200); assert.equal(await p.locator('.palco.pronto').count(), 1); assert.ok(await disegni(p) > 0, 'ridisegna');
  // Perso e basta: dopo qualche secondo la versione senza 3D.
  await p.evaluate(() => window.ext.loseContext()); await p.waitForSelector('.eroe .muscoli'); assert.equal(await p.locator('.palco').count(), 0); await p.evaluate(() => window.ext.restoreContext()); await pronto(p); assert.equal(await p.evaluate(() => window.contesti), 1); await a.fine();
});
prova('3D senza rete: attrezzi, shaker, corpo e immagini', async () => {
  const a = await ambiente(); let p = await a.apri(); await primoAvvio(p, true); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.close(); a.srv.chiudi(); if (motore !== 'webkit') await a.ctx.setOffline(true);
  p = await a.apri(); for (const v of ['oggi', 'allenamento', 'allenamento/A', 'cibo', 'progressi']) { await vai(p, v); await pronto(p); } await a.fine();
});
prova('nessun gruppo muscolare nei nomi degli allenamenti, in nessuna schermata', async () => {
  const a = await ambiente(), p = await a.apri(); await primoAvvio(p); await riempi(p); await p.reload(); await p.waitForSelector('h1'); const vietati = /Petto e spalle|Schiena, bicipiti|Gambe, richiamo|Dumbbell squat|Seduta [ABC]\b/;
  const guarda = async (n) => assert.doesNotMatch(await p.evaluate(() => document.body.textContent), vietati, n);
  for (const v of ['oggi', 'allenamento', 'storico', 'storico/s1', 'storico/s3', 'scheda', 'cardio', 'cibo', 'progressi', 'impostazioni']) { await vai(p, v); await guarda(v); }
  await vai(p, 'oggi'); await p.locator('[data-az=scegliSeduta]').click(); await guarda('scelta'); await p.keyboard.press('Escape'); await vai(p, 'allenamento'); for (const i of [0, 1, 2]) { await p.locator('[data-az=anteprima]').nth(i).click(); await guarda('anteprima'); await p.keyboard.press('Escape'); await p.waitForTimeout(80); }
  await vai(p, 'progressi'); await p.locator('[data-az=sezione][data-v=forza]').click(); await guarda('forza'); await inizia(p, 'C'); await guarda('seduta'); await a.fine();
});

// Le prove sono indipendenti: si svolgono in parallelo, tre alla volta.
let falliti = 0; const filtro = process.env.PROVA, coda = prove.filter(([n]) => !filtro || new RegExp(filtro).test(n));
await Promise.all([1, 2, 3].map(async () => { for (let x; (x = coda.shift()); ) { const t = Date.now(); try { await x[1](); console.log(`ok   ${x[0]} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { falliti++; console.log(`NO   ${x[0]}\n     ${String(e.message || e).slice(0, 1800)}\n${String(e.stack).split('\n').filter((l) => l.includes('e2e.mjs')).slice(0, 3).join('\n')}`); } } }));
await browser.close(); console.log(`${motore}: ${falliti ? falliti + ' prove fallite' : 'tutte le prove superate'}. Immagini in ${cart}`); process.exit(falliti ? 1 : 0);
