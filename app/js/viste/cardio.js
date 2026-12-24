// Cardio e corsa: registro, guida con fasi, importazione.
import { S, salva, salvaKv, elimina } from '../stato.js';
import { html, num, perCampo, perDurata, leggiDurata, numeroTra, giorno, dataRelativa, dataPiena, durata, passo, perDataOra, nuovoId, piuGiorni, copia } from '../util.js';
import { TIPI, FASI, FONTI, AVVISO_MEDICO, testoCardio, proponiFase, proponiVelocita, trovaDoppione, sceltaDoppione } from '../cardio.js';
import { leggiFile } from '../importa.js';
import { azioni, viste, disegna, vai, apriFoglio, chiudiFoglio, ridisegnaFoglio, messaggio, vuoto, riga, segmenti, campoTesto } from '../ui.js';
import { icona } from '../icone.js';
import { scegliFile } from './impostazioni.js';

const righeDati = (c) => [durata(c.durata), c.distanza && `${num(c.distanza / 1000, 2)} km`, c.distanza && c.tipo === 'corsa' && `${passo(c.durata, c.distanza)}/km`, c.kmh && `${num(c.kmh)} km/h`, c.fcMedia && `${c.fcMedia} bpm`, c.sforzo && `sforzo ${c.sforzo}`].filter(Boolean).join(' · ');
const proposta = (quale) => { const n = proponiFase(quale, S.kv.cardioStato[quale]); return n === null ? '' : html`<div class="avviso">${icona('info')}<div>Puoi passare alla fase successiva: ${FASI[quale][n].testo}.<div class="due"><button class="testo-btn" data-az="fase" data-q="${quale}" data-v="${n}">Passa</button><button class="testo-btn" data-az="faseResta" data-q="${quale}">Resta</button></div></div></div>`; };
viste.cardio = () => {
  const st = S.kv.cardioStato, vel = proponiVelocita(S.cardio, st.kmh), l = [...S.cardio].sort((a, b) => b.inizio - a.inizio);
  const fasi = (q) => html`<div>${FASI[q].map((f, i) => html`<button class="riga" data-az="fase" data-q="${q}" data-v="${i}" aria-pressed="${String(i === st[q].fase)}"><span class="stato ${i === st[q].fase ? 'ok' : ''}">${i === st[q].fase ? icona('spunta') : i + 1}</span><span class="cresci"><b>${f.testo}</b><small>${f.quando}${i === st[q].fase ? ' · fase attuale' : ''}</small></span></button>`)}</div>`;
  return { titolo: 'Cardio e corsa', indietro: 'allenamento', corpo: html`
    <button class="btn primario" data-az="cardioNuovo">${icona('piu')}Registra attività</button><button class="btn" data-az="cardioImporta">${icona('importa')}Importa TCX, CSV o GPX</button>
    ${vel ? html`<div class="avviso">${icona('info')}<div>Sul tapis roulant lo sforzo è sotto 6 da due sedute: prova ${num(vel)} km/h.<br><button class="testo-btn" data-az="velocita" data-v="${vel}">Usa ${num(vel)} km/h</button></div></div>` : ''}${proposta('cyclette')}${proposta('corsa')}
    <section class="scheda"><h2>Guida</h2><div class="avviso stop">${icona('avviso')}<div>${AVVISO_MEDICO}</div></div>
      <p class="det">Prima dei pesi: 5 minuti facili di riscaldamento. Dopo i pesi: massimo 15 minuti.</p>
      <details><summary>${icona('giu')}Allenamento A: cyclette a intervalli</summary><p class="det">${testoCardio('A', st)}</p>${fasi('cyclette')}</details>
      <details><summary>${icona('giu')}Allenamento B: tapis roulant</summary><p class="det">${testoCardio('B', st)}</p><div class="due" style="margin-top:8px;grid-template-columns:52px 1fr 52px;align-items:center"><button class="btn" data-az="velocita" data-v="${Math.max(3, Math.round((st.kmh - 0.2) * 10) / 10)}" aria-label="Meno veloce">${icona('meno')}</button><b style="text-align:center">${num(st.kmh)} km/h</b><button class="btn" data-az="velocita" data-v="${Math.min(5, Math.round((st.kmh + 0.2) * 10) / 10)}" aria-label="Più veloce">${icona('piu')}</button></div></details>
      <details><summary>${icona('giu')}Allenamento C: cyclette facile</summary><p class="det">${testoCardio('C', st)}</p></details>
      <details><summary>${icona('giu')}Corsa: 1-2 volte a settimana</summary><p class="det">Nei giorni senza palestra, con 5' di cammino prima e dopo.</p>${fasi('corsa')}</details>
      <small>Le calorie di corsa e cardio sono indicative e non aumentano quelle da mangiare.</small></section>
    ${l.length ? html`<section class="scheda lista">${l.map((c) => riga('cardioApri', { id: c.id }, `${TIPI[c.tipo] || 'Cardio'}, ${dataRelativa(c.giorno).toLowerCase()}`, html`${righeDati(c)}${c.fonte === 'manuale' ? '' : ` · ${FONTI[c.fonte] || ''}`}`))}</section>` : vuoto('corsa', 'Nessuna attività', 'Registra una corsa o un cardio, oppure importa un file da Polar Flow o adidas Running.')}` };
};
azioni.fase = (b, d) => { S.kv.cardioStato[d.q] = { fase: Number(d.v), dal: giorno() }; salvaKv('cardioStato'); disegna(); messaggio(`Fase attuale: ${FASI[d.q][d.v].testo}`); };
// "Resta" ripropone il passaggio dopo una settimana.
azioni.faseResta = (b, d) => { const f = FASI[d.q][S.kv.cardioStato[d.q].fase]; S.kv.cardioStato[d.q].dal = piuGiorni(giorno(), 7 - f.settimane * 7); salvaKv('cardioStato'); disegna(); messaggio('Resti nella fase attuale'); };
azioni.velocita = (b, d) => { S.kv.cardioStato.kmh = Number(d.v); salvaKv('cardioStato'); disegna(); };

