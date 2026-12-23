// Lettura di TCX e CSV (Polar Flow) e GPX (adidas Running e altri).
import { giorno, numeroFile, leggiDurata, normalizza } from './util.js';

export class ErroreFile extends Error {}
const figli = (n, tag) => [...n.getElementsByTagNameNS('*', tag)];
const primo = (n, tag) => figli(n, tag)[0]?.textContent.trim() ?? null;
const valore = (n, tag) => numeroFile(primo(n, tag));
const max = (a) => a.reduce((m, x) => (m === null || x > m ? x : m), null);
const tondo = (n) => (n === null || !Number.isFinite(n) ? null : Math.round(n));

function xml(testo) {
  const d = new DOMParser().parseFromString(testo, 'application/xml');
  if (d.getElementsByTagName('parsererror').length) throw new ErroreFile('Il file è danneggiato o incompleto.');
  return d;
}
function tipoDa(sport) {
  const s = normalizza(sport || '');
  if (/treadmill|tapis|walk|cammin/.test(s)) return 'tapis';
  if (/run|corsa|jog/.test(s)) return 'corsa';
  if (/cycl|bik|cicl|spinning/.test(s)) return 'cyclette';
  return 'altro';
}
function attivita(x) {
  if (!Number.isFinite(x.inizio)) throw new ErroreFile("Nel file manca la data di inizio dell'attività.");
  if (!x.durata) throw new ErroreFile("Nel file manca la durata dell'attività.");
  return { distanza: null, fcMedia: null, fcMax: null, kcal: null, sforzo: null, note: '', ...x, giorno: giorno(new Date(x.inizio)) };
}
export function distanzaMetri(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function leggiTcx(testo) {
  const d = xml(testo), att = figli(d, 'Activity');
  if (!att.length) throw new ErroreFile('Il file TCX non contiene attività.');
  return att.map((a) => {
    const giri = figli(a, 'Lap');
    let durata = 0, distanza = 0, kcal = 0, battiti = 0, tempoBattiti = 0;
    for (const g of giri) {
      // Solo i figli diretti: anche i punti della traccia hanno DistanceMeters.
      const dir = (t) => [...g.children].find((c) => c.localName === t);
      const sec = numeroFile(dir('TotalTimeSeconds')?.textContent) || 0, fc = numeroFile(dir('AverageHeartRateBpm')?.textContent.trim());
      durata += sec; distanza += numeroFile(dir('DistanceMeters')?.textContent) || 0; kcal += numeroFile(dir('Calories')?.textContent) || 0;
      if (fc) { battiti += fc * sec; tempoBattiti += sec; }
    }
    const punti = figli(a, 'Trackpoint').map((p) => figli(p, 'HeartRateBpm')[0]).filter(Boolean).map((n) => numeroFile(n.textContent.trim())).filter(Boolean);
    const massimi = figli(a, 'MaximumHeartRateBpm').map((n) => numeroFile(n.textContent.trim())).filter(Boolean);
    const autore = normalizza(figli(a, 'Creator')[0]?.textContent + ' ' + figli(d, 'Author')[0]?.textContent);
    const inizio = Date.parse(giri[0]?.getAttribute('StartTime') || primo(a, 'Id'));
    return attivita({
      inizio, tipo: tipoDa(a.getAttribute('Sport')), durata: tondo(durata), distanza: distanza ? tondo(distanza) : null, kcal: kcal ? tondo(kcal) : null,
      fcMedia: tempoBattiti ? tondo(battiti / tempoBattiti) : punti.length ? tondo(punti.reduce((t, x) => t + x, 0) / punti.length) : null,
      fcMax: max(massimi) ?? max(punti), fonte: /adidas|runtastic/.test(autore) ? 'adidas' : 'polar',
    });
  });
}

export function leggiGpx(testo) {
  const d = xml(testo), tracce = figli(d, 'trk');
  if (!tracce.length) throw new ErroreFile('Il file GPX non contiene tracce.');
  const creatore = normalizza(d.documentElement.getAttribute('creator') || '');
  return tracce.map((t) => {
    let distanza = 0, durata = 0, inizio = NaN; const fc = [];
    for (const s of figli(t, 'trkseg')) {
      const p = figli(s, 'trkpt').map((n) => ({ lat: Number(n.getAttribute('lat')), lon: Number(n.getAttribute('lon')), t: Date.parse(primo(n, 'time')), fc: valore(n, 'hr') }));
      p.forEach((x, i) => { if (i && Number.isFinite(x.lat + x.lon)) distanza += distanzaMetri(p[i - 1], x); if (x.fc) fc.push(x.fc); });
      const tempi = p.map((x) => x.t).filter(Number.isFinite);
      if (tempi.length) { if (Number.isNaN(inizio)) inizio = tempi[0]; durata += (tempi.at(-1) - tempi[0]) / 1000; }
    }
    return attivita({
      inizio, tipo: tipoDa(primo(t, 'type') || primo(t, 'name') || 'running'), durata: tondo(durata), distanza: distanza ? tondo(distanza) : null,
      fcMedia: fc.length ? tondo(fc.reduce((a, b) => a + b, 0) / fc.length) : null, fcMax: max(fc),
      fonte: /adidas|runtastic/.test(creatore) ? 'adidas' : /polar/.test(creatore) ? 'polar' : 'gpx',
    });
  });
}

function righeCsv(testo) {
  const t = testo.replace(/^\ufeff/, ''), testa = t.slice(0, (t.search(/[\r\n]/) + 1 || t.length + 1) - 1);
  const sep = (testa.match(/;/g) || []).length > (testa.match(/,/g) || []).length ? ';' : ',';
  const righe = [[]]; let campo = '', dentro = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) { if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else dentro = false; } else campo += c; }
    else if (c === '"') dentro = true;
    else if (c === sep) { righe.at(-1).push(campo); campo = ''; }
    else if (c === '\n') { righe.at(-1).push(campo); campo = ''; righe.push([]); }
    else if (c !== '\r') campo += c;
  }
  righe.at(-1).push(campo);
  return righe;
}
/** Polar Flow: riga 1 intestazioni, riga 2 riepilogo, riga 3 intestazioni dei campioni, poi i campioni. Altezza e peso presenti nel file vengono ignorati. */
export function leggiCsv(testo) {
  const r = righeCsv(testo), col = (testa, ...nomi) => testa.findIndex((h) => nomi.some((n) => normalizza(h).trim().startsWith(n)));
  const t = r[0], v = r[1] || [];
  const iData = col(t, 'date', 'data'), iOra = col(t, 'start time', 'ora di inizio', 'ora inizio'), iDur = col(t, 'duration', 'durata');
  if (iData < 0 || iOra < 0 || iDur < 0) throw new ErroreFile('Il CSV non ha il formato di una sessione di Polar Flow.');
  const m = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4})$/.exec(v[iData]?.trim() || ''), iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v[iData]?.trim() || '');
  const o = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(v[iOra]?.trim() || '');
  if ((!m && !iso) || !o) throw new ErroreFile('Data o ora non leggibili nel CSV.');
  const [a, me, g] = m ? [m[3], m[2], m[1]] : iso.slice(1);
  const leggi = (...n) => { const i = col(t, ...n); return i < 0 ? null : numeroFile(v[i]); };
  const km = leggi('total distance', 'distanza totale');
  const cam = r[2] || [], iFc = col(cam, 'hr (bpm)', 'fc (bpm)');
  const fc = iFc < 0 ? [] : r.slice(3).map((x) => numeroFile(x[iFc])).filter(Boolean);
  return [attivita({
    inizio: new Date(+a, +me - 1, +g, +o[1], +o[2], +(o[3] || 0)).getTime(), tipo: tipoDa(v[col(t, 'sport')]),
    durata: tondo(leggiDurata(v[iDur]?.trim().replace(/\.\d+$/, ''))), distanza: km ? tondo(km * 1000) : null,
    fcMedia: tondo(leggi('average heart rate', 'frequenza cardiaca media', 'fc media')), fcMax: max(fc), kcal: tondo(leggi('calories', 'calorie')), fonte: 'polar',
  })];
}
export function leggiFile(nome, testo) {
  const est = nome.toLowerCase().split('.').pop();
  if (est === 'tcx' || /<TrainingCenterDatabase/.test(testo)) return leggiTcx(testo);
  if (est === 'gpx' || /<gpx[\s>]/.test(testo)) return leggiGpx(testo);
  if (est === 'csv') return leggiCsv(testo);
  throw new ErroreFile('Formato non riconosciuto. Usa TCX o CSV di Polar Flow, oppure GPX di adidas Running.');
}
