// Esecuzione: node --test app/test/unita.test.mjs   (persone e valori sono inventati)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as U from '../js/util.js';
import * as S from '../js/scheda.js';
import * as P from '../js/progressione.js';
import * as N from '../js/nutrizione.js';
import * as C from '../js/cardio.js';
import * as O from '../js/off.js';
import * as B from '../js/backup.js';
import { GRAFICHE } from '../js/temi.js';
import * as D from '../js/disegni.js';
import { ALIMENTI } from '../js/alimenti.js';

const eq = assert.deepEqual;
const scheda = S.schedaIniziale();
const es = (id) => scheda.flatMap((s) => s.esercizi).find((e) => e.id === id);
/** Voce di storico: reps = ripetizioni per serie. */
const voce = (id, kg, reps, riserva, extra = {}) => {
  const e = es(id);
  return { id, carico: e.carico, min: e.min, max: e.max, previste: e.serie, riserva, serie: reps.map((rip, i) => ({ kg: Array.isArray(kg) ? kg[i] : kg, rip, sec: extra.sec ?? null, fatta: true })), ...extra };
};

test('virgola decimale e numeri italiani', () => {
  eq(['72,5', '72.5', '1.250,5', ' 80 ', ',5', '1.250', '0.125', '', 'abc', '1,2,3', '-3', null, '12kg'].map(U.leggiNumero), [72.5, 72.5, 1250.5, 80, 0.5, 1250, 0.125, null, null, null, -3, null, null]);
  assert.equal(U.numeroFile('5.123'), 5.123); assert.equal(U.num(1234.5), '1.234,5'); assert.equal(U.perCampo(72.5), '72,5'); assert.equal(U.numeroTra('300', 0, 200), null);
});
test('durata, passo e giorni locali', () => {
  eq(['45', '45,5', '45:30', '1:05:30', 'x', ''].map(U.leggiDurata), [2700, 2730, 2730, 3930, null, null]);
  assert.equal(U.perDurata(2730), '45:30'); assert.equal(U.passo(1800, 5000), `6'00"`);
  assert.equal(U.giorno(new Date(2026, 2, 29, 0, 5)), '2026-03-29'); assert.equal(U.giorno(new Date(2026, 2, 29, 23, 55)), '2026-03-29');
  assert.equal(U.giorniTra('2026-03-28', '2026-03-30'), 2); assert.equal(U.piuGiorni('2026-10-25', 1), '2026-10-26'); assert.equal(U.lunedi('2026-03-29'), '2026-03-23');
});
test('html protegge il testo', () => {
  const m = '<img src=x onerror="a">';
  assert.equal(String(U.html`<b title="${m}">${[U.html`<i>${m}</i>`]}</b>`), '<b title="&lt;img src=x onerror=&quot;a&quot;&gt;"><i>&lt;img src=x onerror=&quot;a&quot;&gt;</i></b>');
});

test('serie per seduta A 21, B 27, C 26', () => eq(scheda.map(S.seriePerSeduta), [21, 27, 26]));
test('serie settimanali per gruppo, totale 74', () => {
  const g = S.seriePerGruppo(scheda);
  eq(g, { petto: 12, spalle: 9, tricipiti: 9, schiena: 10, bicipiti: 8, avambracci: 6, quadricipiti: 7, femorali: 4, polpacci: 3, addome: 6 });
  assert.equal(U.somma(Object.values(g)), 74);
});
test('superserie con esercizi separati', () => eq(scheda[1].esercizi.filter((e) => e.superserie).map((e) => e.id), ['curl-inverso-ez', 'curl-polsi']));
test('stacco rumeno mai proposto', () => {
  for (const e of scheda.flatMap((s) => s.esercizi)) { const a = S.sostituzioni(e, scheda); assert.ok(a.length, e.nome); assert.ok(a.every((x) => !S.vietato(x.nome) && x.gruppo === e.gruppo)); }
  const con = S.schedaIniziale(); con[2].esercizi.push({ ...es('leg-curl'), id: 'x', nome: 'Stacco rumeno con manubri' });
  assert.ok(S.sostituzioni(es('leg-curl'), con).every((x) => x.id !== 'x')); assert.ok(S.vietato('Stacchi rumeni'));
  assert.equal(S.sostituzioni(es('tricipiti-panca'), scheda)[0].id, 'push-down-corda');
});
test('sequenza A, B, C', () => {
  const s = (tipo, inizio, fine = 1) => ({ tipo, inizio, fine });
  assert.equal(S.prossimaSeduta([], scheda), 'A'); assert.equal(S.prossimaSeduta([s('A', 1)], scheda), 'B');
  assert.equal(S.prossimaSeduta([s('C', 9), s('B', 5)], scheda), 'A'); assert.equal(S.prossimaSeduta([s('A', 1), s('B', 2, null)], scheda), 'B');
});