function modulo(c) {
  const nuovo = !c.id; let tipo = c.tipo;
  apriFoglio(nuovo ? 'Registra attività' : 'Modifica attività', () => html`<form data-invio="cardioSalva" data-id="${c.id || ''}">
    <label class="campo"><span>Attività</span><select name="tipo">${Object.entries(TIPI).map(([k, t]) => html`<option value="${k}" ${k === tipo ? html`selected` : ''}>${t}</option>`)}</select></label>
    ${campoTesto('inizio', 'Inizio', perDataOra(c.inizio), { tipo: 'datetime-local' })}
    <div class="due">${campoTesto('durata', 'Durata', perDurata(c.durata), { unita: 'min', segnaposto: '30 o 30:15' })}${campoTesto('distanza', 'Distanza', c.distanza ? perCampo(Math.round(c.distanza / 10) / 100) : '', { unita: 'km' })}
      ${campoTesto('fcMedia', 'Battito medio', perCampo(c.fcMedia), { modo: 'numeric', unita: 'bpm' })}${campoTesto('fcMax', 'Battito massimo', perCampo(c.fcMax), { modo: 'numeric', unita: 'bpm' })}
      ${campoTesto('kcal', 'Calorie', perCampo(c.kcal), { modo: 'numeric', unita: 'kcal' })}${campoTesto('sforzo', 'Sforzo (1-10)', perCampo(c.sforzo), { modo: 'numeric' })}
      ${campoTesto('kmh', 'Velocità tapis', perCampo(c.kmh), { unita: 'km/h' })}</div>
    ${c.distanza ? html`<small>Passo: ${passo(c.durata, c.distanza)} al km</small>` : html`<small>Il passo si calcola da durata e distanza.</small>`}
    <label class="campo"><span>Note</span><textarea name="note" rows="2">${c.note}</textarea></label><p class="errore-testo" id="errore" role="alert"></p>
    <button class="btn primario">Salva</button>${nuovo ? '' : html`<button type="button" class="btn pericolo" data-az="cardioElimina" data-id="${c.id}">${icona('cestino')}Elimina</button>`}</form>`);
}
azioni.cardioNuovo = () => modulo({ tipo: 'corsa', inizio: Date.now() - 30 * 60e3, note: '' });
azioni.cardioApri = (b, d) => modulo(S.cardio.find((c) => c.id === d.id));
azioni.cardioSalva = (f, d) => {
  const e = (t) => { const x = document.querySelector('#errore'); x.innerHTML = html`${icona('avviso')}${t}`; x.scrollIntoView({ block: 'center' }); }, inizio = new Date(f.inizio.value).getTime(), sec = leggiDurata(f.durata.value);
  if (!Number.isFinite(inizio)) return e('Controlla data e ora.');
  if (!sec || sec > 24 * 3600) return e('Inserisci la durata, per esempio 30 oppure 30:15.');
  const lim = { distanza: [0.01, 300], fcMedia: [30, 240], fcMax: [30, 240], kcal: [0, 10000], sforzo: [1, 10], kmh: [0.5, 25] }, v = {};
  for (const [k, [a, b]] of Object.entries(lim)) { v[k] = numeroTra(f[k].value, a, b); if (f[k].value.trim() && v[k] === null) return e(`Valore non valido: ${f[k].closest('.campo').firstElementChild.textContent.toLowerCase()} (da ${num(a, 2)} a ${num(b)}).`); }
  const vecchio = S.cardio.find((c) => c.id === d.id), c = { fonte: 'manuale', ...vecchio, id: d.id || nuovoId(), tipo: f.tipo.value, inizio: vecchio && perDataOra(vecchio.inizio) === f.inizio.value ? vecchio.inizio : inizio, giorno: giorno(new Date(inizio)), durata: sec, ...v, distanza: v.distanza ? Math.round(v.distanza * 1000) : null, note: f.note.value.trim() };
  salva('cardio', c); avviaFase(c); chiudiFoglio(); disegna(); messaggio('Attività salvata');
};
function avviaFase(c) { const s = S.kv.cardioStato; if (c.tipo === 'corsa' && !s.corsa.dal) { s.corsa.dal = c.giorno; salvaKv('cardioStato'); } }
azioni.cardioElimina = (b, d) => { const r = elimina('cardio', d.id); chiudiFoglio(); disegna(); messaggio('Attività eliminata', { annulla: () => { r(); disegna(); } }); };