test('aumento immediato con riserva 2 o 3+', () => {
  const e = es('chest-press');
  for (const r of [2, 3]) eq(P.suggerimento(e, [voce(e.id, 40, [12, 12, 12], r)]), { tipo: 'aumenta', da: 40, kg: 42.5, rip: 8 });
  assert.equal(P.suggerimento({ ...e, scatto: 1.25 }, [voce(e.id, 40, [12, 13, 12], 2)]).kg, 41.25);
});
test('aumento dopo due sedute con riserva 0 o 1', () => {
  const e = es('chest-press'), al = (r, kg = 40) => voce(e.id, kg, [12, 12, 12], r);
  for (const r of [0, 1]) { assert.equal(P.suggerimento(e, [al(r)]), null); assert.equal(P.suggerimento(e, [al(r), al(1)]).kg, 42.5); }
  assert.equal(P.suggerimento(e, [al(1), al(1, 37.5)]), null);
  assert.equal(P.suggerimento(e, [al(1), voce(e.id, 40, [12, 12, 11], 1)]), null);
});
test('nessun aumento se la seduta non è completa', () => {
  const e = es('chest-press');
  for (const v of [voce(e.id, 40, [12, 12, 11], 3), voce(e.id, 40, [12, 12], 3), voce(e.id, [40, 40, 37.5], [12, 12, 12], 3), voce(e.id, 40, [12, 12, 12], null), voce(e.id, 40, [12, 12, 12], 3, { leggera: true })])
    assert.equal(P.suggerimento(e, [v]), null);
  const v = voce(e.id, 40, [12, 12, 12], 3); v.serie[2].fatta = false; assert.equal(P.suggerimento(e, [v]), null);
});
test('senza carico: più secondi o ripetizioni', () => {
  eq(P.suggerimento(es('crunch-plank'), [voce('crunch-plank', null, [15, 15, 15], 2, { sec: 40 })]), { tipo: 'piu', sec: 45 });
  eq(P.suggerimento(es('crunch-plank'), [voce('crunch-plank', null, [15, 16, 15], 2, { sec: 60 })]), { tipo: 'piu', rip: 16 });
  eq(P.suggerimento(es('tricipiti-panca'), [voce('tricipiti-panca', null, [12, 12, 12], 2)]), { tipo: 'piu', rip: 13 });
});
test('calo del 10% per due sedute', () => {
  const e = es('chest-press'), v = (...r) => voce(e.id, 40, r, 1);
  eq(P.suggerimento(e, [v(8, 8, 8), v(9, 9, 9), v(10, 10, 10)]), { tipo: 'recupero' });
  assert.equal(P.suggerimento(e, [v(9, 9, 9), v(9, 9, 9), v(10, 10, 10)]), null);
  assert.equal(P.suggerimento(e, [v(8, 8, 8), v(10, 10, 10)]), null);
  assert.equal(P.suggerimento(e, [v(8, 8, 8), voce(e.id, 42.5, [9, 9, 9], 1), v(10, 10, 10)]), null);
  assert.equal(P.suggerimento(e, [v(10, 9), v(10, 10, 10), v(12, 12, 12)]), null, 'meno serie non è un calo');
});
test('dolore: solo stop', () => { const e = es('chest-press'); eq(P.suggerimento(e, [voce(e.id, 40, [12, 12, 12], 3, { dolore: true })]), { tipo: 'dolore' }); assert.match(P.MSG_DOLORE, /professionista/); });
test('settimana leggera dopo 8 settimane, circa 40% in meno', () => {
  assert.equal(P.proponiLeggera('2026-01-01', null, '2026-02-25'), false); assert.equal(P.proponiLeggera('2026-01-01', null, '2026-02-26'), true);
  for (const s of scheda) { const r = 1 - U.somma(s.esercizi, (e) => P.serieLeggere(e.serie)) / S.seriePerSeduta(s); assert.ok(r > 0.35 && r < 0.45, `${s.id} ${r}`); }
});

const M = { sesso: 'M', eta: 40, altezza: 180, peso: 80, attivita: 1.35, pesoObiettivo: null };
test('Mifflin-St Jeor, fabbisogno, deficit, macro', () => {
  assert.equal(N.basale(M), 1730); assert.equal(N.basale({ ...M, sesso: 'F' }), 1564);
  const r = N.calcola(M, { quota: 100 });
  eq([r.base, r.fabbisogno, r.deficit, r.kcal, r.proteine, r.grassi], [2336, 2436, 292, 2143, 144, 64]);
  assert.equal(r.carboidrati, Math.round((2143 - 576 - 576) / 4)); assert.equal(r.fibre, 30);
  assert.equal(N.calcola({ ...M, peso: 110, attivita: 1.65 }, { quota: 300 }).deficit, 400);
});
test('limiti minimi', () => {
  const d = { sesso: 'F', eta: 60, altezza: 155, peso: 50, attivita: 1.2 }, u = { sesso: 'M', eta: 75, altezza: 160, peso: 52, attivita: 1.2 };
  assert.equal(N.calcola(d, { quota: 0 }).kcal, 1200); assert.equal(N.calcola(u, { quota: 0 }).kcal, 1500);
  assert.equal(N.calcola(M, { quota: 0, kcalManuali: 1000 }).kcal, 1730); assert.equal(N.calcola(M, { quota: 0, adeguamento: -900 }).kcal, 1730);
  for (const a of [1.2, 1.35, 1.5, 1.65]) for (const peso of [45, 60, 90, 140]) for (const sesso of ['M', 'F']) { const p = { ...M, peso, sesso, attivita: a }, r = N.calcola(p, {}); assert.ok(r.kcal >= N.basale(p) && r.kcal >= (sesso === 'M' ? 1500 : 1200)); }
});
test('minorenni, IMC e peso obiettivo', () => {
  const g = N.calcola({ ...M, eta: 17 }, { quota: 0, kcalManuali: 1800 }); assert.equal(g.deficit, 0); assert.ok(g.kcal >= g.fabbisogno);
  assert.ok(N.errorePesoObiettivo(59, 180)); assert.equal(N.errorePesoObiettivo(60, 180), null); assert.equal(N.errorePesoObiettivo(null, 180), null);
  assert.equal(N.calcola({ ...M, peso: 110 }).proteine, Math.round(81 * 1.8)); assert.equal(N.calcola({ ...M, peso: 110 }).grassi, 65);
  assert.equal(N.calcola({ ...M, pesoObiettivo: 80 }).deficit, 0); assert.equal(N.etaOggi({ eta: 30, etaAl: '2026-05-10' }, '2028-05-09'), 31);
});
test('misure da fare oggi: 4 pesate a settimana, girovita ogni 7 giorni, circonferenze ogni 28', () => {
  const g = '2026-05-31', m = (n, v) => ({ giorno: U.piuGiorni(g, -n), ...v }), f = (...l) => N.misureDovute(l, g).join();
  assert.equal(f(), 'peso,girovita,circonferenze');
  const vita = m(6, { girovita: 90 }), circ = m(27, { torace: 100 }), pesi = (...n) => n.map((x) => m(x, { peso: 80 }));
  assert.equal(f(vita, circ, ...pesi(1, 2, 3)), 'peso'); assert.equal(f(vita, circ, ...pesi(1, 2, 3, 6)), ''); assert.equal(f(vita, circ, ...pesi(1, 2, 3, 7)), 'peso');
  assert.equal(f(vita, circ, ...pesi(0)), '', 'già pesato oggi');
  assert.equal(f(m(7, { girovita: 90 }), circ, ...pesi(0)), 'girovita'); assert.equal(f(vita, m(28, { braccio: 34 }), ...pesi(0)), 'circonferenze');
  // Seguendo il promemoria, da regime ci sono sempre 4 pesate in ogni finestra di 7 giorni.
  const reg = []; for (let i = 0; i < 40; i++) { const o = U.piuGiorni(g, i); if (N.misureDovute(reg, o).includes('peso')) reg.push({ giorno: o, peso: 80 }); if (i > 3) assert.ok(reg.filter((x) => x.giorno > U.piuGiorni(o, -7)).length === 4, `giorno ${i}`); }
});
test('adeguamento', () => {
  const oggi = '2026-06-14', piano = { deficit: 300, kcal: 2100, minimo: 1700 }, g = (n) => U.piuGiorni(oggi, -n);
  const pesi = (a, b, n = 4) => [...Array(n)].flatMap((_, i) => [{ giorno: g(13 - i), peso: a }, { giorno: g(6 - i), peso: b }]);
  const vita = (a, b) => [{ giorno: g(10.0), girovita: a }, { giorno: g(1), girovita: b }];
  const unisci = (p, v) => [...p, ...v.map((x) => ({ ...x, giorno: x.giorno }))];
  const diario = [...Array(10)].map((_, i) => g(i)), base = { giorniCompleti: diario, dal: g(14), piano, oggi };
  const f = (m, o = {}) => N.adeguamento({ ...base, misure: m, ...o });
  assert.equal(f(unisci(pesi(80, 80), vita(90, 90))).delta, -100);
  assert.equal(f(unisci(pesi(80, 80), vita(90, 89))).tipo, 'continua');
  assert.equal(f(pesi(80, 79.7)).tipo, 'continua'); assert.equal(f(pesi(80, 79.2)).delta, 150);
  assert.equal(f(pesi(80, 79.7), { eserciziInCalo: 2 }).delta, 150);
  assert.equal(f(pesi(80, 80), { piano: { ...piano, kcal: 1750 } }).delta, -50); assert.equal(f(pesi(80, 80), { piano: { ...piano, kcal: 1700 } }).tipo, 'continua');
  assert.equal(f(pesi(80, 80, 3)).tipo, 'insufficiente'); assert.equal(f(pesi(80, 80), { giorniCompleti: diario.slice(1) }).tipo, 'insufficiente'); assert.equal(f(pesi(80, 80), { dal: g(13) }).tipo, 'insufficiente');
});
test('media mobile a 7 giorni', () => eq(N.mediaMobile([{ giorno: '2026-01-01', peso: 80 }, { giorno: '2026-01-07', peso: 82 }, { giorno: '2026-01-08', peso: 84 }]).map((x) => x.y), [80, 81, 83]));