// ---------- Importazione ----------
let lista = [], errori = [];
azioni.cardioImporta = async () => {
  // Nessun filtro sui tipi: iOS renderebbe non selezionabili TCX e GPX.
  const file = await scegliFile('', true); if (!file.length) return;
  lista = []; errori = [];
  for (const f of file) try { if (f.size > 60e6) throw new Error('File troppo grande.'); for (const a of leggiFile(f.name, await f.text())) lista.push({ a, scelta: null }); } catch (e) { errori.push(`${f.name}: ${e.message}`); }
  // Prima i file Polar: a parità di attività nello stesso gruppo vincono loro.
  lista.sort((x, y) => (y.a.fonte === 'polar') - (x.a.fonte === 'polar'));
  lista.forEach((x, i) => { x.doppio = trovaDoppione(x.a, S.cardio); x.gemello = !x.doppio && lista.slice(0, i).some((y) => trovaDoppione(x.a, [y.a])); x.scelta = x.doppio ? sceltaDoppione(x.a, x.doppio) : x.gemello ? 'salta' : 'aggiungi'; });
  apriFoglio('Anteprima', anteprima);
};
function anteprima() {
  const n = lista.filter((x) => x.scelta !== 'salta').length;
  return html`${errori.map((e) => html`<div class="avviso stop">${icona('avviso')}<div>${e}</div></div>`)}
    ${lista.map((x, i) => { const c = x.a, r = (t, v) => html`<tr><td>${t}</td><td>${v ?? '–'}</td></tr>`; return html`<section style="display:flex;flex-direction:column;gap:10px"><div><h3>${TIPI[c.tipo]}</h3><small>${dataPiena(c.giorno)}, ore ${perDataOra(c.inizio).slice(11)} · ${FONTI[c.fonte]}</small></div>
      <table>${r('Durata', durata(c.durata))}${r('Distanza', c.distanza && `${num(c.distanza / 1000, 2)} km`)}${r('Passo', c.distanza && `${passo(c.durata, c.distanza)} al km`)}${r('Battito medio e massimo', c.fcMedia && `${c.fcMedia} e ${c.fcMax ?? '–'} bpm`)}${r('Calorie (indicative)', c.kcal && `${c.kcal} kcal`)}</table>
      ${x.doppio || x.gemello ? html`<div class="avviso">${icona('avviso')}<div><b>Possibile doppione</b><br>${x.doppio ? `Hai già ${(TIPI[x.doppio.tipo] || 'cardio').toLowerCase()} alle ${perDataOra(x.doppio.inizio).slice(11)} (${FONTI[x.doppio.fonte] || 'Manuale'}).` : 'Un altro file di questa importazione inizia quasi alla stessa ora.'}</div></div>` : ''}
      ${segmenti('scelta1', x.doppio ? [['salta', 'Non importare'], ['sostituisci', 'Sostituisci'], ['aggiungi', 'Tieni entrambi']] : [['aggiungi', 'Importa'], ['salta', 'Non importare']], x.scelta, 'Cosa fare', { i })}</section>`; })}
    ${lista.length ? html`<button class="btn primario" data-az="importaCardio">${n ? (n === 1 ? 'Conferma 1 attività' : `Conferma ${n} attività`) : 'Chiudi senza importare'}</button>` : html`<button class="btn primario" data-az="chiudi">Chiudi</button>`}`;
}
azioni.scelta1 = (b, d) => { lista[d.i].scelta = d.v; ridisegnaFoglio(); };
azioni.importaCardio = () => {
  const da = lista.filter((x) => x.scelta !== 'salta').map(({ a, doppio, scelta }) => {
    if (scelta !== 'sostituisci') return { ...copia(a), id: nuovoId() };
    // La sostituzione conserva ciò che il file non contiene: sforzo, note, velocità e legame con la seduta.
    const pieni = Object.fromEntries(Object.entries(a).filter(([, v]) => v !== null && v !== ''));
    return { ...doppio, ...pieni };
  });
  if (da.length) { salva('cardio', ...da); da.sort((a, b) => a.inizio - b.inizio).forEach(avviaFase); }
  chiudiFoglio(); vai('cardio'); messaggio(da.length ? (da.length === 1 ? '1 attività importata' : `${da.length} attività importate`) : 'Nessuna attività importata');
};