test('cardio: 9 minuti di lavoro, fasi e velocità', () => {
  for (const f of C.FASI.cyclette) assert.equal(f.giri * (f.forte + f.piano), 540);
  assert.equal(C.proponiFase('cyclette', { fase: 0, dal: '2026-01-01' }, '2026-01-21'), null); assert.equal(C.proponiFase('cyclette', { fase: 0, dal: '2026-01-01' }, '2026-01-22'), 1);
  assert.equal(C.proponiFase('cyclette', { fase: 2, dal: '2020-01-01' }), null); assert.equal(C.proponiFase('corsa', { fase: 0, dal: '2026-01-01' }, '2026-01-15'), 1);
  const t = (inizio, sforzo, kmh = 4) => ({ tipo: 'tapis', inizio, sforzo, kmh });
  assert.equal(C.proponiVelocita([t(1, 5), t(2, 5)], 4), 4.2); assert.equal(C.proponiVelocita([t(1, 5), t(2, 6)], 4), null); assert.equal(C.proponiVelocita([t(1, 5)], 4), null);
  assert.equal(C.proponiVelocita([t(1, 5, 5), t(2, 5, 5)], 5), null); assert.equal(C.proponiVelocita([t(1, 5, 4.8), t(2, 5, 4.8)], 4.8), 5);
});
test('doppioni: meno di 5 minuti, preferenza Polar', () => {
  const a = { inizio: 1e12, fonte: 'adidas' }, p = { inizio: 1e12 + 299e3, fonte: 'polar' };
  assert.equal(C.trovaDoppione(p, [a]), a); assert.equal(C.trovaDoppione({ inizio: 1e12 + 300e3 }, [a]), null);
  assert.equal(C.sceltaDoppione(p, a), 'sostituisci'); assert.equal(C.sceltaDoppione(a, p), 'salta');
});
test('Open Food Facts: conversione, valori mancanti, niente pesce', () => {
  const a = O.converti({ code: '1', product_name: 'Prova', brands: 'X', nutriments: { energy_100g: 418.4, proteins_100g: '5.25', fat_100g: 0 } });
  eq([a.kcal, a.p, a.g, a.c, a.mancanti], [100, 5.3, 0, null, ['carboidrati']]);
  assert.ok(O.ePesce('Tonno al naturale') && O.ePesce('Filetti di merluzzo') && !O.ePesce('Pesca sciroppata') && !O.ePesce('Polpa di pomodoro'));
});
test('archivio alimenti: fonti, coerenza, crudo e cotto, niente pesce', () => {
  assert.ok(ALIMENTI.length >= 140 && ALIMENTI.length <= 170); assert.equal(new Set(ALIMENTI.map((a) => a.id)).size, ALIMENTI.length);
  for (const a of ALIMENTI) {
    assert.match(a.fonte, /^(CREA|USDA) \d{6}$/, a.id); assert.ok(!O.ePesce(a.nome), a.nome); assert.ok([a.kcal, a.p, a.c, a.g].every((x) => x >= 0) && a.p + a.c + a.g <= 111, a.id);
    const stima = 4 * a.p + 3.75 * a.c + 9 * a.g + 2 * (a.f || 0); if (!/vino|birra/.test(a.id)) assert.ok(Math.abs(stima - a.kcal) <= Math.max(12, a.kcal * 0.1), `${a.id} ${a.kcal} ${stima}`);
    assert.ok(a.porz.length === 3 && a.porz[0] < a.porz[1] && a.porz[1] < a.porz[2], a.id);
    if (['Legumi', 'Carne'].includes(a.cat) && a.id !== 'tofu') assert.ok(a.stato, a.id);
  }
  for (const x of ['pasta', 'riso', 'ceci', 'lenticchie', 'pollo-petto', 'macinato']) assert.ok(ALIMENTI.some((a) => a.id === x + '-crudo') && ALIMENTI.some((a) => a.id === x + '-cotto'), x);
  for (const x of ['noci', 'semi-lino', 'semi-chia', 'olio-oliva']) assert.ok(ALIMENTI.some((a) => a.id === x));
});
test('backup: rifiuta i file errati', () => {
  const vuoti = { kv: [], sedute: [], cardio: [], diario: [], misure: [], alimenti: [], pasti: [] };
  for (const s of ['', '{', '[]', '{"app":"altro"}', JSON.stringify({ app: 'gym-tracker', schema: 99, dati: vuoti }), JSON.stringify({ app: 'gym-tracker', schema: 1, dati: { ...vuoti, sedute: undefined } }),
    JSON.stringify({ app: 'gym-tracker', schema: 1, dati: { ...vuoti, misure: [{ giorno: 'ieri', peso: 80 }] } }), JSON.stringify({ app: 'gym-tracker', schema: 1, dati: { ...vuoti, sedute: [{ id: 'a' }] } })]) assert.throws(() => B.leggi(s), B.ErroreBackup, s);
  eq(B.leggi(JSON.stringify(B.crea(vuoti))).dati, vuoti);
});
test('disegni: ogni esercizio della scheda ha il suo, con testo alternativo e zona valida', () => {
  const file = readdirSync(new URL('../esercizi/', import.meta.url)).filter((f) => !f.startsWith('LICENZA')).sort();
  eq([...D.conDisegno].sort().map((x) => x + '.webp'), file); assert.equal(file.length, 28);
  for (const e of S.schedaIniziale().flatMap((s) => s.esercizi)) assert.equal(D.disegno(e.id)?.file, `app/esercizi/${e.id}.webp`, e.id);
  const alt = D.conDisegno.map((x) => D.disegno(x).alt); assert.ok(alt.every((a) => a.length > 40 && a.endsWith('.'))); assert.equal(new Set(alt).size, 28);
  for (const x of D.conDisegno) { const [a, b, c, d] = D.disegno(x).zona; assert.ok(a >= (x === 'crunch-plank' ? 0 : 250) && b >= 0 && c > a && d > b && c <= 900 && d <= 600, x); }
  eq(D.disegno('push-down-corda'), D.disegno('push-down')); for (const x of ['leg-press', 'constructor', 'abc123']) assert.equal(D.disegno(x), null);
});
test('immagini degli esercizi: WebP di 900 × 600', () => {
  for (const x of D.conDisegno) { const b = readFileSync(new URL(`../esercizi/${x}.webp`, import.meta.url)); assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP'); assert.equal(b.toString('latin1', 12, 16), 'VP8 ', x); eq([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], [D.LARGO, D.ALTO], x); }
});
test('nomi mostrati: solo la lettera, goblet squat anche se salvato con il nome di prima', () => {
  assert.equal(S.nomeAllenamento('B'), 'Allenamento B'); const q = es('dumbbell-squat'); assert.equal(q.id, 'dumbbell-squat'); assert.equal(q.nome, 'Goblet squat con kettlebell');
  const vecchio = Object.freeze({ id: 'dumbbell-squat', nome: 'Dumbbell squat' }); assert.equal(S.nomeEs(vecchio), 'Goblet squat con kettlebell'); assert.equal(S.nomeEs({ id: 'dumbbell-squat', nome: 'Nome mio' }), 'Nome mio'); assert.equal(S.nomeEs(es('hammer')), es('hammer').nome);
});
test('serie per muscolo negli ultimi 7 giorni', () => {
  const oggi = '2026-05-31', seduta = (n, tipo, extra = {}) => ({ fine: 1, giorno: U.piuGiorni(oggi, -n), esercizi: scheda.find((s) => s.id === tipo).esercizi.map((e) => ({ ...e, saltato: false, serie: Array.from({ length: e.serie }, () => ({ fatta: true })) })), ...extra }), f = (...l) => P.settimanaMuscoli(l, scheda, Object.keys(S.GRUPPI), oggi);
  let m = f(); eq([m.petto.fatte, m.petto.previste, m.petto.livello], [0, 12, 0]); eq(Object.fromEntries(Object.entries(m).map(([k, x]) => [k, x.previste])), S.seriePerGruppo(scheda));
  m = f(seduta(0, 'A'), seduta(6, 'B')); eq([m.petto.fatte, m.petto.livello, m.spalle.fatte, m.schiena.fatte, m.polpacci.fatte], [9, 0.75, 9, 10, 0]);
  assert.equal(f(seduta(7, 'A')).petto.fatte, 0, 'il settimo giorno prima è fuori'); assert.equal(f(seduta(-1, 'A')).petto.fatte, 0, 'il futuro è fuori'); assert.equal(f(seduta(0, 'A', { fine: null })).petto.fatte, 0, 'solo sedute concluse');
  assert.equal(f(seduta(0, 'A'), seduta(1, 'A')).petto.livello, 1, 'mai oltre il pieno');
  const s = seduta(0, 'A'); s.esercizi[0].saltato = true; s.esercizi[1].serie[0].fatta = false; s.esercizi[2] = { ...s.esercizi[2], id: 'croci-cavi', nome: 'Croci ai cavi' }; m = f(s); assert.equal(m.petto.fatte, 4); eq(m.petto.esercizi.map((e) => e.id), ['panca-inclinata', 'croci-manubri', 'peck-deck', 'chest-press', 'croci-cavi']);
  // Gruppo tolto dalla scheda, ma allenato.
  const senza = scheda.map((x) => ({ ...x, esercizi: x.esercizi.filter((e) => e.gruppo !== 'femorali') })); eq([P.settimanaMuscoli([seduta(0, 'C')], senza, ['femorali'], oggi).femorali].map((x) => [x.fatte, x.previste, x.livello]), [[4, 0, 1]]);
});
test('bilanciere della seduta: esercizi completati, saltati esclusi', () => {
  const v = (fatte, saltato = false) => ({ saltato, serie: fatte.map((fatta) => ({ fatta })) }); eq(P.avanzamento({ esercizi: [v([true, true]), v([true, false]), v([false], true), v([])] }), { fatti: 1, totale: 3 });
});
test('livello dello shaker', () => eq([[0, 136], [68, 136], [136, 136], [300, 136], [10, 0]].map((x) => N.livelloShaker(...x)), [0, 0.5, 1, 1, 0]));
test('backup: interruttori del 3D facoltativi e controllati', () => {
  const con = (kv) => JSON.stringify(B.crea({ kv, sedute: [], cardio: [], diario: [], misure: [], alimenti: [], pasti: [] }));
  eq(B.leggi(con([])).dati.kv, []); const k = [{ k: 'grafica3d', v: { attrezzi: false, corpo: true, shaker: true } }]; eq(B.leggi(con(k)).dati.kv, k);
  for (const v of [null, 'no', { attrezzi: 1 }]) assert.throws(() => B.leggi(con([{ k: 'grafica3d', v }])), B.ErroreBackup);
});
test('grafiche: ogni palette definisce le stesse variabili e ha il suo sfondo', () => {
  const css = readFileSync(new URL('../css/temi.css', import.meta.url), 'utf8'), blocco = (k) => css.split(`\n[data-grafica=${k}]{`)[1].split('}')[0], nomi = (t) => [...t.matchAll(/--([\w-]+):/g)].map((m) => m[1]).filter((x) => !['sa', 'stato'].includes(x)).sort();
  const altre = GRAFICHE.map(([k]) => k).slice(1); assert.equal(altre.length, 5);
  for (const k of altre) { eq(nomi(blocco(k)), nomi(blocco('laguna')), k); assert.ok(existsSync(new URL(`../grafica/${k}.webp`, import.meta.url)), k); }
});
test('backup: foto facoltative', () => {
  const vuoti = { kv: [], sedute: [], cardio: [], diario: [], misure: [], alimenti: [], pasti: [] }, dati = Uint8Array.from({ length: 70000 }, (_, i) => i % 256).buffer, f = { id: 'hammer', tipo: 'image/jpeg', dati };
  const senza = JSON.stringify(B.crea(vuoti)); assert.ok(!senza.includes('foto')); eq(B.leggi(senza).foto, []);
  const b = B.crea(vuoti, new Date(), [f]), r = B.leggi(JSON.stringify(b)); assert.equal(r.anteprima.foto, 1); eq([r.foto[0].id, r.foto[0].tipo], ['hammer', 'image/jpeg']); eq([...new Uint8Array(r.foto[0].dati)], [...new Uint8Array(dati)]);
  // I backup creati prima delle foto restano validi.
  eq(B.leggi(JSON.stringify({ ...B.crea(vuoti), schema: 1 })).dati, vuoti);
  for (const x of [{}, [{ ...b.foto[0], tipo: 'image/svg+xml' }], [{ ...b.foto[0], dati: '###' }], [b.foto[0], b.foto[0]], [{ ...b.foto[0], id: '' }]]) assert.throws(() => B.leggi(JSON.stringify({ ...b, foto: x })), B.ErroreBackup);
});
test('service worker: elenco completo dei file, senza widget né vecchio tracker', { skip: !existsSync(new URL('../../sw.js', import.meta.url)) }, () => {
  const radice = new URL('../../', import.meta.url), sw = readFileSync(new URL('sw.js', radice), 'utf8');
  const elenco = eval(/const FILE = (\[[\s\S]*?\]);/.exec(sw)[1]);
  const attesi = readdirSync(new URL('app/', radice), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => 'app/' + (f.parentPath + '/' + f.name).split('/app/').pop()).filter((f) => !/^app\/+(test\/|FONTI|.*\/LICENZA)/.test(f));
  eq([...elenco].sort(), ['./', 'index.html', 'manifest.webmanifest', ...attesi].sort());
  assert.ok(elenco.every((f) => !/widget|v6/.test(f)));
});
